# Inside the model: design

**Status:** approved in conversation on 2026-12-23, for data scientists. Lessons 1 to 3 were built
first, so the look could be reviewed. All nine are now built.

## Intent

A 3D, animated module that takes data scientists inside a large language model, so they can see which
parts they could change when they fine-tune or augment one. It fills the gap the distillation course
names in its Foundations module ("This lesson left out how a transformer works inside").

## Goals

- Follow one sentence through one real model, Qwen2.5-0.5B (the model the distillation course uses).
- Show matrix shapes, parameter counts and short code beside the scene.
- End with students choosing a method for a goal, knowing which weights it moves.

Non-goals: training anything in the browser, running the model live, phone layouts.
Anti-goals: analogies, morals, invented numbers, game mechanics.

## Lessons

1. The whole model. A tower of 24 identical blocks; text goes in, next-token odds come out.
2. Tokens and embeddings. Picks up where VizEmbedding ends.
3. Attention. Words pull information from earlier words.
4. Inside a block. Attention, then feed-forward, each adding to a running stream.
5. Predicting and looping. One token at a time becomes text.
6. How training changes weights.
7. Fine-tuning. The same tower lit to show what moves in full fine-tuning, LoRA and a new output head.
8. Augmenting. Prompts, retrieval and tools change what goes in; the weights stay frozen.
9. Choose your change. Pick a goal and a method; see what lights up, how many weights train, and a
   rough memory estimate.

## Approaches

- **Sibling of AgentSwarmViz (picked).** React Three Fiber, steps with a play bar, legend and captions.
  Students already know the controls, and the player code can be reused.
- Hand-written ES modules with a CDN import map, like VizEmbedding. No build step, but no offline use
  and the player would be rewritten.
- 2D explorable pages, like harness-site. Good for text, but not the 3D look asked for.

## Constraints

- Works offline: a static build, no CDN, relative base path.
- Every number shown is recorded from the model or calculated from its shapes. Captions take numbers
  from the data file, never typed by hand.
- One concept, one encoding, in every lesson:

| Concept | Picture |
|---|---|
| Token | small tile with its text, blue |
| Vector | a row of bars, up for positive and down for negative, blue |
| Weights | solid grey slabs that do not change while the model runs |
| Attention | pink arcs, thicker for a larger share |
| Token in focus | yellow outline |
| Next-token odds | green bars |

  Amber is kept free for "weights that are training" in lessons 6, 7 and 9.
- The scene is a pure function of time, so play, seek and step back agree.
- Every step is on screen for at least 6 seconds, and long enough to read at 180 words a minute.
- Reduced motion shows each step's finished picture. Low-effects mode as in AgentSwarmViz.
- Desktop only: 1280, 1440 and 1920 px. No emoji. Never the word "beginner".
- Blocks and heads are numbered from 0, to match `model.model.layers[5]` in code.

## The sentence

"The trophy did not fit in the suitcase because it was too". Twelve tokens, each a whole word. The model's
top answer is "big" (25%). In block 5, head 4, "it" gives "trophy" 81% of its attention.

## Left to the builder

Camera views, timings, exact copy, and the shape of the scene inside the encodings above.
