#!/usr/bin/env python3
"""Teaches the model to sort support tickets, one way at a time, for lessons 7 to 9.

    python tools/record_tickets.py prompt|head|lora|full

Every way is scored on the same 40 tickets, which are never trained on. The
score is how many get the right team as the single most likely next token (or,
for the new output head, as its highest score).
"""
import json
import random
import sys
from pathlib import Path

import torch
import torch.nn as nn
import torch.nn.functional as F

from common import CHAT_MODEL, load, write

TICKETS = json.loads((Path(__file__).parent / "data/tickets.json").read_text())
TEAMS = list(TICKETS["train"])
INSTRUCTION = f"Sort each support ticket into one team: {', '.join(TEAMS[:-1])} or {TEAMS[-1]}.\n\n"
RANK, ALPHA = 8, 16
EPOCHS, BATCH = 5, 8
RATES = {"full": 2e-5, "lora": 5e-4, "head": 1e-3}
# Ordinary sentences, to see whether training on tickets makes the model worse at other text.
GENERAL = [
    "Water boils at a lower temperature on a high mountain because the air pressure is lower.",
    "She opened the letter, read it twice, and put it back in the drawer.",
    "The council voted on Tuesday to repair the old bridge before winter.",
]

frame = lambda ticket: f"Ticket: {ticket}\nTeam:"
examples = lambda part: [(frame(x), i) for i, team in enumerate(TEAMS) for x in TICKETS[part][team]]


class LoRA(nn.Module):
    """A frozen layer with two small matrices beside it. B starts at zero, so at first nothing changes."""

    def __init__(self, base):
        super().__init__()
        self.base = base
        self.A = nn.Parameter(torch.empty(RANK, base.in_features))
        nn.init.kaiming_uniform_(self.A, a=5 ** 0.5)
        self.B = nn.Parameter(torch.zeros(base.out_features, RANK))

    def forward(self, x):
        return self.base(x) + x @ self.A.T @ self.B.T * (ALPHA / RANK)


class Task:
    def __init__(self, name=None):
        self.tok, self.model = load(name) if name else load()
        self.tok.padding_side = "left"
        self.label = torch.tensor([self.tok.encode(" " + t)[0] for t in TEAMS])
        self.head = None

    def last(self, texts):
        """The last token's vector for each text."""
        e = self.tok(texts, return_tensors="pt", padding=True)
        places = (e.attention_mask.cumsum(1) - 1).clamp(min=0)
        return self.model.model(input_ids=e.input_ids, attention_mask=e.attention_mask, position_ids=places).last_hidden_state[:, -1]

    def score(self, before="", wrap=lambda x: x):
        """How many held-out tickets are right, for each team."""
        held = examples("heldOut")
        with torch.no_grad():
            h = torch.cat([self.last([wrap(before + x) for x, _ in held[i:i + 10]]) for i in range(0, len(held), 10)])
            best = self.head(h).argmax(1) if self.head else self.model.lm_head(h).argmax(1)
        want = torch.tensor([y for _, y in held])
        right = best == (want if self.head else self.label[want])
        return {"right": int(right.sum()), "of": len(held), "byTeam": [int(right[want == i].sum()) for i in range(len(TEAMS))]}

    def general(self):
        with torch.no_grad():
            texts = [self.tok(g, return_tensors="pt").input_ids for g in GENERAL]
            return round(sum(self.model(x, labels=x).loss.item() for x in texts) / len(texts), 3)


def prompting():
    task = Task()
    shots = "".join(f"{frame(TICKETS['train'][t][0])} {t}\n\n" for t in TEAMS)
    tries = [("The ticket alone", ""), ("With an instruction", INSTRUCTION), ("Instruction and 4 examples", INSTRUCTION + shots)]
    out = {"tries": [{"name": name, "tokens": len(task.tok.encode(text)), **task.score(text)} for name, text in tries]}
    out["general"] = task.general()
    held = examples("heldOut")
    out["example"] = {"ticket": TICKETS["heldOut"]["Shipping"][1], "team": "Shipping"}
    del task
    chat = Task(CHAT_MODEL)
    wrap = lambda x: chat.tok.apply_chat_template([{"role": "user", "content": x + " Reply with the team name only."}], tokenize=False, add_generation_prompt=True)
    # A chat model starts its reply without a space, so the team names are different tokens.
    chat.label = torch.tensor([chat.tok.encode(t)[0] for t in TEAMS])
    out["tries"].append({"name": "Instruct model, instruction", "tokens": len(chat.tok.encode(INSTRUCTION)), **chat.score(INSTRUCTION, wrap)})
    return out


def training(how):
    task = Task()
    model = task.model
    random.seed(0)
    if how == "lora":
        model.requires_grad_(False)
        for layer in model.model.layers:
            for name in ("q_proj", "k_proj", "v_proj", "o_proj"):
                setattr(layer.self_attn, name, LoRA(getattr(layer.self_attn, name)))
    if how == "head":
        model.requires_grad_(False)
        task.head = nn.Linear(model.config.hidden_size, len(TEAMS))
        nn.init.zeros_(task.head.weight)
        nn.init.zeros_(task.head.bias)
    trained = [p for p in (task.head or model).parameters() if p.requires_grad]
    out = {"weights": sum(p.numel() for p in trained), "rate": RATES[how], "general": [task.general()], "scores": [{"step": 0, **task.score()}], "loss": []}

    optimiser = torch.optim.AdamW(trained, lr=RATES[how], weight_decay=0.0)
    rows = examples("train")
    if task.head:
        # The model is frozen, so each ticket's vector never changes and is worked out once.
        with torch.no_grad():
            vectors = torch.cat([task.last([x for x, _ in rows[i:i + 10]]) for i in range(0, len(rows), 10)])
    # The head is tiny and starts from nothing, so it gets more passes over the tickets.
    epochs = EPOCHS * 12 if task.head else EPOCHS
    for epoch in range(epochs):
        order = random.sample(range(len(rows)), len(rows))
        for i in range(0, len(rows), BATCH):
            pick = order[i:i + BATCH]
            want = torch.tensor([rows[j][1] for j in pick])
            guess = task.head(vectors[pick]) if task.head else model.lm_head(task.last([rows[j][0] for j in pick]))
            loss = F.cross_entropy(guess, want if task.head else task.label[want])
            optimiser.zero_grad()
            loss.backward()
            optimiser.step()
            out["loss"].append(round(loss.item(), 3))
        if (epoch + 1) % (epochs // EPOCHS) == 0:
            out["scores"].append({"step": len(out["loss"]), **task.score()})
    out["general"].append(task.general())
    return out


if __name__ == "__main__":
    how = sys.argv[1]
    result = prompting() if how == "prompt" else training(how)
    write({"teams": TEAMS, **result} if how == "prompt" else result, f"tickets/{how}.json")
