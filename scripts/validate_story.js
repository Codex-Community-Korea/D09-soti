import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { makeDataset } from './puzzle_factory.js';
import { dailyPuzzle } from '../server/dailyPuzzle.js';
import { ApiKeyManager } from '../server/ApiKeyManager.js';
import { createDialogueEngine } from '../server/dialogueEngine.js';
import {
  npcs, scenario, puzzles, puzzleList, world, clues, startStory, episodeOf, topicKey,
  activePuzzles, talk, solvePuzzle, revealHint, submitVerdict, verdictReady, snapshot,
} from '../server/story.js';

const counts = (items) => new Set(items).size === items.length;
const categories = ['lateral_thinking', 'alibi_logic', 'spatial_geometry', 'cipher_code', 'weighing_crossing'];
const validPuzzle = (puzzle) => {
  assert(categories.includes(puzzle.category), puzzle.id);
  assert(puzzle.picarats >= 20 && puzzle.picarats <= 50, puzzle.id);
  assert(puzzle.question.split('\n').length <= 5 && puzzle.options.length >= 3, puzzle.id);
  assert(counts(puzzle.options) && puzzle.options[puzzle.answerIndex], puzzle.id);
  assert(puzzle.hints.length === 3 && puzzle.hints.every(Boolean) && puzzle.laytonExplanation, puzzle.id);
  if (puzzle.category === 'spatial_geometry') assert(puzzle.svgDiagram.startsWith('<svg'), puzzle.id);
};

assert(Object.keys(world).length === 6);
assert(Object.keys(npcs).length >= 10);
assert.equal(scenario.episodes.length, 2);
assert.deepEqual(puzzleList, makeDataset(), 'npm run puzzles로 생성 데이터 갱신 필요');
assert.equal(puzzles.size, 27);
assert.equal(puzzleList.filter(({ track }) => track === 'main').length, 12);
assert.equal(puzzleList.filter(({ track }) => track === 'side').length, 15);
assert(counts(puzzleList.map(({ rewardClueId }) => rewardClueId).filter(Boolean)));
puzzleList.forEach(validPuzzle);

const triggerIds = new Set();
const assigned = new Set();
const knownEpisodes = new Map(scenario.episodes.map((episode) => [episode.id, episode]));
assert.equal(knownEpisodes.size, scenario.episodes.length);
for (const [id, npc] of Object.entries(npcs)) {
  assert.equal(npc.id, id);
  assert(Number.isInteger(npc.age) && npc.age > 0 && Object.hasOwn(world, npc.zoneId), id);
  for (const field of ['name', 'occupation', 'personality', 'speechStyle', 'publicAlibi', 'hiddenSubtext']) assert(npc[field], `${id}:${field}`);
  for (const value of [npc.trustLevel, npc.suspicionThreshold]) assert(Number.isInteger(value) && value >= 0 && value <= 100, id);
  assert(npc.smallTalk.length && npc.relationships.length, id);
  for (const relation of npc.relationships) {
    assert(relation.targetNpcId !== id && Object.hasOwn(npcs, relation.targetNpcId), id);
    assert(relation.opinion && relation.rumor, id);
  }
  for (const trigger of npc.interrogationTriggers) {
    assert(!triggerIds.has(trigger.id), trigger.id);
    triggerIds.add(trigger.id);
    assert(knownEpisodes.get(trigger.episodeId)?.mainPuzzleIds.includes(trigger.puzzleId), trigger.id);
    assert(clues.has(trigger.clueId), trigger.id);
    assert(!trigger.witnessId || (trigger.witnessId !== id && Object.hasOwn(npcs, trigger.witnessId)), trigger.id);
    assert(trigger.reaction && trigger.trustDelta >= -10 && trigger.trustDelta < 0, trigger.id);
  }
}
for (const clue of scenario.testimonyClues) assert(triggerIds.has(clue.triggerId) && clue.title && clue.text, clue.id);
assert.equal(clues.size, puzzleList.filter(({ rewardClueId }) => rewardClueId).length + scenario.testimonyClues.length);

for (const episode of scenario.episodes) {
  const list = [...episode.mainPuzzleIds, ...episode.sidePuzzleIds];
  assert(counts(list) && counts(episode.initialPuzzleIds) && counts(episode.coreClueIds), episode.id);
  for (const id of list) {
    assert(puzzles.has(id) && !assigned.has(id), id);
    assigned.add(id);
  }
  assert(episode.initialPuzzleIds.every((id) => list.includes(id)), episode.id);
  assert(episode.mainPuzzleIds.every((id) => puzzles.get(id).track === 'main'), episode.id);
  assert(episode.sidePuzzleIds.every((id) => puzzles.get(id).track === 'side'), episode.id);
  assert.deepEqual(new Set(episode.coreClueIds), new Set(episode.mainPuzzleIds.map((id) => puzzles.get(id).rewardClueId)));
  assert(episode.verdict.minClues >= episode.verdict.requiredClueIds.length &&
    episode.verdict.minClues <= episode.coreClueIds.length, episode.id);
  assert(episode.verdict.requiredClueIds.every((id) => episode.coreClueIds.includes(id)), episode.id);
  assert(Object.hasOwn(npcs, episode.verdict.culpritId) && episode.verdict.resolution, episode.id);
  assert(episode.contradictions.length > 0, episode.id);
  for (const row of episode.contradictions) {
    assert(row.time && row.claim !== row.counterclaim && row.speakerId !== row.witnessId &&
      Object.hasOwn(npcs, row.speakerId) && Object.hasOwn(npcs, row.witnessId) &&
      episode.coreClueIds.includes(row.clueId), episode.id);
  }
}
assert.equal(assigned.size, puzzles.size, '고아 퍼즐');

