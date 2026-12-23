import type { ComponentType } from 'react';
import type { SceneLabel } from '../scene/labels/types';

export type Vec3 = readonly [number, number, number];

export interface CameraPose {
  position: Vec3;
  target: Vec3;
}

/** What a data scientist would want beside the picture: shapes, counts and the code that does it. */
export interface Panel {
  title: string;
  /** Names and values, such as a matrix and its shape. */
  rows?: readonly (readonly [string, string])[];
  /** A short piece of PyTorch or transformers code. */
  code?: string;
  /** How to read the picture, where a drawing choice matters. */
  note?: string;
}

export interface Step {
  id: string;
  /** When this step begins, in seconds. */
  at: number;
  /** One or two plain sentences describing what is on screen now. */
  caption: string;
  notice?: string;
  camera?: CameraPose;
  panel?: Panel;
  /** Points that must be in sight when the step has settled. Checked by lessons.test.ts. */
  subjects?: readonly Vec3[];
}

export type FormId = 'token' | 'vector' | 'weights' | 'odds' | 'attention' | 'focus' | 'training' | 'score';

/** What every lesson has, whether or not it plays. */
export interface LessonHead {
  id: string;
  /** "Lesson 2: Tokens and embeddings". */
  title: string;
  /** What the lesson shows, in one sentence. */
  principle: string;
}

export interface LessonScript extends LessonHead {
  /** Shown when the lesson ends: what the model did, in one sentence. */
  summary: string;
  duration: number;
  steps: readonly Step[];
  /** When each visual form first appears, for the legend. */
  forms: readonly { id: FormId; at: number }[];
  /** Draws the lesson at time `t`. It must depend on `t` and nothing else that changes. */
  Scene: ComponentType<{ t: number }>;
  /** The text pinned to the scene at time `t`. */
  labels: (t: number) => readonly SceneLabel[];
}
