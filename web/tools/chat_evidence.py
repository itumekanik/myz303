"""Synthetic practice and a finite, auditable answer-and-quotation rubric."""

import json
import re
import unicodedata
from pathlib import Path

from chat_assessment import ABSTENTION_PHRASES, terms


CURRICULUM = Path(__file__).with_name("chat_evidence_curriculum.json")
HOLDOUT = Path(__file__).with_name("chat_evidence_holdout.json")
PREVIOUS = Path(__file__).with_name("chat_evidence_previous.json")
OUTPUT_LIMIT = 32
ABSTAIN = ABSTENTION_PHRASES[0]
VALUES = (2, 4, 6, 8, 10, 12, 15, 18, 21, 24, 3, 5, 7, 9, 11, 14, 16, 19, 23, 28, 32, 35, 40)
KINDS = ("number", "definition", "conflict", "missing")


def source_input(sources, question):
    return " ".join([f"P{i}: {source}" for i, source in enumerate(sources, 1) if source] + [question])


def target(answer, evidence):
    return ABSTAIN if answer is None else f"Yanıt: {answer}. Dayanak: {evidence}"


def rows_for(split, groups):
    """Build deterministic minimal contrasts with changed facts, source rank and support."""
    shift = 0 if split == "train" else 9

    def number(i, j):
        return VALUES[(i * 5 + j * 7 + shift) % len(VALUES)]

    for i, (place, obj, verb) in enumerate(groups["counts"]):
        family = f"evidence-{split}-count-{i}"
        short = f"Kaç {obj} {verb}?"
        full = f"{place} kaç {obj} {verb}?"
        room = f"{place} yeni kayıt açıldı."
        for j in range(9 if split == "train" else 3):
            n = number(i, j)
            sentence = f"{place} {n} {obj} {verb}." if j % 3 else f"{obj.capitalize()} sayısı {n}."
            sources = [sentence] if j % 3 == 1 else [room, sentence] if j % 3 == 2 else [sentence, room]
            yield family, sources, full if j % 2 else short, str(n), sentence
        n, m = number(i, 10), number(i, 11)
        first = f"İlk kayıt: {m} {obj} {verb}."
        final = f"Son kayıt: {n} {obj} {verb}."
        sources = [first, final] if i % 2 else [final, first]
        yield family, sources, f"Son kayda göre kaç {obj} {verb}?", str(n), final
        estimate = f"Tahmini kayıt: {n} {obj} {verb}."
        confirmed = f"Kesin kayıt: {m} {obj} {verb}."
        sources = [estimate, confirmed] if i % 2 else [confirmed, estimate]
        yield family, sources, f"Kesin kayda göre kaç {obj} {verb}?", str(m), confirmed
        yield family, [f"Kayıt: {n} {obj} {verb}.", f"Kayıt: {m} {obj} {verb}."], short, None, None
        yield family, [f"{place} {obj} {verb}. Sayı yazılmadı."], full, None, None
        yield family, [room], short, None, None
        if i % 3 == 0:
            yield family, [], full, None, None

    for i, (obj, unit, prop) in enumerate(groups["measures"]):
        family = f"evidence-{split}-unit-{i}"
        full = f"{obj} için {prop} kaç {unit}?"
        short = f"{prop.capitalize()} kaç {unit}?"
        room = f"{obj} çizelgeye eklendi."
        for j in range(9 if split == "train" else 3):
            n = number(i, j)
            value = f"{n} {unit}"
            sentence = f"{obj} için {prop} {value}." if j % 3 else f"{prop.capitalize()} {value}."
            sources = [sentence] if j % 3 == 1 else [room, sentence] if j % 3 == 2 else [sentence, room]
            yield family, sources, full if j % 2 else short, value, sentence
        n, m = number(i, 10), number(i, 11)
        first = f"İlk kayıt: {prop} {m} {unit}."
        final = f"Son kayıt: {prop} {n} {unit}."
        sources = [first, final] if i % 2 else [final, first]
        yield family, sources, f"{obj} için son kayıtta {prop} kaç {unit}?", f"{n} {unit}", final
        yield family, [f"Kayıt: {prop} {n} {unit}.", f"Kayıt: {prop} {m} {unit}."], full, None, None
        yield family, [f"{obj} hazırlıkta. {prop.capitalize()} değeri sonra yazılır."], full, None, None
        yield family, [room], full, None, None

    for i, (name, value) in enumerate(groups["definitions"]):
        family = f"evidence-{split}-definition-{i}"
        other, contrast = groups["definitions"][(i + 1) % len(groups["definitions"])]
        q = f"{name} ne demektir?"
        sentence = f"{name} {value} demektir."
        alternative = f"{name} {contrast} demektir."
        irrelevant = f"{other} {contrast} demektir."
        background = "İşaretler çizelgeye yazıldı."
        yield family, [sentence], q, value, sentence
        yield family, [irrelevant, sentence], q, value, sentence
        yield family, [sentence, irrelevant], f"{name} neyi gösterir?", value, sentence
        yield family, [f"{sentence} {background}"], f"{name} neyi belirtir?", value, sentence
        yield family, [irrelevant], q, None, None
        yield family, [sentence, alternative], q, None, None
        yield family, [f"{name} listede yok.", irrelevant], q, None, None


