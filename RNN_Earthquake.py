"""
Recurrent networks on earthquake records (chapter 5 of the learning path): a one-storey building is shaken by
synthetic earthquakes, and networks learn its roof displacement from the ground acceleration alone.

Four models: a linear RNN with two hidden neurons (the form of the building's own equation of motion), a tanh
RNN, a GRU and an LSTM. The records are made here, so nothing is downloaded; they are the same as on the
chapter's web page (record 17 of the test set is the same earthquake in both).

Run:  python RNN_Earthquake.py data                      plot a record and the building's response
      python RNN_Earthquake.py train linear              train a model: linear, rnn, gru or lstm
      python RNN_Earthquake.py train gru --yielding      ... for the building that can yield
      python RNN_Earthquake.py eig                       the period and damping in the linear RNN's eigenvalues
      python RNN_Earthquake.py eig --damage 0.2          ... after the building lost 20% of its stiffness
      python RNN_Earthquake.py test gru --yielding       errors on the test records and on stronger earthquakes
      python RNN_Earthquake.py window                    an MLP that sees only the last n samples, to compare
      python RNN_Earthquake.py damage --noise 0.02       a damage alarm from the prediction error
      python RNN_Earthquake.py record my_quake.txt --rate 100 --unit gal     your own record (e.g. from AFAD)
Options: --hidden (2 for linear, else 16, or 32 for --yielding), --epochs, --lr, --batch 16, --window (steps per
         window for truncated BPTT; 0: whole records; 200 for --yielding), --device cpu|cuda

Needs: pip install torch numpy matplotlib   (a CPU is enough for the linear building: the linear RNN trains in
about 20 seconds, the GRU in about 12 minutes; the yielding building's models take much longer, so train them on a
GPU, e.g. a Google Colab GPU runtime)
"""
import argparse
import json
import math
import time
from pathlib import Path

import matplotlib
import numpy as np
import torch
from torch import nn

matplotlib.use("Agg")   # figures are saved as PNG files (works on Colab, on a server and on Windows alike)
import matplotlib.pyplot as plt  # noqa: E402


#--------------- Hyperparameters ---------------#
T_BUILDING = 0.6       # s, natural period of the building
ZETA = 0.05            # damping ratio
CY = 0.2               # the yielding building: yields at 20% of its weight ...
ALPHA = 0.1            # ... and keeps 10% of its stiffness after yielding
N_TRAIN, N_VAL, N_TEST = 200, 50, 50
BATCH = 16
CLIP = 1.0             # maximum gradient norm
# the building that yields is harder: twice the hidden neurons, more epochs, a smaller step, and windows of
# 200 steps (4 s) that carry the hidden state on (truncated BPTT: five updates per batch instead of one)
HIDDEN = {"elastic": 16, "yielding": 32}                  # the linear RNN always has 2 (the building's 2 states)
EPOCHS = {"elastic": 150, "yielding": 400}
WINDOW = {"elastic": 0, "yielding": 200}                  # 0: whole records
LR = {"elastic": {"linear": 1e-2, "rnn": 3e-3, "gru": 3e-3, "lstm": 3e-3},
      "yielding": {"linear": 3e-3, "rnn": 2e-3, "gru": 2e-3, "lstm": 2e-3}}
SEED = 0
#-----------------------------------------------#

G = 9.81               # m/s²
DT_SIM = 0.005         # s: the building is solved at 200 Hz ...
SUB = 4
DT = DT_SIM * SUB      # ... and the network sees 50 Hz (0.02 s)
DURATION = 20.0        # s, every record
N_SIM = round(DURATION / DT_SIM)
X_SCALE = 0.1          # the network sees the ground acceleration divided by 0.1 g ...
Y_SCALE = 2.0          # ... and predicts the displacement divided by 2 cm (both are then about 1)
SEEDS = {"train": 1000, "val": 2000, "test": 3000, "strong": 4000}   # record i of a set: seed BASE + i
PGA = {"train": (0.05, 0.4), "val": (0.05, 0.4), "test": (0.05, 0.4), "strong": (0.6, 0.8)}   # g
RUNS = Path("runs/rnn")


