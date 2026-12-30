# accelerator: GPU
# %% [markdown]
# # Exercise 9: Test your choice
#
# This goes with [Lesson 9: Choose your change](https://mmorrisj.github.io/VizTransformers/?lesson=choose-your-change).
# You choose between instructions, examples in the prompt and LoRA for one task, test all three on the same held-out
# examples, and then do it for a task of your own.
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
tuned = None  # the trained model made below, if this has run before
# include: setup.py

# %%
# include: show.py

# %% [markdown]
# ## The task
#
# The first run sorts short product reviews by what they are about. The reviews are invented.
#
# **Change this** when you have run the notebook once. Use 2 to 6 labels, at least 6 texts to train on and 6 held out for
# each label, and at most 25 held out. Never put the same text in both. Do not use private or customer data.

# %%
INSTRUCTION = "Sort each review by its topic: Price, Quality or Delivery."
ITEM = "Review"  # what each text is called in the prompt
WORD = "Topic"  # what the model is asked for

TRAIN = {
    "Price": ["Far too much money for what it is.", "I found it cheaper in another shop.", "Great value, I would pay more.", "The discount made it worth buying.", "It cost me half a week's wages.", "A bargain compared with the others.", "Not worth what they charge.", "They put the cost up twice this year."],
    "Quality": ["The handle snapped on the first day.", "Solid build and a lovely finish.", "The stitching is already coming loose.", "It still works like new after three years.", "The paint flakes off when you touch it.", "Feels flimsy in the hand.", "Beautifully made from thick oak.", "The zip jams every time."],
    "Delivery": ["It took five weeks to get here.", "The driver left it in the rain.", "Arrived a day early, well wrapped.", "The parcel went to the wrong house.", "Still waiting, and nobody can say where it is.", "Came the next morning as promised.", "The courier never rang the bell.", "Two boxes were sent and only one turned up."],
}
HELD_OUT = {
    "Price": ["You can get the same for ten pounds less.", "Cheap, and I am glad I bought two.", "I can't justify spending that much.", "Overpriced, even in the sale.", "Good for the money.", "The extra charges doubled the bill.", "An expensive mistake.", "I expected to pay a lot more."],
    "Quality": ["The screen scratched within a week.", "Strong enough to stand on.", "One leg is shorter than the others.", "The fabric is soft and has not faded.", "It fell apart in the wash.", "The motor is quiet and smooth.", "Cracks appeared around the base.", "The best made chair I have owned."],
    "Delivery": ["It was left with a neighbour I don't know.", "Turned up three weeks late.", "Dispatched the same afternoon.", "The tracking page never changed.", "The van came at midnight.", "My order was sent to an old address.", "On my doorstep within two days.", "The box was crushed in the post."],
}

# %%
LABELS = list(TRAIN)
assert list(HELD_OUT) == LABELS, "TRAIN and HELD_OUT need the same labels, in the same order"
assert 2 <= len(LABELS) <= 6, "Use 2 to 6 labels"
assert all(1 <= len(v) <= 25 for v in HELD_OUT.values()), "Use 1 to 25 held-out examples for each label"
shared = {x for v in TRAIN.values() for x in v} & {x for v in HELD_OUT.values() for x in v}
assert not shared, f"These texts are in both sets: {shared}"

# The model answers with one token, so each label is known by its first one.
label_ids = torch.tensor([tok.encode(" " + x)[0] for x in LABELS], device=device)
assert len(set(label_ids.tolist())) == len(LABELS), "Two labels start with the same token. Rename one."

tok.padding_side = "left"
rows = lambda part: [(x, i) for i, name in enumerate(LABELS) for x in part[name]]
HELD = rows(HELD_OUT)

# %% [markdown]
# ## Choose before you test
#
# Answer these for the task, as in the lesson:
#
# 1. Does the model need **facts** it does not have, or a **behaviour** such as a format or a way of sorting?
# 2. How many labelled examples do you have?
# 3. How many times will it run? Every token in the prompt is read again each time.
#
# Facts point to adding passages, which exercise 8 covers. This task is a behaviour, so three methods could work.
#
# Which will score highest on the held-out examples? Write your guess, and why.