const local = createDialogueEngine({ env: {}, random: () => 0 });
const state = startStory();
assert.ok(!verdictReady(state));
assert.ok(solvePuzzle(state, 'm06', 2).error);
assert.ok(talk && !('hiddenSubtext' in snapshot(state).npcs[0]));
assert.ok(!('answerIndex' in snapshot(state).puzzles[0]));
assert.equal(await talk(state, { npcId: 'doyun', clueId: 'laser', useAI: true }, local).then(({ error }) => error),
  '아직 확보하지 않은 증거입니다.');

for (const episode of scenario.episodes) {
  assert.equal(episodeOf(state).id, episode.id);
  const starting = puzzles.get(episode.initialPuzzleIds[0]);
  assert.equal(solvePuzzle(state, starting.id, (starting.answerIndex + 1) % starting.options.length).correct, false);
  for (let attempt = 0; attempt < 5; attempt++) revealHint(state, starting.id);
  assert.equal(snapshot(state).puzzles.find(({ id }) => id === starting.id).hints.length, 3);

  // Fixpoint over legal interactions. Talk first to obtain each available witness statement.
  for (const npcId of Object.keys(npcs)) {
    const answer = await talk(state, { npcId, question: '그 시각 어디 있었나요?', useAI: true }, local);
    assert.equal(answer.source, 'local');
    assert(state.discussed.has(topicKey(state, npcId)));
  }
  let changes = true;
  while (changes) {
    const count = state.solved.size + state.fired.size;
    for (const puzzle of activePuzzles(state)) {
      if (puzzle.track === 'daily' || state.solved.has(puzzle.id)) continue;
      assert.equal(solvePuzzle(state, puzzle.id, puzzle.answerIndex).correct, true);
      const points = state.points;
      solvePuzzle(state, puzzle.id, puzzle.answerIndex);
      assert.equal(state.points, points, '중복 보상');
    }
    for (const npc of Object.values(npcs)) {
      for (const trigger of npc.interrogationTriggers) {
        if (trigger.episodeId !== episode.id || !state.clueIds.has(trigger.clueId) || state.fired.has(trigger.id)) continue;
        const answer = await talk(state, { npcId: npc.id, clueId: trigger.clueId, witnessId: trigger.witnessId }, local);
        assert.equal(answer.triggerPuzzleId, trigger.puzzleId, trigger.id);
        assert.equal(answer.emotion, 'nervous');
      }
    }
    changes = count !== state.solved.size + state.fired.size;
  }
  assert([...episode.mainPuzzleIds, ...episode.sidePuzzleIds].every((id) => state.solved.has(id)), `도달 불가: ${episode.title}`);
  assert(verdictReady(state), episode.title);
  assert.equal(submitVerdict(state, episode.verdict.culpritId, []).correct, false);
  assert.equal(submitVerdict(state, episode.verdict.culpritId, episode.verdict.requiredClueIds).correct, true);
  console.log(`통과 · ${episode.title}: 메인 ${episode.mainPuzzleIds.length}, 의뢰 ${episode.sidePuzzleIds.length}, 최종 제출`);
}
assert(state.complete && state.clueIds.size === clues.size && state.fired.size === triggerIds.size);

const dailyCategories = new Set();
for (let index = 0; index < 366; index++) {
  const date = new Date(Date.UTC(2028, 0, index + 1)).toISOString().slice(0, 10);
  const daily = dailyPuzzle(date);
  validPuzzle(daily);
  assert.deepEqual(daily, dailyPuzzle(date));
  dailyCategories.add(daily.category);
}
assert.equal(dailyCategories.size, categories.length);

let clock = 0;
const manager = new ApiKeyManager({ keys: ['first', 'second'], rpm: 2, rpd: 3, clock: () => clock });
assert.equal(manager.take(), 'first');
assert.equal(manager.take(), 'second');
assert.equal(manager.take(), null);
clock = 61000;
assert.equal(manager.take(), 'first');
assert.equal(manager.take(), null);
clock = 86462000;
manager.reject('first', 429, '120');
assert.equal(manager.take(), null);
clock += 120001;
assert.equal(manager.take(), 'second');
let calls = 0;
const mock = createDialogueEngine({
  env: { OPENAI_MODEL: 'test-model', OPENAI_API_KEYS: 'key-a,key-b' }, random: () => 0,
  request: async (_url, settings) => {
    calls++;
    assert(JSON.parse(settings.body).instructions.includes(npcs.doyun.hiddenSubtext));
    if (calls === 2) return new Response(null, { status: 429, headers: { 'Retry-After': '60' } });
    const reply = { dialogue: npcs.doyun.publicAlibi, emotion: 'neutral', trustDelta: 0, unlockedClueId: null, triggerPuzzleId: null };
    return Response.json({ output: [{ content: [{ type: 'output_text', text: JSON.stringify(reply) }] }] });
  },
});
const check = { npcId: 'doyun', question: '어디 있었나요?', useAI: true };
const mockedState = startStory();
assert.equal((await talk(mockedState, check, mock)).source, 'openai');
assert.equal((await talk(mockedState, check, mock)).source, 'local');
assert.equal((await talk(mockedState, check, mock)).source, 'local');
assert.equal(calls, 2, '429 후 다른 키로 재시도하지 않음');
await readFile(new URL('../sandbox/index.html', import.meta.url));
console.log(`통과 · 주민 ${Object.keys(npcs).length}명, 퍼즐 ${puzzles.size}개, 증거 ${clues.size}개, 일일 퍼즐 366일, OpenAI 모의 호출 및 폴백`);