# =====================================================================
# 1. Synthetic earthquakes
# =====================================================================
class Rand:
    """mulberry32: a small 32-bit random generator. Its numbers are the same in Python and in the web page's
    JavaScript, so record 17 is the same earthquake in both."""

    def __init__(self, seed):
        self.a = seed & 0xFFFFFFFF

    def uniform(self):
        self.a = (self.a + 0x6D2B79F5) & 0xFFFFFFFF
        t = self.a
        t = ((t ^ (t >> 15)) * (t | 1)) & 0xFFFFFFFF
        t = ((t + (((t ^ (t >> 7)) * (t | 61)) & 0xFFFFFFFF)) & 0xFFFFFFFF) ^ t
        return ((t ^ (t >> 14)) & 0xFFFFFFFF) / 4294967296

    def between(self, lo, hi):
        return lo + (hi - lo) * self.uniform()

    def gauss(self):
        """A standard normal number (Box-Muller)."""
        u1 = self.uniform()
        u2 = self.uniform()
        return math.sqrt(-2 * math.log(1 - u1)) * math.cos(2 * math.pi * u2)


def newmark(p, omega, zeta, dt, fy=math.inf, alpha=0.0):
    """Solves u'' + 2 zeta omega u' + f(u) = p (per unit mass) from rest, with Newmark's average acceleration
    method and Newton iterations. The spring is bilinear: it yields at u = fy / omega² and then keeps alpha of its
    stiffness (fy = inf: always elastic). Returns the displacement and the velocity at every step."""
    k = omega * omega
    k2 = (1 - alpha) * k          # the part that yields ...
    fy2 = (1 - alpha) * fy
    k1 = alpha * k                # ... and the part that stays elastic
    c = 2 * zeta * omega
    a0 = 4 / (dt * dt) + 2 * c / dt
    n = len(p)
    us, vs = [0.0] * n, [0.0] * n
    u = v = up = 0.0              # displacement, velocity, plastic displacement
    a = p[0]
    for i in range(1, n):
        rhs = p[i] + (4 / dt + c) * v + a
        du = 0.0
        for _ in range(20):       # Newton: the spring force depends on du
            trial = k2 * (u + du - up)
            if trial > fy2:
                f, kt = fy2, 0.0
            elif trial < -fy2:
                f, kt = -fy2, 0.0
            else:
                f, kt = trial, k2
            f += k1 * (u + du)
            kt += k1
            step = (a0 * du + f - rhs) / (a0 + kt)
            du -= step
            if abs(step) <= 1e-14:
                break
        trial = k2 * (u + du - up)
        if trial > fy2:
            up = u + du - fy2 / k2
        elif trial < -fy2:
            up = u + du + fy2 / k2
        v_new = 2 / dt * du - v
        a = 4 / (dt * dt) * du - 4 / dt * v - a
        v = v_new
        u += du
        us[i], vs[i] = u, v
    return us, vs


def downsample(x):
    """200 Hz → 50 Hz: the mean of every block of 4 samples."""
    return [(x[j] + x[j + 1] + x[j + 2] + x[j + 3]) / 4 for j in range(0, len(x), SUB)]


def ground_motion(seed, pga_lo=0.05, pga_hi=0.4):
    """A synthetic record (Kanai-Tajimi): the soil layer is an oscillator shaken by white noise, and the ground
    moves with it; an envelope makes it rise, stay strong and fade. Returns the acceleration at 200 Hz (m/s², for
    the building), the same at 50 Hz in g (for the network) and the numbers drawn for it."""
    r = Rand(seed)
    fg = r.between(1.5, 4.0)        # Hz, the soil's frequency
    zg = r.between(0.4, 0.7)        # the soil's damping
    t1 = r.between(1.0, 3.0)        # s, end of the rise
    t2 = r.between(6.0, 12.0)       # s, end of the strong part
    pga = r.between(pga_lo, pga_hi)  # g, peak ground acceleration
    w = [r.gauss() for _ in range(N_SIM)]
    wg = 2 * math.pi * fg
    xf, vf = newmark([-x for x in w], wg, zg, DT_SIM)
    acc = []
    for i in range(N_SIM):
        t = i * DT_SIM
        s = t / t1
        env = s * s if t < t1 else (1.0 if t < t2 else math.exp(-0.4 * (t - t2)))
        acc.append(-(2 * zg * wg * vf[i] + wg * wg * xf[i]) * env)
    a50 = downsample(acc)
    scale = pga * G / max(abs(x) for x in a50)
    acc = [x * scale for x in acc]
    return acc, [x * scale / G for x in a50], {"seed": seed, "fg": fg, "zg": zg, "t1": t1, "t2": t2, "pga": pga}


