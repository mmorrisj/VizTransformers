import type { CameraPose } from './types';

/** How far round (sideways) and up the camera sits for each unit of distance. One angle for every lesson. */
const SIDE = -0.2;
const UP = 0.24;

/** Straight on, for flat things drawn to scale or read as a table. */
export function frontView(x: number, y: number, distance: number): CameraPose {
  return { position: [x, y + 0.04 * distance, distance], target: [x, y, 0] };
}

/** A camera view aimed at (x, y, z) from `distance` away. Lessons choose what to look at and how close. */
export function view(x: number, y: number, distance: number, z = 0): CameraPose {
  return { position: [x + SIDE * distance, y + UP * distance, z + distance], target: [x, y, z] };
}
