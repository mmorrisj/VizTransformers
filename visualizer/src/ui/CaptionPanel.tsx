import type { Step } from '../lessons/types';

/** The caption for the current step, and what to notice in it. Screen readers hear each new caption. */
export function CaptionPanel({ step, index, count }: { step: Step; index: number; count: number }) {
  return (
    <section className="panel caption" aria-live="polite">
      <div className="caption-step">
        Step {index + 1} of {count}
      </div>
      {/* A new key for each step, so each caption arrives with its own short entrance. */}
      <div className="caption-body" key={index}>
        <p className="caption-text">{step.caption}</p>
        {step.notice && (
          <p className="caption-notice">
            <strong>What to notice:</strong> {step.notice}
          </p>
        )}
      </div>
    </section>
  );
}
