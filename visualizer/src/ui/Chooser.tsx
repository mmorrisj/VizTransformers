import { useMemo, useRef, useState } from 'react';
import { exerciseAddress, exerciseFor } from '../lessons/exercises';
import type { LessonHead } from '../lessons/types';
import { goals, memoryBytes, methods, models, totalWeights, trainedWeights, type Fit, type GoalId, type MethodId } from '../lessons/methods';
import { view } from '../lessons/views';
import { count } from '../data/model';
import { ChooserScene, chooserLabels } from '../scene/ChooserScene';
import { LabelOverlay } from '../scene/labels/LabelOverlay';
import { LabelProjector } from '../scene/labels/LabelProjector';
import { Stage } from '../scene/Stage';
import { Legend } from './Legend';
import { LessonPicker } from './LessonPicker';
import { PanelCard } from './PanelCard';
import { useCovered } from './useCovered';
import { useReducedMotion } from './useReducedMotion';
import { ViewControls } from './ViewControls';

const FITS: Record<Fit, string> = { first: 'Try first', possible: 'Possible', poor: 'Poor fit' };
export const CHOOSER_VIEW = view(0, 4.1, 24.5);
const gigabytes = (bytes: number) => `${(bytes / 1e9).toLocaleString('en-US', { maximumFractionDigits: 1, minimumFractionDigits: 1 })} GB`;

/** Lesson 9. There is no timeline: the picture and the panel follow the goal, method and model that are picked. */
export function Chooser({ lesson, lessons }: { lesson: LessonHead; lessons: readonly LessonHead[] }) {
  const [goalId, setGoal] = useState<GoalId>(goals[0].id);
  const [methodId, setMethod] = useState<MethodId>('retrieval');
  const [size, setSize] = useState(0);
  const exercise = exerciseFor(lesson.id);
  const calm = useReducedMotion();
  const goal = goals.find((g) => g.id === goalId)!;
  const method = methods.find((x) => x.id === methodId)!;
  const shape = models[size];
  const [fit, why] = goal.fits[methodId];
  const trains = trainedWeights(methodId, shape);
  const labels = useMemo(() => chooserLabels(methodId, shape), [methodId, shape]);

  const side = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLDivElement>(null);
  const dock = useRef<HTMLDivElement>(null);
  const aside = useRef<HTMLDivElement>(null);
  const covered = useCovered(side, head, dock, aside);
  const overlay = useRef<HTMLDivElement>(null);

  return (
    <div className={calm ? 'stage calm' : 'stage'}>
      <Stage pose={CHOOSER_VIEW} covered={covered} still>
        <ChooserScene method={methodId} shape={shape} />
        <LabelProjector labels={labels} overlay={overlay} />
      </Stage>
      <LabelOverlay labels={labels} ref={overlay} />

      <div className="side" ref={side}>
        <header className="panel title-panel">
          <h1>{lesson.title}</h1>
          <p>{lesson.principle}</p>
          <LessonPicker lessons={lessons} current={lesson.id} />
          {exercise && (
            <a className="toggle exercise-link" href={exerciseAddress(exercise)} target="_blank" rel="noreferrer">
              {exercise.title}
            </a>
          )}
          <ViewControls calm={calm} />
        </header>
        <Legend forms={['token', 'weights', 'training']} />
      </div>
      <div className="right" ref={aside}>
        <PanelCard
          panel={{
            title: method.name,
            rows: [
              ['Weights in the model', count(totalWeights(shape))],
              ['Weights trained', count(trains)],
              [trains ? 'Memory to train' : 'Memory to run', `about ${gigabytes(memoryBytes(methodId, shape))}`],
              ['Tickets right, lessons 7 and 8', size === 0 ? method.tickets : 'not tried'],
            ],
            code: method.code,
            note: `The memory is for weights only: 2 bytes for each frozen weight and 16 for each one that trains. Values passing through come on top. The "Try first", "Possible" and "Poor fit" ratings are general guidance, not measurements.`,
          }}
        />
      </div>

      <div className="headline" ref={head}>
        <section className="panel caption" aria-live="polite">
          <div className="caption-step">
            {method.name}: {FITS[fit]}
          </div>
          <p className="caption-text">{why}</p>
        </section>
      </div>
      <div className="dock" ref={dock}>
        <div className="panel chooser">
          <div className="chooser-row">
            <label className="picker">
              Goal
              <select value={goalId} onChange={(e) => setGoal(e.target.value as GoalId)}>
                {goals.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="picker">
              Model
              <select value={size} onChange={(e) => setSize(Number(e.target.value))}>
                {models.map((s, i) => (
                  <option key={s.name} value={i}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <fieldset className="methods">
            <legend>Method</legend>
            {methods.map((x) => {
              const [f] = goal.fits[x.id];
              return (
                <button key={x.id} type="button" className="method" aria-pressed={x.id === methodId} onClick={() => setMethod(x.id)}>
                  <strong>{x.name}</strong>
                  <span className={`fit-${f}`}>{FITS[f]}</span>
                </button>
              );
            })}
          </fieldset>
        </div>
      </div>
    </div>
  );
}
