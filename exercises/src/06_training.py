# %% [markdown]
# # Exercise 6: Train on one example
#
# This goes with [Lesson 6: How training changes weights](https://mmorrisj.github.io/VizTransformers/?lesson=how-training-changes-weights). You train every weight on
# one example at three learning rates, and check what that did to prompts you never trained on.
#
# It takes about 30 minutes. A GPU is not needed, but the training cells take a few minutes without one.
#
# **How to use it:** run the cells in order. Cells marked **Change this** are meant to be edited and run again.

# %% [markdown]
# ## Set up
#
# The model download is about 1 GB. It is public, so you do not need a Hugging Face account or token. You can ignore a
# warning about unauthenticated requests.

# %%
# %pip install -q "transformers>=4.56"

# %%
start = None  # the copy of the weights made below, if this has run before
# include: setup.py

# %%
# include: show.py

# %% [markdown]
# ## Your example
#
# **Change this.** `ANSWER` starts with a space and must be one token. Choose one that fits the prompt but that the
# model finds unlikely.
#
# `OTHERS` are prompts you do **not** train on, each with an answer to watch. Give each a short name for the 3D view.
# Include one that is close to your example and one that has nothing to do with it. Use up to four.

# %%
PROMPT = "The trophy did not fit in the suitcase because it was too"
ANSWER = " wide"

OTHERS = {
    "box": ("The box did not fit in the car because it was too", " wide"),
    "coffee": ("The coffee was too", " hot"),
    "France": ("The capital of France is", " Paris"),
}

# %%
def number(word):
    ids = tok.encode(word)
    assert len(ids) == 1, f"{word!r} is {len(ids)} tokens. Choose an answer that is one token."
    return ids[0]


assert 1 <= len(OTHERS) <= 4, "Use 1 to 4 other prompts"
WATCHED = {"trained": (PROMPT, ANSWER), **OTHERS}
for prompt, word in WATCHED.values():
    number(word)
encode = lambda text: tok(text, return_tensors="pt").input_ids.to(device)


@torch.no_grad()
def odds():
    """The odds of each watched answer after its own prompt."""
    return {name: float(model(encode(prompt)).logits[0, -1].softmax(-1)[number(word)]) for name, (prompt, word) in WATCHED.items()}


before = odds()
for name, p in before.items():
    print(f"{name:10} {WATCHED[name][1]!r:10} {p:.1%}")

# %% [markdown]
# ## One step
#
# This is the whole of training: measure the loss, work out how each weight affects it, and move every weight a little
# the other way. `rate` sets how far.

# %%
# A copy to go back to. The weights were published in bfloat16, so it loses nothing and takes half the memory.
start = {name: weight.detach().to(torch.bfloat16, copy=True) for name, weight in model.named_parameters()}


def reset():
    with torch.no_grad():
        for name, weight in model.named_parameters():
            weight.copy_(start[name])


def step(rate):
    loss = torch.nn.functional.cross_entropy(model(encode(PROMPT)).logits[:, -1], torch.tensor([number(ANSWER)], device=device))
    model.zero_grad()
    loss.backward()
    with torch.no_grad():
        for weight in model.parameters():
            weight.sub_(weight.grad, alpha=rate)  # weight = weight - rate * gradient
    return loss.item()

# %% [markdown]
# ## Predict
#
# You will take the same number of steps at three learning rates, each ten times the last. Which will raise your answer
# above 50% without spoiling the other prompts?
#
# **Change this** if you like, but keep the three rates ten times apart for the first run.

# %%
MY_GUESS = ""
RATES = [2e-7, 2e-6, 2e-5]
STEPS = 8

# %%
runs = {}
for rate in RATES:
    reset()
    history = [before]
    for i in range(STEPS):
        loss = step(rate)
        history.append(odds())
    runs[rate] = history
    print(f"rate {rate:.0e}: " + ", ".join(f"{name} {p:.0%}" for name, p in history[-1].items()))
reset()

# %%
print("Your guess:", MY_GUESS)
print(f"{'':12}{'before':>9}" + "".join(f"{f'{rate:.0e}':>9}" for rate in RATES))
for name in WATCHED:
    print(f"{name:12}{before[name]:9.1%}" + "".join(f"{runs[rate][-1][name]:9.1%}" for rate in RATES))

# %% [markdown]
# ## View it
#
# Each bar is the odds of the right answer to one prompt. The outlined one is the example you trained on. Drag the slider
# to step through training.

# %%
show("odds", {
    "model": NAME.split("/")[1],
    "title": "One example, three learning rates",
    "text": "The odds of each prompt's answer, as every weight is trained on one example.",
    "stages": ["before training"] + [f"step {i + 1} of {STEPS}" for i in range(STEPS)],
    "panels": [
        {"name": f"Rate {rate:.0e}", "bars": [[[name, float(f"{p:.3g}")] for name, p in point.items()] for point in runs[rate]], "mark": ["trained"] * (STEPS + 1)}
        for rate in RATES[:4]
    ],
})

# %% [markdown]
# ## What it says now
#
# Odds for one token hide a lot. This trains again at one rate, then writes a few tokens after each prompt.
#
# **Change this.** It starts with a rate far above the others. Predict what the text will look like, run it, then try
# each of your three rates.

# %%
RATE = 2e-4

# %%
def write(prompt, length=12):
    seq = encode(prompt)
    made = model.generate(seq, attention_mask=torch.ones_like(seq), max_new_tokens=length, do_sample=False, pad_token_id=tok.eos_token_id)
    return " ".join(tok.decode(made[0, seq.shape[1]:]).split())


reset()  # in case this cell was stopped part of the way through
first = {name: write(prompt) for name, (prompt, _) in WATCHED.items()}
for i in range(STEPS):
    step(RATE)
print(", ".join(f"{name} {p:.0%}" for name, p in odds().items()))
for name, (prompt, _) in WATCHED.items():
    print(prompt)
    print("   before:", first[name])
    print("   after: ", write(prompt))
reset()

# %% [markdown]
# ## Explain
#
# Edit this cell and answer in a sentence or two each.
#
# 1. At 2e-4, compare the odds of your example with the text. What would you have missed by checking only one of them?
#
#    *Your answer:*
#
# 2. At the middle rate, which prompt that you never trained on changed the most? Would you want that?
#
#    *Your answer:*
#
# 3. You are fine-tuning on your own data. Which prompts would you put in `OTHERS`, and how often would you check them?
#
#    *Your answer:*
