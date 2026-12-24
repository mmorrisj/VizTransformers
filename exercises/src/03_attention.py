# %% [markdown]
# # Exercise 3: Find an attention head
#
# This goes with [Lesson 3: Attention](https://mmorrisj.github.io/VizTransformers/?lesson=attention). In the lesson,
# block 5, head 4 links "it" to "trophy". Here you look for heads that do the same in a sentence of your own, then
# test how far you can trust what you find.
#
# It takes about 30 minutes. A GPU is not needed.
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
import os

# Stops Colab asking for access to a saved token. This must come before the transformers import.
os.environ["HF_HUB_DISABLE_IMPLICIT_TOKEN"] = "1"

import torch
import matplotlib.pyplot as plt
from transformers import AutoModelForCausalLM, AutoTokenizer

NAME = "Qwen/Qwen2.5-0.5B"
tok = AutoTokenizer.from_pretrained(NAME)
# "eager" is the version of attention that can return its shares.
model = AutoModelForCausalLM.from_pretrained(NAME, dtype=torch.float32, attn_implementation="eager").eval()
BLOCKS, HEADS = model.config.num_hidden_layers, model.config.num_attention_heads
print(BLOCKS, "blocks with", HEADS, "heads each")

# %%
# include: show.py

# %% [markdown]
# ## Your sentence
#
# **Change this.** `LOOK_FROM` is the word that needs information, such as a pronoun. `LOOK_AT` is the word you think
# it should take that information from, and it must come earlier. Keep the sentence to 24 tokens or fewer, the
# most that the 3D view accepts. A common word is usually one token, and a rare one can be several.

# %%
SENTENCE = "The nurse washed the blanket because it was very"
LOOK_FROM = "it"
LOOK_AT = "blanket"

# %%
def read(sentence):
    """One run of the model: the tokens, every head's shares, and the odds for the next token."""
    ids = tok(sentence, return_tensors="pt").input_ids
    with torch.no_grad():
        out = model(ids, output_attentions=True)
    tokens = [tok.decode(i) for i in ids[0]]
    shares = torch.stack([a[0] for a in out.attentions])  # (block, head, from, to)
    return tokens, shares, out.logits[0, -1].softmax(-1)


def place(word, tokens):
    """Where a word ends. A long word can be several tokens, and the last one stands for it."""
    for i in range(len(tokens)):
        for j in range(i, len(tokens)):
            if "".join(tokens[i:j + 1]).strip() == word:
                return j
    raise ValueError(f"{word!r} is not in {tokens}")


tokens, shares, odds = read(SENTENCE)
a, b = place(LOOK_FROM, tokens), place(LOOK_AT, tokens)
assert b < a, "LOOK_AT must come before LOOK_FROM"
assert len(tokens) <= 24, f"The sentence is {len(tokens)} tokens long. Use 24 or fewer."
print(tokens)
print("shares:", tuple(shares.shape))

# %% [markdown]
# ## Predict
#
# There are 336 heads. How many do you think give more than half of their attention from `LOOK_FROM` to `LOOK_AT`?
# Write your guess in the next cell before you run the one after it.

# %%
MY_GUESS = 0

# %%
linked = shares[:, :, a, b]  # one number for each head
print("Your guess:", MY_GUESS)
print("Heads above 50%:", int((linked > 0.5).sum()))

plt.figure(figsize=(6, 7))
plt.imshow(linked, cmap="magma", vmin=0, vmax=1, aspect="auto")
plt.xlabel("Head")
plt.ylabel("Block")
plt.colorbar(label=f'Share of attention from "{LOOK_FROM}" to "{LOOK_AT}"')
plt.show()

# %%
def strongest(linked, k=5):
    values, places = linked.flatten().topk(k)
    return [(int(p) // HEADS, int(p) % HEADS, float(v)) for v, p in zip(values, places)]


# Not named block and head: those are the head you test below, and running this again must not change them.
for blk, h, share in strongest(linked):
    print(f"block {blk:2}, head {h:2}: {share:.0%}")

# %% [markdown]
# ## View it
#
# This opens on your strongest head. Use the two menus to look at other heads, including block 5, head 4 from the
# lesson.

# %%
block, head, _ = strongest(linked)[0]
show("attention", {
    "model": NAME.split("/")[1],
    "tokens": tokens,
    "from": a,
    "block": block,
    "head": head,
    # In thousandths, to keep the link short.
    "shares": (shares[:, :, a, :a + 1] * 1000).round().int().tolist(),
})

# %% [markdown]
# ## Test 1: does the head do it again?
#
# A head that links one pronoun to one noun could be doing something else, such as always looking four tokens back.
#
# **Change this.** Add sentences of your own to the list.

# %%
OTHERS = [
    ("The trophy did not fit in the suitcase because it was too", "it", "trophy"),
    ("The children fed the ducks because they were", "they", "ducks"),
    ("My brother sold his car because he needed", "he", "brother"),
    ("Maria called the doctor because she felt", "she", "Maria"),
]

for sentence, start, end in OTHERS:
    t, s, _ = read(sentence)
    row = s[:, :, place(start, t), place(end, t)]
    best = strongest(row, 1)[0]
    print(f'{start} to {end}: your head {row[block, head]:.0%}, the strongest here is block {best[0]}, head {best[1]} at {best[2]:.0%}')

# %% [markdown]
# "Maria" may look like the clearest link of all, with many heads near 100%. Before you believe it, look at where the
# word is. The next cell measures how much attention heads give to the **first** token, whatever it says.

# %%
for sentence, start, _ in OTHERS:
    t, s, _ = read(sentence)
    first = s[:, :, place(start, t), 0]
    print(f'"{t[0]}" comes first: {int((first > 0.5).sum())} of {first.numel()} heads give it more than half')

# %% [markdown]
# ## Test 2: does the model need the head?
#
# This switches heads off by setting their output to zero, then compares the next-token odds.
#
# **Change this.** Put the heads you want to switch off in `OFF`, as (block, head) pairs.

# %%
OFF = [(block, head)]

# %%
def without(heads, sentence):
    size = model.config.hidden_size // HEADS
    hooks = []
    for blk, h in heads:
        def zero(module, inputs, h=h):
            x = inputs[0].clone()
            x[..., h * size:(h + 1) * size] = 0
            return (x,)
        hooks.append(model.model.layers[blk].self_attn.o_proj.register_forward_pre_hook(zero))
    try:
        return read(sentence)[2]
    finally:
        for hook in hooks:
            hook.remove()


changed = without(OFF, SENTENCE)
print("next token       before   after")
for i in odds.topk(5).indices:
    print(f"{tok.decode(int(i))!r:15} {odds[i]:7.1%} {changed[i]:7.1%}")

# %% [markdown]
# Now try switching off your five strongest heads together: `OFF = [(b, h) for b, h, _ in strongest(linked)]`.
#
# ## Explain
#
# Edit this cell and answer in a sentence or two each.
#
# 1. Did your head make the same link in other sentences?
#
#    *Your answer:*
#
# 2. How much did the odds change when you switched it off? What does that say about reading an arc as "the reason" for
#    a prediction?
#
#    *Your answer:*
#
# 3. LoRA usually trains the matrices that make these shares. After fine-tuning, what would you measure to find out
#    whether a head had changed?
#
#    *Your answer:*
