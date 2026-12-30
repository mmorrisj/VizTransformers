import { describe, expect, it } from 'vitest';
import { exerciseFor, exercises } from '../lessons/exercises';
import { lessons } from '../lessons';
import { openResult, readResult, type AttentionResult, type OddsResult, type TuningResult } from './result';
import { shownAttentionLabels } from './ShownAttention';
import { apart } from '../data/more';
import { marksUsed, shownOddsLabels } from './ShownOdds';
import { shownTuningLabels, stages } from './ShownTuning';

/** The same packing as exercises/src/show.py. */
async function pack(v: unknown): Promise<string> {
  const stream = new Blob([JSON.stringify(v)]).stream().pipeThrough(new CompressionStream('deflate'));
  const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
  return btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join('')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

const notebooks = import.meta.glob('../../../exercises/*.ipynb', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

const attention = { model: 'Test', tokens: ['The', ' cat', ' because', ' it'], from: 3, block: 1, head: 0, shares: [0, 1].map(() => [[100, 700, 0, 200], [1000, 0, 0, 0]]) };
const tuning = {
  model: 'Test',
  total: 1000,
  labels: ['Yes', 'No'],
  heldOut: [5, 3],
  runs: [
    { name: 'a', weights: 10, general: [3.1, 3.2], scores: [{ step: 0, right: [0, 0] }, { step: 5, right: [5, 2] }] },
    { name: 'b', weights: 1000, general: [3.1, 3.9], scores: [{ step: 0, right: [0, 1] }] },
  ],
};

describe('a result in a link', () => {
  it('comes back as it was sent', async () => {
    expect(await openResult('attention', await pack(attention))).toEqual({ ...attention, view: 'attention' });
    expect(await openResult('tuning', await pack(tuning))).toEqual({ ...tuning, view: 'tuning' });
  });

  it('gives a message for a damaged, empty or unknown link', async () => {
    const whole = await pack(attention);
    for (const packed of ['', 'nonsense!', whole.slice(0, whole.length / 2)]) await expect(openResult('attention', packed)).rejects.toThrow(/incomplete or damaged/);
    await expect(openResult('other', whole)).rejects.toThrow(/does not exist/);
    await expect(openResult('attention', await pack(null))).rejects.toThrow(/empty/);
  });

  it('will not unpack something far too large', async () => {
    await expect(openResult('attention', await pack('x'.repeat(5_000_000)))).rejects.toThrow(/damaged/);
  });

  it('turns away results the scenes could not draw', () => {
    const bad = (view: string, change: object) => () => readResult(view, { ...(view === 'attention' ? attention : tuning), ...change });
    expect(bad('attention', { tokens: Array(25).fill('a') })).toThrow(/shorter/);
    expect(bad('attention', { from: 0 })).toThrow(/after at least one/);
    expect(bad('attention', { from: 2 })).toThrow(/do not match/);
    expect(bad('attention', { head: 2 })).toThrow(/does not exist/);
    expect(bad('attention', { shares: [[['a', 1, 2, 3]]] })).toThrow(/do not match/);
    expect(bad('tuning', { labels: ['One'] })).toThrow(/2 to 6/);
    expect(bad('tuning', { heldOut: [5, 40] })).toThrow(/1 to 25/);
    expect(bad('tuning', { runs: [] })).toThrow(/1 to 4/);
    expect(bad('tuning', { runs: [{ ...tuning.runs[0], scores: [{ step: 0, right: [6, 0] }] }] })).toThrow(/do not match/);
    expect(bad('tuning', { runs: [{ ...tuning.runs[0], scores: [null] }] })).toThrow(/do not match/);
  });
});

describe('the numbers beside the picture', () => {
  it('shows shares worth reading, and what a token gives itself', () => {
    const r = readResult('attention', attention) as AttentionResult;
    expect(shownAttentionLabels(r, 1, 0).map((l) => l.text)).toEqual(['10%', '70%', '20% to itself']);
    expect(shownAttentionLabels(r, 1, 1).map((l) => l.text)).toEqual(['100%']);
  });

  it('shows a method that trains nothing without a step or a share', () => {
    const r = readResult('tuning', { ...tuning, runs: [{ ...tuning.runs[1], weights: 0 }] }) as TuningResult;
    const texts = shownTuningLabels(r, 0).map((l) => l.text);
    expect(texts).toContain('1 of 8 right');
    expect(texts).toContain('No weights trained');
  });

  it('counts right answers, and leaves a shorter run on its last score', () => {
    const r = readResult('tuning', tuning) as TuningResult;
    expect(stages(r)).toBe(2);
    const texts = shownTuningLabels(r, 1).map((l) => l.text);
    expect(texts).toContain('7 of 8 right, step 5');
    expect(texts).toContain('1 of 8 right, before training');
  });
});

describe('a set of odds', () => {
  const odds = {
    model: 'Test',
    title: 'Title',
    text: 'Text',
    tokens: ['A', ' b'],
    focus: [0, 1],
    stages: ['one', 'two'],
    panels: [{ name: 'p', note: 'n', bars: [[[' x', 0.004], [' y', 0.6]], [[' z', 0.0001]]], mark: [' y', null] }],
  };
  const bad = (change: object) => () => readResult('odds', { ...odds, ...change });
  const panel = (change: object) => ({ panels: [{ ...odds.panels[0], ...change }] });

  it('labels every bar at its stage, without rounding small odds to zero', () => {
    const r = readResult('odds', odds) as OddsResult;
    expect(shownOddsLabels(r, 0).map((l) => l.text)).toEqual(['0.4%', '60%', 'p', 'n']);
    expect(shownOddsLabels(r, 1).map((l) => l.text)).toEqual(['under 0.1%', 'p', 'n']);
  });

  it('gives tokens that differ only in spaces, line breaks or underscores different names', () => {
    expect(apart(['.', '.\n', '.\n\n', ' for'])).toEqual(['.', '.↵', '.↵↵', 'for']);
    expect(apart([' Paris', ' ______', ' ____', ' __'])).toEqual(['Paris', '6 underscores', '4 underscores', '2 underscores']);
    expect(apart([' ______', ' ____', '____', '_'])).toEqual(['6 underscores', '␣4 underscores', '4 underscores', '1 underscore']);
    expect(apart([' ', '  '])).toEqual(['␣', '␣␣']);
    expect(apart([' big', 'big', ' ____'])).toEqual(['␣big', 'big', 'a blank']);
    const r = readResult('odds', { ...odds, ...panel({ bars: [[['.', 0.3], ['.\n', 0.1]], [[' a', 1]]] }) }) as OddsResult;
    expect(marksUsed(r)).toBe(' ↵ is a line break.');
    expect(marksUsed(readResult('odds', odds) as OddsResult)).toBe('');
  });

  it('does not need a sentence, a note or an outline', () => {
    const { tokens: _t, focus: _f, ...rest } = odds;
    expect(() => readResult('odds', { ...rest, ...panel({ note: undefined, mark: undefined }) })).not.toThrow();
  });

  it('is turned away when it could not be drawn', () => {
    expect(bad({ text: 'x'.repeat(161) })).toThrow(/title/);
    expect(bad({ stages: [] })).toThrow(/stages/);
    expect(bad({ focus: [0, 2] })).toThrow(/do not match/);
    expect(bad({ tokens: Array(25).fill('a') })).toThrow(/shorter/);
    expect(bad({ panels: Array(5).fill(odds.panels[0]) })).toThrow(/1 to 4/);
    expect(bad(panel({ bars: [odds.panels[0].bars[0]] }))).toThrow(/every stage/);
    expect(bad(panel({ bars: [[[' x', 2]], [[' x', 0]]] }))).toThrow(/odds from 0 to 1/);
    expect(bad(panel({ mark: ['a'] }))).toThrow(/outlined/);
  });
});

describe('exercises', () => {
  it('cover every lesson', () => {
    for (const l of lessons) expect(exerciseFor(l.id), l.id).toBeDefined();
  });


  it('go with a lesson, and their notebooks exist', () => {
    for (const e of exercises) {
      for (const id of e.lessons) expect(lessons.map((l) => l.id)).toContain(id);
      expect(JSON.parse(notebooks[`../../../exercises/${e.file}`]).nbformat).toBe(4);
    }
  });
});
