import { Line } from '@react-three/drei';
import { count, data, focus, m, n, words } from '../data/model';
import { look, palette, sizes } from '../theme';
import { separateLabels } from './labels/separateLabels';
import type { SceneLabel } from './labels/types';
import { appear, leave, mix, mix3, row, tileWidth } from './layout';
import { Slab, Tile, Vector } from './parts';

/** Lesson 2: how text becomes the matrix that block 0 receives. */

export const cues = {
  split: 0,
  pieces: 10,
  ids: 20,
  table: 30,
  rowOut: 47,
  map: 58,
  same: 70,
  matrix: 85,
  end: 96,
} as const;

const joined = row(words, 0);
const apart = row(words);
const TROPHY = words.indexOf('trophy');

/** The table: its top edge is row 0 and its bottom edge the last row, so every id has a true height. */
export const table = { width: 9, height: 4.6, top: -1.5, z: -0.6 };
const rowY = (id: number) => table.top - (id / m.vocab) * table.height;
export const OUT = { y: -3.4, z: 2.2, width: 7 };

const PIECE_TOP = -1.3;
const PIECE_STEP = 0.8;
const pieceRows = data.splits.map((s, r) => ({ y: PIECE_TOP - r * PIECE_STEP, places: row(s.pieces.map((p) => p.trim())), pieces: s.pieces.map((p) => p.trim()) }));

/** The word map. It is turned to the angle where no group stands behind another. */
const MAP = { x: 26, scale: 5.2, tile: 0.7, turn: 0.7 };
export const mapTiles = (() => {
  const { x, scale, tile, turn } = MAP;
  const placed = data.map.points.map((p) => {
    const [a, b, c] = p.at;
    const text = p.text.trim();
    return { ...p, text, w: tileWidth(text), x: x + (a * Math.cos(turn) - c * Math.sin(turn)) * scale, y: b * scale, z: (a * Math.sin(turn) + c * Math.cos(turn)) * scale * 0.5 };
  });
  // Close words would cover each other, so tiles are nudged apart until each can be read. Boxes count down from the top.
  const offset = 100;
  const h = sizes.tile.height * tile;
  const boxes = placed.map((p, i) => ({ id: `${i}`, x: p.x - (p.w * tile) / 2, y: offset - p.y - h / 2, w: p.w * tile, h }));
  const apart = separateLabels(boxes, { width: 2 * offset, height: 2 * offset }, { gap: 0.08, margin: 0, maxPasses: 400 });
  return placed.map((p, i) => ({ ...p, x: apart[i].x + apart[i].w / 2, y: offset - apart[i].y - h / 2 }));
})();
const groups = [...new Set(data.map.points.map((p) => p.group))];

/** The second sentence, placed so that its "it" stands under the first one's. */
const other = data.other.map((w) => w.trim());
const otherPlaces = row(other);
const SECOND_Y = -2.6;
const shift = apart[focus].x - otherPlaces[other.length - 1].x;

export const STACK = { top: -1, step: 0.3, width: 8, slab: -5.6 };

