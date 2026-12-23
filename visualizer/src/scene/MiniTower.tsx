import { m } from '../data/model';
import { sizes } from '../theme';
import { Slab } from './parts';

/** The model from lesson 1 at half the width: the embedding table with 24 blocks above it. */

export const MINI = { width: 5.4, depth: 1.8, table: 0.75 };
const pitch = sizes.tower.block + sizes.tower.gap;
export const miniY = (block: number) => MINI.table + 0.6 + block * pitch;
export const topOf = (blocks: number) => miniY(blocks - 1) + pitch / 2;
export const MINI_TOP = topOf(m.blocks);

const NONE = () => 0;

export function MiniTower({ x, opacity = 1, training = NONE, lit = NONE, adapters = 0, table = 0, blocks = m.blocks }: {
  x: number;
  opacity?: number;
  /** How far each block has turned to training, 0 to 1. */
  training?: (block: number) => number;
  lit?: (block: number) => number;
  /** How strongly the small LoRA matrices beside each block show. */
  adapters?: number;
  /** The same as `training`, for the embedding table. */
  table?: number;
  blocks?: number;
}) {
  const { block } = sizes.tower;
  return (
    <>
      <Slab size={[MINI.width, block, MINI.depth]} position={[x, MINI.table, 0]} opacity={opacity} training={table} />
      {Array.from({ length: blocks }, (_, i) => (
        <Slab key={i} size={[MINI.width, block, MINI.depth]} position={[x, miniY(i), 0]} opacity={opacity} training={training(i)} lit={lit(i)} />
      ))}
      {adapters > 0 &&
        Array.from({ length: blocks }, (_, i) => (
          <Slab key={`a${i}`} solid size={[0.34, block * 0.8, 0.5]} position={[x + MINI.width / 2 + 0.35, miniY(i), MINI.depth / 2 - 0.3]} opacity={adapters * opacity} training={1} />
        ))}
    </>
  );
}
