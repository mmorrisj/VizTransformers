import { update } from '../data/more';
import { m, percent, words } from '../data/model';
import { sizes } from '../theme';
import type { SceneLabel } from './labels/types';
import { appear, leave, mixAll, row, tileWidth } from './layout';
import { MINI, miniY, MiniTower } from './MiniTower';
import { OddsBar, Slab, Tile, Vector } from './parts';

/** Lesson 6: one training example, the loss, the backward pass, and what a few real steps changed. */

export const cues = { example: 0, loss: 12, backward: 25, nudge: 38, repeat: 53, spill: 69, tooLarge: 83, memory: 95, end: 109 } as const;

export const TOWER_X = -3.1;
const ROW = 0.5; // the token row is drawn at half size, to match the tower
const places = row(words);
export const ANSWER = { x: 1.4, y: 0 };
const FRONT = MINI.depth / 2 + 0.2;
const { width, gap } = sizes.odds;
export const ODDS = { x: 3.7, y: 3.2, full: 4.4 };
const names = update.watched.map((w) => w.trim());
export const TARGET = names.indexOf(update.target.trim());
const oddsX = (i: number) => ODDS.x + (i - (names.length - 1) / 2) * (width + gap * 0.7);
const last = update.steps.length - 1;

/** Which training step is on screen, and how far to the next. */
const EACH = 1.4;
export function progress(t: number): number {
  return Math.min(last, Math.max(0, (t - cues.repeat - 1) / EACH));
}
export function oddsAt(t: number): number[] {
  const p = progress(t);
  const from = Math.min(Math.floor(p), last - 1);
  return mixAll(update.steps[from].p, update.steps[from + 1].p, p - from);
}

/** A few weights and the change made to them. The change is far too small to see beside them, so it is enlarged. */
export const PATCH = { x: 28, width: 9, weights: 1.7, change: -1.5 };
const largest = (v: readonly number[]) => Math.max(...v.map(Math.abs));
/** How many times larger the change is drawn, to one figure. */
export const enlarged = Number((largest(update.patch.weights) / largest(update.patch.change)).toPrecision(1));

/** Other prompts, before and after. None was trained on. */
export const SPILL = { x: -30, pitch: 4.7, y: 0.6, full: 3.6 };
const spillX = (i: number) => SPILL.x + (i - (update.others.length - 1) / 2) * SPILL.pitch;
const PAIR = 0.75;
/** A prompt in lines short enough to read. */
const lines = (text: string) => text.split(' ').reduce<string[]>((all, w) => (all.length && (all[all.length - 1] + w).length < 20 ? [...all.slice(0, -1), `${all[all.length - 1]} ${w}`] : [...all, w]), []);

/** What training keeps in memory: four numbers for every weight. */
export const MEMORY = { x: 60, y: 0, height: 2.4 };
const kept = ['Weights', 'Gradients', 'AdamW average 1', 'AdamW average 2'];
const keptX = (i: number) => MEMORY.x + (i - 1.5) * 2.6;
export const gigabytes = (m.params.total * 4) / 1e9;

export function TrainScene({ t }: { t: number }) {
  const main = Math.max(leave(t, cues.nudge + 0.6), appear(t, cues.repeat - 0.1, 0.6) * leave(t, cues.spill + 0.6));
  const odds = appear(t, cues.loss + 0.6);
  const patch = appear(t, cues.nudge) * leave(t, cues.repeat + 0.6);
  const spill = appear(t, cues.spill) * leave(t, cues.memory + 0.6);
  const large = appear(t, cues.tooLarge + 1.5, 1.2);
  const memory = appear(t, cues.memory);
  // The gradient is worked out from the top block down.
  const reached = (block: number) => appear(t, cues.backward + 1 + (m.blocks - 1 - block) * 0.3);
  const p = progress(t);
  const pulse = p > 0 && p < last ? 1 - (p % 1) : 0;
  return (
    <>
      {main > 0 && (
        <>
          <MiniTower x={TOWER_X} opacity={main * appear(t, 1.2)} training={reached} table={appear(t, cues.backward + 8.6)} lit={(b) => Math.max(pulse, appear(t, cues.loss + b * 0.05, 0.4) * leave(t, cues.loss + 0.6 + b * 0.05, 0.4))} />
          <group position={[TOWER_X, 0, FRONT]} scale={ROW}>
            {words.map((w, i) => (
              <Tile key={i} text={w} width={places[i].w} position={[places[i].x, 0, 0]} opacity={main * appear(t, 0.2)} />
            ))}
          </group>
          <Tile text={names[TARGET]} width={tileWidth(names[TARGET])} position={[ANSWER.x, ANSWER.y, FRONT]} opacity={main * appear(t, 3)} focus={1} />
          {oddsAt(t).map((v, i) => (
            <OddsBar key={i} height={Math.max(0.02, v * ODDS.full)} position={[oddsX(i), ODDS.y, 0]} opacity={main * odds} />
          ))}
        </>
      )}

      <Vector values={update.patch.weights} tone="weights" position={[PATCH.x, PATCH.weights, 0]} width={PATCH.width} height={0.95} opacity={patch} />
      <Vector values={update.patch.change} tone="training" position={[PATCH.x, PATCH.change, 0]} width={PATCH.width} height={0.95} opacity={patch * appear(t, cues.nudge + 3)} />

      {spill > 0 &&
        update.others.map((o, i) => {
          const after = o.after + (update.tooLarge.others[i] - o.after) * large;
          return (
            <group key={o.text}>
              {lines(`${o.text} …`).map((line, k) => (
                <Tile key={line} text={line} width={3.2} position={[spillX(i), SPILL.y - 1.7 - k * 0.52, 0]} opacity={spill * appear(t, cues.spill + 0.4 + i * 0.6)} />
              ))}
              <OddsBar height={Math.max(0.02, o.before * SPILL.full)} position={[spillX(i) - PAIR, SPILL.y, 0]} opacity={spill * appear(t, cues.spill + 0.8 + i * 0.6)} />
              <OddsBar height={Math.max(0.02, after * SPILL.full * appear(t, cues.spill + 3.2 + i * 0.6, 1.2))} position={[spillX(i) + PAIR, SPILL.y, 0]} opacity={spill * appear(t, cues.spill + 3 + i * 0.6)} />
            </group>
          );
        })}

      {kept.map((name, i) => (
        <Slab key={name} solid={i === 0} size={[1.9, MEMORY.height, 1.2]} position={[keptX(i), MEMORY.y + MEMORY.height / 2, 0]} opacity={memory * appear(t, cues.memory + 0.6 + i * 1.2)} training={i === 0 ? 1 : 0} />
      ))}
    </>
  );
}

