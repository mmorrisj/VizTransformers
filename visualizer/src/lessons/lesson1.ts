import { count, data, m, millions, n, percent } from '../data/model';
import { cues, FRONT, ODDS_Y, stacks, TOP, towerLabels, TowerScene } from '../scene/TowerScene';
import { sizes } from '../theme';
import type { LessonScript, Vec3 } from './types';
import { view } from './views';

const half = sizes.tower.width / 2;
const [first, second] = data.next;
const near = view(0, 0.6, 14.5);
const whole = view(0, 4.6, 19.5);
/** The lower corners of the token row, which stands in front of the tower. */
const tokens: Vec3[] = [[-half, -0.35, FRONT], [half, -0.35, FRONT]];
const everything: Vec3[] = [...tokens, [-half, TOP, 0], [half, TOP, 0]];
const feedForward = stacks.find((s) => s.id === 'feedForward')!;

export const lesson1: LessonScript = {
  id: 'the-whole-model',
  title: 'Lesson 1: The whole model',
  principle: 'Text goes in, vectors climb through a stack of identical blocks, and odds for the next token come out.',
  summary: `${n} tokens became vectors, ${m.blocks} blocks adjusted them, and the last one was turned into odds for the next token. The weights did not change.`,
  duration: cues.end,
  forms: [
    { id: 'token', at: 0 },
    { id: 'weights', at: cues.embed },
    { id: 'vector', at: cues.embed + 2.5 },
    { id: 'odds', at: cues.odds + 0.8 },
  ],
  Scene: TowerScene,
  labels: towerLabels,
  steps: [
    {
      id: 'sentence',
      at: cues.sentence,
      caption: `${n} tokens go into ${m.name}, a small language model. Its job is to say which token is likely to come next.`,
      camera: near,
      subjects: [[-half, 0, 0], [half, 0, 0]],
      panel: {
        title: 'Load the same model',
        rows: [['Weights', count(m.params.total)], ['Blocks', `${m.blocks}`], ['Vector width', `${m.width}`]],
        code: `name = "${m.repo}"\ntok = AutoTokenizer.from_pretrained(name)\nmodel = AutoModelForCausalLM\\\n    .from_pretrained(name)\n\nids = tok(text, return_tensors="pt")\\\n    .input_ids\nids.shape  # (1, ${n})`,
      },
    },
    {
      id: 'embed',
      at: cues.embed,
      caption: `The model works on numbers, so each token is swapped for a vector: a list of ${m.width} numbers looked up in a table.`,
      notice: 'The grey slab is weights. The blue bars are data passing through.',
      camera: near,
      subjects: [[-half, 0, 0], [half, 1.2, 0]],
      panel: {
        title: 'Tokens to vectors',
        rows: [['ids', `(1, ${n})`], ['embed_tokens', `(${count(m.vocab)}, ${m.width})`], ['Result', `(1, ${n}, ${m.width})`]],
        code: `x = model.model.embed_tokens(ids)`,
        note: `Each small group of bars shows the first ${data.climb[0][0].length} of a vector's ${m.width} numbers, scaled to fit.`,
      },
    },
    {
      id: 'blocks',
      at: cues.blocks,
      caption: `Above the table stand ${m.blocks} blocks. They all have the same parts in the same shapes, but each has its own weights.`,
      camera: whole,
      subjects: everything,
      panel: {
        title: 'One block',
        rows: [
          ['Attention', count(m.params.attention / m.blocks)],
          ['Feed-forward', count(m.params.feedForward / m.blocks)],
          ['Blocks', `${m.blocks}`],
        ],
        code: `len(model.model.layers)  # ${m.blocks}\nmodel.model.layers[0]\n# self_attn, mlp and two layer norms`,
        note: 'Blocks are numbered from 0, as they are in the code.',
      },
    },
    {
      id: 'climb',
      at: cues.climb,
      caption: 'The vectors pass through the blocks one at a time. Each block adjusts every vector and hands it to the next.',
      notice: 'The bars change shape as they climb. The slabs only light up while they are in use.',
      camera: whole,
      subjects: everything,
      panel: {
        title: 'Through the blocks',
        rows: [['Into each block', `(1, ${n}, ${m.width})`], ['Out of each block', `(1, ${n}, ${m.width})`]],
        code: `for block in model.model.layers:\n    x = block(x, ...)`,
        note: 'The shape never changes, which is why blocks can be stacked. These are the recorded values after each block.',
      },
    },
    {
      id: 'odds',
      at: cues.odds,
      caption: `The last token's vector is compared with every row of the table. The scores become odds for every possible next token.`,
      notice: `"${first.text.trim()}" gets ${percent(first.p)} and "${second.text.trim()}" is close behind with ${percent(second.p)}.`,
      camera: view(0.2, 5.4, 22.5),
      subjects: [...everything, [half, ODDS_Y + first.p * sizes.odds.full, 0]],
      panel: {
        title: 'Vectors to odds',
        rows: [['x[:, -1]', `(1, ${m.width})`], ['lm_head', `(${count(m.vocab)}, ${m.width})`], ['Scores', `(1, ${count(m.vocab)})`]],
        code: `x = model.model.norm(x)\nscores = model.lm_head(x[:, -1])\nodds = scores.softmax(-1)\nodds.topk(5)`,
        note: 'In this model lm_head is the embedding table used a second time, so it adds no weights. Many larger models keep a separate one.',
      },
    },
    {
      id: 'weights',
      at: cues.weights,
      caption: `Here are the same ${millions(m.params.total, 0)} weights, sorted by what they do. The feed-forward layers hold ${percent(feedForward.share)} of them.`,
      camera: view(0, 3.6, 16.5),
      subjects: [[-4.7, 0.9, 0], [4.7, 0.9, 0], [3.6, 0.9 + feedForward.height + 0.4, 0]],
      panel: {
        title: 'Where the weights are',
        rows: [
          ['Embedding table', count(m.params.embedding)],
          ['Attention', count(m.params.attention)],
          ['Feed-forward', count(m.params.feedForward)],
          ['Norms (not drawn)', count(m.params.norms)],
          ['Total', count(m.params.total)],
        ],
        code: `sum(p.numel()\n    for p in model.parameters())`,
      },
    },
    {
      id: 'fixed',
      at: cues.again,
      caption: 'Running the model changes the vectors and never the weights. The same slabs are used for every sentence.',
      notice: 'Fine-tuning changes the grey slabs. Prompts and retrieval change the blue tokens.',
      camera: whole,
      subjects: everything,
      panel: {
        title: 'Two places to make a change',
        rows: [['Fine-tuning, LoRA', 'weights'], ['Prompts, retrieval, tools', 'tokens']],
        code: `with torch.no_grad():\n    model(ids)  # reads weights only`,
      },
    },
  ],
};
