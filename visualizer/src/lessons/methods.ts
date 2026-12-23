import { finalScore, prompting, RANK, runs } from '../data/more';
import { m } from '../data/model';

/** What lesson 9 compares: ways to change a model, what each trains, and how each suits a goal. */

export type MethodId = 'prompt' | 'retrieval' | 'tools' | 'head' | 'lora' | 'full';
export type GoalId = 'facts' | 'actions' | 'labels' | 'style' | 'field';
export type Fit = 'first' | 'possible' | 'poor';

export interface Shape {
  name: string;
  width: number;
  blocks: number;
  heads: number;
  keyValueHeads: number;
  feedForwardWidth: number;
  vocab: number;
  /** Whether the output layer reuses the embedding table. */
  tied: boolean;
}

/** The 7B shape is from the config.json that Qwen publishes with Qwen2.5-7B. */
export const models: readonly Shape[] = [
  { name: m.name, width: m.width, blocks: m.blocks, heads: m.heads, keyValueHeads: m.keyValueHeads, feedForwardWidth: m.feedForwardWidth, vocab: m.vocab, tied: m.tiedEmbedding },
  { name: 'Qwen2.5-7B', width: 3584, blocks: 28, heads: 28, keyValueHeads: 4, feedForwardWidth: 18944, vocab: 152064, tied: false },
];

/** The width of the keys and values: fewer sets than queries, because heads share them. */
const narrow = (s: Shape) => (s.width / s.heads) * s.keyValueHeads;

export function totalWeights(s: Shape): number {
  const { width: w } = s;
  const attention = w * w + w + 2 * (narrow(s) * w + narrow(s)) + w * w;
  const block = attention + 3 * w * s.feedForwardWidth + 2 * w;
  return s.vocab * w * (s.tied ? 1 : 2) + s.blocks * block + w;
}

const LABELS = 4;

/** How many weights a method trains. */
export function trainedWeights(method: MethodId, s: Shape): number {
  if (method === 'full') return totalWeights(s);
  if (method === 'head') return LABELS * s.width + LABELS;
  if (method === 'lora') return s.blocks * RANK * (2 * (s.width + narrow(s)) + 2 * (s.width + s.width));
  return 0;
}

/** Bytes for each number: frozen weights in 16 bits; trained ones as a 32-bit weight, its gradient and two AdamW averages. */
const FROZEN = 2;
const TRAINED = 16;

/** Memory for the weights, in bytes. Leaves out the values passing through, which depend on batch size and text length. */
export function memoryBytes(method: MethodId, s: Shape): number {
  const trained = trainedWeights(method, s);
  const frozen = method === 'full' ? 0 : totalWeights(s);
  return frozen * FROZEN + trained * TRAINED;
}

const score = (r: { right: number; of: number }) => `${r.right} of ${r.of}`;

export const methods: readonly { id: MethodId; name: string; changes: string; tickets: string; code: string }[] = [
  { id: 'prompt', name: 'Prompt', changes: 'Tokens: instructions and examples in front', tickets: score(prompting.tries[2]), code: 'prompt = instruction + examples + text\nmodel.generate(**tok(prompt,\n    return_tensors="pt"))' },
  { id: 'retrieval', name: 'Retrieval', changes: 'Tokens: a passage found for each request', tickets: 'not tried', code: 'best = (d @ embed(question)).argmax()\nprompt = passages[best] + question' },
  { id: 'tools', name: 'Tools', changes: 'Tokens: results from your own programs', tickets: 'not tried', code: 'tok.apply_chat_template(\n    messages, tools=[order_status],\n    add_generation_prompt=True)' },
  { id: 'head', name: 'New head', changes: 'Weights: a small new output layer', tickets: score(finalScore(runs.head)), code: `head = torch.nn.Linear(width, ${LABELS})\noptimizer = torch.optim.AdamW(\n    head.parameters(), lr=1e-3)` },
  { id: 'lora', name: 'LoRA', changes: 'Weights: small matrices beside frozen ones', tickets: score(finalScore(runs.lora)), code: `config = LoraConfig(\n    r=${RANK}, lora_alpha=16,\n    target_modules=[\n        "q_proj", "k_proj",\n        "v_proj", "o_proj"])\nmodel = get_peft_model(model, config)` },
  { id: 'full', name: 'Full', changes: 'Weights: all of them', tickets: score(finalScore(runs.full)), code: 'optimizer = torch.optim.AdamW(\n    model.parameters(), lr=2e-5)' },
];

