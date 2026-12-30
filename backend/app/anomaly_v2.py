"""AI-assisted security monitoring evaluation & simulation (ported from MEDSHEILD-VERSION-2).

Uses scikit-learn's Isolation Forest trained on a synthetic baseline of normal clinician access
behaviour. Monitoring NEVER grants or blocks access; it only flags patterns for admin review.
"""
import numpy as np
from sklearn.ensemble import IsolationForest

FEATURES = ["accesses_1h", "distinct_patients_1h", "denied_1h", "off_hours", "mb_1h"]
_model = None


def _synthetic_normal(rng, n=4000):
    acc = rng.poisson(2.5, n)
    pats = np.minimum(acc, 1 + rng.poisson(0.5, n))
    denied = rng.poisson(0.12, n)
    off = (rng.random(n) < 0.04).astype(int)
    mb = acc * rng.uniform(0.05, 1.2, n)
    return np.column_stack([acc, pats, denied, off, mb]).astype(float)


def _scenario(rng, kind, n):
    if kind == "bulk_download":
        acc = rng.integers(20, 70, n)
        pats = rng.integers(8, 30, n)
        denied = rng.integers(0, 3, n)
        off = rng.integers(0, 2, n)
        mb = rng.uniform(30, 200, n)
    elif kind == "probing":
        acc = rng.integers(0, 4, n)
        pats = rng.integers(0, 3, n)
        denied = rng.integers(7, 25, n)
        off = rng.integers(0, 2, n)
        mb = rng.uniform(0, 3, n)
    elif kind == "off_hours_sweep":
        acc = rng.integers(14, 40, n)
        pats = rng.integers(7, 20, n)
        denied = rng.integers(0, 3, n)
        off = np.ones(n)
        mb = rng.uniform(15, 90, n)
    else:
        return _synthetic_normal(rng, n)
    return np.column_stack([acc, pats, denied, off, mb]).astype(float)


def model() -> IsolationForest:
    global _model
    if _model is None:
        rng = np.random.default_rng(42)
        _model = IsolationForest(n_estimators=200, contamination=0.01, random_state=42)
        _model.fit(_synthetic_normal(rng))
    return _model


def score(vec) -> tuple[bool, float]:
    m = model()
    x = np.array([vec], dtype=float)
    s = float(m.decision_function(x)[0])
    return bool(m.predict(x)[0] == -1), s


def reasons_for(f: dict) -> list[str]:
    r = []
    if f["accesses_1h"] >= 15:
        r.append(f"{int(f['accesses_1h'])} record accesses in one hour (typical is under 8)")
    if f["distinct_patients_1h"] >= 6:
        r.append(f"records of {int(f['distinct_patients_1h'])} different patients accessed within an hour")
    if f["denied_1h"] >= 3:
        r.append(f"{int(f['denied_1h'])} blocked access attempts within an hour")
    if f["off_hours"] and f["accesses_1h"] >= 3:
        r.append("activity outside normal working hours")
    if f["mb_1h"] >= 25:
        r.append(f"{f['mb_1h']:.0f} MB of records downloaded within an hour")
    return r or ["access pattern differs from the learned baseline"]


def evaluate() -> dict:
    rng = np.random.default_rng(7)
    normal = _scenario(rng, "normal", 500)
    out = {
        "model": "IsolationForest",
        "training": "synthetic baseline of normal behaviour (4000 rows)",
        "scenarios": {},
    }
    m = model()
    fp = int((m.predict(normal) == -1).sum())
    out["scenarios"]["normal"] = {"n": 500, "flagged": fp, "rate": round(fp / 500, 3)}
    tp = 0
    total = 0
    for kind in ("bulk_download", "probing", "off_hours_sweep"):
        x = _scenario(rng, kind, 100)
        flagged = int((m.predict(x) == -1).sum())
        out["scenarios"][kind] = {"n": 100, "flagged": flagged, "rate": round(flagged / 100, 3)}
        tp += flagged
        total += 100
    recall = tp / total
    precision = tp / (tp + fp) if (tp + fp) else 0.0
    out["recall"] = round(recall, 3)
    out["precision"] = round(precision, 3)
    out["note"] = (
        "Synthetic evaluation only. A flag is a prompt for human review - it does not prove "
        "malicious activity, and the model must be validated on authorised real data before deployment."
    )
    return out


def simulate_scenarios() -> list[dict]:
    rng = np.random.default_rng()
    rows = []
    cases = [
        ("normal", "Simulated normal clinician"),
        ("bulk_download", "Simulated bulk download"),
        ("probing", "Simulated blocked-access probing"),
        ("off_hours_sweep", "Simulated off-hours sweep"),
    ]
    for kind, label in cases:
        vec = _scenario(rng, kind, 1)[0]
        f = dict(zip(FEATURES, [float(v) for v in vec]))
        flagged, s = score(list(vec))
        rows.append({
            "scenario": kind,
            "label": label,
            "features": f,
            "flagged": flagged,
            "score": round(s, 4),
            "severity": "high" if s < -0.12 else "medium",
            "reasons": reasons_for(f) if flagged else [],
        })
    return rows
