import recorded from './trophy.json';

/** What tools/record_model.py recorded: one forward pass of a real model, and its shapes. */
export const data = recorded;

export const words = data.tokens.map((t) => t.text.trim());
export const n = words.length;
export const focus = data.focus;
export const m = data.model;

/** 0.2509 as "25%". The extra rounding stops 0.0045, which is 0.44999... when multiplied, from becoming 0.4%. */
export const percent = (p: number, digits = 0) => `${Number((p * 100).toPrecision(12)).toFixed(digits)}%`;
/** 494032768 as "494,032,768". */
export const count = (v: number) => v.toLocaleString('en-US');
/** 494032768 as "494.0 million". */
export const millions = (v: number, digits = 1) => `${(v / 1e6).toFixed(digits)} million`;

/** Weights in each of a block's four attention matrices, worked out from the shapes. Q, K and V also have a bias. */
export const attentionWeights = (() => {
  const { width, headDim, heads, keyValueHeads } = m;
  const wide = headDim * heads;
  const narrow = headDim * keyValueHeads;
  return {
    q_proj: { rows: wide, columns: width, count: wide * width + wide },
    k_proj: { rows: narrow, columns: width, count: narrow * width + narrow },
    v_proj: { rows: narrow, columns: width, count: narrow * width + narrow },
    o_proj: { rows: width, columns: wide, count: width * wide },
  };
})();

export function softmax(scores: readonly number[]): number[] {
  const top = Math.max(...scores);
  const exp = scores.map((s) => Math.exp(s - top));
  const sum = exp.reduce((a, b) => a + b, 0);
  return exp.map((e) => e / sum);
}
