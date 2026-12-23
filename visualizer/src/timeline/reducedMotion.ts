/** `?motion=reduce` or `?motion=full` in the address wins; otherwise the system setting decides. */
import type { LessonScript } from '../lessons/types';
import { timings } from '../theme';
import { stepIndexAt } from './steps';

export function wantsReducedMotion(query: string, systemPrefers: boolean): boolean {
  const asked = new URLSearchParams(query).get('motion');
  if (asked === 'reduce') return true;
  if (asked === 'full') return false;
  return systemPrefers;
}

/** Things may start to leave this long before the next step begins, so the still picture is taken just before that. */
const BEFORE_NEXT = timings.appear + 0.05;

/**
 * The time to draw when reduced motion is on: the end of the current step, when
 * everything in it has arrived. Each step is then one finished, still picture.
 */
export function calmTime(script: Pick<LessonScript, 'steps' | 'duration'>, t: number): number {
  const next = script.steps[stepIndexAt(script.steps, t) + 1];
  return next ? next.at - BEFORE_NEXT : script.duration;
}
