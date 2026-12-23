#!/usr/bin/env python3
"""Records a few real training steps on one example, for lesson 6: plain gradient descent on every weight."""
import torch
import torch.nn.functional as F

from common import SENTENCE, load, rounded, single, write

TARGET = " wide"
WATCHED = [" big", " heavy", " large", " small", TARGET]
RATE = 2e-6
TOO_LARGE = 1e-3
STEPS = 8
SHOWN = 32
BLOCK = 23  # the last block, whose feed-forward layer adds the most to the final vector
# Prompts that are never trained on, and the word to watch in each.
OTHERS = [("The box did not fit in the car because it was too", TARGET), ("The coffee was too", " hot"), ("The capital of France is", " Paris")]


def main():
    tok, model = load()
    ids = tok(SENTENCE, return_tensors="pt").input_ids
    target = torch.tensor([single(tok, TARGET)])
    watched = [single(tok, w) for w in WATCHED]
    layer = model.model.layers[BLOCK].mlp.down_proj
    first = model.state_dict()
    first = {k: v.clone() for k, v in first.items()}

    @torch.no_grad()
    def odds(text, word):
        p = model(tok(text, return_tensors="pt").input_ids).logits[0, -1].softmax(-1)
        return round(float(p[single(tok, word)]), 4)

    with torch.no_grad():
        logits = model(ids).logits[0]
        each = F.cross_entropy(logits[:-1], ids[0, 1:], reduction="none")
    others = [{"text": t, "word": w.strip(), "before": odds(t, w)} for t, w in OTHERS]

    steps, record = [], {}
    for step in range(STEPS + 1):
        logits = model(ids).logits[0, -1:]
        loss = F.cross_entropy(logits, target)
        steps.append({"loss": round(loss.item(), 3), "p": rounded(logits.detach().softmax(-1)[0, watched])})
        if step == STEPS:
            break
        model.zero_grad()
        loss.backward()
        if step == 0:
            size = lambda ps: round(float(torch.stack([p.grad.norm() ** 2 for p in ps]).sum().sqrt()), 3)
            record = {
                "gradients": {"blocks": [size(list(l.parameters())) for l in model.model.layers], "embedding": size([model.model.embed_tokens.weight])},
            }
            # The first weights of the row with the largest gradient.
            line = int(layer.weight.grad.norm(dim=1).argmax())
            gradient = layer.weight.grad[line, :SHOWN]
            record["patch"] = {"row": line, "weights": rounded(layer.weight[line, :SHOWN], 5), "gradient": rounded(gradient, 4), "change": rounded(-RATE * gradient, 10)}
        with torch.no_grad():
            for p in model.parameters():
                p -= RATE * p.grad
    for o, (t, w) in zip(others, OTHERS):
        o["after"] = odds(t, w)

    # The same example again from the start, in one step that is far too large.
    model.load_state_dict(first)
    model.zero_grad()
    F.cross_entropy(model(ids).logits[0, -1:], target).backward()
    with torch.no_grad():
        for p in model.parameters():
            p -= TOO_LARGE * p.grad
    too_large = {"rate": TOO_LARGE, "p": odds(SENTENCE, TARGET), "others": [odds(t, w) for t, w in OTHERS]}
    write({"target": TARGET, "rate": RATE, "block": BLOCK, "watched": WATCHED, "steps": steps, "perToken": rounded(each, 2), "others": others, "tooLarge": too_large, **record}, "update.json")


if __name__ == "__main__":
    main()
