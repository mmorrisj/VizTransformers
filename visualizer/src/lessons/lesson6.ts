import { update } from '../data/more';
import { count, m, millions, percent } from '../data/model';
import { ANSWER, cues, gigabytes, MEMORY, ODDS, PATCH, SPILL, TARGET, TOWER_X, trainLabels, TrainScene } from '../scene/TrainScene';
import { MINI, MINI_TOP } from '../scene/MiniTower';
import type { LessonScript, Vec3 } from './types';
import { frontView, view } from './views';

const { steps: runs, gradients, others, tooLarge } = update;
const last = runs.length - 1;
const target = update.target.trim();
const p = (step: number) => runs[step].p[TARGET];
const main = view(0.5, 4, 20.5);
const everything: Vec3[] = [[TOWER_X - MINI.width / 2, -0.2, 1], [TOWER_X, MINI_TOP, 0], [ODDS.x + 2.6, ODDS.y - 0.8, 0], [ODDS.x, ODDS.y + ODDS.full, 0]];
const spillEdges: Vec3[] = [[SPILL.x - SPILL.pitch - 2.2, SPILL.y - 3.1, 0], [SPILL.x + SPILL.pitch + 2.2, SPILL.y + SPILL.full + 0.5, 0]];
const [box, coffee, france] = others;
const tiny = update.patch.weights[0];

