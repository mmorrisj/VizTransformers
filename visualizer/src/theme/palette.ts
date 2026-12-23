/**
 * Every colour in the viewer. Components never write a colour literal.
 *
 * Taken from the subagent visualizer, so the modules look like one course. The
 * hues are based on the Okabe-Ito set, which stays distinguishable for the
 * common kinds of colour-blindness (palette.test.ts). Colour is never the only
 * cue: each hue is paired with a shape or a label.
 */
export const hues = {
  /** Data moving through the model: tokens and their vectors. */
  token: '#78C6FF',
  /** What the model predicts: the odds for the next token. */
  odds: '#12A678',
  /** Attention: how much one token takes from another. */
  attention: '#D98BB9',
  /** The token the current step follows. */
  focus: '#F0E442',
  /** Weights that are training. Used in the lessons on training and fine-tuning. */
  training: '#E69F00',
} as const;

export type HueName = keyof typeof hues;

export const neutrals = {
  background: '#070B14',
  fog: '#070B14',
  /** Weights: solid and quiet, because they do not change while the model runs. */
  weights: '#5C6B87',
  weightsEdge: '#B8C4D9',
  /** The part of a vector's bars below zero. */
  tokenBelow: '#3F7FB5',
  /** The part of a change's bars below zero. */
  trainingBelow: '#A86F00',
  tile: '#12233D',
  ringTrack: '#2A3550',
  text: '#F2F5FA',
  textMuted: '#9AA7BD',
  panel: 'rgba(12, 18, 32, 0.82)',
  panelBorder: 'rgba(143, 163, 196, 0.28)',
} as const;

export const palette = { ...hues, ...neutrals } as const;
