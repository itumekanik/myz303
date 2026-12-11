"""
Train the lesson's small Turkish question-answer model from the shipped GPT.

    python web/tools/train_transformer_chat.py
    python web/tools/train_transformer_chat.py --device cpu

The base tokenizer and GPT architecture stay fixed. Each training sequence has
one user question and one assistant reply. The causal model reads the entire
prefix, while cross-entropy scores only the reply and its end token. New wordings
of taught questions and held-back source exercises select a checkpoint. A
separate, frozen assessment checks new concepts, claims supported by a source,
and abstentions when the supplied source leaves the question unanswered.

This command uses the quantized base weights already in web/public/data,
so reproducing the comparison does not require an unpublished checkpoint.
"""

import argparse
import contextlib
import hashlib
import json
import math
import os
import re
import time
from dataclasses import dataclass
from pathlib import Path

import torch
from torch.nn import functional as F

import chat_evidence as evidence
from chat_assessment import PREVIOUS, SUITE, read_suite, report, source_prompt
from export_transformer_assets import E, ROOT, T, pack, r, read_export, twin_of, unpack_weights


DATA = Path(__file__).with_name("chat_curriculum.json")
OUT = ROOT / "web" / "public" / "data" / "transformer-chat.js"
RUN = ROOT / "runs" / "transformer-chat-lab" / "chat.pt"
EVIDENCE_RUN = ROOT / "runs" / "transformer-chat-evidence" / "chat.pt"
EOS = 0
ANSWER_LIMIT = 48
IGNORE = -100


def question_text(question):
    return re.sub(r"\n+", " ", T.normalise(question))


def prompt_ids(tok, question):
    return [0, *tok.encode(f"Soru: {question_text(question)}\nCevap:"), tok.index["\n"]]


def sha256(content):
    return hashlib.sha256(content).hexdigest()


def json_file_hash(path):
    """Keep the fingerprints stable across LF and CRLF checkouts."""
    return sha256(path.read_text(encoding="utf-8").encode("utf-8"))


@dataclass(frozen=True)
class Turn:
    family: str
    question: str
    reference: str
    prompt: list
    answer: list

    @property
    def length(self):
        return len(self.prompt) + len(self.answer) - 1


def read_dataset(path, tok, context, evidence_path=None):
    dataset = json.loads(path.read_text(encoding="utf-8"))
    parts = {part: [] for part in ("train", "validation", "test", "paraphrase")}
    families, questions = {}, {}

    def add(part, family, question, reference, reply_limit=ANSWER_LIMIT):
        key = question_text(question).casefold().rstrip("?!.")
        if not key or key in questions:
            raise SystemExit(f"Empty or repeated question in {path}: {question!r}")
        prompt = prompt_ids(tok, question)
        answer = tok.encode(reference) + [EOS]
        turn = Turn(family, question, reference, prompt, answer)
        if 1 in prompt + answer or len(answer) <= 1:
            raise SystemExit(f"Unknown character or empty answer in {family}: {question!r} / {reference!r}")
        if len(answer) > reply_limit or turn.length >= context:
            raise SystemExit(f"Turn exceeds model limits in {family}: {question!r} / {reference!r}")
        questions[key] = part
        parts[part].append(turn)

    for family in dataset["families"]:
        name = family["id"]
        if name in families or family["split"] not in ("train", "test"):
            raise SystemExit(f"Duplicate family or invalid split: {name}")
        families[name] = family
        for question in family["questions"]:
            add(family["split"], name, question, family["answer"])

    for part, key in (("validation", "validation"), ("paraphrase", "paraphrases")):
        for item in dataset[key]:
            family = families[item["family"]]
            if family["split"] != "train":
                raise SystemExit("Reworded questions must belong to training families")
            add(part, family["id"], item["question"], family["answer"])

    grounded = dataset.get("grounded", [])
    grounded_training = {item["family"] for item in grounded if item["split"] == "train"}
    for item in grounded:
        part, family = item["split"], item["family"]
        if part not in ("train", "validation") or family not in grounded_training or family in families:
            raise SystemExit(f"Invalid source-exercise split or family: {family}")
        add(part, family, source_prompt(item["source"], item["question"]), item["answer"])

    if evidence_path:
        extension = json.loads(evidence_path.read_text(encoding="utf-8"))
        dataset["id"] = f"{dataset['id']}+{extension['id']}"
        dataset["provenance"] = f"{dataset['provenance']} {extension['provenance']}"
        for part, family, question, reference in evidence.practice(evidence_path):
            add(part, family, question, reference, evidence.OUTPUT_LIMIT)

    if any(not turns for turns in parts.values()):
        raise SystemExit("Every question split needs at least one turn")
    return dataset, parts