export const goals: readonly { id: GoalId; name: string; fits: Record<MethodId, readonly [Fit, string]> }[] = [
  {
    id: 'facts',
    name: 'Answer from documents that change',
    fits: {
      prompt: ['possible', 'This works when all the documents fit in the context window. They are read again on every request.'],
      retrieval: ['first', 'Only the passages that match are added. When a document changes, the next answer can use the new text.'],
      tools: ['possible', 'A search tool lets the model decide when to look something up. It needs a model trained to call tools.'],
      head: ['poor', 'A new head picks from fixed labels, so it cannot write an answer.'],
      lora: ['poor', 'Facts learned in training are recalled unreliably, and each change to a document would need more training.'],
      full: ['poor', 'Facts learned in training are recalled unreliably, and each change to a document would need more training.'],
    },
  },
  {
    id: 'actions',
    name: 'Look up live data or take an action',
    fits: {
      prompt: ['poor', 'A fixed prompt cannot hold data that changes from minute to minute, and it cannot act.'],
      retrieval: ['possible', 'This suits live text that has been indexed. It can read but not act.'],
      tools: ['first', 'The model writes a call, and your program runs it and adds the result. Your program decides what is allowed.'],
      head: ['possible', 'A head can choose which of a few fixed actions to take, but it cannot fill in details such as an order number.'],
      lora: ['possible', 'Training can teach a model your tools and their format. The program that runs them is still needed.'],
      full: ['possible', 'Training can teach a model your tools and their format, at a much higher cost than LoRA.'],
    },
  },
  {
    id: 'labels',
    name: 'Sort text into fixed labels',
    fits: {
      prompt: ['first', 'It needs no training, so it gives a score to compare the others with. A small model may do poorly.'],
      retrieval: ['possible', 'Finding similar labelled examples and adding them to the prompt can help. It adds a search to every request.'],
      tools: ['poor', 'There is nothing to look up or run. The answer depends only on the text.'],
      head: ['first', 'It trains in seconds and always returns one of the labels. It needs labelled examples.'],
      lora: ['possible', 'This can score higher than a new head when the labels are subtle. It costs more to train.'],
      full: ['possible', 'This can score well, but it trains every weight for a task that seldom needs it.'],
    },
  },
  {
    id: 'style',
    name: 'Always reply in our format or tone',
    fits: {
      prompt: ['first', 'Describe the format and show a few examples. Train only if the replies still drift.'],
      retrieval: ['poor', 'Retrieval supplies facts. It has little effect on how a reply is written.'],
      tools: ['poor', 'Tools supply results. They have little effect on how a reply is written.'],
      head: ['poor', 'A new head replaces writing with fixed labels.'],
      lora: ['first', 'Training on examples of good replies teaches the format itself, so the prompt can be short.'],
      full: ['possible', 'This works too, but it makes a full copy of the model for each style.'],
    },
  },
  {
    id: 'field',
    name: 'Work in the language of our field',
    fits: {
      prompt: ['possible', 'A short glossary in the prompt covers a few terms, but not a whole field.'],
      retrieval: ['possible', 'Adding definitions and similar documents helps while the terms are few.'],
      tools: ['poor', 'Tools supply results. They do not teach the model to read a field.'],
      head: ['poor', 'The frozen model still reads the text the way it did before.'],
      lora: ['possible', 'This is a common first attempt. A higher rank gives it more weights to learn with.'],
      full: ['first', 'Continued training on a large amount of text from the field can change how the whole model reads it. Check that other skills survive.'],
    },
  },
];
