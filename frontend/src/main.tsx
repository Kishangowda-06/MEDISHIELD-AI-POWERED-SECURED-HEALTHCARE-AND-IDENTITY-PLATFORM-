import React, { useState, useEffect, useCallback, useRef } from "react";
import { createRoot } from "react-dom/client";
import "./style.css";
import { Entry } from "./Entry";
import {
  LayoutDashboard,
  Stethoscope,
  CalendarDays,
  FolderLock,
  ShieldCheck,
  Siren,
  Sparkles,
  ListChecks,
  Activity,
  Settings,
  Users,
  Building2,
  Inbox,
  Clock,
  ChartNoAxesCombined,
} from "lucide-react";
const icons: Obj = {
  Overview: LayoutDashboard,
  "Find doctors": Stethoscope,
  Appointments: CalendarDays,
  "Medical vault": FolderLock,
  Consent: ShieldCheck,
  Emergency: Siren,
  "AI companion": Sparkles,
  Tasks: ListChecks,
  Activity,
  Settings,
  Users,
  Institutions: Building2,
  Inquiries: Inbox,
  Schedule: Clock,
  "Risk monitor": ChartNoAxesCombined,
  Operations: Building2,
  Incidents: ShieldCheck,
  Queue: ListChecks,
};

type Obj = Record<string, any>;
let csrf = "";
const base = "/api/v1";
async function api(path: string, method = "GET", data?: any) {
  const headers: Obj = {};
  if (csrf) headers["X-CSRF-Token"] = csrf;
  if (data !== undefined && !(data instanceof FormData))
    headers["Content-Type"] = "application/json";
  const r = await fetch(base + path, {
    method,
    credentials: "same-origin",
    headers,
    body:
      data === undefined
        ? undefined
        : data instanceof FormData
          ? data
          : JSON.stringify(data),
  });
  let out: any;
  try {
    out = await r.json();
  } catch {
    out = { detail: "Server unavailable" };
  }
  if (!r.ok)
    throw Error(
      typeof out.detail === "string"
        ? out.detail
        : JSON.stringify(out.detail || out),
    );
  return out;
}
const todayLocalISO = () => {
  const t = new Date();
  t.setMinutes(t.getMinutes() - t.getTimezoneOffset());
  return t.toISOString().slice(0, 10);
};
const validISODate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);
const time = (n: any) => {
  if (n === null || n === undefined || n === "") return "—";
  const ms =
    typeof n === "number"
      ? n * 1000
      : /^\d+$/.test(String(n))
        ? Number(n) * 1000
        : Date.parse(String(n));
  const d = new Date(ms);
  return Number.isNaN(d.getTime())
    ? "—"
    : d.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });
};
const categories = [
  "Prescription",
  "Laboratory report",
  "Blood test",
  "Medical scan",
  "X-ray",
  "Imaging report",
  "Discharge summary",
  "Consultation notes",
  "Diagnosis",
  "Treatment history",
  "Allergies",
  "Current medications",
  "Medical conditions",
  "Vaccination",
  "Surgery",
  "Follow-up",
  "Emergency record",
];
const titles: Obj = {
  patient: "Patient portal",
  doctor: "Doctor portal",
  staff: "Hospital staff",
  lab: "Laboratory portal",
  hospital_admin: "Hospital administration",
  security_admin: "Security administration",
};
const roleNav: Obj = {
  patient: [
    "Overview",
    "Find doctors",
    "Appointments",
    "Medical vault",
    "Consent",
    "Emergency",
    "AI companion",
    "Tasks",
    "Activity",
    "Settings",
  ],
  doctor: [
    "Overview",
    "Queue",
    "Appointments",
    "Schedule",
    "Medical vault",
    "Consent",
    "Emergency",
    "AI companion",
    "Tasks",
    "Activity",
    "Settings",
  ],
  staff: [
    "Overview",
    "Queue",
    "Appointments",
    "Schedule",
    "Consent",
    "Medical vault",
    "Emergency",
    "Tasks",
    "Activity",
    "Settings",
  ],
  lab: [
    "Overview",
    "Consent",
    "Medical vault",
    "Tasks",
    "Activity",
    "Settings",
  ],
  hospital_admin: [
    "Overview",
    "Queue",
    "Operations",
    "Users",
    "Appointments",
    "Schedule",
    "Emergency",
    "Tasks",
    "Activity",
    "Settings",
  ],
  security_admin: [
    "Overview",
    "Institutions",
    "Users",
    "Risk monitor",
    "Incidents",
    "Inquiries",
    "Activity",
    "Settings",
  ],
};
type Field = {
  name: string;
  label: string;
  type?: string;
  options?: [string, string][];
  required?: boolean;
  value?: any;
};
const f = (
  name: string,
  label: string,
  type = "text",
  required = true,
): Field => ({ name, label, type, required });
const pick = (
  name: string,
  label: string,
  options: [string, string][],
  required = true,
): Field => ({ name, label, options, required });
function Form({
  fields,
  onSubmit,
  label = "Save",
  initial = {},
  busy = false,
}: {
  fields: Field[];
  onSubmit: (d: Obj, fd: FormData) => Promise<any> | any;
  label?: string;
  initial?: Obj;
  busy?: boolean;
}) {
  const [pending, setPending] = useState(false);
  return (
    <form
      className="form"
      onSubmit={async (e) => {
        e.preventDefault();
        setPending(true);
        const fd = new FormData(e.currentTarget);
        const d: Obj = {};
        fields.forEach((x) => {
          const v = fd.get(x.name);
          d[x.name] =
            x.type === "checkbox"
              ? v === "on"
              : x.type === "number"
                ? v === ""
                  ? undefined
                  : Number(v)
                : x.type === "datetime-local"
                  ? (() => {
                      const ms = new Date(String(v)).getTime();
                      return Number.isNaN(ms) ? 0 : Math.floor(ms / 1000);
                    })()
                  : v;
        });
        try {
          await onSubmit(d, fd);
        } finally {
          setPending(false);
        }
      }}
    >
      <div className="fields">
        {fields.map((x) => (
          <label
            key={x.name}
            className={
              x.type === "textarea"
                ? "wide"
                : x.type === "checkbox"
                  ? "check"
                  : ""
            }
          >
            {x.type === "checkbox" ? (
              <>
                <input
                  name={x.name}
                  type="checkbox"
                  defaultChecked={Boolean(initial[x.name])}
                />
                {x.label}
              </>
            ) : (
              <>
                {x.label}
                {x.options ? (
                  <select
                    name={x.name}
                    required={x.required}
                    defaultValue={initial[x.name] ?? ""}
                  >
                    <option value="">Select…</option>
                    {x.options.map(([v, l]) => (
                      <option value={v} key={v}>
                        {l}
                      </option>
                    ))}
                  </select>
                ) : x.type === "textarea" ? (
                  <textarea
                    name={x.name}
                    required={x.required}
                    defaultValue={initial[x.name] ?? ""}
                    rows={3}
                  />
                ) : (
                  <input
                    name={x.name}
                    step={x.name === "fee" ? "0.01" : undefined}
                    type={x.type || "text"}
                    required={x.required}
                    defaultValue={
                      x.type === "file" ? undefined : (initial[x.name] ?? "")
                    }
                    minLength={x.type === "password" ? 12 : undefined}
                    accept={
                      x.type === "file" ? ".pdf,.png,.jpg,.jpeg" : undefined
                    }
                  />
                )}
              </>
            )}
          </label>
        ))}
      </div>
      <button className="primary" disabled={pending || busy}>
        {pending ? "Working…" : label}
      </button>
    </form>
  );
}
function Card({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="card">
      <h2>{title}</h2>
      {children}
    </section>
  );
}
function Empty({ text = "No records yet." }: { text?: string }) {
  return <div className="empty">{text}</div>;
}
function Badge({ children }: { children: React.ReactNode }) {
  return <span className="badge">{children}</span>;
}
function Rows({
  rows,
  render,
}: {
  rows: Obj[];
  render: (r: Obj) => React.ReactNode;
}) {
  return rows.length ? (
    <div className="rows">
      {rows.map((r, i) => (
        <div className="rowitem" key={r.id ?? r.actor ?? i}>
          {render(r)}
        </div>
      ))}
    </div>
  ) : (
    <Empty />
  );
}
function VisitChange({
  visit,
  post,
  follow = false,
}: {
  visit: Obj;
  post: any;
  follow?: boolean;
}) {
  const [options, put] = useState<Obj[] | null>(null),
    [error, fail] = useState("");
  async function load() {
    try {
      fail("");
      put(await api("/slots?doctor=" + visit.doctor));
    } catch (e: any) {
      fail(e.message);
    }
  }
  return (
    <div className="visit-change">
      <button
        className="secondary"
        onClick={() => (options ? put(null) : load())}
      >
        {options ? "Close" : follow ? "Schedule follow-up" : "Move appointment"}
      </button>
      {error && <p className="error">{error}</p>}
      {options &&
        (options.length ? (
          <Form
            fields={[
              pick(
                "slot",
                "Next available time",
                options.map((x) => [
                  String(x.id),
                  time(x.starts) + " · ₹" + x.fee / 100,
                ]),
              ),
              ...(follow
                ? [f("confirmed", "Patient agreed to this visit", "checkbox")]
                : []),
            ]}
            label="Confirm slot"
            onSubmit={async (d) => {
              if (follow && !d.confirmed) {
                fail("Confirm patient agreement first.");
                return;
              }
              const r = await post(
                "/appointments/" + visit.id,
                {
                  ...d,
                  slot: Number(d.slot),
                  action: follow ? "followup" : "reschedule",
                },
                follow ? "Return visit booked" : "Visit moved",
              );
              if (r) put(null);
              else await load();
            }}
          />
        ) : (
          <p>No available slots. Publish a new time in Schedule first.</p>
        ))}
    </div>
  );
}
function Viewer({ file, close }: { file: Obj; close: () => void }) {
  const [state, show] = useState<Obj>({}),
    [page, setPage] = useState(1);
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  useEffect(() => {
    let live = true;
    show({});
    api("/records/" + file.id + "/preview?page=" + page)
      .then((r) => {
        if (live) show(r);
      })
      .catch((e) => {
        if (live) show({ error: e.message });
      });
    return () => {
      live = false;
    };
  }, [file.id, page]);
  return (
    <dialog className="reader" ref={ref} onCancel={close}>
      <div className="reader-head">
        <b>{file.name}</b>
        <button className="secondary" onClick={close}>
          Close
        </button>
      </div>
      {state.error ? (
        <p role="alert">{state.error}</p>
      ) : state.image ? (
        <>
          <div className="reader-body">
            <img src={state.image} alt={"Document page " + page} />
          </div>
          <div className="actions">
            <button
              className="secondary"
              disabled={page === 1}
              onClick={() => setPage(page - 1)}
            >
              Previous
            </button>
            {page} / {state.pages}
            <button
              className="secondary"
              disabled={page >= state.pages}
              onClick={() => setPage(page + 1)}
            >
              Next
            </button>
          </div>
        </>
      ) : (
        <p>Checking document integrity…</p>
      )}
    </dialog>
  );
}
function UrgentRow({
  x,
  doctor,
  post,
}: {
  x: Obj;
  doctor: boolean;
  post: any;
}) {
  const [summary, put] = useState<Obj | null>(null),
    [seconds, left] = useState(0);
  useEffect(() => {
    function update() {
      left(Math.max(0, Math.ceil(x.data.expires - Date.now() / 1000)));
    }
    update();
    const t = setInterval(update, 1000);
    return () => clearInterval(t);
  }, [x.data.expires]);
  const active = x.status === "active" && seconds > 0;
  useEffect(() => {
    if (!active) put(null);
  }, [active]);
  return (
    <div className="full">
      <b>{doctor ? x.patient_code : x.doctor}</b> ·{" "}
      <Badge>
        {active
          ? Math.floor(seconds / 60) + "m " + (seconds % 60) + "s remaining"
          : x.status === "active"
            ? "Expired"
            : x.status}
      </Badge>
      <p>
        {x.data.reason} · {time(x.created)}
      </p>
      {active && (
        <>
          <div className="actions">
            {doctor && (
              <button
                className="primary"
                onClick={async () => {
                  put(null);
                  const r = await post(
                    "/urgent/" + x.id,
                    { action: "view" },
                    "View logged",
                  );
                  if (r) put(r);
                }}
              >
                View summary
              </button>
            )}
            <button
              className="secondary"
              onClick={() => {
                put(null);
                post("/urgent/" + x.id, { action: "revoke" });
              }}
            >
              {doctor ? "End access" : "Revoke access"}
            </button>
          </div>
          {summary && (
            <div className="notice">
              <b>Patient-reported information · unverified</b>
              {Object.entries(summary).map(([k, v]) => (
                <p key={k}>
                  <strong>{k.replaceAll("_", " ")}</strong> · {String(v)}
                </p>
              ))}
              <button className="secondary" onClick={() => put(null)}>
                Hide
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
function Operations({ info, post }: { info: Obj; post: any }) {
  if (!info?.team) return <p>Loading operations…</p>;
  const departments: string[] = info.departments || [];
  const total = (Object.values(info.status) as number[]).reduce(
    (a, b) => a + b,
    0,
  );
  return (
    <>
      <div className="welcome">
        <div>
          <small className="eyebrow">INSTITUTION OPERATIONS</small>
          <h2>{info.name}</h2>
          <p>
            {info.location} · {total} visits · {info.team.length} team accounts
          </p>
        </div>
      </div>
      <Card title="Visit distribution">
        {total === 0 ? (
          <Empty />
        ) : (
          Object.entries(info.status).map(([label, n]) => (
            <div className="distribution" key={label}>
              <span>{label}</span>
              <progress value={Number(n)} max={total} />
              <b>{String(n)}</b>
            </div>
          ))
        )}
      </Card>
      <Card title="Departments">
        <p>
          Separate names with commas. Reassign members before removing a
          department.
        </p>
        <Form
          key={departments.join()}
          fields={[f("departments", "Department names")]}
          initial={{ departments: departments.join(", ") }}
          label="Save departments"
          onSubmit={(d) => post("/operations", d)}
        />
      </Card>
      <Card title="Manage team profiles">
        <Rows
          rows={info.team}
          render={(x) => (
            <details className="full">
              <summary>
                {x.name} · {titles[x.role]}{" "}
                {x.role === "doctor" &&
                  " · " + (info.byDoctor[x.id] || 0) + " visits"}{" "}
                · {x.details.department || "Unassigned"}
              </summary>
              <Form
                fields={[
                  pick(
                    "department",
                    "Department",
                    departments.map((k) => [k, k]),
                  ),
                  f("designation", "Position"),
                  ...(x.role === "doctor"
                    ? [f("specialization", "Specialty")]
                    : []),
                ]}
                initial={x.details}
                label="Update profile"
                onSubmit={(d) => post("/operations", { ...d, id: x.id })}
              />
            </details>
          )}
        />
      </Card>
    </>
  );
}
function Incidents({ items, post }: { items: Obj[]; post: any }) {
  const [filter, change] = useState("all");
  return (
    <Card title="Security investigations">
      <p>
        Review event references against Activity. Keep medical information out
        of investigation notes.
      </p>
      <div className="actions">
        {["all", "open", "investigating", "resolved"].map((x) => (
          <button
            className={filter === x ? "primary" : "secondary"}
            key={x}
            onClick={() => change(x)}
          >
            {x} · {items.filter((i) => x === "all" || i.status === x).length}
          </button>
        ))}
      </div>
      <Rows
        rows={items.filter((x) => filter === "all" || x.status === filter)}
        render={(x) => (
          <details className="full">
            <summary>
              #{x.id} · {x.data.title} · account {x.owner}{" "}
              <Badge>{x.status}</Badge>
            </summary>
            <p>
              {time(x.created)} ·{" "}
              {x.data.reference
                ? "Reference #" + x.data.reference
                : "Activity review"}
            </p>
            {x.data.history.map((n, i) => (
              <p key={i}>
                Reviewer {n.reviewer} · {time(n.time)} · {n.status} · {n.note}
              </p>
            ))}
            <Form
              key={x.data.history.length}
              fields={[
                pick("status", "Decision", [
                  ["investigating", "Investigating"],
                  ["resolved", "Resolved"],
                ]),
                f("note", "Investigation notes", "textarea"),
              ]}
              label="Record review"
              onSubmit={(d) => post("/incidents/" + x.id, d)}
            />
          </details>
        )}
      />
    </Card>
  );
}
const locales: Obj = {
  English: "en-IN",
  Kannada: "kn-IN",
  Hindi: "hi-IN",
  Tamil: "ta-IN",
  Telugu: "te-IN",
  Malayalam: "ml-IN",
  Marathi: "mr-IN",
  Bengali: "bn-IN",
};
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const langCode: Obj = { English: "en", Kannada: "kn", Hindi: "hi" };
function pickVoice(locale: string) {
  const synth = window.speechSynthesis;
  if (!synth) return null;
  const voices = synth.getVoices();
  const prefix = locale.slice(0, 2).toLowerCase();
  return (
    voices.find((v) => v.localService && v.lang.toLowerCase() === locale.toLowerCase()) ||
    voices.find((v) => v.localService && v.lang.toLowerCase().startsWith(prefix)) ||
    voices.find((v) => v.lang.toLowerCase() === locale.toLowerCase()) ||
    voices.find((v) => v.lang.toLowerCase().startsWith(prefix)) ||
    voices.find((v) => v.default) ||
    voices[0] ||
    null
  );
}
function Assistant({ records, seed }: { records: Obj[]; seed: string }) {
  const [id, select] = useState(seed),
    [text, write] = useState(""),
    [question, askText] = useState(""),
    [language, choose] = useState("English"),
    [answer, reply] = useState(""),
    [terms, setTerms] = useState<Obj[]>([]),
    [error, fail] = useState(""),
    [busy, wait] = useState(false),
    [listening, setListening] = useState(false),
    [speaking, setSpeaking] = useState(false),
    [autoSpeak, setAutoSpeak] = useState(true),
    [consent, agree] = useState(false),
    [chat, setChat] = useState<{ me?: boolean; t: string }[]>([]),
    [sugg, setSugg] = useState<string[]>([]);
  const recognition = useRef<any>(null);
  useEffect(
    () => {
      api("/companion/chat", "POST", { message: "", lang: langCode[language] || "en" })
        .then((r) => {
          setChat([{ t: r.reply }]);
          setSugg(r.suggestions || []);
        })
        .catch(() => {});
      return () => {
        window.speechSynthesis?.cancel();
        recognition.current?.abort();
      };
    },
    [],
  );
  function reset() {
    fail("");
    reply("");
    agree(false);
    setTerms([]);
    window.speechSynthesis?.cancel();
    setSpeaking(false);
  }
  function speakText(content: string) {
    if (!content.trim()) return;
    if (!window.speechSynthesis) return fail("Speech output unavailable in this browser.");
    window.speechSynthesis.cancel();
    const say = new SpeechSynthesisUtterance(content);
    const loc = locales[language] || "en-IN";
    const voice = pickVoice(loc);
    if (voice) {
      say.voice = voice;
      say.lang = voice.lang;
    } else {
      say.lang = loc;
    }
    say.onstart = () => setSpeaking(true);
    say.onend = () => setSpeaking(false);
    say.onerror = () => {
      setSpeaking(false);
      fail("Playback stopped or unavailable for this language.");
    };
    window.speechSynthesis.speak(say);
  }
  async function askCompanion(message: string, langOverride?: string) {
    const msg = message.trim();
    const langVal = langOverride || language;
    const lc = langCode[langVal] || "en";
    if (msg) setChat((m) => [...m, { me: true, t: msg }]);
    wait(true);
    fail("");
    try {
      const r = await api("/companion/chat", "POST", { message: msg, lang: lc });
      setChat((m) => [...m, { t: r.reply }]);
      setSugg(r.suggestions || []);
      reply(r.reply);
      if (autoSpeak && msg) speakText(r.reply);
    } catch (e: any) {
      fail(e.message);
    } finally {
      wait(false);
    }
  }
  async function explainDoc() {
    if (!id) return;
    wait(true);
    fail("");
    setTerms([]);
    try {
      const r = await api(
        "/records/" + id + "/explain?lang=" + (langCode[language] || "en"),
      );
      setTerms(r.terms || []);
      if (r.terms?.length) {
        const summary = r.terms.map((t: Obj) => t.term + ": " + t.explanation).join("\n\n");
        reply(summary);
      } else {
        reply(r.message || "No known medical terms found in this document.");
      }
    } catch (e: any) {
      fail(e.message);
    } finally {
      wait(false);
    }
  }
  async function work(mode: string, source = id) {
    wait(true);
    fail("");
    reply("");
    setTerms([]);
    window.speechSynthesis?.cancel();
    setSpeaking(false);
    try {
      let raw = text;
      if (mode === "extract") {
        const r = await api("/records/" + source + "/forensics", "POST", {});
        raw = (r.extracted_text || "").slice(0, 8000);
        write(raw);
        agree(false);
        if (!raw.trim())
          throw Error(
            "No text found. For scanned files install Tesseract OCR or paste text below.",
          );
      }
      const r = await api(
        mode === "external" ? "/companion" : "/summary",
        "POST",
        { text: raw, language, consent: mode === "external" && consent },
      );
      reply(r.explanation);
      agree(false);
    } catch (e: any) {
      fail(e.message);
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    if (seed) work("extract", seed);
  }, [seed]);
  function listen(target: "chat" | "report" = "chat") {
    const SR =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;
    if (!SR) return fail("Voice speech input is unavailable in this browser. Use Chrome or Edge.");
    if (listening) {
      recognition.current?.stop();
      setListening(false);
      return;
    }
    fail("");
    const r = new SR();
    recognition.current = r;
    r.lang = locales[language] || "en-IN";
    r.interimResults = false;
    r.maxAlternatives = 1;
    r.onstart = () => setListening(true);
    r.onend = () => setListening(false);
    r.onresult = (e: any) => {
      const spoken = String(e.results?.[0]?.[0]?.transcript || "").trim();
      setListening(false);
      if (!spoken) return;
      if (target === "chat") {
        askText(spoken);
        askCompanion(spoken);
      } else {
        reset();
        write(spoken);
      }
    };
    r.onerror = (ev: any) => {
      setListening(false);
      fail(
        ev?.error === "not-allowed"
          ? "Microphone permission denied. Allow microphone access in your browser."
          : "Speech input unavailable. Check microphone access and try again.",
      );
    };
    try {
      r.start();
    } catch {
      setListening(false);
      fail("Could not start microphone.");
    }
  }
  function speak() {
    speakText(answer);
  }
  return (
    <>
      <Card title="Voice AI healthcare companion">
        <p>
          Speak or type a question in English, Kannada or Hindi. Explains medical terms and
          MediShield workflows offline (general information only — not diagnosis or prescription).
        </p>
        <div className="fields">
          <label>
            Language
            <select
              disabled={busy}
              value={language}
              onChange={(e) => {
                const l = e.target.value;
                reset();
                choose(l);
                setChat([]);
                askCompanion("", l);
              }}
            >
              {Object.keys(locales).map((l) => (
                <option key={l}>{l}</option>
              ))}
            </select>
          </label>
          <label className="check" style={{ alignSelf: "end" }}>
            <input
              type="checkbox"
              checked={autoSpeak}
              onChange={(e) => setAutoSpeak(e.target.checked)}
            />
            Read AI replies aloud
          </label>
        </div>
        <div className="rows" style={{ marginTop: 10 }}>
          {chat.map((m, i) => (
            <div className="rowitem" key={i}>
              <div>
                <Badge>{m.me ? "You" : "AI companion"}</Badge>
                <p style={{ whiteSpace: "pre-wrap", color: "inherit", marginTop: 6 }}>{m.t}</p>
              </div>
              {!m.me && (
                <button
                  type="button"
                  className="secondary"
                  onClick={() => speakText(m.t)}
                >
                  Read aloud
                </button>
              )}
            </div>
          ))}
        </div>
        {sugg.length > 0 && (
          <div className="actions">
            {sugg.map((s) => (
              <button
                key={s}
                type="button"
                className="secondary"
                disabled={busy}
                onClick={() => askCompanion(s)}
              >
                {s}
              </button>
            ))}
          </div>
        )}
        <form
          className="form"
          onSubmit={(e) => {
            e.preventDefault();
            if (!question.trim() || busy) return;
            const q = question;
            askText("");
            askCompanion(q);
          }}
        >
          <div className="fields">
            <label className="wide">
              Ask by voice or text
              <input
                value={question}
                onChange={(e) => askText(e.target.value)}
                placeholder="Ask about HbA1c, ECG, cholesterol, appointments, or consent…"
                maxLength={500}
              />
            </label>
          </div>
          <div className="actions">
            <button
              type="button"
              className={listening ? "primary" : "secondary"}
              disabled={busy}
              onClick={() => listen("chat")}
            >
              {listening ? "Listening… (Stop)" : "Voice input"}
            </button>
            <button className="primary" disabled={busy || !question.trim()}>
              Send
            </button>
            {speaking && (
              <button
                type="button"
                className="secondary"
                onClick={() => {
                  window.speechSynthesis?.cancel();
                  setSpeaking(false);
                }}
              >
                Stop speech
              </button>
            )}
          </div>
        </form>
        <p className="muted">
          Voice recognition uses your browser&apos;s speech engine (use fictional info only). In an
          emergency call 112.
        </p>
      </Card>
      <Card title="Report companion">
        <p>
          Extract text from an authorized file or paste a passage. The local
          reader selects key lines in the original language and explains common
          abbreviations in English, Kannada or Hindi. Check the full report with
          a clinician.
        </p>
        <div className="fields">
          <label>
            Report
            <select
              disabled={busy}
              value={id}
              onChange={(e) => {
                reset();
                write("");
                select(e.target.value);
              }}
            >
              <option value="">Choose a file</option>
              {records.map((r) => (
                <option key={r.id} value={r.id}>
                  #{r.id} · {r.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Language
            <select
              disabled={busy}
              value={language}
              onChange={(e) => {
                reset();
                choose(e.target.value);
              }}
            >
              {Object.keys(locales).map((l) => (
                <option key={l}>{l}</option>
              ))}
            </select>
          </label>
        </div>
        <div className="actions">
          <button
            className="secondary"
            disabled={busy || !id}
            onClick={() => work("extract")}
          >
            Extract and summarize
          </button>
          <button
            className="secondary"
            disabled={busy || !id}
            onClick={explainDoc}
          >
            Explain terms
          </button>
          <button
            disabled={busy}
            className={listening ? "primary" : "secondary"}
            onClick={() => listen("report")}
          >
            {listening ? "Listening… (Stop)" : "Voice input"}
          </button>
        </div>
        <p className="muted">
          Up to five PDF pages or one image, 8,000 characters. Scans require
          Tesseract. OCR can make mistakes.
        </p>
        <label>
          Review text
          <textarea
            rows={6}
            value={text}
            maxLength={8000}
            disabled={busy}
            onChange={(e) => {
              reset();
              write(e.target.value);
            }}
          />
        </label>
        <div className="actions">
          <button
            className="primary"
            disabled={busy || !text.trim()}
            onClick={() => work("local")}
          >
            Summarize locally
          </button>
        </div>
        <details>
          <summary>Optional external AI · multilingual explanation</summary>
          <p>
            Requires configured Gemini access. Remove names, identifiers and
            private details before sending. Use synthetic examples only.
          </p>
          <label className="check">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => agree(e.target.checked)}
            />
            I reviewed the text and agree to send it to Gemini.
          </label>
          <button
            className="secondary"
            disabled={!consent || busy || !text.trim()}
            onClick={() => work("external")}
          >
            Send reviewed text
          </button>
        </details>
        {busy && <p role="status">Reading…</p>}
        {error && (
          <div className="error" role="alert">
            {error}
          </div>
        )}
        {terms.length > 0 && (
          <div className="rows" style={{ marginTop: 12 }}>
            {terms.map((t, i) => (
              <div className="rowitem" key={i}>
                <div>
                  <Badge>{t.term}</Badge>
                  <p style={{ color: "inherit", marginTop: 6 }}>{t.explanation}</p>
                </div>
              </div>
            ))}
          </div>
        )}
        {answer && (
          <div className="notice">
            <h2>Reading guide</h2>
            <p style={{ whiteSpace: "pre-wrap" }}>{answer}</p>
            <div className="actions">
              <button className="secondary" onClick={speak}>
                Read aloud
              </button>
              <button
                className="secondary"
                onClick={() => {
                  window.speechSynthesis?.cancel();
                  setSpeaking(false);
                }}
              >
                Stop
              </button>
            </div>
          </div>
        )}
      </Card>
    </>
  );
}

function App() {
  const [preview, setPreview] = useState<Obj | null>(null),
    [seed, setSeed] = useState("");

  const [user, setUser] = useState<Obj | null>(null),
    [ready, setReady] = useState(false),
    [page, setPage] = useState("Home"),
    [notice, setNotice] = useState(""),
    [error, setError] = useState(""),
    [dark, setDark] = useState(false),
    [menu, setMenu] = useState(false),
    [data, setData] = useState<Obj>({}),
    [loading, setLoading] = useState(false),
    [selected, setSelected] = useState<Obj | null>(null),
    [detail, setDetail] = useState<any>(null),
    [search, setSearch] = useState(""),
    [spec, setSpec] = useState(""),
    [dept, setDept] = useState(""),
    [instFilter, setInstFilter] = useState(""),
    [dateFilter, setDateFilter] = useState(""),
    [category, setCategory] = useState(""),
    [mfa, setMfa] = useState<Obj | null>(null),
    [calendar, setCalendar] = useState("Week"),
    [speech, setSpeech] = useState(""),
    [pickedTime, setPickedTime] = useState(""),
    [bookingDate, setBookingDate] = useState(() => {
      const t = new Date();
      t.setMinutes(t.getMinutes() - t.getTimezoneOffset());
      return t.toISOString().slice(0, 10);
    }),
    [avStep, setAvStep] = useState(20),
    [avWins, setAvWins] = useState<{ day: number; start: string; end: string }[]>([
      { day: 0, start: "09:00", end: "13:00" },
    ]),
    [selCats, setSelCats] = useState<string[]>([]),
    [selDocs, setSelDocs] = useState<Record<number, number[]>>({}),
    [chainStatus, setChainStatus] = useState<Obj | null>(null),
    [aiEval, setAiEval] = useState<Obj | null>(null),
    [aiSim, setAiSim] = useState<Obj[] | null>(null);
  const [pending, setPending] = useState<Obj | null>(null);
  function session(r: Obj) {
    csrf = r.csrf;
    setError("");
    setData({});
    setMfa(null);
    setSpeech("");
    setPending(r.pending ? r : null);
    if (r.user) {
      setUser(r.user);
      go("Overview");
    }
  }
  function clearSession() {
    csrf = "";
    setUser(null);
    setData({});
    setPending(null);
    setMfa(null);
    setSpeech("");
    go("Home");
  }
  async function quit() {
    try {
      await api("/auth/logout", "POST");
      clearSession();
    } catch (e) {
      err(e);
    }
  }
  useEffect(() => {
    if (!pending) return;
    let alive = true;
    async function check() {
      try {
        const r = await api("/auth/status");
        if (alive) {
          setError("");
          if (r.user) session(r);
        }
      } catch (e: any) {
        if (alive) {
          if (["Sign in required", "Account is not active"].includes(e.message))
            clearSession();
          else setError("Connection lost. Retrying…");
        }
      }
    }
    const t = setInterval(check, 4000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [pending]);

  const generation = useRef(0);
  const refreshRef = useRef<() => Promise<void>>(async () => {});
  const say = (s: string) => {
    setNotice(s);
    setError("");
  };
  const err = (e: any) => {
    setError(e.message || String(e));
    setNotice("");
  };
  const go = (p: string) => {
    generation.current++;
    setPage(p);
    setPreview(null);
    setSeed("");
    setMenu(false);
    setSelected(null);
    setDetail(null);
    setSearch("");
    setSpec("");
    setDept("");
    setInstFilter("");
    setDateFilter("");
    setCategory("");
    setError("");
    setNotice("");
    window.scrollTo(0, 0);
  };
  useEffect(() => {
    api("/auth/status")
      .then(session)
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);
  const refresh = useCallback(async () => {
    const g = ++generation.current;
    const next: Obj = {};
    let calls: Obj = { institutions: "/institutions" };
    if (user) {
      calls.notifications = "/notifications";
      switch (page) {
        case "Operations":
          calls.operations = "/operations";
          break;
        case "Queue":
          calls.queue = "/queue";
          break;
        case "Incidents":
          calls.incidents = "/incidents";
          break;
        case "AI companion":
          calls.records = "/records";
          break;
        case "Overview":
          calls = {
            ...calls,
            ...(user.role === "security_admin"
              ? { risk: "/security/risk", users: "/admin/users" }
              : user.role === "hospital_admin"
                ? {
                    users: "/admin/users",
                    appointments: "/appointments",
                    emergencies: "/emergencies",
                  }
                : {
                    appointments: "/appointments",
                    consents: "/consents",
                    records: "/records",
                    emergencies: "/emergencies",
                  }),
          };
          break;
        case "Find doctors":
          calls.doctors =
            "/doctors?" +
            new URLSearchParams({
              q: search,
              specialization: spec,
              department: dept,
              ...(instFilter ? { institution: instFilter } : {}),
            });
          break;
        case "Appointments":
          calls.appointments = "/appointments";
          break;
        case "Schedule":
          calls.doctors = "/doctors";
          calls.requests = "/schedule-requests";
          if (user.role === "doctor") {
            calls.slots = "/slots?doctor=" + user.id + "&available=false";
            calls.availability = "/me/availability";
          }
          break;
        case "Medical vault":
          calls.records =
            "/records?" + new URLSearchParams({ q: search, category });
          calls.consents = "/consents";
          break;
        case "Consent":
          calls.consents = "/consents";
          if (user.role === "patient") {
            calls.records = "/records";
            calls.providers = "/providers";
          }
          break;
        case "Emergency":
          calls.emergencies = "/emergencies";
          if (["patient", "doctor"].includes(user.role))
            calls.urgent = "/urgent";
          break;
        case "Tasks":
          calls.tasks = "/tasks";
          if (["doctor", "staff", "hospital_admin"].includes(user.role))
            calls.requests = "/schedule-requests";
          break;
        case "Users":
          calls.users = "/admin/users";
          break;
        case "Risk monitor":
          calls.risk = "/security/risk";
          break;
        case "Activity":
          calls.audit = "/audit";
          if (user.role === "patient") calls.history = "/me/history";
          break;
        case "Settings":
          calls.sessions = "/auth/sessions";
          break;
        case "Inquiries":
          calls.inquiries = "/inquiries";
          break;
        case "Notifications":
          break;
      }
    }
    await Promise.all(
      Object.entries(calls).map(async ([k, path]) => {
        try {
          next[k] = await api(String(path));
        } catch (e: any) {
          next[k] = k === "risk" ? { scores: [] } : [];
          if (g !== generation.current) return;
          if (
            e.message === "Sign in required" ||
            e.message === "Account is not active"
          ) {
            clearSession();
          } else if (k !== "institutions") setError(e.message);
        }
      }),
    );
    if (g === generation.current) {
      setData(next);
      if (next.availability && Array.isArray(next.availability.windows)) {
        setAvStep(next.availability.slot_minutes || 20);
        setAvWins(
          next.availability.windows.length
            ? next.availability.windows
            : [{ day: 0, start: "09:00", end: "13:00" }],
        );
      }
    }
  }, [user, page, search, spec, dept, instFilter, category]);
  refreshRef.current = refresh;
  useEffect(() => {
    if (!ready) return;
    setLoading(true);
    refresh().finally(() => setLoading(false));
    const t = window.setInterval(refresh, page === "Emergency" ? 4000 : 15000);
    return () => {
      clearInterval(t);
      generation.current++;
    };
  }, [ready, refresh]);
  const run = async (
    fn: () => Promise<any>,
    msg = "Saved",
    after?: (r: any) => void,
  ) => {
    setError("");
    try {
      const r = await fn();
      say(r?.message || msg);
      after?.(r);
      if (!after) await refreshRef.current();
      else window.setTimeout(() => refreshRef.current(), 0);
      return r;
    } catch (e) {
      err(e);
      return null;
    }
  };
  const post = (path: string, d: Obj, msg?: string, after?: (r: any) => void) =>
    run(() => api(path, "POST", d), msg, after);
  const institutions = (data.institutions || []) as Obj[];
  const instOpts = institutions.map(
    (i) => [String(i.id), `${i.name} · ${i.kind}`] as [string, string],
  );
  const btn = (label: string, fn: () => any, kind = "secondary") => (
    <button key={label} type="button" className={kind} onClick={fn}>
      {label}
    </button>
  );

  const loadSlots = async (doc: Obj, available = true, dateOverride?: string) => {
    setSelected(doc);
    setPickedTime("");
    if (patient && available) {
      const candidate = dateOverride || (validISODate(dateFilter) ? dateFilter : "") || (validISODate(bookingDate) ? bookingDate : "") || todayLocalISO();
      setBookingDate(candidate);
      await run(
        () =>
          api(
            "/doctors/" +
              encodeURIComponent(doc.public_id || doc.id) +
              "/slots?date=" +
              encodeURIComponent(candidate),
          ),
        "Slots loaded",
        (r) => setDetail(r),
      );
      return;
    }
    await run(
      () => api("/slots?doctor=" + doc.id + "&available=" + available),
      "Slots loaded",
      (r) => setDetail(r),
    );
  };
  const statusAction = (path: string, id: number, action: string) =>
    post(`${path}/${id}`, { action });
  const list = (k: string): Obj[] => data[k] || [];
  if (!ready) return <main className="loading">Loading MediShield…</main>;

  if (!user)
    return (
      <Entry
        api={api}
        institutions={institutions}
        onSession={session}
        pending={pending}
        quit={quit}
        problem={error}
      />
    );
  const upcoming = list("appointments")
    .filter(
      (a) =>
        ["Pending Approval", "Checked In", "In Consultation"].includes(a.status) ||
        (a.status === "Confirmed" && a.starts > Date.now() / 1000),
    )
    .sort((a, b) => a.starts - b.starts);
  const approvalGuide = user.role === "security_admin"
    ? "You can approve hospital administrators, doctors, hospital staff and laboratory staff. Review their credentials in Users, then select Verify account or Reject."
    : "You can approve doctors and staff registered at your institution. Review their credentials in Users, then select Verify account.";
  const queue = list("users").filter(
    (x) =>
      x.eligible &&
      !x.approved &&
      x.active &&
      (user.role === "hospital_admin" || user.role === "security_admin"),
  );
  const nav = roleNav[user.role] || [];
  const patient = user.role === "patient";
  const doctor = user.role === "doctor";
  const staff = ["staff", "hospital_admin"].includes(user.role);
  const pro = ["doctor", "staff", "lab"].includes(user.role);
  return (
    <div className={"app " + (dark ? "dark" : "")}>
      <aside className={menu ? "sidebar open" : "sidebar"}>
        <button className="brand" onClick={() => go("Overview")}>
          <img src="/icon.svg" alt="" />
          MediShield
        </button>
        <div className="role">{titles[user.role]}</div>
        <nav>
          {nav.map((x: string) => (
            <button
              key={x}
              className={page === x ? "active" : ""}
              onClick={() => go(x)}
            >
              {React.createElement(icons[x] || Activity, { size: 18 })}
              {x}
            </button>
          ))}
        </nav>
        <div className="sidebottom">
          <small>Secure session</small>
          <button onClick={quit}>Sign out</button>
        </div>
      </aside>
      <div
        className="workspace"
        onClick={() => {
          if (menu) setMenu(false);
        }}
      >
        <header className="appheader">
          <button
            className="mobile-menu"
            onClick={(e) => {
              e.stopPropagation();
              setMenu(!menu);
            }}
            aria-label="Toggle menu"
          >
            ☰
          </button>
          <div>
            <span className="eyebrow">MEDSHIELD / {titles[user.role]}</span>
            <h1>{page}</h1>
          </div>
          <div className="headeractions">
            <button
              onClick={() => go("Notifications")}
              aria-label="Notifications"
            >
              Alerts (
              {
                list("notifications").filter((n) => n.status === "unread")
                  .length
              }
              )
            </button>
            <button onClick={() => setDark(!dark)} aria-label="Toggle theme">
              ◐
            </button>
            <button
              className="avatar"
              onClick={() => go("Settings")}
              aria-label="Profile"
            >
              {user.name.slice(0, 2).toUpperCase()}
            </button>
          </div>
        </header>
        <main className="content" key={page}>
          {notice && (
            <div className="notice" role="status">
              {notice}
            </div>
          )}
          {error && (
            <div className="error" role="alert">
              {error}
            </div>
          )}
          {loading && <div className="loadingbar">Loading…</div>}
          {page === "Operations" && (
            <Operations info={data.operations} post={post} />
          )}
          {page === "Incidents" && (
            <Incidents items={list("incidents")} post={post} />
          )}
          {page === "Queue" && (
            <Card title="Live check-in queue">
              <p>Arrival order · Check in visitors under Appointments.</p>
              <Rows
                rows={list("queue")}
                render={(a) => (
                  <>
                    <div>
                      <b>
                        #{a.id} · {a.patient_name}
                      </b>
                      <p>
                        {a.doctor_name} · Arrived {time(a.arrival)}
                      </p>
                      <Badge>{a.status}</Badge>
                    </div>
                    <div className="actions">
                      {doctor &&
                        a.status === "Checked In" &&
                        btn("Start consultation", () =>
                          statusAction(
                            "/appointments",
                            a.id,
                            "In Consultation",
                          ),
                        )}
                      {btn("Open visits", () => go("Appointments"))}
                    </div>
                  </>
                )}
              />
            </Card>
          )}
          {page === "Overview" && (
            <>
              <div className="welcome">
                <div>
                  <p className="eyebrow">YOUR SECURE WORKSPACE</p>
                  <h2>Welcome, {user.name}</h2>
                  <p>
                    {titles[user.role]} · {user.public_id}
                  </p>
                </div>
                <img src="/icon.svg" alt="" />
              </div>
              <div className="metrics">
                {(user.role === "security_admin"
                  ? [
                      ["Accounts", list("users").length],
                      ["Observed actors", data.risk?.scores?.length || 0],
                      [
                        "Unread notifications",
                        list("notifications").filter(
                          (x) => x.status === "unread",
                        ).length,
                      ],
                    ]
                  : user.role === "hospital_admin"
                    ? [
                        [
                          "Awaiting approval",
                          list("users").filter((x) => x.active && !x.approved)
                            .length,
                        ],
                        [
                          "Verified team",
                          list("users").filter((x) => x.active && x.approved)
                            .length,
                        ],
                        ["Appointments", list("appointments").length],
                        [
                          "Emergency requests",
                          list("emergencies").filter(
                            (x) => x.status === "requested",
                          ).length,
                        ],
                      ]
                    : user.role === "lab"
                      ? [
                          [
                            "Patient approval requests",
                            list("consents").filter(
                              (x) => x.status === "pending",
                            ).length,
                          ],
                          [
                            "Approved uploads",
                            list("consents").filter(
                              (x) => x.status === "approved",
                            ).length,
                          ],
                          [
                            "Unread alerts",
                            list("notifications").filter(
                              (x) => x.status === "unread",
                            ).length,
                          ],
                        ]
                      : [
                          [
                            "Appointments",
                            list("appointments").length,
                          ],
                          ...(doctor
                            ? [
                                [
                                  "Pending approvals",
                                  list("appointments").filter(
                                    (x) => x.status === "Pending Approval",
                                  ).length,
                                ],
                              ]
                            : []),
                          ["Accessible records", list("records").length],
                          [
                            "Pending permissions",
                            list("consents").filter(
                              (x) => x.status === "pending",
                            ).length,
                          ],
                          [
                            "Emergency requests",
                            list("emergencies").filter(
                              (x) => x.status === "requested",
                            ).length,
                          ],
                        ]
                ).map(([l, v]) => (
                  <div className="metric" key={l}>
                    <span>{l}</span>
                    <strong>{v}</strong>
                  </div>
                ))}
              </div>
              {(patient || doctor || staff) && (
                <Card title={patient ? "Upcoming visits" : "Visit queue"}>
                  <Rows
                    rows={upcoming.slice(0, 5)}
                    render={(a) => (
                      <>
                        <div>
                          <b>{patient ? a.doctor_name : a.patient_name}</b>
                          <p>
                            {time(a.starts)} · {a.status}
                          </p>
                        </div>
                        {doctor && a.status === "Pending Approval" && (
                          <div className="actions">
                            {btn(
                              "Approve / Confirm",
                              () => statusAction("/appointments", a.id, "Confirmed"),
                              "primary",
                            )}
                            {btn("Decline", () =>
                              statusAction("/appointments", a.id, "Declined"),
                            )}
                          </div>
                        )}
                        {a.status === "Confirmed" &&
                          a.starts < Date.now() / 1000 + 86400 && (
                            <Badge>Within 24 hours</Badge>
                          )}
                        {btn("View visit", () => go("Appointments"))}
                      </>
                    )}
                  />
                  {!upcoming.length &&
                    patient &&
                    btn("Find a doctor", () => go("Find doctors"), "primary")}
                </Card>
              )}
              {["security_admin", "hospital_admin"].includes(user.role) && (
                <Card title="Verification queue">
                <p>{approvalGuide}</p>
                  <Rows
                    rows={queue.slice(0, 5)}
                    render={(u) => (
                      <>
                        <div>
                          <b>{u.name}</b>
                          <p>
                            {titles[u.role]} · {u.details.facility}
                          </p>
                        </div>
                        {btn("Review credentials", () => go("Users"))}
                      </>
                    )}
                  />
                </Card>
              )}
              {user.role === "lab" && (
                <Card title="Report approval requests (Direct with Patient)">
                  <p className="muted">
                    Approval requests go directly between you and the patient — not to administrators.
                  </p>
                  <Rows
                    rows={list("consents").slice(0, 5)}
                    render={(g) => (
                      <>
                        <div>
                          <b>{g.patient_name || g.patient_id} ({g.patient_id})</b>
                          <p>
                            {g.report_title ? g.report_title + " · " : ""}{g.purpose} · {g.status}
                          </p>
                        </div>
                        <div className="actions">
                          {g.initiated_by === "patient" && g.status === "pending" && (
                            <>
                              {btn("Approve", () => statusAction("/consents", g.id, "approved"), "primary")}
                              {btn("Reject", () => statusAction("/consents", g.id, "rejected"))}
                            </>
                          )}
                          {g.status === "approved" &&
                            btn("Submit report", () => go("Medical vault"))}
                        </div>
                      </>
                    )}
                  />
                  {btn("Request patient approval", () => go("Consent"), "primary")}
                </Card>
              )}
              <Card title="Quick actions">
                <div className="actions">
                  {nav
                    .filter((x) => x !== "Overview")
                    .map((x: string) => (
                      <button
                        key={x}
                        className="secondary shortcut"
                        onClick={() => go(x)}
                      >
                        {React.createElement(icons[x] || Activity, {
                          size: 20,
                        })}
                        {x}
                      </button>
                    ))}
                </div>
              </Card>
            </>
          )}
          {page === "Find doctors" && (
            <>
              <Card title="Find an approved healthcare provider">
                <div className="filters">
                  <label>
                    Doctor, hospital, ID or licence ID
                    <input
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Name, hospital, MS-… or licence ID"
                    />
                  </label>
                  <label>
                    Specialization
                    <input
                      value={spec}
                      onChange={(e) => setSpec(e.target.value)}
                    />
                  </label>
                  <label>
                    Department
                    <input
                      value={dept}
                      onChange={(e) => setDept(e.target.value)}
                    />
                  </label>
                  <label>
                    Institution
                    <select
                      value={instFilter}
                      onChange={(e) => setInstFilter(e.target.value)}
                    >
                      <option value="">All</option>
                      {instOpts.map(([v, l]) => (
                        <option key={v} value={v}>
                          {l}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Appointment date
                    <input
                      type="date"
                      value={dateFilter}
                      min={todayLocalISO()}
                      onChange={(e) => {
                        const v = e.target.value;
                        setDateFilter(v);
                        if (validISODate(v)) {
                          setBookingDate(v);
                          if (selected && patient) loadSlots(selected, true, v);
                        }
                      }}
                    />
                  </label>
                </div>
                <Rows
                  rows={list("doctors")}
                  render={(d) => (
                    <>
                      <div>
                        <b>{d.name}</b>
                        <p>
                          {d.details.specialization} · {d.hospital} ·{" "}
                          {d.details.experience != null
                            ? d.details.experience +
                              " yrs · ₹" +
                              d.details.fee / 100
                            : d.details.department}
                        </p>
                        <Badge>{d.details.status || "Not on duty"}</Badge>
                        {d.license_id && <small> Licence: {d.license_id}</small>}
                        <small> ID: {d.public_id}</small>
                        <small>
                          {" "}
                          {d.next_slot
                            ? "Next slot: " + time(d.next_slot)
                            : d.has_availability
                              ? "Weekly slots available"
                              : "No availability published yet"}
                        </small>
                      </div>
                      {btn("View slots", () => loadSlots(d))}
                    </>
                  )}
                />
              </Card>
              {selected && (
                <Card title={"Book with " + selected.name}>
                  <div className="filters">
                    <label>
                      Select date
                      <input
                        type="date"
                        value={bookingDate}
                        min={todayLocalISO()}
                        onChange={(e) => {
                          const nextDate = e.target.value;
                          setBookingDate(nextDate);
                          if (validISODate(nextDate)) loadSlots(selected, true, nextDate);
                        }}
                      />
                    </label>
                  </div>
                  <p className="muted" style={{ marginTop: 10 }}>
                    Choose an available time slot. Your request goes directly to {selected.name} for approval (not to the administrator).
                  </p>
                  {Array.isArray(detail) && detail.length > 0 ? (
                    <>
                      <div className="actions">
                        {detail.map((s: Obj) => (
                          <button
                            key={s.time || s.id}
                            type="button"
                            className={pickedTime === s.time ? "primary" : "secondary"}
                            disabled={!s.available}
                            onClick={() => setPickedTime(s.time)}
                          >
                            {s.time} {s.available ? "" : "(Unavailable)"}
                          </button>
                        ))}
                      </div>
                      {pickedTime && validISODate(bookingDate) && (
                        <Form
                          key={selected.public_id + bookingDate + pickedTime}
                          fields={[f("reason", "Visit reason")]}
                          onSubmit={(d) =>
                            post(
                              "/appointments/book-slot",
                              {
                                doctor_id: selected.public_id || String(selected.id),
                                date: bookingDate,
                                time: pickedTime,
                                reason: d.reason,
                                key: Array.from(
                                  crypto.getRandomValues(new Uint8Array(16)),
                                  (v) => v.toString(16).padStart(2, "0"),
                                ).join(""),
                              },
                              "Appointment request sent to doctor",
                              () => go("Appointments"),
                            )
                          }
                          label={"Confirm booking for " + bookingDate + " at " + pickedTime}
                        />
                      )}
                    </>
                  ) : (
                    <>
                      <Empty text="No weekly slots published on this date yet. Request a preferred time below and the doctor can approve or decline it directly." />
                      {validISODate(bookingDate) && (
                        <Form
                          key={"custom-" + (selected.public_id || selected.id) + bookingDate}
                          fields={[
                            f("time", "Preferred time (HH:MM)", "time"),
                            f("reason", "Visit reason"),
                          ]}
                          onSubmit={(d) =>
                            post(
                              "/appointments/book-slot",
                              {
                                doctor_id: selected.public_id || String(selected.id),
                                date: bookingDate,
                                time: String(d.time || ""),
                                reason: d.reason,
                                custom: true,
                                key: Array.from(
                                  crypto.getRandomValues(new Uint8Array(16)),
                                  (v) => v.toString(16).padStart(2, "0"),
                                ).join(""),
                              },
                              "Appointment request sent to doctor",
                              () => go("Appointments"),
                            )
                          }
                          label={"Request appointment on " + bookingDate}
                        />
                      )}
                    </>
                  )}
                </Card>
              )}
            </>
          )}
          {page === "Appointments" && (
            <>
              <Card title="Appointment history and upcoming visits">
                <Rows
                  rows={list("appointments")}
                  render={(a) => (
                    <>
                      <div>
                        <b>
                          #{a.id} · {patient ? a.doctor_name : a.patient_name}
                        </b>
                        <p>
                          {a.date && a.time ? `${a.date} at ${a.time} IST` : time(a.starts)} · {a.reason}{" "}
                          {!patient && a.patient_code}
                        </p>
                        {a.note && <p className="muted">Note: {a.note}</p>}
                        <Badge>{a.status}</Badge>
                      </div>
                      <div className="actions">
                        {a.status === "Pending Approval" && doctor && (
                          <>
                            {btn(
                              "Approve / Confirm",
                              () => statusAction("/appointments", a.id, "Confirmed"),
                              "primary",
                            )}
                            {btn("Decline", () =>
                              statusAction("/appointments", a.id, "Declined"),
                            )}
                          </>
                        )}
                        {a.status === "Pending Approval" && patient &&
                          btn("Cancel", () => {
                            if (confirm("Cancel this appointment request?"))
                              statusAction("/appointments", a.id, "Cancelled");
                          })}
                        {staff && a.status === "Confirmed" && (
                          <VisitChange visit={a} post={post} />
                        )}
                        {doctor &&
                          ["Completed", "In Consultation"].includes(
                            a.status,
                          ) && <VisitChange visit={a} post={post} follow />}
                        {a.status === "Confirmed" && (
                          <>
                            {btn("Cancel", () => {
                              if (confirm("Cancel this appointment?"))
                                statusAction(
                                  "/appointments",
                                  a.id,
                                  "Cancelled",
                                );
                            })}
                            {patient ? (
                              btn("Reschedule", async () => {
                                setSelected(a);
                                await run(
                                  () => api("/slots?doctor=" + a.doctor),
                                  "Select a new slot",
                                  setDetail,
                                );
                              })
                            ) : (
                              <>
                                {btn("Check in", () =>
                                  statusAction(
                                    "/appointments",
                                    a.id,
                                    "Checked In",
                                  ),
                                )}
                                {btn("No show", () =>
                                  statusAction(
                                    "/appointments",
                                    a.id,
                                    "No Show",
                                  ),
                                )}
                              </>
                            )}
                          </>
                        )}
                        {a.status === "Checked In" &&
                          doctor &&
                          btn("Start consultation", () =>
                            statusAction(
                              "/appointments",
                              a.id,
                              "In Consultation",
                            ),
                          )}
                        {a.status === "In Consultation" && doctor && (
                          <>
                            {btn("Clinical workspace", () => setSelected(a))}
                            {btn("Complete", () =>
                              statusAction("/appointments", a.id, "Completed"),
                            )}
                          </>
                        )}
                        {patient &&
                          a.status === "Completed" &&
                          btn("Book follow-up", () => go("Find doctors"))}
                      </div>
                    </>
                  )}
                />
              </Card>
              {selected && patient && (
                <Card title="Select replacement slot">
                  <Rows
                    rows={Array.isArray(detail) ? detail : []}
                    render={(s) => (
                      <>
                        <b>{time(s.starts)}</b>
                        {btn("Reschedule", () =>
                          post(
                            "/appointments/" + selected.id,
                            { action: "reschedule", slot: s.id },
                            "Rescheduled",
                            () => {
                              setSelected(null);
                              setDetail(null);
                            },
                          ),
                        )}
                      </>
                    )}
                  />
                </Card>
              )}
              {selected && doctor && (
                <Card title={"Clinical encounter #" + selected.id}>
                  <p>
                    Use consent management to request patient records. Clinical
                    entries are saved as immutable encrypted PDFs. This is
                    clinician-authored content, not AI diagnosis.
                  </p>
                  <Form
                    fields={[
                      "symptoms",
                      "findings",
                      "diagnosis",
                      "treatment",
                      "prescription",
                      "notes",
                      "followup",
                    ]
                      .map((x) => f(x, x, "textarea", x === "notes"))
                      .concat(
                        f(
                          "confirm",
                          "I reviewed and approve these clinical notes",
                          "checkbox",
                        ),
                      )}
                    onSubmit={(d) =>
                      post(
                        "/consultations/" + selected.id,
                        d,
                        "Clinical record saved",
                      )
                    }
                    label="Save signed-off clinical record"
                  />
                </Card>
              )}
            </>
          )}
          {page === "Schedule" && (
            <>
              {doctor && (
                <Card title="Weekly availability (auto-generated bookable slots)">
                  <p className="muted">
                    Set your weekly consultation windows so patients can pick any date and book an available slot without manually creating single slots.
                  </p>
                  <div className="fields">
                    <label>
                      Appointment length
                      <select
                        value={avStep}
                        onChange={(e) => setAvStep(Number(e.target.value))}
                      >
                        {[10, 15, 20, 30, 45, 60].map((m) => (
                          <option key={m} value={m}>
                            {m} minutes
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <div className="rows" style={{ marginTop: 10 }}>
                    {avWins.map((w, i) => (
                      <div className="rowitem" key={i}>
                        <div className="filters" style={{ flex: 1 }}>
                          <label>
                            Day
                            <select
                              value={w.day}
                              onChange={(e) =>
                                setAvWins(
                                  avWins.map((x, j) =>
                                    j === i ? { ...x, day: Number(e.target.value) } : x,
                                  ),
                                )
                              }
                            >
                              {DAYS.map((dn, idx) => (
                                <option key={dn} value={idx}>
                                  {dn}
                                </option>
                              ))}
                            </select>
                          </label>
                          <label>
                            Start
                            <input
                              type="time"
                              value={w.start}
                              onChange={(e) =>
                                setAvWins(
                                  avWins.map((x, j) =>
                                    j === i ? { ...x, start: e.target.value } : x,
                                  ),
                                )
                              }
                            />
                          </label>
                          <label>
                            End
                            <input
                              type="time"
                              value={w.end}
                              onChange={(e) =>
                                setAvWins(
                                  avWins.map((x, j) =>
                                    j === i ? { ...x, end: e.target.value } : x,
                                  ),
                                )
                              }
                            />
                          </label>
                        </div>
                        <button
                          type="button"
                          className="secondary"
                          onClick={() => setAvWins(avWins.filter((_, j) => j !== i))}
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                  <div className="actions">
                    <button
                      type="button"
                      className="secondary"
                      onClick={() =>
                        setAvWins([...avWins, { day: 0, start: "09:00", end: "13:00" }])
                      }
                    >
                      + Add window
                    </button>
                    <button
                      type="button"
                      className="primary"
                      onClick={() =>
                        run(
                          () =>
                            api("/me/availability", "PUT", {
                              slot_minutes: avStep,
                              windows: avWins,
                            }),
                          "Weekly availability saved. Patients can now book these slots.",
                        )
                      }
                    >
                      Save availability
                    </button>
                  </div>
                </Card>
              )}
              <Card title="Operational status and appointment slots">
                {doctor && (
                  <Form
                    fields={[
                      pick(
                        "status",
                        "Live status",
                        [
                          "Available",
                          "Busy",
                          "In Consultation",
                          "On Leave",
                          "Not on Duty",
                        ].map((x) => [x, x]),
                      ),
                    ]}
                    initial={{ status: user.details.status }}
                    onSubmit={(d) =>
                      run(
                        () => api("/profile", "PATCH", d),
                        "Status updated",
                        setUser,
                      )
                    }
                    label="Update status"
                  />
                )}
                <Form
                  fields={[
                    ...(doctor
                      ? []
                      : [
                          pick(
                            "doctor",
                            "Doctor",
                            list("doctors")
                              .filter((d) => d.institution === user.institution)
                              .map((d) => [String(d.id), d.name]),
                          ),
                        ]),
                    f("starts", "Start", "datetime-local"),
                    f("ends", "End", "datetime-local"),
                    pick("kind", "Consultation type", [
                      ["In person", "In person"],
                      ["Video", "Video appointment (no call integration)"],
                    ]),
                    f("fee", "Fee (₹)", "number"),
                  ]}
                  initial={{
                    fee: doctor ? (user.details.fee || 0) / 100 : undefined,
                  }}
                  onSubmit={(d) =>
                    post("/slots", {
                      ...d,
                      fee: Math.round(d.fee * 100),
                      doctor: doctor ? user.id : Number(d.doctor),
                    })
                  }
                  label="Publish slot"
                />
              </Card>
              <Card title="Calendar">
                <div className="actions">
                  {["Day", "Week", "Month"].map((x) =>
                    btn(
                      x,
                      () => setCalendar(x),
                      calendar === x ? "primary" : "secondary",
                    ),
                  )}
                  {!doctor &&
                    list("doctors")
                      .filter((d) => d.institution === user.institution)
                      .map((d) => btn(d.name, () => loadSlots(d, false)))}
                </div>
                <Rows
                  rows={(doctor
                    ? list("slots")
                    : Array.isArray(detail)
                      ? detail
                      : []
                  ).filter(
                    (s) =>
                      s.starts <
                      Date.now() / 1000 +
                        ((
                          { Day: 1, Week: 7, Month: 31 } as Record<
                            string,
                            number
                          >
                        )[calendar] || 7) *
                          86400,
                  )}
                  render={(s) => (
                    <>
                      <div>
                        <b>
                          {time(s.starts)} – {time(s.ends)}
                        </b>
                        <p>{s.kind}</p>
                      </div>
                      {btn("Close slot", () =>
                        run(
                          () => api("/slots/" + s.id, "DELETE"),
                          "Slot closed",
                          () => {
                            if (!doctor && selected) loadSlots(selected, false);
                          },
                        ),
                      )}
                    </>
                  )}
                />
              </Card>
              {doctor && (
                <Card title="Schedule change / leave request">
                  <Form
                    fields={[
                      f(
                        "message",
                        "Proposed working hours, leave or break",
                        "textarea",
                      ),
                    ]}
                    onSubmit={(d) => post("/schedule-requests", d)}
                    label="Submit request"
                  />
                </Card>
              )}
              <Card title="Schedule requests">
                <Rows
                  rows={list("requests")}
                  render={(r) => (
                    <>
                      <div>
                        {r.data.message}
                        <p>
                          <Badge>{r.status}</Badge>
                        </p>
                      </div>
                      {staff && r.status === "pending" && (
                        <div className="actions">
                          {btn("Approve", () =>
                            statusAction("/tasks", r.id, "approved"),
                          )}
                          {btn("Reject", () =>
                            statusAction("/tasks", r.id, "rejected"),
                          )}
                        </div>
                      )}
                    </>
                  )}
                />
              </Card>
            </>
          )}
          {page === "Medical vault" && (
            <>
              <Card
                title={
                  patient
                    ? "Upload a medical document"
                    : "Submit an authorized report"
                }
              >
                <p className="muted">
                  PDF, PNG, JPEG · 10 MiB maximum. Documents are encrypted and
                  SHA-256 checked.
                </p>
                <Form
                  fields={[
                    f("file", "Document", "file"),
                    pick(
                      "category",
                      "Category",
                      categories.map((x) => [x, x]),
                    ),
                    ...(!patient
                      ? [
                          pick(
                            "grant",
                            "Approved upload request",
                            list("consents")
                              .filter(
                                (g) =>
                                  g.kind === "upload" &&
                                  g.status === "approved",
                              )
                              .map((g) => [
                                String(g.id),
                                g.patient_id + " · " + g.purpose,
                              ]),
                          ),
                        ]
                      : []),
                    f(
                      "parent",
                      "Prior record ID for amendment (optional)",
                      "number",
                      false,
                    ),
                  ]}
                  onSubmit={(_, fd) => {
                    if (!fd.get("parent")) fd.delete("parent");
                    return run(
                      () => api("/records", "POST", fd),
                      "Document uploaded",
                    );
                  }}
                  label="Upload securely"
                />
              </Card>
              {preview && list("records").some((r) => r.id === preview.id) && (
                <Viewer file={preview} close={() => setPreview(null)} />
              )}
              <Card title="Medical record timeline">
                <div className="filters">
                  <label>
                    Search
                    <input
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                  </label>
                  <label>
                    Category
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                    >
                      <option value="">All</option>
                      {categories.map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                  </label>
                </div>
                <Rows
                  rows={[...list("records")].sort(
                    (a, b) => b.created - a.created,
                  )}
                  render={(r) => (
                    <>
                      <div>
                        <b>
                          #{r.id} · {r.name}
                        </b>
                        <p>
                          {r.category} · {time(r.created)} · {r.source}
                        </p>
                        <Badge>{r.review}</Badge>
                        {r.integrity_ok === 0 ? (
                          <Badge>integrity failed</Badge>
                        ) : (
                          <Badge>integrity ok</Badge>
                        )}
                        {r.parent && <small> Amendment of #{r.parent}</small>}
                      </div>
                      <div className="actions">
                        <a
                          className="secondary"
                          href={base + "/records/" + r.id + "/download"}
                        >
                          Download
                        </a>
                        {btn("Preview", () => setPreview(r))}
                        {(patient || doctor) &&
                          btn("Simplify report", () => {
                            go("AI companion");
                            setSeed(String(r.id));
                          })}
                        {btn("Verify SHA-256", () =>
                          post(
                            "/records/" + r.id + "/verify",
                            {},
                            "Hash matches",
                            setDetail,
                          ),
                        )}
                        {btn("Analyze document", () =>
                          post(
                            "/records/" + r.id + "/forensics",
                            {},
                            "Analysis complete",
                            setDetail,
                          ),
                        )}
                        {patient &&
                          btn("Request correction", () => setSelected(r))}
                        {doctor &&
                          btn("Review", () =>
                            post("/records/" + r.id + "/review", {
                              status: "reviewed",
                            }),
                          )}
                        {doctor &&
                          btn("Flag concern", () =>
                            post("/records/" + r.id + "/review", {
                              status: "concern",
                            }),
                          )}
                      </div>
                    </>
                  )}
                />
              </Card>
              {selected && patient && (
                <Card title={"Correction request #" + selected.id}>
                  <Form
                    fields={[f("message", "Correction required", "textarea")]}
                    onSubmit={(d) =>
                      post(
                        "/records/" + selected.id + "/correction",
                        d,
                        "Request sent",
                        () => setSelected(null),
                      )
                    }
                    label="Request correction"
                  />
                </Card>
              )}
              {detail && (
                <Card title="Document verification result">
                  <pre>{JSON.stringify(detail, null, 2)}</pre>
                  <p>
                    Integrity and forensic indicators do not establish original
                    authenticity.
                  </p>
                </Card>
              )}
            </>
          )}
          {page === "Consent" && pro && (
            <Card title="Confirm patient details">
              <p>
                Match the patient ID and the last four digits of the registered
                phone before requesting permission. This does not grant record
                access.
              </p>
              <Form
                fields={[
                  f("patient_id", "Patient ID"),
                  f("last4", "Last four digits"),
                ]}
                label="Check details"
                onSubmit={(d) => post("/patient-match", d)}
              />
            </Card>
          )}
          {page === "Consent" && (
            <>
              {patient && (
                <Card title="Send direct approval request to Doctor or Lab staff">
                  <p className="muted">
                    These requests go directly between you and your chosen doctor or lab staff member — they never reach administrators.
                  </p>
                  <Form
                    fields={[
                      pick(
                        "provider_id",
                        "Doctor or Lab / Hospital staff",
                        list("providers").map((pv) => [
                          pv.public_id,
                          `${pv.name} · ${titles[pv.role] || pv.role}${pv.hospital ? " · " + pv.hospital : ""} (${pv.public_id})`,
                        ]),
                      ),
                      pick("kind", "Approval type", [
                        ["read", "Allow Doctor to view my records"],
                        ["upload", "Allow Lab / Staff / Doctor to upload a report"],
                      ]),
                      f("report_title", "Report title (for upload requests)", "text", false),
                      f("purpose", "Purpose / details", "textarea"),
                      f("hours", "Duration in hours (1–720)", "number"),
                    ]}
                    initial={{ hours: 24 }}
                    label="Send direct request"
                    onSubmit={(d) =>
                      post(
                        "/consents",
                        { ...d, document_ids: selDocs[0] || [] },
                        "Approval request sent directly (not visible to admin).",
                        () => setSelDocs({ ...selDocs, 0: [] }),
                      )
                    }
                  />
                  {list("records").length > 0 && (
                    <div style={{ marginTop: 10 }}>
                      <small>Select specific records to share (leave unchecked for all records):</small>
                      <div className="actions">
                        {list("records").map((rec) => {
                          const chosen = (selDocs[0] || []).includes(rec.id);
                          return (
                            <button
                              key={rec.id}
                              type="button"
                              className={chosen ? "primary" : "secondary"}
                              onClick={() =>
                                setSelDocs({
                                  ...selDocs,
                                  0: chosen
                                    ? (selDocs[0] || []).filter((x) => x !== rec.id)
                                    : [...(selDocs[0] || []), rec.id],
                                })
                              }
                            >
                              {chosen ? "✓ " : ""}#{rec.id} {rec.name}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </Card>
              )}
              {pro && (
                <Card title={user.role === "lab" ? "Request patient report approval (Direct)" : "Request patient records (Direct)"}>
                  <p className="muted">
                    Goes directly to the patient — never routed to the administrator.
                  </p>
                  <Form
                    fields={[
                      f("patient_id", "MediShield Patient ID"),
                      f("patient_name", "Patient full name (optional identity check)", "text", false),
                      pick(
                        "kind",
                        "Permission",
                        doctor
                          ? [
                              ["read", "Read records"],
                              ["upload", "Upload report"],
                            ]
                          : [["upload", "Upload report"]],
                      ),
                      f(
                        "report_title",
                        "Report title (for upload requests)",
                        "text",
                        false,
                      ),
                      f(
                        "record",
                        "Specific record ID (optional; blank = all records)",
                        "number",
                        false,
                      ),
                      f("purpose", "Purpose", "textarea"),
                      f("hours", "Duration in hours (1–720)", "number"),
                    ]}
                    onSubmit={(d) =>
                      post("/consents", { ...d, categories: selCats }, "Request sent directly to patient.", () =>
                        setSelCats([]),
                      )
                    }
                    initial={{ hours: 24 }}
                    label="Send request"
                  />
                  {doctor && (
                    <div style={{ marginTop: 10 }}>
                      <small>Kinds of records needed (optional):</small>
                      <div className="actions">
                        {categories.slice(0, 8).map((c) => {
                          const on = selCats.includes(c);
                          return (
                            <button
                              key={c}
                              type="button"
                              className={on ? "primary" : "secondary"}
                              onClick={() =>
                                setSelCats(on ? selCats.filter((x) => x !== c) : [...selCats, c])
                              }
                            >
                              {on ? "✓ " : ""}{c}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </Card>
              )}
              {pro && (
                <Card title="Approval requests from patients (Private — not sent to administrator)">
                  <Rows
                    rows={list("consents").filter((g) => g.initiated_by === "patient")}
                    render={(g) => (
                      <>
                        <div>
                          <b>
                            #{g.id} · {g.patient_name || g.patient_id} ({g.patient_id})
                          </b>
                          <p>
                            {g.kind === "read" ? "Shared records access" : "Report upload request"}
                            {g.report_title ? " · " + g.report_title : ""} · {g.purpose}
                          </p>
                          <p>
                            {g.documents?.length
                              ? "Shared files: " + g.documents.map((d: Obj) => d.name).join(", ")
                              : g.record
                                ? "Record #" + g.record
                                : g.kind === "upload"
                                  ? "One-use upload"
                                  : "All records"}{" "}
                            · {g.hours} hours · expiry {time(g.expires)}
                          </p>
                          <Badge>{g.status}</Badge>
                          {g.receipt && (
                            <div className="notice">
                              Delivered · {g.receipt.code} · {g.receipt.category}{" "}
                              · {time(g.receipt.delivered)}
                            </div>
                          )}
                        </div>
                        <div className="actions">
                          {g.status === "pending" && (
                            <>
                              {btn(
                                "Approve",
                                () => statusAction("/consents", g.id, "approved"),
                                "primary",
                              )}
                              {btn("Reject", () =>
                                statusAction("/consents", g.id, "rejected"),
                              )}
                            </>
                          )}
                          {g.kind === "upload" &&
                            g.status === "approved" &&
                            btn("Upload report", () => go("Medical vault"))}
                        </div>
                      </>
                    )}
                  />
                </Card>
              )}
              <Card title="Consent and report submission history">
                <Rows
                  rows={list("consents")}
                  render={(g) => (
                    <>
                      <div>
                        <b>
                          #{g.id} · {g.kind} · {g.provider}
                          {g.provider_role ? " (" + (titles[g.provider_role] || g.provider_role) + ")" : ""}
                        </b>
                        <p>
                          {g.patient_name ? g.patient_name + " · " : ""}{g.patient_id}
                          {g.report_title ? " · " + g.report_title : ""} · {g.purpose}
                        </p>
                        <p>
                          Scope:{" "}
                          {g.documents?.length
                            ? g.documents.map((d: Obj) => d.name).join(", ")
                            : g.record
                              ? "Record #" + g.record
                              : g.kind === "upload"
                                ? "One upload"
                                : "All records"}{" "}
                          · {g.hours} hours · expiry {time(g.expires)}
                          {g.categories?.length ? " · Categories: " + g.categories.join(", ") : ""}
                        </p>
                        <Badge>{g.status}</Badge>
                        {g.initiated_by === "patient" && (
                          <Badge>Direct from patient</Badge>
                        )}
                        {g.receipt && (
                          <div className="notice">
                            Delivered · {g.receipt.code} · {g.receipt.category}{" "}
                            · {time(g.receipt.delivered)}
                          </div>
                        )}
                      </div>
                      <div className="actions">
                        {patient && g.status === "pending" && g.initiated_by !== "patient" && (
                          <>
                            {g.kind === "read" && list("records").length > 0 && (
                              <div style={{ width: "100%", marginBottom: 6 }}>
                                <small>Choose exact records to share (blank = all):</small>
                                <div className="actions">
                                  {list("records").map((rec) => {
                                    const chosen = (selDocs[g.id] || []).includes(rec.id);
                                    return (
                                      <button
                                        key={rec.id}
                                        type="button"
                                        className={chosen ? "primary" : "secondary"}
                                        onClick={() =>
                                          setSelDocs({
                                            ...selDocs,
                                            [g.id]: chosen
                                              ? (selDocs[g.id] || []).filter((x) => x !== rec.id)
                                              : [...(selDocs[g.id] || []), rec.id],
                                          })
                                        }
                                      >
                                        {chosen ? "✓ " : ""}#{rec.id} {rec.name}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            )}
                            <Form
                              fields={[
                                f("hours", "Approve for hours", "number"),
                              ]}
                              initial={{ hours: g.hours }}
                              onSubmit={(d) =>
                                post("/consents/" + g.id, {
                                  action: "approved",
                                  hours: d.hours,
                                  document_ids: selDocs[g.id] || [],
                                })
                              }
                              label="Approve"
                            />
                            {btn("Reject", () =>
                              statusAction("/consents", g.id, "rejected"),
                            )}
                          </>
                        )}
                        {g.status === "pending" &&
                          ((pro && g.initiated_by !== "patient") ||
                            (patient && g.initiated_by === "patient")) &&
                          btn("Withdraw", () =>
                            statusAction("/consents", g.id, "withdraw"),
                          )}
                        {patient &&
                          g.status === "approved" &&
                          btn("Revoke", () =>
                            statusAction("/consents", g.id, "revoked"),
                          )}
                        {!patient &&
                          g.kind === "upload" &&
                          g.status === "approved" &&
                          btn("Upload report", () => go("Medical vault"))}
                      </div>
                    </>
                  )}
                />
              </Card>
            </>
          )}
          {page === "Emergency" && (
            <>
              {doctor && (
                <Card title="Request temporary emergency access">
                  <p>
                    Requires prior patient opt-in and a current checked-in
                    consultation or shared request at this hospital. Every
                    request is audited. Only the essential summary is available
                    for up to 15 minutes.
                  </p>
                  <Form
                    fields={[
                      f("patient_id", "Patient ID"),
                      f(
                        "reason",
                        "Justification (12–500 characters)",
                        "textarea",
                      ),
                    ]}
                    label="Request access"
                    onSubmit={(d) => post("/urgent", d)}
                  />
                </Card>
              )}
              {(doctor || patient) && (
                <Card title="Emergency summary access">
                  {patient && (
                    <p>
                      Set your emergency sharing preference in Settings. Revoke
                      access below at any time.
                    </p>
                  )}
                  <Rows
                    rows={list("urgent")}
                    render={(x) => (
                      <UrgentRow x={x} doctor={doctor} post={post} />
                    )}
                  />
                </Card>
              )}
              <div className="warning">
                If this is a life-threatening emergency, call local emergency
                services directly. This app does not dispatch ambulances or
                guarantee a response.
              </div>
              {patient && (
                <Card title="Request hospital coordination">
                  <Form
                    fields={[
                      pick(
                        "institution",
                        "Hospital",
                        institutions
                          .filter((i) => i.kind === "hospital")
                          .map((i) => [String(i.id), i.name]),
                      ),
                      f("description", "What help is needed?", "textarea"),
                      f("location", "Current location / address"),
                      f(
                        "share",
                        "Share emergency summary if enabled in settings",
                        "checkbox",
                      ),
                    ]}
                    onSubmit={(d) =>
                      post("/emergencies", {
                        ...d,
                        institution: Number(d.institution),
                      })
                    }
                    label="Send emergency request"
                  />
                </Card>
              )}
              <Card title="Emergency requests">
                <Rows
                  rows={list("emergencies")}
                  render={(r) => (
                    <>
                      <div>
                        <b>
                          Request #{r.id} {r.patient_code}
                        </b>
                        <p>{r.data.description}</p>
                        <p>{r.data.location}</p>
                        {r.data.summary && (
                          <pre>{JSON.stringify(r.data.summary, null, 2)}</pre>
                        )}
                        <Badge>{r.status}</Badge>
                      </div>
                      <div className="actions">
                        {patient &&
                          ["requested", "acknowledged"].includes(r.status) &&
                          btn("Cancel", () =>
                            statusAction("/emergencies", r.id, "cancelled"),
                          )}
                        {staff &&
                          r.status === "requested" &&
                          btn("Acknowledge", () =>
                            statusAction("/emergencies", r.id, "acknowledged"),
                          )}
                        {staff &&
                          r.status === "acknowledged" &&
                          btn("Resolve", () =>
                            statusAction("/emergencies", r.id, "resolved"),
                          )}
                      </div>
                    </>
                  )}
                />
              </Card>
            </>
          )}
          {page === "AI companion" && (
            <Assistant records={list("records")} seed={seed} />
          )}
          {page === "Tasks" && (
            <Card title="Review tasks and amendments">
              <Rows
                rows={[
                  ...list("tasks"),
                  ...list("requests").filter(
                    (r) => !list("tasks").some((t) => t.id === r.id),
                  ),
                ]}
                render={(r) => (
                  <>
                    <div>
                      <b>
                        {r.kind} #{r.id}
                      </b>
                      <pre>{JSON.stringify(r.data, null, 2)}</pre>
                      <Badge>{r.status}</Badge>
                    </div>
                    {r.status === "pending" &&
                      (r.target === user.id ||
                        (staff && r.kind === "schedule")) && (
                        <div className="actions">
                          {btn("Approve", () =>
                            statusAction("/tasks", r.id, "approved"),
                          )}
                          {btn("Reject", () =>
                            statusAction("/tasks", r.id, "rejected"),
                          )}
                        </div>
                      )}
                  </>
                )}
              />
            </Card>
          )}
          {page === "Institutions" && (
            <>
              <Card title="Verify and add an institution">
                <p>
                  Only add institutions after independent documentary
                  verification.
                </p>
                <Form
                  fields={[
                    f("name", "Institution name"),
                    f("hospital_id", "Government / institution ID"),
                    f("location", "Location"),
                    pick("kind", "Type", [
                      ["hospital", "Hospital"],
                      ["laboratory", "Laboratory"],
                    ]),
                    f("departments", "Departments (comma separated)"),
                    f("verification", "Verification evidence/reference"),
                  ]}
                  onSubmit={(d) =>
                    post("/institutions", {
                      ...d,
                      departments: d.departments
                        .split(",")
                        .map((x) => x.trim()),
                    })
                  }
                  label="Verify and create"
                />
              </Card>
              <Card title="Institution directory">
                <Rows
                  rows={institutions}
                  render={(r) => (
                    <div>
                      <b>
                        #{r.id} · {r.name}
                      </b>
                      <p>
                        {r.kind} · {r.location}
                      </p>
                    </div>
                  )}
                />
              </Card>
            </>
          )}
          {page === "Users" && (
            <Card title="Account verification and approval">
                <p>{approvalGuide}</p>
              <Rows
                rows={[...list("users")].sort(
                  (a, b) => Number(a.approved) - Number(b.approved),
                )}
                render={(u) => (
                  <>
                    <div>
                      <b>{u.name}</b>
                      <p>
                        {u.email} · {titles[u.role] || u.role} · {u.details.facility} ·
                        Institution {u.institution || "—"}
                      </p>
                      <p>
                        {u.verified
                          ? "Email verified"
                          : u.eligible
                            ? "Local account"
                            : "Email pending"}{" "}
                        · {u.approved ? "Approved" : "Pending"} ·{" "}
                        {u.active ? "Active" : "Disabled"}
                      </p>
                      {u.details.registration && (
                        <p>
                          Credential ID: {u.details.registration}{" "}
                          {u.details.specialization}
                        </p>
                      )}
                      {u.details.hospital_id && (
                        <p>Hospital ID: {u.details.hospital_id}</p>
                      )}
                    </div>
                    {u.id !== user.id && u.role !== "security_admin" && (
                      <div className="actions">
                        {u.eligible &&
                          (!u.approved || !u.active) &&
                          btn(u.active ? "Verify account" : "Reactivate", () =>
                            statusAction("/admin/users", u.id, "approve"),
                          )}
                        {u.eligible &&
                          !u.approved &&
                          u.active &&
                          btn("Reject", () => {
                            const note = prompt("Enter reason for rejection:");
                            if (note && note.trim())
                              post("/admin/users/" + u.id, {
                                action: "reject",
                                note: note.trim(),
                              });
                          })}
                        {u.active &&
                          btn("Disable", () => {
                            if (
                              confirm(
                                "Disable this account and revoke sessions?",
                              )
                            )
                              statusAction("/admin/users", u.id, "disable");
                          })}
                      </div>
                    )}
                  </>
                )}
              />
            </Card>
          )}
          {page === "Risk monitor" && (
            <Card title="Behavioral risk indicators">
              <p>{data.risk?.model}</p>
              <p>{data.risk?.note}</p>
              <div className="actions" style={{ marginBottom: 14 }}>
                {btn("Evaluate model", () =>
                  run(
                    () => api("/security/ai/evaluation"),
                    "Model evaluated on synthetic baseline.",
                    setAiEval,
                  ),
                )}
                {btn("Run synthetic test scenarios", () =>
                  post(
                    "/security/ai/simulate",
                    {},
                    "Synthetic scenarios evaluated.",
                    setAiSim,
                  ),
                )}
              </div>
              {aiEval && (
                <div className="notice">
                  <b>
                    IsolationForest evaluation · Precision {aiEval.precision} · Recall{" "}
                    {aiEval.recall}
                  </b>
                  <p>{aiEval.note}</p>
                  {Object.entries(aiEval.scenarios || {}).map(([k, v]: [string, any]) => (
                    <p key={k}>
                      {k.replace(/_/g, " ")}: {v.flagged}/{v.n} flagged (
                      {Math.round(v.rate * 100)}%)
                    </p>
                  ))}
                </div>
              )}
              {aiSim && (
                <div className="rows" style={{ marginBottom: 14 }}>
                  {aiSim.map((s) => (
                    <div className="rowitem" key={s.scenario}>
                      <div>
                        <b>{s.scenario.replace(/_/g, " ")}</b>
                        <p>
                          score {s.score} · {s.flagged ? s.reasons.join("; ") : "normal"}
                        </p>
                      </div>
                      <Badge>{s.flagged ? "flagged" : "normal"}</Badge>
                    </div>
                  ))}
                </div>
              )}
              <Rows
                rows={data.risk?.scores || []}
                render={(r) => (
                  <>
                    <div>
                      <b>Actor {r.actor || "Unknown"}</b>
                      <p>
                        {r.events} events · {r.denials} denials ·{" "}
                        {r.integrity_failures} integrity failures ·{" "}
                        {r.downloads} record reads · {r.night} overnight logins
                        · {r.urgent} emergency events{" "}
                        {r.margin != null && " · ML margin " + r.margin}
                      </p>
                      {r.anomaly && <Badge>ML outlier</Badge>}
                    </div>
                    <div className="risk">
                      <progress max="100" value={r.risk} />
                      <b>{r.risk}/100</b>
                    </div>
                  </>
                )}
              />
            </Card>
          )}
          {page === "Activity" && (
            <>
              {patient && list("history").length > 0 && (
                <Card title="Who accessed my records">
                  <Rows
                    rows={list("history")}
                    render={(h) => (
                      <>
                        <div>
                          <b>
                            {h.actor} ({h.role})
                          </b>
                          <p>
                            {h.action} · Record #{h.subject} · {time(h.created)}
                          </p>
                        </div>
                        <Badge>{h.outcome}</Badge>
                      </>
                    )}
                  />
                </Card>
              )}
              <Card title="Audit history">
                {user.role === "security_admin" && (
                  <div style={{ marginBottom: 12 }}>
                    {btn("Verify chain integrity", () =>
                      run(
                        () => api("/audit/verify"),
                        "Audit chain checked.",
                        setChainStatus,
                      ),
                    )}
                    {chainStatus && (
                      <div
                        className={chainStatus.ok ? "notice" : "error"}
                        style={{ marginTop: 10 }}
                      >
                        {chainStatus.ok
                          ? `Hash chain intact — ${chainStatus.checked} entries verified.`
                          : `TAMPERING DETECTED at entry #${chainStatus.broken_at} (${chainStatus.checked} entries valid before it).`}
                      </div>
                    )}
                  </div>
                )}
                <Rows
                  rows={list("audit")}
                  render={(r) => (
                    <>
                      <div>
                        <b>{r.action}</b>
                        <p>
                          {time(r.created)} · Actor {r.actor ?? "unknown"} ·{" "}
                          {r.subject}
                          {r.hash ? " · hash " + String(r.hash).slice(0, 12) : ""}
                        </p>
                      </div>
                      <Badge>{r.outcome}</Badge>
                    </>
                  )}
                />
              </Card>
            </>
          )}
          {page === "Notifications" && (
            <Card title="Notifications">
              <Rows
                rows={list("notifications")}
                render={(r) => (
                  <>
                    <div>
                      <b>{r.data.message}</b>
                      <p>{time(r.created)}</p>
                    </div>
                    {r.status === "unread" &&
                      btn("Mark read", () =>
                        post("/notifications/" + r.id, {}),
                      )}
                  </>
                )}
              />
            </Card>
          )}
          {page === "Inquiries" && (
            <Card title="Sales and contact inquiries">
              <Rows
                rows={list("inquiries")}
                render={(r) => (
                  <div>
                    <b>
                      {r.name} · {r.email}
                    </b>
                    <p>{r.message}</p>
                    <small>{time(r.created)}</small>
                  </div>
                )}
              />
            </Card>
          )}
          {page === "Settings" && (
            <>
              <Card title="Profile">
                <p>
                  Account: {user.email} · {user.public_id}
                </p>
                <p>
                  {user.details.phone}{" "}
                  {patient
                    ? [user.details.gender, user.details.blood_group]
                        .filter(Boolean)
                        .join(" · ")
                    : user.details.facility}
                </p>
                {patient && (
                  <Form
                    fields={[
                      ...(patient ? [f("name", "Full name")] : []),
                      ...(patient
                        ? [
                            f("dob", "Date of birth", "date", false),
                            f(
                              "consent_preferences",
                              "Consent preferences",
                              "text",
                              false,
                            ),
                            f("allergies", "Allergies", "textarea", false),
                            f(
                              "medications",
                              "Current medications",
                              "textarea",
                              false,
                            ),
                            f("conditions", "Conditions", "textarea", false),
                            f(
                              "emergency_contact",
                              "Emergency contact",
                              "text",
                              false,
                            ),
                            f(
                              "emergency_share",
                              "Allow emergency summary sharing",
                              "checkbox",
                            ),
                          ]
                        : []),
                    ]}
                    initial={{ ...user.details, name: user.name }}
                    onSubmit={(d) =>
                      run(
                        () => api("/profile", "PATCH", d),
                        "Profile updated",
                        setUser,
                      )
                    }
                    label="Save profile"
                  />
                )}
                {!patient && (
                  <p>
                    {user.name} · {titles[user.role]}{" "}
                    {user.details.registration}
                  </p>
                )}
              </Card>
              <Card title="Multi-factor authentication">
                {user.mfa ? (
                  <Badge>Authenticator enabled</Badge>
                ) : (
                  <>
                    <Form
                      fields={[f("password", "Confirm password", "password")]}
                      onSubmit={(d) =>
                        post(
                          "/auth/mfa/start",
                          { email: user.email, ...d },
                          "Enrollment started",
                          setMfa,
                        )
                      }
                      label="Enable authenticator"
                    />
                    {mfa && (
                      <>
                        <p>
                          Enter this secret into your authenticator app:{" "}
                          <code>{mfa.secret}</code>
                        </p>
                        <Form
                          fields={[f("code", "Authenticator code")]}
                          onSubmit={(d) =>
                            post(
                              "/auth/mfa/confirm",
                              { ...d, encrypted: mfa.encrypted },
                              "MFA enabled",
                              () => {
                                setMfa(null);
                                setUser({ ...user, mfa: true });
                              },
                            )
                          }
                          label="Confirm MFA"
                        />
                      </>
                    )}
                  </>
                )}
              </Card>
              <Card title="Active sessions">
                <Rows
                  rows={list("sessions")}
                  render={(s) => (
                    <>
                      <div>
                        <b>Session created {time(s.created)}</b>
                        <p>Expires {time(s.expires)}</p>
                      </div>
                      {btn("Revoke", () =>
                        run(
                          () => api("/auth/sessions/" + s.id, "DELETE"),
                          "Session revoked",
                        ),
                      )}
                    </>
                  )}
                />
              </Card>
            </>
          )}
        </main>
        <footer className="appfooter">
          MediShield · Your health. Your data. Protected.
        </footer>
      </div>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
if ("serviceWorker" in navigator && import.meta.env.PROD)
  navigator.serviceWorker.register("/sw.js").catch(() => {});
