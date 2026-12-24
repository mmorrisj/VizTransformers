import { useMemo, useRef } from 'react';
import { useStore } from 'zustand';
import { exerciseAddress, exerciseFor } from '../lessons/exercises';
import type { LessonHead, LessonScript } from '../lessons/types';
import { LabelOverlay } from '../scene/labels/LabelOverlay';
import { LabelProjector } from '../scene/labels/LabelProjector';
import { DEFAULT_POSE, Stage } from '../scene/Stage';
import { cameraAt } from '../timeline/camera';
import { createPlayback } from '../timeline/playback';
import { calmTime } from '../timeline/reducedMotion';
import { usePlaybackClock } from '../timeline/usePlaybackClock';
import { CaptionPanel } from './CaptionPanel';
import { Legend } from './Legend';
import { LessonPicker, lessonAddress } from './LessonPicker';
import { PanelCard } from './PanelCard';
import { SummaryCard } from './SummaryCard';
import { Transport } from './Transport';
import { useCovered } from './useCovered';
import { useLessonKeys } from './useLessonKeys';
import { useReducedMotion } from './useReducedMotion';
import { ViewControls } from './ViewControls';

/** `?t=12.5` starts at that time and `?play=1` starts playing. Handy for checking one moment. */
function startFromAddress(playback: ReturnType<typeof createPlayback>): void {
  const params = new URLSearchParams(window.location.search);
  const t = Number(params.get('t'));
  if (Number.isFinite(t) && t > 0) playback.getState().seek(t);
  if (params.get('play') === '1') playback.getState().play();
}

/**
 * Plays one lesson. Everything on screen is worked out from the script and the
 * current time, so the caption, the panel and the scene cannot fall out of step.
 */
export function LessonPlayer({ script, lessons, next }: { script: LessonScript; lessons: readonly LessonHead[]; next?: LessonHead }) {
  const exercise = exerciseFor(script.id);
  const playback = useMemo(() => {
    const store = createPlayback(script);
    startFromAddress(store);
    return store;
  }, [script]);
  usePlaybackClock(playback);
  useLessonKeys(playback);

  const time = useStore(playback, (s) => s.time);
  const playing = useStore(playback, (s) => s.playing);
  const stepIndex = useStore(playback, (s) => s.stepIndex);
  const { steps, Scene } = script;
  const step = steps[stepIndex];

  const calm = useReducedMotion();
  // With reduced motion, each step is one finished still picture and the camera cuts between views.
  const t = calm ? calmTime(script, time) : time;
  const pose = cameraAt(steps, t, DEFAULT_POSE);
  const labels = script.labels(t).filter((l) => (l.opacity ?? 1) > 0);
  const forms = script.forms.filter((f) => f.at <= t).map((f) => f.id);

  const side = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLDivElement>(null);
  const dock = useRef<HTMLDivElement>(null);
  const aside = useRef<HTMLDivElement>(null);
  const covered = useCovered(side, head, dock, aside);
  const overlay = useRef<HTMLDivElement>(null);

  return (
    <div className={calm ? 'stage calm' : 'stage'}>
      <Stage pose={pose} covered={covered} still={!playing}>
        <Scene t={t} />
        <LabelProjector labels={labels} overlay={overlay} />
      </Stage>
      <LabelOverlay labels={labels} ref={overlay} />

      <div className="side" ref={side}>
        <header className="panel title-panel">
          <h1>{script.title}</h1>
          <p>{script.principle}</p>
          <LessonPicker lessons={lessons} current={script.id} />
          <ViewControls calm={calm} />
        </header>
        <Legend forms={forms} />
      </div>
      <div className="right" ref={aside}>
        {step.panel && <PanelCard panel={step.panel} />}
      </div>

      <div className="headline" ref={head}>
        {time >= script.duration ? (
          <SummaryCard
            summary={script.summary}
            next={next && { title: next.title, href: lessonAddress(next.id) }}
            onReplay={() => playback.getState().play()}
            exercise={exercise && { title: exercise.title.split(':')[0], href: exerciseAddress(exercise) }}
          />
        ) : (
          <CaptionPanel step={step} index={stepIndex} count={steps.length} />
        )}
      </div>
      <div className="dock" ref={dock}>
        <Transport playback={playback} steps={steps} />
      </div>
    </div>
  );
}
