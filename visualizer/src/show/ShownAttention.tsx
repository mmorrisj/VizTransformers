import { percent } from '../data/model';
import { visible } from '../data/more';
import { view } from '../lessons/views';
import type { SceneLabel } from '../scene/labels/types';
import { arcPoint, row } from '../scene/layout';
import { Arc, Tile } from '../scene/parts';
import { sizes } from '../theme';
import type { AttentionResult } from './result';

/** One head's attention from one token, for any sentence. Drawn as in lesson 3. */

const BASE = sizes.tile.height / 2 + 0.05;
/** Smaller shares are drawn as thin lines without a number. */
const WORTH_READING = 0.045;

const layout = (r: AttentionResult) => row(r.tokens.map(visible), 0.26);
const share = (r: AttentionResult, block: number, head: number, i: number) => r.shares[block][head][i] / 1000;

/** Far enough back to fit the whole sentence and its tallest arc. */
export function attentionPose(r: AttentionResult) {
  const places = layout(r);
  const last = places[places.length - 1];
  const width = 2 * (last.x + last.w / 2);
  const height = arcPoint(places[0].x, places[r.from].x, BASE, 0.5)[1];
  return view(0, height / 2 - 0.3, Math.max(9, width * 1.12, height * 3.4));
}

export function ShownAttention({ result: r, block, head }: { result: AttentionResult; block: number; head: number }) {
  const places = layout(r);
  return (
    <>
      {r.tokens.map((text, i) => (
        <Tile key={i} text={visible(text)} width={places[i].w} position={[places[i].x, 0, 0]} opacity={i > r.from ? 0.3 : 1} focus={i === r.from ? 1 : 0} />
      ))}
      {places.slice(0, r.from).map((p, i) => (
        <Arc key={i} from={p.x} to={places[r.from].x} base={BASE} share={share(r, block, head, i)} />
      ))}
    </>
  );
}

export function shownAttentionLabels(r: AttentionResult, block: number, head: number): SceneLabel[] {
  const places = layout(r);
  const own = share(r, block, head, r.from);
  return [
    ...places.slice(0, r.from).flatMap((p, i): SceneLabel[] => {
      const s = share(r, block, head, i);
      if (s < WORTH_READING) return [];
      const [x, y] = arcPoint(p.x, places[r.from].x, BASE, 0.16);
      return [{ id: `share-${i}`, kind: 'value', anchor: [x, y + 0.15, 0], text: percent(s) }];
    }),
    ...(own >= WORTH_READING ? [{ id: 'own', kind: 'name', anchor: [places[r.from].x, -0.3, 0.1], text: `${percent(own)} to itself` } as const] : []),
  ];
}
