import { lesson1 } from './lesson1';
import { lesson2 } from './lesson2';
import { lesson3 } from './lesson3';
import type { LessonScript } from './types';

export const lessons: readonly LessonScript[] = [lesson1, lesson2, lesson3];

/** The rest of the module, listed on the landing page so its shape is clear. */
export const planned: readonly { title: string; principle: string }[] = [
  { title: 'Lesson 4: Inside a block', principle: 'Attention, then feed-forward, each adding to a running stream.' },
  { title: 'Lesson 5: Predicting and looping', principle: 'How one token at a time becomes text.' },
  { title: 'Lesson 6: How training changes weights', principle: 'A wrong prediction, turned into a small change to each weight.' },
  { title: 'Lesson 7: Fine-tuning', principle: 'What moves in full fine-tuning, in LoRA, and with a new output head.' },
  { title: 'Lesson 8: Augmenting', principle: 'Prompts, retrieval and tools change what goes in. The weights stay frozen.' },
  { title: 'Lesson 9: Choose your change', principle: 'Pick a goal and a method, and see what trains and roughly what memory it takes.' },
];
