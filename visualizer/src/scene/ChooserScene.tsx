import { augment } from '../data/more';
import { count, percent } from '../data/model';
import { totalWeights, trainedWeights, type MethodId, type Shape } from '../lessons/methods';
import type { SceneLabel } from './labels/types';
import { tileWidth } from './layout';
import { MINI, MiniTower, topOf } from './MiniTower';
import { Slab, Tile } from './parts';

/** Lesson 9: the model with one method applied. Amber trains. Tiles with a yellow outline are added to the input. */

const FRONT = MINI.depth / 2 + 0.2;
const TICKET = 'Ticket: Where is my order?  Team:';
/** The text that goes in, and what an input method adds to it. The texts are the ones used in lessons 7 and 8. */
const INPUT: Record<MethodId, { text: string; added: readonly string[] }> = {
  prompt: { text: TICKET, added: ['Sort each support ticket into one team: …', 'Ticket: My card was charged twice this month.  Team: Billing'] },
  retrieval: { text: augment.question, added: [augment.passages[augment.best].text] },
  tools: { text: augment.tool.question, added: [augment.tool.call.split('\n')[1], JSON.stringify(augment.tool.result).replace(/([:,])/g, '$1 ')] },
  head: { text: TICKET, added: [] },
  lora: { text: TICKET, added: [] },
  full: { text: TICKET, added: [] },
};
const TEXT_Y = -0.1;
const STEP = 0.8;
const SCALE = 1.1;

export function ChooserScene({ method, shape }: { method: MethodId; shape: Shape }) {
  const full = method === 'full' ? 1 : 0;
  const { text, added } = INPUT[method];
  return (
    <>
      <MiniTower x={0} blocks={shape.blocks} training={() => full} table={full} adapters={method === 'lora' ? 1 : 0} />
      {method === 'head' && <Slab solid size={[1.1, 0.2, 0.9]} position={[0, topOf(shape.blocks) + 0.35, 0]} training={1} />}
      {[text, ...added].map((line, i) => (
        <Tile key={line} text={line} scale={SCALE} width={tileWidth(line) * 0.94} position={[0, TEXT_Y - i * STEP, FRONT]} focus={i > 0 ? 1 : 0} />
      ))}
    </>
  );
}

export function chooserLabels(method: MethodId, shape: Shape): SceneLabel[] {
  const trains = trainedWeights(method, shape);
  const share = trains / totalWeights(shape);
  const { added } = INPUT[method];
  const labels: SceneLabel[] = [
    { id: 'model', kind: 'note', anchor: [-MINI.width / 2, 5, 0], text: shape.name, hint: `${shape.blocks} blocks`, offset: [-60, -30] },
    { id: 'trains', kind: 'value', anchor: [0, topOf(shape.blocks) + 0.95, 0], text: trains ? `${count(trains)} weights train (${percent(share, share === 1 ? 0 : share > 0.0005 ? 2 : 5)})` : 'No weights train' },
  ];
  if (added.length) labels.push({ id: 'added', kind: 'note', anchor: [(tileWidth(added[0]) * 0.94 * SCALE) / 2, TEXT_Y - STEP, FRONT], text: 'Added tokens', offset: [60, -50] });
  return labels;
}
