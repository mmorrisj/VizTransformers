# %% [markdown]
# # Exercise 1: Run your own sentence
#
# This goes with [Lesson 1: The whole model](https://mmorrisj.github.io/VizTransformers/?lesson=the-whole-model) and
# [Lesson 2: Tokens and embeddings](https://mmorrisj.github.io/VizTransformers/?lesson=tokens-and-embeddings). You cut your own text into
# tokens, look up which tokens have similar rows in the embedding table, and see what the model expects after each token.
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
# ## Predict
#
# **Change this.** Put some words in the list, then guess how many tokens each one becomes. Try a rare word, a name, a
# long number and a word from another language. A piece shown as � is part of a character: some characters, such as 東,
# are split across several tokens, and one part cannot be shown alone.

# %%
WORDS = [" trophy", "trophy", " untranslatable", " 1234567", " Schadenfreude", " fine-tuning"]
MY_GUESSES = [1, 1, 1, 1, 1, 1]

# %%
for word, guess in zip(WORDS, MY_GUESSES):
    pieces = [tok.decode(i) for i in tok.encode(word)]
    print(f"{word!r:20} you said {guess}, it is {len(pieces)}: {pieces}")

# %% [markdown]
# A word with a space in front is a different token from the same word without one. This matters when you prepare
# training data: a missing or extra space changes the tokens the model sees.

# %% [markdown]
# ## Similar rows
#
# Each token picks one row of 896 numbers from the embedding table. This finds the tokens whose rows point in the most
# similar direction.
#
# **Change this.** Try a word with two meanings, such as `" bank"`.

# %%
WORD = " bank"

# %%
table = model.get_input_embeddings().weight.detach()
ids = tok.encode(WORD)
assert len(ids) == 1, f"{WORD!r} is {len(ids)} tokens. Choose a word that is one token."
similar = torch.cosine_similarity(table[ids[0]][None], table)
values, places = similar.topk(11)
for value, i in list(zip(values, places))[1:]:
    print(f"{value:.2f}  {tok.decode(int(i))!r}")

# %% [markdown]
# ## Your sentence
#
# **Change this.** Keep it to 24 tokens or fewer, the most that the 3D view accepts.

# %%
SENTENCE = "The trophy did not fit in the suitcase because it was too big"

# %%
ids = tok(SENTENCE, return_tensors="pt").input_ids.to(device)
tokens = [tok.decode(i) for i in ids[0]]
assert 2 <= len(tokens) <= 24, f"The sentence is {len(tokens)} tokens long. Use 2 to 24."
with torch.no_grad():
    odds = model(ids).logits[0].softmax(-1)  # one row of odds for each token
print("odds:", tuple(odds.shape))

# %% [markdown]
# One run gives odds after **every** token, not only the last. Each row is a guess at the token that follows. Training
# compares each row with the token that really came next.

# %%
print(f"{'after':>14}   {'next token':14} {'its odds':>8}   likeliest")
for i in range(len(tokens) - 1):
    p = odds[i, ids[0, i + 1]]
    print(f"{tokens[i]!r:>14}   {tokens[i + 1]!r:14} {p:8.1%}   {tok.decode(int(odds[i].argmax()))!r}")

# %% [markdown]
# ## View it
#
# Drag the slider to move along the sentence. The outlined token in the sentence is the last one the model has read. If
# the token that really comes next is among the bars, it is outlined too.

# %%
def bars(row, k=6):
    values, places = row.topk(k)
    return [[tok.decode(int(i)), float(f"{p:.3g}")] for p, i in zip(values, places)]


show("odds", {
    "model": NAME.split("/")[1],
    "title": "Your sentence",
    "text": "What the model expects after each token.",
    "tokens": tokens,
    "stages": [f"after token {i + 1} of {len(tokens)}" for i in range(len(tokens))],
    "focus": list(range(len(tokens))),
    "panels": [{"name": "Next token", "bars": [bars(row) for row in odds], "mark": tokens[1:] + [None]}],
})

# %% [markdown]
# ## Try one change
#
# **Change this.** Change one early word in your sentence, predict what happens to the odds at the end, then run the
# cell.

# %%
CHANGED = "The ladder did not fit in the suitcase because it was too"
ORIGINAL = "The trophy did not fit in the suitcase because it was too"

# %%
for text in (ORIGINAL, CHANGED):
    with torch.no_grad():
        last = model(tok(text, return_tensors="pt").input_ids.to(device)).logits[0, -1].softmax(-1)
    print(text)
    print("  ", ", ".join(f"{word.strip() or word!r} {p:.0%}" for word, p in bars(last, 5)))

# %% [markdown]
# ## Explain
#
# Edit this cell and answer in a sentence or two each.
#
# 1. Which kinds of word were cut into the most tokens? What would that mean for the length and cost of your own data?
#
#    *Your answer:*
#
# 2. Where in your sentence did the model give the real next token the lowest odds? Why there?
#
#    *Your answer:*
#
# 3. A token is likely after one part of a sentence and unlikely after another. Does its row in the embedding table
#    change?
#
#    *Your answer:*
