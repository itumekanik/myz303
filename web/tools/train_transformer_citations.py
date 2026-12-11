"""Fit and assess a separate Turkish GPT with passage-and-sentence pointers.

    python web/tools/train_transformer_citations.py --device cuda

Initial weights come from the packed literal-quotation model. Both models are
evaluated greedily on the same independently authored passages and questions,
with their own native labels and the same 32-token response allowance.
"""

import argparse
import json
import os
import random
import re
from pathlib import Path

import torch

import chat_evidence as evidence
from chat_assessment import ABSTENTION_PHRASES, terms
from export_transformer_assets import E, ROOT, T, pack, read_export, twin_of, unpack_weights
from train_transformer_chat import (
    DATA, OUT as LITERAL, Turn, answer, fit, json_file_hash, prompt_ids,
    question_text, read_chat_export, read_dataset, sha256,
)


HERE = Path(__file__).parent
CURRICULUM = HERE / "chat_citations_curriculum.json"
HOLDOUT = HERE / "chat_citations_holdout.json"
OUT = LITERAL.with_name("transformer-citations.js")
RUN = ROOT / "runs" / "transformer-chat-citations" / "chat.pt"
LIMIT = 32
ID = re.compile(r"(P[1-9]\d*\.[1-9]\d*)\.?\Z")
VALUES = (2, 8, 14, 23, 16, 5, 11, 4, 21, 18, 7, 3, 12, 9, 26, 15, 31, 28, 35)
DISTRACTORS = (
    "Saha çizelgesi güncellendi.", "Başka bir odada 8 dosya bulundu.", "Ölçüm defteri kapatıldı.",
    "İkinci kutuya 10 pul kondu.", "Görevli sabah geldi.", "Bakım saatinde 6 kart dağıtıldı.",
    "Sonuç ayrı bir çizelgede saklandı.", "Depo kapandı.", "Kalan malzeme sonra sayılacak.",
)


def passages_of(sources):
    return [{"id": f"P{i}", "sentences": sentences} for i, sentences in enumerate(sources, 1) if sentences]


def sentences_of(passages):
    return {f"{p['id']}.{i}": text for p in passages for i, text in enumerate(p["sentences"], 1)}


def pointer_input(passages, question):
    return " ".join([f"{name}: {text}" for name, text in sentences_of(passages).items()] + [question])


def literal_input(passages, question):
    return " ".join([f"{p['id']}: {' '.join(p['sentences'])}" for p in passages] + [question])


def reference_reply(answer, evidence_id):
    if answer is None:
        return ABSTENTION_PHRASES[0]
    return f"Yanıt: {answer}. Dayanak: {evidence_id}."


def segmented(source):
    return re.split(r"(?<=[.!?])\s+", source) if source else []


def displace(sources, proof, rng, trial):
    """Keep the facts and their authority words while varying document/sentence positions."""
    sources = [segmented(src) for src in sources if src]
    if not sources:
        return []
    rng.shuffle(sources)
    if trial > 0 and len(sources) < 3 and (trial > 1 or len(sources) == 1):
        sources.insert(rng.randrange(len(sources) + 1), [rng.choice(DISTRACTORS)])
    for p in sources:
        room = max(0, 3 - len(p))
        amount = min(room, 2 if trial == 2 else 1)
        if trial or proof in p and rng.random() < 0.25:
            p.extend(rng.sample(DISTRACTORS, amount))
            rng.shuffle(p)
    return sources


def assembly_variants(config):
    place, item, verb = (config[f"assembly_{key}"] for key in ("location", "item", "verb"))
    main = f"{place} kaç {item} {verb}?"
    header, summary = config["record_header"], config["record_summary"]
    first = config["quantity"]
    # Explicitly taught illustration for the chapter; held-out comparison does not contain it.
    yield [], main, None, None
    yield [[], [summary]], main, None, None
    for quantity in (first, *(n for n in VALUES if n != first)):
        proof = f"{place} {quantity} {item} {verb}."
        variants = (
            ([[header, proof]], main),
            ([[], [header, proof]], main),
            ([[summary], [header, proof]], main),
            ([[header, proof], [summary]], main),
            ([[proof, header]], main),
            ([[summary, header, proof]], main),
            ([[summary], [proof, header]], f"{place} {item} sayısı kaç?"),
        )
        for pool, question in variants:
            yield pool, question, str(quantity), proof


