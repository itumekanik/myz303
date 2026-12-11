"""
A Vision Transformer on MNIST (chapter 8 of the learning path). A digit of 28 × 28 pixels is cut into 49 patches of
4 × 4 pixels; every patch becomes a token (a linear layer turns its 16 pixels into a vector), a learned position
vector says where the patch was, and an extra [CLS] token at the front collects what the digit is. The blocks are
the GPT's blocks of Transformer_Corpus.py without the causal mask: every patch sees every other patch. Next to it
chapter 3's CNN (SimpleCNN.py), trained on the same images with the same number of steps: which one needs more data?

Run:  python ViT_MNIST.py train                  the ViT on 50,000 images (a few minutes on a GPU)
      python ViT_MNIST.py train --model cnn      chapter 3's CNN, the same way
      python ViT_MNIST.py train --n 1000         ... on fewer images
      python ViT_MNIST.py sizes                  both on 1,000, 5,000 and 50,000 images: the table of the chapter
      python ViT_MNIST.py look                   pictures in runs/vit/: what [CLS] looks at, how alike the position
                                                 vectors are
      python ViT_MNIST.py hf                     ★★ a pretrained ViT (Hugging Face) fine-tuned on a few digits
                                                 (--hf-model: another model of the hub)
Options: --n, --patch, --dim, --layers, --heads, --positions learned|none, --steps, --batch, --lr, --seed,
         --device cpu|cuda

Needs: pip install torch torchvision numpy matplotlib, and next to this file SimpleCNN.py (chapter 3),
       Transformer_Corpus.py and Embeddings_Corpus.py (chapters 8 and 6). MNIST is downloaded into data/ the first
       time, as SimpleCNN.py does. hf needs  pip install transformers  (the model is about 350 MB).
"""
import argparse
import copy
import json
import math
import sys
import time
from pathlib import Path

import numpy as np
import torch
import torch.nn.functional as F
from torch import nn

import Embeddings_Corpus as E     # the random numbers (mulberry32), as on the page
import Transformer_Corpus as T    # the Transformer block

#--------------- Settings ---------------#
SETTINGS = {
    "patch": 4,             # pixels per side of a patch: 28 / 4 = 7 patches per side, 49 in all
    "dim": 64,              # numbers per token vector
    "layers": 4,
    "heads": 4,
    "ffn": 256,             # neurons of each block's feed-forward network
    "positions": "learned", # a learned vector per position, or "none" (the patches become a set)
    "dropout": 0.1,
    "n": 50000,             # training images, from the first 50,000 of MNIST's training set
    "steps": 6000,          # updates of `batch` images; the step with the best validation accuracy is kept
    "batch": 128,
    "lr": 1e-3,             # AdamW: warm-up over 200 steps, then a cosine down to 0
    "weight_decay": 0.05,
    "eval_every": 500,
    "seed": 0,
}
#----------------------------------------#

RUNS = Path("runs/vit")
WARMUP = 200


def settings(**changes):
    unknown = set(changes) - set(SETTINGS)
    if unknown:
        raise SystemExit(f"unknown setting: {', '.join(sorted(unknown))}")
    s = {**SETTINGS, **changes}
    if (min(s["patch"], s["dim"], s["heads"], s["layers"], s["steps"], s["batch"]) < 1 or 28 % s["patch"]
            or s["dim"] % s["heads"] or not 1 <= s["n"] <= 50000 or s["positions"] not in ("learned", "none")):
        raise SystemExit("--patch must divide 28, --dim must be a multiple of --heads, --layers, --steps and --batch "
                         "at least 1, --n between 1 and 50,000, --positions learned or none")
    return s


def block_settings(s):
    """The settings of Transformer_Corpus's block for the ViT: no causal mask, GPT-2's normalisation before."""
    return T.settings(dim=s["dim"], heads=s["heads"], ffn=s["ffn"], dropout=s["dropout"], causal=False,
                      layers=s["layers"])


def patches(x, P):
    """Images (B × 1 × 28 × 28) as patches (B × n × P²): patch k is row k // (28/P), column k % (28/P); its pixels
    row by row."""
    B = x.shape[0]
    return x.unfold(2, P, P).unfold(3, P, P).reshape(B, -1, P * P)


