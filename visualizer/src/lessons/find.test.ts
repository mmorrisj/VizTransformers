import { describe, expect, it } from 'vitest';
import { findLesson, lessonAfter } from './find';
import { lessons } from './index';

describe('finding a lesson from the address', () => {
  it('finds a lesson by id or by number', () => {
    expect(findLesson(lessons, 'attention').id).toBe('attention');
    expect(findLesson(lessons, '2').id).toBe('tokens-and-embeddings');
  });
  it('falls back to the first lesson when the address asks for nothing or for nonsense', () => {
    for (const asked of [null, '', ' ', 'nope', '99', '-1', '1.5']) expect(findLesson(lessons, asked).id, String(asked)).toBe('the-whole-model');
  });
  it('knows which lesson comes next, and that the last has none', () => {
    expect(lessonAfter(lessons, 'the-whole-model')?.id).toBe('tokens-and-embeddings');
    expect(lessonAfter(lessons, 'attention')?.id).toBe('inside-a-block');
    expect(lessonAfter(lessons, 'choose-your-change')).toBeUndefined();
    expect(lessonAfter(lessons, 'nope')).toBeUndefined();
  });
});
