"""Fit a transparent sentence ranker and compare two greedy runs of the same GPT.

    python web/tools/train_transformer_evidence_first.py

The selector learns from labelled Turkish sentence pairs. A separate development
split sets its score and score-gap cutoffs. GPT weights remain frozen throughout.
"""
import argparse
import json
import os
import random
import re
import unicodedata
from pathlib import Path

import numpy as np
import torch

from chat_assessment import terms
from chat_evidence import CURRICULUM, rows_for
from export_transformer_assets import E, ROOT, T, read_export, twin_of, unpack_weights
from train_transformer_chat import Turn, answer, json_file_hash, prompt_ids, sha256
from train_transformer_citations import OUT as POINTER, assess, pointer_input, sentences_of


HERE = Path(__file__).parent
HOLDOUT = HERE / "evidence_first_holdout.json"
OUT = ROOT / "web" / "public" / "data" / "transformer-evidence-first.js"
LIMIT = 32
FEATURE_NAMES = (
    "overlap", "number", "numberFit", "definitionFit", "unitFit",
    "orderFit", "orderConflict", "authorityFit", "authorityConflict", "unrecorded",
)
UNITS = frozenset("cm mm kg gram litre metre dakika saniye saat m g kilo ton cm² m²".split())
STOP = frozenset(
    "kaç ne kadar hangi nedir demek demektir belirtir belirtmektedir ifade eder anlamına geliyor göre "
    "ilk birinci ikinci üçüncü son sonuncu nihai kesin resmi resmî onaylı doğrulanmış taslak tahmini ön "
    "geçici kayıt kayda kayıtta ölçüm etikette".split()
)
ORDERS = {"ilk": 1, "birinci": 1, "ikinci": 2, "üçüncü": 3, "son": 4, "sonuncu": 4}
DEFINITION = ("demek", "anlam", "belirt", "ifade", "göster")
AUTHORITY = frozenset("kesin resmi resmî onaylı doğrulanmış nihai".split())
PROVISIONAL = frozenset("tahmini taslak geçici ön".split())
UNRECORDED = frozenset("yok bilinmiyor yazılmadı kaydedilmedi belirtilmedi açıklanmadı".split())
DIGITS = re.compile(r"^[0-9]+$")
COUNTS = ("answerCorrect", "evidenceCorrect", "fullyGrounded", "unsupported")
DISTRACTORS = (
    "Yan salonda 12 kutu kaldı.", "İşaretler ve levhalar yenilendi.",
    "Görevli kaydı sonra açtı.", "Masada 9 fiş vardı.", "Sarı şerit bekleme demektir.",
)


def words(text):
    lower = unicodedata.normalize("NFC", text).translate(str.maketrans("Iİ", "ıi")).lower()
    return re.findall(r"[^\W_]+", lower)


def key(word):
    return word[:4]


def features(question, sentence):
    q = words(question)
    s = words(sentence)
    q_set, s_set = set(q), set(s)
    q_keys = {key(w) for w in q_set if w not in STOP and w not in UNITS and not DIGITS.fullmatch(w)}
    s_keys = {key(w) for w in s_set}
    overlap = len(q_keys & s_keys) / max(1, len(q_keys))
    number = any(DIGITS.fullmatch(w) for w in s)
    number_fit = number and ("kaç" in q_set or {"ne", "kadar"} <= q_set)
    definition_fit = all(any(w.startswith(DEFINITION) for w in text) for text in (q, s))
    unit_fit = bool(q_set & s_set & UNITS)
    q_order = {ORDERS[w] for w in q_set if w in ORDERS}
    s_order = {ORDERS[w] for w in s_set if w in ORDERS}
    order_fit = bool(q_order & s_order)
    order_conflict = bool(q_order and s_order and not order_fit)
    requested_authority = bool(q_set & AUTHORITY)
    has_authority = bool(s_set & AUTHORITY)
    authority_fit = requested_authority and has_authority
    authority_conflict = requested_authority and not has_authority and bool(s_set & PROVISIONAL)
    unrecorded = bool(s_set & UNRECORDED) or ("daha", "sonra") in zip(s, s[1:])
    return [overlap, *map(int, (number, number_fit, definition_fit, unit_fit, order_fit, order_conflict,
                                authority_fit, authority_conflict, unrecorded))]


