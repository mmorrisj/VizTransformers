import type { FormId } from '../lessons/types';

const FORMS: Record<FormId, { name: string; cue: string }> = {
  token: { name: 'Token', cue: 'a tile with its text' },
  vector: { name: 'Vector', cue: 'bars, up for positive, down for negative' },
  weights: { name: 'Weights', cue: 'grey slabs, the same for every input' },
  odds: { name: 'Next-token odds', cue: 'green bars, taller is likelier' },
  attention: { name: 'Attention', cue: 'an arc, thicker for a larger share' },
  training: { name: 'Training', cue: 'amber, weights being changed' },
  score: { name: 'Held-out examples', cue: 'a filled square is a right answer' },
  focus: { name: 'Token in focus', cue: 'a yellow outline' },
};

/** Each form drawn small, in the same colour and shape as in the scene. */
function Icon({ form }: { form: FormId }) {
  return (
    <svg className={`legend-icon icon-${form}`} viewBox="0 0 22 22" aria-hidden="true">
      {form === 'token' && <rect x="2" y="6" width="18" height="10" rx="1.5" />}
      {form === 'focus' && <rect x="2" y="6" width="18" height="10" rx="1.5" />}
      {form === 'vector' && <path d="M3 11V5M7 11v6M11 11V3M15 11v4M19 11V7" />}
      {form === 'score' && (
        <>
          <rect x="3" y="11" width="7" height="7" />
          <rect className="hollow" x="12" y="11" width="7" height="7" />
          <rect x="3" y="3" width="7" height="7" transform="translate(0 -1)" />
        </>
      )}
      {(form === 'weights' || form === 'training') && <path d="M2 13l5-5h13l-5 5zM2 13h13v3H2zM15 13l5-5v3l-5 5z" />}
      {form === 'odds' && <path d="M5 19V4M11 19v-9M17 19v-4" />}
      {form === 'attention' && <path d="M3 17C5 4 17 4 19 17" />}
    </svg>
  );
}

/** Explains only the forms that have appeared so far. It grows as the lesson introduces more. */
export function Legend({ forms }: { forms: readonly FormId[] }) {
  if (forms.length === 0) return null;
  return (
    <aside className="panel legend" aria-label="Legend">
      <h2>Legend</h2>
      <ul>
        {forms.map((form) => (
          <li key={form}>
            <Icon form={form} />
            <span>
              <strong>{FORMS[form].name}</strong>
              <span className="legend-cue">{FORMS[form].cue}</span>
            </span>
          </li>
        ))}
      </ul>
    </aside>
  );
}
