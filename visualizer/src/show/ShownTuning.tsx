import { count, percent } from '../data/model';
import { frontView } from '../lessons/views';
import type { SceneLabel } from '../scene/labels/types';
import { ScoreGrid, Slab } from '../scene/parts';
import { sizes } from '../theme';
import type { TuningResult } from './result';

/** Runs side by side: held-out examples as squares, and below them a slab as long as the number of weights trained. */

const { cell } = sizes.score;
const SLAB_Y = -2.1;

const pitch = (r: TuningResult) => Math.max(4.2, r.labels.length * cell + 1.6);
const runX = (r: TuningResult, i: number) => (i - (r.runs.length - 1) / 2) * pitch(r);
const tallest = (r: TuningResult) => Math.max(...r.heldOut) * cell;
/** How many recorded scores the slider moves through. A shorter run stays on its last one. */
export const stages = (r: TuningResult) => Math.max(...r.runs.map((x) => x.scores.length));
const at = (r: TuningResult, run: number, stage: number) => r.runs[run].scores[Math.min(stage, r.runs[run].scores.length - 1)];

export function tuningPose(r: TuningResult) {
  const height = tallest(r) + 5;
  return frontView(0, tallest(r) / 2 - 1.2, Math.max(height * 1.75, r.runs.length * pitch(r) * 1.12));
}

export function ShownTuning({ result: r, stage }: { result: TuningResult; stage: number }) {
  const most = Math.max(1, ...r.runs.map((x) => x.weights));
  return (
    <>
      {r.runs.map((run, i) => (
        <group key={i}>
          <ScoreGrid byTeam={at(r, i, stage).right} of={r.heldOut} x={runX(r, i)} y={0} />
          {run.weights > 0 && <Slab solid size={[Math.max(0.04, (run.weights / most) * (pitch(r) - 1.2)), 0.22, 0.4]} position={[runX(r, i), SLAB_Y, 0]} training={1} />}
        </group>
      ))}
    </>
  );
}

export function shownTuningLabels(r: TuningResult, stage: number): SceneLabel[] {
  const of = r.heldOut.reduce((a, b) => a + b, 0);
  return r.runs.flatMap((run, i): SceneLabel[] => {
    const x = runX(r, i);
    const now = at(r, i, stage);
    const right = now.right.reduce((a, b) => a + b, 0);
    const share = run.weights / r.total;
    return [
      { id: `score-${i}`, kind: 'value', anchor: [x, tallest(r) + 0.15, 0], text: `${right} of ${of} right${run.weights === 0 ? '' : now.step ? `, step ${now.step}` : ', before training'}` },
      ...r.labels.map((_, k): SceneLabel => ({ id: `column-${i}-${k}`, kind: 'value', anchor: [x + (k - (r.labels.length - 1) / 2) * cell, -0.42, 0], text: String(k + 1) })),
      { id: `name-${i}`, kind: 'value', anchor: [x, -1.15, 0], text: run.name },
      { id: `weights-${i}`, kind: 'name', anchor: [x, SLAB_Y - 0.2, 0], text: run.weights === 0 ? 'No weights trained' : `${count(run.weights)} weights (${percent(share, share < 0.0005 ? 4 : 2)})` },
    ];
  });
}