def passages_of(sources):
    return [{"id": f"P{index}", "sentences": sentences} for index, sentences in enumerate(sources, 1) if sentences]


def training_cases(curriculum_path):
    curriculum = json.loads(curriculum_path.read_text(encoding="utf-8"))
    parts = {}
    for split, seed in (("train", 142), ("validation", 206)):
        rng = random.Random(seed)
        cases = []
        for family, sources, question, reference, proof in rows_for(split, curriculum[split]):
            groups = [re.split(r"(?<=[.!?])\s+", source) for source in sources if source]
            if 0 < len(groups) < 3:
                insert = rng.choice(DISTRACTORS)
                if all(insert not in group for group in groups):
                    groups.insert(rng.randrange(len(groups) + 1), [insert])
            passages = passages_of(groups)
            expected = [name for name, text in sentences_of(passages).items() if text == proof]
            if reference is not None and len(expected) != 1:
                raise ValueError(f"Expected one unique sentence in selector curriculum: {question}")
            cases.append({
                "family": family, "question": question, "passages": passages,
                "evidenceId": expected[0] if expected else None,
            })
        parts[split] = cases
    return parts


def fit(training):
    vectors, labels = [], []
    for case in training:
        for name, text in sentences_of(case["passages"]).items():
            vectors.append(features(case["question"], text))
            labels.append(name == case["evidenceId"])
    x, y = np.array(vectors, dtype=np.float64), np.array(labels, dtype=np.float64)
    weights = np.zeros(x.shape[1], dtype=np.float64)
    bias = 0.0
    scale = np.where(y == 1, 0.5 / y.mean(), 0.5 / (1 - y.mean()))
    for _ in range(1200):
        logits = np.clip(x @ weights + bias, -40, 40)
        error = (1 / (1 + np.exp(-logits)) - y) * scale
        weights -= 0.24 * (x.T @ error / len(x) + 0.004 * weights)
        bias -= 0.24 * error.mean()
    return {"weights": weights.tolist(), "bias": float(bias)}


def scores_for(ranker, case):
    scores = []
    for name, text in sentences_of(case["passages"]).items():
        x = features(case["question"], text)
        score = ranker["bias"] + sum(w * value for w, value in zip(ranker["weights"], x))
        scores.append({"id": name, "score": score})
    return sorted(scores, key=lambda item: (-item["score"], item["id"]))


def decide(scores, threshold, margin):
    if not scores:
        reason = "empty"
    elif scores[0]["score"] < threshold:
        reason = "threshold"
    elif len(scores) > 1 and scores[0]["score"] - scores[1]["score"] < margin:
        reason = "margin"
    else:
        reason = "selected"
    return {"selectedId": scores[0]["id"] if reason == "selected" else None, "reason": reason, "scores": scores}


def decision_totals(decisions):
    totals = dict.fromkeys(("answerable", "unanswerable", "evidenceCorrect", "abstained", "wrongEvidence", "unsupported"), 0)
    for expected, selected in decisions:
        totals["answerable" if expected else "unanswerable"] += 1
        if expected is not None:
            totals["evidenceCorrect"] += selected == expected
            totals["wrongEvidence"] += selected is not None and selected != expected
        else:
            totals["abstained"] += selected is None
            totals["unsupported"] += selected is not None
    return totals


