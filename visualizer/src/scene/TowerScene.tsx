import { data, m, millions, n, percent, words } from '../data/model';
import { sizes } from '../theme';
import type { SceneLabel } from './labels/types';
import { appear, leave, mix, mixAll, row } from './layout';
import { OddsBar, Slab, Tile, Vector } from './parts';

/** Lesson 1: the whole model as a tower. Text goes in at the bottom and next-token odds come out at the top. */

export const cues = {
  sentence: 0,
  embed: 9,
  blocks: 23,
  climb: 33,
  odds: 47,
  weights: 62,
  again: 72,
  end: 85,
} as const;

const { tower, odds } = sizes;
const pitch = tower.block + tower.gap;
const places = row(words);
const TABLE_Y = 0.75;
const blockY = (i: number) => TABLE_Y + 0.75 + i * pitch;
export const TOP = blockY(m.blocks - 1) + pitch;
/** Vectors climb just in front of the slabs, so they stay in sight. */
export const FRONT = tower.depth / 2 + 0.12;
const LAST = places[n - 1].x;
export const ODDS_Y = TOP + 0.55;

/** The three groups of weights as stacks, each as tall as its share of the total. The norms are too few to draw. */
const STACK_HEIGHT = 10;
export const stacks = [
  { id: 'embedding', name: 'Embedding table', count: m.params.embedding, x: -3.6 },
  { id: 'attention', name: 'Attention, all blocks', count: m.params.attention, x: 0 },
  { id: 'feedForward', name: 'Feed-forward, all blocks', count: m.params.feedForward, x: 3.6 },
].map((s) => ({ ...s, share: s.count / m.params.total, height: (s.count / m.params.total) * STACK_HEIGHT }));

/** How far up the tower the vectors are, in blocks: 0 is below the first, `m.blocks` is above the last. */
function levelAt(t: number): number {
  const again = t >= cues.again;
  const start = again ? cues.again + 1.5 : cues.climb + 0.8;
  const seconds = again ? 7.5 : 10.5;
  return Math.min(1, Math.max(0, (t - start) / seconds)) * m.blocks;
}

/** The recorded vectors at a level between two blocks. */
function vectorsAt(level: number): number[][] {
  const lower = Math.min(Math.floor(level), m.blocks);
  const upper = Math.min(lower + 1, m.blocks);
  return data.climb[lower].map((v, i) => mixAll(v, data.climb[upper][i], level - lower));
}

const slabsShow = (t: number) => appear(t, cues.embed) * Math.max(leave(t, cues.weights), appear(t, cues.again));
const vectorsShow = (t: number) => appear(t, cues.embed + 2.5) * Math.max(leave(t, cues.weights), appear(t, cues.again + 0.7));
const oddsShow = (t: number) => appear(t, cues.odds + 0.8) * leave(t, cues.weights);
const stacksShow = (t: number) => appear(t, cues.weights + 0.6) * leave(t, cues.again - 0.4, 0.4);
const oddsX = (i: number) => LAST + (i - data.next.length + 1) * (odds.width + odds.gap);