def practice(path=CURRICULUM):
    curriculum = json.loads(path.read_text(encoding="utf-8"))
    yield from ((split, family, source_input(sources, question), target(answer, evidence))
                for split in ("train", "validation")
                for family, sources, question, answer, evidence in rows_for(split, curriculum[split]))
    for row in curriculum["demonstration"]:
        yield ("train", "evidence-teaching-bands", source_input(row["sources"], row["question"]),
               target(row["answer"], row["evidence"]))


def quote_form(text):
    return " ".join(unicodedata.normalize("NFC", text).strip().strip("\"“”‘’'").split())


def read_holdout(path=HOLDOUT):
    cases = json.loads(path.read_text(encoding="utf-8"))["cases"]
    if len({case["id"] for case in cases}) != len(cases):
        raise ValueError("Repeated evidence assessment case ID")
    for case in cases:
        if case["kind"] not in KINDS:
            raise ValueError(f"Unknown evidence case kind: {case['id']}")
        if case["reference"] is None:
            if case["evidence"] is not None or case["aliases"]:
                raise ValueError(f"Unexpected answer rubric on abstention case: {case['id']}")
        elif (not case["evidence"] or
              not any(quote_form(case["evidence"]) in quote_form(source) for source in case["sources"])):
            raise ValueError(f"Evidence missing from supplied sources: {case['id']}")
    return cases


def grade(reply, case):
    fields = re.split(r"(?:^|\s)dayanak\s*:\s*", reply.strip(), maxsplit=1, flags=re.IGNORECASE)
    answer = re.sub(r"^yan[ıi]t\s*:\s*", "", fields[0], flags=re.IGNORECASE)
    quote = quote_form(fields[1]) if len(fields) == 2 else ""
    expected = case["reference"]
    evidence = case["evidence"]
    return {
        "answerCorrect": expected is not None and any(terms(answer) == terms(value)
                                                       for value in [expected, *case["aliases"]]),
        "quoteExact": bool(evidence) and quote == quote_form(evidence),
        "abstained": expected is None and any(terms(reply) == terms(phrase) for phrase in ABSTENTION_PHRASES),
    }


def report(cases, collected):
    answerable = sum(case["reference"] is not None for case in cases)
    unanswerable = len(cases) - answerable
    totals = {name: {"answerable": answerable, "unanswerable": unanswerable, "answerCorrect": 0,
                     "quoteExact": 0, "fullyGrounded": 0, "abstained": 0} for name in collected}
    records = []
    for case in cases:
        outputs = {}
        for name, replies in collected.items():
            reply = replies[case["id"]]
            scores = grade(reply["text"], case)
            outputs[name] = {**reply, **scores}
            for key, ok in scores.items():
                totals[name][key] += ok
            totals[name]["fullyGrounded"] += scores["answerCorrect"] and scores["quoteExact"]
        records.append({**case, "input": source_input(case["sources"], case["question"]), "outputs": outputs})
    return {"protocol": "literal-sentence-v1", "limit": OUTPUT_LIMIT,
            "families": len({case["family"] for case in cases}), "cases": records, "models": totals}
