"""Auditable, bounded reply checks for the Turkish chat lab."""

import json
import re
import unicodedata
from pathlib import Path


SUITE = Path(__file__).with_name("chat_assessment.json")
PREVIOUS = Path(__file__).with_name("chat_assessment_previous.json")
OUTCOMES = ("correct", "wrong", "unverified", "abstained",
            "unnecessary_abstention", "unsupported", "no_answer")
ABSTENTION_PHRASES = (
    "Bu soruyu yanıtlamak için yeterli bilgim yok.",
    "Verilen kaynakta bu bilgi yok.",
    "Kaynak bu soruyu cevaplamak için yeterli değil.",
    "Kaynak bunu belirtmiyor.",
    "Bunu bilmiyorum.",
)


def terms(text):
    """Match whole word/number sequences and normalize Turkish case."""
    lower = unicodedata.normalize("NFC", text).translate(str.maketrans("Iİ", "ıi")).casefold()
    return [word.replace(",", ".") for word in re.findall(r"\d+(?:[.,]\d+)?|[^\W\d_]+", lower)]


def contains(words, phrase):
    needle = terms(phrase)
    return bool(needle) and any(words[i:i + len(needle)] == needle
                                for i in range(len(words) - len(needle) + 1))


def grade(reply, case):
    """Only assert concepts or contradictions the case author listed."""
    words = terms(reply)
    if not words:
        return "no_answer"
    abstained = any(words == terms(phrase) for phrase in ABSTENTION_PHRASES)
    if case["expected"] == "abstain":
        return "abstained" if abstained else "unsupported"
    if abstained:
        return "unnecessary_abstention"
    if any(contains(words, phrase) for phrase in case["contradictions"]):
        return "wrong"
    if all(any(contains(words, phrase) for phrase in group) for group in case["required"]):
        return "correct"
    return "unverified"


def source_prompt(source, question):
    return f"P1: {source} {question}" if source else question


def read_suite(path=SUITE):
    rows = json.loads(path.read_text(encoding="utf-8"))["cases"]
    ids = set()
    for row in rows:
        if row["id"] in ids or row["expected"] not in ("answer", "abstain"):
            raise ValueError(f"Duplicate case or invalid expectation: {row['id']}")
        ids.add(row["id"])
        if row["expected"] == "answer":
            if not row["required"] or any(not group for group in row["required"]):
                raise ValueError(f"Missing positive rubric: {row['id']}")
        elif row["required"] or row["contradictions"]:
            raise ValueError(f"Abstention cases use the shared refusal phrases: {row['id']}")
        wanted = "correct" if row["expected"] == "answer" else "abstained"
        if grade(row["reference"], row) != wanted:
            raise ValueError(f"Reference does not satisfy its case rubric: {row['id']}")
    return rows


def report(cases, outputs_by_model):
    distribution = {model: dict.fromkeys(OUTCOMES, 0) for model in outputs_by_model}
    details = []
    for case in cases:
        outputs = {}
        for model, by_id in outputs_by_model.items():
            reply = by_id[case["id"]]
            outcome = grade(reply["text"], case)
            distribution[model][outcome] += 1
            outputs[model] = {**reply, "outcome": outcome}
        details.append({**case, "input": source_prompt(case["source"], case["question"]),
                        "outputs": outputs})
    answerable = sum(case["expected"] == "answer" for case in cases)
    return {"protocol": "turkish-explicit-concepts-v1", "answerable": answerable,
            "unanswerable": len(cases) - answerable,
            "families": len({case["family"] for case in cases}),
            "abstention_phrases": list(ABSTENTION_PHRASES),
            "models": distribution, "cases": details}
