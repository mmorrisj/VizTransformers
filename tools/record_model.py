#!/usr/bin/env python3
"""Records one forward pass of Qwen2.5-0.5B for the lessons to show.

Every number the lessons display comes from the file this writes, or is
calculated from the shapes in it. The viewer never runs the model.

    pip install -r tools/requirements.txt
    python tools/record_model.py
"""
import json
import math
import re
from pathlib import Path

import torch
from transformers import AutoModelForCausalLM, AutoTokenizer
from transformers.models.qwen2.modeling_qwen2 import apply_rotary_pos_emb

MODEL = "Qwen/Qwen2.5-0.5B"
SENTENCE = "The trophy did not fit in the suitcase because it was too"
FOCUS = " it"
# A second sentence with the same word in it, to show that the embedding row does not change.
OTHER = "I read the book and liked it"
SHOWN = 32  # how many of each vector's 896 numbers the scene draws
CLIMB_SHOWN = 12  # the same, for the small vectors that climb the tower
# (block, head), numbered from 0. The first is the one lesson 3 follows; the others contrast with it.
HEADS = [(5, 4), (5, 12), (5, 0)]
SPLITS = [" trophy", " trophies", " untranslatable", " fine-tuning"]
# Words for the small map in lesson 2, by the group they are drawn in.
MAP = {
    "prizes": [" trophy", " trophies", " prize", " medal", " award", " championship"],
    "bags": [" suitcase", " luggage", " backpack", " bag", " purse", " bags"],
    "sizes": [" big", " large", " small", " huge", " tiny", " heavy"],
    "pronouns": [" it", " he", " she", " they", " him", " them"],
}
OUT = Path(__file__).resolve().parent.parent / "visualizer/src/data/trophy.json"


def rounded(values, digits=4):
    return [round(float(v), digits) for v in values]


