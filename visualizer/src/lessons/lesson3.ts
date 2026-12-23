import { attentionWeights, count, data, focus, m, n, percent, words } from '../data/model';
import { AttentionScene, attentionLabels, cues, GRID, MATRIX, QUERY_Y, REACH, STREAM_Y } from '../scene/AttentionScene';
import type { LessonScript, Panel, Vec3 } from './types';
import { frontView, view } from './views';

const [main, second, third] = data.heads;
const at = (word: string) => words.indexOf(word);
const shareOf = (head: (typeof data.heads)[number], word: string) => percent(head.weights[focus][at(word)]);
const row: Vec3[] = [[-REACH, 0, 0], [REACH, 0, 0]];
const wide = view(0, 1, 17);
const lora = 8;
/** LoRA adds an A matrix (rank x in) and a B matrix (out x rank) beside each frozen matrix. */
const loraWeights = m.blocks * Object.values(attentionWeights).reduce((sum, w) => sum + lora * (w.rows + w.columns), 0);
const perBlock = m.params.attention / m.blocks;

/** Shown for both steps that compare heads. */
const headsPanel: Panel = {
  title: '"it" in three heads',
  rows: data.heads.map((h) => {
    const top = h.weights[focus].indexOf(Math.max(...h.weights[focus]));
    return [`Head ${h.head}`, `${words[top]} ${percent(h.weights[focus][top])}`] as const;
  }),
  note: `The model has ${m.blocks} × ${m.heads} = ${m.blocks * m.heads} heads, and nobody assigns them jobs. Resting on the first token is common in language models and is known as an attention sink.`,
};