# %%
MY_GUESS = ""

# %% [markdown]
# ## Three methods
#
# All three use the same instruction and the same held-out examples, so the method is the only difference.

# %%
import random


def prompt(text, examples=0, order=0):
    """The instruction, some solved examples of each label if asked for, then the text to sort."""
    solved = [(x, name) for name in LABELS for x in TRAIN[name][:examples]]
    random.Random(order).shuffle(solved)  # each number gives a different order
    return "\n".join([INSTRUCTION, *(f"{ITEM}: {x}\n{WORD}: {name}" for x, name in solved), f"{ITEM}: {text}\n{WORD}:"])


def last_scores(model, texts):
    """Scores for the next token after each text."""
    batch = tok(texts, return_tensors="pt", padding=True).to(device)
    places = (batch.attention_mask.cumsum(1) - 1).clamp(min=0)
    return model(**batch, position_ids=places, logits_to_keep=1).logits[:, -1]


@torch.no_grad()
def answers(model, examples=0, order=0):
    """The likeliest next token for each held-out text, out of all 151,936."""
    texts = [prompt(x, examples, order) for x, _ in HELD]
    return torch.cat([last_scores(model, texts[i:i + 12]).argmax(-1) for i in range(0, len(texts), 12)])


def right(said):
    """Right answers for each label."""
    out = [0] * len(LABELS)
    for token, (_, want) in zip(said, HELD):
        out[want] += int(token == label_ids[want])
    return out


GENERAL = [
    "Water boils at a lower temperature on a high mountain because the air pressure is lower.",
    "She opened the letter, read it twice, and put it back in the drawer.",
    "The council voted on Tuesday to repair the old bridge before winter.",
]


@torch.no_grad()
def general(model):
    """Loss on everyday sentences, where lower is better. It shows harm that the score cannot."""
    ids = [tok(x, return_tensors="pt").input_ids.to(device) for x in GENERAL]
    return sum(model(x, labels=x).loss.item() for x in ids) / len(ids)


said, runs, read = {}, [], {}
before = general(model)


def keep(name, model, examples=0, weights=0, scores=None):
    """Scores a method and records it. LoRA passes the scores it already took during training."""
    said[name] = answers(model, examples)
    read[name] = sum(len(tok.encode(prompt(x, examples))) for x, _ in HELD) / len(HELD)
    runs[:] = [r for r in runs if r["name"] != name]  # running a cell again replaces its result
    runs.append({"name": name, "weights": weights, "general": [before, general(model)], "scores": scores or [{"step": 0, "right": right(said[name])}]})
    print(f"{name}: {sum(right(said[name]))} of {len(HELD)} right")

# %% [markdown]
# ### 1. The instruction alone

# %%
keep("Instruction", model)

# %% [markdown]
# ### 2. Solved examples in the prompt
#
# **Change this** later. It is how many examples of each label go in every prompt.

# %%
EXAMPLES = 2

# %%
keep("With examples", model, examples=EXAMPLES)

# %% [markdown]
# ### 3. LoRA
#
# This trains on every example in `TRAIN`. The prompt goes back to the instruction alone.

# %%
from peft import LoraConfig, get_peft_model


def train(rank=8, rate=5e-4, passes=5):
    """Trains new LoRA matrices, and returns the model with them attached."""
    torch.manual_seed(0)
    random.seed(0)
    tuned = get_peft_model(model, LoraConfig(r=rank, lora_alpha=2 * rank, target_modules=["q_proj", "k_proj", "v_proj", "o_proj"]))
    trained = [p for p in tuned.parameters() if p.requires_grad]
    optimizer = torch.optim.AdamW(trained, lr=rate, weight_decay=0.0)
    try:
        examples, scores, step = rows(TRAIN), [{"step": 0, "right": right(answers(tuned))}], 0
        for _ in range(passes):
            random.shuffle(examples)
            for i in range(0, len(examples), 8):
                part = examples[i:i + 8]
                loss = torch.nn.functional.cross_entropy(last_scores(tuned, [prompt(x) for x, _ in part]), label_ids[[y for _, y in part]])
                optimizer.zero_grad()
                loss.backward()
                optimizer.step()
                step += 1
            scores.append({"step": step, "right": right(answers(tuned))})
            print(f"step {step:3}: loss {loss.item():.3f}, {sum(scores[-1]['right'])} right")
    except BaseException:
        tuned.unload()  # if you stop the cell, takes the half-trained matrices off again
        raise
    return tuned, scores, sum(p.numel() for p in trained)


