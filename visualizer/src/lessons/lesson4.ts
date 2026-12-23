import { feedForwardPerBlock, inside } from '../data/more';
import { count, m, percent } from '../data/model';
import { blockLabels, BlockScene, cues, EARLY, LEVELS, OPEN, PART_X, parts, STREAM_X } from '../scene/BlockScene';
import type { LessonScript, Vec3 } from './types';
import { view } from './views';

const { lengths, early, wide } = inside;
const [attention, feedForward] = parts;
const at = early.p.findIndex((row) => row.some((p) => p >= 0.1));
const block: Vec3[] = [[STREAM_X - 2.2, -1.3, 0], [PART_X + 2.2, 0, 0], [STREAM_X - 2.2, LEVELS.after + 0.5, 0]];
const whole = view(0.2, 3, 18.5);
const opened = view(OPEN.x, 0, 15.5);
const openEdges: Vec3[] = [[OPEN.x - OPEN.width / 2, OPEN.ys[2] - 1, 0], [OPEN.x + OPEN.width / 2, OPEN.ys[0] + 0.8, 0]];
const half = ((m.blocks - 1) / 2) * EARLY.pitch;

export const lesson4: LessonScript = {
  id: 'inside-a-block',
  title: 'Lesson 4: Inside a block',
  principle: 'A block has two parts, attention and feed-forward. Each adds its result to a running stream of numbers.',
  summary: `Attention and feed-forward each added to the stream for "it". After ${m.blocks} blocks of this, the last token's stream gives the odds for the next one.`,
  duration: cues.end,
  forms: [
    { id: 'token', at: 0 },
    { id: 'focus', at: 0 },
    { id: 'vector', at: 1 },
    { id: 'weights', at: 1.6 },
    { id: 'odds', at: cues.early + 0.4 },
    { id: 'training', at: cues.attach + 1.5 },
  ],
  Scene: BlockScene,
  labels: blockLabels,
  steps: [
    {
      id: 'parts',
      at: cues.parts,
      caption: `Each block has two parts. After attention comes feed-forward, which holds ${(feedForward.count / attention.count).toFixed(0)} times as many weights.`,
      notice: 'The two slabs are drawn to scale by their number of weights.',
      camera: whole,
      subjects: block,
      panel: {
        title: `Block ${inside.block}`,
        rows: [['self_attn', count(attention.count)], ['mlp', count(feedForward.count)], ['Two norms', count(2 * m.width)]],
        code: `x = x + attn(norm1(x))\nx = x + mlp(norm2(x))`,
        note: 'The upright line is the vector for "it" as it moves up through the block. Research papers call it the residual stream.',
      },
    },
    {
      id: 'norm',
      at: cues.norm,
      caption: 'A copy of the vector is taken for attention and rescaled to a standard size. The original stays on its own path, unchanged.',
      camera: whole,
      subjects: block,
      panel: {
        title: 'Rescaling the copy',
        rows: [['Length of the stream', lengths.stream[inside.block].toFixed(1)], ['Weights in one norm', count(m.width)]],
        code: `size = x.pow(2).mean(-1).sqrt()\ncopy = norm1.weight * x / size`,
        note: 'This is RMSNorm. It keeps the numbers going into each part in the same range, however long the stream has grown.',
      },
    },
    {
      id: 'attention',
      at: cues.attention,
      caption: 'Attention takes in the copy and gives back a new vector. That vector is added to the stream, number by number.',
      notice: 'The stream after attention is the old one plus what was added.',
      camera: whole,
      subjects: block,
      panel: {
        title: 'The first addition',
        rows: [['Stream before', lengths.stream[inside.block].toFixed(1)], ['Added by attention', lengths.attention[inside.block].toFixed(1)]],
        code: `x = x + attn(copy)`,
        note: 'The rows give the length of each vector. The addition is shorter than the stream, so most of what was there remains.',
      },
    },
    {
      id: 'widen',
      at: cues.widen,
      caption: `Feed-forward works on each token alone. It first widens the vector from ${m.width} numbers to ${count(m.feedForwardWidth)}.`,
      camera: opened,
      subjects: openEdges,
      panel: {
        title: 'Widening',
        rows: [['up_proj', `(${count(m.feedForwardWidth)}, ${m.width})`], ['gate_proj', `(${count(m.feedForwardWidth)}, ${m.width})`], ['down_proj', `(${m.width}, ${count(m.feedForwardWidth)})`], ['All three', count(feedForwardPerBlock)]],
        code: `up = mlp.up_proj(copy)`,
        note: `The picture shows the first ${wide.up.length} of the ${count(m.feedForwardWidth)} numbers.`,
      },
    },
    {
      id: 'gate',
      at: cues.gate,
      caption: `A second set of ${count(m.feedForwardWidth)} numbers acts as a gate. The two are multiplied, so a number passes only where its gate is open.`,
      notice: `For "it", ${count(wide.open)} of the gates are open here.`,
      camera: opened,
      subjects: openEdges,
      panel: {
        title: 'The gate',
        rows: [['Gates above 0', `${count(wide.open)} of ${count(m.feedForwardWidth)}`], ['Share', percent(wide.open / m.feedForwardWidth)]],
        code: `gate = F.silu(mlp.gate_proj(copy))\npassed = gate * up`,
        note: 'SiLU leaves large positive numbers almost as they are and turns negative ones into small values near 0. Different tokens open different gates.',
      },
    },
    {
      id: 'join',
      at: cues.join,
      caption: `The numbers are brought back down to ${m.width} and added to the stream. That is the end of block ${inside.block}, and the next one starts from here.`,
      camera: whole,
      subjects: block,
      panel: {
        title: 'The second addition',
        rows: [['Added by feed-forward', lengths.feedForward[inside.block].toFixed(1)], ['Stream after the block', lengths.stream[inside.block + 1].toFixed(1)]],
        code: `x = x + mlp.down_proj(passed)`,
      },
    },
    {
      id: 'early',
      at: cues.early,
      caption: `Here are the odds the model would give if it stopped after each block. Words about size only show up from block ${at}.`,
      notice: '"large" leads at block 22, and "big" passes it in the last block.',
      camera: { position: [EARLY.x - 5, 6.5, 16.5], target: [EARLY.x - 0.2, 0.2, 0] },
      subjects: [[EARLY.x - half - 1.2, EARLY.y - 0.4, 1.5], [EARLY.x + half + 0.3, EARLY.y - 0.4, 1.5], [EARLY.x + half, EARLY.y + early.p[22][2] * EARLY.full + 0.4, 0]],
      panel: {
        title: 'Reading the stream early',
        rows: [at - 1, at, at + 1, at + 2, at + 3].map((b) => [`After block ${b}`, early.words.map((w, i) => ({ w: w.trim(), p: early.p[b][i] })).sort((a, b_) => b_.p - a.p).slice(0, 1).map((x) => `${x.w} ${percent(x.p, 1)}`)[0]] as const),
        code: `x = out.hidden_states[${at + 1}]\nlm_head(norm(x))[0, -1].softmax(-1)`,
        note: 'The numbers are for the last token, "too". Rows show the likeliest of the four words. The method is known as the logit lens.',
      },
    },
    {
      id: 'attach',
      at: cues.attach,
      caption: 'LoRA adds small matrices that train while the block stays frozen. It often covers attention alone, and it can be added to feed-forward as well.',
      camera: whole,
      subjects: block,
      panel: {
        title: 'Adding feed-forward to LoRA',
        rows: [['Attention, all blocks', count(m.params.attention)], ['Feed-forward, all blocks', count(m.params.feedForward)]],
        code: `target_modules=[\n    "q_proj", "k_proj",\n    "v_proj", "o_proj",\n    "gate_proj", "up_proj",\n    "down_proj"]`,
        note: 'The amber pieces are drawn larger than scale. Lesson 7 shows them at their true size.',
      },
    },
  ],
};
