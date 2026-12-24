# Exercises

Each notebook follows the same order: predict, run, view the result in 3D, change something, explain.
There is no scoring of students.

| Notebook | Goes with | Time | GPU |
|---|---|---|---|
| [03-attention.ipynb](https://colab.research.google.com/github/mmorrisj/VizTransformers/blob/main/exercises/03-attention.ipynb) | Lesson 3 | about 30 minutes | not needed |
| [07-lora.ipynb](https://colab.research.google.com/github/mmorrisj/VizTransformers/blob/main/exercises/07-lora.ipynb) | Lesson 7 | about 45 minutes | recommended |

The times are estimates.

Students need a Google account. Opening a link gives them the notebook to run. To keep their edits, they
choose File, then Save a copy in Drive.

## How the 3D view works

`show()` packs the student's result into the link, after the `#`, and opens the lesson site under the cell.
Browsers do not send that part of a link to the site, so nothing is uploaded. Anyone given the link can see
the result, including the sentence or label names in it.

The viewer accepts sentences of up to 24 tokens, and up to 4 training runs with 2 to 6 labels and 25
held-out examples for each.

## Change a notebook

Edit the source in `src/`, then write the notebooks again:

```bash
python exercises/make_notebooks.py
```

A notebook that does not match its source fails CI. CI does not run the notebooks, because that needs the
model.