def calibrate(ranker, development):
    ranked = [(case["evidenceId"], scores_for(ranker, case)) for case in development]
    answerable = sum(expected is not None for expected, _ in ranked)
    unanswerable = len(ranked) - answerable
    best = None
    for cut in np.linspace(-1.5, 1.5, 61):
        for gap in np.linspace(0.05, 1.6, 32):
            accuracy, abstention, errors = 0, 0, 0
            for expected, scores in ranked:
                selected = decide(scores, cut, gap)["selectedId"]
                accuracy += expected is not None and selected == expected
                abstention += expected is None and selected is None
                errors += expected is not None and selected is not None and selected != expected
            objective = (accuracy / answerable + abstention / unanswerable,
                         abstention, -errors, -abs(cut), -gap)
            if best is None or objective > best[0]:
                best = (objective, float(cut), float(gap))
    _, threshold, margin = best
    return {**ranker, "threshold": threshold, "margin": margin}


def fitting_prompt(tok, settings, text):
    ids = prompt_ids(tok, text)
    if 1 in ids or len(ids) + LIMIT > settings["context"]:
        raise ValueError(f"The fixed 32-token reply does not fit or the tokenizer lost a character: {text}")
    return ids


def load_pointer(path):
    source = path.read_text(encoding="utf-8")
    _, separator, payload = source.partition('["transformer-citations"] = ')
    if not separator:
        raise ValueError("The selected file does not contain a sentence-ID checkpoint")
    return json.loads(payload.strip().removesuffix(";"))


def load_holdout(path, tok, settings, training):
    suite = json.loads(path.read_text(encoding="utf-8"))
    cases = suite["cases"]
    old_suite = HERE / "chat_citations_holdout.json"
    old_questions = {tuple(terms(case["question"])) for case in json.loads(old_suite.read_text(encoding="utf-8"))["cases"]}
    trained_questions = {tuple(terms(case["question"])) for part in training.values() for case in part}
    if len({case["id"] for case in cases}) != len(cases):
        raise ValueError("Repeated held-out evidence-first case ID")
    for case in cases:
        case["passages"] = passages_of(case.pop("sources"))
        sentences = sentences_of(case["passages"])
        expected = case["evidenceId"]
        if case["reference"] is None:
            if expected is not None or case["aliases"]:
                raise ValueError(f"Unexpected held-out answer: {case['id']}")
        elif expected not in sentences:
            raise ValueError(f"The gold sentence is missing: {case['id']}")
        if tuple(terms(case["question"])) in old_questions | trained_questions:
            raise ValueError(f"A question repeats across assessments or training: {case['id']}")
        fitting_prompt(tok, settings, pointer_input(case["passages"], case["question"]))
        for name, text in sentences.items():
            fitting_prompt(tok, settings, f"{name}: {text} {case['question']}")
    return suite


def run(model, tok, settings, case, label, supplied, cache):
    prompt = fitting_prompt(tok, settings, label)
    key = tuple(prompt)
    if key not in cache:
        turn = Turn(case["family"], label, "", prompt, [])
        cache[key] = answer(model, turn, LIMIT)
    ids, stopped = cache[key]
    reply = tok.decode(ids)
    scores = assess(reply, case, "chat", stopped)
    if not scores["validEvidence"] or scores["evidenceId"] not in supplied:
        scores["evidenceId"] = None
        scores["evidenceCorrect"] = False
        scores["fullyGrounded"] = False
    return {
        "text": reply, "ids": ids, "stopped": stopped, "promptIds": prompt,
        "evidenceId": scores["evidenceId"], "abstained": scores["abstained"],
        **{key: scores[key] for key in COUNTS},
    }


def selector_abstention():
    return {
        "text": "", "ids": [], "stopped": False, "promptIds": None, "evidenceId": None,
        "answerCorrect": False, "evidenceCorrect": False, "fullyGrounded": False,
        "abstained": True, "unsupported": False,
    }


