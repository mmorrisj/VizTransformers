import { Billboard, Edges, Line } from '@react-three/drei';
import { useLayoutEffect, useMemo, useRef, type ReactNode } from 'react';
import { CanvasTexture, Color, InstancedMesh, Matrix4, SRGBColorSpace } from 'three';
import type { Vec3 } from '../lessons/types';
import { look, palette, sizes } from '../theme';
import { Glow } from './Glow';
import { arcPoint } from './layout';

/** One component for each picture in the design's table. They draw what they are given and hold no state. */

const TEXT_PIXELS = 96;
const drawn = new Map<string, { texture: CanvasTexture; aspect: number }>();

/** Text as a texture, drawn once and kept. Uses the machine's own font, so nothing is downloaded. */
function textTexture(text: string) {
  const known = drawn.get(text);
  if (known) return known;
  const canvas = document.createElement('canvas');
  const pen = canvas.getContext('2d')!;
  const font = `600 ${TEXT_PIXELS * 0.76}px system-ui, -apple-system, 'Segoe UI', Roboto, 'Liberation Sans', Arial, sans-serif`;
  pen.font = font;
  canvas.width = Math.ceil(pen.measureText(text).width) + 8;
  canvas.height = TEXT_PIXELS;
  // Resizing a canvas clears its settings, so the font is set again.
  pen.font = font;
  pen.fillStyle = palette.text;
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.fillText(text, canvas.width / 2, TEXT_PIXELS * 0.52);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  const made = { texture, aspect: canvas.width / canvas.height };
  drawn.set(text, made);
  return made;
}

/** A token: a small tile with its text. A yellow outline marks the one in focus. */
export function Tile({ text, width, position, opacity = 1, focus = 0, scale = 1, facing = false }: {
  text: string;
  width: number;
  position: Vec3;
  opacity?: number;
  /** How strongly the focus outline shows, 0 to 1. */
  focus?: number;
  scale?: number;
  /** Turn to face the camera, for tiles spread through space. */
  facing?: boolean;
}) {
  if (opacity <= 0) return null;
  const { height, depth, textShare, outline, outlineGap } = sizes.tile;
  const { texture, aspect } = textTexture(text);
  const textHeight = Math.min(height * textShare, (width - outlineGap) / aspect);
  const x = width / 2 + outlineGap;
  const y = height / 2 + outlineGap;
  const body: ReactNode = (
    <>
      <mesh>
        <boxGeometry args={[width, height, depth]} />
        {/* Pushed back slightly in depth, so the outline on the same faces is never hidden by them. */}
        <meshBasicMaterial color={palette.tile} transparent opacity={opacity} depthWrite={opacity === 1} polygonOffset polygonOffsetFactor={2} polygonOffsetUnits={2} />
        <Edges color={palette.token} transparent opacity={opacity} lineWidth={sizes.edge} />
      </mesh>
      <mesh position={[0, 0, depth / 2 + 0.005]}>
        <planeGeometry args={[textHeight * aspect, textHeight]} />
        <meshBasicMaterial map={texture} transparent opacity={opacity} depthWrite={false} toneMapped={false} />
      </mesh>
      {focus > 0 && (
        <Line
          points={[[-x, -y, depth / 2], [x, -y, depth / 2], [x, y, depth / 2], [-x, y, depth / 2], [-x, -y, depth / 2]]}
          color={palette.focus}
          lineWidth={outline}
          transparent
          opacity={focus * opacity}
        />
      )}
    </>
  );
  return facing ? <Billboard position={[...position]} scale={scale}>{body}</Billboard> : <group position={[...position]} scale={scale}>{body}</group>;
}

/**
 * A vector: one bar per number, up for positive and down for negative. Bars are
 * scaled so the largest number in this vector fills the height, unless `max` is given.
 */
