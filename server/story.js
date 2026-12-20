import { readFile } from 'node:fs/promises';
import { dailyPuzzle } from './dailyPuzzle.js';

const read = async (name) => JSON.parse(await readFile(new URL(`../src/data/${name}.json`, import.meta.url), 'utf8'));
export const [npcs, scenario, puzzleList, world] = await Promise.all([
  read('npcs'), read('scenario'), read('puzzles'), read('worldMap'),
]);
export const puzzles = new Map(puzzleList.map((puzzle) => [puzzle.id, puzzle]));
const clueTitles = {
  'delay-slip': '점검 연기표', fracture: '갈라진 고정핀', delivery: '차 배달 영수증',
  'letter-fragment': '찢어진 독촉장', 'harbor-log': '부두 출입부', 'lever-note': '비상 정지 기록',
  'stock-ledger': '원본 분류표', carbon: '전사지 사본', latch: '서고 열쇠 사용표',
  schedule: '온실 봉인 시간표', locker: '사물함의 원본 장부', signature: '정정 서명과 봉투',
};
export const clues = new Map(puzzleList.filter(({ rewardClueId }) => rewardClueId)
  .map(({ rewardClueId: id, rewardText: text }) => [id, { id, title: clueTitles[id] ?? id, text }]));
export const episodes = new Map(scenario.episodes.map((episode) => [episode.id, episode]));
for (const clue of scenario.testimonyClues) clues.set(clue.id, clue);

export function startStory() {
  return {
    episodeIndex: 0, puzzleIds: new Set(scenario.episodes[0].initialPuzzleIds),
    clueIds: new Set(), solved: new Set(), fired: new Set(), discussed: new Set(),
    trust: new Map(), history: new Map(), reactions: new Map(), hints: new Map(),
    points: 0, complete: false, daily: dailyPuzzle(),
  };
}

export const episodeOf = (state) => scenario.episodes[state.episodeIndex];
export const topicKey = (state, id) => `${episodeOf(state).id}:${id}`;

export function activePuzzles(state) {
  return [...state.puzzleIds].map((id) => puzzles.get(id)).concat(state.daily);
}

export function coreCount(state) {
  return episodeOf(state).coreClueIds.filter((id) => state.clueIds.has(id)).length;
}

export function verdictReady(state) {
  const { verdict } = episodeOf(state);
  return coreCount(state) >= verdict.minClues && verdict.requiredClueIds.every((id) => state.clueIds.has(id));
}

function exposedPuzzle(puzzle, state) {
  const { id, title, track, category, picarats, question, options, svgDiagram, hints, laytonExplanation } = puzzle;
  const solved = state.solved.has(id);
  return { id, title, track, category, picarats, question, options, svgDiagram, solved,
    hints: hints.slice(0, state.hints.get(id) ?? 0), explanation: solved ? laytonExplanation : null };
}

export function snapshot(state) {
  const episode = episodeOf(state);
  const count = coreCount(state);
  const leads = Object.values(npcs).flatMap((npc) => npc.interrogationTriggers
    .filter((trigger) => trigger.episodeId === episode.id && !state.fired.has(trigger.id) && state.clueIds.has(trigger.clueId))
    .map((trigger) => ({
      npc: npc.name, clue: clues.get(trigger.clueId).title,
      witness: trigger.witnessId && !state.discussed.has(topicKey(state, trigger.witnessId))
        ? npcs[trigger.witnessId].name : null,
    })));
  return {
    episode: { id: episode.id, title: episode.title, summary: episode.summary, number: state.episodeIndex + 1,
      count, target: episode.verdict.minClues, verdictReady: verdictReady(state) },
    npcs: Object.values(npcs).map(({ id, name, age, occupation, zoneId, trustLevel }) => ({
      id, name, age, occupation, zone: world[zoneId].shortName,
      trust: state.trust.get(id) ?? trustLevel, heard: state.discussed.has(topicKey(state, id)),
      recent: state.history.get(topicKey(state, id)) ?? [],
    })),
    evidence: [...state.clueIds].map((id) => clues.get(id)), leads,
    puzzles: activePuzzles(state).map((puzzle) => exposedPuzzle(puzzle, state)),
    points: state.points, complete: state.complete,
  };
}

function permittedPuzzle(state, id) {
  return activePuzzles(state).find((puzzle) => puzzle.id === id);
}

export function revealHint(state, id) {
  const puzzle = permittedPuzzle(state, id);
  if (!puzzle) return { error: '아직 열리지 않은 퍼즐입니다.' };
  const count = Math.min(puzzle.hints.length, (state.hints.get(id) ?? 0) + 1);
  state.hints.set(id, count);
  return { message: `힌트 ${count}/${puzzle.hints.length}`, correct: null };
}