def building(yielding=False, damage=0.0):
    return {"T": T_BUILDING, "zeta": ZETA, "cy": CY if yielding else math.inf, "alpha": ALPHA if yielding else 0.0,
            "damage": damage}


def response(acc, b):
    """The roof displacement (cm, 50 Hz) of building b under the ground acceleration acc (m/s², 200 Hz)."""
    omega = 2 * math.pi / b["T"] * math.sqrt(1 - b["damage"])
    u, _ = newmark([-x for x in acc], omega, b["zeta"], DT_SIM, b["cy"] * G, b["alpha"])
    return [x * 100 for x in downsample(u)]


def dataset(split, n, b):
    """The first n records of a set: X (n, 1000) ground acceleration in g, Y (n, 1000) roof displacement in cm."""
    lo, hi = PGA[split]
    X, Y = [], []
    for i in range(n):
        acc, x, _ = ground_motion(SEEDS[split] + i, lo, hi)
        X.append(x)
        Y.append(response(acc, b))
    return np.array(X, dtype=np.float32), np.array(Y, dtype=np.float32)


# =====================================================================
# 2. The models
# =====================================================================
class LinearRNN(nn.Module):
    """h[t] = W h[t-1] + U x[t],  y[t] = V h[t] + D x[t]: no activation, the form of the building's own equation."""

    def __init__(self, hidden=2):
        super().__init__()
        self.W = nn.Parameter(0.9 * torch.eye(hidden) + 0.01 * torch.randn(hidden, hidden))
        self.U = nn.Parameter(0.1 * torch.randn(hidden, 1))
        self.V = nn.Parameter(0.1 * torch.randn(1, hidden))
        self.D = nn.Parameter(torch.zeros(1, 1))

    def loop(self, x):
        """The definition, step by step (x: batch × steps)."""
        h = torch.zeros(x.shape[0], self.W.shape[0], dtype=x.dtype, device=x.device)
        ys = []
        for t in range(x.shape[1]):
            h = h @ self.W.T + x[:, t:t + 1] @ self.U.T
            ys.append(h @ self.V.T + x[:, t:t + 1] @ self.D.T)
        return torch.cat(ys, 1)

    def forward(self, x):
        """The same numbers as loop(), faster: a linear RNN is a convolution with its impulse response
        k[j] = V W^j U, so y[t] = sum_j k[j] x[t-j] + D x[t] (computed with an FFT)."""
        n = x.shape[1]
        P, Wm, m = self.U, self.W, 1          # columns W^j U for j < m, doubled until m >= n
        while m < n:
            P = torch.cat([P, Wm @ P], dim=1)
            Wm = Wm @ Wm
            m *= 2
        k = (self.V @ P[:, :n]).reshape(n)
        y = torch.fft.irfft(torch.fft.rfft(x, 2 * n) * torch.fft.rfft(k, 2 * n), 2 * n)[:, :n]
        return y + self.D[0, 0] * x


class Recurrent(nn.Module):
    """nn.RNN (tanh), nn.GRU or nn.LSTM with one input, then a linear layer to one output."""

    def __init__(self, kind, hidden):
        super().__init__()
        self.rnn = {"rnn": nn.RNN, "gru": nn.GRU, "lstm": nn.LSTM}[kind](1, hidden, batch_first=True)
        self.out = nn.Linear(hidden, 1)

    def forward(self, x, state=None, return_state=False):
        h, state = self.rnn(x.unsqueeze(-1), state)       # h: batch × steps × hidden
        y = self.out(h).squeeze(-1)
        return (y, state) if return_state else y


