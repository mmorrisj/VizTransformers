# accelerator: GPU
# %% [markdown]
# # Exercise 7: Fine-tune with LoRA
#
# This goes with [Lesson 7: Fine-tuning](https://mmorrisj.github.io/VizTransformers/?lesson=fine-tuning). You train
# LoRA matrices to sort short texts, compare three settings, and then do the same with labels of your own.
#
# It takes about 45 minutes.
#
# **Use a GPU if you can.** In Colab, choose Runtime, then Change runtime type, then T4 GPU. Do this first, because it
# restarts the notebook. It also works without one, more slowly.
#
# **How to use it:** run the cells in order. Cells marked **Change this** are meant to be edited and run again.

# %% [markdown]
# ## Set up
#
# The model download is about 1 GB. It is public, so you do not need a Hugging Face account or token. You can ignore
# warnings about unauthenticated requests or an incompatible version of torchao, which is not used here.

# %%
# %pip install -q "transformers>=4.56" peft

# %%
import json
import os
import random
import urllib.request

# Stops Colab asking for access to a saved token. This must come before the transformers import.
os.environ["HF_HUB_DISABLE_IMPLICIT_TOKEN"] = "1"

import torch
import torch.nn.functional as F
from peft import LoraConfig, get_peft_model
from transformers import AutoModelForCausalLM, AutoTokenizer

NAME = "Qwen/Qwen2.5-0.5B"
device = "cuda" if torch.cuda.is_available() else "cpu"
tok = AutoTokenizer.from_pretrained(NAME, padding_side="left")
base = None  # lets go of an earlier copy, so that running this again does not hold two in memory
base = AutoModelForCausalLM.from_pretrained(NAME, dtype=torch.float32).to(device)
TOTAL = sum(p.numel() for p in base.parameters())
print(f"{TOTAL:,} weights, on {device}")

# %%
# include: show.py

# %% [markdown]
# ## The examples
#
# These are the support tickets from the lesson. They are invented. For each of four teams there are 10 to train on and
# 10 held out, which are only used for scoring.

# %%
TICKETS = "https://raw.githubusercontent.com/mmorrisj/VizTransformers/main/tools/data/tickets.json"
with urllib.request.urlopen(TICKETS) as reply:
    tickets = json.load(reply)

TRAIN, HELD_OUT = tickets["train"], tickets["heldOut"]
ITEM = "Ticket"  # what each text is called in the prompt
WORD = "Team"  # what the model is asked for

# %% [markdown]
# ### Later: your own labels
#
# When you have run the notebook once, come back here.
#
# **Change this.** Take the `#` off the lines below and fill in your own examples. Aim for at least 8 to train on and
# 5 held out for each label. Never put the same text in both. Do not use private or customer data.

# %%
# TRAIN = {
#     "Praise": ["The new screen is lovely and sharp.", "..."],
#     "Complaint": ["It stopped charging after a week.", "..."],
# }
# HELD_OUT = {
#     "Praise": ["Best keyboard I have owned.", "..."],
#     "Complaint": ["The hinge squeaks every time.", "..."],
# }
# ITEM = "Review"
# WORD = "Kind"

# %%
LABELS = list(TRAIN)
assert list(HELD_OUT) == LABELS, "TRAIN and HELD_OUT need the same labels, in the same order"
assert 2 <= len(LABELS) <= 6, "Use 2 to 6 labels"
shared = {x for v in TRAIN.values() for x in v} & {x for v in HELD_OUT.values() for x in v}
assert not shared, f"These texts are in both sets: {shared}"

# The model answers with one token, so each label is known by its first one.
label_ids = torch.tensor([tok.encode(" " + x)[0] for x in LABELS], device=device)
assert len(set(label_ids.tolist())) == len(LABELS), "Two labels start with the same token. Rename one."

frame = lambda text: f"{ITEM}: {text}\n{WORD}:"
rows = lambda part: [(frame(x), i) for i, name in enumerate(LABELS) for x in part[name]]
print(rows(HELD_OUT)[0][0], LABELS[0])

# %% [markdown]
# ## Train and score
#
# An answer counts as right when the correct label is the likeliest of all 151,936 next tokens. Each run also checks
# what training did to other text: `general` is the loss on three everyday sentences, where lower is better.

# %%
GENERAL = [
    "Water boils at a lower temperature on a high mountain because the air pressure is lower.",
    "She opened the letter, read it twice, and put it back in the drawer.",
    "The council voted on Tuesday to repair the old bridge before winter.",
]


def last_scores(model, texts):
    """Scores for the next token after each text."""
    batch = tok(texts, return_tensors="pt", padding=True).to(device)
    places = (batch.attention_mask.cumsum(1) - 1).clamp(min=0)
    return model(**batch, position_ids=places, logits_to_keep=1).logits[:, -1]


