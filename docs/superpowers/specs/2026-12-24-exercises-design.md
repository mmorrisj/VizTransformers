# Exercises: design

**Status:** outline agreed in conversation on 2026-12-24, for data scientists using Google Colab. Exercises 3 and 7
were built first and tried in Colab. The other six followed on 2026-12-26.

**Why:** students should run the real model themselves, change something, and see their own result in the same 3D
pictures as the lessons.

**Each exercise:** predict, run, view, change, explain. No scoring, as in the lessons.

| Goes with | Students do | They view |
|---|---|---|
| 1 and 2 | Run their own sentence | Its tokens and next-token odds |
| 3 | Look for a head that links two words, then switch it off | Their attention arcs |
| 4 | Read the prediction after each block | Where their answer first appears |
| 5 | Change the temperature and top-p | How the odds change shape |
| 6 | Train on one example at three rates | What it did to other prompts |
| 7 | Train LoRA with different ranks and amounts of data | Their scores on held-out examples |
| 8 | Add a passage, then a wrong one | How the answer follows the passage |
| 9 | Pick a method for their own task and test it | Their results side by side |

## Approaches

- **Notebooks with the 3D view (chosen).** Students practise the code they will use at work.
- **The model inside the web page.** No setup, but a large download, and it hides the code.
- **Written exercises on the lessons.** Quickest, but students would never run anything.

## Choices

- The result travels in the link, after `#`, so there is no file to save and nothing is uploaded.
- Each notebook works on its own. Shared code is copied in from `exercises/src/show.py` by the generator.
- The viewer checks a result fully before drawing it, and gives a message if it is wrong.
- Exercise 3 is built around two findings from this model: 132 to 167 of its 336 heads give the first token more than
  half their attention in the sentences used, and switching off the strongest linking head hardly changes the odds.
- Exercises 1, 4, 5, 6 and 8 share one view, a set of next-token odds with an optional slider. Exercise 9 uses the score
  view from exercise 7.
- Lessons 1 and 2 share an exercise, because one run of a sentence shows both.
- From the first run in Colab: state limits where students write their input, change one setting at a time, and ask for a
  GPU only where it helps.
- In exercise 9, two solved examples of each label score 16 to 22 of 24 when shuffled, and 9 when the labels repeat in
  order, because the model carries on the pattern. Students measure this, so that they do not trust one run of a prompt.
