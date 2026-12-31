import os, tempfile, io, time, re, base64, hmac, hashlib, struct

os.environ["DATA_DIR"] = tempfile.mkdtemp(prefix="medshield-tests-")
os.environ["DEV_CONSOLE_CODES"] = "1"
os.environ["MEDSHIELD_SKIP_DOTENV"] = "1"
os.environ.pop("DATABASE_URL", None)
os.environ.pop("APP_ENV", None)
os.environ.pop("SMTP_HOST", None)
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session
from sqlalchemy import select
from app.main import app, engine, User, Record, ph, now, DATA, Base
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
import secrets, pytest

P = "Test-Only-Password!2026"


def account(c, capsys, email, role="patient", inst=None, details=None):
    fields = {
        "experience": 4,
        "fee": 50000,
        "dob": "2001-01-02",
        "gender": "Female",
        "blood_group": "O+",
        "emergency_contact": "9876543210",
        **(details or {}),
    }
    r = c.post(
        "/api/v1/auth/register",
        json={
            "email": email,
            "phone": "9" + str(secrets.randbelow(10**9)).zfill(9),
            "confirm": P,
            "password": P,
            "name": email.split("@")[0],
            "role": role,
            "institution": inst,
            "details": fields,
        },
    )
    assert r.status_code == 201, r.text
    code = capsys.readouterr().out.strip().split()[-1]
    assert c.post("/api/v1/auth/verify", json={"email": email, "code": code}).status_code == 200


def sign(c, email, password=P, mfa=""):
    with Session(engine) as s:
        role = s.scalar(select(User.role).where(User.email == email))
    r = c.post(
        "/api/v1/auth/login", json={"email": email, "role": role, "password": password, "mfa": mfa}
    )
    assert r.status_code == 200, r.text
    c.headers["X-CSRF-Token"] = r.json()["csrf"]
    return r.json()["user"]


def post(c, p, d):
    r = c.post("/api/v1" + p, json=d)
    assert r.status_code < 300, (p, r.status_code, r.text)
    return r.json()


def get(c, p):
    r = c.get("/api/v1" + p)
    assert r.status_code == 200, r.text
    return r.json()


def make_admin(role="security_admin", inst=None):
    with Session(engine) as s:
        email = role + secrets.token_hex(3) + "@example.test"
        u = User(
            email=email,
            name=role,
            password=ph.hash(P),
            role=role,
            verified=1,
            approved=1,
            institution=inst,
            public_id="TEST-" + secrets.token_hex(8),
        )
        s.add(u)
        s.commit()
        return email


