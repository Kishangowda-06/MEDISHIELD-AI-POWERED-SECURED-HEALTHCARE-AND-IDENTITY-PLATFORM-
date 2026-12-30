# MediShield | Local demonstration

Use fictional people, institutions and documents. This educational prototype has no government registry connection, clinical certification or emergency dispatch. Keep the server on your own computer.

## Windows quick start

1. Install 64-bit Python 3.12 or 3.13 with pip. Extract the ZIP to a new folder, for example C:\Projects\MediShield. Run Start-MediShield.cmd there. Internet access is required for the first package installation. The compiled website is included, so this launcher needs no Node installation.
2. Keep the launcher open. Your browser opens automatically. On the first launch, use the browser form to save the operator name, mobile number, email, password (12–128 characters) and first fictional hospital with a unique ID such as TEST-001. There are no preset accounts. If the setup tab was closed or refreshed, stop with Ctrl+C and restart the launcher with your default browser enabled.
3. Log in with the operator credentials. Later visits use http://127.0.0.1:8000. The local launcher saves users in SQLite and hashes passwords. It skips email confirmation during registration. Only password recovery uses a code shown in the local server window. No real email or SMS is sent.
4. Stop with Ctrl+C before copying or backing up data. To upgrade an existing compatible MediShield SQLite installation, keep the original folder intact and copy its entire data folder beside Start-MediShield.cmd in the new extraction before starting. Include document.key and all document files. Never merge two databases or replace an existing key with a freshly generated one. If you see first-time setup despite copying an existing operator account, stop and check the data folder.

## Combined edition

The normal launcher uses the updated browser setup. The original release's terminal setup is available only by running `.\Start-MediShield.cmd --classic` from PowerShell. Classic mode stores its test database and key in a separate data-classic folder and prints verification codes in the terminal. Both modes use the same updated dashboards. Stop one server before starting the other. No accounts or private documents are included.

For a hospital approval demonstration, first create the platform operator and a fictional hospital. Register a separate Administrator using that hospital ID. The operator verifies that administrator in Users. Then sign in as the hospital administrator and open Users to verify doctors or staff at the same facility.

## Approval walkthrough

Use different browser profiles or a private window to sign in as two different users. Tabs in one profile share a session. Use a unique email and Indian mobile number for each new account.

- Platform operator. Choose Log in, Administrator and the operator email/password from setup. This local operator can register institutions and review their administrators.
- Hospital administrator. Choose Create account, Administrator and use the exact hospital ID from setup. Log in after registering. In the other browser, the operator opens Users and clicks Verify account after checking the applicant. The registration ID is matched against the operator's local directory. It is not proof of government recognition or employment.
- Doctors, hospital staff and lab staff. Register against the chosen facility. Clinics use the hospital category. Lab staff can work under a hospital or a laboratory. The corresponding facility administrator signs in and opens Users to verify the professional. The platform operator cannot bypass this step. Refresh Users if a new application has just arrived.
- Waiting screens check every four seconds while connected. Signing out is allowed. A disabled account cannot log in. After a session expires, sign in again.
- Patients. Register in the browser. Sign in with the selected role, a 10-digit Indian mobile number or email and password. Mobile numbers are login aliases. No SIM ownership check is performed. An authenticator code is needed if MFA was enabled in Settings.

## Development

Use the included frontend/dist for local startup. For source changes, use Node 22 and run npm ci followed by npm run build inside frontend. Restart the backend after rebuilding. The PowerShell script scripts/start-local.ps1 also installs development dependencies and rebuilds the frontend. If running manually, start in backend with the dependencies installed, set DEV_CONSOLE_CODES=1 in the local environment, then run these commands in order.

```sh
python -m alembic upgrade head
python -m app.setup_local
```

## Option 2: Docker and PostgreSQL

Install Docker Desktop (Linux containers). From the extracted project root:

```powershell
python scripts/configure.py
docker compose up --build
```

The configuration script generates a random database password and a 256-bit document encryption key. It never creates a user. The local website is http://127.0.0.1:8000 and Mailpit's development mailbox is http://127.0.0.1:8025. Mailpit captures verification and reset messages on your machine, not actual internet email. To provision the first administrator in this database:

```powershell
docker compose exec app python -m app.cli create-admin --email YOUR_EMAIL --name "YOUR_NAME"
```

To send real verification emails, configure your authorized SMTP service in `.env` (`SMTP_HOST`, `SMTP_PORT`, `SMTP_TLS=1`, `SMTP_FROM`, `SMTP_USER`, `SMTP_PASSWORD`), keep `DEV_CONSOLE_CODES=0`, then recreate the app container. Your provider may require a verified sending domain. No SMTP credential is bundled. Do not expose Mailpit publicly. Docker/PostgreSQL deployment configuration is included but was not executed in the build environment.

