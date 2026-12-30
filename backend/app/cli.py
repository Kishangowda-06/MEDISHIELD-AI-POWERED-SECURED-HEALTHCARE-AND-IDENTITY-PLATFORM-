import argparse, getpass, json, secrets
from sqlalchemy import select
from sqlalchemy.orm import Session
from .main import Base, engine, User, Institution, ph, email_ok, password_ok, audit, PROD


def main():
    p = argparse.ArgumentParser()
    p.add_argument("command", choices=["init-db", "create-admin"])
    p.add_argument("--email")
    p.add_argument("--name")
    p.add_argument("--role", choices=["security_admin", "hospital_admin"], default="security_admin")
    p.add_argument("--institution", type=int)
    a = p.parse_args()
    if a.command == "init-db":
        Base.metadata.create_all(engine)
        print("Database initialized")
        return
    if not a.email or not a.name:
        p.error("--email and --name required")
    e = email_ok(a.email)
    pw = getpass.getpass("New password (12+ characters): ")
    password_ok(pw)
    if pw != getpass.getpass("Confirm password: "):
        raise SystemExit("Passwords do not match")
    with Session(engine) as s:
        if s.scalar(select(User).where(User.email == e)):
            raise SystemExit("Account exists")
        if a.role == "hospital_admin" and (
            not a.institution or not s.get(Institution, a.institution)
        ):
            raise SystemExit("Verified institution ID required")
        u = User(
            email=e,
            name=a.name,
            password=ph.hash(pw),
            role=a.role,
            verified=1,
            approved=1,
            institution=a.institution,
            public_id="MS-" + secrets.token_hex(8).upper(),
            details=json.dumps({}),
        )
        s.add(u)
        s.flush()
        audit(s, u, "operator_provisioned")
        s.commit()
        print(
            "Administrator provisioned. Operator must independently verify identity; enable MFA in settings."
        )


if __name__ == "__main__":
    main()
