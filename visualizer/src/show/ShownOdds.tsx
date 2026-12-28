import { percent } from '../data/model';
import { apart, visible } from '../data/more';
import { frontView } from '../lessons/views';
import type { SceneLabel } from '../scene/labels/types';
import { row, tileWidth } from '../scene/layout';
import { OddsBar, Tile } from '../scene/parts';
import { sizes } from '../theme';
import type { OddsResult } from './result';

/** Next-token odds for any text: a bar standing on each token's tile, with up to four sets side by side. */

/** Height of a bar at 100%. */
const FULL = 3.4;
const GAP = 0.22;
const BETWEEN = 1.1;
const TOKENS_Y = -2.1;
/** Longer tokens are cut, so that one of them cannot push the rest apart. */
const LONGEST = 12;

/** Small odds matter here, so they are not rounded to 0%. Only a token that top-p cut has exactly 0. */
const small = (p: number) => (p === 0 || p >= 0.0095 ? percent(p) : p >= 0.0005 ? percent(p, 1) : 'under 0.1%');

/** The text on each tile of one set. Two different tokens never look the same. */
const names = (bars: readonly (readonly [string, number])[]) => apart(bars.map((b) => b[0])).map((t) => (t.length > LONGEST ? `${t.slice(0, LONGEST - 1)}…` : t));

/** Explains the marks on spelled-out tokens, if any stage has one. */
export function marksUsed(r: OddsResult): string {
  const all = r.panels.flatMap((p) => p.bars.flatMap(names)).join('');
  const parts = [...(all.includes('␣') ? ['␣ is a space'] : []), ...(all.includes('↵') ? ['↵ is a line break'] : []), ...(all.includes('_×') ? ['_×4 is four underscores'] : [])];
  return parts.length ? ` ${parts.join(', ')}.` : '';
}

/** From the top of a full bar to the foot of a set's name and note. */
const TOP = FULL + 0.6;
const BOTTOM = -1.5;

/** Where every bar stands. Places hold still as the slider moves, so they fit the widest token of any stage. */
function arrange(r: OddsResult, columns: number) {
  const panels = r.panels.map((p) => {
    const pitch = Math.max(sizes.odds.width, ...p.bars.flatMap(names).map(tileWidth)) + GAP;
    const count = Math.max(...p.bars.map((s) => s.length));
    return { pitch, count, width: pitch * count };
  });
  const rows = Math.ceil(panels.length / columns);
  const wide = Array.from({ length: columns }, (_, c) => Math.max(...panels.filter((_p, i) => i % columns === c).map((p) => p.width)));
  const full = wide.reduce((a, w) => a + w, 0) + BETWEEN * (columns - 1);
  const placed = panels.map((p, k) => {
    const c = k % columns;
    const x = -full / 2 + wide.slice(0, c).reduce((a, w) => a + w + BETWEEN, 0) + wide[c] / 2;
    // The last row stands at 0, above the sentence.
    const y = (rows - 1 - Math.floor(k / columns)) * (TOP - BOTTOM);
    return { x, y, at: (i: number) => x + (i - (p.count - 1) / 2) * p.pitch };
  });
  const tokens = r.tokens ? row(r.tokens.map(visible)) : [];
  const last = tokens[tokens.length - 1];
  const width = Math.max(full, last ? 2 * (last.x + last.w / 2) : 0);
  const low = r.tokens ? TOKENS_Y - 0.5 : BOTTOM;
  const high = (rows - 1) * (TOP - BOTTOM) + TOP;
  return { placed, tokens, middle: (high + low) / 2, distance: Math.max((high - low) * 1.75, width * 1.18) };
}

/** One row. Four sets go in two columns where that lets the camera come closer. */
function layout(r: OddsResult) {
  const one = arrange(r, r.panels.length);
  if (r.panels.length < 4) return one; // Side by side is easier to compare.
  const two = arrange(r, 2);
  return two.distance < one.distance ? two : one;
}

export function oddsPose(r: OddsResult) {
  const { middle, distance } = layout(r);
  return frontView(0, middle, distance);
}

export function ShownOdds({ result: r, stage }: { result: OddsResult; stage: number }) {
  const { placed, tokens } = layout(r);
  const reading = r.focus?.[stage] ?? 0;
  return (
    <>
      {r.panels.map((p, k) => {
        const texts = names(p.bars[stage]);
        return p.bars[stage].map(([text, odds], i) => (
          <group key={`${k}-${i}`}>
            <OddsBar height={Math.max(0.02, odds * FULL)} position={[placed[k].at(i), placed[k].y + sizes.tile.height / 2 + 0.05, 0]} />
            <Tile text={texts[i]} width={tileWidth(texts[i])} position={[placed[k].at(i), placed[k].y, 0]} focus={p.mark?.[stage] === text ? 1 : 0} />
          </group>
        ));
      })}
      {r.tokens?.map((text, i) => (
        <Tile key={i} text={visible(text)} width={tokens[i].w} position={[tokens[i].x, TOKENS_Y, 0]} opacity={i > reading ? 0.3 : 1} focus={i === reading ? 1 : 0} />
      ))}
    </>
  );
}

export function shownOddsLabels(r: OddsResult, stage: number): SceneLabel[] {
  const { placed } = layout(r);
  return r.panels.flatMap((p, k): SceneLabel[] => [
    ...p.bars[stage].map(([, odds], i): SceneLabel => ({ id: `odds-${k}-${i}`, kind: 'value', anchor: [placed[k].at(i), placed[k].y + sizes.tile.height / 2 + odds * FULL + 0.32, 0], text: small(odds) })),
    { id: `name-${k}`, kind: 'value', anchor: [placed[k].x, placed[k].y - 0.68, 0], text: p.name },
    ...(p.note ? [{ id: `note-${k}`, kind: 'name', anchor: [placed[k].x, placed[k].y - 0.9, 0], text: p.note } as const] : []),
  ]);
}
