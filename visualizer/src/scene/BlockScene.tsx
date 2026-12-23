import { Line } from '@react-three/drei';
import { inside, feedForwardPerBlock } from '../data/more';
import { count, m, percent } from '../data/model';
import { look, palette } from '../theme';
import type { SceneLabel } from './labels/types';
import { appear, leave, mix3, mixAll } from './layout';
import { OddsBar, Slab, Tile, Vector } from './parts';

/** Lesson 4: the two parts of one block, and the stream of numbers that both of them add to. */

export const cues = { parts: 0, norm: 13, attention: 25, widen: 38, gate: 51, join: 64, early: 76, attach: 91, end: 104 } as const;

/** The stream climbs on the left. A copy goes through each part, on the right, and what comes out is added back. */
export const STREAM_X = -3;
export const PART_X = 3.2;
export const LEVELS = { before: 0, middle: 3.1, after: 7 };
const WIDTH = 4.2;
const HEIGHT = 0.7;
/** Both parts have the same footprint, so their heights are to scale with their weights. */
const FOOT = { width: 4.4, depth: 1.6 };
const perWeight = 2.2 / feedForwardPerBlock;
const attentionWeights = m.params.attention / m.blocks;
export const parts = [
  { id: 'attention', name: 'Attention', count: attentionWeights, height: attentionWeights * perWeight, y: 1.6 },
  { id: 'feedForward', name: 'Feed-forward', count: feedForwardPerBlock, height: feedForwardPerBlock * perWeight, y: 5.1 },
];
const [attention, feedForward] = parts;
const { stream, wide } = inside;
const MAX = 1.1;

/** The feed-forward layer opened up: its wide numbers, then the gate, then the two multiplied. */
export const OPEN = { x: 28, width: 11, ys: [2.4, 0, -2.4] };
const openRows = [
  { id: 'up', values: wide.up, name: 'up_proj' },
  { id: 'gate', values: wide.gate, name: 'gate_proj, then SiLU' },
  { id: 'gated', values: wide.gated, name: 'Multiplied' },
];

/** The odds the model would give if it stopped after each block: a column of bars per block. */
export const EARLY = { x: -28, pitch: 0.46, depth: 1, full: 5, y: -1.6 };
const early = inside.early;
const earlyX = (block: number) => EARLY.x + (block - (m.blocks - 1) / 2) * EARLY.pitch;
const earlyZ = (word: number) => (1.5 - word) * EARLY.depth;

/** A copy leaves the stream, goes through a part, and comes back changed. Returns where it is. */
function trip(t: number, start: number, from: number, part: (typeof parts)[number], to: number) {
  const out = appear(t, start, 1.6);
  const back = appear(t, start + 4.2, 1.8);
  const under = part.y - part.height / 2 - 0.45;
  const over = part.y + part.height / 2 + 0.45;
  const gone = mix3([STREAM_X, from, 0.4], [PART_X, under, 0.4], out);
  return { at: back > 0 ? mix3([PART_X, over, 0.4], [STREAM_X, to, 0.4], back) : gone, out, back, through: appear(t, start + 3, 1.2) };
}

export function BlockScene({ t }: { t: number }) {
  const away = Math.max(appear(t, cues.widen - 0.1, 0.6) * leave(t, cues.join + 0.6), appear(t, cues.early - 0.1, 0.6) * leave(t, cues.attach + 0.6));
  const on = 1 - away;
  const first = trip(t, cues.norm + 1, LEVELS.before, attention, LEVELS.middle);
  const second = trip(t, cues.join - 4, LEVELS.middle, feedForward, LEVELS.after);
  // The first copy waits, rescaled, until the attention step sends it through.
  const waiting = t < cues.attention;
  const added = trip(t, cues.attention - 3, LEVELS.before, attention, LEVELS.middle);
  const copy = waiting ? { ...first, at: mix3([STREAM_X, LEVELS.before, 0.4], [PART_X, attention.y - attention.height / 2 - 0.45, 0.4], first.out), through: 0, back: 0 } : added;
  const middleOn = appear(t, cues.attention + 3.6);
  const afterOn = appear(t, cues.join + 3.4);
  const showEarly = appear(t, cues.early) * leave(t, cues.attach - 0.7);
  const open = appear(t, cues.widen + 0.2) * leave(t, cues.join - 0.7);
  const attach = appear(t, cues.attach + 1.5);
  return (
    <>
      <Tile text="it" width={0.6} position={[STREAM_X, -1.1, 0]} opacity={on * appear(t, 0.2)} focus={1} />
      <Line points={[[STREAM_X, -0.8, -0.1], [STREAM_X, LEVELS.after + 1.1, -0.1]]} color={palette.token} lineWidth={2} transparent opacity={on * look.opacity.edge * appear(t, 0.6)} />
      <Vector values={stream.before} max={MAX} position={[STREAM_X, LEVELS.before, 0]} width={WIDTH} height={HEIGHT} opacity={on * appear(t, 1)} />
      {parts.map((p, i) => (
        <Slab key={p.id} solid size={[FOOT.width, p.height, FOOT.depth]} position={[PART_X, p.y, -0.6]} opacity={on * appear(t, 1.6 + i * 1.2)} lit={i === 0 ? copy.through * leave(t, cues.attention + 3) : second.through * leave(t, cues.join + 2)} />
      ))}
      {/* LoRA trains small matrices beside each part, which stays frozen. Drawn larger than scale. */}
      {parts.map((p) => (
        <Slab key={`lora-${p.id}`} solid size={[0.4, p.height, 0.5]} position={[PART_X + FOOT.width / 2 + 0.5, p.y, 0]} opacity={on * attach} training={1} />
      ))}
      {/* The copy that visits attention. */}
      <Vector values={copy.back > 0 ? stream.attention : mixAll(stream.before, stream.norm1, appear(t, cues.norm + 3, 1.4))} max={MAX} position={copy.at} width={WIDTH} height={HEIGHT} opacity={on * appear(t, cues.norm + 0.8) * leave(t, cues.attention + 4.2)} />
      <Vector values={mixAll(stream.before, stream.middle, appear(t, cues.attention + 4, 1.6))} max={MAX} position={[STREAM_X, LEVELS.middle, 0]} width={WIDTH} height={HEIGHT} opacity={on * middleOn} />
      {/* The copy that visits feed-forward. It comes back when the join step begins. */}
      <Vector values={stream.feedForward} max={MAX} position={second.at} width={WIDTH} height={HEIGHT} opacity={on * appear(t, cues.join + 0.2) * leave(t, cues.join + 3.6)} />
      <Vector values={mixAll(stream.middle, stream.after, appear(t, cues.join + 3.6, 1.6))} max={MAX} position={[STREAM_X, LEVELS.after, 0]} width={WIDTH} height={HEIGHT} opacity={on * afterOn} />

      {openRows.map((r, i) => (
        <Vector key={r.id} values={r.values} position={[OPEN.x, OPEN.ys[i], 0]} width={OPEN.width} height={0.8} opacity={open * appear(t, i === 0 ? cues.widen + 1 : cues.gate + 0.5 + (i - 1) * 3)} />
      ))}

      {showEarly > 0 &&
        early.p.flatMap((row, block) =>
          row.map((p, w) => (
            <group key={`${block}-${w}`} scale={[0.55, 1, 0.8]} position={[earlyX(block), EARLY.y, earlyZ(w)]}>
              <OddsBar height={Math.max(0.03, p * EARLY.full * appear(t, cues.early + 0.8 + block * 0.22, 0.8))} position={[0, 0, 0]} opacity={showEarly * appear(t, cues.early + 0.4 + block * 0.22)} />
            </group>
          )),
        )}
    </>
  );
}

