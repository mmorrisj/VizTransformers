"""Shared by the recorders: load a model, and write what was recorded in a form that can be read and compared."""
import json
import re
from pathlib import Path

import torch
from transformers import AutoModelForCausalLM, AutoTokenizer

MODEL = "Qwen/Qwen2.5-0.5B"
CHAT_MODEL = "Qwen/Qwen2.5-0.5B-Instruct"
SENTENCE = "The trophy did not fit in the suitcase because it was too"
DATA = Path(__file__).resolve().parent.parent / "visualizer/src/data"


def load(name=MODEL, **options):
    torch.manual_seed(0)
    model = AutoModelForCausalLM.from_pretrained(name, dtype=torch.float32, **options).eval()
    return AutoTokenizer.from_pretrained(name), model


def rounded(values, digits=4):
    return [round(float(v), digits) for v in values]


def top(tok, probs, k=5):
    best = probs.topk(k)
    return [{"text": tok.decode([i]), "p": round(float(p), 4)} for p, i in zip(*best)]


def single(tok, word):
    ids = tok.encode(word)
    assert len(ids) == 1, f"{word!r} must be a single token"
    return ids[0]


def write(record, name):
    path = DATA / name
    path.parent.mkdir(parents=True, exist_ok=True)
    text = json.dumps(record, ensure_ascii=False, indent=1)
    # One line per list of numbers.
    text = re.sub(r"\[[-\d.,e\s]+?\]", lambda m: re.sub(r"\s+", " ", m[0]).replace("[ ", "[").replace(" ]", "]"), text)
    path.write_text(text + "\n", encoding="utf-8")
    print(f"wrote {path} ({path.stat().st_size // 1024} KB)")