export function EmbeddingScene({ t }: { t: number }) {
  const spread = appear(t, 2.5, 1.6);
  const pieces = appear(t, cues.pieces + 0.4) * leave(t, cues.ids - 0.7);
  const tableOn = appear(t, cues.table) * leave(t, cues.map + 0.6);
  const same = appear(t, cues.same) * leave(t, cues.matrix - 0.6, 0.6);
  const matrix = appear(t, cues.matrix);
  const out = appear(t, cues.rowOut + 1, 1.8);
  const sentenceDim = 1 - 0.7 * Math.max(pieces, same);
  const sink = appear(t, cues.matrix + 5.5, 2.5);
  return (
    <>
      {words.map((word, i) => {
        const lit = i === focus ? 1 : sentenceDim;
        return (
          <Tile
            key={i}
            text={word}
            width={mix(joined[i].w, apart[i].w, spread)}
            position={[mix(joined[i].x, apart[i].x, spread), 0, 0]}
            opacity={appear(t, 0.2) * (pieces > 0 ? sentenceDim : lit)}
            focus={Math.max(i === TROPHY ? appear(t, cues.rowOut) * leave(t, cues.same - 0.7) : 0, i === focus ? same : 0)}
          />
        );
      })}

      {pieceRows.map((r, k) =>
        r.pieces.map((p, i) => {
          const go = appear(t, cues.pieces + 1.2 + k * 0.9, 1);
          return <Tile key={`${k}-${i}`} text={p} width={r.places[i].w} position={[mix(r.places[i].x * 0.86, r.places[i].x, go), r.y, 0]} opacity={pieces * appear(t, cues.pieces + 0.5 + k * 0.9)} />;
        }),
      )}

      <Slab solid size={[table.width, table.height, 0.2]} position={[0, table.top - table.height / 2, table.z]} opacity={tableOn * 0.6} />
      {data.tokens.map((tok, i) => {
        const at = appear(t, cues.table + 1.2 + i * 0.3, 1);
        const on = tableOn * at * (i === TROPHY ? 1 : 1 - 0.75 * appear(t, cues.rowOut));
        if (on <= 0) return null;
        const y = rowY(tok.id);
        const z = table.z + 0.12;
        return (
          <group key={i}>
            <Line points={[[apart[i].x, -0.3, 0], [apart[i].x, y, z]]} color={palette.token} lineWidth={sizes.edge} transparent opacity={on * look.opacity.edge} />
            <Line points={[[-table.width / 2, y, z], [table.width / 2, y, z]]} color={palette.weightsEdge} lineWidth={2} transparent opacity={on} />
          </group>
        );
      })}
      <Vector
        values={data.tokens[TROPHY].vector}
        position={mix3([0, rowY(data.tokens[TROPHY].id), table.z + 0.15], [0, OUT.y, OUT.z], out)}
        width={mix(table.width, OUT.width, out)}
        height={mix(0.02, 0.6, out)}
        opacity={appear(t, cues.rowOut + 0.6) * leave(t, cues.map + 0.6)}
      />

      {mapTiles.map((p) => {
        const g = groups.indexOf(p.group);
        const on = appear(t, cues.map + 0.8 + g * 0.8) * leave(t, cues.same + 0.8);
        return <Tile key={p.text} facing scale={MAP.tile} text={p.text} width={p.w} position={[p.x, p.y, p.z]} opacity={on} focus={p.text === 'trophy' ? 1 : 0} />;
      })}

      {other.map((word, i) => (
        <Tile
          key={i}
          text={word}
          width={otherPlaces[i].w}
          position={[otherPlaces[i].x + shift, SECOND_Y, 0]}
          opacity={same * (i === other.length - 1 ? 1 : 0.3)}
          focus={i === other.length - 1 ? same : 0}
        />
      ))}
      {[0, SECOND_Y].map((y) => (
        <Vector key={y} values={data.tokens[focus].vector} position={[apart[focus].x, y - 0.95, 0]} width={4} height={0.4} opacity={same * appear(t, cues.same + 1.5)} />
      ))}

      {data.tokens.map((tok, i) => {
        const go = appear(t, cues.matrix + 0.8 + i * 0.3, 1.1);
        const at = mix3([apart[i].x, -0.5, 0], [0, STACK.top - i * STACK.step, 0], go);
        return (
          <Vector
            key={i}
            values={tok.vector}
            position={[at[0], mix(at[1], STACK.slab + 0.1, sink), at[2]]}
            width={mix(apart[i].w, STACK.width, go)}
            height={0.13}
            opacity={matrix * appear(t, cues.matrix + 0.3) * (1 - 0.85 * appear(t, cues.matrix + 6.8, 1.2))}
          />
        );
      })}
      <Slab size={[STACK.width + 0.8, 0.3, 1.6]} position={[0, STACK.slab, 0]} opacity={matrix * appear(t, cues.matrix + 1)} lit={sink} />
    </>
  );
}

export function embeddingLabels(t: number): SceneLabel[] {
  const ids = appear(t, cues.ids + 0.4) * leave(t, cues.rowOut - 0.4);
  const tableOn = appear(t, cues.table + 0.6) * leave(t, cues.map);
  const same = appear(t, cues.same + 2) * leave(t, cues.matrix - 0.6, 0.6);
  const matrix = appear(t, cues.matrix + 4.8);
  return [
    ...data.tokens.map((tok, i): SceneLabel => ({
      id: `id-${i}`,
      kind: 'name',
      anchor: [apart[i].x, -0.26, 0],
      text: `${tok.id}`,
      opacity: ids * appear(t, cues.ids + 0.5 + i * 0.25),
    })),
    ...data.splits.map((s, k): SceneLabel => ({
      id: `split-${k}`,
      kind: 'note',
      anchor: [pieceRows[k].places[0].x - pieceRows[k].places[0].w / 2, pieceRows[k].y, 0],
      text: s.word.trim(),
      hint: s.pieces.length === 1 ? '1 token' : `${s.pieces.length} tokens`,
      offset: [-120, 0],
      opacity: appear(t, cues.pieces + 0.8 + k * 0.9) * leave(t, cues.ids - 0.7),
    })),
    { id: 'row-first', kind: 'note', anchor: [-table.width / 2, table.top, table.z], text: 'Row 0', offset: [-50, 0], opacity: tableOn },
    { id: 'row-last', kind: 'note', anchor: [-table.width / 2, table.top - table.height, table.z], text: `Row ${count(m.vocab - 1)}`, offset: [-60, 0], opacity: tableOn },
    { id: 'row-out', kind: 'name', anchor: [0, OUT.y - 0.7, OUT.z], text: `trophy: row ${count(data.tokens[TROPHY].id)}`, opacity: appear(t, cues.rowOut + 2.8) * leave(t, cues.map) },
    ...[0, SECOND_Y].map((y, k): SceneLabel => ({
      id: `same-${k}`,
      kind: 'note',
      anchor: [apart[focus].x - 2, y - 0.95, 0],
      text: `Row ${data.tokens[focus].id}`,
      offset: [-60, 0],
      opacity: same,
    })),
    { id: 'matrix-rows', kind: 'note', anchor: [-STACK.width / 2, STACK.top - 6 * STACK.step, 0], text: `${n} rows`, hint: 'one per token', offset: [-60, 0], opacity: matrix * leave(t, cues.matrix + 6) },
    { id: 'matrix-columns', kind: 'name', anchor: [0, STACK.top - n * STACK.step, 0], text: `${m.width} columns`, opacity: matrix * leave(t, cues.matrix + 6) },
    { id: 'matrix-block', kind: 'note', anchor: [-STACK.width / 2 - 0.4, STACK.slab, 0], text: 'Block 0', offset: [-50, 0], opacity: appear(t, cues.matrix + 1.4) },
  ];
}
