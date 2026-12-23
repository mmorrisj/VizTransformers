import { lesson1 } from './lesson1';
import { lesson2 } from './lesson2';
import { lesson3 } from './lesson3';
import { lesson4 } from './lesson4';
import { lesson5 } from './lesson5';
import { lesson6 } from './lesson6';
import { lesson7 } from './lesson7';
import { lesson8 } from './lesson8';
import type { LessonHead, LessonScript } from './types';

/** The lessons that play from start to end. */
export const played: readonly LessonScript[] = [lesson1, lesson2, lesson3, lesson4, lesson5, lesson6, lesson7, lesson8];

/** The last lesson has no timeline: the student picks a goal and a method. See ui/Chooser.tsx. */
export const chooser: LessonHead = {
  id: 'choose-your-change',
  title: 'Lesson 9: Choose your change',
  principle: 'Pick a goal and a method, and see what trains and roughly how much memory it takes.',
};

export const lessons: readonly LessonHead[] = [...played, chooser];
