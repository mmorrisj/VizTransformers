import { describe, expect, it } from 'vitest';
import { attentionWeights, data, focus, m, n, softmax, words } from './model';

const sum = (v: readonly number[]) => v.reduce((a, b) => a + b, 0);

describe('the recorded model', () => {
  it('has parameter counts whose parts add up', () => {
    const { total, ...parts } = m.params;
    expect(sum(Object.values(parts))).toBe(total);
    expect(m.params.embedding).toBe(m.vocab * m.width);
    expect(m.blocks * sum(Object.values(attentionWeights).map((w) => w.count))).toBe(m.params.attention);
    expect(m.blocks * 3 * m.width * m.feedForwardWidth).toBe(m.params.feedForward);
  });

  it('follows the word "it" in the sentence', () => {
    expect(words.join(' ')).toBe(data.sentence);
    expect(words[focus]).toBe('it');
    expect(data.other.at(-1)).toBe(data.tokens[focus].text);
  });

  it('has next-token odds in order, all of them possible', () => {
    const p = data.next.map((o) => o.p);
    expect(p).toEqual([...p].sort((a, b) => b - a));
    expect(sum(p)).toBeLessThan(1);
    expect(data.next[0].text).toBe(' big');
  });

  it('has the vector of every token before block 0 and after each block', () => {
    expect(data.climb).toHaveLength(m.blocks + 1);
    for (const row of data.climb) expect(row).toHaveLength(n);
    for (const t of data.tokens) expect(t.vector).toHaveLength(data.shown);
  });
});

describe.each(data.heads.map((h) => [`block ${h.block}, head ${h.head}`, h] as const))('attention in %s', (_, head) => {
  it('gives shares that add up to 1 and never look ahead', () => {
    head.weights.forEach((row, i) => {
      expect(sum(row)).toBeCloseTo(1, 3);
      expect(sum(row.slice(i + 1))).toBe(0);
    });
  });

  it('gets those shares from the recorded scores', () => {
    softmax(head.scores).forEach((share, i) => expect(share).toBeCloseTo(head.weights[focus][i], 3));
  });
});