@torch.no_grad()
def score(model):
    """Right answers for each label, on the held-out examples."""
    right = [0] * len(LABELS)
    held = rows(HELD_OUT)
    for i in range(0, len(held), 20):
        part = held[i:i + 20]
        for guess, (_, want) in zip(last_scores(model, [x for x, _ in part]).argmax(-1), part):
            right[want] += int(guess == label_ids[want])
    return right


@torch.no_grad()
def general(model):
    ids = [tok(x, return_tensors="pt").input_ids.to(device) for x in GENERAL]
    return sum(model(x, labels=x).loss.item() for x in ids) / len(ids)


def train(name, rank, rate=5e-4, per_label=None, passes=5):
    """Trains new LoRA matrices from scratch. `per_label` limits how many examples of each label are used."""
    torch.manual_seed(0)
    random.seed(0)
    model = get_peft_model(base, LoraConfig(r=rank, lora_alpha=2 * rank, target_modules=["q_proj", "k_proj", "v_proj", "o_proj"]))
    trained = [p for p in model.parameters() if p.requires_grad]
    optimizer = torch.optim.AdamW(trained, lr=rate, weight_decay=0.0)
    try:
        examples = rows({k: v[:per_label] for k, v in TRAIN.items()})
        run = {"name": name, "weights": sum(p.numel() for p in trained), "general": [general(model)], "scores": [{"step": 0, "right": score(model)}]}
        step = 0
        for _ in range(passes):
            random.shuffle(examples)
            for i in range(0, len(examples), 8):
                part = examples[i:i + 8]
                want = label_ids[[y for _, y in part]]
                loss = F.cross_entropy(last_scores(model, [x for x, _ in part]), want)
                optimizer.zero_grad()
                loss.backward()
                optimizer.step()
                step += 1
            run["scores"].append({"step": step, "right": score(model)})
            print(f"{name}, step {step:3}: loss {loss.item():.3f}, {sum(run['scores'][-1]['right'])} right")
        run["general"].append(general(model))
    finally:
        model.unload()  # takes the LoRA matrices off again, even if you stop the cell, leaving the base model as it was
    return run

# %% [markdown]
# ## Predict
#
# You are about to train three times:
#
# - **Rank 2**: very small matrices.
# - **Rank 16**: eight times as many weights.
# - **Rank 16, 3 examples**: the same matrices, but only 3 training examples for each label. It makes the same 5 passes, so it
#   also takes fewer steps.
#
# Which will score lowest on the held-out examples? Write your guess first.

# %%
MY_GUESS = ""

# %%
results = [
    train("Rank 2", rank=2),
    train("Rank 16", rank=16),
    train("Rank 16, 3 examples", rank=16, per_label=3),
]

# %%
held = sum(len(v) for v in HELD_OUT.values())
print("Your guess:", MY_GUESS)
print(f"{'':22}{'weights':>10}{'right':>10}{'other text: before, after':>28}")
for r in results:
    print(f"{r['name']:22}{r['weights']:10,}{sum(r['scores'][-1]['right']):5} of {held}{r['general'][0]:18.2f}{r['general'][1]:8.2f}")

# %% [markdown]
# ## View it
#
# Each square is one held-out example, in a column for its label. Drag the slider to step back through training.

# %%
show("tuning", {
    "model": NAME.split("/")[1],
    "total": TOTAL,
    "labels": LABELS,
    "heldOut": [len(HELD_OUT[x]) for x in LABELS],
    "runs": results,
})

# %% [markdown]
# ## Try one change
#
# **Change this.** Start from the settings of the Rank 16 run (`rank=16, rate=5e-4, passes=5`) and change only one, so
# that any difference comes from that setting. Predict what it will do, then run the cell. The example uses a rate ten
# times higher. You could try one pass over the examples instead (`passes=1`).

# %%
mine = train("Mine", rank=16, rate=5e-3)
print(f"other text: {mine['general'][0]:.2f} before, {mine['general'][1]:.2f} after")

# %%
show("tuning", {"model": NAME.split("/")[1], "total": TOTAL, "labels": LABELS, "heldOut": [len(HELD_OUT[x]) for x in LABELS], "runs": [results[1], mine]})

# %% [markdown]
# ## Your own labels
#
# Go back to **Later: your own labels**, add your examples, and run everything from there.
#
# ## Explain
#
# Edit this cell and answer in a sentence or two each.
#
# 1. What made the bigger difference to the score, the rank or the number of examples? The run with 3 examples also took
#    fewer steps. How could you tell the two apart? (`passes` may help.)
#
#    *Your answer:*
#
# 2. Two runs differ by two right answers. What would you do before saying one setting is better?
#
#    *Your answer:*
#
# 3. What happened to the loss on other text, and how would that affect your choice of settings?
#
#    *Your answer:*
