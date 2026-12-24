/**
 * Results that students send here from the exercise notebooks. A result travels in the address after `#`, as
 * zlib-compressed JSON in URL-safe base64. Browsers do not send that part to the site.
 */

export interface AttentionResult {
  view: 'attention';
  model: string;
  tokens: readonly string[];
  /** The token that is looking back. */
  from: number;
  block: number;
  head: number;
  /** [block][head][token], in thousandths, for tokens up to and including `from`. */
  shares: readonly (readonly (readonly number[])[])[];
}

export interface TuningRun {
  name: string;
  weights: number;
  /** Loss on ordinary text, before and after. */
  general: readonly number[];
  scores: readonly { step: number; right: readonly number[] }[];
}

export interface TuningResult {
  view: 'tuning';
  model: string;
  total: number;
  labels: readonly string[];
  heldOut: readonly number[];
  runs: readonly TuningRun[];
}

export type Result = AttentionResult | TuningResult;

export const MAX_TOKENS = 24;
export const MAX_RUNS = 4;
/** Far more than any exercise sends. Stops a broken link from filling the memory. */
const MAX_BYTES = 4_000_000;

const isText = (v: unknown): v is string => typeof v === 'string' && v.length <= 80;
const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0;
const isIndex = (v: unknown, below: number): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) < below;
const isList = (v: unknown, min: number, max: number): v is unknown[] => Array.isArray(v) && v.length >= min && v.length <= max;

function check(ok: boolean, message: string): asserts ok {
  if (!ok) throw new Error(message);
}

/** Checks everything the scenes rely on, so that a wrong result gives a message and never a broken picture. */
export function readResult(view: string | null, raw: unknown): Result {
  check(typeof raw === 'object' && raw !== null, 'The result is empty.');
  const r = raw as Record<string, unknown>;
  check(isText(r.model), 'The result does not name its model.');
  if (view === 'attention') {
    check(isList(r.tokens, 2, MAX_TOKENS) && r.tokens.every(isText), `The sentence must be 2 to ${MAX_TOKENS} tokens long. Try a shorter one.`);
    const from = r.from;
    check(isIndex(from, r.tokens.length) && from > 0, 'The token that looks back must come after at least one other.');
    check(isList(r.shares, 1, 200), 'The attention shares are missing.');
    const heads = (r.shares[0] as unknown[])?.length;
    check(
      r.shares.every((b) => isList(b, 1, 200) && b.length === heads && b.every((h) => isList(h, from + 1, from + 1) && h.every((s) => isNumber(s) && s <= 1001))),
      'The attention shares do not match the sentence.',
    );
    check(isIndex(r.block, r.shares.length) && isIndex(r.head, heads), 'That block or head does not exist in this model.');
    return { ...(r as object), view } as AttentionResult;
  }
  check(view === 'tuning', 'This link asks for a view that does not exist.');
  check(isNumber(r.total) && r.total > 0, 'The number of weights is missing.');
  check(isList(r.labels, 2, 6) && r.labels.every(isText), 'Use 2 to 6 labels.');
  const labels = r.labels.length;
  const heldOut = r.heldOut;
  check(isList(heldOut, labels, labels) && heldOut.every((n) => isIndex(n, 26) && n > 0), 'Use 1 to 25 held-out examples for each label.');
  check(isList(r.runs, 1, MAX_RUNS), `Show 1 to ${MAX_RUNS} runs at a time.`);
  for (const run of r.runs as Record<string, unknown>[]) {
    check(typeof run === 'object' && run !== null && isText(run.name) && isNumber(run.weights), 'A run has no name or number of weights.');
    check(isList(run.general, 2, 2) && run.general.every(isNumber), 'A run has no loss on other text.');
    check(
      isList(run.scores, 1, 200) &&
        (run.scores as Record<string, unknown>[]).every((s) => isNumber(s?.step) && isList(s.right, labels, labels) && s.right.every((n, i) => isIndex(n, (heldOut[i] as number) + 1))),
      'A run has scores that do not match the labels.',
    );
  }
  return { ...(r as object), view } as TuningResult;
}

/** Unpacks the part of the address after `#`. */
export async function unpack(packed: string): Promise<unknown> {
  const text = atob(packed.replace(/-/g, '+').replace(/_/g, '/'));
  const bytes = Uint8Array.from(text, (c) => c.charCodeAt(0));
  const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate')).getReader();
  const decoder = new TextDecoder();
  let json = '';
  let size = 0;
  for (let part = await reader.read(); !part.done; part = await reader.read()) {
    size += part.value.length;
    if (size > MAX_BYTES) throw new Error('too large');
    json += decoder.decode(part.value, { stream: true });
  }
  return JSON.parse(json + decoder.decode());
}

export async function openResult(view: string | null, packed: string): Promise<Result> {
  let raw: unknown;
  try {
    raw = await unpack(packed);
  } catch {
    throw new Error('This link is incomplete or damaged. Run the cell in the notebook again to make a new one.');
  }
  return readResult(view, raw);
}