def test_end_to_end(capsys):
    with TestClient(app) as admin, TestClient(app) as pat, TestClient(app) as other, TestClient(
        app
    ) as doc, TestClient(app) as lab, TestClient(app) as staff, TestClient(app) as outsider:
        assert admin.get("/api/v1/health").status_code == 200
        assert pat.get("/api/v1/records").status_code == 401
        assert (
            pat.post(
                "/api/v1/auth/register",
                json={
                    "name": "Bad Admin",
                    "email": "bad@example.test",
                    "password": P,
                    "role": "security_admin",
                },
            ).status_code
            == 403
        )
        a = sign(admin, make_admin())
        hospital = post(
            admin,
            "/institutions",
            {
                "name": "Test hospital",
                "hospital_id": "TEST-H",
                "kind": "hospital",
                "location": "Test",
                "verification": "test-only evidence",
                "departments": ["General"],
            },
        )["id"]
        labinst = post(
            admin,
            "/institutions",
            {
                "name": "Test laboratory",
                "hospital_id": "TEST-L",
                "kind": "laboratory",
                "location": "Test",
                "verification": "test-only evidence",
            },
        )["id"]
        account(pat, capsys, "patient@example.test")
        p = sign(pat, "patient@example.test")
        account(other, capsys, "other@example.test")
        o = sign(other, "other@example.test")
        account(
            doc,
            capsys,
            "doctor@example.test",
            "doctor",
            hospital,
            {"registration": "test", "specialization": "General", "department": "General"},
        )
        assert doc.post(
            "/api/v1/auth/login",
            json={"role": "doctor", "email": "doctor@example.test", "password": P},
        ).json()["pending"]
        assert doc.get("/api/v1/records").status_code == 401
        account(lab, capsys, "lab@example.test", "lab", labinst, {"registration": "test"})
        with TestClient(app) as ha, TestClient(app) as la:
            sign(ha, make_admin("hospital_admin", hospital))
            sign(la, make_admin("hospital_admin", labinst))
            did = get(ha, "/admin/users")[0]["id"]
            lid = get(la, "/admin/users")[0]["id"]
            for wrong in [la]:
                assert (
                    wrong.post(
                        "/api/v1/admin/users/" + str(did), json={"action": "approve"}
                    ).status_code
                    == 403
                )
            post(ha, "/admin/users/" + str(did), {"action": "approve"})
            post(la, "/admin/users/" + str(lid), {"action": "approve"})
            assert get(doc, "/auth/status")["user"]["id"] == did
        staff_email = make_admin("staff", hospital)
        d = sign(doc, "doctor@example.test")
        l = sign(lab, "lab@example.test")
        st = sign(staff, staff_email)
        assert (
            pat.post(
                "/api/v1/slots", json={"starts": now() + 3600, "ends": now() + 5400}
            ).status_code
            == 403
        )
        starts = now() + 3600
        slot = post(doc, "/slots", {"starts": starts, "ends": starts + 1800})["id"]
        assert (
            doc.post(
                "/api/v1/slots", json={"starts": starts + 100, "ends": starts + 1800}
            ).status_code
            == 409
        )
        assert get(pat, "/doctors")[0]["id"] == d["id"]
        with ThreadPoolExecutor(max_workers=2) as pool:
            results = list(
                pool.map(
                    lambda c: c.post(
                        "/api/v1/appointments",
                        json={"slot": slot, "reason": "test visit", "key": secrets.token_hex(10)},
                    ),
                    [pat, other],
                )
            )
        assert sorted(r.status_code for r in results) == [200, 409], [
            (r.status_code, r.text) for r in results
        ]
        winner = pat if results[0].status_code == 200 else other
        win = p if winner is pat else o
        appt = get(winner, "/appointments")[0]["id"]
        assert lab.get("/api/v1/appointments").json() == []
        post(staff, "/appointments/" + str(appt), {"action": "Checked In"})
        post(doc, "/appointments/" + str(appt), {"action": "In Consultation"})
        post(doc, "/consultations/" + str(appt), {"notes": "Test clinical note", "confirm": True})
        post(doc, "/appointments/" + str(appt), {"action": "Completed"})
        image = io.BytesIO()
        Image.new("RGB", (20, 20), "white").save(image, "PNG")
        raw = image.getvalue()
        r = pat.post(
            "/api/v1/records",
            data={"category": "Blood test"},
            files={"file": ("test.png", raw, "image/png")},
        )
        assert r.status_code == 200, r.text
        rid = r.json()["id"]
        assert other.get(f"/api/v1/records/{rid}/download").status_code == 403
        assert doc.get(f"/api/v1/records/{rid}/download").status_code == 403
        g = post(
            doc,
            "/consents",
            {
                "patient_id": p["public_id"],
                "kind": "read",
                "record": rid,
                "hours": 2,
                "purpose": "Test followup",
            },
        )["id"]
        post(pat, "/consents/" + str(g), {"action": "approved", "hours": 1})
        assert doc.get(f"/api/v1/records/{rid}/download").content == raw
        assert post(pat, f"/records/{rid}/verify", {})["integrity"] == "match"
        assert post(pat, f"/records/{rid}/forensics", {})["authenticity"].startswith("Unverified")
        post(pat, "/consents/" + str(g), {"action": "revoked"})
        assert doc.get(f"/api/v1/records/{rid}/download").status_code == 403
        g2 = post(
            lab,
            "/consents",
            {
                "patient_id": p["public_id"],
                "kind": "upload",
                "hours": 1,
                "purpose": "Test lab report",
            },
        )["id"]
        post(pat, "/consents/" + str(g2), {"action": "approved"})
        r = lab.post(
            "/api/v1/records",
            data={"category": "Laboratory report", "grant": g2},
            files={"file": ("lab.png", raw, "image/png")},
        )
        assert r.status_code == 200, r.text
        assert (
            lab.post(
                "/api/v1/records",
                data={"category": "Laboratory report", "grant": g2},
                files={"file": ("lab.png", raw, "image/png")},
            ).status_code
            == 403
        )
        assert len(get(pat, "/records")) >= 2
        with Session(engine) as s:
            record = s.get(Record, rid)
            path = DATA / "vault" / record.blob
            encrypted = path.read_bytes()
            assert raw not in encrypted
            path.write_bytes(encrypted[:-1] + bytes([encrypted[-1] ^ 1]))
        assert pat.post(f"/api/v1/records/{rid}/verify", json={}).status_code == 409
        emergency = post(
            pat,
            "/emergencies",
            {"institution": hospital, "description": "Test request", "location": "Test"},
        )["id"]
        assert get(lab, "/emergencies") == []
        post(staff, "/emergencies/" + str(emergency), {"action": "acknowledged"})
        post(pat, "/emergencies/" + str(emergency), {"action": "cancelled"})
        assert get(admin, "/security/risk")["scores"]
        assert any(a["action"] == "integrity_failure" for a in get(admin, "/audit"))
        assert outsider.get("/api/v1/admin/users").status_code == 401
        # CSRF is mandatory, even with valid session cookie.
        old = pat.headers.pop("X-CSRF-Token")
        assert pat.post("/api/v1/auth/logout").status_code == 403
        pat.headers["X-CSRF-Token"] = old
        post(pat, "/auth/logout", {})
        assert pat.get("/api/v1/auth/me").status_code == 401