class ViT(nn.Module):
    """Patches → vectors, [CLS] in front, position vectors added, the blocks, a last normalisation; the scores of
    the ten digits are read from [CLS]'s vector."""

    def __init__(self, s, rand, dtype=torch.float32):
        super().__init__()
        n, d = (28 // s["patch"]) ** 2, s["dim"]
        self.s, self.n = s, n
        bs = block_settings(s)
        self.embed = nn.Linear(s["patch"] ** 2, d, dtype=dtype)
        self.cls = nn.Parameter(torch.zeros(1, d, dtype=dtype))
        self.positions = nn.Parameter(torch.zeros(n + 1, d, dtype=dtype)) if s["positions"] == "learned" else None
        self.blocks = nn.ModuleList(T.Block(bs, dtype) for _ in range(s["layers"]))
        self.norm = nn.LayerNorm(d, dtype=dtype)
        self.head = nn.Linear(d, 10, dtype=dtype)
        self.drop = nn.Dropout(s["dropout"])
        small = 0.02 / math.sqrt(2 * s["layers"])

        def draw(p, scale):
            with torch.no_grad():
                p.copy_(torch.tensor(rand.gauss(p.numel()).reshape(p.shape) * scale, dtype=p.dtype))

        for p in (self.embed.weight, self.cls) + ((self.positions,) if self.positions is not None else ()):
            draw(p, 0.02)
        for b in self.blocks:
            for lin, scale in ((b.qkv, 0.02), (b.out, small), (b.up, 0.02), (b.down, small)):
                draw(lin.weight, scale)
                nn.init.zeros_(lin.bias)
        draw(self.head.weight, 0.02)
        nn.init.zeros_(self.embed.bias)
        nn.init.zeros_(self.head.bias)

    def forward(self, x, keep=None):
        """x: images (B × 1 × 28 × 28), pixels 0 … 1. Returns the scores of the digits (B × 10); keep, a dict,
        gets "maps": each block's attention (B × heads × 50 × 50, token 0 is [CLS])."""
        z = self.embed(patches(x, self.s["patch"]))
        z = torch.cat([self.cls.expand(len(z), 1, -1), z], 1)
        if self.positions is not None:
            z = z + self.positions
        z = self.drop(z)
        for b in self.blocks:
            z = b(z, keep)
        return self.head(self.norm(z[:, 0]))


def cnn():
    """Chapter 3's network, as SimpleCNN.py defines it."""
    from SimpleCNN import SimpleCNN
    return SimpleCNN()


def mnist(device):
    """MNIST as tensors: the first 50,000 training images, the last 10,000 for validation, and the test set."""
    from torchvision import datasets
    train = datasets.MNIST("data", train=True, download=True)
    test = datasets.MNIST("data", train=False, download=True)
    X = train.data.float().div(255).unsqueeze(1)
    Xt = test.data.float().div(255).unsqueeze(1)
    Y = train.targets
    return ((X[:50000].to(device), Y[:50000].to(device)), (X[50000:].to(device), Y[50000:].to(device)),
            (Xt.to(device), test.targets.to(device)))


def subset(n):
    """The same n training images for every model: a fixed random order of the first 50,000."""
    return torch.tensor(E.shuffled(50000, E.Rand(1234))[:n])


def accuracy(model, X, Y, batch=1000):
    right = 0
    with T.evaluating(model), torch.no_grad():
        for a in range(0, len(X), batch):
            right += (model(X[a:a + batch]).argmax(1) == Y[a:a + batch]).sum().item()
    return right / len(X)


def train(kind="vit", data=None, device="cpu", log=print, **changes):
    """Trains the ViT (or the CNN) on settings(**changes)["n"] images; returns the model and its numbers."""
    s = settings(**changes)
    (X, Y), (Xv, Yv), (Xt, Yt) = data or mnist(device)
    pick = subset(s["n"]).to(X.device)
    X, Y = X[pick], Y[pick]
    torch.manual_seed(s["seed"])
    model = (ViT(s, E.Rand(s["seed"])) if kind == "vit" else cnn()).to(device)
    decay = s["weight_decay"] if kind == "vit" else 0.0          # chapter 3's CNN trained without it
    groups = [{"params": [p for p in model.parameters() if p.dim() >= 2], "weight_decay": decay},
              {"params": [p for p in model.parameters() if p.dim() < 2], "weight_decay": 0.0}]
    opt = torch.optim.AdamW(groups, lr=s["lr"])
    g = torch.Generator(device="cpu").manual_seed(s["seed"])
    best, started = (-1.0, 0, None), time.time()
    for step in range(s["steps"]):
        lr = s["lr"] * (step + 1) / WARMUP if step < WARMUP else \
            s["lr"] * 0.5 * (1 + math.cos(math.pi * (step - WARMUP) / max(1, s["steps"] - WARMUP)))
        for group in opt.param_groups:
            group["lr"] = lr
        ix = torch.randint(len(X), (s["batch"],), generator=g).to(X.device)
        loss = F.cross_entropy(model(X[ix]), Y[ix])
        opt.zero_grad(set_to_none=True)
        loss.backward()
        opt.step()
        if (step + 1) % s["eval_every"] == 0 or step + 1 == s["steps"]:
            valid = accuracy(model, Xv, Yv)
            if valid > best[0]:
                best = (valid, step + 1, copy.deepcopy(model.state_dict()))
            if log:
                log(f"  step {step + 1:5d}  validation {valid:.2%}  ({time.time() - started:.0f} s)")
    model.load_state_dict(best[2])
    result = {"model": kind, "n": s["n"], "parameters": sum(p.numel() for p in model.parameters()),
              "valid": best[0], "step": best[1], "test": accuracy(model, Xt, Yt), "seconds": time.time() - started}
    return model, result


def run_path(kind, s):
    parts = [f"{k}-{v}" for k, v in s.items() if v != SETTINGS[k]]
    return RUNS / ("_".join([kind] + parts) + ".pt")


def load_or_train(kind, data, device, log=print, **changes):
    """A saved model (runs/vit/), or one trained now if it is not there; log=None trains without the step lines."""
    s = settings(**changes)
    path = run_path(kind, s)
    if path.exists():
        saved = torch.load(path, weights_only=False, map_location="cpu")
        if saved["settings"] == s:
            model = (ViT(s, E.Rand(s["seed"])) if kind == "vit" else cnn())
            model.load_state_dict(saved["state"])
            return model.to(device), saved["result"]
    print(f"training {path.name} …")
    model, result = train(kind, data, device, log, **changes)
    path.parent.mkdir(parents=True, exist_ok=True)
    torch.save({"settings": s, "result": result, "state": {k: v.cpu() for k, v in model.state_dict().items()}}, path)
    return model, result


def cls_attention(model, x):
    """Where [CLS] looks in every block (averaged over the heads), and the rollout: the attention multiplied through
    the blocks, half of each step kept on the token itself (the residual connection)."""
    keep = {}
    with T.evaluating(model), torch.no_grad():
        model(x, keep)
    side = 28 // model.s["patch"]
    per_block = [A.mean(1)[:, 0, 1:].reshape(-1, side, side) for A in keep["maps"]]
    eye = torch.eye(model.n + 1, dtype=x.dtype, device=x.device)
    roll = eye.expand(len(x), -1, -1)
    for A in keep["maps"]:
        roll = (0.5 * A.mean(1) + 0.5 * eye) @ roll
    return per_block, roll[:, 0, 1:].reshape(-1, side, side)


def position_similarity(model):
    """The cosine similarity of every patch's position vector with every other's (n × n)."""
    P = F.normalize(model.positions[1:].detach(), dim=1)
    return (P @ P.T).cpu().numpy()


def look(model, data):
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    _, _, (Xt, Yt) = data
    x = Xt[:6]
    per_block, roll = cls_attention(model, x)
    fig, ax = plt.subplots(6, len(per_block) + 2, figsize=(2 * (len(per_block) + 2), 12))
    for r in range(6):
        ax[r, 0].imshow(x[r, 0].cpu(), cmap="gray")
        ax[r, 0].set_title(f"digit {int(Yt[r])}")
        for b, m in enumerate(per_block):
            ax[r, b + 1].imshow(m[r].cpu(), cmap="viridis")
            ax[r, b + 1].set_title(f"block {b + 1}")
        ax[r, -1].imshow(roll[r].cpu(), cmap="viridis")
        ax[r, -1].set_title("rollout")
    for a in ax.flat:
        a.axis("off")
    plt.tight_layout()
    RUNS.mkdir(parents=True, exist_ok=True)
    plt.savefig(RUNS / "look.png", dpi=70)
    if model.positions is not None:
        S = position_similarity(model)
        side = 28 // model.s["patch"]
        fig, ax = plt.subplots(side, side, figsize=(8, 8), squeeze=False)
        for i in range(side * side):
            ax[i // side, i % side].imshow(S[i].reshape(side, side), cmap="viridis", vmin=-1, vmax=1)
            ax[i // side, i % side].axis("off")
        plt.tight_layout()
        plt.savefig(RUNS / "positions.png", dpi=70)
    print(f"saved {RUNS / 'look.png'}" + (f" and {RUNS / 'positions.png'}" if model.positions is not None else ""))


def hf(data, name="google/vit-base-patch16-224-in21k", n=1000, epochs=1, device="cpu"):
    """★★ A ViT pretrained on 14 million images (ImageNet-21k), fine-tuned on n MNIST digits: the digits are made
    RGB and 224 × 224 by the model's image processor. Downloads the model the first time (about 350 MB)."""
    try:
        from transformers import AutoImageProcessor, AutoModelForImageClassification
    except ImportError:
        raise SystemExit("hf needs the transformers package: pip install transformers")
    from PIL import Image
    (X, Y), _, (Xt, Yt) = data
    pick = subset(n).to(X.device)
    proc = AutoImageProcessor.from_pretrained(name)
    model = AutoModelForImageClassification.from_pretrained(name, num_labels=10,
                                                            ignore_mismatched_sizes=True).to(device)
    opt = torch.optim.AdamW(model.parameters(), lr=5e-5)

    def pixels(images):
        rgb = [Image.fromarray((im[0].cpu().numpy() * 255).astype(np.uint8)).convert("RGB") for im in images]
        return proc(images=rgb, return_tensors="pt")["pixel_values"].to(device)

    print(f"{name}: {sum(p.numel() for p in model.parameters()):,} parameters; {n} training digits")
    for epoch in range(epochs):
        model.train()
        order = pick[torch.randperm(len(pick))]
        for a in range(0, len(order), 16):
            ix = order[a:a + 16]
            loss = model(pixel_values=pixels(X[ix]), labels=Y[ix].to(device)).loss
            opt.zero_grad()
            loss.backward()
            opt.step()
        model.eval()
        right = 0
        with torch.no_grad():
            for a in range(0, 1000, 50):
                guess = model(pixel_values=pixels(Xt[a:a + 50])).logits.argmax(-1).cpu()
                right += (guess == Yt[a:a + 50].cpu()).sum().item()
        print(f"  epoch {epoch + 1}: {right / 1000:.1%} right on 1,000 test digits")


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("command", choices=["train", "sizes", "look", "hf"])
    parser.add_argument("--model", choices=["vit", "cnn"], default="vit")
    for name in ("n", "patch", "dim", "layers", "heads", "steps", "batch", "seed"):
        parser.add_argument(f"--{name}", type=int, default=None)
    parser.add_argument("--lr", type=float, default=None)
    parser.add_argument("--positions", choices=["learned", "none"], default=None)
    parser.add_argument("--hf-model", default="google/vit-base-patch16-224-in21k",
                        help="hf: a model of the Hugging Face hub")
    parser.add_argument("--device", default="cuda" if torch.cuda.is_available() else "cpu")
    args = parser.parse_args()
    changes = {k: getattr(args, k) for k in ("n", "patch", "dim", "layers", "heads", "steps", "batch", "seed", "lr",
                                             "positions") if getattr(args, k) is not None}
    settings(**changes)                          # a setting that cannot work stops here, before MNIST is loaded
    data = mnist(args.device)
    if args.command == "train":
        model, r = load_or_train(args.model, data, args.device, **changes)
        print(f"{args.model}: {r['parameters']:,} parameters, {r['n']:,} images; kept step {r['step']}; "
              f"validation {r['valid']:.2%}, test {r['test']:.2%}")
    elif args.command == "sizes":
        print(f"{'images':>8s}  {'ViT':>7s}  {'CNN':>7s}   (test accuracy)")
        for n in (1000, 5000, 50000):
            row = [load_or_train(kind, data, args.device, None, **{**changes, "n": n})[1]["test"]
                   for kind in ("vit", "cnn")]
            print(f"{n:8,d}  {row[0]:7.2%}  {row[1]:7.2%}")
    elif args.command == "look":
        model, _ = load_or_train("vit", data, args.device, **changes)
        look(model, data)
    else:
        hf(data, args.hf_model, device=args.device)
