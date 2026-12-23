import { inside, quoted } from '../data/more';
import { count, m, n, percent } from '../data/model';
import { cues, HALF, loopLabels, LoopScene, ODDS_Y } from '../scene/LoopScene';
import type { LessonScript, Vec3 } from './types';
import { view } from './views';

const { turns, shapes, answers, question } = inside;
const [cold, plain, hot] = shapes;
const all: Vec3[] = [[-HALF, 0, 0], [HALF, 0, 0], [0, ODDS_Y + 3.2, 0]];
const camera = view(0, 2.1, 20);
/** A key and a value in every block, for each set the heads share. */
const cachePerToken = 2 * m.blocks * m.keyValueHeads * m.headDim;

export const lesson5: LessonScript = {
  id: 'predicting-and-looping',
  title: 'Lesson 5: Predicting and looping',
  principle: 'The model only ever gives odds for one next token. Text comes from choosing one, adding it, and running again.',
  summary: 'Each run gave odds, one token was chosen and added, and the model ran again. How it is chosen is a setting outside the model.',
  duration: cues.end,
  forms: [
    { id: 'token', at: 0 },
    { id: 'weights', at: 0.6 },
    { id: 'odds', at: 1 },
    { id: 'focus', at: cues.pick + 3 },
    { id: 'vector', at: cues.cache + 0.4 },
  ],
  Scene: LoopScene,
  labels: loopLabels,
  steps: [
    {
      id: 'odds',
      at: cues.odds,
      caption: `One run of the model gives odds for every token in its vocabulary. These are the five likeliest to come next.`,
      camera,
      subjects: all,
      panel: {
        title: 'One run',
        rows: [['Input', `(1, ${n})`], ['Scores', `(1, ${n}, ${count(m.vocab)})`]],
        code: `scores = model(ids).logits[0, -1]\nodds = scores.softmax(-1)`,
        note: '"a blank" is the token "______", as in a fill-in-the-blank exercise.',
      },
    },
    {
      id: 'pick',
      at: cues.pick,
      caption: `The simplest choice is the likeliest token. "${turns[0].text.trim()}" is taken and added to the end of the text.`,
      camera,
      subjects: all,
      panel: {
        title: 'Greedy choice',
        rows: [['Chosen', turns[0].text.trim()], ['Odds', percent(turns[0].top[0].p)]],
        code: `next_id = scores.argmax()\nids = torch.cat(\n    [ids, next_id[None, None]], dim=1)`,
      },
    },
    {
      id: 'loop',
      at: cues.loop,
      caption: 'Now the longer text goes in and the model runs again. Every new token takes one more run.',
      notice: 'The odds are different each time, because the text is.',
      camera,
      subjects: all,
      panel: {
        title: 'The loop',
        rows: turns.map((x, i) => [`Run ${i + 1}`, `${quoted(x.text)} ${percent(x.top[0].p)}`] as const),
        code: `for _ in range(max_new_tokens):\n    scores = model(ids).logits[0, -1]\n    next_id = scores.argmax()\n    if next_id == tok.eos_token_id:\n        break\n    ids = torch.cat(\n        [ids, next_id[None, None]], dim=1)`,
        note: 'In the labels, ↵ is a line break inside a token.',
      },
    },
    {
      id: 'stop',
      at: cues.stop,
      caption: 'The loop ends at a special end token or a set limit. This base model carries on with new text, because continuing text is all it was trained to do.',
      camera,
      subjects: all,
      panel: {
        title: 'Base and Instruct',
        rows: [['Asked', question]],
        code: `# Qwen2.5-0.5B\n${wrap(answers.base.trim())}\n\n# Qwen2.5-0.5B-Instruct\n${wrap(answers.chat.trim())}`,
        note: 'Both have the same architecture. Instruct was fine-tuned on conversations, so it answers and then stops. The base reply was cut off at 24 tokens.',
      },
    },
    {
      id: 'temperature',
      at: cues.temperature,
      caption: 'Sampling picks at random, using the odds. Temperature reshapes them first: 0.5 favours the top tokens, and 1.5 evens them out.',
      notice: `At ${cold.temperature}, "big" rises to ${percent(cold.p[0])}. At ${hot.temperature}, it falls to ${percent(hot.p[0])}.`,
      camera,
      subjects: all,
      panel: {
        title: 'Temperature',
        rows: shapes.map((s) => [`"big" at ${s.temperature.toFixed(1)}`, percent(s.p[0])] as const),
        code: `odds = (scores / temperature)\\\n    .softmax(-1)\nnext_id = torch.multinomial(odds, 1)`,
      },
    },
    {
      id: 'cut',
      at: cues.cut,
      caption: `Top-p removes the long tail before sampling. At 0.8 it keeps the fewest tokens that add up to 80%, which here is ${plain.tokensFor80} of ${count(m.vocab)}.`,
      camera,
      subjects: all,
      panel: {
        title: 'Tokens kept at top-p 0.8',
        rows: shapes.map((s) => [`Temperature ${s.temperature.toFixed(1)}`, count(s.tokensFor80)] as const),
        code: `model.generate(ids,\n    do_sample=True,\n    temperature=1.0,\n    top_p=0.8, top_k=0)`,
      },
    },
    {
      id: 'cache',
      at: cues.cache,
      caption: 'Earlier tokens do not change, so their keys and values are stored. After the first run, only the newest token goes through the blocks.',
      notice: 'This store is the KV cache. It grows with every token.',
      camera,
      subjects: all,
      panel: {
        title: 'KV cache',
        rows: [['Numbers per token', count(cachePerToken)], ['At 2 bytes each', `${(cachePerToken * 2 / 1000).toFixed(1)} KB`], ['For 32,768 tokens', `${((cachePerToken * 2 * 32768) / 1e6).toFixed(0)} MB`]],
        code: `out = model(ids, use_cache=True)\nout = model(next_id[None, None],\n    past_key_values=out.past_key_values)`,
        note: `Per token: 2 lists (key and value) × ${m.blocks} blocks × ${m.keyValueHeads} sets × ${m.headDim} numbers.`,
      },
    },
  ],
};

/** Breaks a recorded reply into lines short enough for the panel. */
function wrap(text: string, width = 42): string {
  return text.split(' ').reduce((lines, word) => (lines[lines.length - 1].length + word.length + 1 > width ? [...lines, word] : [...lines.slice(0, -1), `${lines[lines.length - 1]} ${word}`.trim()]), ['']).join('\n');
}
