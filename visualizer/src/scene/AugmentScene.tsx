import { Line } from '@react-three/drei';
import { augment, finalScore, prompting, runs, visible } from '../data/more';
import { count, percent } from '../data/model';
import { palette, sizes } from '../theme';
import type { SceneLabel } from './labels/types';
import { appear, leave, mix, mix3, mixAll, row, tileWidth } from './layout';
import { OddsBar, ScoreGrid, Slab, Tile } from './parts';
import type { Vec3 } from '../lessons/types';

/** Lesson 8: three ways to change what goes in, while every weight stays as it was. */

export const cues = { ask: 0, search: 14, paste: 28, attend: 41, examples: 54, tool: 70, window: 87, end: 101 } as const;

const tokens = augment.prompt.map(visible);
const cut = tokens.length - augment.bareTokens;
const passage = tokens.slice(0, cut);
const question = tokens.slice(cut);
export const SCALE = 0.86;
const scaled = (p: { x: number; w: number }) => ({ x: p.x * SCALE, w: p.w });
const questionPlaces = row(question, 0.08).map(scaled);
const passagePlaces = row(passage, 0.08).map(scaled);
export const HALF = questionPlaces[question.length - 1].x + (questionPlaces[question.length - 1].w * SCALE) / 2;
export const PASSAGE_Y = 1.15;
export const MODEL_Y = 2.9;
export const ODDS_Y = 4.1;
const FULL = 3;
const { width, gap } = sizes.odds;
const oddsX = (i: number) => (i - (augment.days.length - 1) / 2) * (width + gap * 1.5);
const LAST = questionPlaces[question.length - 1].x;
const THERE = passagePlaces[augment.answerAt].x;

export const SEARCH = { x: 30, top: 2.6, first: 1.1, step: 0.85, scale: 0.95 };
const passageY = (i: number) => SEARCH.first - i * SEARCH.step;

export const TRIES = { x: -30, pitch: 3.2, y: 0 };
const tries = [
  ...prompting.tries.slice(0, 3).map((x) => ({ name: x.name, right: x.right, of: x.of, byTeam: x.byTeam, hint: `${x.tokens} extra tokens` })),
  { name: 'LoRA, for comparison', ...finalScore(runs.lora), hint: 'no extra tokens' },
].map((x, i) => ({ ...x, x: TRIES.x + (i - 1.5) * TRIES.pitch }));

const { tool } = augment;
const call = tool.call.split('\n')[1];
const answer = tool.answer.split('. ').slice(0, 2).join('. ') + '.';
export const TALK = { x: 62, top: 2.6, step: 1.45, scale: 0.86 };
const talk = [
  { id: 'user', who: 'Question', text: tool.question },
  { id: 'call', who: 'The model writes', text: call },
  { id: 'result', who: 'Your program adds', text: JSON.stringify(tool.result).replace(/([:,])/g, '$1 ') },
  { id: 'answer', who: 'The model writes', text: answer },
].map((x, i) => ({ ...x, y: TALK.top - i * TALK.step, at: cues.tool + 0.6 + i * 2.6 }));

export const WINDOW = { x: -64, width: 11, y: 0, height: 0.8 };
const perToken = WINDOW.width / augment.contextWindow;

/** The arc from the last token of the question up to the answer in the passage. */
function reach(p: number): Vec3 {
  return [mix(LAST, THERE, p), mix(0.3, PASSAGE_Y + 0.25, p) + Math.sin(Math.PI * p) * 0.9, 0.1];
}
const REACH = Array.from({ length: 41 }, (_, i) => [...reach(i / 40)] as [number, number, number]);

