<div align="center">

<img src="frontend/public/icon.svg" alt="MediShield Logo" width="88" />

# MediShield

### **Your Health. Our Priority.**
*Secure Healthcare. Smarter Protection. Better Tomorrow.*

**AI-Powered Healthcare Security, Smart Appointments & Emergency Medical Access**

<br />

![FastAPI](https://img.shields.io/badge/FastAPI-0.128.2-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-18.3-2563EB?style=for-the-badge&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-336791?style=for-the-badge&logo=postgresql&logoColor=white)
![SQLAlchemy](https://img.shields.io/badge/SQLAlchemy-2.0-D71F00?style=for-the-badge)
![scikit-learn](https://img.shields.io/badge/scikit--learn-1.8-F7931E?style=for-the-badge&logo=scikitlearn&logoColor=white)
![Encryption](https://img.shields.io/badge/Vault-AES--256--GCM-087E76?style=for-the-badge)
![Integrity](https://img.shields.io/badge/Audit-SHA--256%20Chain-06B6D4?style=for-the-badge)

</div>

---

> **Educational Prototype Notice:** Use fictional people, institutions, and sample documents only. MediShield has no government registry integration, clinical certification, or emergency dispatch service. In a real medical emergency, always call local emergency services (**112** in India).

---

## Table of Contents

- [Overview](#overview)
- [Key Features](#key-features)
- [Portal Roles & Access Control](#portal-roles--access-control)
- [System Architecture](#system-architecture)
- [Security Design](#security-design)
- [Project Structure](#project-structure)
- [Quick Start](#quick-start)
  - [Option 1: Windows One-Click Launcher](#option-1-windows-one-click-launcher)
  - [Option 2: Local PostgreSQL 17 (Portable)](#option-2-local-postgresql-17-portable)
  - [Option 3: Docker Compose + PostgreSQL 17 + Mailpit](#option-3-docker-compose--postgresql-17--mailpit)
  - [Option 4: Manual Development Setup](#option-4-manual-development-setup)
- [Database Migrations & SQLite → PostgreSQL](#database-migrations--sqlite--postgresql)
- [API Overview](#api-overview)
- [Environment Variables](#environment-variables)
- [Testing & Build Verification](#testing--build-verification)
- [Mobile / PWA Support](#mobile--pwa-support)
- [Production Considerations](#production-considerations)
- [License & Third-Party Notices](#license--third-party-notices)

---

## Overview

**MediShield** is a full-stack, consent-first healthcare security platform built with **FastAPI**, **React + TypeScript (Vite)**, **SQLAlchemy 2 + Alembic**, and **PostgreSQL 17** (with SQLite supported for lightweight local development).

It brings together:
- **Five role-separated portals** (`patient`, `doctor`, `staff`, `lab`, `hospital_admin`, plus platform `security_admin`).
- **AES-256-GCM encrypted medical document vault** with **SHA-256 integrity verification** on every read.
- **Direct Patient ↔ Doctor / Lab Staff approval requests** — routed strictly between the involved parties and **never exposed to administrators**.
- **Weekly availability appointment scheduling** with date-based slot generation, atomic conflict prevention, and doctor approval (`Pending Approval` → `Confirmed` / `Declined`).
- **Voice input AI speech & offline multilingual healthcare companion** in **English, हिन्दी (Hindi), and ಕನ್ನಡ (Kannada)**.
- **Hash-chained tamper-evident audit log** and **Isolation Forest behavioural anomaly monitoring** (review-only — never silently blocks care).
- **Opt-in 15-minute emergency summary access** and hospital coordination workflows.

---

## Key Features

### 1. Front Page & Authentication UI
- Clean light aqua-white MediShield interface with glowing shield + ECG emblem, main & supporting taglines, frosted **glassmorphism login card with animated glowing cyan/teal borders**, and **animated ECG wave + flowing cyan/teal medical waves** along the bottom.
- Role selection for Patient, Doctor, Administrator, Hospital Staff, and Lab Staff.
- Indian mobile (`+91` 10-digit) **or** email login, password visibility toggle, optional **TOTP MFA** authenticator code, password recovery/reset, and live polling verification waiting screen.

### 2. Smart Doctor Appointments
- Doctors configure **weekly recurring availability windows** (`10 / 15 / 20 / 30 / 45 / 60` min slots) with overlap validation — or publish individual one-off slots.
- Patients search verified doctors by **name, hospital, MediShield ID (`MS-…`), or licence ID**.
- Date-based slot picker (up to 90 days ahead, validated in IST) merges weekly windows and manual slots, marking taken or past slots unavailable.
- Booking via `POST /api/v1/appointments/book-slot` uses atomic slot creation, idempotency keys, and overlap checks for both doctor and patient.
- New slot bookings start as **`Pending Approval`** directly in the doctor's portal (`Approve / Confirm` or `Decline` with optional note) — **never routed to the administrator**. Declining or cancelling immediately frees the slot.
- Supports check-in queue, live consultation notes (immutable encrypted PDF), follow-up booking, rescheduling, and automated 24h / 1h in-app reminders.

### 3. Direct Patient ↔ Doctor & Lab Staff Approval Requests
- **Zero-admin-visibility consent routing:** Patients can send direct approval requests to verified Doctors (`read`) or Lab/Hospital Staff (`upload`) via `GET /api/v1/providers` and `POST /api/v1/consents` (`initiated_by="patient"`).
- Providers can send requests with optional **patient full-name verification**, record **category chips**, **report title**, purpose, duration (1–720 hours), and **Withdraw** while pending.
- Patients can pick **exact documents** to share when approving a doctor's read request, set shorter expiry durations, or **revoke** access immediately.
- Lab/hospital staff uploads use **single-use upload grants** with SHA-256 verification and generate a delivery receipt (`MSR-…`).
- **Administrators never receive or view patient-to-doctor / patient-to-lab approval requests** or patient medical document contents.

### 4. Encrypted Medical Vault & Forensics
- Supports PDF, PNG, and JPEG uploads up to **10 MiB** (validated by file signature, PDF encryption/embedded-file checks, and image dimensions; optional ClamAV hook via `CLAMAV_COMMAND`).
- Bytes are sealed with **AES-256-GCM** using associated data (`blob` ID); plaintext **SHA-256** digest is saved and re-verified on every preview, download, and integrity check.
- Persistent `integrity_ok` and `last_verified_at` badges.
- **Document Forensics:** Extracts up to 5 PDF text pages (or first scanned page / image via optional Tesseract OCR), reports PDF timestamp differences, and detects duplicate SHA-256 hashes inside a patient's vault. Indicators assist human review and do not establish clinical authenticity.

### 5. Voice Input AI Speech & Offline Multilingual Companion
- **Fully offline healthcare companion** (`backend/app/companion_v2.py`) in **English (`en`)**, **हिन्दी (`hi`)**, and **ಕನ್ನಡ (`kn`)**.
- Explains **29 common medical terms** (e.g., HbA1c, CBC, ECG, MRI, cholesterol, SpO2, thyroid, creatinine) and answers MediShield workflow questions.
- Refuses personal diagnosis/dosage queries with a localized safety disclaimer and emergency **112** notice.
- **Browser Voice Input (`SpeechRecognition`)** with live listening/stop state and automatic AI companion reply.
- **Read Aloud (`speechSynthesis`)** with smart voice selection fallback across local and browser voices plus `autoSpeak` toggle.
- **`GET /api/v1/records/{id}/explain?lang=en|hi|kn`** highlights and explains medical terms directly inside authorized uploaded reports.
- Optional **Gemini external chat** is disabled unless `GEMINI_API_KEY` and `GEMINI_MODEL` are configured and requires explicit per-request consent (never transmits vault files).

### 6. Hash-Chained Audit Log & AI Anomaly Monitoring
- Every significant event is appended to `audit` with a **SHA-256 hash chain** (`prev_hash` + `hash`). Security admins can verify chain integrity in one click (`GET /api/v1/audit/verify`).
- Patients have a dedicated **Who accessed my records** view (`GET /api/v1/me/history`).
- **Risk Monitor:** 24-hour rule-based risk score (denials, integrity failures, record reads, overnight logins, emergency lookups) plus **Isolation Forest** outlier detection when ≥ 10 active actors exist.
- **Model Evaluation & Simulation** (`backend/app/anomaly_v2.py`): Synthetic baseline training (4,000 rows, 5 features), precision/recall evaluation endpoint, and synthetic test scenario simulation (clearly tagged `"simulation"`, never touching patient records).
- Monitoring alerts **never** grant or block clinical access automatically.

### 7. Emergency Medical Access
- Patients opt in to emergency summary sharing (`blood_group`, `allergies`, `conditions`, `medications`, `emergency_contact`) in Settings and can revoke at any time.
- Verified doctors during a current checked-in visit or active shared hospital emergency request can unlock the limited summary for up to **15 minutes** (with mandatory justification, auditing, and incident review).

---

## Portal Roles & Access Control

| Role | Code | Key Capabilities |
| :--- | :--- | :--- |
| **Patient** | `patient` | Manage encrypted vault, verify SHA-256, book appointments, send/decide direct approvals, voice AI companion, access history, emergency opt-in |
| **Doctor** | `doctor` | Set weekly availability & slots, approve/decline appointment requests, direct patient record approvals, clinical encounter PDFs, 15-min emergency summary |
| **Hospital Staff** | `staff` | Check-in queue, reschedule visits, coordinate emergencies, single-use report upload requests with patient |
| **Lab Staff** | `lab` | Direct patient report upload approval requests, single-use encrypted report delivery with receipt codes |
| **Hospital Admin** | `hospital_admin` | Approve/disable doctors, staff & lab accounts **at own institution**, manage departments, team profiles, queue & operational stats |
| **Security Admin** | `security_admin` | Manage verified institutions, approve/reject/disable pending hospital admins and doctor/lab/staff accounts, view hash-chained audit log, verify chain, review incidents, evaluate/simulate AI risk monitor, view contact inquiries |

---

## System Architecture

```mermaid
flowchart TB
    subgraph Client["Frontend (React 18 + TypeScript + Vite PWA)"]
        Entry["Entry.tsx / entry.css<br/>Glassmorphism Auth & ECG Waves"]
        Portals["main.tsx / style.css<br/>5 Role-Separated Portals + Voice AI"]
    end

    subgraph API["FastAPI Backend (backend/app/main.py)"]
        Auth["Auth & Zero-Trust Middleware<br/>Argon2 · CSRF · HttpOnly Strict · TOTP MFA · Lockout"]
        Care["Appointments & Availability<br/>Weekly Windows · Conflict Checks · Pending Approval"]
        Consent["Direct Consent Engine<br/>Patient ↔ Doctor / Lab (No Admin Routing)"]
        Vault["Encrypted Vault & Forensics<br/>AES-256-GCM · SHA-256 · PyMuPDF · Tesseract OCR"]
        AI["Offline Companion & Anomaly Engine<br/>companion_v2.py (EN/HI/KN) · anomaly_v2.py"]
        Audit["Hash-Chained Audit Log<br/>prev_hash + SHA-256 Verification"]
    end

    subgraph Storage["Persistence Layer"]
        DB["PostgreSQL 17 / SQLite<br/>(SQLAlchemy 2 + Alembic 0001–0003)"]
        Disk["Encrypted Vault Blobs<br/>(data/vault/* + document.key)"]
    end

    Entry --> Auth
    Portals --> Auth
    Auth --> Care & Consent & Vault & AI & Audit
    Care & Consent & Audit --> DB
    Vault --> Disk
    Vault --> DB
```

---

## Security Design

| Control | Implementation |
| :--- | :--- |
| **Password Hashing** | Argon2id (`argon2-cffi`), 12–128 char policy |
| **Brute-Force Lockout** | 5 consecutive failed login attempts lock the account for 15 minutes (`HTTP 429`) + per-IP/identity rate limits |
| **Session Security** | Server-side DB sessions, `HttpOnly`, `SameSite=Strict`, `Secure` in production, instant session revocation |
| **CSRF Protection** | Mandatory `X-CSRF-Token` header verified via `hmac.compare_digest` on all state-changing calls |
| **MFA** | Optional TOTP authenticator enrollment with AES-256-GCM-sealed secret |
| **Encryption at Rest** | AES-256-GCM per-file encryption with random 12-byte nonce & blob-bound associated data |
| **Tamper Detection** | Plaintext SHA-256 digest checked on every read; mismatches block release & create an integrity incident |
| **Audit Integrity** | Append-only SHA-256 hash chain across `audit` entries (`GET /api/v1/audit/verify`) |
| **HTTP Hardening** | CSP (`default-src 'self'; font-src 'self' data:; frame-ancestors 'none'`), `X-Frame-Options: DENY`, `nosniff`, `no-referrer`, `no-store` on `/api`, HSTS in production |
| **Production Guardrails** | Refuses to start with `APP_ENV=production` unless PostgreSQL, external `DOCUMENT_KEY`, `SMTP_HOST`, and `CLAMAV_COMMAND` are configured |

---

## Project Structure

```text
MediShield/
├── backend/
│   ├── alembic/
│   │   ├── env.py
│   │   └── versions/
│   │       ├── 0001_initial_medshield_schema.py
│   │       ├── 0002_identity.py
│   │       └── 0003_v2_features.py       # Audit chain, consent scoping, lockout, notes, integrity
│   ├── app/
│   │   ├── main.py                       # FastAPI app, models, auth, appointments, vault, consent, AI, audit
│   │   ├── companion_v2.py               # Offline EN/HI/KN medical glossary & MediShield companion
│   │   ├── anomaly_v2.py                 # Isolation Forest synthetic evaluation & simulation
│   │   ├── migrate_sqlite_to_pg.py       # One-shot SQLite → PostgreSQL migration + sequence reset
│   │   ├── setup_local.py                # Browser onboarding launcher (SQLite or PostgreSQL)
│   │   ├── setup_classic.py              # Optional CLI setup mode (--classic)
│   │   └── cli.py                        # Admin provisioning & DB init CLI
│   ├── tests/
│   │   └── test_workflows.py             # End-to-end security, booking, consent, AI & audit tests
│   ├── alembic.ini
│   ├── requirements.txt
│   ├── requirements-dev.txt
│   └── schema_postgresql.sql             # Reference PostgreSQL DDL (14 tables)
├── frontend/
│   ├── public/                           # PWA icons, manifest.webmanifest, sw.js
│   ├── src/
│   │   ├── Entry.tsx                     # Front page, taglines, glassmorphism auth card & ECG waves
│   │   ├── entry.css                     # Light aqua-white entry styling & bottom wave animations
│   │   ├── main.tsx                      # All 5 authenticated portals, booking, approvals & Voice AI
│   │   └── style.css                     # Dashboard layout, dark mode & polished gradient sidebar
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   └── vite.config.ts
├── infrastructure/
│   └── nginx.example.conf
├── scripts/
│   ├── configure.py                      # Generates .env with random POSTGRES_PASSWORD & DOCUMENT_KEY
│   ├── postgres-local.ps1                # Portable PostgreSQL 17 init / start / stop / status helper
│   └── start-local.ps1                   # Full dev dependency install, build, migrate & launch
├── documentation/
│   ├── FEATURE_COVERAGE.md
│   └── MASTER_PLAN.txt
├── .env.example
├── Dockerfile
├── docker-compose.yml
├── Start-MediShield.cmd
└── README.md
```

---

## Quick Start

### Option 1: Windows One-Click Launcher
Requires **64-bit Python 3.12+**:
```powershell
.\Start-MediShield.cmd
```
- Creates `.venv` and installs backend dependencies.
- Automatically starts portable PostgreSQL 17 if `pgsql\bin\pg_ctl.exe` is present; otherwise uses local SQLite.
- Runs `alembic upgrade head` and opens `http://127.0.0.1:8000` in your browser.
- On first launch (empty database), the browser opens the one-time setup form to create the platform operator and first fictional hospital.

### Option 2: Local PostgreSQL 17 (Portable)
If portable PostgreSQL 17 binaries are placed in `MediShield/pgsql`:
```powershell
python scripts/configure.py
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/postgres-local.ps1 -Action start
cd backend
..\.venv\Scripts\python.exe -m alembic upgrade head
..\.venv\Scripts\python.exe -m app.setup_local
```
Stop PostgreSQL anytime with:
```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/postgres-local.ps1 -Action stop
```

### Option 3: Docker Compose + PostgreSQL 17 + Mailpit
```powershell
python scripts/configure.py
docker compose up --build
```
- App: `http://127.0.0.1:8000`
- Mailpit dev mailbox: `http://127.0.0.1:8025`
- Provision the first administrator:
```powershell
docker compose exec app python -m app.cli create-admin --email admin@example.test --name "Platform Admin"
```

### Option 4: Manual Development Setup
```powershell
# Backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend/requirements-dev.txt
cd backend
..\.venv\Scripts\python.exe -m alembic upgrade head
..\.venv\Scripts\python.exe -m app.setup_local

# Frontend (Node 22+)
cd frontend
npm ci
npm run build
```

---

## Database Migrations & SQLite → PostgreSQL

Alembic revisions:
- `0001` — Initial MediShield schema (`users`, `institutions`, `sessions`, `challenges`, `slots`, `appointments`, `records`, `grants`, `items`, `audit`, `rates`, `inquiries`)
- `0002` — Mobile login & facility ID tables (`mobile_logins`, `facility_ids`)
- `0003` — V2 features (`audit.prev_hash`, `audit.hash`, `grants.document_ids`, `grants.categories`, `grants.report_title`, `grants.initiated_by`, `users.failed_logins`, `users.locked_until`, `users.status_note`, `records.integrity_ok`, `records.last_verified_at`, `appointments.note`)

To migrate an existing SQLite `data/medshield.db` into PostgreSQL (with automatic audit hash-chain backfill and sequence reset):
```powershell
cd backend
..\.venv\Scripts\python.exe -m alembic upgrade head
..\.venv\Scripts\python.exe -m app.migrate_sqlite_to_pg
```
A standalone PostgreSQL DDL reference is available at [`backend/schema_postgresql.sql`](backend/schema_postgresql.sql).

---

## API Overview

Interactive OpenAPI docs are available locally at **`http://127.0.0.1:8000/docs`**.

| Domain | Endpoints |
| :--- | :--- |
| **Health & Inquiries** | `GET /api/v1/health`, `POST /api/v1/inquiries`, `GET /api/v1/inquiries` |
| **Auth & Sessions** | `POST /api/v1/auth/{setup,register,verify,resend,login,logout,recover,reset}`, `GET /api/v1/auth/{status,me,sessions}`, `DELETE /api/v1/auth/sessions/{id}`, `POST /api/v1/auth/mfa/{start,confirm}` |
| **Institutions & Admin** | `GET /api/v1/institutions`, `POST /api/v1/institutions`, `GET /api/v1/admin/users`, `POST /api/v1/admin/users/{id}`, `GET/POST /api/v1/operations` |
| **Doctors & Scheduling** | `GET /api/v1/doctors`, `GET /api/v1/doctors/{doc_ref}/slots?date=YYYY-MM-DD`, `GET/PUT /api/v1/me/availability`, `POST/GET /api/v1/slots`, `DELETE /api/v1/slots/{id}`, `GET/POST /api/v1/schedule-requests` |
| **Appointments & Queue** | `POST /api/v1/appointments`, `POST /api/v1/appointments/book-slot`, `GET /api/v1/appointments`, `POST /api/v1/appointments/{id}`, `GET /api/v1/queue`, `POST /api/v1/consultations/{id}` |
| **Direct Approvals** | `GET /api/v1/providers`, `POST /api/v1/patient-match`, `POST/GET /api/v1/consents`, `POST /api/v1/consents/{id}` |
| **Vault & Forensics** | `GET/POST /api/v1/records`, `GET /api/v1/records/{id}/{download,preview,explain}`, `POST /api/v1/records/{id}/{verify,forensics,review,correction}` |
| **Emergency** | `GET/POST /api/v1/emergencies`, `POST /api/v1/emergencies/{id}`, `GET/POST /api/v1/urgent`, `POST /api/v1/urgent/{id}` |
| **AI Companion** | `POST /api/v1/companion/chat`, `POST /api/v1/summary`, `POST /api/v1/companion` *(optional Gemini)* |
| **Audit & AI Security** | `GET /api/v1/audit`, `GET /api/v1/audit/verify`, `GET /api/v1/me/history`, `GET /api/v1/security/risk`, `GET /api/v1/security/ai/evaluation`, `POST /api/v1/security/ai/simulate`, `GET /api/v1/incidents`, `POST /api/v1/incidents/{id}` |

---

## Environment Variables

Copy `.env.example` to `.env` (or run `python scripts/configure.py`). **Never commit `.env` or `document.key`.**

| Variable | Description |
| :--- | :--- |
| `DATABASE_URL` | PostgreSQL SQLAlchemy URL (`postgresql+psycopg://user:pass@host:5432/db`). Defaults to local SQLite if unset. |
| `POSTGRES_PASSWORD` | Password used by `docker-compose.yml` and `scripts/postgres-local.ps1`. |
| `DOCUMENT_KEY` | Base64 URL-safe 32-byte key for AES-256-GCM vault encryption. |
| `APP_ENV` | `development` or `production` (production enforces strict guardrails). |
| `DEV_CONSOLE_CODES` | Set `1` in local dev to print verification/reset codes to stdout when SMTP is unset. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_TLS`, `SMTP_FROM`, `SMTP_USER`, `SMTP_PASSWORD` | Outgoing email configuration (Mailpit default in Docker). |
| `CLAMAV_COMMAND` | Malware scanner executable path (e.g., `clamscan`); mandatory when `APP_ENV=production`. |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | Optional external AI explanation service (disabled by default; explicit consent required). |

---

## Testing & Build Verification

```powershell
# Backend test suite (runs on isolated temp SQLite database)
cd backend
..\.venv\Scripts\python.exe -m pytest -q

# Frontend type-check & production build
cd frontend
npm run build
```

Test coverage in `backend/tests/test_workflows.py` verifies:
- Role-separated registration, email verification, approval gating, and MFA/password recovery
- Weekly availability, date-based slot booking, `Pending Approval` → `Confirmed` flow, and concurrent double-booking prevention
- Direct Patient ↔ Doctor and Patient ↔ Lab approval requests isolated from administrators
- AES-256-GCM encrypted upload/download, SHA-256 integrity verification, tamper detection, and single-use lab upload grants
- Multilingual offline companion (`en` / `hi` / `kn`), safety refusals, and PDF term extraction
- Hash-chained audit log verification, AI evaluation/simulation, emergency boundaries, CSRF enforcement, and 5-failure account lockout

---

## Mobile / PWA Support

MediShield includes `manifest.webmanifest`, app icons, and a service worker so it can be installed as a Progressive Web App from Android Chrome (**Install app / Add to Home screen**) or iOS Safari (**Share → Add to Home Screen**) over a properly configured HTTPS host. It deliberately avoids caching patient medical data offline.

---

## Production Considerations

Before any real-world or clinical deployment, ensure you address:
- Validated HTTPS/TLS reverse proxy, HSTS, WAF, and distributed rate limiting
- External KMS / HSM custody and rotation for `DOCUMENT_KEY` and database backups
- Encrypted private object storage replacing local `data/vault/` disk blobs
- Independent identity/licence verification (no government registry integration is included)
- Updated malware scanning signatures (`CLAMAV_COMMAND`) and validated OCR tooling (`tesseract`)
- Legal/privacy notices, retention/deletion workflows, immutable audit retention, penetration testing, and accessibility audits

---

## License & Third-Party Notices

See [`THIRD-PARTY-NOTICES.txt`](THIRD-PARTY-NOTICES.txt) for bundled font and dependency license details.

<div align="center">

**MediShield** — *Your Health. Our Priority.*

</div>