def make(kind, hidden):
    if kind == "linear":
        return LinearRNN(hidden)
    model = Recurrent(kind, hidden)
    if kind == "lstm":            # start with the forget gate open (bias 1): the cell keeps its memory at first
        with torch.no_grad():
            model.rnn.bias_ih_l0[hidden:2 * hidden] = 1.0
            model.rnn.bias_hh_l0[hidden:2 * hidden] = 0.0
    return model


def predict(model, X, device):
    """cm: the model's displacement for records of ground acceleration in g."""
    model.eval()
    with torch.no_grad():
        return model(torch.tensor(X / X_SCALE, device=device)).cpu().numpy() * Y_SCALE


def nrmse(p, y):
    """Per record: RMS error / RMS of the true response (0: perfect, 1: as bad as predicting 0); then the mean."""
    return float(np.mean(np.sqrt(np.mean((p - y) ** 2, 1)) / np.sqrt(np.mean(y ** 2, 1))))


def peak_error(p, y):
    pk, yk = np.abs(p).max(1), np.abs(y).max(1)
    return float(np.mean(np.abs(pk - yk) / yk))


def residual_error(p, y):
    """cm: the displacement left at the end (mean of the last second), predicted vs true."""
    return float(np.mean(np.abs(p[:, -50:].mean(1) - y[:, -50:].mean(1))))


# =====================================================================
# 3. Training
# =====================================================================
def run_name(kind, hidden, yielding, damage=0.0):
    return RUNS / ("yielding" if yielding else "elastic") / (f"{kind}{hidden}" + (f"-damage{round(damage * 100)}" if damage else ""))


def train(kind, hidden, yielding, epochs, lr, batch, window, device, damage=0.0):
    b = building(yielding, damage)
    Xtr, Ytr = dataset("train", N_TRAIN, b)
    Xva, Yva = dataset("val", N_VAL, b)
    torch.manual_seed(SEED)
    order = torch.Generator().manual_seed(SEED)
    model = make(kind, hidden).to(device)
    xt = torch.tensor(Xtr / X_SCALE, device=device)
    yt = torch.tensor(Ytr / Y_SCALE, device=device)
    opt = torch.optim.Adam(model.parameters(), lr=lr)
    # the step shrinks along a cosine, from lr to lr/100: big steps first, small ones to settle at the end
    schedule = torch.optim.lr_scheduler.CosineAnnealingLR(opt, T_max=epochs, eta_min=lr / 100)
    best, best_state, history = math.inf, None, []
    started = time.time()
    for epoch in range(1, epochs + 1):
        model.train()
        losses = []
        perm = torch.randperm(len(xt), generator=order)
        for s in range(0, len(xt), batch):
            idx = perm[s:s + batch]
            xb, yb = xt[idx], yt[idx]
            # whole records, or windows that carry the hidden state on (truncated backpropagation through time)
            spans = [(0, xb.shape[1])] if not window or kind == "linear" else \
                [(a, min(a + window, xb.shape[1])) for a in range(0, xb.shape[1], window)]
            state = None
            for a, e in spans:
                if kind == "linear":
                    p = model(xb)
                else:
                    p, state = model(xb[:, a:e], state, return_state=True)
                    state = tuple(z.detach() for z in state) if isinstance(state, tuple) else state.detach()
                loss = torch.mean((p - yb[:, a:e]) ** 2)
                opt.zero_grad()
                loss.backward()
                nn.utils.clip_grad_norm_(model.parameters(), CLIP)
                opt.step()
                losses.append(loss.item())
        schedule.step()
        val = nrmse(predict(model, Xva, device), Yva)
        history.append({"epoch": epoch, "loss": round(float(np.mean(losses)), 6), "val": round(val, 5)})
        if np.isfinite(val) and val < best:
            best, best_state = val, {k: v.detach().clone() for k, v in model.state_dict().items()}
        if epoch == 1 or epoch % 10 == 0 or epoch == epochs:
            print(f"epoch {epoch:4d}  training loss {np.mean(losses):.5f}  validation NRMSE {val:.4f}"
                  f"  ({time.time() - started:.0f} s)", flush=True)
    model.load_state_dict(best_state)            # keep the epoch with the lowest validation error
    path = run_name(kind, hidden, yielding, damage)
    path.parent.mkdir(parents=True, exist_ok=True)
    torch.save(model.state_dict(), path.with_suffix(".pt"))
    info = {"kind": kind, "hidden": hidden, "building": b, "epochs": epochs, "lr": lr, "batch": batch,
            "window": 0 if kind == "linear" else window,         # the linear RNN always sees whole records
            "best_val": round(best, 5), "seconds": round(time.time() - started, 1), "history": history}
    json.dump(info, open(path.with_suffix(".json"), "w"), indent=1, default=str)
    print(f"best validation NRMSE {best:.4f}; saved {path.with_suffix('.pt')}")
    return model


