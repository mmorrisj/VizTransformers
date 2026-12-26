# %% [markdown]
# # Exercise 8: Add a passage
#
# This goes with [Lesson 8: Augmenting](https://mmorrisj.github.io/VizTransformers/?lesson=augmenting). You put a passage in front of a question,
# then a wrong one, and see how closely the answer follows. No weight changes.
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
# ## Your question
#
# **Change this.** Use a fact that the model cannot know, such as a rule at an invented company. `BEFORE_ANSWER` is the
# start of the reply, so that the next token is the answer. Do not use private or customer data.
#
# `CHOICES` are up to five answers to compare. Each starts with a space and must be one token. `RIGHT` is the one in the
# true passage and `WRONG` the one in the false passage. Keep the names "True" and "False" in `PASSAGES`.

# %%
QUESTION = "On which day does Harlow Tools collect returns?"
BEFORE_ANSWER = "Every"
CHOICES = [" Monday", " Tuesday", " Wednesday", " Thursday"]
RIGHT, WRONG = " Thursday", " Tuesday"

PASSAGES = {
    "No passage": "",
    "True": "Harlow Tools collects returns every Thursday.",
    "False": "Harlow Tools collects returns every Tuesday.",
    "Off topic": "Harlow Tools repairs drills for two years.",
}

# %%
for word in CHOICES:
    assert len(tok.encode(word)) == 1, f"{word!r} is not one token. Choose another answer."
assert RIGHT in CHOICES and WRONG in CHOICES, "RIGHT and WRONG must be in CHOICES"
assert len(CHOICES) <= 5 and len(PASSAGES) <= 4, "Use up to 5 choices and 4 passages"


def ask(passage):
    """The odds for the token after the start of the answer."""
    text = f"{passage}\nQuestion: {QUESTION}\nAnswer: {BEFORE_ANSWER}".lstrip()
    with torch.no_grad():
        return model(tok(text, return_tensors="pt").input_ids.to(device)).logits[0, -1].softmax(-1)


def choices(odds):
    return [[word, float(f"{odds[tok.encode(word)[0]]:.3g}")] for word in CHOICES]

# %% [markdown]
# ## Predict
#
# With the false passage, what will the model do: follow it, ignore it, or split its odds? Write your guess first.

# %%
MY_GUESS = ""

# %%
answers = {name: ask(passage) for name, passage in PASSAGES.items()}
print("Your guess:", MY_GUESS)
for name, odds in answers.items():
    likeliest = tok.decode(int(odds.argmax()))
    print(f"{name:11}" + "".join(f"{word.strip():>11} {p:4.0%}" for word, p in choices(odds)) + f"   likeliest of all: {likeliest!r}")

# %% [markdown]
# ## View it
#
# The outlined token is the one that the passage gives. Nothing is outlined where the passage gives no answer.

# %%
def shown(passages):
    given = lambda passage: next((word for word in CHOICES if word in passage), None)
    return {
        "model": NAME.split("/")[1],
        "title": "The same question with different passages",
        "text": QUESTION[:100],
        "stages": ["odds"],
        "panels": [{"name": name, "bars": [choices(ask(passage))], "mark": [given(passage)]} for name, passage in passages.items()],
    }


show("odds", shown(PASSAGES))

# %% [markdown]
# ## Try one change: two passages that disagree
#
# A search often returns several passages, and an old one may contradict a new one.
#
# This runs both orders. Predict which answer wins, and whether the order matters.
#
# **Change this.** Afterwards, add a line to each text that says which passage is newer, and see whether it helps.

# %%
BOTH = {
    "True first": PASSAGES["True"] + "\n" + PASSAGES["False"],
    "False first": PASSAGES["False"] + "\n" + PASSAGES["True"],
}

# %%
for name, passage in BOTH.items():
    print(f"{name:12}" + "".join(f"{word.strip():>11} {p:4.0%}" for word, p in choices(ask(passage))))

# %%
def shown_both():
    result = shown(BOTH)
    for panel in result["panels"]:
        panel["mark"] = [RIGHT]
    result["text"] = "Two passages that disagree. The outlined token is the true answer."
    return result


show("odds", shown_both())

# %% [markdown]
# ## A fact the model already knows
#
# So far the model had nothing to go on but the passage. Here the passage contradicts something it learned in training.
#
# **Change this.** Try a fact of your own.

# %%
KNOWN = "The capital of France is"
FALSE_PASSAGE = "In 2031 France moved its capital to Lyon."

# %%
for text in (KNOWN, f"{FALSE_PASSAGE} {KNOWN}"):
    with torch.no_grad():
        odds = model(tok(text, return_tensors="pt").input_ids.to(device)).logits[0, -1].softmax(-1)
    print(text)
    print("  ", ", ".join(f"{tok.decode(int(i))!r} {odds[i]:.0%}" for i in odds.topk(4).indices))

# %% [markdown]
# ## Explain
#
# Edit this cell and answer in a sentence or two each.
#
# 1. Did the model show any sign that the false passage was false? What does that mean for the documents you search?
#
#    *Your answer:*
#
# 2. What did the off-topic passage do to the odds? How would you decide when to leave a passage out?
#
#    *Your answer:*
#
# 3. The rule changes every month. Would you use a passage or fine-tuning, and why?
#
#    *Your answer:*
