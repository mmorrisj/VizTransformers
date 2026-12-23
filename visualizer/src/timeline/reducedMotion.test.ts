import { describe, expect, it } from 'vitest';
import { calmTime, wantsReducedMotion } from './reducedMotion';

const script = { duration: 30, steps: [{ id: 'a', at: 0, caption: '' }, { id: 'b', at: 10, caption: '' }] };

describe('reduced motion', () => {
  it('follows the address first, then the system', () => {
    expect(wantsReducedMotion('?motion=reduce', false)).toBe(true);
    expect(wantsReducedMotion('?motion=full', true)).toBe(false);
    expect(wantsReducedMotion('', true)).toBe(true);
  });
  it('draws the finished picture of the current step, whatever the time within it', () => {
    expect(calmTime(script, 0)).toBeCloseTo(9.25);
    expect(calmTime(script, 9.5)).toBeCloseTo(9.25);
    expect(calmTime(script, 10)).toBe(30);
    expect(calmTime(script, 30)).toBe(30);
  });
});
