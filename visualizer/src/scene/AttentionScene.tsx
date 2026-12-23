import { Line } from '@react-three/drei';
import { Fragment } from 'react';
import { attentionWeights, count, data, focus, n, percent, words } from '../data/model';
import { look, palette, sizes } from '../theme';
import type { SceneLabel } from './labels/types';
import { appear, arcPoint, leave, mixAll, row } from './layout';
import { Arc, Slab, Tile, Vector } from './parts';

/** Lesson 3: how "it" takes information from earlier tokens, in one attention head and then in others. */

export const cues = {
  row: 0,
  queryKey: 10,
  scores: 22,
  shares: 35,
  values: 48,
  mask: 64,
  heads: 80,
  headZero: 89,
  matrices: 99,
  end: 115,
} as const;

/** Wider gaps than usual, so each token has room for its key. */
const places = row(words, 0.26);
export const REACH = places[n - 1].x + places[n - 1].w / 2;
const IT = places[focus].x;
const ARC_BASE = sizes.tile.height / 2 + 0.05;
const KEY_Y = 1.2;
export const QUERY_Y = 3.2;
export const STREAM_Y = -1.25;
const [main, second, third] = data.heads;
const earlier = words.slice(0, focus + 1).map((_, i) => i);

export const GRID = { x: 26, cell: 0.5, top: 2.7 };
const cellX = (k: number) => GRID.x + (k - (n - 1) / 2) * GRID.cell;
const cellY = (q: number) => GRID.top - q * GRID.cell;

/** The four matrices of one block, drawn to scale: `perColumn` scene units for each of the 896. */
const PER_NUMBER = 2.5 / 896;
export const MATRIX = { y: 0.6, xs: [-4.8, -1.6, 1.6, 4.8] };
const matrices = Object.entries(attentionWeights).map(([name, w], i) => ({ name, ...w, x: MATRIX.xs[i], width: w.columns * PER_NUMBER, height: w.rows * PER_NUMBER }));

export function AttentionScene({ t }: { t: number }) {
  const matricesOn = appear(t, cues.matrices);
  const tiles = 1 - matricesOn;
  const vectors = appear(t, cues.queryKey + 0.6) * leave(t, cues.shares + 3.4);
  const added = appear(t, cues.values + 3.8, 2.5);
  const stream = appear(t, cues.row + 4.5) * leave(t, cues.mask - 0.6, 0.6);
  const grid = appear(t, cues.mask + 0.2) * leave(t, cues.heads + 1);
  const arcSets = [
    { head: main, opacity: appear(t, cues.shares + 0.8) * leave(t, cues.mask - 0.6, 0.6), grow: cues.shares + 0.8 },
    { head: second, opacity: appear(t, cues.heads + 1) * leave(t, cues.headZero - 0.5, 0.5), grow: cues.heads + 1 },
    { head: third, opacity: appear(t, cues.headZero) * leave(t, cues.matrices - 0.6, 0.6), grow: cues.headZero },
  ];
  return (
    <>
      {words.map((word, i) => {
        // From the first query on, tokens after "it" fade back: they play no part in what "it" receives.
        const later = i > focus ? 1 - 0.7 * appear(t, cues.queryKey) : 1;
        return <Tile key={i} text={word} width={places[i].w} position={[places[i].x, 0, 0]} opacity={appear(t, 0.2) * tiles * later} focus={i === focus ? appear(t, 2) : 0} />;
      })}

      <Vector values={mixAll(data.stream.before, data.stream.after, added)} max={0.8} position={[IT, STREAM_Y, 0]} width={5} height={0.5} opacity={stream} />

      {/* The query from "it", and a key from each token it may look at. */}
      <Vector values={main.query} position={[IT, QUERY_Y, 0]} width={2.6} height={0.42} opacity={vectors * appear(t, cues.queryKey + 0.8)} />
      <Line points={[[IT, ARC_BASE, 0], [IT, QUERY_Y - 0.5, -0.3]]} color={palette.focus} lineWidth={sizes.edge} transparent opacity={vectors * look.opacity.edge * leave(t, cues.scores)} />
      {earlier.map((i) => {
        const key = vectors * appear(t, cues.queryKey + 3 + i * 0.25);
        const line = vectors * appear(t, cues.scores + 0.6 + i * 0.4) * leave(t, cues.shares);
        return (
          <Fragment key={i}>
            <Vector values={main.keys[i]} position={[places[i].x, KEY_Y, 0]} width={places[i].w} height={0.3} opacity={key} />
            {line > 0 && <Line points={[[IT, QUERY_Y - 0.5, 0], [places[i].x, KEY_Y + 0.85, 0]]} color={palette.token} lineWidth={sizes.edge} transparent opacity={line * look.opacity.edge} />}
          </Fragment>
        );
      })}

      {arcSets.map(({ head, opacity, grow }) =>
        earlier
          .filter((i) => i !== focus)
          .map((i) => (
            <Arc
              key={`${head.head}-${i}`}
              from={places[i].x}
              to={IT}
              base={ARC_BASE}
              share={head.weights[focus][i] * appear(t, grow, 1.6)}
              opacity={opacity}
              packet={head === main && t >= cues.values && t < cues.mask ? appear(t, cues.values + 1 + i * 0.12, 2.6) : undefined}
            />
          )),
      )}

      {/* The whole table of shares for this head: a row for each token, a column for each token it looks at. */}
      {grid > 0 &&
        words.map((_, q) =>
          words.map((__, k) => {
            const on = grid * appear(t, cues.mask + 1.2 + q * 0.3);
            const ahead = k > q;
            const share = main.weights[q][k];
            return (
              <mesh key={`${q}-${k}`} position={[cellX(k), cellY(q), 0]}>
                <planeGeometry args={[GRID.cell * 0.88, GRID.cell * 0.88]} />
                <meshBasicMaterial color={ahead ? palette.background : palette.attention} transparent opacity={on * (ahead ? 0 : 0.07 + 0.93 * share)} toneMapped={false} />
              </mesh>
            );
          }),
        )}
      {grid > 0 && (
        <Line
          points={[[-0.5, 0.5], [focus + 0.5, 0.5], [focus + 0.5, -0.5], [-0.5, -0.5], [-0.5, 0.5]].map(([k, q]) => [cellX(k), cellY(focus) + q * GRID.cell, 0.01] as [number, number, number])}
          color={palette.focus}
          lineWidth={sizes.tile.outline}
          transparent
          opacity={grid * appear(t, cues.mask + 5.2)}
        />
      )}

      {matrices.map((w, i) => (
        <Slab key={w.name} solid size={[w.width, w.height, 0.3]} position={[w.x, MATRIX.y, 0]} opacity={appear(t, cues.matrices + 0.8 + i * 0.6)} />
      ))}
    </>
  );
}

