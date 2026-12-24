import { played } from '../lessons';
import { exerciseAddress, exercises } from '../lessons/exercises';
import type { LessonHead } from '../lessons/types';
import { data } from '../data/model';
import { lessonAddress } from './LessonPicker';

/** "Lesson 3: Attention" becomes the number and the name, so the card can set them apart. */
function splitTitle(title: string): { label: string; name: string } {
  const [label, ...rest] = title.split(': ');
  return { label, name: rest.join(': ') };
}

/** The first page: every lesson, and the exercises that go with them. */
export function LandingPage({ lessons }: { lessons: readonly LessonHead[] }) {
  return (
    <main className="landing">
      <header className="landing-head">
        <h1>Inside the model</h1>
        <p>
          Follow one sentence through {data.model.name}, a real language model, and see which parts you could change to fine-tune or augment
          it. The numbers come from running that model, or from its shapes.
        </p>
      </header>
      <section aria-labelledby="lessons-heading">
        <h2 id="lessons-heading">Lessons</h2>
        <ol className="cards">
          {lessons.map((lesson) => {
            const { label, name } = splitTitle(lesson.title);
            const seconds = played.find((l) => l.id === lesson.id)?.duration;
            return (
              <li key={lesson.id}>
                <a className="panel card" href={lessonAddress(lesson.id)}>
                  <span className="card-label">
                    {label} · {seconds ? `${Math.round(seconds)} seconds` : 'interactive'}
                  </span>
                  <span className="card-name">{name}</span>
                  <span className="card-principle">{lesson.principle}</span>
                </a>
              </li>
            );
          })}
        </ol>
      </section>
      <section aria-labelledby="exercises-heading">
        <h2 id="exercises-heading">Exercises</h2>
        <p className="landing-note">These notebooks run the real model in Google Colab, then show your own results in 3D here. You need a Google account.</p>
        <ul className="cards">
          {exercises.map((e) => {
            const { label, name } = splitTitle(e.title);
            return (
              <li key={e.file}>
                <a className="panel card" href={exerciseAddress(e)} target="_blank" rel="noreferrer">
                  <span className="card-label">
                    {label} · about {e.minutes} minutes
                  </span>
                  <span className="card-name">{name}</span>
                  <span className="card-principle">{e.text}</span>
                </a>
              </li>
            );
          })}
        </ul>
      </section>
    </main>
  );
}