export function AugmentScene({ t }: { t: number }) {
  const main = Math.max(leave(t, cues.search + 0.6), appear(t, cues.paste - 0.1, 0.6) * leave(t, cues.examples + 0.6));
  const pasted = appear(t, cues.paste + 1, 1.6);
  const found = appear(t, cues.attend + 3, 2);
  const values = mixAll(augment.without, augment.with, found);
  const share = augment.attention.shares[augment.answerAt];
  const search = appear(t, cues.search) * leave(t, cues.paste + 0.6);
  const picked = appear(t, cues.search + 7);
  const examples = appear(t, cues.examples) * leave(t, cues.tool + 0.6);
  const talking = appear(t, cues.tool) * leave(t, cues.window + 0.6);
  const window_ = appear(t, cues.window);
  return (
    <>
      {main > 0 && (
        <>
          {question.map((w, i) => (
            <Tile key={i} text={w} scale={SCALE} width={questionPlaces[i].w} position={[questionPlaces[i].x, 0, 0]} opacity={main * appear(t, 0.2)} focus={i === question.length - 1 ? appear(t, cues.attend) : 0} />
          ))}
          {passage.map((w, i) => (
            <Tile key={i} text={w} scale={SCALE} width={passagePlaces[i].w} position={mix3([passagePlaces[i].x, PASSAGE_Y + 1.2, 1], [passagePlaces[i].x, PASSAGE_Y, 0], pasted)} opacity={main * pasted} />
          ))}
          <Slab solid size={[10.8, 0.5, 1.6]} position={[0, MODEL_Y, -0.5]} opacity={main * appear(t, 0.8)} lit={Math.max(appear(t, 2) * leave(t, 3.4), appear(t, cues.attend + 1.5) * leave(t, cues.attend + 4))} />
          {values.map((p, i) => (
            <OddsBar key={i} height={Math.max(0.02, p * FULL)} position={[oddsX(i), ODDS_Y, 0]} opacity={main * appear(t, 3) * (t < cues.search ? 1 : appear(t, cues.attend + 1.5))} />
          ))}
          <Line points={REACH} color={palette.attention} lineWidth={sizes.arc.min + sizes.arc.perShare * share * appear(t, cues.attend + 0.6, 1.4)} transparent opacity={main * appear(t, cues.attend + 0.6)} />
        </>
      )}

      {search > 0 && (
        <>
          <Tile text={augment.question} scale={SEARCH.scale} width={tileWidth(augment.question) * 0.94} position={[SEARCH.x, SEARCH.top, 0]} opacity={search} />
          {augment.passages.map((p, i) => (
            <Tile key={p.text} text={p.text} scale={SEARCH.scale} width={tileWidth(p.text) * 0.94} position={[SEARCH.x, passageY(i), 0]} opacity={search * appear(t, cues.search + 1 + i * 0.5) * (i === augment.best ? 1 : 1 - 0.65 * picked)} focus={i === augment.best ? picked : 0} />
          ))}
        </>
      )}

      {tries.map((x, i) => (
        <ScoreGrid key={x.name} byTeam={x.byTeam} x={x.x} y={TRIES.y} opacity={examples * appear(t, cues.examples + 0.4 + i * 1.4)} fill={appear(t, cues.examples + 0.8 + i * 1.4, 1.2)} />
      ))}

      {talk.map((x) => (
        <Tile key={x.id} text={x.text} scale={TALK.scale} width={tileWidth(x.text) * 0.94} position={[TALK.x, x.y, 0]} opacity={talking * appear(t, x.at)} />
      ))}

      {window_ > 0 && (
        <>
          <Line
            points={[[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5], [-0.5, -0.5]].map(([x, y]) => [WINDOW.x + x * WINDOW.width, WINDOW.y + y * WINDOW.height, 0] as [number, number, number])}
            color={palette.token}
            lineWidth={2}
            transparent
            opacity={window_}
          />
          <mesh position={[WINDOW.x - WINDOW.width / 2 + (perToken * tool.secondTokens) / 2, WINDOW.y, 0]}>
            <boxGeometry args={[perToken * tool.secondTokens * appear(t, cues.window + 1.5) + 0.001, WINDOW.height, 0.1]} />
            <meshBasicMaterial color={palette.token} transparent opacity={window_} toneMapped={false} />
          </mesh>
        </>
      )}
    </>
  );
}