export const lesson6: LessonScript = {
  id: 'how-training-changes-weights',
  title: 'Lesson 6: How training changes weights',
  principle: 'Training compares a prediction with the known next token, then changes every weight slightly to make that token likelier.',
  summary: `${last} steps on one example took "${target}" from ${percent(p(0), 1)} to ${percent(p(last))}. Every weight moved a little, and answers to other prompts moved too.`,
  duration: cues.end,
  forms: [
    { id: 'token', at: 0 },
    { id: 'weights', at: 1.2 },
    { id: 'focus', at: 3 },
    { id: 'odds', at: cues.loss + 0.6 },
    { id: 'training', at: cues.backward + 1 },
  ],
  Scene: TrainScene,
  labels: trainLabels,
  steps: [
    {
      id: 'example',
      at: cues.example,
      caption: `A training example is text where the next token is already known. Suppose we want this sentence to end in "${target}".`,
      camera: main,
      subjects: [...everything, [ANSWER.x + 0.8, ANSWER.y, 1]],
      panel: {
        title: 'One example',
        rows: [['Input', '12 tokens'], ['Known next token', target]],
        code: `target = tok(" ${target}").input_ids`,
        note: `Usually every token in a text is a target for the ones before it, so a text of 1,000 tokens gives 999 targets. This lesson uses only the last one.`,
      },
    },
    {
      id: 'loss',
      at: cues.loss,
      caption: `The model runs as usual and gives "${target}" ${percent(p(0), 1)}. The loss is a single number for how far off that is, here ${runs[0].loss.toFixed(1)}.`,
      notice: 'The loss would be 0 if the known token had odds of 100%.',
      camera: main,
      subjects: everything,
      panel: {
        title: 'The loss',
        rows: [[`Odds of "${target}"`, percent(p(0), 2)], ['Loss', runs[0].loss.toFixed(3)]],
        code: `scores = model(ids).logits[0, -1:]\nloss = F.cross_entropy(scores, target)\n# the same as -log(odds of target)`,
      },
    },
    {
      id: 'backward',
      at: cues.backward,
      caption: `The backward pass goes down through the model from the loss. It works out a gradient for each weight: which way to move it, and how strongly it affects the loss.`,
      notice: 'Amber marks weights that are being trained.',
      camera: main,
      subjects: everything,
      panel: {
        title: 'Size of the gradient',
        rows: [...[23, 21, 12, 5, 2].map((b) => [`Block ${b}`, gradients.blocks[b].toFixed(0)] as const), ['Embedding table', gradients.embedding.toFixed(0)]],
        code: `loss.backward()\nweight.grad.shape == weight.shape`,
        note: `There is one gradient for each of the ${millions(m.params.total, 0)} weights. The rows show the combined length for a whole block.`,
      },
    },
    {
      id: 'nudge',
      at: cues.nudge,
      caption: 'Each weight then moves a small distance against its gradient. The learning rate sets how far.',
      notice: `The changes are far smaller than the weights. The first weight here is ${tiny.toFixed(3)} and moves by ${Math.abs(update.patch.change[0]).toFixed(8)}.`,
      camera: frontView(PATCH.x, -0.1, 14),
      subjects: [[PATCH.x - PATCH.width / 2, PATCH.weights + 1, 0], [PATCH.x + PATCH.width / 2, PATCH.change - 1.4, 0]],
      panel: {
        title: 'One step',
        rows: [['Learning rate', '0.000002'], ['Weights moved', count(m.params.total)]],
        code: `with torch.no_grad():\n    for w in model.parameters():\n        w -= lr * w.grad`,
        note: `These are the first ${update.patch.weights.length} weights in row ${update.patch.row} of block ${update.block}'s down_proj. This is plain gradient descent. Most fine-tuning uses AdamW, which adjusts the distance for each weight.`,
      },
    },
    {
      id: 'repeat',
      at: cues.repeat,
      caption: `The same three parts repeat: run, backward pass, small change. After ${last} steps, "${target}" has gone from ${percent(p(0), 1)} to ${percent(p(last))}.`,
      camera: main,
      subjects: everything,
      panel: {
        title: `Odds of "${target}"`,
        rows: runs.map((s, i) => [i ? `After step ${i}` : 'Before', percent(s.p[TARGET], 1)] as const),
        code: `for step in range(${last}):\n    loss = compute_loss(model)\n    model.zero_grad()\n    loss.backward()\n    update(model, lr)`,
      },
    },
    {
      id: 'spill',
      at: cues.spill,
      caption: `No other prompt was trained on, but all of them share the same weights. A similar sentence now also ends in "${box.word}", and "${coffee.word}" has become less likely after "The coffee was too".`,
      camera: frontView(SPILL.x, 0.8, 18),
      subjects: spillEdges,
      panel: {
        title: 'Prompts never trained on',
        rows: others.map((o) => [o.word, `${percent(o.before)} to ${percent(o.after)}`] as const),
        note: 'This is why fine-tuning is checked on examples that were held out, and on ordinary text as well as the new task.',
      },
    },
    {
      id: 'too-large',
      at: cues.tooLarge,
      caption: `With a learning rate ${count(Math.round(tooLarge.rate / update.rate))} times larger, one step takes "${target}" to 100%. It also ruins the other answers: "Paris" drops to ${percent(tooLarge.others[2])}.`,
      camera: frontView(SPILL.x, 0.8, 18),
      subjects: spillEdges,
      panel: {
        title: 'One step at 0.001',
        rows: [[box.word, `${percent(box.before)} to ${percent(tooLarge.others[0])}`], [coffee.word, `${percent(coffee.before)} to ${percent(tooLarge.others[1])}`], [france.word, `${percent(france.before)} to ${percent(tooLarge.others[2])}`]],
        note: 'A rate that is right for one method can be far too large for another. LoRA and new heads are usually trained at higher rates than full fine-tuning.',
      },
    },
    {
      id: 'memory',
      at: cues.memory,
      caption: `Training keeps extra numbers in memory for each weight that trains. With AdamW there are four per weight, so ${gigabytes.toFixed(1)} GB of weights needs ${(gigabytes * 4).toFixed(1)} GB.`,
      camera: view(MEMORY.x, 1.1, 15),
      subjects: [[MEMORY.x - 5, -0.4, 0], [MEMORY.x + 5, MEMORY.height + 0.5, 0]],
      panel: {
        title: 'Bytes for each trained weight',
        rows: [['Weight', '4'], ['Gradient', '4'], ['AdamW averages', '8'], ['Together', '16']],
        code: `optimizer = torch.optim.AdamW(\n    model.parameters(), lr=2e-5)`,
        note: 'This is for 32-bit numbers. The values passing through the model need memory too, and that part depends on the batch size and text length.',
      },
    },
  ],
};