def load(kind, hidden, yielding, device, damage=0.0, args=None):
    """A trained model from runs/rnn/, trained first if it is not there."""
    path = run_name(kind, hidden, yielding, damage).with_suffix(".pt")
    if not path.exists():
        print(f"{path} not found: training it first")
        b = "yielding" if yielding else "elastic"
        epochs = args.epochs if args and args.epochs else EPOCHS[b]
        return train(kind, hidden, yielding, epochs, LR[b][kind], BATCH, WINDOW[b], device, damage)
    model = make(kind, hidden)
    model.load_state_dict(torch.load(path, map_location=device))
    return model.to(device)


# =====================================================================
# 4. Reading the results
# =====================================================================
def eigen(model):
    """The eigenvalues of the linear RNN's W, and the period and damping ratio of each complex pair:
    lambda = exp(s dt) with s = -zeta omega ± i omega sqrt(1 - zeta²)."""
    lam = np.linalg.eigvals(model.W.detach().cpu().numpy().astype(np.float64))
    found = []
    for l in lam:
        if l.imag > 1e-9:
            s = np.log(l) / DT
            found.append((2 * math.pi / abs(s), -s.real / abs(s)))
    return lam, found


def test(model, yielding, device, name):
    b = building(yielding)
    for split in ("test", "strong"):
        X, Y = dataset(split, N_TEST, b)
        p = predict(model, X, device)
        lo, hi = PGA[split]
        print(f"{split:6s} ({lo}-{hi} g): NRMSE {nrmse(p, Y):.4f}, peak error {peak_error(p, Y) * 100:.1f}%, "
              f"permanent drift error {residual_error(p, Y):.3f} cm")
        if split == "test":
            t = np.arange(X.shape[1]) * DT
            fig, ax = plt.subplots(2, 1, figsize=(10, 5), sharex=True)
            ax[0].plot(t, X[17], lw=0.8)
            ax[0].set_ylabel("ground acc. (g)")
            ax[1].plot(t, Y[17], label="true (Newmark)", lw=1.2)
            ax[1].plot(t, p[17], "--", label=name, lw=1.2)
            ax[1].set_ylabel("roof disp. (cm)")
            ax[1].set_xlabel("time (s)")
            ax[1].legend()
            fig.tight_layout()
            out = RUNS / f"test17-{name}.png"
            fig.savefig(out, dpi=120)
            print(f"record 17 of the test set: {out}")


