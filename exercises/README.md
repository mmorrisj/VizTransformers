# Exercises

Each notebook follows the same order: predict, run, view the result in 3D, change something, explain.
There is no scoring of students.

| Notebook | Goes with | Time | GPU |
|---|---|---|---|
| [01-tokens.ipynb](https://colab.research.google.com/github/mmorrisj/VizTransformers/blob/main/exercises/01-tokens.ipynb) | Lessons 1 and 2 | about 25 minutes | not needed |
| [03-attention.ipynb](https://colab.research.google.com/github/mmorrisj/VizTransformers/blob/main/exercises/03-attention.ipynb) | Lesson 3 | about 30 minutes | not needed |
| [04-blocks.ipynb](https://colab.research.google.com/github/mmorrisj/VizTransformers/blob/main/exercises/04-blocks.ipynb) | Lesson 4 | about 25 minutes | not needed |
| [05-sampling.ipynb](https://colab.research.google.com/github/mmorrisj/VizTransformers/blob/main/exercises/05-sampling.ipynb) | Lesson 5 | about 25 minutes | not needed |
| [06-training.ipynb](https://colab.research.google.com/github/mmorrisj/VizTransformers/blob/main/exercises/06-training.ipynb) | Lesson 6 | about 30 minutes | not needed |
| [07-lora.ipynb](https://colab.research.google.com/github/mmorrisj/VizTransformers/blob/main/exercises/07-lora.ipynb) | Lesson 7 | about 45 minutes | recommended |
| [08-passages.ipynb](https://colab.research.google.com/github/mmorrisj/VizTransformers/blob/main/exercises/08-passages.ipynb) | Lesson 8 | about 25 minutes | not needed |
| [09-choose.ipynb](https://colab.research.google.com/github/mmorrisj/VizTransformers/blob/main/exercises/09-choose.ipynb) | Lesson 9 | about 45 minutes | recommended |

The times are estimates.

Students need a Google account. Opening a link gives them the notebook to run. To keep their edits, they
choose File, then Save a copy in Drive.

## How the 3D view works

`show()` packs the student's result into the link, after the `#`, and opens the lesson site under the cell.
Browsers do not send that part of a link to the site, so nothing is uploaded. Anyone given the link can see
the result, including the sentence or label names in it.

There are three views, and the viewer checks a result fully before drawing it:

| `show(view, …)` | Draws | Limits |
|---|---|---|
| `"attention"` | One head's attention from one token | 24 tokens |
| `"odds"` | Next-token odds, up to four sets side by side, with a slider if there are stages | 24 tokens, 4 sets, 8 bars in each, 100 stages |
| `"tuning"` | Held-out scores for several methods | 4 runs, 2 to 6 labels, 25 examples for each label |

A title or description is limited too. `visualizer/src/show/result.ts` has the exact rules.

## Change a notebook

Edit the source in `src/`, then write the notebooks again:

```bash
python exercises/make_notebooks.py
```

A notebook that does not match its source fails CI. CI does not run the notebooks, because that needs the
model.
