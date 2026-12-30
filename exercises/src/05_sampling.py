# %% [markdown]
# # Exercise 5: Change how tokens are chosen
#
# This goes with [Lesson 5: Predicting and looping](https://mmorrisj.github.io/VizTransformers/?lesson=predicting-and-looping). You change the temperature
# and top-p, see what each does to the odds, and compare the text that comes out.
#
# It takes about 25 minutes. A GPU is not needed.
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
# include: setup.py

# %%
# include: show.py

# %% [markdown]
# ## Your prompt
#
# **Change this.** Choose a prompt that could go on in several ways. Keep it to 24 tokens or fewer, the most that the 3D
# view accepts.

# %%
PROMPT = "For breakfast I had toast and"

# %%
ids = tok(PROMPT, return_tensors="pt").input_ids.to(device)
tokens = [tok.decode(i) for i in ids[0]]
assert len(tokens) <= 24, f"The prompt is {len(tokens)} tokens long. Use 24 or fewer."
with torch.no_grad():
    logits = model(ids).logits[0, -1].float().cpu()  # the raw scores, before softmax


def reshape(logits, temperature=1.0, top_p=1.0):
    """The odds after a temperature and a top-p cut."""
    odds = (logits / temperature).softmax(-1)
    if top_p >= 1:
        return odds
    ranked, order = odds.sort(descending=True)
    # Keep the likeliest tokens until together they reach top_p. The first one always stays.
    keep = ranked.cumsum(0) - ranked < top_p
    odds = torch.zeros_like(odds).scatter(0, order[keep], ranked[keep])
    return odds / odds.sum()

# %% [markdown]
# ## Predict
#
# Start with the model's own odds. Suppose you keep only the likeliest tokens that together reach 90% (`top_p=0.9`). How
# many of the 151,936 tokens are left?

# %%
MY_GUESS = 0

# %%
print("Your guess:", MY_GUESS)
print("Tokens left at top-p 0.9:", int((reshape(logits, top_p=0.9) > 0).sum()))

# %% [markdown]
# ## Four settings
#
# **Change this.** Each setting starts from the model's own odds and changes one thing. Use up to four.

# %%
SETTINGS = {
    "As it is": dict(),
    "Temperature 0.5": dict(temperature=0.5),
    "Temperature 1.5": dict(temperature=1.5),
    "Top-p 0.5": dict(top_p=0.5),
}

# %%
shapes = {name: reshape(logits, **setting) for name, setting in SETTINGS.items()}
top = logits.topk(5).indices.tolist()
others = lambda odds: max(0.0, 1 - float(odds[top].sum()))  # the chance of every other token together
print(f"{'':18}" + "".join(f"{tok.decode(i).strip() or tok.decode(i)!r:>10}" for i in top) + "   all others   tokens left")
for name, odds in shapes.items():
    print(f"{name:18}" + "".join(f"{odds[i]:10.1%}" for i in top) + f"{others(odds):13.1%}{int((odds > 0).sum()):14,}")

# %% [markdown]
# ## View it
#
# The same five tokens under each setting. The number below says how much chance is left for all the others.

# %%
show("odds", {
    "model": NAME.split("/")[1],
    "title": "Temperature and top-p",
    "text": "The same scores from the model, turned into odds in different ways.",
    "tokens": tokens,
    "stages": ["odds"],
    "focus": [len(tokens) - 1],
    "panels": [
        {"name": name, "note": f"others: {others(odds):.0%}", "bars": [[[tok.decode(i), float(f"{odds[i]:.3g}")] for i in top]]}
        for name, odds in list(shapes.items())[:4]
    ],
})

# %% [markdown]
# ## What comes out
#
# The odds are for one token. A whole text needs many choices in a row, so a small difference adds up. This writes three
# continuations with each setting.
#
# Without a GPU, this takes one to two minutes, and the cell under "Try one change" up to half a minute.
#
# **Change this.** `LENGTH` is the number of tokens to write. Fewer is quicker.

# %%
LENGTH = 20

# %%
def write(setting, seed):
    torch.manual_seed(seed)
    # top_k=0 turns off a separate limit, so that only your settings apply.
    made = model.generate(ids, attention_mask=torch.ones_like(ids), max_new_tokens=LENGTH, do_sample=True, top_k=0, pad_token_id=tok.eos_token_id, **setting)
    return tok.decode(made[0, ids.shape[1]:])


for name, setting in SETTINGS.items():
    print(name)
    for seed in range(3):
        print("  -", " ".join(write(setting, seed).split()))

# %% [markdown]
# ## Try one change
#
# **Change this.** Temperature 0 cannot be used in the formula, because it divides by zero. Libraries take the likeliest
# token instead. Try a very low temperature and see what happens to the three texts.

# %%
MINE = dict(temperature=0.05)

# %%
for seed in range(3):
    print("  -", " ".join(write(MINE, seed).split()))

# %% [markdown]
# ## Explain
#
# Edit this cell and answer in a sentence or two each.
#
# 1. Temperature and top-p both make unlikely tokens rarer. What does each do that the other does not?
#
#    *Your answer:*
#
# 2. Which setting would you use to sort support tickets, and which to suggest names for a product?
#
#    *Your answer:*
#
# 3. None of these settings changes a weight. If the model gives a wrong answer high odds, can they fix it?
#
#    *Your answer:*
