import { describe, expect, it } from 'vitest';
import { createPlayback } from './playback';

const script = { duration: 28, steps: [0, 9, 14.5, 19].map((at) => ({ id: `at-${at}`, at, caption: '' })) };
const FRAME = 1 / 64;
const fresh = () => createPlayback(script);

/** Advance by whole frames until `seconds` of real time have passed. */
function run(p: ReturnType<typeof createPlayback>, seconds: number) {
  for (let i = 0; i < Math.round(seconds / FRAME); i++) p.getState().tick(FRAME);
}

describe('playback controls', () => {
  it('starts paused at the beginning, at normal speed', () => {
    expect(fresh().getState()).toMatchObject({ time: 0, playing: false, speed: 1, stepIndex: 0 });
  });

  it('does not move while paused', () => {
    const p = fresh();
    run(p, 3);
    expect(p.getState().time).toBe(0);
  });

  it('stops at the end and pauses itself', () => {
    const p = fresh();
    p.getState().play();
    run(p, script.duration + 5);
    expect(p.getState()).toMatchObject({ time: script.duration, playing: false });
  });

  it('starts again from the beginning when play is pressed at the end', () => {
    const p = fresh();
    p.getState().seek(script.duration);
    p.getState().play();
    expect(p.getState()).toMatchObject({ time: 0, playing: true });
  });

  it('keeps seeks inside the script', () => {
    const p = fresh();
    p.getState().seek(-4);
    expect(p.getState().time).toBe(0);
    p.getState().seek(1000);
    expect(p.getState().time).toBe(script.duration);
  });

  it('tracks the current step as time moves', () => {
    const p = fresh();
    p.getState().seek(10);
    expect(p.getState().stepIndex).toBe(1);
  });

  it('moves to the start of the next step, and stays on the last one', () => {
    const p = fresh();
    p.getState().nextStep();
    expect(p.getState()).toMatchObject({ time: 9, stepIndex: 1 });
    p.getState().seek(20);
    p.getState().nextStep();
    expect(p.getState()).toMatchObject({ time: 20, stepIndex: 3 });
  });

  it('goes back to the start of this step, or to the previous step if already there', () => {
    const p = fresh();
    p.getState().seek(12);
    p.getState().previousStep();
    expect(p.getState().time).toBe(9);
    p.getState().previousStep();
    expect(p.getState().time).toBe(0);
    p.getState().previousStep();
    expect(p.getState().time).toBe(0);
  });

  it('restart goes to the beginning and keeps playing or paused as it was', () => {
    const p = fresh();
    p.getState().seek(12);
    p.getState().restart();
    expect(p.getState()).toMatchObject({ time: 0, playing: false, stepIndex: 0 });
  });

  it('toggles between playing and paused', () => {
    const p = fresh();
    p.getState().toggle();
    expect(p.getState().playing).toBe(true);
    p.getState().toggle();
    expect(p.getState().playing).toBe(false);
  });

  it('only accepts the speeds on offer', () => {
    const p = fresh();
    p.getState().setSpeed(7);
    expect(p.getState().speed).toBe(1);
    p.getState().setSpeed(0.5);
    expect(p.getState().speed).toBe(0.5);
  });

  it('ignores a frame that reports a negative or broken length', () => {
    const p = fresh();
    p.getState().seek(5);
    p.getState().play();
    p.getState().tick(-1);
    p.getState().tick(Number.NaN);
    expect(p.getState().time).toBe(5);
  });
});
