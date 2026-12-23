import { inside, quoted, visible } from '../data/more';
import { data, m, n, percent, words } from '../data/model';
import { sizes } from '../theme';
import type { SceneLabel } from './labels/types';
import { appear, leave, mix3, mixAll, row } from './layout';
import { OddsBar, Slab, Tile, Vector } from './parts';

/** Lesson 5: from odds to text. A token is chosen, added to the end, and the model runs again. */

export const cues = { odds: 0, pick: 10, loop: 21, stop: 35, temperature: 49, cut: 65, cache: 79, end: 94 } as const;

const { turns, shapes } = inside;
const made = turns.map((x) => visible(x.text));
const all = [...words, ...made];
export const places = row(all);
export const HALF = places[all.length - 1].x + places[all.length - 1].w / 2;
export const MODEL_Y = 1.5;
export const ODDS_Y = 3;
const FULL = 6;
const { width, gap } = sizes.odds;
/** The bars stand over the token that made them: the last one so far. */
const oddsX = (i: number, count: number) => 1.6 + (i - (count - 1) / 2) * (width + gap);
/** When each new token drops into the row. */
export const drops = [cues.pick + 3, ...turns.slice(1).map((_, i) => cues.loop + 3 + i * 3)];
const turnAt = (t: number) => drops.filter((d) => t >= d + 1).length;
const CHOICES = 5;
const sampled = [...inside.early.words.map((w) => w.trim()), 'a blank'];

/** Temperature moves from 1 down to 0.5, then up to 1.5. */
function spread(t: number): number[] {
  const [cold, plain, hot] = shapes.map((s) => s.p);
  return mixAll(mixAll(plain, cold, appear(t, cues.temperature + 1.5, 2)), hot, appear(t, cues.temperature + 8, 2.5));
}
export const temperatureAt = (t: number) => (t < cues.temperature + 2.5 ? 1 : t < cues.temperature + 9.2 ? 0.5 : 1.5);

export function LoopScene({ t }: { t: number }) {
  const turn = Math.min(turnAt(t), turns.length - 1);
  const choosing = t < cues.temperature - 0.3;
  const top = turns[turn].top;
  const since = turn === 0 ? 1 : drops[turn - 1] + 1.4;
  const bars = choosing ? appear(t, since, 0.6) * leave(t, cues.stop - 0.7) : appear(t, cues.temperature) * leave(t, cues.cache - 0.7);
  const values = choosing ? top.map((o) => o.p) : mixAll(spread(t), shapes[1].p, appear(t, cues.cut, 1.2));
  const running = choosing ? appear(t, since - 0.8, 0.5) * leave(t, since + 0.6, 0.5) : 0;
  const later = appear(t, cues.temperature - 0.3);
  const cache = appear(t, cues.cache + 0.4);
  return (
    <>
      {all.map((text, i) => {
        const k = i - words.length;
        const chosen = k >= 0 ? appear(t, drops[k], 1.2) : 1;
        if (chosen <= 0) return null;
        const from: [number, number, number] = [oddsX(0, CHOICES), ODDS_Y - 0.3, 0.4];
        // From the sampling steps on, only the original sentence is shown. The first new token returns to show the cache.
        return <Tile key={i} text={text} width={places[i].w} position={k >= 0 ? mix3(from, [places[i].x, 0, 0], chosen) : [places[i].x, 0, 0]} opacity={appear(t, 0.2) * (k < 0 ? 1 : k === 0 ? 1 - later * (1 - appear(t, cues.cache + 4)) : 1 - later)} focus={k >= 0 ? leave(t, drops[k] + 2) : 0} />;
      })}
      <Slab solid size={[11.6, 0.5, 1.6]} position={[0, MODEL_Y, -0.4]} opacity={appear(t, 0.6)} lit={Math.max(running, cache * appear(t, cues.cache + 5) * leave(t, cues.cache + 8))} />
      {values.map((p, i) => (
        <OddsBar key={i} height={p * FULL} position={[oddsX(i, CHOICES), ODDS_Y, 0]} opacity={bars} />
      ))}
      {/* Tokens already read leave a key and a value behind in every block. One block's are drawn. */}
      {cache > 0 &&
        words.map((_, i) => (
          <Vector key={i} values={data.heads[0].keys[i].slice(0, 12)} position={[places[i].x, -0.75, 0]} width={places[i].w * 0.9} height={0.28} opacity={cache * appear(t, cues.cache + 1 + i * 0.2)} />
        ))}
    </>
  );
}

export function loopLabels(t: number): SceneLabel[] {
  const turn = Math.min(turnAt(t), turns.length - 1);
  const choosing = t < cues.temperature - 0.3;
  const top = turns[turn].top;
  const since = turn === 0 ? 1 : drops[turn - 1] + 1.4;
  const bars = choosing ? appear(t, since + 0.3, 0.6) * leave(t, cues.stop - 0.7) : appear(t, cues.temperature + 0.3) * leave(t, cues.cache - 0.7);
  const values = choosing ? top.map((o) => o.p) : mixAll(spread(t), shapes[1].p, appear(t, cues.cut, 1.2));
  const names = choosing ? top.map((o) => quoted(o.text)) : sampled;
  return [
    { id: 'new', kind: 'note', anchor: [places[n].x, -0.3, 0], text: 'The only new work', offset: [30, 70], opacity: appear(t, cues.cache + 5) },
    { id: 'model', kind: 'note', anchor: [-5.8, MODEL_Y, 0], text: 'The model', hint: `${m.blocks} blocks`, offset: [-10, -58], opacity: appear(t, 1) },
    ...values.map((_, i): SceneLabel => ({ id: `name-${i}`, kind: 'name', anchor: [oddsX(i, CHOICES), ODDS_Y, 0.2], text: names[i], opacity: bars })),
    ...values.map((p, i): SceneLabel => ({ id: `odds-${i}`, kind: 'value', anchor: [oddsX(i, CHOICES), ODDS_Y + p * FULL + 0.32, 0], text: percent(p), opacity: bars })),
    { id: 'temperature', kind: 'note', anchor: [oddsX(0, CHOICES) - 0.5, ODDS_Y + 0.6, 0], text: `Temperature ${temperatureAt(t)}`, offset: [-120, -20], opacity: appear(t, cues.temperature + 0.6) * leave(t, cues.cut - 0.7) },
    { id: 'cut', kind: 'note', anchor: [oddsX(CHOICES - 1, CHOICES) + 0.4, ODDS_Y + 0.2, 0], text: `${shapes[1].tokensFor80 - CHOICES} more tokens`, hint: 'then the rest are cut', offset: [70, -50], opacity: appear(t, cues.cut + 1.2) * leave(t, cues.cache - 0.7) },
    { id: 'stored', kind: 'note', anchor: [places[0].x, -0.9, 0], text: 'Stored keys', hint: `block ${data.heads[0].block}, one set`, offset: [30, 60], opacity: appear(t, cues.cache + 2.4) },
  ];
}
