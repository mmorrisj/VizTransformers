/** The notebooks in exercises/. They open in Google Colab from the main branch. */

const COLAB = 'https://colab.research.google.com/github/mmorrisj/VizTransformers/blob/main/exercises/';

export interface Exercise {
  /** The lesson it goes with. */
  lesson: string;
  title: string;
  text: string;
  minutes: number;
  file: string;
}

export const exercises: readonly Exercise[] = [
  { lesson: 'attention', title: 'Exercise 3: Find an attention head', text: 'Look for heads that link two words in your own sentence, view them in 3D, then test whether the model needs them.', minutes: 30, file: '03-attention.ipynb' },
  { lesson: 'fine-tuning', title: 'Exercise 7: Fine-tune with LoRA', text: 'Train LoRA three ways, compare the scores in 3D, then sort text into labels of your own.', minutes: 45, file: '07-lora.ipynb' },
];

export const exerciseAddress = (e: Exercise) => COLAB + e.file;
export const exerciseFor = (lesson: string) => exercises.find((e) => e.lesson === lesson);
