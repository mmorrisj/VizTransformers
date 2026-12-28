import augmentRecord from './augment.json';
import insideRecord from './inside.json';
import { m } from './model';
import fullRecord from './tickets/full.json';
import headRecord from './tickets/head.json';
import loraRecord from './tickets/lora.json';
import promptRecord from './tickets/prompt.json';
import updateRecord from './update.json';

/** What the other recorders in tools/ wrote: inside a block, training, the ticket task, and augmenting. */
export const inside = insideRecord;
export const update = updateRecord;
export const augment = augmentRecord;

/** The same task done several ways, each scored on the same held-out tickets. */
export const runs = { full: fullRecord, lora: loraRecord, head: headRecord };
export const prompting = promptRecord;
export const teams = promptRecord.teams;
export const finalScore = (run: { scores: { right: number; of: number; byTeam: number[] }[] }) => run.scores[run.scores.length - 1];

export const RANK = 8;

/** Weights in a feed-forward layer: three matrices, no bias. */
export const feedForwardPerBlock = 3 * m.width * m.feedForwardWidth;

/** A token's text as it is shown: a space or a run of underscores gets a name. */
export const visible = (text: string) => (/^_+$/.test(text.trim()) ? 'a blank' : text.trim() || (text.includes('\n') ? '(new line)' : '(space)'));
/** The same for a label with no tile round it: punctuation is quoted, and a line break is drawn as an arrow. */
export const quoted = (text: string) => (/^[.,\n]+$/.test(text) ? `"${text.replaceAll('\n', '↵')}"` : visible(text));
/** Everything that `visible` leaves out: spaces, line breaks and the number of underscores. */
const spelled = (text: string) => text.replaceAll('\n', '↵').replaceAll(' ', '␣').replace(/_{2,}/g, (run) => `_×${run.length}`);
/** Names for tokens shown together. Those that would look the same are spelled out. */
export function apart(texts: readonly string[]): string[] {
  const names = texts.map(visible);
  return names.map((name, i) => (names.some((other, k) => k !== i && other === name && texts[k] !== texts[i]) ? spelled(texts[i]) : name));
}