def main():
    torch.manual_seed(0)
    tok = AutoTokenizer.from_pretrained(MODEL)
    model = AutoModelForCausalLM.from_pretrained(MODEL, dtype=torch.float32, attn_implementation="eager").eval()
    cfg = model.config
    embed = model.model.embed_tokens.weight.detach()

    ids = tok(SENTENCE, return_tensors="pt").input_ids
    texts = [tok.decode([i]) for i in ids[0]]
    focus = texts.index(FOCUS)

    # Keep what goes into and comes out of each attention layer we show.
    seen = {}
    hooks = []
    for block in {b for b, _ in HEADS}:
        attn = model.model.layers[block].self_attn
        for name in ("q_proj", "k_proj", "v_proj"):
            hooks.append(getattr(attn, name).register_forward_hook(
                lambda _m, _i, out, key=(block, name): seen.__setitem__(key, out.detach())))
        hooks.append(attn.o_proj.register_forward_hook(
            lambda _m, _i, out, key=(block, "o_proj"): seen.__setitem__(key, out.detach())))
    # The library normalises the last state it returns, so take the last block's output directly.
    hooks.append(model.model.layers[-1].register_forward_hook(
        lambda _m, _i, out: seen.__setitem__("last", (out[0] if isinstance(out, tuple) else out).detach())))
    with torch.no_grad():
        out = model(ids, output_attentions=True, output_hidden_states=True)
    for h in hooks:
        h.remove()

    n = ids.shape[1]
    head_dim = cfg.hidden_size // cfg.num_attention_heads
    shared = cfg.num_attention_heads // cfg.num_key_value_heads
    cos, sin = model.model.rotary_emb(out.hidden_states[0], torch.arange(n)[None])

    heads = []
    for block, head in HEADS:
        q = seen[(block, "q_proj")].view(1, n, -1, head_dim).transpose(1, 2)
        k = seen[(block, "k_proj")].view(1, n, -1, head_dim).transpose(1, 2)
        q, k = apply_rotary_pos_emb(q, k, cos, sin)
        scores = (q[0, head, focus] @ k[0, head // shared].T) / math.sqrt(head_dim)
        heads.append({
            "block": block,
            "head": head,
            "weights": [rounded(row, 5) for row in out.attentions[block][0, head]],
            "query": rounded(q[0, head, focus, :SHOWN]),
            "keys": [rounded(row[:SHOWN]) for row in k[0, head // shared]],
            # Scores the focus token gives itself and each earlier token, before softmax.
            "scores": rounded(scores[: focus + 1]),
        })

    block = HEADS[0][0]
    before = out.hidden_states[block][0, focus]
    after = before + seen[(block, "o_proj")][0, focus]

    probs = out.logits[0, -1].softmax(-1).topk(5)
    unit = embed / embed.norm(dim=1, keepdim=True).clamp_min(1e-9)
    one = {w: tok.encode(w) for group in MAP.values() for w in group}
    split = [w for w, i in one.items() if len(i) != 1]
    assert not split, f"map words must be single tokens: {split}"
    words = [w for group in MAP.values() for w in group]
    points = unit[[one[w][0] for w in words]]
    centred = points - points.mean(0)
    _, sing, v = torch.linalg.svd(centred, full_matrices=False)
    flat = centred @ v[:3].T
    flat = flat / flat.abs().max()
    group_of = {w: g for g, ws in MAP.items() for w in ws}

    trophy = unit[tok.encode(" trophy")[0]]
    compare = [" trophies", " prize", " championship", " suitcase", " because"]

    assert tok.encode(OTHER)[-1] == tok.encode(FOCUS)[0], "both sentences must use the same token"

    sizes = {k: p.numel() for k, p in model.named_parameters()}
    in_layers = lambda part: sum(v for k, v in sizes.items() if ".layers." in k and part in k)
    params = {
        "embedding": sizes["model.embed_tokens.weight"],
        "attention": in_layers("self_attn"),
        "feedForward": in_layers(".mlp."),
        "norms": in_layers("layernorm") + sizes["model.norm.weight"],
        "total": sum(sizes.values()),
    }

    record = {
        "model": {
            "name": "Qwen2.5-0.5B",
            "repo": MODEL,
            "blocks": cfg.num_hidden_layers,
            "heads": cfg.num_attention_heads,
            "keyValueHeads": cfg.num_key_value_heads,
            "headDim": head_dim,
            "width": cfg.hidden_size,
            "feedForwardWidth": cfg.intermediate_size,
            "vocab": cfg.vocab_size,
            "tokensInUse": len(tok),
            "params": params,
            "tiedEmbedding": bool(cfg.tie_word_embeddings),
        },
        "sentence": SENTENCE,
        "focus": focus,
        "shown": SHOWN,
        "tokens": [{"text": t, "id": int(i), "vector": rounded(embed[i, :SHOWN], 5)} for t, i in zip(texts, ids[0])],
        # Every token's vector before block 0 and after each block, for the climb up the tower.
        "climb": [[rounded(row[:CLIMB_SHOWN], 3) for row in h.view(n, -1)]
                  for h in (*out.hidden_states[:-1], seen["last"])],
        "next": [{"text": tok.decode([i]), "p": round(float(p), 4)} for p, i in zip(*probs)],
        "other": [tok.decode([i]) for i in tok.encode(OTHER)],
        "splits": [{"word": w, "pieces": [tok.decode([i]) for i in tok.encode(w)], "ids": tok.encode(w)} for w in SPLITS],
        "similar": [{"text": w, "cosine": round(float(unit[tok.encode(w)[0]] @ trophy), 3)} for w in compare],
        "map": {
            "kept": round(float((sing[:3] ** 2).sum() / (sing ** 2).sum()), 3),
            "points": [{"text": w, "group": group_of[w], "at": rounded(p, 3)} for w, p in zip(words, flat)],
        },
        "heads": heads,
        "stream": {"block": block, "before": rounded(before[:SHOWN]), "after": rounded(after[:SHOWN])},
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    text = json.dumps(record, ensure_ascii=False, indent=1)
    # One line per list of numbers, so the file can be read and compared.
    text = re.sub(r"\[[-\d.,\s]+?\]", lambda m: re.sub(r"\s+", " ", m[0]).replace("[ ", "[").replace(" ]", "]"), text)
    OUT.write_text(text + "\n", encoding="utf-8")
    print(f"wrote {OUT} ({OUT.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    main()
