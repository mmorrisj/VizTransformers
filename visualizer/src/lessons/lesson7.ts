import { finalScore, prompting, RANK, runs, teams } from '../data/more';
import { count, m, percent } from '../data/model';
import { MINI, MINI_TOP } from '../scene/MiniTower';
import { BESIDE, COMPARE, cues, FRAME, GRID, TOWER_X, TuneScene, tuneLabels } from '../scene/TuneScene';
import type { LessonScript, Vec3 } from './types';
import { frontView, view } from './views';

const score = (run: (typeof runs)[keyof typeof runs]) => `${finalScore(run).right} of ${finalScore(run).of}`;
const main = view(0.2, 4, 20.5);
const everything: Vec3[] = [[TOWER_X - MINI.width / 2 - 0.3, -0.4, 1], [TOWER_X, MINI_TOP + 1, 0], [GRID.x + 1.2, GRID.y - 1.9, 0], [GRID.x + 1.2, GRID.y + 3.8, 0]];
const oneMatrix = RANK * (m.width + m.width);
const megabytes = (weights: number) => weights * 4 < 1e6 ? `${((weights * 4) / 1e3).toFixed(0)} KB` : `${((weights * 4) / 1e6).toLocaleString('en-US', { maximumFractionDigits: 1 })} MB`;
const steps = runs.lora.loss.length;

export const lesson7: LessonScript = {
  id: 'fine-tuning',
  title: 'Lesson 7: Fine-tuning',
  principle: 'Full fine-tuning, LoRA and a new output head train different parts of the model. Here is the same task taught all three ways.',
  summary: `All three ways learned to sort the tickets. They trained ${count(runs.full.weights)}, ${count(runs.lora.weights)} and ${count(runs.head.weights)} weights to do it.`,
  duration: cues.end,
  forms: [
    { id: 'weights', at: 0.4 },
    { id: 'token', at: 1 },
    { id: 'score', at: 5 },
    { id: 'training', at: cues.full + 0.8 },
  ],
  Scene: TuneScene,
  labels: tuneLabels,
  steps: [
    {
      id: 'task',
      at: cues.task,
      caption: `The task is to sort support tickets into four teams. There are ${finalScore(runs.full).of} tickets to train on and ${finalScore(runs.full).of} held out, and before training the model gets none of those right.`,
      camera: main,
      subjects: everything,
      panel: {
        title: 'The task',
        rows: teams.map((x) => [x, '10 to train, 10 held out'] as const),
        code: `Ticket: ${prompting.example.ticket.replace(' is not', '\n  is not')}\nTeam: ${prompting.example.team}`,
        note: 'The tickets are invented and in tools/data/tickets.json. A right answer means the correct team is the likeliest next token.',
      },
    },
    {
      id: 'full',
      at: cues.full,
      caption: `Full fine-tuning trains every weight. After ${steps} steps, ${score(runs.full)} held-out tickets are right.`,
      notice: `The amber slabs are all ${count(runs.full.weights)} weights.`,
      camera: main,
      subjects: everything,
      panel: {
        title: 'Full fine-tuning',
        rows: [['Weights trained', count(runs.full.weights)], ['Learning rate', '0.00002'], ['Tickets per step', '8']],
        code: `optimizer = torch.optim.AdamW(\n    model.parameters(), lr=2e-5)`,
      },
    },
    {
      id: 'lora',
      at: cues.lora,
      caption: `LoRA freezes the model and trains small matrices placed beside its attention layers. After the same ${steps} steps, ${score(runs.lora)} are right.`,
      notice: `The slabs are grey again. Only ${percent(runs.lora.weights / m.params.total, 2)} as many weights train.`,
      camera: main,
      subjects: everything,
      panel: {
        title: `LoRA, rank ${RANK}`,
        rows: [['Weights trained', count(runs.lora.weights)], ['Learning rate', '0.0005'], ['Scale (alpha / rank)', `16 / ${RANK}`]],
        code: `from peft import LoraConfig\nfrom peft import get_peft_model\n\nconfig = LoraConfig(\n    r=${RANK}, lora_alpha=16,\n    target_modules=[\n        "q_proj", "k_proj",\n        "v_proj", "o_proj"])\nmodel = get_peft_model(model, config)`,
        note: 'The small amber blocks are drawn larger than scale, so they can be seen.',
      },
    },
    {
      id: 'matrices',
      at: cues.matrices,
      caption: `This is one attention matrix with its LoRA pair, to scale. A narrows ${m.width} numbers to ${RANK}, B widens them again, and the result is added to what the frozen matrix gives.`,
      camera: frontView(BESIDE.x + 0.5, -0.2, 15),
      subjects: [[FRAME.w - BESIDE.side / 2, -BESIDE.side / 2 - 0.5, 0], [FRAME.a + BESIDE.side / 2, BESIDE.side / 2, 0]],
      panel: {
        title: 'Beside q_proj',
        rows: [['Frozen W', count(m.width * m.width)], ['A and B', count(oneMatrix)], ['B at the start', 'all zeros']],
        code: `y = W @ x + (alpha / r) * B @ (A @ x)\n\n# after training, fold them in:\nmodel = model.merge_and_unload()`,
        note: 'With B at zero, the first run gives exactly what the original model gave. Folding in adds B × A to W, so the finished model has no extra parts.',
      },
    },
    {
      id: 'head',
      at: cues.head,
      caption: `For fixed labels, the last layer can be swapped for a small one with a score for each team. Training only that gets ${score(runs.head)} right.`,
      notice: 'The new model can only choose a team. It no longer writes text.',
      camera: main,
      subjects: everything,
      panel: {
        title: 'A new output head',
        rows: [['Weights trained', count(runs.head.weights)], ['Shape', `(${teams.length}, ${m.width}) and ${teams.length} biases`], ['Steps', `${runs.head.loss.length}`]],
        code: `head = torch.nn.Linear(${m.width}, ${teams.length})\nh = model.model(ids)\\\n    .last_hidden_state[:, -1]\nteam = head(h).argmax(-1)`,
        note: 'The model is frozen, so each ticket goes through it once and its vector can be reused at every step.',
      },
    },
    {
      id: 'compare',
      at: cues.compare,
      caption: 'On this small task the three end close together. They differ more in what has to be trained and stored, and in how they affect other text.',
      notice: `With ${finalScore(runs.full).of} tickets and one run each, a gap of two or three could be chance.`,
      camera: frontView(COMPARE.x, 1.1, 16),
      subjects: [[COMPARE.x - COMPARE.pitch - 0.9, COMPARE.y - 1.4, 0], [COMPARE.x + COMPARE.pitch + 0.9, COMPARE.y + 3.9, 0]],
      panel: {
        title: 'What you keep',
        rows: [
          ['Full, file size', megabytes(runs.full.weights)],
          ['LoRA, file size', megabytes(runs.lora.weights)],
          ['Head, file size', megabytes(runs.head.weights)],
          ['Loss on other text, before', runs.full.general[0].toFixed(2)],
          ['after full', runs.full.general[1].toFixed(2)],
          ['after LoRA', runs.lora.general[1].toFixed(2)],
          ['after head', runs.head.general[1].toFixed(2)],
        ],
        note: 'Other text is three everyday sentences, and lower is better. Both full fine-tuning and LoRA made the model a little worse at them. The head leaves the model as it was.',
      },
    },
  ],
};
