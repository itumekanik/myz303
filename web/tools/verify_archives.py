"""Verify the frozen GPT, pointer and evidence-first lineage without training or rewriting assets."""
import json
from pathlib import Path

import train_transformer_chat as chat
import train_transformer_citations as pointer
import train_transformer_evidence_first as selector
from train_transformer_chat import evidence, json_file_hash

HERE = Path(__file__).parent


def equal(label, actual, expected):
    if actual != expected:
        raise ValueError(f"Archive mismatch: {label}")


def check_cases(report, cases):
    keys = ("id", "family", "question")
    identity = lambda row: tuple(row[k] for k in keys)
    equal("evaluation cases", list(map(identity, report["cases"])), list(map(identity, cases)))


def main():
    metadata = json.loads((HERE / "chat_provenance_v2.json").read_text(encoding="utf-8"))
    equal("provenance version", metadata["version"], 2)
    for path in [chat.DATA, chat.SUITE, chat.PREVIOUS, evidence.PREVIOUS, chat.OUT, pointer.OUT, selector.OUT]:
        equal(path.name, json_file_hash(path), metadata["sha256Lf"][path.name])

    base = chat.read_export()["gpt"]
    digest = chat.sha256(json.dumps(base["weights"], sort_keys=True).encode())
    settings = chat.T.settings(**base["settings"])
    tok = chat.T.Tokenizer(base["chars"], base["merges"])
    literal = chat.read_chat_export(chat.OUT)
    training = literal["training"]
    data, parts = chat.read_dataset(chat.DATA, tok, settings["context"], evidence.CURRICULUM)
    equal("chat vocabulary base", training["base_sha256"], digest)
    equal("chat dataset", training["dataset"], data["id"])
    equal("chat curriculum", training["dataset_sha256"], json_file_hash(chat.DATA))
    equal("literal curriculum", training["evidence_curriculum_sha256"], json_file_hash(evidence.CURRICULUM))
    for split, rows in parts.items():
        equal(split, training[split + "_questions"], len(rows))
        equal(split + " families", training[split + "_topics"], len({r.family for r in rows}))
    fitted = {r.family for split in ("train", "validation") for r in parts[split]}
    for sample in literal["examples"]:
        if not any(r.family == sample["id"] and r.question == sample["question"] for r in parts[sample["split"]]):
            raise ValueError(f"Unknown example in {sample['split']}: {sample['id']}")
    for report, suite, previous, cases in (
        (literal["assessment"], chat.SUITE, chat.PREVIOUS, chat.read_suite()),
        (literal["evidenceAssessment"], evidence.HOLDOUT, evidence.PREVIOUS, evidence.read_holdout()),
    ):
        check_cases(report, cases)
        old = json.loads(previous.read_text(encoding="utf-8"))
        equal(previous.name, old["base_sha256"], digest)
        equal(suite.name, old["suite_sha256"], json_file_hash(suite))
        equal(suite.name, report["suite_sha256"], old["suite_sha256"])
        equal(previous.name, report["previous_asset_sha256"], old["previous_asset_sha256"])
        equal("prior replies", set(old["replies"]), {c["id"] for c in cases})
        if fitted.intersection(c["family"] for c in cases):
            raise ValueError(f"Holdout family leaked into training: {suite.name}")

    ptr = selector.load_pointer(pointer.OUT)
    tr = ptr["training"]
    turns, curriculum = pointer.training_turns(tok, settings, pointer.CURRICULUM)
    name, _, cases = pointer.read_holdout(pointer.HOLDOUT, tok, settings, turns)
    equal("pointer base", ptr["base_sha256"], digest)
    equal("pointer training", tr["base_sha256"], digest)
    equal("pointer input", tr["previous_sha256"], json_file_hash(chat.OUT))
    equal("pointer assessment input", ptr["assessment"]["previous_asset_sha256"], tr["previous_sha256"])
    equal("pointer curriculum", tr["curriculum"], curriculum)
    equal("pointer materials", tr["curriculum_sha256"], json_file_hash(pointer.CURRICULUM))
    equal("pointer literal", tr["literal_curriculum_sha256"], json_file_hash(evidence.CURRICULUM))
    equal("pointer suite", ptr["assessment"]["id"], name)
    equal("pointer holdout", ptr["assessment"]["holdout_sha256"], json_file_hash(pointer.HOLDOUT))
    check_cases(ptr["assessment"], cases)

    selected = json.loads(selector.OUT.read_text(encoding="utf-8").split('["transformer-evidence-first"] = ', 1)[1].strip().removesuffix(";"))
    examples = selector.training_cases(evidence.CURRICULUM)
    suite = selector.load_holdout(selector.HOLDOUT, tok, settings, examples)
    equal("selector input", selected["pointer_sha256"], json_file_hash(pointer.OUT))
    equal("selector materials", selected["training"]["curriculum_sha256"], json_file_hash(evidence.CURRICULUM))
    equal("selector suite", selected["assessment"]["id"], suite["id"])
    equal("selector holdout", selected["assessment"]["holdout_sha256"], json_file_hash(selector.HOLDOUT))
    check_cases(selected["assessment"], suite["cases"])
    for split in ("train", "validation"):
        equal("pointer " + split, tr[split + "_questions"], len(turns[split]))
        equal("selector " + split, selected["training"][split + "_questions"], len(examples[split]))
    print("Verified archived chat, literal evidence, pointer and evidence-first inputs, splits and case IDs.")


if __name__ == "__main__":
    main()
