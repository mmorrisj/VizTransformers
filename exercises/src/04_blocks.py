# %% [markdown]
# # Exercise 4: Read the prediction early
#
# This goes with [Lesson 4: Inside a block](https://mmorrisj.github.io/VizTransformers/?lesson=inside-a-block). You stop the model after each of its
# 24 blocks, read what it would predict, and find where an answer first appears.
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
# **Change this.** End the prompt just before the answer, and keep it to 24 tokens or fewer, the most that the 3D view
# accepts. `ANSWER` starts with a space and must be one token.

# %%
PROMPT = "The capital of France is"
ANSWER = " Paris"

# %%
BLOCKS = model.config.num_hidden_layers


def number(word):
    ids = tok.encode(word)
    assert len(ids) == 1, f"{word!r} is {len(ids)} tokens. Choose an answer that is one token."
    return ids[0]


def after_each_block(prompt):
    """What the model would predict if it stopped after each block: one row of odds for each."""
    ids = tok(prompt, return_tensors="pt").input_ids.to(device)
    with torch.no_grad():
        out = model(ids, output_hidden_states=True)
        # hidden_states[0] is the embedding, and [b] is the vector after b blocks. To read a vector as odds, it goes
        # through the model's last two parts, the norm and the output table.
        rows = [model.lm_head(model.model.norm(h[0, -1])) for h in out.hidden_states[1:-1]]
        rows.append(out.logits[0, -1])
        return [tok.decode(i) for i in ids[0]], torch.stack(rows).softmax(-1).cpu()


tokens, odds = after_each_block(PROMPT)
answer = number(ANSWER)
assert len(tokens) <= 24, f"The prompt is {len(tokens)} tokens long. Use 24 or fewer."
print(tokens)
print("odds:", tuple(odds.shape))

# %% [markdown]
# ## Predict
#
# After how many of the 24 blocks is your answer the likeliest token for the first time?

# %%
MY_GUESS = 0

# %%
def rank(odds, token):
    """The token's place in each row, where 1 is the likeliest."""
    return (odds > odds[:, token][:, None]).sum(-1) + 1


def first_place(odds, token):
    """How many blocks it takes for the token to be likeliest, or None if it never is."""
    first = (rank(odds, token) == 1).nonzero()
    return int(first[0]) + 1 if len(first) else None


print("Your guess:", MY_GUESS)
print("Blocks run when it is first likeliest:", first_place(odds, answer))
print()
print("blocks   likeliest token        your answer")
for b in range(BLOCKS):
    print(f"{b + 1:6}   {tok.decode(int(odds[b].argmax()))!r:20} {odds[b, answer]:7.2%}, place {int(rank(odds, answer)[b]):,}")

# %% [markdown]
# Lessons number the blocks from 0. Here the count is how many blocks have run, so "after 24 blocks" is the finished
# model.
#
# ## View it
#
# Drag the slider to stop the model after more or fewer blocks. Your answer is outlined.

# %%
def bars(row, always, k=5):
    """The likeliest tokens, with one that is always shown."""
    ids = row.topk(k).indices.tolist()
    if always not in ids:
        ids.append(always)
    return [[tok.decode(i), float(f"{row[i]:.3g}")] for i in ids]


show("odds", {
    "model": NAME.split("/")[1],
    "title": "Reading the prediction early",
    "text": "What the model would predict if it stopped after each block.",
    "tokens": tokens,
    "stages": [f"after {b + 1} of {BLOCKS} blocks" for b in range(BLOCKS)],
    "focus": [len(tokens) - 1] * BLOCKS,
    "panels": [{"name": "Next token", "bars": [bars(row, answer) for row in odds], "mark": [ANSWER] * BLOCKS}],
})

# %% [markdown]
# ## Compare prompts
#
# Does the answer always appear at the same depth?
#
# **Change this.** Add prompts of your own. Mix facts, grammar and copying.

# %%
PROMPTS = [
    ("The capital of France is", " Paris"),
    ("The keys to the cabinet", " are"),
    ("One, two, three, four,", " five"),
    ("Anna has a red hat. Ben has a blue hat. The colour of Anna's hat is", " red"),
]

# %%
import matplotlib.pyplot as plt

plt.figure(figsize=(8, 4))
for prompt, word in PROMPTS:
    _, rows = after_each_block(prompt)
    i = number(word)
    plt.plot(range(1, BLOCKS + 1), rows[:, i], label=f"{word.strip()!r} after ...{prompt[-24:]!r}")
    print(f"{word.strip():8} likeliest for the first time after {first_place(rows, i)} blocks, {rows[-1, i]:.0%} at the end")
plt.xlabel("Blocks run")
plt.ylabel("Odds of the answer")
plt.legend()
plt.show()

# %% [markdown]
# The last blocks were trained to feed the output table, and earlier ones were not. An early reading shows what can
# already be read in that way. It does not prove that the model has not worked something out in another form.
#
# ## Try one change: leave a block out
#
# Each block adds to a running vector, so the model still runs if one is skipped.
#
# **Change this.** Pick a block from 0 to 23, predict what happens to your answer, then run the cell.

# %%
SKIP = 0

# %%
def without_block(skip, prompt, token):
    """The answer's odds when one block passes its input straight on."""
    def pass_on(module, inputs, output):
        return (inputs[0], *output[1:]) if isinstance(output, tuple) else inputs[0]
    hook = model.model.layers[skip].register_forward_hook(pass_on)
    try:
        with torch.no_grad():
            return float(model(tok(prompt, return_tensors="pt").input_ids.to(device)).logits[0, -1].softmax(-1)[token])
    finally:
        hook.remove()


print(f"All blocks: {odds[-1, answer]:.1%}. Without block {SKIP}: {without_block(SKIP, PROMPT, answer):.1%}")

# %%
for skip in range(BLOCKS):
    print(f"without block {skip:2}: {without_block(skip, PROMPT, answer):6.1%}")

# %% [markdown]
# ## Explain
#
# Edit this cell and answer in a sentence or two each.
#
# 1. Which of your prompts had its answer appear earliest, and which latest?
#
#    *Your answer:*
#
# 2. Which blocks could you leave out with little effect on this prompt? What would you check before removing one for
#    good?
#
#    *Your answer:*
#
# 3. Some people freeze the early blocks when they fine-tune, and train only the later ones. What do your results
#    suggest for that, and what do they leave open?
#
#    *Your answer:*
