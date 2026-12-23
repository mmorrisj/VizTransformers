import { chooser, lessons, played } from './lessons';
import { findLesson, lessonAfter } from './lessons/find';
import { Chooser } from './ui/Chooser';
import { LandingPage } from './ui/LandingPage';
import { LessonPlayer } from './ui/LessonPlayer';
import { NoWebGL, webglAvailable } from './ui/NoWebGL';

const canDraw = webglAvailable();
const asked = new URLSearchParams(window.location.search).get('lesson');
const lesson = findLesson(lessons, asked);

/** With nothing in the address, the landing page. `?lesson=2` opens a lesson. */
export function App() {
  // The landing page is plain text, so it works even where the 3D scene cannot.
  if (asked === null) return <LandingPage lessons={lessons} />;
  if (!canDraw) return <NoWebGL />;
  const script = played.find((l) => l.id === lesson.id);
  if (!script) return <Chooser lesson={chooser} lessons={lessons} />;
  return <LessonPlayer script={script} lessons={lessons} next={lessonAfter(lessons, lesson.id)} />;
}
