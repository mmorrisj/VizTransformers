#!/usr/bin/env python3
"""Records retrieval and a tool call, for lesson 8. The company and its rules are invented, so no model can know them."""
import json

import torch
import torch.nn.functional as F
from transformers import AutoModel, AutoTokenizer

from common import CHAT_MODEL, load, rounded, single, top, write

QUESTION = "On which day does Harlow Tools collect returns?"
PASSAGES = [
    "Harlow Tools collects returns every Thursday.",
    "Harlow Tools repairs drills for two years.",
    "The shop opens at nine and closes at six.",
    "Gift cards can be used in any branch.",
    "Large orders are sent by road freight.",
]
DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]
SEARCH = "sentence-transformers/all-MiniLM-L6-v2"
ORDER_QUESTION = "Where is my order 1042?"
TOOL = {"type": "function", "function": {"name": "order_status", "description": "Look up where an order is.", "parameters": {"type": "object", "properties": {"order_id": {"type": "string"}}, "required": ["order_id"]}}}
RESULT = {"status": "on the van", "arrives": "Thursday"}


def main():
    tok, model = load(attn_implementation="eager")
    bare = f"Question: {QUESTION}\nAnswer: Every"
    search_tok = AutoTokenizer.from_pretrained(SEARCH)
    search = AutoModel.from_pretrained(SEARCH).eval()

    @torch.no_grad()
    def embed(texts):
        e = search_tok(texts, padding=True, return_tensors="pt")
        h = search(**e).last_hidden_state
        mask = e.attention_mask[..., None]
        return F.normalize((h * mask).sum(1) / mask.sum(1), dim=1)

    scores = (embed(PASSAGES) @ embed([QUESTION])[0]).tolist()
    best = scores.index(max(scores))
    full = f"{PASSAGES[best]}\n{bare}"
    days = [single(tok, " " + d) for d in DAYS]

    with torch.no_grad():
        def odds(text):
            out = model(tok(text, return_tensors="pt").input_ids, output_attentions=True)
            p = out.logits[0, -1].softmax(-1)
            return rounded(p[days]), top(tok, p), out.attentions
        without, without_top, _ = odds(bare)
        with_it, with_top, attentions = odds(full)
        ids = tok(full).input_ids
        there = ids.index(days[DAYS.index("Thursday")])
        shares = torch.stack([a[0, :, -1, there] for a in attentions])
        block, head = divmod(int(shares.argmax()), shares.shape[1])

        chat_tok, chat = load(CHAT_MODEL)
        talk = [{"role": "user", "content": ORDER_QUESTION}]

        def reply():
            text = chat_tok.apply_chat_template(talk, tools=[TOOL], tokenize=False, add_generation_prompt=True)
            x = chat_tok(text, return_tensors="pt").input_ids
            made = chat.generate(x, max_new_tokens=60, do_sample=False)
            return x.shape[1], chat_tok.decode(made[0, x.shape[1]:], skip_special_tokens=True).strip()

        first_size, call = reply()
        talk += [{"role": "assistant", "content": call}, {"role": "tool", "name": "order_status", "content": json.dumps(RESULT)}]
        second_size, final = reply()

    write({
        "question": QUESTION, "passages": [{"text": p, "cosine": round(s, 3)} for p, s in zip(PASSAGES, scores)], "best": best, "searchModel": "all-MiniLM-L6-v2",
        "searchWidth": search.config.hidden_size,
        "days": DAYS, "without": without, "with": with_it, "withoutTop": without_top, "withTop": with_top,
        "prompt": [tok.decode([i]) for i in ids], "answerAt": there, "bareTokens": len(tok(bare).input_ids),
        "attention": {"block": block, "head": head, "shares": rounded(attentions[block][0, head, -1])},
        "tool": {"question": ORDER_QUESTION, "name": "order_status", "call": call, "result": RESULT, "answer": final, "firstTokens": first_size, "secondTokens": second_size},
        "contextWindow": model.config.max_position_embeddings,
    }, "augment.json")


if __name__ == "__main__":
    main()
