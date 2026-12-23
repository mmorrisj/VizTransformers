#!/usr/bin/env python3
"""Records what happens inside one block, and how text is generated, for lessons 4 and 5."""
import torch

from common import CHAT_MODEL, SENTENCE, load, rounded, single, top, write

BLOCK = 5  # the block lesson 3 followed
SHOWN = 32
WIDE_SHOWN = 96  # how many of the feed-forward layer's 4,864 numbers are drawn
WORDS = [" big", " heavy", " large", " small"]
TEMPERATURES = [0.5, 1.0, 1.5]
QUESTION = "What was too big, the trophy or the suitcase?"


def main():
    tok, model = load()
    ids = tok(SENTENCE, return_tensors="pt").input_ids
    n = ids.shape[1]
    focus = [tok.decode([i]) for i in ids[0]].index(" it")
    layers = model.model.layers
    first = lambda out: (out[0] if isinstance(out, tuple) else out).detach().view(n, -1)

    seen, added, after = {}, {"attention": {}, "feedForward": {}}, {}
    hooks = []
    keep = lambda name: lambda _m, _i, out: seen.__setitem__(name, first(out))
    for i, layer in enumerate(layers):
        hooks.append(layer.self_attn.register_forward_hook(lambda _m, _i, out, i=i: added["attention"].__setitem__(i, first(out))))
        hooks.append(layer.mlp.register_forward_hook(lambda _m, _i, out, i=i: added["feedForward"].__setitem__(i, first(out))))
        hooks.append(layer.register_forward_hook(lambda _m, _i, out, i=i: after.__setitem__(i, first(out))))
    one = layers[BLOCK]
    hooks += [
        one.input_layernorm.register_forward_hook(keep("norm1")),
        one.post_attention_layernorm.register_forward_hook(keep("norm2")),
        one.mlp.gate_proj.register_forward_hook(keep("gate")),
        one.mlp.up_proj.register_forward_hook(keep("up")),
        one.mlp.down_proj.register_forward_pre_hook(lambda _m, args: seen.__setitem__("gated", args[0].detach().view(n, -1))),
    ]
    with torch.no_grad():
        out = model(ids)
        for h in hooks:
            h.remove()

        before = after[BLOCK - 1][focus]
        middle = before + added["attention"][BLOCK][focus]
        end = middle + added["feedForward"][BLOCK][focus]
        assert torch.allclose(end, after[BLOCK][focus], atol=1e-3), "the two additions must give the block's output"
        size = lambda v: round(float(v.norm()), 2)

        # What the model would predict if it stopped after each block.
        want = [single(tok, w) for w in WORDS]
        early = []
        for i in range(len(layers)):
            p = model.lm_head(model.model.norm(after[i][-1])).softmax(-1)
            early.append(rounded(p[want]))

        # Greedy generation, one token at a time, with the odds at each turn.
        seq, turns = ids, []
        for _ in range(5):
            p = model(seq).logits[0, -1].softmax(-1)
            best = int(p.argmax())
            turns.append({"text": tok.decode([best]), "top": top(tok, p)})
            seq = torch.cat([seq, torch.tensor([[best]])], 1)

        logits = out.logits[0, -1]
        shapes = []
        for temperature in TEMPERATURES:
            p = (logits / temperature).softmax(-1)
            ranked = p.sort(descending=True).values.cumsum(0)
            shapes.append({"temperature": temperature, "p": rounded(p[want + [single(tok, " ______")]]), "tokensFor80": int((ranked < 0.8).sum()) + 1})
        samples = []
        for seed in range(3):
            torch.manual_seed(seed)
            made = model.generate(ids, max_new_tokens=1, do_sample=True, temperature=1.0, top_k=0, top_p=0.8)
            samples.append(tok.decode(made[0, n:]))

        def answer(tokenizer, m, prompt):
            x = tokenizer(prompt, return_tensors="pt").input_ids
            made = m.generate(x, max_new_tokens=24, do_sample=False, repetition_penalty=1.0)
            return tokenizer.decode(made[0, x.shape[1]:], skip_special_tokens=True)

        asked = f"{SENTENCE} big. {QUESTION}"
        base_answer = answer(tok, model, asked)
        chat_tok, chat = load(CHAT_MODEL)
        chat_prompt = chat_tok.apply_chat_template([{"role": "user", "content": asked}], tokenize=False, add_generation_prompt=True)
        chat_answer = answer(chat_tok, chat, chat_prompt)

    gate = torch.nn.functional.silu(seen["gate"][focus])
    write({
        "block": BLOCK,
        "stream": {
            "before": rounded(before[:SHOWN]),
            "norm1": rounded(seen["norm1"][focus, :SHOWN]),
            "attention": rounded(added["attention"][BLOCK][focus, :SHOWN]),
            "middle": rounded(middle[:SHOWN]),
            "norm2": rounded(seen["norm2"][focus, :SHOWN]),
            "feedForward": rounded(added["feedForward"][BLOCK][focus, :SHOWN]),
            "after": rounded(end[:SHOWN]),
        },
        "wide": {
            "up": rounded(seen["up"][focus, :WIDE_SHOWN], 3),
            "gate": rounded(gate[:WIDE_SHOWN], 3),
            "gated": rounded(seen["gated"][focus, :WIDE_SHOWN], 3),
            # SiLU lets a number through almost unchanged when it is positive, and close to 0 when it is not.
            "open": int((seen["gate"][focus] > 0).sum()),
        },
        # How long the vector for "it" is before each block, and how long each addition is.
        "lengths": {
            "stream": [size(model.model.embed_tokens.weight[ids[0, focus]])] + [size(after[i][focus]) for i in range(len(layers))],
            "attention": [size(added["attention"][i][focus]) for i in range(len(layers))],
            "feedForward": [size(added["feedForward"][i][focus]) for i in range(len(layers))],
        },
        "early": {"words": WORDS, "p": early},
        "turns": turns,
        "shapes": shapes,
        "samples": samples,
        "question": QUESTION,
        "answers": {"base": base_answer, "chat": chat_answer},
    }, "inside.json")


if __name__ == "__main__":
    main()