def window_mlp(device):
    """An MLP that sees only the last n samples of the ground acceleration (a fixed window): how long must the
    window be to predict the displacement now? (The elastic building.)"""
    b = building()
    Xtr, Ytr = dataset("train", N_TRAIN, b)
    Xte, Yte = dataset("test", N_TEST, b)

    def windows(X, n):
        pad = np.concatenate([np.zeros((X.shape[0], n - 1), np.float32), X], 1)
        idx = np.arange(X.shape[1])[:, None] + np.arange(n)[None, :]
        return pad[:, idx].reshape(-1, n)

    results = {}
    for n in (1, 10, 25, 50, 100, 150, 250):
        torch.manual_seed(SEED)
        mlp = nn.Sequential(nn.Linear(n, 32), nn.Tanh(), nn.Linear(32, 32), nn.Tanh(), nn.Linear(32, 1)).to(device)
        xt = torch.tensor(windows(Xtr, n) / X_SCALE, device=device)
        yt = torch.tensor(Ytr.reshape(-1, 1) / Y_SCALE, device=device)
        opt = torch.optim.Adam(mlp.parameters(), lr=1e-3)
        for _ in range(30):
            perm = torch.randperm(len(xt), device=device)
            for s in range(0, len(xt), 1024):
                i = perm[s:s + 1024]
                loss = torch.mean((mlp(xt[i]) - yt[i]) ** 2)
                opt.zero_grad()
                loss.backward()
                opt.step()
        with torch.no_grad():
            p = mlp(torch.tensor(windows(Xte, n) / X_SCALE, device=device)).cpu().numpy().reshape(Xte.shape) * Y_SCALE
        params = sum(q.numel() for q in mlp.parameters())
        results[n] = {"seconds": n * DT, "params": params, "nrmse": round(nrmse(p, Yte), 4),
                      "record17": [round(float(v), 4) for v in p[17]]}
        print(f"window {n:3d} samples ({n * DT:4.2f} s): {params:5d} parameters, test NRMSE {nrmse(p, Yte):.4f}")
    json.dump(results, open(RUNS / "window.json", "w"))


def damage_alarm(kind, hidden, device, noise):
    """A model of the healthy building predicts the response; a damaged building (less stiffness) responds
    differently, so the error grows. Alarm when a record's NRMSE is above the 99th percentile of the healthy
    validation records' errors (measured with the same noise)."""
    model = load(kind, hidden, False, device)
    rng = np.random.default_rng(SEED)

    def errors(X, Y):
        if noise:   # measurement noise on both sensors: noise × the record's RMS
            X = X + noise * np.sqrt(np.mean(X ** 2, 1, keepdims=True)) * rng.standard_normal(X.shape)
            Y = Y + noise * np.sqrt(np.mean(Y ** 2, 1, keepdims=True)) * rng.standard_normal(Y.shape)
        p = predict(model, X.astype(np.float32), device)
        return np.sqrt(np.mean((p - Y) ** 2, 1)) / np.sqrt(np.mean(Y ** 2, 1))

    threshold = float(np.percentile(errors(*dataset("val", N_VAL, building())), 99))
    healthy = errors(*dataset("test", N_TEST, building()))
    print(f"threshold {threshold:.4f} (noise {noise:.0%}); false alarms on the healthy building: "
          f"{np.mean(healthy > threshold):.0%} of {N_TEST} records")
    for d in (0.005, 0.01, 0.02, 0.05, 0.1, 0.2):
        e = errors(*dataset("test", N_TEST, building(damage=d)))
        print(f"stiffness -{d:5.1%}: period +{1 / math.sqrt(1 - d) - 1:5.1%}, mean NRMSE {e.mean():.4f}, "
              f"alarm on {np.mean(e > threshold):4.0%} of the records")