export function augmentLabels(t: number): SceneLabel[] {
  const main = Math.max(leave(t, cues.search - 0.7), appear(t, cues.paste + 0.6) * leave(t, cues.examples - 0.7));
  const odds = main * appear(t, 3.6) * (t < cues.search ? 1 : appear(t, cues.attend + 2));
  const values = mixAll(augment.without, augment.with, appear(t, cues.attend + 3, 2));
  const search = appear(t, cues.search + 0.8) * leave(t, cues.paste - 0.7);
  const examples = leave(t, cues.tool - 0.7);
  const talking = leave(t, cues.window - 0.7);
  const from = WINDOW.x - WINDOW.width / 2;
  return [
    { id: 'model', kind: 'note', anchor: [-5.4, MODEL_Y, 0.3], text: 'The model', hint: 'weights unchanged', offset: [-10, -62], opacity: main * appear(t, 1.4) },
    ...augment.days.map((d, i): SceneLabel => ({ id: `day-${d}`, kind: 'name', anchor: [oddsX(i), ODDS_Y, 0.2], text: d, opacity: odds })),
    ...augment.days.map((d, i): SceneLabel => ({ id: `odds-${d}`, kind: 'value', anchor: [oddsX(i), ODDS_Y + values[i] * FULL + 0.3, 0], text: percent(values[i], values[i] < 0.01 ? 1 : 0), opacity: odds })),
    { id: 'pasted', kind: 'note', anchor: [passagePlaces[cut - 1].x + 0.3, PASSAGE_Y, 0], text: 'Added in front', hint: `${cut} tokens`, offset: [90, -6], opacity: main * appear(t, cues.paste + 2.6) * leave(t, cues.attend - 0.7) },
    { id: 'share', kind: 'value', anchor: [reach(0.45)[0], reach(0.45)[1] + 0.3, 0.1], text: percent(augment.attention.shares[augment.answerAt]), opacity: main * appear(t, cues.attend + 2) },
    ...augment.passages.map((p, i): SceneLabel => ({ id: `cosine-${i}`, kind: 'value', anchor: [SEARCH.x + 3.6, passageY(i), 0], text: p.cosine.toFixed(2), opacity: search * appear(t, cues.search + 3.8 + i * 0.4) })),
    ...tries.map((x, i): SceneLabel => ({ id: `try-${i}`, kind: 'name', anchor: [x.x, TRIES.y - 0.3, 0.1], text: x.name, opacity: examples * appear(t, cues.examples + 0.8 + i * 1.4) })),
    ...tries.map((x, i): SceneLabel => ({ id: `try-hint-${i}`, kind: 'value', anchor: [x.x, TRIES.y - 1.15, 0], text: x.hint, opacity: examples * appear(t, cues.examples + 0.8 + i * 1.4) })),
    ...tries.map((x, i): SceneLabel => ({ id: `try-score-${i}`, kind: 'value', anchor: [x.x, TRIES.y + 3.75, 0], text: `${x.right} of ${x.of}`, opacity: examples * appear(t, cues.examples + 1.6 + i * 1.4) })),
    ...talk.map((x): SceneLabel => ({ id: `talk-${x.id}`, kind: 'value', anchor: [TALK.x, x.y + 0.46, 0], text: x.who, opacity: talking * appear(t, x.at) })),
    { id: 'used', kind: 'note', anchor: [from + perToken * tool.secondTokens, WINDOW.y + 0.3, 0], text: `${tool.secondTokens} tokens used`, hint: 'by the order question', offset: [70, -80], opacity: appear(t, cues.window + 2.4) },
    { id: 'window', kind: 'name', anchor: [WINDOW.x, WINDOW.y - WINDOW.height / 2 - 0.1, 0], text: `Context window: ${count(augment.contextWindow)} tokens`, opacity: appear(t, cues.window + 0.8) },
  ];
}
