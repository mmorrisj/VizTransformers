import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { visible } from '../data/more';
import type { CameraPose, FormId } from '../lessons/types';
import { LabelOverlay } from '../scene/labels/LabelOverlay';
import { LabelProjector } from '../scene/labels/LabelProjector';
import type { SceneLabel } from '../scene/labels/types';
import { Stage } from '../scene/Stage';
import { Legend } from '../ui/Legend';
import { useCovered } from '../ui/useCovered';
import { useReducedMotion } from '../ui/useReducedMotion';
import { ViewControls } from '../ui/ViewControls';
import { openResult, type AttentionResult, type OddsResult, type Result, type TuningResult } from './result';
import { attentionPose, ShownAttention, shownAttentionLabels } from './ShownAttention';
import { marksUsed, oddsPose, ShownOdds, shownOddsLabels } from './ShownOdds';
import { ShownTuning, shownTuningLabels, stages, tuningPose } from './ShownTuning';

/** True in a notebook's output. There, the wheel must scroll the notebook, not zoom the picture. */
const embedded = window.self !== window.top;

/** The frame round a result: a title, the scene and its controls. Narrow enough for the output of a notebook cell. */
function Frame({ title, text, pose, forms, scene, labels, controls }: { title: string; text: string; pose: CameraPose; forms: readonly FormId[]; scene: ReactNode; labels: SceneLabel[]; controls: ReactNode }) {
  const calm = useReducedMotion();
  const side = useRef<HTMLDivElement>(null);
  const aside = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLDivElement>(null);
  const dock = useRef<HTMLDivElement>(null);
  const overlay = useRef<HTMLDivElement>(null);
  const covered = useCovered(side, head, dock, aside);
  return (
    <div className={calm ? 'stage shown calm' : 'stage shown'} onWheelCapture={embedded ? (e) => e.stopPropagation() : undefined}>
      <Stage pose={pose} covered={covered} still>
        {scene}
        <LabelProjector labels={labels} overlay={overlay} />
      </Stage>
      <LabelOverlay labels={labels} ref={overlay} />
      <header className="shown-head" ref={head}>
        <h1>{title}</h1>
        <p aria-live="polite">{text}</p>
      </header>
      <div className="shown-dock" ref={dock}>
        <div className="panel shown-controls">
          {controls}
          <ViewControls />
        </div>
        <Legend forms={forms} />
      </div>
    </div>
  );
}

function Menu({ label, value, count, onChange }: { label: string; value: number; count: number; onChange: (v: number) => void }) {
  return (
    <label className="picker">
      {label}
      <select value={value} onChange={(e) => onChange(Number(e.target.value))}>
        {Array.from({ length: count }, (_, i) => (
          <option key={i} value={i}>
            {i}
          </option>
        ))}
      </select>
    </label>
  );
}

/** Moves through the recorded stages. Left out when there is only one. */
function Slider({ text, last, value, onChange }: { text: string; last: number; value: number; onChange: (v: number) => void }) {
  if (last === 0) return null;
  return (
    <label className="picker shown-slider">
      {text}
      <input type="range" className="scrubber" min={0} max={last} step={1} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  );
}

function AttentionPage({ result }: { result: AttentionResult }) {
  const [block, setBlock] = useState(result.block);
  const [head, setHead] = useState(result.head);
  const pose = useMemo(() => attentionPose(result), [result]);
  const labels = useMemo(() => shownAttentionLabels(result, block, head), [result, block, head]);
  return (
    <Frame
      title={`Your sentence in ${result.model}`}
      text={`Where "${visible(result.tokens[result.from])}" takes information from, in block ${block}, head ${head}.`}
      pose={pose}
      forms={['token', 'focus', 'attention']}
      scene={<ShownAttention result={result} block={block} head={head} />}
      labels={labels}
      controls={
        <>
          <Menu label="Block" value={block} count={result.shares.length} onChange={setBlock} />
          <Menu label="Head" value={head} count={result.shares[0].length} onChange={setHead} />
        </>
      }
    />
  );
}

function TuningPage({ result }: { result: TuningResult }) {
  const last = stages(result) - 1;
  const [stage, setStage] = useState(last);
  const pose = useMemo(() => tuningPose(result), [result]);
  const labels = useMemo(() => shownTuningLabels(result, stage), [result, stage]);
  return (
    <Frame
      title={`Your results on ${result.model}`}
      text={`Columns: ${result.labels.map((x, i) => `${i + 1} ${x}`).join(', ')}. The amber slab is longer when more weights train.`}
      pose={pose}
      forms={['score', 'training']}
      scene={<ShownTuning result={result} stage={stage} />}
      labels={labels}
      controls={
        <Slider text={`Training so far: ${stage === 0 ? 'none' : stage === last ? 'finished' : `score ${stage} of ${last}`}`} last={last} value={stage} onChange={setStage} />
      }
    />
  );
}

function OddsPage({ result }: { result: OddsResult }) {
  const last = result.stages.length - 1;
  const [stage, setStage] = useState(last);
  const pose = useMemo(() => oddsPose(result), [result]);
  const marks = useMemo(() => marksUsed(result), [result]);
  const labels = useMemo(() => shownOddsLabels(result, stage), [result, stage]);
  const outlined = result.tokens !== undefined || result.panels.some((p) => p.mark?.some((x) => x !== null));
  return (
    <Frame
      title={`${result.title}, ${result.model}`}
      text={result.text + marks}
      pose={pose}
      forms={['token', 'odds', ...(outlined ? (['focus'] as const) : [])]}
      scene={<ShownOdds result={result} stage={stage} />}
      labels={labels}
      controls={<Slider text={result.stages[stage].replace(/^./, (c) => c.toUpperCase())} last={last} value={stage} onChange={setStage} />}
    />
  );
}

/** `?show=attention#…`, `?show=tuning#…` or `?show=odds#…`, opened from an exercise notebook. */
export function ShowPage({ view }: { view: string }) {
  const [state, setState] = useState<{ result?: Result; problem?: string }>({});
  useEffect(() => {
    const read = () => {
      openResult(view, window.location.hash.slice(1)).then(
        (result) => setState({ result }),
        (e: Error) => setState({ problem: e.message }),
      );
    };
    read();
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, [view]);
  if (state.problem) {
    return (
      <main className="message">
        <div role="alert">{state.problem}</div>
      </main>
    );
  }
  if (!state.result) return null;
  // Keyed by the address, so that a new result in the same tab starts from its own settings.
  const key = window.location.hash;
  if (state.result.view === 'attention') return <AttentionPage key={key} result={state.result} />;
  if (state.result.view === 'odds') return <OddsPage key={key} result={state.result} />;
  return <TuningPage key={key} result={state.result} />;
}
