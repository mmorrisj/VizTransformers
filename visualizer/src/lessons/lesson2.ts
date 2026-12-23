import { count, data, focus, m, n, percent, words } from '../data/model';
import { cues, embeddingLabels, EmbeddingScene, mapTiles, OUT, STACK, table } from '../scene/EmbeddingScene';
import type { LessonScript, Vec3 } from './types';
import { frontView, view } from './views';

const row: Vec3[] = [[-5.1, 0, 0], [5.1, 0, 0]];
const near = view(0, -0.3, 14);
const withTable = view(0, -2.8, 15.5);
const trophy = data.tokens[words.indexOf('trophy')];
const it = data.tokens[focus];
const long = data.splits.find((s) => s.pieces.length === 3)!;
const bag = data.similar.find((s) => s.text === ' suitcase')!;
const plural = data.similar.find((s) => s.text === ' trophies')!;

export const lesson2: LessonScript = {
  id: 'tokens-and-embeddings',
  title: 'Lesson 2: Tokens and embeddings',
  principle: 'Text is cut into tokens, and each token picks one row of numbers out of a large table.',
  summary: `The text became ${n} token ids, and each id picked out one row of the embedding table. The result is a ${n} × ${m.width} matrix, ready for block 0.`,
  duration: cues.end,
  forms: [
    { id: 'token', at: 0 },
    { id: 'weights', at: cues.table },
    { id: 'vector', at: cues.rowOut + 0.6 },
    { id: 'focus', at: cues.rowOut },
  ],
  Scene: EmbeddingScene,
  labels: embeddingLabels,
  steps: [
    {
      id: 'split',
      at: cues.split,
      caption: 'The model does not receive letters or words. A tokenizer first cuts the text into tokens from a fixed list.',
      camera: near,
      subjects: row,
      panel: {
        title: 'The tokenizer',
        rows: [['Characters', `${data.sentence.length}`], ['Tokens', `${n}`]],
        code: `tok.tokenize(text)`,
        note: 'Here every word is one token. The space before a word is part of its token; the tiles leave it out.',
      },
    },
    {
      id: 'pieces',
      at: cues.pieces,
      caption: `Common words get a token of their own. Rarer ones are built from pieces: "${long.word.trim()}" takes ${long.pieces.length}.`,
      camera: view(-0.8, -1.8, 13),
      subjects: [[-3, 0, 0], [3, -3.8, 0]],
      panel: {
        title: 'Words that split',
        rows: data.splits.map((s) => [s.word.trim(), s.pieces.map((p) => p.trim()).join(' | ')] as const),
        code: `tok.tokenize("${long.word}")`,
        note: 'Jargon that splits into many pieces uses more of the context window. It is worth checking your own domain terms.',
      },
    },
    {
      id: 'ids',
      at: cues.ids,
      caption: `Each token has an id, its position in the vocabulary. "trophy" is number ${count(trophy.id)} of ${count(m.vocab)}.`,
      camera: near,
      subjects: row,
      panel: {
        title: 'Token ids',
        rows: [['ids', `(1, ${n})`], ['Ids in use', count(m.tokensInUse)], ['Table rows', count(m.vocab)]],
        code: `ids = tok(text, return_tensors="pt")\\\n    .input_ids`,
        note: `The table has ${count(m.vocab - m.tokensInUse)} more rows than the tokenizer uses. New tokens can take those rows before the table has to grow.`,
      },
    },
    {
      id: 'table',
      at: cues.table,
      caption: `The id is a row number in the embedding table. The table has ${count(m.vocab)} rows, and each row holds ${m.width} learned numbers.`,
      notice: 'Each line marks the true position of a row. Most are near the top, where the most frequent pieces of text are numbered.',
      camera: withTable,
      subjects: [...row, [-table.width / 2, table.top - table.height, table.z], [table.width / 2, table.top - table.height, table.z]],
      panel: {
        title: 'The embedding table',
        rows: [['Shape', `(${count(m.vocab)}, ${m.width})`], ['Weights', count(m.params.embedding)], ['Share of the model', percent(m.params.embedding / m.params.total)]],
        code: `E = model.model.embed_tokens.weight\nE.shape`,
      },
    },
    {
      id: 'row',
      at: cues.rowOut,
      caption: `Row ${count(trophy.id)} is copied out. These numbers are the vector for "trophy", and all of them were set by training.`,
      camera: view(0, -2.4, 14),
      subjects: [...row, [-OUT.width / 2, OUT.y - 0.7, OUT.z], [OUT.width / 2, OUT.y, OUT.z]],
      panel: {
        title: 'One row, one vector',
        rows: [['Vector', `(${m.width},)`], ['First three numbers', trophy.vector.slice(0, 3).map((v) => v.toFixed(3)).join(', ')]],
        code: `E[${trophy.id}]\n# the same as\nmodel.model.embed_tokens(\n    torch.tensor(${trophy.id}))`,
        note: `The picture shows the first ${data.shown} of the ${m.width} numbers. The tallest bar is ${Math.max(...trophy.vector.map(Math.abs)).toFixed(3)}.`,
      },
    },
    {
      id: 'map',
      at: cues.map,
      caption: 'Words used in similar ways end up with similar rows. Squeezed into three dimensions, prizes, bags, sizes and pronouns form separate groups.',
      camera: frontView(25.8, -0.9, 17),
      subjects: mapTiles.map((p): Vec3 => [p.x, p.y, p.z]),
      panel: {
        title: 'Similarity to "trophy"',
        rows: data.similar.map((s) => [s.text.trim(), s.cosine.toFixed(2)] as const),
        code: `cosine = torch.nn.functional\\\n    .cosine_similarity\ncosine(E[a], E[b], dim=-1)`,
        note: `Cosine similarity over all ${m.width} numbers: "${plural.text.trim()}" scores ${plural.cosine.toFixed(2)} and "${bag.text.trim()}" ${bag.cosine.toFixed(2)}. The picture is a PCA projection that keeps ${percent(data.map.kept)} of the variation among these words, with tiles nudged apart so they can be read.`,
      },
    },
    {
      id: 'same',
      at: cues.same,
      caption: 'The row does not depend on the sentence. "it" gets the same vector here, where it means the trophy, as in a sentence about a book.',
      notice: 'So far, nothing in the vector for "it" says what it refers to.',
      camera: view(0, -1.7, 14.5),
      subjects: [[-5.1, 0, 0], [5.1, -3.8, 0]],
      panel: {
        title: 'No context yet',
        rows: [['"it" in this sentence', `row ${it.id}`], ['"it" in the other', `row ${it.id}`]],
        code: `a = tok(first).input_ids[${focus}]\nb = tok(second).input_ids[-1]\na == b  # True`,
      },
    },
    {
      id: 'matrix',
      at: cues.matrix,
      caption: `Together the ${n} rows form one matrix, ${n} tokens by ${m.width} numbers. That matrix is all that block 0 receives.`,
      camera: view(-0.3, -2.7, 14.5),
      subjects: [...row, [-STACK.width / 2 - 0.4, STACK.slab, 0], [STACK.width / 2 + 0.4, STACK.slab, 0]],
      panel: {
        title: 'What block 0 receives',
        rows: [['x', `(1, ${n}, ${m.width})`]],
        code: `x = model.model.embed_tokens(ids)\n\n# to add tokens of your own:\ntok.add_tokens(["<claim_id>"])\nif len(tok) > E.shape[0]:\n    model.resize_token_embeddings(len(tok))`,
        note: 'A new token starts with a row that means nothing, so it has to be trained before it is useful.',
      },
    },
  ],
};
