import { augment, finalScore, prompting, runs } from '../data/more';
import { count, percent } from '../data/model';
import { AugmentScene, augmentLabels, cues, HALF, ODDS_Y, SEARCH, TALK, TRIES, WINDOW } from '../scene/AugmentScene';
import type { LessonScript, Vec3 } from './types';
import { frontView, view } from './views';

const { days, tool, passages, best, attention } = augment;
const DAY = days.indexOf('Thursday');
const [alone, told, shown, chat] = prompting.tries;
const main = view(0, 2.9, 19);
const everything: Vec3[] = [[-HALF, 0, 0], [HALF, 0, 0], [0, ODDS_Y + 3.4, 0]];

export const lesson8: LessonScript = {
  id: 'augmenting',
  title: 'Lesson 8: Augmenting',
  principle: 'Prompts, retrieval and tools change the tokens that go in. No weight changes.',
  summary: `One added sentence took "Thursday" from ${percent(augment.without[DAY])} to ${percent(augment.with[DAY])}. The weights stayed the same, so the text has to be added every time.`,
  duration: cues.end,
  forms: [
    { id: 'token', at: 0 },
    { id: 'weights', at: 0.8 },
    { id: 'odds', at: 3 },
    { id: 'focus', at: cues.search + 7 },
    { id: 'attention', at: cues.attend + 0.6 },
    { id: 'score', at: cues.examples + 0.4 },
  ],
  Scene: AugmentScene,
  labels: augmentLabels,
  steps: [
    {
      id: 'ask',
      at: cues.ask,
      caption: 'Harlow Tools is an invented company, so nothing in training could have told the model when it collects returns. Its odds are spread thinly over the days.',
      camera: main,
      subjects: everything,
      panel: {
        title: 'Without help',
        rows: days.map((d, i) => [d, percent(augment.without[i], 1)] as const),
        code: `Question: ${augment.question.replace(' collect', '\n  collect')}\nAnswer: Every`,
        note: 'The odds do not add up to 100% because other tokens are possible too.',
      },
    },
    {
      id: 'search',
      at: cues.search,
      caption: 'Retrieval looks for text that might hold the answer. The question and each passage become a vector, and the passage closest to the question is chosen.',
      notice: 'The numbers are cosine similarity: 1 means pointing the same way.',
      camera: frontView(SEARCH.x + 0.4, 0.2, 14.5),
      subjects: [[SEARCH.x - 3.6, SEARCH.top + 0.3, 0], [SEARCH.x + 4, -2.6, 0]],
      panel: {
        title: 'Finding the passage',
        rows: [['Search model', augment.searchModel], ['Vector width', `${augment.searchWidth}`], ['Best match', passages[best].cosine.toFixed(2)]],
        code: `q = embed(question)    # unit length\nd = embed(passages)    # unit length\nbest = (d @ q).argmax()`,
        note: 'A separate, small model makes these vectors. They describe whole passages, unlike the token vectors inside the language model.',
      },
    },
    {
      id: 'paste',
      at: cues.paste,
      caption: `The passage is placed in front of the question. To the model it is just ${augment.answerAt + 2} more tokens.`,
      camera: main,
      subjects: everything,
      panel: {
        title: 'The new input',
        rows: [['Before', `${augment.bareTokens} tokens`], ['After', `${augment.prompt.length} tokens`], ['Weights changed', '0']],
        code: `prompt = passages[best] + "\\n"\nprompt += question`,
      },
    },
    {
      id: 'attend',
      at: cues.attend,
      caption: `Now the last token can look back at the passage. In one head it gives "Thursday" ${percent(attention.shares[augment.answerAt])} of its attention, and the odds of "Thursday" rise to ${percent(augment.with[DAY])}.`,
      camera: main,
      subjects: everything,
      panel: {
        title: 'With the passage',
        rows: days.map((d, i) => [d, percent(augment.with[i], 1)] as const),
        note: `The arc shows block ${attention.block}, head ${attention.head}, the head that looks at "Thursday" most. The model can also be wrong when the passage is: it has no other source for this answer.`,
      },
    },
    {
      id: 'examples',
      at: cues.examples,
      caption: `Instructions and examples work the same way. On the tickets from lesson 7, an instruction gets ${told.right} right and four examples get ${shown.right}, against ${finalScore(runs.lora).right} for LoRA.`,
      camera: frontView(TRIES.x, 1.1, 16.5),
      subjects: [[TRIES.x - 1.5 * TRIES.pitch - 1.1, TRIES.y - 1.4, 0], [TRIES.x + 1.5 * TRIES.pitch + 1.1, TRIES.y + 3.9, 0]],
      panel: {
        title: 'The same 40 tickets',
        rows: [[alone.name, `${alone.right}`], [told.name, `${told.right}`], [shown.name, `${shown.right}`], ['Instruct model, instruction only', `${chat.right}`]],
        code: `Sort each support ticket into one team:\nBilling, Shipping, Technical or Account.\n\nTicket: My card was charged twice ...\nTeam: Billing`,
        note: 'This model is very small. Larger ones follow instructions and examples much better, so test prompting on the model you plan to use.',
      },
    },
    {
      id: 'tool',
      at: cues.tool,
      caption: 'With a tool, the model writes a request as text. Your program runs it and adds the result to the tokens, and the model carries on from there.',
      notice: 'The model never runs anything itself. The call and reply shown are recorded.',
      camera: frontView(TALK.x, 0.6, 15.5),
      subjects: [[TALK.x - 5.2, TALK.top + 0.6, 0], [TALK.x + 5.2, TALK.top - 3 * TALK.step - 0.3, 0]],
      panel: {
        title: 'A tool call',
        rows: [['Model', 'Qwen2.5-0.5B-Instruct'], ['Tool', tool.name], ['Weights changed', '0']],
        code: `text = tok.apply_chat_template(\n    messages, tools=[order_status],\n    tokenize=False,\n    add_generation_prompt=True)`,
        note: 'The Instruct model was fine-tuned to write calls in this format. The order and its result are invented.',
      },
    },
    {
      id: 'window',
      at: cues.window,
      caption: `Everything added has to fit in the context window, and is read again on every request. The order question took ${tool.secondTokens} tokens, mostly to describe the tool.`,
      camera: frontView(WINDOW.x, 0, 15),
      subjects: [[WINDOW.x - WINDOW.width / 2, 0.5, 0], [WINDOW.x + WINDOW.width / 2, -1, 0]],
      panel: {
        title: 'What it costs',
        rows: [['Context window', count(augment.contextWindow)], ['Question and tool', `${tool.firstTokens} tokens`], ['With call and result', `${tool.secondTokens} tokens`]],
        code: `model.config.max_position_embeddings`,
        note: 'More tokens mean more time and a larger KV cache. A fine-tuned model needs none of this text, but it cannot pick up a changed fact without more training.',
      },
    },
  ],
};