def test_password_recovery_mfa(capsys):
    with TestClient(app) as c:
        email = "recover@example.test"
        account(c, capsys, email)
        u = sign(c, email)
        e = post(c, "/auth/mfa/start", {"email": email, "password": P})
        secret = base64.b32decode(e["secret"])
        b = hmac.new(secret, struct.pack(">Q", now() // 30), hashlib.sha1).digest()
        offset = b[-1] & 15
        code = f'{(struct.unpack(">I",b[offset:offset+4])[0]&0x7fffffff)%1000000:06d}'
        post(c, "/auth/mfa/confirm", {"encrypted": e["encrypted"], "code": code})
        post(c, "/auth/logout", {})
        assert (
            c.post(
                "/api/v1/auth/login", json={"role": "patient", "email": email, "password": P}
            ).status_code
            == 401
        )
        sign(c, email, mfa=code)
        post(c, "/auth/recover", {"email": email})
        token = capsys.readouterr().out.strip().split()[-1]
        post(
            c, "/auth/reset", {"email": email, "password": "New-Test-Password!2026", "code": token}
        )
        assert c.get("/api/v1/auth/me").status_code == 401
        assert (
            c.post(
                "/api/v1/auth/login",
                json={"role": "patient", "email": email, "password": P, "mfa": code},
            ).status_code
            == 401
        )
        sign(c, email, "New-Test-Password!2026", code)


def test_identity_scope_and_waiting(capsys):
    from app.main import Rate

    with Session(engine) as s:
        s.query(Rate).delete()
        s.commit()  # Independent scenario on the same test client address
    with TestClient(app) as operator, TestClient(app) as manager, TestClient(app) as lab:
        sign(operator, make_admin())
        h = post(
            operator,
            "/institutions",
            {
                "name": "Simulation",
                "hospital_id": "QA-001",
                "kind": "hospital",
                "location": "Local",
                "verification": "test only",
            },
        )["id"]
        data = {
            "email": "manager@example.test",
            "name": "Manager",
            "phone": "+919800000001",
            "role": "hospital_admin",
            "password": P,
            "confirm": P,
            "hospital_id": "invalid",
        }
        assert manager.post("/api/v1/auth/register", json=data).status_code == 422
        data["hospital_id"] = "qa-001"
        post(manager, "/auth/register", data)
        code = capsys.readouterr().out.strip().split()[-1]
        post(manager, "/auth/verify", {"email": data["email"], "code": code})
        login = {"email": "9800000001", "role": "hospital_admin", "password": P}
        assert (
            manager.post("/api/v1/auth/login", json={**login, "role": "patient"}).status_code == 401
        )
        r = post(manager, "/auth/login", login)
        assert r["pending"]
        manager.headers["X-CSRF-Token"] = r["csrf"]
        assert manager.get("/api/v1/admin/users").status_code == 401
        uid = next(x["id"] for x in get(operator, "/admin/users") if x["email"] == data["email"])
        post(operator, f"/admin/users/{uid}", {"action": "approve"})
        assert get(manager, "/auth/status")["user"]["institution"] == h
        labdata = {
            **data,
            "role": "lab",
            "email": "lab-test@example.test",
            "institution": h,
            "details": {"registration": "STAFF-01"},
        }
        assert lab.post("/api/v1/auth/register", json=labdata).status_code == 409
        labdata["phone"] = "9800000002"
        assert (
            lab.post("/api/v1/auth/register", json={**labdata, "confirm": "wrong"}).status_code
            == 422
        )
        post(lab, "/auth/register", labdata)
        code = capsys.readouterr().out.strip().split()[-1]
        post(lab, "/auth/verify", {"email": labdata["email"], "code": code})
        assert post(lab, "/auth/login", {"email": labdata["email"], "password": P, "role": "lab"})[
            "pending"
        ]
        [candidate] = get(manager, "/admin/users")
        post(manager, "/admin/users/" + str(candidate["id"]), {"action": "approve"})
        assert get(lab, "/auth/status")["user"]["role"] == "lab"
        post(manager, "/admin/users/" + str(candidate["id"]), {"action": "disable"})
        assert lab.get("/api/v1/auth/status").status_code == 401


def test_local_extended_workflows(monkeypatch):
    import app.main as m

    monkeypatch.setattr(m, "local_mode", True)
    with TestClient(app) as op, TestClient(app) as mgr, TestClient(app) as doc, TestClient(
        app
    ) as second, TestClient(app) as staff, TestClient(app) as patient:
        with Session(engine) as s:
            s.query(m.Rate).delete()
            s.commit()
        sign(op, make_admin())
        h = post(
            op,
            "/institutions",
            {
                "name": "QA Hospital",
                "hospital_id": "LOCAL-990",
                "kind": "hospital",
                "location": "Local",
                "verification": "test",
            },
        )["id"]
        sign(mgr, make_admin("hospital_admin", h))

        def register(client, n, role):
            email = f"synthetic-{n}@example.test"
            payload = dict(
                name="Example " + str(n),
                email=email,
                phone="988440000" + str(n),
                role=role,
                password=P,
                confirm=P,
                institution=h,
                details=dict(
                    dob="2000-01-01",
                    gender="Other",
                    blood_group="Unknown",
                    emergency_contact="9712345678",
                    registration="SYN" + str(n),
                    experience=5,
                    fee=9000,
                ),
            )
            assert post(client, "/auth/register", payload)["saved"]
            if role != "patient":
                pending = post(client, "/auth/login", dict(email=email, role=role, password=P))
                assert pending["pending"]
                who = next(x for x in get(mgr, "/admin/users") if x["email"] == email)
                post(mgr, "/admin/users/" + str(who["id"]), {"action": "approve"})
            return sign(client, email)

        d = register(doc, 1, "doctor")
        register(second, 2, "doctor")
        register(staff, 3, "staff")
        p = register(patient, 4, "patient")
        assert post(staff, "/patient-match", dict(patient_id=p["public_id"], last4="0004"))[
            "message"
        ]
        post(mgr, "/operations", dict(departments="General, Imaging"))
        post(
            mgr,
            "/operations",
            dict(
                id=d["id"],
                department="Imaging",
                designation="Specialist",
                specialization="Radiology",
            ),
        )
        assert get(mgr, "/operations")["departments"] == ["General", "Imaging"]
        assert staff.get("/api/v1/operations").status_code == 403
        t = now() + 600

        def add(c, when):
            return post(c, "/slots", dict(starts=when, ends=when + 1200))["id"]

        def book_slot(slot):
            return patient.post(
                "/api/v1/appointments",
                json=dict(slot=slot, key=secrets.token_hex(12), reason="Synthetic"),
            )

        first = book_slot(add(doc, t)).json()
        assert book_slot(add(second, t + 500)).status_code == 409
        a = book_slot(add(second, t + 4800)).json()
        replace = add(doc, t + 4500)
        assert (
            staff.post(
                "/api/v1/appointments/" + str(first["id"]),
                json={"action": "reschedule", "slot": replace},
            ).status_code
            == 409
        )
        path = "/appointments/" + str(first["id"])
        post(staff, path, dict(action="reschedule", slot=add(doc, t + 1200)))
        m.tick()
        m.tick()
        assert sum("Reminder" in x["data"]["message"] for x in get(patient, "/notifications")) == 2
        post(staff, path, dict(action="Checked In"))
        assert get(staff, "/queue")[0]["id"] == first["id"]
        urgent = dict(patient_id=p["public_id"], reason="Urgent simulated assessment")
        assert doc.post("/api/v1/urgent", json=urgent).status_code == 403
        assert (
            patient.patch(
                "/api/v1/profile", json={"emergency_share": True, "allergies": "Test only"}
            ).status_code
            == 200
        )
        assert second.post("/api/v1/urgent", json=urgent).status_code == 403
        post(doc, "/urgent", urgent)
        key = "/urgent/" + str(get(doc, "/urgent")[0]["id"])
        assert post(doc, key, {"action": "view"})["allergies"] == "Test only"
        assert second.post("/api/v1" + key, json={"action": "view"}).status_code == 403
        post(patient, key, {"action": "revoke"})
        assert doc.post("/api/v1" + key, json={"action": "view"}).status_code == 403
        post(doc, "/urgent", urgent)
        key = "/urgent/" + str(get(doc, "/urgent")[0]["id"])
        with monkeypatch.context() as c:
            c.setattr(m, "now", lambda: now() + 901)
            assert doc.post("/api/v1" + key, json={"action": "view"}).status_code == 403
        inc = get(op, "/incidents")[0]
        post(
            op,
            "/incidents/" + str(inc["id"]),
            {"status": "resolved", "note": "Reviewed synthetic case"},
        )
        assert get(op, "/incidents")[0]["status"] == "resolved"
        assert staff.get("/api/v1/incidents").status_code == 403
        post(doc, path, {"action": "In Consultation"})
        post(doc, path, {"action": "followup", "confirmed": True, "slot": add(doc, t + 8000)})
        assert len(get(patient, "/appointments")) == 3
        import fitz

        with fitz.open() as pdf:
            pdf.new_page().insert_text((80, 80), "CBC test for a fictional person")
            pdf.new_page().insert_text((80, 80), "Page 2")
            raw = pdf.tobytes()
        rec = patient.post(
            "/api/v1/records",
            data={"category": "Blood test"},
            files={"file": ("sample.pdf", raw, "application/pdf")},
        ).json()["id"]
        path = f"/records/{rec}"
        assert get(patient, path + "/preview?page=2")["pages"] == 2
        assert doc.get("/api/v1" + path + "/preview").status_code == 403
        content = post(patient, path + "/forensics", {})["extracted_text"]
        assert "Blood cell" in post(patient, "/summary", dict(text=content))["explanation"]
        assert (
            "ರಕ್ತ"
            in post(patient, "/summary", dict(text=content, language="Kannada"))["explanation"]
        )
        g = post(
            staff,
            "/consents",
            dict(patient_id=p["public_id"], kind="upload", hours=1, purpose="Example"),
        )
        post(patient, "/consents/" + str(g["id"]), {"action": "approved"})
        r = staff.post(
            "/api/v1/records",
            data={"category": "Laboratory report", "grant": g["id"]},
            files={"file": ("lab.pdf", raw, "application/pdf")},
        )
        assert r.status_code == 200
        assert (
            get(staff, "/consents")[0]["receipt"]["code"]
            == get(patient, "/consents")[0]["receipt"]["code"]
        )
        assert get(staff, "/records") == []
        for i in range(3):
            assert (
                patient.post(
                    "/api/v1/auth/login",
                    json=dict(role="patient", email=p["email"], password="wrong"),
                ).status_code
                == 401
            )
        assert any(i["data"]["title"] == "Repeated access failures" for i in get(op, "/incidents"))
        with Session(engine) as s:
            for i in range(12):
                s.add(
                    m.Audit(
                        actor=8000 + i,
                        created=now(),
                        action="example",
                        outcome="ok",
                        subject="test",
                    )
                )
            s.commit()
        assert "margin" in get(op, "/security/risk")["scores"][0]


def test_v2_features_booking_companion_direct_approvals_and_audit(monkeypatch):
    import app.main as m
    from datetime import datetime, timedelta

    monkeypatch.setattr(m, "local_mode", True)
    with TestClient(app) as op, TestClient(app) as doc, TestClient(app) as lab, TestClient(
        app
    ) as pat, TestClient(app) as other:
        with Session(engine) as s:
            s.query(m.Rate).delete()
            s.commit()
        sign(op, make_admin())
        hosp = post(
            op,
            "/institutions",
            {
                "name": "V2 Hospital",
                "hospital_id": "V2-H01",
                "kind": "hospital",
                "location": "Local",
                "verification": "test",
            },
        )["id"]
        lab_inst = post(
            op,
            "/institutions",
            {
                "name": "V2 Lab",
                "hospital_id": "V2-L01",
                "kind": "laboratory",
                "location": "Local",
                "verification": "test",
            },
        )["id"]

        def reg(c, idx, role, inst=None):
            email = f"v2-{idx}@example.test"
            payload = dict(
                name=f"V2 User {idx}",
                email=email,
                phone=f"987650000{idx}",
                role=role,
                password=P,
                confirm=P,
                institution=inst,
                details=dict(
                    dob="1999-05-05",
                    gender="Male",
                    blood_group="B+",
                    emergency_contact="9876500099",
                    registration=f"LIC-V2-{idx}",
                    specialization="Cardiology",
                    experience=6,
                    fee=50000,
                ),
            )
            assert post(c, "/auth/register", payload)["saved"]
            return email

        doc_email = reg(doc, 1, "doctor", hosp)
        lab_email = reg(lab, 2, "lab", lab_inst)
        pat_email = reg(pat, 3, "patient")
        other_email = reg(other, 4, "patient")

        # Security Admin can approve pending Doctor and Lab staff accounts directly.
        all_users = get(op, "/admin/users")
        did = next(x["id"] for x in all_users if x["email"] == doc_email)
        lid = next(x["id"] for x in all_users if x["email"] == lab_email)
        post(op, f"/admin/users/{did}", {"action": "approve", "note": "Verified by admin"})
        post(op, f"/admin/users/{lid}", {"action": "approve", "note": "Verified by admin"})

        d = sign(doc, doc_email)
        l = sign(lab, lab_email)
        p = sign(pat, pat_email)
        sign(other, other_email)

        # Weekly availability & date-based slot booking -> Pending Approval -> Doctor confirms.
        tomorrow = datetime.now(m.IST).date() + timedelta(days=1)
        doc.put(
            "/api/v1/me/availability",
            json={"slot_minutes": 30, "windows": [{"day": tomorrow.weekday(), "start": "10:00", "end": "12:00"}]},
        )
        assert any(x["public_id"] == d["public_id"] for x in get(pat, f"/doctors?q={d['public_id']}"))
        assert any(x["public_id"] == d["public_id"] for x in get(pat, "/doctors?q=LIC-V2-1"))
        day_slots = get(pat, f"/doctors/{d['public_id']}/slots?date={tomorrow.isoformat()}")
        assert len(day_slots) == 4 and all(s["available"] for s in day_slots)
        booked = post(
            pat,
            "/appointments/book-slot",
            {
                "doctor_id": d["public_id"],
                "date": tomorrow.isoformat(),
                "time": "10:00",
                "reason": "Routine heart check",
                "key": secrets.token_hex(12),
            },
        )
        assert booked["status"] == "Pending Approval"
        # Doctor sees it directly with formatted date & time labels; admin does not receive approval notice.
        doc_appts = get(doc, "/appointments")
        assert any(a["id"] == booked["id"] and a["date"] == tomorrow.isoformat() and a["time"] == "10:00" and a["patient_name"] for a in doc_appts)
        # Flexible DD-MM-YYYY date parsing works on slots endpoint too.
        dmy = tomorrow.strftime("%d-%m-%Y")
        assert len(get(pat, f"/doctors/{d['public_id']}/slots?date={dmy}")) == 4
        # Doctor confirms directly (never reaches admin).
        assert post(doc, f"/appointments/{booked['id']}", {"action": "Confirmed", "note": "See you at 10"})["status"] == "Confirmed"
        # Custom appointment request (when doctor has no matching weekly slot) also works and appears in doctor page.
        day_after = tomorrow + timedelta(days=1)
        custom_appt = post(
            pat,
            "/appointments/book-slot",
            {
                "doctor_id": d["public_id"],
                "date": day_after.strftime("%d/%m/%Y"),
                "time": "14:30",
                "reason": "Follow-up request",
                "custom": True,
                "key": secrets.token_hex(12),
            },
        )
        assert custom_appt["status"] == "Pending Approval"
        assert any(a["id"] == custom_appt["id"] and a["date"] == day_after.isoformat() and a["time"] == "14:30" for a in get(doc, "/appointments"))
        assert not any("appointment approval" in n["data"]["message"].lower() for n in get(op, "/notifications"))

        # Upload a PDF with HbA1c & ECG terms so companion/explain work.
        import fitz

        with fitz.open() as pdf:
            pdf.new_page().insert_text((50, 50), "Patient report mentions HbA1c and ECG evaluation.")
            pdf_bytes = pdf.tobytes()
        rec = pat.post(
            "/api/v1/records",
            data={"category": "Blood test"},
            files={"file": ("report.pdf", pdf_bytes, "application/pdf")},
        ).json()["id"]

        # Patient direct approval requests to Doctor and Lab staff (NOT reaching Admin).
        op_notif_before = len(get(op, "/notifications"))
        g_doc = post(
            pat,
            "/consents",
            {
                "provider_id": d["public_id"],
                "kind": "read",
                "document_ids": [rec],
                "purpose": "Share HbA1c report directly",
                "hours": 12,
            },
        )
        g_lab = post(
            pat,
            "/consents",
            {
                "provider_id": l["public_id"],
                "kind": "upload",
                "report_title": "Follow-up Lipid Panel",
                "purpose": "Direct lab upload approval",
                "hours": 24,
            },
        )
        assert g_doc["initiated_by"] == "patient"
        assert g_lab["initiated_by"] == "patient"
        assert op.get("/api/v1/consents").json() == []
        assert len(get(op, "/notifications")) == op_notif_before
        # Doctor and Lab staff approve their direct patient requests.
        post(doc, f"/consents/{g_doc['id']}", {"action": "approved"})
        post(lab, f"/consents/{g_lab['id']}", {"action": "approved"})
        assert doc.get(f"/api/v1/records/{rec}/download").content == pdf_bytes
        # Lab uploads report once using direct approval.
        up = lab.post(
            "/api/v1/records",
            data={"category": "Laboratory report", "grant": g_lab["id"]},
            files={"file": ("lipid.pdf", pdf_bytes, "application/pdf")},
        )
        assert up.status_code == 200

        # Multilingual offline AI companion & medical term explanation.
        c_en = post(pat, "/companion/chat", {"message": "What is HbA1c?", "lang": "en"})
        c_hi = post(pat, "/companion/chat", {"message": "HbA1c क्या है?", "lang": "hi"})
        c_kn = post(pat, "/companion/chat", {"message": "HbA1c ಎಂದರೇನು?", "lang": "kn"})
        assert "blood sugar" in c_en["reply"].lower()
        assert "रक्त" in c_hi["reply"] or "ब्लड" in c_hi["reply"]
        assert "ಸಕ್ಕರೆ" in c_kn["reply"]
        safety = post(pat, "/companion/chat", {"message": "What medicine should I take for chest pain?", "lang": "en"})
        assert safety.get("disclaimer") is True
        exp = get(pat, f"/records/{rec}/explain?lang=en")
        found_terms = {t["term"] for t in exp["terms"]}
        assert "hba1c" in found_terms and "ecg" in found_terms

        # Hash-chained audit log verification & AI evaluation/simulation.
        assert get(op, "/audit/verify")["ok"] is True
        assert get(op, "/security/ai/evaluation")["recall"] >= 0.8
        assert len(post(op, "/security/ai/simulate", {})) == 4
        assert len(get(pat, "/me/history")) >= 1

        # 5-failure account lockout.
        for _ in range(5):
            assert (
                other.post(
                    "/api/v1/auth/login",
                    json={"role": "patient", "email": other_email, "password": "wrong-password!"},
                ).status_code
                == 401
            )
        locked = other.post(
            "/api/v1/auth/login",
            json={"role": "patient", "email": other_email, "password": P},
        )
        assert locked.status_code == 429
