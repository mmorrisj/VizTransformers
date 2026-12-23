import { finalScore, prompting, RANK, runs, teams } from '../data/more';
import { count, m, percent } from '../data/model';
import type { SceneLabel } from './labels/types';
import { appear, leave, tileWidth } from './layout';
import { MINI, MINI_TOP, MiniTower } from './MiniTower';
import { ScoreGrid, Slab, Tile } from './parts';

/** Lesson 7: one small task, taught to the model three ways. What trains is amber. */

export const cues = { task: 0, full: 15, lora: 31, matrices: 46, head: 61, compare: 76, end: 91 } as const;

export const TOWER_X = -2.7;
export const GRID = { x: 3.4, y: 2.6 };
const FRONT = MINI.depth / 2 + 0.2;
const ticket = `Ticket: ${prompting.example.ticket}  Team: ?`;

/** Which of a run's recorded scores is on screen, counting up from the first over a few seconds. */
const PER_SCORE = 1.2;
const scoreAt = (run: (typeof runs)[keyof typeof runs], t: number, start: number) => run.scores[Math.min(run.scores.length - 1, Math.max(0, Math.floor((t - start) / PER_SCORE)))];
const SCORES_FROM = 4;
function shown(t: number) {
  if (t < cues.full) return { run: runs.full, score: runs.full.scores[0], from: 4 };
  if (t < cues.lora) return { run: runs.full, score: scoreAt(runs.full, t, cues.full + SCORES_FROM), from: cues.full };
  if (t < cues.head) return { run: runs.lora, score: scoreAt(runs.lora, t, cues.lora + SCORES_FROM), from: cues.lora };
  return { run: runs.head, score: scoreAt(runs.head, t, cues.head + SCORES_FROM), from: cues.head };
}

/** q_proj and the two LoRA matrices beside it, all to the same scale. */
export const BESIDE = { x: 30, side: 3.4 };
const thin = (RANK / m.width) * BESIDE.side;
export const FRAME = { w: BESIDE.x - 2.4, b: BESIDE.x + 1.1, a: BESIDE.x + 3.6 };

export const COMPARE = { x: -30, pitch: 3.6, y: 0 };
export const methods = [
  { id: 'full', name: 'Full', run: runs.full },
  { id: 'lora', name: 'LoRA', run: runs.lora },
  { id: 'head', name: 'New head', run: runs.head },
].map((x, i) => ({ ...x, x: COMPARE.x + (i - 1) * COMPARE.pitch, score: finalScore(x.run) }));

export function TuneScene({ t }: { t: number }) {
  const main = Math.max(leave(t, cues.matrices + 0.6), appear(t, cues.head - 0.1, 0.6) * leave(t, cues.compare + 0.6));
  const full = appear(t, cues.full + 0.8, 1.2) * leave(t, cues.lora + 0.2, 1);
  const adapters = appear(t, cues.lora + 1.6) * leave(t, cues.head - 0.7);
  const head = appear(t, cues.head + 1.6);
  const beside = appear(t, cues.matrices) * leave(t, cues.head + 0.6);
  const compare = appear(t, cues.compare);
  const { score } = shown(t);
  return (
    <>
      {main > 0 && (
        <>
          <MiniTower x={TOWER_X} opacity={main * appear(t, 0.4)} training={() => full} table={full} adapters={adapters} />
          <Slab solid size={[1.1, 0.2, 0.9]} position={[TOWER_X, MINI_TOP + 0.35, 0]} opacity={main * head} training={1} />
          <Tile text={ticket} width={tileWidth(ticket) * 0.94} scale={1.2} position={[TOWER_X + 1.9, -0.2, FRONT]} opacity={main * appear(t, 1)} />
          <ScoreGrid byTeam={score.byTeam} x={GRID.x} y={GRID.y} opacity={main * appear(t, 5)} />
        </>
      )}

      <Slab solid size={[BESIDE.side, BESIDE.side, 0.2]} position={[FRAME.w, 0, 0]} opacity={beside} />
      <Slab solid size={[thin, BESIDE.side, 0.2]} position={[FRAME.b, 0, 0]} opacity={beside * appear(t, cues.matrices + 2.5)} training={1} />
      <Slab solid size={[BESIDE.side, thin, 0.2]} position={[FRAME.a, 0, 0]} opacity={beside * appear(t, cues.matrices + 2.5)} training={1} />

      {methods.map((x, i) => (
        <ScoreGrid key={x.id} byTeam={x.score.byTeam} x={x.x} y={COMPARE.y} opacity={compare * appear(t, cues.compare + 0.4 + i)} fill={appear(t, cues.compare + 0.8 + i, 1.2)} />
      ))}
    </>
  );
}