def batch_of(turns, device):
    """Shift targets by one place; keep the question in the input and out of the score."""
    width = max(turn.length for turn in turns)
    inputs, targets = [], []
    for turn in turns:
        padding = [0] * (width - turn.length)
        inputs.append(turn.prompt + turn.answer[:-1] + padding)
        targets.append([IGNORE] * (len(turn.prompt) - 1) + turn.answer + [IGNORE] * len(padding))
    return (torch.tensor(inputs, dtype=torch.long, device=device), torch.tensor(targets, dtype=torch.long, device=device))


def answer_loss(model, inputs, targets, reduction):
    selected = targets.ne(IGNORE)
    logits = model.read(model.stream(inputs)[selected])
    return F.cross_entropy(logits, targets[selected], reduction=reduction)


@torch.inference_mode()
def measure_loss(model, turns, device, batch):
    model.eval()
    cost = 0.0
    for at in range(0, len(turns), batch):
        x, y = batch_of(turns[at:at + batch], device)
        cost += float(answer_loss(model, x, y, "sum"))
    count = sum(len(turn.answer) for turn in turns)
    return cost / count, count


def fit(model, parts, args):
    """Select the earliest checkpoint attaining the lowest validation reply loss."""
    generator = torch.Generator().manual_seed(args.seed)
    torch.manual_seed(args.seed)
    opt = torch.optim.AdamW(model.parameters(), lr=args.lr, weight_decay=0.01)
    mixed = args.device == "cuda"
    scaler = torch.amp.GradScaler("cuda", enabled=mixed)
    warm = max(1, min(60, args.steps // 10))
    validation, _ = measure_loss(model, parts["validation"], args.device, args.batch)
    history = [{"step": 0, "train_loss": None, "validation_loss": r(validation)}]
    best_loss, best_step, best = math.inf, 0, None
    order, at, running, since = [], 0, 0.0, 0
    started = time.perf_counter()
    print(f"step    0  validation {validation:.4f}", flush=True)

    for step in range(1, args.steps + 1):
        if at >= len(order):
            order = torch.randperm(len(parts["train"]), generator=generator).tolist()
            at = 0
        selected = [parts["train"][i] for i in order[at:at + args.batch]]
        at += args.batch
        x, y = batch_of(selected, args.device)
        model.train()
        progress = max(0.0, (step - warm) / max(1, args.steps - warm))
        opt.param_groups[0]["lr"] = args.lr * min(1.0, step / warm) * (0.2 + 0.8 * (1 + math.cos(math.pi * progress)) / 2)
        opt.zero_grad(set_to_none=True)
        precision = torch.autocast("cuda", dtype=torch.float16) if mixed else contextlib.nullcontext()
        with precision:
            loss = answer_loss(model, x, y, "mean")
        scaler.scale(loss).backward()
        scaler.unscale_(opt)
        torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
        scaler.step(opt)
        scaler.update()
        running += float(loss.detach()) * sum(len(turn.answer) for turn in selected)
        since += sum(len(turn.answer) for turn in selected)

        if step % args.eval_every == 0 or step == args.steps:
            validation, _ = measure_loss(model, parts["validation"], args.device, args.batch)
            if not math.isfinite(validation):
                raise SystemExit("Validation loss is not finite")
            history.append({"step": step, "train_loss": r(running / since), "validation_loss": r(validation)})
            running, since = 0.0, 0
            print(f"step {step:4}  validation {validation:.4f}  ({time.perf_counter() - started:.0f}s)", flush=True)
            if validation < best_loss:
                best_loss, best_step = validation, step
                best = {key: value.detach().cpu().clone() for key, value in model.state_dict().items()}

    return best, best_step, history


@torch.inference_mode()
def answer(model, turn, limit=ANSWER_LIMIT):
    """Greedy decoding, the same token budget and stopping rule in Python and the browser."""
    ids = list(turn.prompt)
    out = []
    for _ in range(min(limit, model.s["context"] - len(ids))):
        score = model.read(model.stream(torch.tensor([ids]))[:, -1])
        next_id = int(score.argmax())
        if next_id == EOS:
            return out, True
        ids.append(next_id)
        out.append(next_id)
    return out, False


def compare(base, chat, tok, turns, outputs):
    def measure(name, model):
        loss, count = measure_loss(model, turns, "cpu", 16)
        stopped, matches = 0, 0
        for turn in turns:
            key = (name, turn.question)
            if key not in outputs:
                outputs[key] = answer(model, turn)
            tokens, ended = outputs[key]
            stopped += ended
            matches += tok.decode(tokens) == T.normalise(turn.reference) and ended
        return {"loss": r(loss), "targets": count, "examples": len(turns),
                "stop_rate": r(stopped / len(turns)), "exact_matches": matches}

    return {"base": measure("base", base), "chat": measure("chat", chat)}


def example_results(dataset, parts, base, chat, tok, outputs):
    lookup = {(part, turn.family, turn.question): turn for part, turns in parts.items() for turn in turns}
    results = []
    for item in dataset["examples"]:
        part = item["split"]
        turn = lookup[(part, item["family"], item["question"])]
        row = {"id": turn.family, "split": part, "question": turn.question,
               "reference": turn.reference, "prompt_ids": turn.prompt}
        for name, model in (("base", base), ("chat", chat)):
            key = (name, turn.question)
            if key not in outputs:
                outputs[key] = answer(model, turn)
            tokens, stopped = outputs[key]
            row.update({name: tok.decode(tokens), f"{name}_ids": tokens,
                        f"{name}_tokens": len(tokens), f"{name}_stopped": stopped})
        results.append(row)
    return results


def assess_model(model, cases, tok, *, limit=ANSWER_LIMIT, make_input=None):
    decoded = {}
    for case in cases:
        question = make_input(case) if make_input else source_prompt(case["source"], case["question"])
        prompt = prompt_ids(tok, question)
        if 1 in prompt or len(prompt) + limit > model.s["context"]:
            raise SystemExit(f"Assessment prompt cannot be decoded with the shared reply budget: {case['id']}")
        turn = Turn(case["family"], question, case["reference"] or "", prompt, [])
        tokens, stopped = answer(model, turn, limit)
        decoded[case["id"]] = {"text": tok.decode(tokens), "stopped": stopped}
    return decoded


def read_chat_export(path):
    text = path.read_text(encoding="utf-8-sig")
    return json.loads(text.split('["transformer-chat"] = ', 1)[1].strip().removesuffix(";"))


def previous_outputs(args, cases, build, tok, suite_digest, base_digest):
    if args.previous:
        payload = read_chat_export(args.previous)
        if payload["training"]["base_sha256"] != base_digest:
            raise SystemExit("Previous chat asset used a different base model")
        previous = twin_of(build, unpack_weights(payload["weights"]))
        replies = assess_model(previous, cases, tok)
        archive = {"suite_sha256": suite_digest, "base_sha256": base_digest,
                   "previous_asset_sha256": sha256(args.previous.read_bytes()),
                   "archive_dataset": payload["training"]["dataset"],
                   "archive_evaluation": payload["evaluation"], "replies": replies}
        args.previous_results.write_text(json.dumps(archive, ensure_ascii=False, indent=2) + "\n",
                                         encoding="utf-8", newline="\n")
        return archive

    archive = json.loads(args.previous_results.read_text(encoding="utf-8"))
    if archive["suite_sha256"] != suite_digest or archive["base_sha256"] != base_digest:
        raise SystemExit("Archived previous-model replies do not match this assessment or base model")
    if set(archive["replies"]) != {case["id"] for case in cases}:
        raise SystemExit("Archived previous-model replies do not cover the assessment")
    return archive


def evidence_input(case):
    return evidence.source_input(case["sources"], case["question"])


def evidence_report(args, cases, build, chat, tok, base_digest):
    digest = json_file_hash(args.evidence_holdout)
    options = {"limit": evidence.OUTPUT_LIMIT, "make_input": evidence_input}
    if args.evidence_previous:
        payload = read_chat_export(args.evidence_previous)
        if payload["training"]["base_sha256"] != base_digest:
            raise SystemExit("Previous evidence comparison model used a different base")
        previous = twin_of(build, unpack_weights(payload["weights"]))
        archive = {"suite_sha256": digest, "base_sha256": base_digest,
                   "previous_asset_sha256": sha256(args.evidence_previous.read_bytes()),
                   "replies": assess_model(previous, cases, tok, **options)}
        args.evidence_previous_results.write_text(json.dumps(archive, ensure_ascii=False, indent=2) + "\n",
                                                  encoding="utf-8", newline="\n")
    else:
        archive = json.loads(args.evidence_previous_results.read_text(encoding="utf-8"))
    if (archive["base_sha256"] != base_digest or archive["suite_sha256"] != digest or
            set(archive["replies"]) != {case["id"] for case in cases}):
        raise SystemExit("Evidence archive does not match the base or frozen suite")
    result = evidence.report(cases, {"previous": archive["replies"], "chat": assess_model(chat, cases, tok, **options)})
    result.update({"suite_sha256": digest, "previous_asset_sha256": archive["previous_asset_sha256"]})
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dataset", type=Path, default=DATA)
    parser.add_argument("--output", type=Path, default=OUT)
    parser.add_argument("--checkpoint", type=Path)
    parser.add_argument("--assessment", type=Path, default=SUITE)
    parser.add_argument("--previous", type=Path, help="score the earlier packed chat export")
    parser.add_argument("--previous-results", type=Path, default=PREVIOUS,
                        help="frozen replies of the earlier model, regenerated with --previous")
    parser.add_argument("--evidence", action="store_true", help="include short answers with literal quotations")
    parser.add_argument("--evidence-curriculum", type=Path, default=evidence.CURRICULUM)
    parser.add_argument("--evidence-holdout", type=Path, default=evidence.HOLDOUT)
    parser.add_argument("--evidence-previous", type=Path, help="score the previous packed model on quotation tasks")
    parser.add_argument("--evidence-previous-results", type=Path, default=evidence.PREVIOUS)
    parser.add_argument("--export-only", action="store_true", help="export from the saved chat checkpoint")
    parser.add_argument("--device", choices=("cpu", "cuda"), default="cuda" if torch.cuda.is_available() else "cpu")
    parser.add_argument("--steps", type=int, default=700)
    parser.add_argument("--eval-every", type=int, default=70)
    parser.add_argument("--batch", type=int, default=24)
    parser.add_argument("--lr", type=float, default=0.00035)
    parser.add_argument("--seed", type=int, default=7)
    args = parser.parse_args()
    if args.checkpoint is None:
        args.checkpoint = EVIDENCE_RUN if args.evidence else RUN
    if min(args.steps, args.eval_every, args.batch) <= 0 or args.lr <= 0 or args.seed < 0:
        parser.error("positive steps, eval interval, batch and learning rate, and a nonnegative seed are required")
    if args.device == "cuda" and not torch.cuda.is_available():
        parser.error("CUDA is unavailable")
    torch.set_num_threads(min(4, os.cpu_count() or 1))

    shipped = read_export()
    if not shipped:
        raise SystemExit("transformer-models.js is required")
    base_file = shipped["gpt"]
    settings = T.settings(**base_file["settings"])
    tok = T.Tokenizer(base_file["chars"], base_file["merges"])
    dataset, parts = read_dataset(args.dataset, tok, settings["context"],
                                  args.evidence_curriculum if args.evidence else None)
    cases = read_suite(args.assessment)
    seen_families = {turn.family for part in ("train", "validation") for turn in parts[part]}
    seen_inputs = {question_text(turn.question).casefold().rstrip("?!.")
                   for part in ("train", "validation") for turn in parts[part]}
    if any(case["family"] in seen_families or
           question_text(source_prompt(case["source"], case["question"])).casefold().rstrip("?!.") in seen_inputs
           for case in cases):
        raise SystemExit("Assessment families and examples must be held out")
    evidence_cases = evidence.read_holdout(args.evidence_holdout) if args.evidence else []
    if any(case["family"] in seen_families or
           question_text(evidence_input(case)).casefold().rstrip("?!.") in seen_inputs
           for case in evidence_cases):
        raise SystemExit("Quotation assessment families and examples must be held out")
    base_numbers = unpack_weights(base_file["weights"])
    fingerprints = {"dataset_sha256": json_file_hash(args.dataset),
                    "base_sha256": sha256(json.dumps(base_file["weights"], sort_keys=True).encode())}
    if args.evidence:
        fingerprints["evidence_curriculum_sha256"] = json_file_hash(args.evidence_curriculum)
    for part, turns in parts.items():
        print(f"{part}: {len(turns)} questions, {len({turn.family for turn in turns})} families", flush=True)

    if args.export_only:
        checkpoint = torch.load(args.checkpoint, weights_only=True, map_location="cpu")
        if checkpoint["fingerprints"] != fingerprints:
            raise SystemExit("The checkpoint was trained from a different GPT or question dataset")
    else:
        mutable = twin_of(lambda dtype: T.GPT(len(tok.vocab), settings, E.Rand(0), dtype), base_numbers)
        state, selected_step, history = fit(mutable.float().to(args.device), parts, args)
        checkpoint = {"state": state, "fingerprints": fingerprints, "history": history,
                      "selected_step": selected_step, "steps": args.steps, "seed": args.seed,
                      "learning_rate": args.lr, "batch": args.batch}
        args.checkpoint.parent.mkdir(parents=True, exist_ok=True)
        torch.save(checkpoint, args.checkpoint)
        del mutable

    # Score with the exact rounded weights the browser reassembles, discarding float training buffers.
    packed, numbers = pack({name: checkpoint["state"][name] for name in base_numbers})
    build = lambda dtype: T.GPT(len(tok.vocab), settings, E.Rand(0), dtype)
    base, chat = twin_of(build, base_numbers), twin_of(build, numbers)
    print("Measuring the original test splits and the frozen assessment", flush=True)
    outputs = {}
    evaluation = compare(base, chat, tok, parts["test"], outputs)
    paraphrases = compare(base, chat, tok, parts["paraphrase"], outputs)
    suite_digest = json_file_hash(args.assessment)
    previous = previous_outputs(args, cases, build, tok, suite_digest, fingerprints["base_sha256"])
    assessment = report(cases, {
        "base": assess_model(base, cases, tok),
        "previous": previous["replies"],
        "chat": assess_model(chat, cases, tok),
    })
    assessment.update({"suite_sha256": suite_digest,
                       "previous_asset_sha256": previous["previous_asset_sha256"]})
    training = {"dataset": dataset["id"], "dataset_provenance": dataset["provenance"],
                "loss": "assistant-only", "validation_protocol": "new-wordings-and-held-back-source-exercises",
                **fingerprints, "history": checkpoint["history"]}
    for key in ("selected_step", "steps", "seed", "learning_rate", "batch"):
        training[key] = checkpoint[key]
    for part, turns in parts.items():
        training[f"{part}_questions"] = len(turns)
        training[f"{part}_topics"] = len({turn.family for turn in turns})
    results = {"version": 1, "weights": packed, "training": training, "evaluation": evaluation,
               "paraphrases": paraphrases, "examples": example_results(dataset, parts, base, chat, tok, outputs),
               "answer_limit": ANSWER_LIMIT, "end_token": EOS, "assessment": assessment,
               "archived_evaluation": previous["archive_evaluation"]}
    if args.evidence:
        results["evidenceAssessment"] = evidence_report(args, evidence_cases, build, chat, tok, fingerprints["base_sha256"])
    data = json.dumps(results, ensure_ascii=False, separators=(",", ":"), allow_nan=False)
    text = ('/* Generated by web/tools/train_transformer_chat.py. Do not edit. */\n'
            '(window.__AI_DATA__ ||= {})["transformer-chat"] = ' + data + ';\n')
    args.output.parent.mkdir(parents=True, exist_ok=True)
    pending = args.output.with_suffix(".pending.tmp")
    pending.write_text(text, encoding="utf-8", newline="\n")
    pending.replace(args.output)
    print(f"wrote {args.output} ({len(text.encode('utf-8')) / 1e6:.2f} MB)", flush=True)
    print(f"test: {evaluation}; paraphrases: {paraphrases}", flush=True)
    print(f"assessment: {assessment['models']}", flush=True)
    if args.evidence:
        print(f"evidence assessment: {results['evidenceAssessment']['models']}", flush=True)


if __name__ == "__main__":
    main()
