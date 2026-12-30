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
/** Draws what `visible` leaves out: spaces and line breaks as marks, and a run of underscores as its length. */
const spelled = (text: string) =>
  text
    .replaceAll('\n', '↵')
    .replaceAll(' ', '␣')
    .replace(/_+/g, (run) => (run.length === 1 ? '1 underscore' : `${run.length} underscores`));
/** Names for tokens shown together. Those that would look the same are spelled out, with outer spaces only where they are the difference. */
export function apart(texts: readonly string[]): string[] {
  const names = texts.map(visible);
  return texts.map((text, i) => {
    const alike = texts.filter((other, k) => names[k] === names[i] && other !== text);
    if (!alike.length) return names[i];
    const short = (t: string) => spelled(t.replace(/^ +| +$/g, ''));
    return short(text) && !alike.some((other) => short(other) === short(text)) ? short(text) : spelled(text);
  });
}
