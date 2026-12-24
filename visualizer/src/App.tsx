import { chooser, lessons, played } from './lessons';
import { findLesson, lessonAfter } from './lessons/find';
import { Chooser } from './ui/Chooser';
import { ShowPage } from './show/ShowPage';
import { LandingPage } from './ui/LandingPage';
import { LessonPlayer } from './ui/LessonPlayer';
import { NoWebGL, webglAvailable } from './ui/NoWebGL';

const canDraw = webglAvailable();
const address = new URLSearchParams(window.location.search);
const asked = address.get('lesson');
const show = address.get('show');
const lesson = findLesson(lessons, asked);

/** With nothing in the address, the landing page. `?lesson=2` opens a lesson, and `?show=` a student's own result. */
export function App() {
  if (show !== null) return canDraw ? <ShowPage view={show} /> : <NoWebGL />;
  // The landing page is plain text, so it works even where the 3D scene cannot.
  if (asked === null) return <LandingPage lessons={lessons} />;
  if (!canDraw) return <NoWebGL />;
  const script = played.find((l) => l.id === lesson.id);
  if (!script) return <Chooser lesson={chooser} lessons={lessons} />;
  return <LessonPlayer script={script} lessons={lessons} next={lessonAfter(lessons, lesson.id)} />;
}