export function trainLabels(t: number): SceneLabel[] {
  const main = Math.max(leave(t, cues.nudge - 0.7), appear(t, cues.repeat + 0.6) * leave(t, cues.spill - 0.7));
  const odds = main * appear(t, cues.loss + 1);
  const patch = appear(t, cues.nudge + 0.8) * leave(t, cues.repeat - 0.7);
  const spill = appear(t, cues.spill + 0.8) * leave(t, cues.memory - 0.7);
  const now = oddsAt(t);
  const step = Math.floor(progress(t) + 1e-6);
  const large = t >= cues.tooLarge + 2.1;
  return [
    { id: 'answer', kind: 'note', anchor: [ANSWER.x + 0.5, ANSWER.y, FRONT], text: 'The known next token', offset: [100, 24], opacity: main * appear(t, 3.6) },
    ...names.map((w, i): SceneLabel => ({ id: `name-${w}`, kind: 'name', anchor: [oddsX(i), ODDS.y, 0.2], text: w, opacity: odds })),
    ...names.map((w, i): SceneLabel => ({ id: `odds-${w}`, kind: 'value', anchor: [oddsX(i), ODDS.y + now[i] * ODDS.full + 0.3, 0], text: percent(now[i], now[i] < 0.01 ? 1 : 0), opacity: odds })),
    { id: 'loss', kind: 'value', anchor: [ODDS.x, ODDS.y - 1.1, 0], text: `Step ${step} of ${last} · loss ${update.steps[step].loss.toFixed(1)}`, opacity: odds * appear(t, cues.loss + 3) },
    { id: 'top', kind: 'note', anchor: [TOWER_X - MINI.width / 2, miniY(m.blocks - 1), 0], text: 'Starts at the top', offset: [-20, -40], opacity: main * appear(t, cues.backward + 1.2) * leave(t, cues.nudge - 0.7) },
    { id: 'weights', kind: 'name', anchor: [PATCH.x, PATCH.weights - 1.1, 0], text: `${update.patch.weights.length} of the weights in block ${update.block}`, opacity: patch },
    { id: 'change', kind: 'name', anchor: [PATCH.x, PATCH.change - 1.1, 0], text: `The change to each, drawn ${enlarged.toLocaleString('en-US')} times larger`, opacity: patch * appear(t, cues.nudge + 3.2) },
    ...update.others.flatMap((o, i): SceneLabel[] => {
      const after = large ? update.tooLarge.others[i] : o.after;
      return [
        { id: `before-name-${i}`, kind: 'name', anchor: [spillX(i) - PAIR, SPILL.y, 0.2], text: 'before', opacity: spill * appear(t, cues.spill + 1 + i * 0.6) },
        { id: `after-name-${i}`, kind: 'name', anchor: [spillX(i) + PAIR, SPILL.y, 0.2], text: 'after', opacity: spill * appear(t, cues.spill + 3.2 + i * 0.6) },
        { id: `before-${i}`, kind: 'value', anchor: [spillX(i) - PAIR, SPILL.y + o.before * SPILL.full + 0.3, 0], text: percent(o.before), opacity: spill * appear(t, cues.spill + 1 + i * 0.6) },
        { id: `after-${i}`, kind: 'value', anchor: [spillX(i) + PAIR, SPILL.y + after * SPILL.full + 0.3, 0], text: percent(after), opacity: spill * appear(t, cues.spill + 4 + i * 0.6) },
        { id: `word-${i}`, kind: 'value', anchor: [spillX(i), SPILL.y - 1.05, 0], text: `odds of "${o.word}"`, opacity: spill * appear(t, cues.spill + 1 + i * 0.6) },
      ];
    }),
    ...kept.map((name, i): SceneLabel => ({ id: `kept-${i}`, kind: 'name', anchor: [keptX(i), MEMORY.y - 0.1, 0.6], text: name, opacity: appear(t, cues.memory + 1 + i * 1.2) })),
    ...kept.map((_, i): SceneLabel => ({ id: `size-${i}`, kind: 'value', anchor: [keptX(i), MEMORY.y + MEMORY.height + 0.35, 0], text: `${gigabytes.toFixed(1)} GB`, opacity: appear(t, cues.memory + 1 + i * 1.2) })),
  ];
}