def own_record(path, rate, unit, device):
    """Your own record: a text file with one acceleration per line (lines that are not a number are skipped).
    It is resampled to 200 Hz for the building and averaged to 50 Hz for the networks."""
    values = []
    for line in open(path, encoding="utf-8", errors="ignore"):
        parts = line.replace(",", " ").split()
        try:
            values.append(float(parts[-1]))
        except (ValueError, IndexError):
            continue
    to_ms2 = {"g": G, "gal": 0.01, "m/s2": 1.0}[unit]
    a = np.array(values) * to_ms2
    t = np.arange(len(a)) / rate
    t200 = np.arange(0, t[-1], DT_SIM)
    acc = np.interp(t200, t, a)[: len(t200) // SUB * SUB].tolist()
    x = np.array(downsample(acc), dtype=np.float32) / G
    print(f"{len(values)} samples at {rate} Hz ({t[-1]:.1f} s), PGA {np.abs(x).max():.3f} g"
          + ("  (stronger than any training record: the networks extrapolate)" if np.abs(x).max() > 0.4 else ""))
    y = np.array(response(acc, building()), dtype=np.float32)
    for kind, hidden in (("linear", 2), ("gru", 16), ("lstm", 16)):
        path_pt = run_name(kind, hidden, False).with_suffix(".pt")
        if not path_pt.exists():
            continue
        p = predict(load(kind, hidden, False, device), x[None], device)[0]
        print(f"{kind:6s}: NRMSE {nrmse(p[None], y[None]):.4f}, peak {np.abs(p).max():.2f} cm (true {np.abs(y).max():.2f} cm)")


def plot_data():
    b0, b1 = building(), building(yielding=True)
    acc, x, meta = ground_motion(SEEDS["test"] + 17)
    t = np.arange(len(x)) * DT
    fig, ax = plt.subplots(2, 1, figsize=(10, 5), sharex=True)
    ax[0].plot(t, x, lw=0.8)
    ax[0].set_ylabel("ground acc. (g)")
    ax[0].set_title(f"test record 17: PGA {meta['pga']:.2f} g, soil {meta['fg']:.1f} Hz")
    ax[1].plot(t, response(acc, b0), label="elastic")
    ax[1].plot(t, response(acc, b1), label=f"yielding (Cy = {CY}, alpha = {ALPHA})")
    ax[1].set_ylabel("roof disp. (cm)")
    ax[1].set_xlabel("time (s)")
    ax[1].legend()
    fig.tight_layout()
    RUNS.mkdir(parents=True, exist_ok=True)
    fig.savefig(RUNS / "record17.png", dpi=120)
    print(f"saved {RUNS / 'record17.png'}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("command", choices=["data", "train", "eig", "test", "window", "damage", "record"])
    parser.add_argument("what", nargs="?", default=None, help="the model (linear, rnn, gru, lstm) or the record file")
    parser.add_argument("--yielding", action="store_true", help="the building that can yield")
    parser.add_argument("--damage", type=float, default=0.0, help="lost fraction of the stiffness (eig)")
    parser.add_argument("--hidden", type=int, default=None)
    parser.add_argument("--epochs", type=int, default=None)
    parser.add_argument("--lr", type=float, default=None)
    parser.add_argument("--batch", type=int, default=BATCH)
    parser.add_argument("--window", type=int, default=None, help="steps per window (0: whole records)")
    parser.add_argument("--noise", type=float, default=0.0, help="measurement noise for damage, e.g. 0.02")
    parser.add_argument("--rate", type=float, default=100.0, help="samples per second of your record")
    parser.add_argument("--unit", choices=["g", "gal", "m/s2"], default="gal")
    parser.add_argument("--device", default="cuda" if torch.cuda.is_available() else "cpu")
    args = parser.parse_args()
    kind = args.what or "linear"
    b_name = "yielding" if args.yielding else "elastic"
    hidden = args.hidden or (2 if kind == "linear" else HIDDEN[b_name])
    if args.command == "data":
        plot_data()
    elif args.command == "train":
        window = WINDOW[b_name] if args.window is None else args.window
        train(kind, hidden, args.yielding, args.epochs or EPOCHS[b_name], args.lr or LR[b_name][kind], args.batch,
              window, args.device)
    elif args.command == "eig":
        model = load("linear", args.hidden or 2, False, args.device, args.damage, args)
        lam, found = eigen(model)
        print("eigenvalues of W:", ", ".join(f"{l.real:+.4f}{l.imag:+.4f}i" for l in lam))
        expected = T_BUILDING / math.sqrt(1 - args.damage)
        for T, z in found:
            print(f"period {T:.4f} s (the building's: {expected:.4f} s), damping ratio {z:.4f} (the building's: {ZETA})")
    elif args.command == "test":
        test(load(kind, hidden, args.yielding, args.device, args=args), args.yielding, args.device, f"{kind}{hidden}")
    elif args.command == "window":
        RUNS.mkdir(parents=True, exist_ok=True)
        window_mlp(args.device)
    elif args.command == "damage":
        damage_alarm(kind, hidden, args.device, args.noise)
    elif args.command == "record":
        own_record(args.what, args.rate, args.unit, args.device)
