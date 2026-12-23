import type { Ref } from 'react';
import type { SceneLabel } from './types';

/** Radius of the dot at the end of a note's leader line, in pixels. */
const LEADER_DOT = 2.5;

/**
 * The text layer over the 3D scene. Plain HTML, so labels are crisp in every
 * mode. LabelProjector moves these elements each frame; this component only
 * creates them.
 */
export function LabelOverlay({ labels, ref }: { labels: readonly SceneLabel[]; ref: Ref<HTMLDivElement> }) {
  return (
    <div className="label-layer" ref={ref}>
      <svg className="leader-layer" aria-hidden="true">
        {labels
          .filter((l) => l.kind === 'note')
          .map((l) => (
            <g key={l.id} data-leader={l.id} opacity={l.opacity}>
              <line />
              <circle r={LEADER_DOT} />
            </g>
          ))}
      </svg>
      {labels.map((l) => (
        <div key={l.id} className={`label label-${l.kind}`} data-label={l.id} style={{ opacity: l.opacity }}>
          <span className="label-text">{l.text}</span>
          {l.hint && <span className="label-hint">{l.hint}</span>}
        </div>
      ))}
    </div>
  );
}