export function blockLabels(t: number): SceneLabel[] {
  const main = Math.max(leave(t, cues.widen - 0.7), appear(t, cues.join + 0.6) * leave(t, cues.early - 0.7), appear(t, cues.attach + 0.6));
  const open = leave(t, cues.join - 0.7);
  const showEarly = appear(t, cues.early + 0.6) * leave(t, cues.attach - 0.7);
  const left = STREAM_X - WIDTH / 2;
  return [
    { id: 'before', kind: 'note', anchor: [left, LEVELS.before, 0], text: 'The stream for "it"', hint: `before block ${inside.block}`, offset: [-20, 48], opacity: main * appear(t, 1.4) },
    ...parts.map((p, i): SceneLabel => ({ id: `part-${p.id}`, kind: 'name', anchor: [PART_X, p.y + p.height / 2 + 0.38, -0.6 + FOOT.depth / 2], text: `${p.name} ${count(p.count)}`, opacity: main * appear(t, 2 + i * 1.2) * (t < cues.norm ? leave(t, cues.norm - 0.7) : Math.max(0, appear(t, cues.attach + 0.6))) })),
    { id: 'normed', kind: 'note', anchor: [PART_X + WIDTH / 2, attention.y - attention.height / 2 - 0.45, 0.4], text: 'Rescaled copy', offset: [10, 50], opacity: main * appear(t, cues.norm + 4) * leave(t, cues.attention - 0.7) },
    { id: 'middle', kind: 'note', anchor: [left, LEVELS.middle, 0], text: 'After attention', hint: 'old + added', offset: [-20, -50], opacity: main * appear(t, cues.attention + 5.4) },
    { id: 'after', kind: 'note', anchor: [left, LEVELS.after, 0], text: `After block ${inside.block}`, hint: 'old + added', offset: [-20, 50], opacity: main * appear(t, cues.join + 5) },
    { id: 'lora', kind: 'note', anchor: [PART_X + FOOT.width / 2 + 0.7, feedForward.y, 0.2], text: 'LoRA matrices', hint: 'these train', offset: [20, -90], opacity: main * appear(t, cues.attach + 2.4) },
    ...openRows.map((r, i): SceneLabel => ({ id: `open-${r.id}`, kind: 'name', anchor: [OPEN.x, OPEN.ys[i] - 0.95, 0], text: r.name, opacity: open * appear(t, i === 0 ? cues.widen + 1.4 : cues.gate + 0.9 + (i - 1) * 3) })),
    ...[0, 5, 10, 15, 20, 23].map((b): SceneLabel => ({ id: `early-block-${b}`, kind: 'name', anchor: [earlyX(b), EARLY.y - 0.1, earlyZ(0) + 0.4], text: `${b}`, opacity: showEarly })),
    ...early.words.map((w, i): SceneLabel => ({ id: `early-word-${i}`, kind: 'name', anchor: [earlyX(0) - 0.8, EARLY.y + 0.2, earlyZ(i)], text: w.trim(), opacity: showEarly * appear(t, cues.early + 1) })),
    { id: 'early-large', kind: 'value', anchor: [earlyX(22), EARLY.y + early.p[22][2] * EARLY.full + 0.3, earlyZ(2)], text: `large ${percent(early.p[22][2])}`, opacity: showEarly * appear(t, cues.early + 7) },
  ];
}
