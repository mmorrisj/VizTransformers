import { HOME_ADDRESS } from './LessonPicker';

/** Shown when a lesson ends: what the model did, and where to go next. */
export function SummaryCard({ summary, next, exercise, onReplay }: { summary: string; next?: { title: string; href: string }; exercise?: { title: string; href: string }; onReplay: () => void }) {
  return (
    <section className="panel takeaway" aria-live="polite">
      <div className="caption-step">In this lesson</div>
      <div className="caption-body">
        <p className="takeaway-text">{summary}</p>
      </div>
      <div className="takeaway-actions">
        <button type="button" className="toggle" onClick={onReplay}>
          Watch again
        </button>
        {exercise && (
          <a className="toggle" href={exercise.href} target="_blank" rel="noreferrer">
            {exercise.title}
          </a>
        )}
        <a className="toggle toggle-main" href={next?.href ?? HOME_ADDRESS}>
          {next ? `Next: ${next.title}` : 'Back to all lessons'}
        </a>
      </div>
    </section>
  );
}
