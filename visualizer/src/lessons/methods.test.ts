import { describe, expect, it } from 'vitest';
import { augment, inside, runs, update } from '../data/more';
import { m, percent } from '../data/model';
import { goals, memoryBytes, methods, models, totalWeights, trainedWeights } from './methods';

const [small, large] = models;

describe('weights worked out from shapes', () => {
  it('match the recorded model, and the count Qwen publishes for 7B', () => {
    expect(totalWeights(small)).toBe(m.params.total);
    expect(totalWeights(large)).toBe(7_615_616_512);
  });

  it('match what each recorded run trained', () => {
    expect(trainedWeights('full', small)).toBe(runs.full.weights);
    expect(trainedWeights('lora', small)).toBe(runs.lora.weights);
    expect(trainedWeights('head', small)).toBe(runs.head.weights);
  });

  it('give memory that grows with what trains', () => {
    for (const s of models) {
      const [prompt, head, lora, full] = (['prompt', 'head', 'lora', 'full'] as const).map((x) => memoryBytes(x, s));
      expect(prompt).toBe(totalWeights(s) * 2);
      expect(head).toBeGreaterThan(prompt);
      expect(lora).toBeGreaterThan(head);
      expect(full).toBe(totalWeights(s) * 16);
    }
  });
});

describe('the choices in lesson 9', () => {
  it('cover every goal and method, with somewhere to start for each goal', () => {
    for (const g of goals) {
      expect(Object.keys(g.fits).sort()).toEqual(methods.map((x) => x.id).sort());
      expect(Object.values(g.fits).filter(([fit]) => fit === 'first').length, g.id).toBeGreaterThan(0);
    }
  });
});

describe('what the recorders wrote', () => {
  it('has scores whose teams add up', () => {
    for (const run of Object.values(runs)) for (const s of run.scores) expect(s.byTeam.reduce((a, b) => a + b, 0)).toBe(s.right);
  });

  it('has an update that follows gradient descent', () => {
    update.patch.gradient.forEach((g, i) => expect(update.patch.change[i]).toBeCloseTo(-update.rate * g, 9));
    for (const s of update.steps) expect(Math.exp(-s.loss)).toBeCloseTo(s.p[update.watched.indexOf(update.target)], 2);
  });

  it('has two additions that give the stream after the block', () => {
    const { before, attention, middle, feedForward, after } = inside.stream;
    before.forEach((v, i) => {
      expect(v + attention[i]).toBeCloseTo(middle[i], 2);
      expect(middle[i] + feedForward[i]).toBeCloseTo(after[i], 2);
    });
  });

  it('points attention at the answer in the passage', () => {
    expect(augment.prompt[augment.answerAt].trim()).toBe('Thursday');
    expect(percent(Math.max(...augment.attention.shares))).toBe(percent(augment.attention.shares[augment.answerAt]));
  });
});