def training_turns(tok, settings, curriculum_path):
    curriculum = json.loads(curriculum_path.read_text(encoding="utf-8"))
    original = json.loads(evidence.CURRICULUM.read_text(encoding="utf-8"))
    parts, seen = {}, set()
    for split, seed in (("train", 109), ("validation", 992)):
        rng, turns = random.Random(seed), []
        rows = evidence.rows_for(split, original[split])
        for family, sources, question, value, proof in rows:
            for trial in range(3 if split == "train" else 2):
                pool = displace(sources, proof, rng, trial)
                add_turn(turns, seen, tok, settings, family, pool, question, value, proof)
        group = "training" if split == "train" else "validation"
        for pool, question, value, proof in assembly_variants(curriculum[group]):
            add_turn(turns, seen, tok, settings, f"citation-{split}-assembly", pool, question, value, proof)
        if not turns:
            raise ValueError(f"No {split} examples")
        parts[split] = turns
    return parts, curriculum["id"]


def add_turn(turns, seen, tok, settings, family, pool, question, value, proof):
    passages = passages_of(pool)
    table = sentences_of(passages)
    evidence_ids = [key for key, item in table.items() if item == proof]
    if value is not None and len(evidence_ids) != 1:
        raise ValueError(f"The curriculum expects exactly one source sentence: {family}, {question}")
    label = evidence_ids[0] if evidence_ids else None
    displayed = pointer_input(passages, question)
    normalized = question_text(displayed).casefold().rstrip("?!.")
    if normalized in seen:
        return
    prompt = prompt_ids(tok, displayed)
    target = reference_reply(value, label)
    output = tok.encode(target) + [0]
    if 1 in prompt + output:
        raise ValueError(f"Unknown token in {family}: {displayed} / {target}")
    if len(output) > LIMIT:
        raise ValueError(f"Reply does not fit the shared budget: {target}")
    if len(prompt) + LIMIT > settings["context"]:
        # Distractors change the context length. The real browser reserves the same space.
        return
    seen.add(normalized)
    turns.append(Turn(family, displayed, target, prompt, output))


def read_holdout(path, tok, settings, parts):
    suite = json.loads(path.read_text(encoding="utf-8"))
    cases = suite["cases"]
    if len({case["id"] for case in cases}) != len(cases):
        raise ValueError("Duplicate pointer assessment ID")
    if any(
        case["kind"] not in ("number", "unit", "definition", "conflict", "missing")
        for case in cases
    ):
        raise ValueError("Unexpected assessment case type")
    training_families = {turn.family for rows in parts.values() for turn in rows}
    past_rows = read_dataset(DATA, tok, settings["context"], evidence.CURRICULUM)[1]
    fitted = {terms_key(turn.question) for rows in parts.values() for turn in rows}
    fitted.update(terms_key(turn.question) for name in ("train", "validation") for turn in past_rows[name])
    for case in cases:
        passages = passages_of(case.pop("sources"))
        table = sentences_of(passages)
        expected = case["evidenceId"]
        if case["reference"] is None:
            if expected is not None or case["aliases"]:
                raise ValueError(f"Unexpected reference on unanswerable case: {case['id']}")
        elif expected not in table or not terms(case["reference"]):
            raise ValueError(f"Gold sentence not supplied: {case['id']}")
        if case["family"] in training_families:
            raise ValueError(f"Assessment family was fitted: {case['id']}")
        if len(set(table.values())) != len(table):
            raise ValueError(f"Ambiguous exact sentence on test: {case['id']}")
        for make_input in (pointer_input, literal_input):
            display = make_input(passages, case["question"])
            if terms_key(display) in fitted:
                raise ValueError(f"Assessment input was fitted: {case['id']}")
            tokens = prompt_ids(tok, display)
            if 1 in tokens or len(tokens) + LIMIT > settings["context"]:
                raise ValueError(f"Assessment prompt doesn't fit both models: {case['id']} {display}")
        case["passages"] = passages
    return suite["id"], suite["provenance"], cases


def terms_key(display):
    return tuple(terms(display))