export function tuneLabels(t: number): SceneLabel[] {
  const main = Math.max(leave(t, cues.matrices - 0.7), appear(t, cues.head + 0.6) * leave(t, cues.compare - 0.7));
  const { run, score, from } = shown(t);
  const beside = appear(t, cues.matrices + 0.7) * leave(t, cues.head - 0.7);
  const compare = (i: number) => appear(t, cues.compare + 1 + i);
  const right = TOWER_X + MINI.width / 2;
  return [
    ...teams.map((team, i): SceneLabel => ({ id: `team-${team}`, kind: 'value', anchor: [GRID.x - 0.95, GRID.y - 0.45 - i * 0.42, 0], text: `${i + 1} ${team}`, opacity: main * appear(t, 5.4) })),
    { id: 'score', kind: 'value', anchor: [GRID.x, GRID.y + 3.75, 0], text: score.step ? `${score.right} of ${score.of} right after ${score.step} steps` : `${score.right} of ${score.of} right before training`, opacity: main * appear(t, 5.8) },
    { id: 'trains', kind: 'value', anchor: [TOWER_X, MINI_TOP + 0.9, 0], text: `${count(run.weights)} weights train`, opacity: main * appear(t, cues.full + 1.4) * (t >= cues.lora && t < cues.head ? appear(t, from + 2) : 1) },
    { id: 'adapters', kind: 'note', anchor: [right + 0.4, 8.2, 0.6], text: 'A and B', hint: 'beside every block', offset: [85, -10], opacity: main * appear(t, cues.lora + 2.4) * leave(t, cues.matrices - 0.7) },
    { id: 'frozen', kind: 'note', anchor: [TOWER_X - MINI.width / 2, 4, 0], text: 'Frozen', offset: [-30, -40], opacity: main * appear(t, cues.lora + 1.6) },
    { id: 'head', kind: 'note', anchor: [TOWER_X + 0.55, MINI_TOP + 0.35, 0.4], text: 'New head', hint: `${m.width} × ${teams.length}`, offset: [90, 6], opacity: main * appear(t, cues.head + 2.4) },
    { id: 'w', kind: 'name', anchor: [FRAME.w, -BESIDE.side / 2 - 0.1, 0.1], text: `W, frozen ${m.width} × ${m.width}`, opacity: beside },
    { id: 'plus', kind: 'value', anchor: [BESIDE.x + 0.1, 0, 0], text: '+', opacity: beside },
    { id: 'b', kind: 'name', anchor: [FRAME.b, -BESIDE.side / 2 - 0.1, 0.1], text: `B ${m.width} × ${RANK}`, opacity: beside * appear(t, cues.matrices + 3) },
    { id: 'times', kind: 'value', anchor: [BESIDE.x + 1.5, 0, 0], text: '×', opacity: beside * appear(t, cues.matrices + 3) },
    { id: 'a', kind: 'name', anchor: [FRAME.a, -0.15, 0.1], text: `A ${RANK} × ${m.width}`, opacity: beside * appear(t, cues.matrices + 3) },
    ...methods.map((x, i): SceneLabel => ({ id: `method-${x.id}`, kind: 'name', anchor: [x.x, COMPARE.y - 0.3, 0.1], text: x.name, opacity: compare(i) })),
    ...methods.map((x, i): SceneLabel => ({ id: `method-score-${x.id}`, kind: 'value', anchor: [x.x, COMPARE.y + 3.75, 0], text: `${x.score.right} of ${x.score.of}`, opacity: compare(i) })),
    ...methods.map((x, i): SceneLabel => ({ id: `method-weights-${x.id}`, kind: 'value', anchor: [x.x, COMPARE.y - 1.15, 0], text: `${percent(x.run.weights / m.params.total, x.id === 'full' ? 0 : x.id === 'lora' ? 2 : 4)} trains`, opacity: compare(i) })),
  ];
}
