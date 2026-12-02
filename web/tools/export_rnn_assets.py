"""
Writes the data files of the RNN chapter (chapter 5) from the runs of RNN_Earthquake.py.

  public/data/rnn-models.js        the eight trained models (weights, training history, test scores) and the
                                   window-MLP comparison of runs/rnn/window.json
  tests/fixtures/rnn-parity.json   records, predictions and gradients computed in Python, which
                                   tests/unit/rnn.test.ts compares with the TypeScript engine

Run from the repository root, after training (see RNN_Earthquake.py):
    python web/tools/export_rnn_assets.py
The scores are measured here with the chapter's own code (RNN_Earthquake.py), on its test records.
"""
import json
import math
import sys
from pathlib import Path

import numpy as np
import torch

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))
import RNN_Earthquake as R  # noqa: E402

WEB = ROOT / "web"
RUNS = ROOT / "runs" / "rnn"
KINDS = ["linear", "rnn", "gru", "lstm"]


def f32(v):
    """A weight exactly as the model stores it: the float32 value, written as the float64 that equals it (so the
    web page computes with exactly PyTorch's weights)."""
    return float(np.float32(v))


def short(v, digits=6):
    return float(f"{v:.{digits}g}")


def records64(split, n, b):
    """The records in float64, exactly as the web page makes them (R.dataset rounds them to float32)."""
    lo, hi = R.PGA[split]
    X, Y = [], []
    for i in range(n):
        acc, x, _ = R.ground_motion(R.SEEDS[split] + i, lo, hi)
        X.append(x)
        Y.append(R.response(acc, b))
    return np.array(X), np.array(Y)


def predict64(model, X):
    """cm, computed in float64 like the web page (the weights are the float32 ones)."""
    m = R.make(*KIND_OF[id(model)]).double()
    m.load_state_dict({k: v.double() for k, v in model.state_dict().items()})
    m.eval()
    with torch.no_grad():
        return m(torch.tensor(X / R.X_SCALE)).numpy() * R.Y_SCALE


KIND_OF = {}


def scores(model, b):
    out = {}
    for split in ("test", "strong"):
        X, Y = records64(split, R.N_TEST, b)
        p = predict64(model, X)
        out[split] = {"nrmse": short(R.nrmse(p, Y), 4), "peak": short(R.peak_error(p, Y), 4),
                      "residual": short(R.residual_error(p, Y), 4)}
    return out


def main():
    data = {"source": "RNN_Earthquake.py", "buildings": {}}
    loaded = {}
    for key in ("elastic", "yielding"):
        b = R.building(yielding=key == "yielding")
        models = {}
        for kind in KINDS:
            hidden = 2 if kind == "linear" else R.HIDDEN[key]      # the sizes RNN_Earthquake.py trains by default
            runs = [RUNS / key / f"{kind}{hidden}.json"]
            if not runs[0].exists():
                raise SystemExit(f"no run for {key}/{kind}: python RNN_Earthquake.py train {kind}"
                                 + (" --yielding" if key == "yielding" else ""))
            info = json.load(open(runs[-1]))
            model = R.make(kind, info["hidden"])
            model.load_state_dict(torch.load(runs[-1].with_suffix(".pt"), map_location="cpu"))
            model.eval()
            KIND_OF[id(model)] = (kind, info["hidden"])
            loaded[(key, kind)] = model
            s = scores(model, b)
            models[kind] = {
                "H": info["hidden"],
                "epochs": info["epochs"],
                # the linear RNN always sees whole records (runs written before this was recorded say 200)
                "window": 0 if kind == "linear" else info.get("window", 0),
                "seconds": info["seconds"],
                "params": sum(p.numel() for p in model.parameters()),
                "state": {k: [f32(v) for v in t.reshape(-1).tolist()] for k, t in model.state_dict().items()},
                "history": [[e["epoch"], short(e["loss"], 4), short(e["val"], 4)] for e in info["history"]],
                **s,
            }
            print(f"{key:8s} {kind:6s} H={info['hidden']:2d}: test NRMSE {s['test']['nrmse']}, strong {s['strong']['nrmse']}")
        bb = dict(b)
        bb["cy"] = None if math.isinf(bb["cy"]) else bb["cy"]
        data["buildings"][key] = {"building": bb, "models": models}
    window = RUNS / "window.json"
    if not window.exists():
        raise SystemExit("no runs/rnn/window.json: python RNN_Earthquake.py window")
    data["window"] = json.load(open(window))
    text = "(window.__AI_DATA__ ||= {})[\"rnn-models\"] = " + json.dumps(data, separators=(",", ":")) + ";\n"
    out = WEB / "public" / "data" / "rnn-models.js"
    out.write_text(text, encoding="utf-8", newline="\n")
    print(f"wrote {out.relative_to(ROOT)} ({len(text) / 1024:.0f} KB)")

    # ------------------------------------------------------------------ fixtures for the unit tests
    fixture = {"records": [], "models": {}, "thresholds": {}}
    # the damage alarm's threshold: the 99th percentile of the NRMSE on the undamaged building's 50 validation records
    Xv, Yv = records64("val", R.N_VAL, R.building())
    pv = predict64(loaded[("elastic", "linear")], Xv)
    errors = np.sqrt(np.mean((pv - Yv) ** 2, 1)) / np.sqrt(np.mean(Yv ** 2, 1))
    fixture["thresholds"]["elastic/linear"] = float(np.percentile(errors, 99))
    print(f"alarm threshold of the linear RNN: {fixture['thresholds']['elastic/linear']:.5f}")
    for split, i, b in [("test", 17, R.building()), ("train", 0, R.building(yielding=True)),
                        ("strong", 5, R.building(yielding=True, damage=0.2)), ("val", 49, R.building())]:
        lo, hi = R.PGA[split]
        acc, x, meta = R.ground_motion(R.SEEDS[split] + i, lo, hi)
        y = R.response(acc, b)
        bb = dict(b)
        bb["cy"] = None if math.isinf(bb["cy"]) else bb["cy"]
        fixture["records"].append({"split": split, "index": i, "building": bb, "meta": meta, "x": x, "y": y})
    x17 = np.array(fixture["records"][0]["x"], dtype=np.float64)
    y17 = np.array(fixture["records"][0]["y"], dtype=np.float64)
    for (key, kind), model in loaded.items():
        m = model.double()
        xt = torch.tensor(x17[None] / R.X_SCALE)
        with torch.no_grad():
            pred = (m(xt)[0] * R.Y_SCALE).tolist()
        # the gradient of the mean squared error over the first 120 steps, with the loop form for the linear model
        m.zero_grad()
        xs, ys = xt[:, :120], torch.tensor(y17[None, :120] / R.Y_SCALE)
        p = m.loop(xs) if kind == "linear" else m(xs)
        loss = torch.mean((p - ys) ** 2)
        loss.backward()
        fixture["models"][f"{key}/{kind}"] = {
            "pred": pred,
            "loss120": loss.item(),
            "grad120": {k: v.grad.reshape(-1).tolist() for k, v in m.named_parameters()},
        }
        model.float()
    out = WEB / "tests" / "fixtures" / "rnn-parity.json"
    out.write_text(json.dumps(fixture), encoding="utf-8", newline="\n")
    print(f"wrote {out.relative_to(ROOT)} ({out.stat().st_size / 1024:.0f} KB)")


if __name__ == "__main__":
    main()