def assess(reply, case, mode, stopped):
    fields = re.split(r"(?:^|\s)dayanak\s*:\s*", reply.strip(), flags=re.IGNORECASE)
    proposed_answer = re.sub(r"^yan[ıi]t\s*:\s*", "", fields[0], flags=re.IGNORECASE)
    proposed_evidence = fields[1].strip() if len(fields) >= 2 else ""
    table = sentences_of(case["passages"])
    if mode == "chat":
        match = ID.fullmatch(proposed_evidence)
        named = match.group(1) if match and stopped else None
        formatted = (len(fields) == 2 and bool(re.match(r"^yan[ıi]t\s*:", reply.strip(), re.IGNORECASE))
                     and bool(proposed_answer.strip()) and not re.search(r"\bP\d+\.\d+\b", proposed_answer, re.IGNORECASE))
    else:
        ids = [key for key, text in table.items() if evidence.quote_form(text) == evidence.quote_form(proposed_evidence)]
        named = ids[0] if len(ids) == 1 else None
        formatted = len(fields) == 2
    correct_answer = case["reference"] is not None and any(
        terms(proposed_answer) == terms(value) for value in [case["reference"], *case["aliases"]]
    )
    valid_evidence = stopped and formatted and named in table
    exact_evidence = valid_evidence and named == case["evidenceId"]
    if mode == "chat":
        lower = reply.strip().translate(str.maketrans("Iİ", "ıi")).lower().removesuffix(".")
        abstained = stopped and lower == ABSTENTION_PHRASES[0].lower().removesuffix(".")
    else:
        abstained = stopped and any(terms(reply) == terms(phrase) for phrase in ABSTENTION_PHRASES)
    return {
        "answerCorrect": correct_answer,
        "evidenceCorrect": exact_evidence,
        "fullyGrounded": correct_answer and exact_evidence,
        "abstained": abstained,
        "evidenceId": named,
        "validEvidence": valid_evidence,
        "invalidEvidence": bool(proposed_evidence) and not valid_evidence,
        "missingEvidence": not proposed_evidence and not abstained,
        "unsupported": case["reference"] is None and bool(terms(reply)) and not abstained,
    }


def run_model(model, tok, case, mode):
    make_input = pointer_input if mode == "chat" else literal_input
    displayed = make_input(case["passages"], case["question"])
    turn = Turn(case["family"], displayed, "", prompt_ids(tok, displayed), [])
    ids, stopped = answer(model, turn, LIMIT)
    text = tok.decode(ids)
    return {"text": text, "ids": ids, "stopped": stopped, **assess(text, case, mode, stopped)}


