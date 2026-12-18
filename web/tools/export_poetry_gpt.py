"""
Exports pre-trained Turkish Poetry GPT PyTorch checkpoints (strictly read-only from OLD/) into
offline-ready browser data bundles and a PyTorch parity fixture:

  web/public/data/poetry-gpt-5000.js     3.22M-param model (4 layers, 8 heads, dim 256, 5000 steps)
  web/public/data/poetry-gpt-small.js    0.43M-param model (2 layers, 4 heads, dim 128, 1000 steps)
  web/tests/fixtures/poetry-gpt-parity.json  exact PyTorch logits for TypeScript parity tests

No retraining is performed: the pre-trained state_dict tensors are converted verbatim (2D matrices
per-row symmetric int8 + gzip, 1D vectors float32 base64 — matching export_transformer_assets.py).
"""
import argparse
import base64
import gzip
import json
import sys
from pathlib import Path

import numpy as np
import torch

ROOT = Path(__file__).resolve().parents[2]
WEB = ROOT / "web"
OUT = WEB / "public" / "data"
FIXTURE = WEB / "tests" / "fixtures" / "poetry-gpt-parity.json"

DEFAULT_SOURCE_ROOT = Path(r"C:\Users\murat\Desktop\MYZ303E_CODE\OLD\MYZ\2025_26_Guz\Hafta_10_Transformers")

MODELS = [
    {
        "id": "poetry-gpt-5000",
        "checkpoint": "gpt/mini_gpt_siir_5000.pth",
        "model_dir": "gpt",
        "label": {"tr": "Büyük Şiir GPT (5000 adım)", "en": "Large Poetry GPT (5000 steps)"},
        "steps": 5000,
    },
    {
        "id": "poetry-gpt-small",
        "checkpoint": "GPT_SIIR/model_siir.pth",
        "model_dir": "GPT_SIIR",
        "label": {"tr": "Mini Şiir GPT (1000 adım)", "en": "Mini Poetry GPT (1000 steps)"},
        "steps": 1000,
    },
]

PARITY_PROMPTS = [
    "Gönül ",
    "Güneş doğdu ufuktan\n",
    "İstanbul'da bir gece yarısı",
]


def b64(data) -> str:
    raw = data if isinstance(data, bytes) else np.ascontiguousarray(data).tobytes()
    return base64.b64encode(raw).decode("ascii")


def gz(data) -> dict:
    raw = data if isinstance(data, bytes) else np.ascontiguousarray(data).tobytes()
    buf = bytearray(gzip.compress(raw, compresslevel=9, mtime=0))
    buf[9] = 3  # Unix OS byte for reproducible output across platforms
    return {"gzip": b64(bytes(buf))}


def quantize_rows(mat: np.ndarray):
    m = np.abs(mat).max(axis=1)
    q = np.floor(mat / np.where(m > 0, m, 1.0)[:, None] * 127.0 + 0.5).astype(np.int8)
    scale = (m / 127.0).astype(np.float32)
    return q, scale


def dequantize_rows(q: np.ndarray, scale: np.ndarray) -> np.ndarray:
    return q.astype(np.float32) * scale[:, None]


def pack_model(sd: dict, cfg: dict):
    """Packs GPTLanguageModel state_dict (concatenating per-head Q/K/V along axis 0)."""
    packed = {}
    deq_sd = {}

    def put_tensor(out_name: str, arr: np.ndarray):
        a = arr.astype(np.float32)
        if a.ndim == 2:
            q, scale = quantize_rows(a)
            packed[out_name] = {"q": gz(q), "scale": b64(scale)}
            return dequantize_rows(q, scale)
        packed[out_name] = b64(a)
        return a

    deq_sd["token_embedding_table.weight"] = put_tensor(
        "tok", sd["token_embedding_table.weight"].detach().cpu().numpy()
    )
    deq_sd["position_embedding_table.weight"] = put_tensor(
        "pos", sd["position_embedding_table.weight"].detach().cpu().numpy()
    )

    n_layer = cfg["n_layer"]
    n_head = cfg["n_head"]
    head_size = cfg["n_embd"] // n_head

    for l in range(n_layer):
        for kind, key in (("query", "q"), ("key", "k"), ("value", "v")):
            cat = np.concatenate(
                [sd[f"blocks.{l}.sa.heads.{h}.{kind}.weight"].detach().cpu().numpy() for h in range(n_head)],
                axis=0,
            )
            deq_cat = put_tensor(f"b{l}.{key}", cat)
            for h in range(n_head):
                deq_sd[f"blocks.{l}.sa.heads.{h}.{kind}.weight"] = deq_cat[h * head_size : (h + 1) * head_size]
                tril_key = f"blocks.{l}.sa.heads.{h}.tril"
                if tril_key in sd:
                    deq_sd[tril_key] = sd[tril_key].detach().cpu().numpy()

        mapping = [
            (f"blocks.{l}.ln1.weight", f"b{l}.ln1w"),
            (f"blocks.{l}.ln1.bias", f"b{l}.ln1b"),
            (f"blocks.{l}.sa.proj.weight", f"b{l}.projw"),
            (f"blocks.{l}.sa.proj.bias", f"b{l}.projb"),
            (f"blocks.{l}.ln2.weight", f"b{l}.ln2w"),
            (f"blocks.{l}.ln2.bias", f"b{l}.ln2b"),
            (f"blocks.{l}.ffwd.net.0.weight", f"b{l}.ff0w"),
            (f"blocks.{l}.ffwd.net.0.bias", f"b{l}.ff0b"),
            (f"blocks.{l}.ffwd.net.2.weight", f"b{l}.ff2w"),
            (f"blocks.{l}.ffwd.net.2.bias", f"b{l}.ff2b"),
        ]
        for sd_key, out_key in mapping:
            deq_sd[sd_key] = put_tensor(out_key, sd[sd_key].detach().cpu().numpy())

    for sd_key, out_key in [
        ("ln_f.weight", "lnfw"),
        ("ln_f.bias", "lnfb"),
        ("lm_head.weight", "lmw"),
        ("lm_head.bias", "lmb"),
    ]:
        deq_sd[sd_key] = put_tensor(out_key, sd[sd_key].detach().cpu().numpy())

    return packed, deq_sd