export const lesson3: LessonScript = {
  id: 'attention',
  title: 'Lesson 3: Attention',
  principle: 'Attention lets each token take information from the tokens before it, in shares the model works out.',
  summary: `In block ${main.block}, head ${main.head}, "it" gave "trophy" ${shareOf(main, 'trophy')} of its attention. Four weight matrices in each block decide those shares.`,
  duration: cues.end,
  forms: [
    { id: 'token', at: 0 },
    { id: 'focus', at: 2 },
    { id: 'vector', at: cues.row + 4.5 },
    { id: 'attention', at: cues.shares + 0.8 },
    { id: 'weights', at: cues.matrices },
  ],
  Scene: AttentionScene,
  labels: attentionLabels,
  steps: [
    {
      id: 'row',
      at: cues.row,
      caption: 'Attention is the one place where a token\'s vector can take in information from other tokens. Follow "it" through one attention layer.',
      camera: wide,
      subjects: [...row, [0, STREAM_Y - 0.5, 0]],
      panel: {
        title: `Block ${main.block}, attention`,
        rows: [['Tokens', `${n}`], ['Heads in this block', `${m.heads}`], ['Numbers per head', `${m.headDim}`]],
        code: `attn = model.model.layers[${main.block}].self_attn`,
        note: `The next steps show head ${main.head} of ${m.heads}. Heads are numbered from 0. Vectors show their first ${data.shown} numbers.`,
      },
    },
    {
      id: 'query-key',
      at: cues.queryKey,
      caption: 'The vector for "it" is multiplied by a weight matrix to make a query. Each token it can look at makes a key in the same way.',
      camera: wide,
      subjects: [...row, [0, QUERY_Y + 0.5, 0], [0, STREAM_Y - 0.5, 0]],
      panel: {
        title: 'Queries and keys',
        rows: [['q_proj', `(${attentionWeights.q_proj.rows}, ${m.width})`], ['k_proj', `(${attentionWeights.k_proj.rows}, ${m.width})`], ['One query, one head', `(${m.headDim},)`], ['One key, one head', `(${m.headDim},)`]],
        code: `q = attn.q_proj(x)  # split into ${m.heads}\nk = attn.k_proj(x)  # split into ${m.keyValueHeads}`,
        note: `This model has ${m.heads} sets of queries but only ${m.keyValueHeads} sets of keys, shared between them. That is called grouped-query attention. Token positions are also worked into both, by rotating them.`,
      },
    },
    {
      id: 'scores',
      at: cues.scores,
      caption: 'The query is compared with every key: multiply the two lists number by number, then add up. A higher score means a better match.',
      notice: `"trophy" scores ${main.scores[at('trophy')].toFixed(1)}, the highest in the row.`,
      camera: wide,
      subjects: [...row, [0, QUERY_Y + 0.5, 0]],
      panel: {
        title: 'Scores',
        rows: main.scores.map((s, i) => [words[i], s.toFixed(2)] as const),
        code: `scores = q @ k.T / ${m.headDim} ** 0.5`,
      },
    },
    {
      id: 'shares',
      at: cues.shares,
      caption: `Softmax turns the scores into shares that add up to 100%. "trophy" gets ${shareOf(main, 'trophy')}, and "suitcase" only ${shareOf(main, 'suitcase')}.`,
      notice: 'A thicker arc is a larger share. This head has linked "it" to the trophy.',
      camera: wide,
      subjects: [...row, [0, STREAM_Y - 0.5, 0]],
      panel: {
        title: 'Shares',
        rows: main.weights[focus].slice(0, focus + 1).map((s, i) => [words[i], percent(s, 1)] as const),
        code: `shares = scores.softmax(-1)`,
      },
    },
    {
      id: 'values',
      at: cues.values,
      caption: 'Each token also makes a value, the information it passes on. The values are mixed in those shares, and the result is added to the vector for "it".',
      notice: 'The bars for "it" shift. The vector keeps what it had and gains something from the others.',
      camera: wide,
      subjects: [...row, [0, STREAM_Y - 0.5, 0]],
      panel: {
        title: 'Values',
        rows: [['v_proj', `(${attentionWeights.v_proj.rows}, ${m.width})`], ['o_proj', `(${m.width}, ${attentionWeights.o_proj.columns})`]],
        code: `v = attn.v_proj(x)\nmixed = shares @ v\nx = x + attn.o_proj(mixed)`,
        note: `The final bars include what all ${m.heads} heads added, because o_proj combines them in one step.`,
      },
    },
    {
      id: 'mask',
      at: cues.mask,
      caption: 'Every token does this at the same time. Each row shows where one token looks, and no token can look at the ones after it.',
      notice: 'The empty half is the tokens that come later. The outlined row is "it".',
      camera: frontView(GRID.x - 0.5, 0, 12.5),
      subjects: [[GRID.x - 3.6, GRID.top, 0], [GRID.x + 3, GRID.top - (n - 1) * GRID.cell, 0]],
      panel: {
        title: 'The whole table',
        rows: [['Shares, one head', `(${n}, ${n})`], ['Shares, one block', `(${m.heads}, ${n}, ${n})`]],
        code: `out = model(ids,\n    output_attentions=True)\nout.attentions[${main.block}][0, ${main.head}]`,
        note: 'Columns are the same tokens in the same order, left to right. A brighter cell is a larger share. To get this output, load the model with attn_implementation="eager".',
      },
    },
    {
      id: 'heads',
      at: cues.heads,
      caption: `That was one head of ${m.heads} in this block. Head ${second.head} looks elsewhere: it gives "suitcase" the largest share, ${shareOf(second, 'suitcase')}.`,
      camera: wide,
      subjects: row,
      panel: headsPanel,
    },
    {
      id: 'head-zero',
      at: cues.headZero,
      caption: `Head ${third.head} gives almost everything, ${shareOf(third, 'The')}, to the first token. No single head tells the whole story, so the block combines all ${m.heads}.`,
      camera: wide,
      subjects: row,
      panel: headsPanel,
    },
    {
      id: 'matrices',
      at: cues.matrices,
      caption: `Four weight matrices in each block do all of this. LoRA is most often attached here: it leaves them frozen and trains small matrices beside them.`,
      notice: 'The slabs are drawn to scale. Keys and values are narrow because heads share them.',
      camera: frontView(0, 0.4, 17.5),
      subjects: [[MATRIX.xs[0] - 1.3, MATRIX.y + 1.3, 0], [MATRIX.xs[3] + 1.3, MATRIX.y - 1.8, 0]],
      panel: {
        title: 'What LoRA attaches to',
        rows: [['Attention, one block', count(perBlock)], ['Attention, all blocks', count(m.params.attention)], [`LoRA at rank ${lora}`, count(loraWeights)], ['Share of the model', percent(loraWeights / m.params.total, 2)]],
        code: `LoraConfig(\n    r=${lora},\n    target_modules=[\n        "q_proj", "k_proj",\n        "v_proj", "o_proj"])`,
      },
    },
  ],
};
