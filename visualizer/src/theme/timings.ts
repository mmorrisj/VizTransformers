/** Every shared duration, in seconds. Motion only ever shows something happening. */
export const timings = {
  /** How long a thing takes to fade or grow in. */
  appear: 0.7,
  /** The gap between neighbours when a row appears one by one. */
  stagger: 0.12,
  /** The longest one frame may count for, so a paused tab does not leap ahead when it returns. */
  maxFrame: 0.25,
  /** How long the camera takes to glide to a new step's view. */
  cameraMove: 1.4,
  /** Automatic low-effects: see ui/frameRate.ts. */
  lowFps: { below: 20, forSeconds: 3, settle: 2, ignoreAbove: 1 },
  /** The scrubber moves in steps of this many seconds. */
  scrubStep: 0.02,
  speeds: [0.5, 1, 1.5, 2],
  defaultSpeed: 1,
  /** Lesson rules: the least time a step is on screen, and how fast captions are read. */
  step: { least: 6, wordsPerMinute: 180 },
} as const;