def write_data(name: str, value: dict) -> float:
    OUT.mkdir(parents=True, exist_ok=True)
    text = (
        "/* Generated by web/tools/export_poetry_gpt.py. Do not edit. */\n"
        f"(window.__AI_DATA__ ||= {{}})[{json.dumps(name)}] = "
        f"{json.dumps(value, separators=(',', ':'), ensure_ascii=False, allow_nan=False)};\n"
    )
    target = OUT / f"{name}.js"
    target.write_text(text, encoding="utf-8", newline="\n")
    size_mb = len(text.encode("utf-8")) / 1e6
    print(f"wrote {target.relative_to(ROOT)}  ({size_mb:.2f} MB)")
    return size_mb


def export_all(source_root: Path):
    parity = {"models": {}}
    for spec in MODELS:
        ckpt_path = source_root / spec["checkpoint"]
        model_dir = source_root / spec["model_dir"]
        if not ckpt_path.exists():
            raise FileNotFoundError(f"Checkpoint not found: {ckpt_path}")

        sys.path.insert(0, str(model_dir))
        try:
            import importlib

            if "model" in sys.modules:
                del sys.modules["model"]
            mod = importlib.import_module("model")
            GPTConfig = mod.GPTConfig
            GPTLanguageModel = mod.GPTLanguageModel
        finally:
            sys.path.pop(0)

        ckpt = torch.load(ckpt_path, map_location="cpu", weights_only=False)
        cfg_dict = dict(ckpt["config_dict"])
        vocab_data = ckpt["vocab_data"]
        chars = list(vocab_data["chars"])
        stoi = {ch: i for i, ch in enumerate(chars)}
        # Verify checkpoint stoi matches chars list
        for ch, idx in vocab_data["stoi"].items():
            assert stoi[ch] == idx, f"Vocab mismatch for {ch!r}"

        sd = ckpt["model_state_dict"]
        n_params = sum(int(v.numel()) for k, v in sd.items() if not k.endswith(".tril"))

        packed, deq_sd = pack_model(sd, cfg_dict)

        # Build exact float32 PyTorch model AND dequantized PyTorch twin for parity checks
        cfg = GPTConfig(**cfg_dict)
        orig_model = GPTLanguageModel(cfg)
        orig_model.load_state_dict(sd)
        orig_model.eval()

        twin_model = GPTLanguageModel(cfg)
        twin_model.load_state_dict({k: torch.from_numpy(v.copy()) for k, v in deq_sd.items()})
        twin_model.eval()

        prompt_checks = []
        max_q_err = 0.0
        top1_hits = 0
        top1_total = 0
        with torch.no_grad():
            for prompt in PARITY_PROMPTS:
                ids = [stoi[c] for c in prompt if c in stoi]
                idx = torch.tensor([ids], dtype=torch.long)
                lg_orig, _ = orig_model(idx)
                lg_twin, _ = twin_model(idx)
                orig_np = lg_orig[0].numpy()
                twin_np = lg_twin[0].numpy()
                max_q_err = max(max_q_err, float(np.abs(orig_np - twin_np).max()))
                top1_hits += int((orig_np.argmax(axis=-1) == twin_np.argmax(axis=-1)).sum())
                top1_total += orig_np.shape[0]
                last_logits = twin_np[-1].tolist()
                prompt_checks.append(
                    {
                        "prompt": prompt,
                        "ids": ids,
                        "last_logits": [round(float(x), 6) for x in last_logits],
                        "top1_id": int(np.argmax(twin_np[-1])),
                        "top1_char": chars[int(np.argmax(twin_np[-1]))],
                    }
                )

        bundle = {
            "id": spec["id"],
            "source": spec["checkpoint"],
            "label": spec["label"],
            "steps": spec["steps"],
            "parameters": n_params,
            "config": {
                "vocab_size": int(cfg_dict["vocab_size"]),
                "block_size": int(cfg_dict["block_size"]),
                "n_embd": int(cfg_dict["n_embd"]),
                "n_head": int(cfg_dict["n_head"]),
                "n_layer": int(cfg_dict["n_layer"]),
            },
            "chars": chars,
            "weights": packed,
        }
        size_mb = write_data(spec["id"], bundle)
        parity["models"][spec["id"]] = {
            "parameters": n_params,
            "config": bundle["config"],
            "max_quant_err": round(max_q_err, 5),
            "top1_match_pct": round(100.0 * top1_hits / top1_total, 2),
            "bundle_mb": round(size_mb, 2),
            "checks": prompt_checks,
        }
        print(
            f"  {spec['id']}: {n_params:,} params | max_q_err={max_q_err:.4f} | "
            f"top1_match={100.0 * top1_hits / top1_total:.1f}% ({top1_hits}/{top1_total})"
        )

    FIXTURE.parent.mkdir(parents=True, exist_ok=True)
    FIXTURE.write_text(json.dumps(parity, indent=2, ensure_ascii=False) + "\n", encoding="utf-8", newline="\n")
    print(f"wrote {FIXTURE.relative_to(ROOT)}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", type=Path, default=DEFAULT_SOURCE_ROOT)
    args = parser.parse_args()
    export_all(args.source)
