# VizTransformers: Inside the model

A 3D, animated module that takes data scientists inside a large language model, so they can see
which parts they could change to fine-tune or augment one. It follows one sentence through a real
model, Qwen2.5-0.5B, and shows matrix shapes, parameter counts and short code beside the picture.

**Status:** lessons 1 to 3 of 9 are built. The rest are listed on the landing page and in the
[design](docs/superpowers/specs/2026-12-23-inside-the-model-design.md).

| Lesson | What it shows |
|---|---|
| 1. The whole model | Text goes in, vectors climb through 24 blocks, and next-token odds come out |
| 2. Tokens and embeddings | Text becomes token ids, and each id picks a row from a large table |
| 3. Attention | How "it" takes information from "trophy", and the matrices LoRA usually attaches to |

## Run it

You need Node 20.19 or newer.

```bash
cd visualizer
npm install
npm run dev
```

`npm run build` writes a static site to `visualizer/dist/`. It makes no outside requests, so it
works offline from any web server.

Add `?lesson=2` to the address to open a lesson, `&t=12.5` to start at a time, `&low=1` for
low-effects mode and `&motion=reduce` for reduced motion. In a lesson, the space bar plays and
pauses, and the left and right arrow keys move between steps.

## Where the numbers come from

`tools/record_model.py` runs the model once and writes `visualizer/src/data/trophy.json`. Every
number in the lessons is read from that file or calculated from the shapes in it. Two drawing
choices are stated on the page: vectors show only their first few numbers, scaled to fit, and tiles
in the word map are nudged apart so they can be read.

To record again, or to change the sentence:

```bash
pip install -r tools/requirements.txt
python tools/record_model.py
```

The scenes and captions follow the words "it", "trophy" and "suitcase", so a new sentence also
needs changes to the lessons.

## Where things live

| Folder | What it holds |
|---|---|
| `visualizer/src/lessons/` | One file per lesson: captions, side panel, camera and steps |
| `visualizer/src/scene/` | The drawings. `parts.tsx` has one component for each picture (token, vector, weights, odds, attention) |
| `visualizer/src/theme/` | Colours, sizes and durations |
| `visualizer/src/timeline/`, `ui/` | The player, adapted from AgentSwarmViz |
| `visualizer/src/data/` | The recorded model data |

Each scene depends only on the time, so playing, seeking and stepping back give the same picture.

## Checks

```bash
cd visualizer
npm test
npm run build
```

The tests check that the recorded numbers add up, that every step stays up long enough to read and
keeps its subject clear of the panels, and that the colours stay distinguishable for colour-blind
viewers.