def benchmark(suite, ranker, model, tok, settings):
    cases = suite["cases"]
    names = ("all", "selected")
    eligible = sum(case["reference"] is not None for case in cases)
    totals = {name: {"answerable": eligible, "unanswerable": len(cases) - eligible,
                     "answerCorrect": 0, "evidenceCorrect": 0, "fullyGrounded": 0,
                     "abstained": 0, "unsupported": 0, "generated": 0} for name in names}
    cache = {}
    decisions = []
    for case in cases:
        sentences = sentences_of(case["passages"])
        decision = decide(scores_for(ranker, case), ranker["threshold"], ranker["margin"])
        selected = decision["selectedId"]
        case["decision"] = decision
        decisions.append((case["evidenceId"], selected))
        full = pointer_input(case["passages"], case["question"])
        prior = run(model, tok, settings, case, full, sentences, cache)
        guided = selector_abstention() if selected is None else run(
            model, tok, settings, case, f"{selected}: {sentences[selected]} {case['question']}", {selected}, cache
        )
        case["outputs"] = {"all": prior, "selected": guided}
        for name, output in case["outputs"].items():
            for key in COUNTS:
                totals[name][key] += output[key]
            totals[name]["abstained"] += case["reference"] is None and output["abstained"]
            totals[name]["generated"] += output["promptIds"] is not None
        del case["aliases"]
    return {**suite, "protocol": "same-pointer-gpt-all-vs-selected", "limit": LIMIT,
            "models": totals, "selector": decision_totals(decisions)}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--curriculum", type=Path, default=CURRICULUM)
    parser.add_argument("--holdout", type=Path, default=HOLDOUT)
    parser.add_argument("--pointer", type=Path, default=POINTER)
    parser.add_argument("--output", type=Path, default=OUT)
    args = parser.parse_args()
    torch.set_num_threads(min(4, os.cpu_count() or 1))
    base = read_export()["gpt"]
    settings = T.settings(**base["settings"])
    tok = T.Tokenizer(base["chars"], base["merges"])
    pointer = load_pointer(args.pointer)
    base_digest = sha256(json.dumps(base["weights"], sort_keys=True).encode())
    if pointer["base_sha256"] != base_digest or pointer["answer_limit"] != LIMIT or pointer["end_token"] != 0:
        raise SystemExit("The packed pointer checkpoint must share the shipped tokenizer and reply budget")

    parts = training_cases(args.curriculum)
    suite = load_holdout(args.holdout, tok, settings, parts)
    ranker = calibrate(fit(parts["train"]), parts["validation"])
    dev = decision_totals(
        (case["evidenceId"], decide(scores_for(ranker, case), ranker["threshold"], ranker["margin"])["selectedId"])
        for case in parts["validation"]
    )
    training = {
        "curriculum_sha256": json_file_hash(args.curriculum),
        "train_questions": len(parts["train"]), "validation_questions": len(parts["validation"]),
        "training_families": len({case["family"] for case in parts["train"]}),
        "validation_families": len({case["family"] for case in parts["validation"]}),
        "validation": dev,
    }
    print(f"Ranker fitted on {training['train_questions']} questions. Development: {dev}", flush=True)
    model = twin_of(lambda dtype: T.GPT(len(tok.vocab), settings, E.Rand(0), dtype), unpack_weights(pointer["weights"]))
    print(f"Reporting paired packed-GPT outputs for {len(suite['cases'])} frozen questions", flush=True)
    assessment = benchmark(suite, ranker, model, tok, settings)
    assessment["holdout_sha256"] = json_file_hash(args.holdout)
    asset = {"version": 1, "featureNames": FEATURE_NAMES, "ranker": ranker, "training": training,
             "pointer_sha256": json_file_hash(args.pointer), "assessment": assessment}
    payload = json.dumps(asset, ensure_ascii=False, separators=(",", ":"), allow_nan=False)
    text = (
        "/* Generated by web/tools/train_transformer_evidence_first.py. Do not edit. */\n"
        '(window.__AI_DATA__ ||= {})["transformer-evidence-first"] = ' + payload + ";\n"
    )
    args.output.parent.mkdir(parents=True, exist_ok=True)
    pending = args.output.with_suffix(".pending.tmp")
    pending.write_text(text, encoding="utf-8", newline="\n")
    pending.replace(args.output)
    print(assessment["models"], assessment["selector"], flush=True)
    print(f"Wrote {args.output} ({len(text.encode('utf-8'))} bytes)", flush=True)


if __name__ == "__main__":
    main()
