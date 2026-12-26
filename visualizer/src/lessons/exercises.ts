/** The notebooks in exercises/. They open in Google Colab from the main branch. */

const COLAB = 'https://colab.research.google.com/github/mmorrisj/VizTransformers/blob/main/exercises/';

export interface Exercise {
  /** The lessons it goes with. */
  lessons: readonly string[];
  title: string;
  text: string;
  minutes: number;
  file: string;
}

export const exercises: readonly Exercise[] = [
  { lessons: ['the-whole-model', 'tokens-and-embeddings'], title: 'Exercise 1: Run your own sentence', text: 'Cut your own text into tokens, then view what the model expects after each one.', minutes: 25, file: '01-tokens.ipynb' },
  { lessons: ['attention'], title: 'Exercise 3: Find an attention head', text: 'Look for heads that link two words in your own sentence, view them in 3D, then test whether the model needs them.', minutes: 30, file: '03-attention.ipynb' },
  { lessons: ['inside-a-block'], title: 'Exercise 4: Read the prediction early', text: 'Stop the model after each of its 24 blocks, and find where an answer first appears.', minutes: 25, file: '04-blocks.ipynb' },
  { lessons: ['predicting-and-looping'], title: 'Exercise 5: Change how tokens are chosen', text: 'Change the temperature and top-p, view the odds side by side, and compare the text that comes out.', minutes: 25, file: '05-sampling.ipynb' },
  { lessons: ['how-training-changes-weights'], title: 'Exercise 6: Train on one example', text: 'Train every weight on one example at three learning rates, and view what it did to other prompts.', minutes: 30, file: '06-training.ipynb' },
  { lessons: ['fine-tuning'], title: 'Exercise 7: Fine-tune with LoRA', text: 'Train LoRA three ways, compare the scores in 3D, then sort text into labels of your own.', minutes: 45, file: '07-lora.ipynb' },
  { lessons: ['augmenting'], title: 'Exercise 8: Add a passage', text: 'Put a passage in front of a question, then a wrong one, and view how closely the answer follows.', minutes: 25, file: '08-passages.ipynb' },
  { lessons: ['choose-your-change'], title: 'Exercise 9: Test your choice', text: 'Test an instruction, examples in the prompt and LoRA on one task, then on a task of your own.', minutes: 45, file: '09-choose.ipynb' },
];

export const exerciseAddress = (e: Exercise) => COLAB + e.file;
export const exerciseFor = (lesson: string) => exercises.find((e) => e.lessons.includes(lesson));
