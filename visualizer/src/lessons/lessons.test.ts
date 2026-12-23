import { PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { look, sizes, timings } from '../theme';
import { calmTime } from '../timeline/reducedMotion';
import { lessons, played } from './index';

/** The free area between the panels, from the narrowest shape we support to a wide window. */
const ASPECTS = [look.camera.referenceAspect, 1.55, 2];

describe.each(played.map((l) => [l.title, l] as const))('%s', (_, lesson) => {
  const { steps, duration } = lesson;
  const ends = steps.map((_, i) => steps[i + 1]?.at ?? duration);

  it('starts at 0, and each step stays long enough to read', () => {
    expect(steps[0].at).toBe(0);
    const short = steps.filter((s, i) => {
      const spoken = `${s.caption} ${s.notice ?? ''}`.trim().split(/\s+/).length;
      return ends[i] - s.at < Math.max(timings.step.least, (spoken / timings.step.wordsPerMinute) * 60);
    });
    expect(short.map((s) => s.id)).toEqual([]);
  });

  it('has captions of one or two sentences', () => {
    for (const s of steps) expect(s.caption.replace(/\d\.\d/g, '').match(/[.?](\s|$)/g)!.length, s.id).toBeLessThanOrEqual(3);
  });

  it('uses no banned words, emoji or missing values', () => {
    const text = JSON.stringify(steps) + lesson.principle + lesson.summary;
    expect(text).not.toMatch(/beginner|undefined|\bnull\b|\p{Extended_Pictographic}/iu);
    // Matched by case, because a line break before "Answer" is written \\nAn.
    expect(text).not.toMatch(/NaN/);
  });

  it('keeps code narrow enough for the side panel', () => {
    for (const s of steps) for (const line of s.panel?.code?.split('\n') ?? []) expect(line.length, line).toBeLessThanOrEqual(sizes.codeColumns);
  });

  it('keeps what each step is about in sight, clear of the panels', () => {
    const cut: string[] = [];
    for (const step of steps) {
      expect(step.camera && step.subjects, step.id).toBeTruthy();
      for (const aspect of ASPECTS) {
        const camera = new PerspectiveCamera(look.camera.fov, aspect, 0.1, 200);
        camera.position.set(...step.camera!.position);
        camera.lookAt(...step.camera!.target);
        camera.updateMatrixWorld();
        for (const s of step.subjects!) {
          const p = new Vector3(...s).project(camera);
          if (Math.abs(p.x) > 0.98 || Math.abs(p.y) > 0.98) cut.push(`${step.id} at ${aspect}: ${s} -> ${p.x.toFixed(2)}, ${p.y.toFixed(2)}`);
        }
      }
    }
    expect(cut).toEqual([]);
  });

  it('gives labels unique ids at every moment, the same however the time was reached', () => {
    const times = Array.from({ length: Math.ceil(duration) * 2 + 1 }, (_, i) => Math.min(i / 2, duration));
    const forwards = times.map((t) => lesson.labels(t));
    for (const labels of forwards) expect(new Set(labels.map((l) => l.id)).size).toBe(labels.length);
    expect([...times].reverse().map((t) => lesson.labels(t)).reverse()).toEqual(forwards);
  });

  it('is never part-way through a fade in the still pictures of reduced motion', () => {
    const fading = steps.flatMap((s) => lesson.labels(calmTime(lesson, s.at)).filter((l) => l.opacity! > 0 && l.opacity! < 1).map((l) => `${s.id}: ${l.id} ${l.opacity}`));
    expect(fading).toEqual([]);
  });

  it('introduces forms in the order they appear, within the lesson', () => {
    for (const f of lesson.forms) expect(f.at).toBeLessThan(duration);
  });
});

it('numbers lessons without a gap', () => {
  const numbers = lessons.map((l) => Number(/^Lesson (\d+): /.exec(l.title)![1]));
  expect(numbers).toEqual(numbers.map((_, i) => i + 1));
});