export function Vector({ values, position, width = sizes.vector.width, height = sizes.vector.height, opacity = 1, max }: {
  values: readonly number[];
  position: Vec3;
  width?: number;
  height?: number;
  opacity?: number;
  max?: number;
}) {
  const bars = useRef<InstancedMesh>(null);
  const { depth, fill, baseline } = sizes.vector;
  const top = max ?? Math.max(...values.map(Math.abs), 1e-9);
  const colours = useMemo(() => ({ above: new Color(palette.token), below: new Color(palette.tokenBelow) }), []);
  useLayoutEffect(() => {
    const mesh = bars.current;
    if (!mesh) return;
    const place = new Matrix4();
    const pitch = width / values.length;
    values.forEach((v, i) => {
      const h = Math.max(Math.abs(v / top) * height, baseline);
      place.makeScale(pitch * fill, h, depth).setPosition(-width / 2 + pitch * (i + 0.5), (Math.sign(v) * h) / 2, 0);
      mesh.setMatrixAt(i, place);
      mesh.setColorAt(i, v < 0 ? colours.below : colours.above);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });
  return (
    <group position={[...position]} visible={opacity > 0}>
      <instancedMesh ref={bars} args={[undefined, undefined, values.length]} frustumCulled={false}>
        <boxGeometry />
        <meshBasicMaterial transparent opacity={opacity} toneMapped={false} />
      </instancedMesh>
      <mesh>
        <boxGeometry args={[width, baseline, depth]} />
        <meshBasicMaterial color={palette.textMuted} transparent opacity={opacity * look.opacity.edge} />
      </mesh>
    </group>
  );
}

/** Weights: a solid slab. `lit` brightens it while vectors pass through. */
export function Slab({ size, position, opacity = 1, solid = false, lit = 0 }: {
  size: Vec3;
  position: Vec3;
  opacity?: number;
  solid?: boolean;
  lit?: number;
}) {
  if (opacity <= 0) return null;
  const { weights, weightsSolid, edge } = look.opacity;
  const { quiet, lit: bright } = look.glow;
  return (
    <mesh position={[...position]}>
      <boxGeometry args={[...size]} />
      <Glow colour={palette.weights} strength={quiet + (bright - quiet) * lit} opacity={opacity * (solid ? weightsSolid : weights)} />
      <Edges color={palette.weightsEdge} transparent opacity={opacity * edge * (0.6 + 0.4 * lit)} lineWidth={sizes.edge} />
    </mesh>
  );
}

/** The odds for one possible next token: a bar standing on its base. */
export function OddsBar({ height, position, opacity = 1 }: { height: number; position: Vec3; opacity?: number }) {
  if (opacity <= 0 || height <= 0) return null;
  const { width, depth } = sizes.odds;
  return (
    <mesh position={[position[0], position[1] + height / 2, position[2]]}>
      <boxGeometry args={[width, height, depth]} />
      <Glow colour={palette.odds} opacity={opacity} />
    </mesh>
  );
}

/** Attention from one token to another. The line is thicker for a larger share. */
export function Arc({ from, to, base, share, opacity = 1, packet }: {
  from: number;
  to: number;
  base: number;
  share: number;
  opacity?: number;
  /** How far a value has travelled along the arc, or nothing to draw none. */
  packet?: number;
}) {
  const { segments, min, perShare, packet: radius } = sizes.arc;
  const points = useMemo(() => Array.from({ length: segments + 1 }, (_, i) => arcPoint(from, to, base, i / segments)), [from, to, base, segments]);
  if (opacity <= 0) return null;
  return (
    <>
      <Line points={points.map((p) => [...p] as [number, number, number])} color={palette.attention} lineWidth={min + perShare * share} transparent opacity={opacity * (0.35 + 0.65 * Math.sqrt(share))} />
      {packet !== undefined && packet > 0 && packet < 1 && (
        <mesh position={[...arcPoint(from, to, base, packet)]} scale={radius * Math.sqrt(share)}>
          <sphereGeometry args={[1, 24, 16]} />
          <Glow colour={palette.token} strength={look.glow.packet} />
        </mesh>
      )}
    </>
  );
}
