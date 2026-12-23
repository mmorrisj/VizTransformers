/** Sizes in scene units, unless a comment says pixels. */
export const sizes = {
  tile: { height: 0.46, depth: 0.12, pad: 0.2, perChar: 0.135, minWidth: 0.5, gap: 0.12, /** Text height as a share of the tile's. */ textShare: 0.62, outline: 3, outlineGap: 0.05 },
  /** A vector: a row of bars. `height` is the tallest bar's. */
  vector: { width: 0.86, height: 0.24, depth: 0.05, fill: 0.72, baseline: 0.012 },
  /** The tower of blocks. */
  tower: { width: 10.8, depth: 2.4, block: 0.2, gap: 0.13, base: 0.9 },
  odds: { width: 0.62, depth: 0.4, gap: 0.62, /** Height of a bar at 100%. */ full: 6 },
  /** Attention arcs: line width in pixels for a share of 0 and what a share of 1 adds. */
  arc: { min: 0.6, perShare: 11, liftPerUnit: 0.3, liftBase: 0.3, segments: 40, packet: 0.17 },
  /** The grid of held-out tickets: the distance between cells, a cell's size, and tickets per team. */
  score: { cell: 0.36, size: 0.28, rows: 10 },
  edge: 1,
  dots: { /** Above this many steps, the transport shows a count in place of dots. */ max: 12 },
  /** Labels, in pixels. */
  label: { gap: 6, margin: 10, nameGap: 4, maxPasses: 60, referenceHeight: 1000 },
  /** The code in the side panel is never wider than this many characters. */
  codeColumns: 44,
} as const;