export function solvePuzzle(state, id, answerIndex) {
  const puzzle = permittedPuzzle(state, id);
  if (!puzzle) return { error: '아직 열리지 않은 퍼즐입니다.' };
  if (!Number.isInteger(answerIndex) || !puzzle.options[answerIndex]) return { error: '보기를 선택하세요.' };
  if (state.solved.has(id)) return { correct: true, message: '이미 해결했고 보상도 기록했습니다.' };
  if (answerIndex !== puzzle.answerIndex) return { correct: false, message: '단서와 보기를 다시 대조해 보세요.' };
  state.solved.add(id);
  state.points += puzzle.picarats;
  if (puzzle.rewardClueId) state.clueIds.add(puzzle.rewardClueId);
  return { correct: true, message: puzzle.rewardClueId
    ? `정답입니다. ‘${clues.get(puzzle.rewardClueId).title}’을 확보했습니다.`
    : `정답입니다. 번뜩임 ${puzzle.picarats}점을 얻었습니다.` };
}

export function findTrigger(state, npc, clueId, witnessId) {
  return npc.interrogationTriggers.find((trigger) => trigger.episodeId === episodeOf(state).id &&
    !state.fired.has(trigger.id) && state.clueIds.has(trigger.clueId) &&
    (!trigger.witnessId || state.discussed.has(topicKey(state, trigger.witnessId))) &&
    (clueId === trigger.clueId || (trigger.witnessId && witnessId === trigger.witnessId)));
}

export function applyTrigger(state, npc, trigger) {
  state.fired.add(trigger.id);
  state.puzzleIds.add(trigger.puzzleId);
  state.reactions.set(topicKey(state, npc.id), trigger.reaction);
  const trust = state.trust.get(npc.id) ?? npc.trustLevel;
  state.trust.set(npc.id, Math.max(0, Math.min(100, trust + trigger.trustDelta)));
  const confirmed = scenario.testimonyClues.find(({ triggerId }) => triggerId === trigger.id);
  if (confirmed) state.clueIds.add(confirmed.id);
  return confirmed?.id ?? null;
}

export async function talk(state, input, engine) {
  const npc = typeof input.npcId === 'string' && Object.hasOwn(npcs, input.npcId) && npcs[input.npcId];
  if (!npc) return { error: '주민을 선택하세요.' };
  const question = typeof input.question === 'string' ? input.question.trim().slice(0, 400) : '';
  if (input.clueId && !state.clueIds.has(input.clueId)) return { error: '아직 확보하지 않은 증거입니다.' };
  const key = topicKey(state, npc.id);
  const history = state.history.get(key) ?? [];
  const witnessId = Object.keys(npcs).find((id) => id !== npc.id && state.discussed.has(topicKey(state, id)) &&
    (input.witnessId === id || question.includes(npcs[id].name)));
  if (input.witnessId && input.witnessId !== witnessId) return { error: '먼저 이 사건에서 해당 주민의 증언을 들으세요.' };
  const trigger = findTrigger(state, npc, input.clueId, witnessId);
  const statement = state.reactions.get(key) ?? npc.publicAlibi;
  const evidence = [...state.clueIds].map((id) => clues.get(id));
  const trust = state.trust.get(npc.id) ?? npc.trustLevel;
  const generated = await engine.reply({
    npc, npcs, trust, episode: episodeOf(state), history, question, evidence,
    witness: npcs[witnessId], clue: clues.get(input.clueId), lastReaction: trigger?.reaction,
    useAI: input.useAI === true, statement,
  });
  const unlockedClueId = trigger ? applyTrigger(state, npc, trigger) : null;
  if (!trigger) state.trust.set(npc.id, Math.max(0, Math.min(100, trust + generated.trustDelta)));
  const response = {
    ...generated, trustDelta: trigger?.trustDelta ?? generated.trustDelta,
    unlockedClueId, triggerPuzzleId: trigger?.puzzleId ?? null,
    statement: state.reactions.get(key) ?? npc.publicAlibi,
  };
  state.discussed.add(key);
  state.history.set(key, [...history, {
    question, evidence: clues.get(input.clueId)?.title, witness: npcs[witnessId]?.name,
    dialogue: response.dialogue, source: response.source, emotion: response.emotion,
  }].slice(-8));
  return response;
}

export function submitVerdict(state, culpritId, evidenceIds) {
  const episode = episodeOf(state);
  if (state.complete) return { correct: true, message: '이미 사건을 종결했습니다.' };
  if (!verdictReady(state)) return { error: '사건을 결론 내리려면 이 사건의 핵심 증거를 모두 모아야 합니다.' };
  if (!Array.isArray(evidenceIds) || !episode.verdict.requiredClueIds.every((id) => evidenceIds.includes(id))) {
    return { correct: false, message: '행동과 그 이유를 모두 입증할 근거를 다시 고르세요.' };
  }
  if (culpritId !== episode.verdict.culpritId) return { correct: false, message: '증거와 지목한 인물이 일치하지 않습니다.' };
  if (state.episodeIndex + 1 < scenario.episodes.length) {
    state.episodeIndex++;
    state.puzzleIds = new Set([...state.puzzleIds, ...episodeOf(state).initialPuzzleIds]);
  } else state.complete = true;
  return { correct: true, message: episode.verdict.resolution };
}