export function TowerScene({ t }: { t: number }) {
  const level = levelAt(t);
  // From the tokens, through the table, then up between the blocks.
  const start = mix(0.2, TABLE_Y + 0.5, appear(t, cues.embed + 2.5, 2));
  const y = mix(start, blockY(level - 0.5), Math.min(1, level));
  const vectors = vectorsAt(level);
  const slabs = slabsShow(t);
  const shown = vectorsShow(t);
  return (
    <>
      {words.map((word, i) => (
        <Tile key={i} text={word} width={places[i].w} position={[places[i].x, 0, FRONT]} opacity={appear(t, 0.4 + i * 0.25) * (1 - 0.75 * stacksShow(t))} />
      ))}
      <Slab size={[tower.width, tower.block, tower.depth]} position={[0, TABLE_Y, 0]} opacity={slabs} lit={appear(t, cues.embed + 1.5) * leave(t, cues.blocks)} />
      {Array.from({ length: m.blocks }, (_, i) => (
        <Slab
          key={i}
          size={[tower.width, tower.block, tower.depth]}
          position={[0, blockY(i), 0]}
          opacity={slabs * appear(t, cues.blocks + 0.4 + i * 0.18)}
          lit={shown * Math.max(0, 1 - Math.abs(level - 0.5 - i))}
        />
      ))}
      {vectors.map((values, i) => (
        <Vector key={i} values={values} width={places[i].w} height={mix(0.36, 0.26, appear(t, cues.blocks))} position={[places[i].x, y, FRONT]} opacity={shown} />
      ))}
      {data.next.map((o, i) => (
        <OddsBar key={o.text} height={o.p * odds.full * appear(t, cues.odds + 1.2 + i * 0.35, 1.2)} position={[oddsX(i), ODDS_Y, 0]} opacity={oddsShow(t)} />
      ))}
      {stacks.map((s, i) => (
        <Slab key={s.id} solid size={[2.2, s.height * appear(t, cues.weights + 0.8 + i * 0.5, 1.4) + 0.001, 1.4]} position={[s.x, 0.9 + (s.height * appear(t, cues.weights + 0.8 + i * 0.5, 1.4)) / 2, 0]} opacity={stacksShow(t)} />
      ))}
    </>
  );
}

export function towerLabels(t: number): SceneLabel[] {
  const side = -tower.width / 2;
  const slabs = slabsShow(t);
  const blocks = slabs * appear(t, cues.blocks + 1);
  return [
    { id: 'table', kind: 'note', anchor: [side, TABLE_Y, 0], text: 'Embedding table', offset: [-60, 40], opacity: slabs * leave(t, cues.weights - 0.7) },
    { id: 'block-first', kind: 'note', anchor: [side, blockY(0), 0], text: 'Block 0', offset: [-55, -8], opacity: blocks * leave(t, cues.weights - 0.7) },
    { id: 'block-last', kind: 'note', anchor: [side, blockY(m.blocks - 1), 0], text: `Block ${m.blocks - 1}`, offset: [-55, 0], opacity: blocks * appear(t, cues.blocks + 4.5) * leave(t, cues.weights - 0.7) },
    ...data.next.map((o, i): SceneLabel => ({
      id: `odds-${i}`,
      kind: 'name',
      anchor: [oddsX(i), ODDS_Y, sizes.odds.depth / 2],
      text: /^_+$/.test(o.text.trim()) ? 'a blank' : o.text.trim(),
      opacity: oddsShow(t),
    })),
    ...data.next.map((o, i): SceneLabel => ({
      id: `share-${i}`,
      kind: 'value',
      anchor: [oddsX(i), ODDS_Y + o.p * odds.full + 0.32, 0],
      text: percent(o.p),
      opacity: oddsShow(t) * appear(t, cues.odds + 2 + i * 0.35),
    })),
    ...stacks.map((s, i): SceneLabel => ({
      id: `stack-${s.id}`,
      kind: 'name',
      anchor: [s.x, 0.85, 0.7],
      text: s.name,
      opacity: stacksShow(t) * appear(t, cues.weights + 0.8 + i * 0.5),
    })),
    ...stacks.map((s, i): SceneLabel => ({
      id: `count-${s.id}`,
      kind: 'value',
      anchor: [s.x, 0.9 + s.height + 0.4, 0.7],
      text: `${millions(s.count)} · ${percent(s.share)}`,
      opacity: stacksShow(t) * appear(t, cues.weights + 2 + i * 0.5),
    })),
    { id: 'fixed', kind: 'note', anchor: [tower.width / 2, blockY(15), 0], text: 'Weights', hint: 'the same every time', offset: [70, 0], opacity: appear(t, cues.again + 1.5) },
    { id: 'moving', kind: 'note', anchor: [places[0].x - places[0].w / 2, 0, FRONT], text: 'Tokens', hint: 'new every time', offset: [-60, 10], opacity: appear(t, cues.again + 1.5) },
  ];
}
