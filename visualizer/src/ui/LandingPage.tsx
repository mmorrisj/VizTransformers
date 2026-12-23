import { planned } from '../lessons';
import type { LessonScript } from '../lessons/types';
import { data } from '../data/model';
import { lessonAddress } from './LessonPicker';

/** "Lesson 3: Attention" becomes the number and the name, so the card can set them apart. */
function splitTitle(title: string): { label: string; name: string } {
  const [label, ...rest] = title.split(': ');
  return { label, name: rest.join(': ') };
}

/** The first page: every lesson, and the ones still to come. */
export function LandingPage({ lessons }: { lessons: readonly LessonScript[] }) {
  return (
    <main className="landing">
      <header className="landing-head">
        <h1>Inside the model</h1>
        <p>
          Follow one sentence through {data.model.name}, a real language model, and see which parts you could change to fine-tune or augment
          it. Every number comes from running that model.
        </p>
      </header>
      <section aria-labelledby="lessons-heading">
        <h2 id="lessons-heading">Lessons</h2>
        <ol className="cards">
          {lessons.map((lesson) => {
            const { label, name } = splitTitle(lesson.title);
            return (
              <li key={lesson.id}>
                <a className="panel card" href={lessonAddress(lesson.id)}>
                  <span className="card-label">
                    {label} · {Math.round(lesson.duration)} seconds
                  </span>
                  <span className="card-name">{name}</span>
                  <span className="card-principle">{lesson.principle}</span>
                </a>
              </li>
            );
          })}
        </ol>
      </section>
      <section aria-labelledby="planned-heading">
        <h2 id="planned-heading">Coming next</h2>
        <ol className="cards">
          {planned.map(({ title, principle }) => {
            const { label, name } = splitTitle(title);
            return (
              <li key={title}>
                <div className="panel card card-planned">
                  <span className="card-label">{label}</span>
                  <span className="card-name">{name}</span>
                  <span className="card-principle">{principle}</span>
                </div>
              </li>
            );
          })}
        </ol>
      </section>
    </main>
  );
}
