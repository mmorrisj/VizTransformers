#!/usr/bin/env python3
"""Writes each notebook in exercises/ from its plain-text source in exercises/src.

A source file is ordinary Python. A line `# %%` starts a code cell and
`# %% [markdown]` starts a text cell whose lines are comments. A line
`# include: show.py` is replaced by that file, so notebooks that share code
still work on their own in Colab. A line `# accelerator: GPU` before the first
cell makes Colab open the notebook with a GPU.

    python exercises/make_notebooks.py          write the notebooks
    python exercises/make_notebooks.py --check  fail if a notebook is out of date
"""
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
SOURCES = HERE / "src"


def expand(source):
    return "\n".join((SOURCES / line.split(": ")[1]).read_text().rstrip() if line.startswith("# include: ") else line for line in source.split("\n"))


def cells(source):
    out = []
    for block in expand(source).split("# %%")[1:]:
        header, _, body = block.partition("\n")
        lines = body.strip("\n").split("\n")
        text = header.strip() == "[markdown]"
        if text:
            lines = [line[2:] if line.startswith("# ") else line.lstrip("#") for line in lines]
        else:
            # Colab commands are commented out in the source, so that it stays plain Python.
            lines = [line[2:] if line.startswith("# %") else line for line in lines]
        cell = {"cell_type": "markdown" if text else "code", "id": f"cell-{len(out)}", "metadata": {}, "source": [x + "\n" for x in lines[:-1]] + lines[-1:]}
        out.append(cell if text else {**cell, "execution_count": None, "outputs": []})
    return out


def notebook(source):
    gpu = "# accelerator: GPU" in source.split("# %%")[0].splitlines()
    book = {
        "cells": cells(source),
        "metadata": {
            **({"accelerator": "GPU"} if gpu else {}),
            "colab": {"provenance": []},
            "kernelspec": {"display_name": "Python 3", "language": "python", "name": "python3"},
            "language_info": {"name": "python"},
        },
        "nbformat": 4,
        "nbformat_minor": 5,
    }
    return json.dumps(book, indent=1, ensure_ascii=False) + "\n"


def main():
    stale = []
    # Notebooks start with a number. Anything else in src is a shared piece.
    for source in sorted(SOURCES.glob("[0-9]*.py")):
        target = HERE / f"{source.stem.replace('_', '-')}.ipynb"
        text = notebook(source.read_text())
        if "--check" not in sys.argv:
            target.write_text(text)
            print("Wrote", target.name)
        elif not target.exists() or target.read_text() != text:
            stale.append(target.name)
    if stale:
        print("Out of date:", ", ".join(stale), "- run python exercises/make_notebooks.py")
    return len(stale) > 0


if __name__ == "__main__":
    sys.exit(main())
