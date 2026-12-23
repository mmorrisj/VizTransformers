import type { Vec3 } from '../lessons/types';
import { sizes, timings } from '../theme';
import { easeInOut, progressAt } from '../timeline/easing';

/** How far something has arrived at time `t`: 0 before `start`, then easing to 1. */
export const appear = (t: number, start: number, seconds: number = timings.appear) => easeInOut(progressAt(t, start, seconds));
/** The reverse: 1 until `end`, then easing to 0. */
export const leave = (t: number, end: number, seconds: number = timings.appear) => 1 - appear(t, end, seconds);

export const mix = (a: number, b: number, p: number) => a + (b - a) * p;
export const mix3 = (a: Vec3, b: Vec3, p: number): Vec3 => [mix(a[0], b[0], p), mix(a[1], b[1], p), mix(a[2], b[2], p)];
export const mixAll = (a: readonly number[], b: readonly number[], p: number) => a.map((v, i) => mix(v, b[i], p));

export function tileWidth(text: string): number {
  const { pad, perChar, minWidth } = sizes.tile;
  return Math.max(minWidth, pad + perChar * text.length);
}

export interface Place {
  x: number;
  w: number;
}

/** Tiles side by side, centred on x = 0. */
export function row(texts: readonly string[], gap: number = sizes.tile.gap): Place[] {
  const widths = texts.map(tileWidth);
  const total = widths.reduce((a, b) => a + b, 0) + gap * (texts.length - 1);
  let left = -total / 2;
  return widths.map((w) => {
    const x = left + w / 2;
    left += w + gap;
    return { x, w };
  });
}

/** A point on the arc from one tile to another, `p` of the way along. Longer arcs rise higher. */
export function arcPoint(from: number, to: number, base: number, p: number): Vec3 {
  const { liftBase, liftPerUnit } = sizes.arc;
  const lift = liftBase + Math.abs(to - from) * liftPerUnit;
  return [mix(from, to, p), base + Math.sin(Math.PI * p) * lift, 0];
}
