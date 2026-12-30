import React, { useState } from "react";
import {
  UserRound,
  Stethoscope,
  Building2,
  FlaskConical,
  ArrowRight,
  ArrowLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Clock3,
  MailCheck,
  LogIn,
  UserRoundPlus,
  LockKeyhole,
} from "lucide-react";
import "@fontsource-variable/manrope/index.css";
import "./entry.css";

type Row = Record<string, any>;

const roles = [
  { id: "patient", name: "Patient", Icon: UserRound },
  { id: "doctor", name: "Doctor", Icon: Stethoscope },
  { id: "hospital_admin", name: "Administrator", Icon: Building2 },
  { id: "staff", name: "Hospital staff", Icon: Building2 },
  { id: "lab", name: "Lab staff", Icon: FlaskConical },
];

function Brand({ withTagline = false }: { withTagline?: boolean }) {
  return (
    <div className="identity">
      <div className="emblem">
        <img alt="" src="/icon.svg" />
        <svg viewBox="0 0 200 212" aria-hidden>
          <path
            pathLength="1"
            d="M47 100H76L91 64L110 131L126 90L133 100H154"
          />
        </svg>
      </div>
      <div className="brand-stack">
        <div className="wordmark">
          Medi<span>Shield</span>
        </div>
        {withTagline && (
          <div className="brand-taglines">
            <p className="tagline-primary">Your Health. Our Priority.</p>
            <p className="tagline-secondary">
              Secure Healthcare. Smarter Protection. Better Tomorrow.
            </p>
            <span className="tagline-pill">
              AI-Powered Healthcare Security · Smart Appointments · Emergency Access
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

function Waves() {
  return (
    <>
      <svg
        aria-hidden
        className="waves"
        viewBox="0 0 1500 800"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id="wave">
            <stop stopColor="#009cbd" />
            <stop offset=".48" stopColor="#4fddc0" />
            <stop offset="1" stopColor="#4080dc" />
          </linearGradient>
        </defs>
        {Array.from({ length: 36 }, (_, i) => (
          <path
            key={i}
            d={`M-50 ${320 + i * 8} C270 ${260 + i * 14},370 ${820 - i * 4},750 ${685 + i * 3} S1240 ${310 + i * 13},1550 ${470 - i * 4}`}
          />
        ))}
      </svg>

      {/* Bottom flowing cyan & teal medical waves + animated ECG heartbeat line */}
      <div className="bottom-medical-waves" aria-hidden="true">
        <svg className="flow-wave flow-wave-back" viewBox="0 0 1440 160" preserveAspectRatio="none">
          <defs>
            <linearGradient id="cyanWaveFill" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="rgba(6, 182, 212, 0.22)" />
              <stop offset="50%" stopColor="rgba(45, 212, 191, 0.26)" />
              <stop offset="100%" stopColor="rgba(56, 189, 248, 0.22)" />
            </linearGradient>
          </defs>
          <path
            fill="url(#cyanWaveFill)"
            d="M0,96 C180,48 360,142 540,94 C720,46 900,136 1080,88 C1260,40 1350,92 1440,78 L1440,160 L0,160 Z"
          />
        </svg>
        <svg className="flow-wave flow-wave-front" viewBox="0 0 1440 160" preserveAspectRatio="none">
          <defs>
            <linearGradient id="tealWaveFill" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="rgba(20, 184, 166, 0.26)" />
              <stop offset="50%" stopColor="rgba(6, 182, 212, 0.24)" />
              <stop offset="100%" stopColor="rgba(14, 165, 233, 0.26)" />
            </linearGradient>
          </defs>
          <path
            fill="url(#tealWaveFill)"
            d="M0,112 C220,152 420,62 660,104 C900,146 1120,66 1440,110 L1440,160 L0,160 Z"
          />
        </svg>
        <svg className="bottom-ecg" viewBox="0 0 1440 110" preserveAspectRatio="none">
          <defs>
            <linearGradient id="ecgBottomGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="rgba(6, 182, 212, 0.08)" />
              <stop offset="22%" stopColor="rgba(20, 184, 166, 0.92)" />
              <stop offset="52%" stopColor="rgba(6, 182, 212, 1)" />
              <stop offset="80%" stopColor="rgba(45, 212, 191, 0.92)" />
              <stop offset="100%" stopColor="rgba(56, 189, 248, 0.08)" />
            </linearGradient>
          </defs>
          <path
            className="ecg-bottom-glow"
            d="M0,62 H200 L228,62 L244,44 L262,82 L282,18 L306,96 L328,50 L348,62 H560 L588,62 L606,42 L624,84 L644,16 L668,96 L690,48 L710,62 H930 L958,62 L976,42 L994,82 L1014,20 L1038,94 L1060,50 L1080,62 H1260 L1286,48 L1304,80 L1324,24 L1346,90 L1366,54 L1384,62 H1440"
          />
          <path
            className="ecg-bottom-line"
            pathLength="1"
            d="M0,62 H200 L228,62 L244,44 L262,82 L282,18 L306,96 L328,50 L348,62 H560 L588,62 L606,42 L624,84 L644,16 L668,96 L690,48 L710,62 H930 L958,62 L976,42 L994,82 L1014,20 L1038,94 L1060,50 L1080,62 H1260 L1286,48 L1304,80 L1324,24 L1346,90 L1366,54 L1384,62 H1440"
          />
        </svg>
      </div>
    </>
  );
}

function Password({ confirm = false, login = false }) {
  const [seen, show] = useState(false);
  return (
    <label>
      {confirm ? "Confirm password" : login ? "Password" : "Create password"}
      <span className="input-wrap">
        <input
          name={confirm ? "confirm" : "password"}
          type={seen ? "text" : "password"}
          minLength={login ? 1 : 12}
          maxLength={128}
          required
          autoComplete={login ? "current-password" : "new-password"}
          placeholder={
            login
              ? "Enter password"
              : confirm
                ? "Repeat password"
                : "12 or more characters"
          }
        />
        <button
          type="button"
          aria-label={seen ? "Hide password" : "Show password"}
          onClick={() => show(!seen)}
        >
          {seen ? <EyeOff /> : <Eye />}
        </button>
      </span>
    </label>
  );
}

function Phone({ emergency = false }) {
  return (
    <label>
      {emergency ? "Emergency contact" : "Phone number"}
      <span className="tel">
        <b>+91</b>
        <input
          name={emergency ? "emergency_contact" : "phone"}
          type="tel"
          inputMode="numeric"
          autoComplete={emergency ? "off" : "tel-national"}
          required
          pattern="[6-9][0-9]{9}"
          title="10 digits starting with 6, 7, 8 or 9"
          maxLength={10}
          placeholder="10-digit mobile"
        />
      </span>
    </label>
  );
}

let setupKey = new URLSearchParams(location.hash.slice(1)).get("setup") || "";
if (setupKey) history.replaceState(null, "", location.pathname);

export function Entry({
  api,
  institutions,
  onSession,
  pending,
  quit,
  problem,
}: {
  api: any;
  institutions: Row[];
  onSession: (x: Row) => void;
  pending: Row | null;
  quit: () => void;
  problem: string;
}) {
  const [step, set] = useState(setupKey ? "setup" : "home"),
    [joining, join] = useState(false),
    [role, choose] = useState("patient"),
    [email, mail] = useState(""),
    [busy, wait] = useState(false),
    [error, fail] = useState(""),
    [hint, tell] = useState("");
  const current = roles.find((x) => x.id === role)!;
  const page = pending ? "wait" : step;
  const setup = page === "setup",
    signup = page === "register",
    login = page === "login",
    verify = page === "verify",
    reset = page === "reset",
    recover = page === "recover";

  function go(s: string, msg = "") {
    set(s);
    tell(msg);
    fail("");
    window.scrollTo(0, 0);
  }
  function begin(create: boolean) {
    join(create);
    mail("");
    go("roles");
  }
  const places = institutions.filter(
    (x) => role === "lab" || x.kind === "hospital",
  );
  const today = new Date();
  today.setMinutes(today.getMinutes() - today.getTimezoneOffset());

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d: Row = Object.fromEntries(new FormData(e.currentTarget));
    fail("");
    tell("");
    wait(true);
    try {
      if ((setup || signup || reset) && d.password !== d.confirm)
        throw Error("Passwords do not match.");
      if (setup) {
        const r = await api("/auth/setup", "POST", { ...d, key: setupKey });
        setupKey = "";
        mail(d.email);
        choose("hospital_admin");
        join(false);
        go("login", r.message);
      } else if (signup) {
        const {
          name,
          email,
          phone,
          password,
          confirm,
          institution,
          hospital_id,
          ...details
        } = d;
        if (role === "doctor") {
          details.experience = Number(details.experience);
          details.fee = Math.round(Number(details.fee) * 100);
        }
        mail(email);
        const saved = await api("/auth/register", "POST", {
          name,
          email,
          phone: "+91" + phone,
          password,
          confirm,
          role,
          institution: institution ? Number(institution) : null,
          hospital_id,
          details,
        });
        if (saved.saved) go("login", saved.message);
        else go("verify");
      } else if (login) {
        const r = await api("/auth/login", "POST", { ...d, role });
        if (r.verify) {
          mail(r.verify);
          go("verify", "Please verify your email first.");
        } else onSession(r);
      } else if (verify) {
        await api("/auth/verify", "POST", { email, code: d.code.trim() });
        go("login", "Email verified. Sign in to continue.");
      } else if (recover) {
        await api("/auth/recover", "POST", d);
        mail(d.email);
        go("reset");
      } else if (reset) {
        await api("/auth/reset", "POST", {
          email,
          code: d.code.trim(),
          password: d.password,
        });
        go("login", "Password updated. Sign in again.");
      }
    } catch (err: any) {
      fail(err.message);
    } finally {
      wait(false);
    }
  }

  async function resend() {
    wait(true);
    fail("");
    try {
      const r = await api("/auth/resend", "POST", { email });
      tell(r.message);
    } catch (e: any) {
      fail(e.message);
    } finally {
      wait(false);
    }
  }

  const title = setup
    ? "Set up MediShield"
    : page === "roles"
      ? joining
        ? "Create account"
        : "Log in"
      : signup
        ? "Create account"
        : login
          ? "Welcome back"
          : verify
            ? "Verify your email"
            : reset
              ? "Set a new password"
              : "Recover your account";

  return (
    <main className={"entry " + (setup ? "register" : page)}>
      <Waves />
      <div className="mist" />
      {page === "home" ? (
        <section className="launch">
          <Brand withTagline />
          <div className="glass-login-card">
            <span className="glass-card-caption">
              Secure Healthcare Portal Access
            </span>
            <div className="choices">
              <button className="lead" onClick={() => begin(true)}>
                <UserRoundPlus />
                Create account
              </button>
              <button className="outline" onClick={() => begin(false)}>
                <LogIn />
                Log in
              </button>
            </div>
          </div>
        </section>
      ) : (
        <section key={page} className="sheet">
          {pending ? (
            <div className="waiting">
              <Clock3 />
              <h1>Waiting for verification</h1>
              <p>{pending.facility}</p>
              <p>
                {pending.role === "hospital_admin"
                  ? "The platform operator must verify your authority to manage this institution."
                  : "Your institution administrator needs to verify your credentials."}{" "}
                Your dashboard will open automatically after approval.
              </p>
              <div className="watch">Checking approval status</div>
              {problem && <p role="alert">{problem}</p>}
              <button className="outline" onClick={quit}>
                Sign out
              </button>
            </div>
          ) : (
            <>
              <div className="entry-top">
                <button
                  type="button"
                  disabled={busy || setup}
                  onClick={() =>
                    go(
                      page === "roles"
                        ? "home"
                        : signup || login
                          ? "roles"
                          : reset
                            ? "recover"
                            : "login",
                    )
                  }
                >
                  <ArrowLeft /> Back
                </button>
                <Brand />
              </div>
              {verify && <MailCheck className="stamp" />}
              <h1>{title}</h1>
              {page === "roles" ? (
                <>
                  <p>Choose your role to continue.</p>
                  <div className="role-grid">
                    {roles.map(({ id, name, Icon }) => (
                      <button
                        key={id}
                        onClick={() => {
                          choose(id);
                          go(joining ? "register" : "login");
                        }}
                      >
                        <span>
                          <Icon />
                        </span>
                        {name}
                        <ChevronRight />
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <>
                  {(signup || login) && (
                    <div className="role-label">
                      <current.Icon /> {current.name}
                    </div>
                  )}
                  {(verify || reset) && (
                    <p>
                      Enter the code for <b>{email}</b>. In local mode, check
                      the server terminal.
                    </p>
                  )}
                  {recover && <p>Enter the email you registered with.</p>}
                  <form onSubmit={submit}>
                    {setup && (
                      <p>
                        Create your platform operator and first fictional
                        hospital. Use a separate account later for the hospital
                        administrator.
                      </p>
                    )}
                    <div className="entry-fields">
                      {setup && (
                        <>
                          <label>
                            Operator full name
                            <input
                              required
                              name="name"
                              minLength={2}
                              maxLength={120}
                            />
                          </label>
                          <Phone />
                          <label>
                            Operator email
                            <input required type="email" name="email" />
                          </label>
                          <label>
                            Hospital name
                            <input
                              required
                              name="facility"
                              minLength={2}
                              maxLength={150}
                            />
                          </label>
                          <label className="across">
                            Local hospital ID
                            <input
                              required
                              name="hospital_id"
                              placeholder="For example TEST-001"
                              minLength={3}
                              maxLength={80}
                            />
                          </label>
                          <Password />
                          <Password confirm />
                        </>
                      )}
                      {signup && (
                        <>
                          <label>
                            Full name
                            <input
                              required
                              name="name"
                              minLength={2}
                              maxLength={120}
                              placeholder="Your full name"
                              autoComplete="name"
                            />
                          </label>
                          <Phone />
                          <label>
                            Email ID
                            <input
                              required
                              type="email"
                              autoComplete="email"
                              name="email"
                              placeholder="name@example.com"
                            />
                          </label>
                          {role === "patient" && (
                            <>
                              <label>
                                Date of birth
                                <input
                                  name="dob"
                                  required
                                  type="date"
                                  min="1900-01-01"
                                  max={today.toISOString().slice(0, 10)}
                                />
                              </label>
                              <label>
                                Gender
                                <select name="gender" required defaultValue="">
                                  <option value="" disabled>
                                    Select gender
                                  </option>
                                  {[
                                    "Female",
                                    "Male",
                                    "Other",
                                    "Prefer not to say",
                                  ].map((x) => (
                                    <option key={x}>{x}</option>
                                  ))}
                                </select>
                              </label>
                              <label>
                                Blood group
                                <select
                                  name="blood_group"
                                  required
                                  defaultValue=""
                                >
                                  <option value="" disabled>
                                    Select group
                                  </option>
                                  {[
                                    "A+",
                                    "A-",
                                    "B+",
                                    "B-",
                                    "AB+",
                                    "AB-",
                                    "O+",
                                    "O-",
                                    "Unknown",
                                  ].map((x) => (
                                    <option key={x}>{x}</option>
                                  ))}
                                </select>
                              </label>
                              <Phone emergency />
                            </>
                          )}
                          {role === "hospital_admin" && (
                            <label>
                              Government-recognized hospital ID
                              <input
                                required
                                name="hospital_id"
                                placeholder="Registered institution ID"
                                maxLength={80}
                              />
                            </label>
                          )}
                          {(role === "doctor" ||
                            role === "lab" ||
                            role === "staff") && (
                            <>
                              <label>
                                {role === "doctor"
                                  ? "Medical licence ID"
                                  : "Staff ID"}
                                <input
                                  required
                                  minLength={2}
                                  name="registration"
                                  placeholder="Enter ID"
                                  maxLength={100}
                                />
                              </label>
                              <label>
                                {role === "doctor"
                                  ? "Hospital / clinic name"
                                  : role === "staff"
                                    ? "Hospital name"
                                    : "Laboratory / hospital name"}
                                <select
                                  name="institution"
                                  required
                                  defaultValue=""
                                >
                                  <option value="" disabled>
                                    Select institution
                                  </option>
                                  {places.map((x) => (
                                    <option key={x.id} value={x.id}>
                                      {x.name} · {x.location} (#{x.id})
                                    </option>
                                  ))}
                                </select>
                              </label>
                              {!places.length && (
                                <p className="across">
                                  No matching institutions yet. Ask the platform
                                  operator to add yours under Institutions.
                                </p>
                              )}
                            </>
                          )}
                          {role === "doctor" && (
                            <>
                              <label>
                                Specialization
                                <input
                                  name="specialization"
                                  placeholder="General Medicine"
                                  maxLength={90}
                                />
                              </label>
                              <label>
                                Experience in years
                                <input
                                  required
                                  type="number"
                                  name="experience"
                                  min="0"
                                  max="85"
                                  placeholder="0"
                                />
                              </label>
                              <label>
                                Consultation fee (₹)
                                <input
                                  required
                                  name="fee"
                                  type="number"
                                  min="0"
                                  max="100000"
                                  step="0.01"
                                  placeholder="0.00"
                                />
                              </label>
                            </>
                          )}
                        </>
                      )}
                      {login && (
                        <label>
                          Mobile number or email ID
                          <input
                            name="email"
                            required
                            autoComplete="username"
                            defaultValue={email}
                            placeholder="Mobile number or email"
                          />
                        </label>
                      )}
                      {recover && (
                        <label>
                          Email ID
                          <input
                            type="email"
                            name="email"
                            required
                            autoComplete="email"
                          />
                        </label>
                      )}
                      {(reset || verify) && (
                        <label>
                          Verification code
                          <input
                            name="code"
                            required
                            autoComplete="one-time-code"
                            placeholder="Paste code"
                          />
                        </label>
                      )}
                      {(signup || login || reset) && <Password login={login} />}
                      {(signup || reset) && <Password confirm />}
                      {login && (
                        <details>
                          <summary>
                            <LockKeyhole /> Use authenticator code
                          </summary>
                          <label>
                            Authenticator code
                            <input
                              name="mfa"
                              inputMode="numeric"
                              autoComplete="one-time-code"
                              placeholder="If enabled"
                            />
                          </label>
                        </details>
                      )}
                    </div>
                    {signup && role === "hospital_admin" && (
                      <p>
                        Registration requires independent review by the platform
                        operator.
                      </p>
                    )}
                    {hint && <div role="status">{hint}</div>}
                    {error && <div role="alert">{error}</div>}
                    <button disabled={busy} className="lead">
                      {busy
                        ? "Please wait…"
                        : setup
                          ? "Save setup"
                          : signup
                            ? "Create account"
                            : login
                              ? "Log in"
                              : verify
                                ? "Verify email"
                                : reset
                                  ? "Update password"
                                  : "Send recovery code"}
                      <ArrowRight />
                    </button>
                    {login && (
                      <button
                        type="button"
                        className="minor"
                        onClick={() => go("recover")}
                      >
                        Forgot password?
                      </button>
                    )}
                    {verify && (
                      <button
                        type="button"
                        disabled={busy}
                        className="minor"
                        onClick={resend}
                      >
                        Resend code
                      </button>
                    )}
                  </form>
                </>
              )}
            </>
          )}
        </section>
      )}
    </main>
  );
}