## Use on Android and iPhone

The same app runs in mobile browsers; the PWA can be installed to the home screen. A phone cannot access the computer's `127.0.0.1` address. Deploy behind a properly configured HTTPS reverse proxy on an authorized host reachable by the phone. Do not expose a development server containing sensitive data, and do not use a public temporary tunnel for clinical data. See `infrastructure/nginx.example.conf` for a starting point, not a complete production deployment. With a valid HTTPS URL, open the site in Android Chrome and use **Install app** / **Add to Home screen**; on iOS Safari use **Share → Add to Home Screen**. Sign in with the same database-backed account. The app requires connectivity and deliberately does not cache patient data offline. No compiled native mobile binary is included.

## Exercise the connected workflows

- Doctor publishes future appointment slots; patient searches the directory and books an available slot. The doctor or hospital administrator checks in the patient; doctor starts the encounter, saves clinician-reviewed notes and completes it. Cancellation/rescheduling is supported before check-in.
- Patient uploads PDF/PNG/JPEG (10 MiB limit). File bytes are AES-256-GCM encrypted. SHA-256 verifies integrity on authorized download. Clinical records are amended as new versions, not overwritten.
- Doctor requests access using the patient's MediShield ID; patient approves a specific duration and can revoke it. Every document download rechecks access. Record IDs can narrow consent to individual documents. Lab/staff use a separate one-use upload permission and never gain blanket read access.
- Patient requests hospital emergency coordination and may explicitly share a limited emergency summary. A hospital user can acknowledge/resolve it; the patient can cancel. This is not emergency dispatch and cannot guarantee a response.
- The risk dashboard uses actual audit events. It applies a rule-based score and uses Isolation Forest only if there are at least ten observed actors in the previous 24 hours. No synthetic scores are shown. Alerts are not proof of abuse.
- OCR/forensics attempts to extract text and metadata, detect matching duplicate hashes and flag limited inconsistencies. It does not prove clinical authenticity or detect all manipulations. Install Tesseract to enable image OCR.
- The local companion extracts key lines from uploaded documents and explains selected terms in English, Kannada or Hindi. Original excerpts retain their source language. Verify summaries against the document. Optional Gemini chat is disabled unless `GEMINI_API_KEY` and `GEMINI_MODEL` are configured. It only transmits user-submitted text after explicit consent, not medical vault contents. Use de-identified text and obtain appropriate organizational/privacy approvals. Speech playback depends on installed voices. Browser speech recognition is optional and may use an external speech service.

## Additional workflows

- Hospital staff can check in patients, monitor the queue and reschedule visits. The system checks doctor slots and patient conflicts. Doctors can arrange a follow-up with patient agreement. In-app reminders run while the server is online within 24 hours and one hour of a visit. Times in reminder messages use IST.
- Use the vault preview to inspect a document. The local reader uses up to five PDF text pages or OCR on the first scanned page or image. Install Tesseract separately and put it on PATH to enable OCR. Report submissions have a tracking reference.
- Emergency summary access requires patient opt-in, an eligible care relationship or shared hospital emergency request, and a verified doctor providing a reason. Access lasts up to 15 minutes and is logged for review. This does not grant full vault access.
- Hospital administrators can maintain departments and team details and view operational statistics. Review security incidents alongside audit history. Rule alerts and statistical outliers need human review.
- For optional external chat, set GEMINI_API_KEY and GEMINI_MODEL in your environment before launching. Never put keys into source files. Use fictional text only.

## Tests

From `backend` with the environment installed:

```powershell
..\.venv\Scripts\python.exe -m pip install -r requirements-dev.txt
..\.venv\Scripts\python.exe -m pytest -q
```

API docs are available locally at http://127.0.0.1:8000/docs. The tests create their own temporary SQLite database and test accounts, not runtime users. They cover registration/verification, permission enforcement, professional approval, simultaneous booking, consultation, encrypted upload/download, consent revocation, one-use laboratory submission, tamper detection, emergency boundaries, CSRF, MFA, password reset and session invalidation.

## Production caveats

No real health data or clinical use until reviewed. Production configuration refuses to start without PostgreSQL, an externally supplied document key, SMTP and scanner configuration. That is a guardrail, not a production safety guarantee. A production operator still needs malware signature management, independently approved identity verification, secure key custody/rotation, encryption of all sensitive metadata and database backups, retention/deletion policies, validated backup/restore, TLS and network controls, distributed rate limiting, scalable workers, monitoring, immutable audit retention, incident response, accessibility and penetration testing, and verified legal notices. The current app uses local encrypted files; private object storage is not implemented. Clinical notes have a clinician confirmation workflow, not a certified digital signature. Never use the app as an emergency service or substitute for clinical judgment. See feature coverage for further gaps.
