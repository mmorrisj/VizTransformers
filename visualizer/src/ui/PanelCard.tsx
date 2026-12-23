import type { Panel } from '../lessons/types';

/** Shapes, counts and code for the current step, beside the picture. */
export function PanelCard({ panel }: { panel: Panel }) {
  return (
    <section className="panel detail" aria-label="Shapes and code">
      <h2>{panel.title}</h2>
      {panel.rows && (
        <dl>
          {panel.rows.map(([name, value]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      )}
      {panel.code && (
        // Focusable, so it can be scrolled from the keyboard if a long line does not fit.
        <pre tabIndex={0}>
          <code>{panel.code}</code>
        </pre>
      )}
      {panel.note && <p className="detail-note">{panel.note}</p>}
    </section>
  );
}