export function attentionLabels(t: number): SceneLabel[] {
  const vectors = appear(t, cues.queryKey + 1.6) * leave(t, cues.shares);
  const grid = appear(t, cues.mask + 1.4) * leave(t, cues.heads);
  const scores = leave(t, cues.shares);
  const shares: { head: (typeof data.heads)[number]; opacity: number }[] = [
    { head: main, opacity: appear(t, cues.shares + 1.8) * leave(t, cues.mask - 0.6, 0.6) },
    { head: second, opacity: appear(t, cues.heads + 2) * leave(t, cues.headZero - 0.5, 0.5) },
    { head: third, opacity: appear(t, cues.headZero + 0.8) * leave(t, cues.matrices - 0.6, 0.6) },
  ];
  /** Only shares worth reading get a number: the rest are thin lines. */
  const WORTH_READING = 0.045;
  return [
    { id: 'stream', kind: 'note', anchor: [IT - 2.5, STREAM_Y, 0], text: 'Vector for "it"', hint: t < cues.values + 3.8 ? 'before block 5' : 'after attention in block 5', offset: [-80, 0], opacity: appear(t, 5) * leave(t, cues.mask - 0.6, 0.6) },
    { id: 'query', kind: 'note', anchor: [IT + 1.3, QUERY_Y, 0], text: 'Query', hint: 'from "it"', offset: [55, 0], opacity: vectors },
    { id: 'keys', kind: 'note', anchor: [places[0].x - places[0].w / 2, KEY_Y, 0], text: 'Keys', hint: 'one per token', offset: [-20, -75], opacity: vectors * appear(t, cues.queryKey + 3.4) * leave(t, cues.scores) },
    ...earlier.map((i): SceneLabel => ({
      id: `score-${i}`,
      kind: 'value',
      anchor: [places[i].x, KEY_Y + 0.6, 0],
      text: main.scores[i].toFixed(1),
      opacity: appear(t, cues.scores + 0.9 + i * 0.4) * scores,
    })),
    ...shares.flatMap(({ head, opacity }) =>
      earlier
        .filter((i) => head.weights[focus][i] >= WORTH_READING && i !== focus)
        .map((i): SceneLabel => {
          const [x, y] = arcPoint(places[i].x, IT, ARC_BASE, 0.16);
          return { id: `share-${head.head}-${i}`, kind: 'value', anchor: [x, y + 0.15, 0], text: percent(head.weights[focus][i]), opacity };
        }),
    ),
    ...words.map((word, q): SceneLabel => ({ id: `row-${q}`, kind: 'value', anchor: [cellX(0) - 0.85, cellY(q), 0], text: word, opacity: grid * appear(t, cues.mask + 1.2 + q * 0.3) })),
    ...matrices.map((w, i): SceneLabel => ({ id: `matrix-${w.name}`, kind: 'name', anchor: [w.x, MATRIX.y - w.height / 2 - 0.1, 0.15], text: `${w.name} ${count(w.count)}`, opacity: appear(t, cues.matrices + 1.2 + i * 0.6) })),
  ];
}