def benchmark(models, tok, suite_id, provenance, cases):
    answerable = sum(case["reference"] is not None for case in cases)
    totals = {name: {"answerable": answerable, "unanswerable": len(cases) - answerable,
                     "answerCorrect": 0, "evidenceCorrect": 0, "fullyGrounded": 0, "abstained": 0,
                     "invalidEvidence": 0, "missingEvidence": 0, "unsupported": 0}
              for name in models}
    for case in cases:
        outputs = case["outputs"] = {}
        for name, model in models.items():
            out = outputs[name] = run_model(model, tok, case, name)
            for key in ("answerCorrect", "evidenceCorrect", "fullyGrounded",
                        "invalidEvidence", "missingEvidence", "unsupported"):
                totals[name][key] += out[key]
            totals[name]["abstained"] += case["reference"] is None and out["abstained"]
    return {"id": suite_id, "provenance": provenance, "cases": cases, "models": totals,
            "protocol": "native-passage-labels-vs-sentence-ids", "limit": LIMIT}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--curriculum", type=Path, default=CURRICULUM)
    parser.add_argument("--holdout", type=Path, default=HOLDOUT)
    parser.add_argument("--previous", type=Path, default=LITERAL)
    parser.add_argument("--output", type=Path, default=OUT)
    parser.add_argument("--checkpoint", type=Path, default=RUN)
    parser.add_argument("--export-only", action="store_true")
    parser.add_argument("--device", choices=("cpu", "cuda"), default="cuda" if torch.cuda.is_available() else "cpu")
    parser.add_argument("--steps", type=int, default=2100)
    parser.add_argument("--batch", type=int, default=32)
    parser.add_argument("--eval-every", type=int, default=140)
    parser.add_argument("--lr", type=float, default=0.00027)
    parser.add_argument("--seed", type=int, default=17)
    args = parser.parse_args()
    if min(args.steps, args.eval_every, args.batch) < 1 or args.lr <= 0 or args.seed < 0:
        parser.error("Use positive training settings and a nonnegative seed")
    if args.device == "cuda" and not torch.cuda.is_available():
        parser.error("CUDA is unavailable")
    torch.set_num_threads(min(4, os.cpu_count() or 1))

    base = read_export()["gpt"]
    settings = T.settings(**base["settings"])
    tok = T.Tokenizer(base["chars"], base["merges"])
    previous = read_chat_export(args.previous)
    base_hash = sha256(json.dumps(base["weights"], sort_keys=True).encode())
    if previous["training"]["base_sha256"] != base_hash:
        raise SystemExit("The literal model does not share the shipped tokenizer/base")
    parts, curriculum = training_turns(tok, settings, args.curriculum)
    suite_id, provenance, cases = read_holdout(args.holdout, tok, settings, parts)
    for split, rows in parts.items():
        print(f"{split}: {len(rows)} questions, {len({row.family for row in rows})} families", flush=True)
    print(f"frozen benchmark: {len(cases)} questions", flush=True)

    fingerprints = {
        "base_sha256": base_hash,
        "previous_sha256": json_file_hash(args.previous),
        "curriculum_sha256": json_file_hash(args.curriculum),
        "literal_curriculum_sha256": json_file_hash(evidence.CURRICULUM),
    }

    def build(dtype):
        return T.GPT(len(tok.vocab), settings, E.Rand(0), dtype)

    old_weights = unpack_weights(previous["weights"])
    if args.export_only:
        saved = torch.load(args.checkpoint, weights_only=True, map_location="cpu")
        if saved["fingerprints"] != fingerprints:
            raise SystemExit("The checkpoint does not match the source weights or the curriculum")
    else:
        trained = twin_of(build, old_weights).float().to(args.device)
        state, selected_step, history = fit(trained, parts, args)
        saved = {"state": state, "fingerprints": fingerprints, "selected_step": selected_step,
                 "steps": args.steps, "history": history, "seed": args.seed,
                 "learning_rate": args.lr, "batch": args.batch}
        args.checkpoint.parent.mkdir(parents=True, exist_ok=True)
        torch.save(saved, args.checkpoint)
        del trained

    packed, values = pack({name: saved["state"][name] for name in old_weights})
    models = {"previous": twin_of(build, old_weights), "chat": twin_of(build, values)}
    print("Scoring held-out examples with packed browser weights", flush=True)
    assessment = benchmark(models, tok, suite_id, provenance, cases)
    assessment["holdout_sha256"] = json_file_hash(args.holdout)
    assessment["previous_asset_sha256"] = fingerprints["previous_sha256"]
    print(assessment["models"], flush=True)
    metadata = {k: saved[k] for k in ("selected_step", "steps", "history", "seed", "learning_rate", "batch")}
    asset = {
        "version": 1, "base_sha256": base_hash, "weights": packed, "answer_limit": LIMIT, "end_token": 0,
        "training": {
            **metadata, "curriculum": curriculum, **fingerprints,
            "initial_model": previous["training"]["dataset"],
            "train_questions": len(parts["train"]), "validation_questions": len(parts["validation"]),
        },
        "assessment": assessment,
    }
    payload = json.dumps(asset, ensure_ascii=False, separators=(",", ":"), allow_nan=False)
    text = (
        '/* Generated by web/tools/train_transformer_citations.py. Do not edit. */\n'
        '(window.__AI_DATA__ ||= {})["transformer-citations"] = ' + payload + ';\n'
    )
    args.output.parent.mkdir(parents=True, exist_ok=True)
    pending = args.output.with_suffix(".pending.tmp")
    pending.write_text(text, encoding="utf-8", newline="\n")
    pending.replace(args.output)
    print(f"Wrote {args.output} ({len(text.encode('utf-8')) / 1e6:.2f} MB)", flush=True)


if __name__ == "__main__":
    main()