tuned, scores, weights = train()
try:
    keep("LoRA", tuned, weights=weights, scores=scores)
finally:
    model = tuned.unload()  # takes the LoRA matrices off again, leaving the model as it was

# %% [markdown]
# ## Compare

# %%
print("Your guess:", MY_GUESS)
print(f"{'':16}{'right':>9}{'weights trained':>18}{'tokens per prompt':>20}{'other text: before, after':>28}")
for r in runs:
    print(f"{r['name']:16}{sum(r['scores'][-1]['right']):3} of {len(HELD)}{r['weights']:18,}{read[r['name']]:20.0f}{r['general'][0]:18.2f}{r['general'][1]:8.2f}")

# %% [markdown]
# ## View it
#
# Each square is one held-out example, in a column for its label. Only LoRA changes as you drag the slider, because the
# other two methods train nothing.

# %%
show("tuning", {
    "model": NAME.split("/")[1],
    "total": sum(p.numel() for p in model.parameters()),
    "labels": LABELS,
    "heldOut": [len(HELD_OUT[x]) for x in LABELS],
    "runs": runs[-4:],
})

# %% [markdown]
# ## Look at the mistakes
#
# A score says how many were wrong, not why. Read them before you change anything.
#
# A method can score close to 0 because the model did not sort at all. In a task of your own, setting `ITEM` to
# "Question" and `WORD` to "Answer" can lead it to answer each question. You can see this here: what it said is not
# one of the labels. Name `WORD` after the label instead, such as "Subject" or "Type".

# %%
for name, tokens in said.items():
    print(name)
    for token, (text, want) in zip(tokens, HELD):
        if token != label_ids[want]:
            print(f"   {text}  It said {tok.decode(int(token))!r}, the label is {LABELS[want]!r}.")

# %% [markdown]
# ## Try one change
#
# **Change this.** Change the instruction or `EXAMPLES`, but only one of them. Predict the score, then run the cell.

# %%
EXAMPLES = 4
keep("Mine", model, examples=EXAMPLES)

# %% [markdown]
# ## Does the order of the examples matter?
#
# The solved examples have to come in some order. This keeps the same examples and changes only that. The last line puts
# the labels in a repeating order, which is easy to do by accident. Predict how far apart the scores will be.

# %%
for order in range(4):
    print(f"shuffled, order {order}: {sum(right(answers(model, 2, order)))} of {len(HELD)} right")

repeating = [(TRAIN[name][i], name) for i in range(2) for name in LABELS]
start = "\n".join([INSTRUCTION, *(f"{ITEM}: {x}\n{WORD}: {name}" for x, name in repeating)])
with torch.no_grad():
    parts = [[f"{start}\n{ITEM}: {x}\n{WORD}:" for x, _ in HELD[i:i + 12]] for i in range(0, len(HELD), 12)]
    tokens = torch.cat([last_scores(model, part).argmax(-1) for part in parts])
print(f"repeating order:   {sum(right(tokens))} of {len(HELD)} right")
print("It said:", ", ".join(tok.decode(int(t)).strip() for t in tokens))

# %% [markdown]
# You have now chosen a setting by looking at the held-out examples, so its score is a little flattering. In real work,
# keep a third set of examples that you score once, at the end.
#
# ## Your own task
#
# Go back to **The task**, put in your own instruction, labels and examples, and run everything from there.
#
# ## Explain
#
# Edit this cell and answer in a sentence or two each.
#
# 1. Which method would you use for this task, and which number in the table decided it?
#
#    *Your answer:*
#
# 2. The task will run a million times a month. Does that change your choice?
#
#    *Your answer:*
#
# 3. How much did the order of the examples change the score? What does that say about comparing two methods by one run
#    of each?
#
#    *Your answer:*
