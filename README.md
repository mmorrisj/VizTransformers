# VizTransformers: Inside the model

A 3D, animated module that takes data scientists inside a large language model, so they can see
which parts they could change to fine-tune or augment one. It follows one sentence through a real
model, Qwen2.5-0.5B, and shows matrix shapes, parameter counts and short code beside the picture.

All nine lessons are built. The [design](docs/superpowers/specs/2026-12-23-inside-the-model-design.md)
explains the choices behind them.

| Lesson | What it shows |
|---|---|
| 1. The whole model | Text goes in, vectors climb through 24 blocks, and next-token odds come out |
| 2. Tokens and embeddings | Text becomes token ids, and each id picks a row from a large table |
| 3. Attention | How "it" takes information from "trophy", and the matrices LoRA usually attaches to |
| 4. Inside a block | Attention and feed-forward each add to a running vector, and the prediction forms late |
| 5. Predicting and looping | Choosing a token, running again, temperature, top-p and the KV cache |
| 6. How training changes weights | Loss, gradients, small steps, side effects on other prompts, and memory |
| 7. Fine-tuning | One task taught by full fine-tuning, LoRA and a new output head |
| 8. Augmenting | Retrieval, examples in the prompt and tool calls, with no weight changed |
| 9. Choose your change | Pick a goal, a method and a model size, and see what trains and the memory it takes |

## Exercises

Notebooks for Google Colab, where students run the real model on their own text and then see their own
result in 3D. The lesson site lists them, and [exercises/](exercises/README.md) explains how they work.

| Notebook | Goes with |
|---|---|
| `01-tokens.ipynb` | Lessons 1 and 2. Cut text into tokens, then see the odds after each one |
| `03-attention.ipynb` | Lesson 3. Find heads that link two words, then test whether the model needs them |
| `04-blocks.ipynb` | Lesson 4. Stop after each block and find where an answer first appears |
| `05-sampling.ipynb` | Lesson 5. Change the temperature and top-p |
| `06-training.ipynb` | Lesson 6. Train on one example at three rates and check other prompts |
| `07-lora.ipynb` | Lesson 7. Train LoRA three ways, then sort text into labels of your own |
| `08-passages.ipynb` | Lesson 8. Add a passage, then a false one |
| `09-choose.ipynb` | Lesson 9. Test an instruction, examples and LoRA on one task |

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

The scripts in `tools/` run the models and write JSON files to `visualizer/src/data/`. The numbers in
the lessons are read from those files or calculated from the model's shapes.

| Script | Lessons | What it records |
|---|---|---|
| `record_model.py` | 1 to 3 | The sentence, its vectors, attention and odds |
| `record_inside.py` | 4 and 5 | The parts of block 5, early predictions, sampling, and base and Instruct answers |
| `record_update.py` | 6 | Eight training steps on one example, and one step that is too large |
| `record_tickets.py` | 7 and 8 | Scores on 40 held-out support tickets. Run it four times: `prompt`, `head`, `lora`, `full` |
| `record_augment.py` | 8 | A passage search, the answer with and without it, and a tool call |

The support tickets in `tools/data/tickets.json`, the shop and the order are invented. Each training
method was run once, so a gap of two or three tickets between methods could be chance. The advice in
lesson 9 on which method suits which goal is general guidance, not a measurement.

Vectors show only their first few numbers, scaled to fit, and tiles in the word map are nudged apart
so they can be read. Both are stated on the page.

To record again:

```bash
pip install -r tools/requirements.txt
python tools/record_model.py
```

The scenes and captions follow the words "it", "trophy" and "suitcase", so a new sentence also
needs changes to the lessons.

## Where things live

| Folder | What it holds |
|---|---|
| `visualizer/src/lessons/` | One file per lesson: captions, side panel, camera and steps. Lesson 9's choices are in `methods.ts` |
| `visualizer/src/scene/` | The drawings. `parts.tsx` has one component for each picture (token, vector, weights, odds, attention) |
| `visualizer/src/show/` | The page that shows a student's own result, opened from a notebook |
| `visualizer/src/theme/` | Colours, sizes and durations |
| `visualizer/src/timeline/`, `ui/` | The player, adapted from AgentSwarmViz |
| `exercises/` | The Colab notebooks and the plain-text sources they are made from |
| `visualizer/src/data/` | The recorded model data, and small helpers that read it |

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
