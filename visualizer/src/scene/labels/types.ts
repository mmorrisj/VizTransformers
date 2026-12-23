import type { Vec3 } from '../../lessons/types';

/**
 * A piece of text pinned to a point in the scene.
 * - name: hangs just below its point and never moves.
 * - value: a number, centred on its point. Never moves.
 * - note: an explanation with a leader line. Notes move aside to avoid overlaps.
 */
export interface SceneLabel {
  id: string;
  kind: 'name' | 'value' | 'note';
  anchor: Vec3;
  text: string;
  /** 1 = full strength. At 0 the label is left out. */
  opacity?: number;
  /** Note only: a second, quieter line. */
  hint?: string;
  /** Note only: where the label sits relative to its point, in pixels at the reference window height. */
  offset?: readonly [number, number];
}
