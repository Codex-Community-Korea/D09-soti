import assert from 'node:assert/strict';
import field from '../src/data/field.json' with { type: 'json' };
import { loadEpisode, publicEpisode } from '../server/episode.js';
import { createDialogueEngine } from '../server/dialogueEngine.js';
import { gameAction } from '../server/track3Api.js';
import { createGameStore } from '../src/store/useGameStore.js';
import { startingZones } from '../src/adapters/zones.js';
import { districtAt, districts, entrances, exit, extensions, landmarks, rooms, spawn, villagers } from '../src/adapters/villageLayout.js';
import { canWalk, createNavigation, straightWalk, villageRoute } from '../src/adapters/villageNavigation.js';

const data = await loadEpisode();
const view = publicEpisode(data);
assert(!data.incompleteEpisode, 'ep01의 scenario, npcs, puzzles, clues JSON 네 파일을 함께 배치하세요.');
assert(!data.mapZones.size || data.matchesGame, 'mapLayout.json에 규격서의 zone_* 구역 6개가 필요합니다.');
const verifyIds = (rows, pattern) => {
  const ids = new Set(rows.map(row => row.id));
  assert.equal(ids.size, rows.length, 'ID가 중복되었습니다.');
  for (const id of ids) assert.match(id, pattern);
  return ids;
};
const npcs = verifyIds(data.npcs, /^npc_[a-z]+$/);
const clues = verifyIds(data.clues, /^clue_\d{3}$/);
const puzzles = verifyIds(data.puzzles, /^puz_\d{3}$/);
const objects = verifyIds(data.objects, /^obj_[a-z]+_\d{2}$/);
const references = (id, ids) => assert(id == null || ids.has(id), `존재하지 않는 참조: ${id}`);
for (const [zoneId, zone] of data.mapZones) {
  for (const entry of zone.npcs ?? []) {
    const id = typeof entry === 'string' ? entry : entry.id ?? entry.npcId;
    if (!data.usingMock) {
      references(id, npcs);
      assert.equal(data.npcs.find(npc => npc.id === id)?.zoneId, zoneId, `${id}의 구역 불일치`);
    }
  }
  for (const entry of zone.objects ?? []) references(entry.id ?? entry.objectId, objects);
  for (const exit of zone.exits ?? []) references(exit.to ?? exit.zoneId, new Set(Object.keys(data.zones)));
}
for (const npc of data.npcs) {
  assert(npc.name && Object.hasOwn(data.zones, npc.zoneId), npc.id);
  assert(npc.initialTrust >= 0 && npc.initialTrust <= 100, npc.id);
  references(npc.puzzleId, puzzles);
  references(npc.talkClueId, clues);
  for (const [id, reply] of Object.entries(npc.interrogations ?? {})) {
    references(id, clues);
    references(reply.unlockedClueId, clues);
    references(reply.triggerPuzzleId, puzzles);
  }
}
for (const object of data.objects) {
  assert(Object.hasOwn(data.zones, object.zoneId), object.id);
  references(object.clueId, clues);
}
for (const clue of data.clues) {
  assert(clue.title && clue.description, clue.id);
  references(clue.npcId, npcs);
}
assert(data.clues.filter(clue => clue.isCore).length >= 6, '핵심 단서가 6개 이상 필요합니다.');
for (const puzzle of data.puzzles) {
  assert(puzzle.title && puzzle.category && Number.isInteger(puzzle.picarats) && puzzle.picarats > 0 &&
    puzzle.question && typeof puzzle.correctAnswer === 'string' && puzzle.correctAnswer.trim() && puzzle.laytonExplanation, puzzle.id);
  assert.equal(puzzle.hints?.length, 3, puzzle.id);
  assert(puzzle.hints.every(hint => typeof hint === 'string' && hint.trim()), puzzle.id);
  assert(['multiple_choice', 'text_input'].includes(puzzle.answerType), puzzle.id);
  if (puzzle.answerType === 'multiple_choice') {
    assert(new Set(puzzle.options).size === puzzle.options.length && puzzle.options.includes(puzzle.correctAnswer), puzzle.id);
  }
  references(puzzle.rewardClueId, clues);
}
const solution = data.scenario.deduction;
assert(solution && solution.ending, '최종 추리 판정 및 엔딩 데이터가 필요합니다.');
assert(npcs.has(solution.culpritId) && clues.has(solution.evidenceId) && solution.motiveId, '최종 추리 정답 참조 확인');
assert(view.deduction.suspectOptions.includes(solution.culpritId) &&
  view.deduction.evidenceOptions.includes(solution.evidenceId) &&
  view.deduction.motiveOptions.some(option => option.id === solution.motiveId), '최종 추리 보기에 정답이 필요합니다.');
for (const id of view.deduction.suspectOptions) references(id, npcs);
for (const id of view.deduction.evidenceOptions) references(id, clues);
assert(view.puzzles.every(puzzle => !('correctAnswer' in puzzle) && !('hints' in puzzle)));
assert(!('culpritId' in view.deduction));

if (data.usingMock) {
  const destinations = [...Object.values(districts), ...Object.values(villagers), ...entrances, landmarks.obj_plaza_01];
  for (const door of entrances) {
    assert.equal(districtAt(door), door.zoneId);
    const room = rooms[door.roomId];
    assert(canWalk({ x: door.x, y: door.y + (door.roomId === 'zone_harbor' ? -22 : 18) }), room.name);
    const nav = createNavigation(room);
    for (const id of Object.keys(room.objects)) {
      assert(data.objects.some(item => item.id === id && item.zoneId === door.zoneId), id);
    }
    for (const target of [exit, ...Object.values(room.objects), room.stairs].filter(Boolean)) {
      assert(nav.canWalk(target) && nav.canWalk(spawn), room.name);
      assert.deepEqual(nav.villageRoute(spawn, target).at(-1), target);
      assert.deepEqual(nav.villageRoute(target, exit).at(-1), exit);
    }
  }
  for (const [id, position] of Object.entries(districts)) assert.equal(districtAt(position), id);
  destinations.push(...Object.values(extensions).map(area => area.target),
    { x: -500, y: 325 }, { x: -1075, y: 784 }, { x: 1740, y: 110 }, { x: 2380, y: 765 });
  assert(straightWalk({ x: -500, y: 490 }, { x: 330, y: 490 }));
  assert(straightWalk({ x: 1170, y: 490 }, { x: 1800, y: 490 }));
  for (const origin of destinations) {
    assert(canWalk(origin), `길 밖의 상호작용 지점: ${origin.x}, ${origin.y}`);
    for (const destination of destinations) {
      const path = villageRoute(origin, destination);
      assert.deepEqual(path.at(-1), destination, '마을 내 이동 경로 누락');
      assert(path.every((point, index) => straightWalk(index === 0 ? origin : path[index - 1], point)),
        '건물 또는 장애물을 통과하는 경로');
    }
  }
  assert.equal(new Set(field.coins.map(item => item.id)).size, 10);
  for (const [scene, room] of Object.entries({ ...rooms, ...field.floors })) {
    const nav = createNavigation(room);
    const targets = [...Object.values(room.objects), ...Object.values(field.points).filter(point => point.room === scene),
      ...field.traces.filter(point => point.room === scene)];
    for (const point of targets) {
      assert(nav.canWalk(point), scene + JSON.stringify(point));
      assert.deepEqual(nav.villageRoute(spawn, point).at(-1), point);
    }
  }
  let saved;
  const storage = { getItem: () => saved, setItem: (_, value) => { saved = value; } };
  const store = createGameStore(view, storage);
  const state = store.getState;
  const freshState = state();
  const inspect = async (objectId, zoneId) => {
    store.changeZone(zoneId);
    const result = await gameAction(data, 'inspect', { objectId, zoneId, inspected: state().inspectedObjects.includes(objectId) });
    store.inspect(objectId, result);
    return result;
  };
  const speak = async (npcId, mode, presentedClueId = null, playerMessage = '') => {
    store.meetNpc(npcId);
    const reply = await gameAction(data, 'dialogue', {
      episodeId: 'ep01', npcId, mode, presentedClueId, playerMessage,
      gameState: { inspectedObjects: state().inspectedObjects, trustScore: state().npcTrustMap[npcId], collectedClues: state().collectedClues, solvedPuzzles: state().solvedPuzzles },
    });
    store.applyDialogue(npcId, mode, presentedClueId, reply);
    return reply;
  };
  const solve = async (npcId, answer) => {
    const { triggerPuzzleId: puzzleId } = await speak(npcId, 'talk');
    assert.equal(state().pendingPuzzles[npcId], puzzleId);
    const result = await gameAction(data, 'puzzle', { puzzleId, answer });
    assert(result.correct);
    store.solvePuzzle(puzzleId, npcId, result);
    const total = state().picarats;
    store.solvePuzzle(puzzleId, npcId, result);
    assert.equal(state().picarats, total);
  };

  assert.deepEqual(state().unlockedZones, startingZones);
  assert.equal(store.changeZone('zone_topfloor'), false);
  await inspect('obj_plaza_01', 'zone_plaza');
  const repeat = await inspect('obj_plaza_01', 'zone_plaza');
  assert(!repeat.coin);
  assert.equal(state().picarats, 10);
  await speak('npc_barton', 'talk');
  for (let index = 0; index < 3; index++) {
    const hint = await gameAction(data, 'hint', { puzzleId: 'puz_001', index });
    assert(store.openHint('puz_001', index, hint));
    assert(!store.openHint('puz_001', index, hint));
  }
  assert.equal(state().picarats, 4);
  const wrong = await gameAction(data, 'puzzle', { puzzleId: 'puz_001', answer: '11시 10분' });
  assert(!wrong.correct);
  store.solvePuzzle('puz_001', 'npc_barton', wrong);
  assert.equal(state().picarats, 2);
  await solve('npc_barton', '11시 00분 · 빠른 시계의 숫자를 그대로 썼다');
  assert.equal((await speak('npc_barton', 'interrogate', 'clue_002')).soundEffect, 'shock');
  const trust = state().npcTrustMap.npc_barton;
  const bartonClues = state().collectedClues;
  await speak('npc_barton', 'interrogate', 'clue_002');
  assert.equal(state().npcTrustMap.npc_barton, trust);
  assert.deepEqual(state().collectedClues, bartonClues);
  assert.equal(await gameAction(data, 'dialogue', { episodeId: 'ep01', npcId: 'npc_barton', mode: 'free_chat' }), null);
  store.rememberAnomaly();
  assert(createGameStore(view, storage).getState().anomalySeen);
  assert.deepEqual(state().collectedClues, bartonClues);
  await inspect('obj_clock_01', 'zone_clocktower');
  const leverClues = state().collectedClues;
  await inspect('obj_clock_01', 'zone_clocktower');
  assert.deepEqual(state().collectedClues, leverClues);
  await solve('npc_arthur', '시계 방향입니다.');
  assert(!(await gameAction(data,'puzzle',{puzzleId:'puz_002',answer:'반시계 방향입니다.'})).correct);
  const manifest = view.puzzles.find(p => p.id === 'puz_003');
  const changed = manifest.rows.flatMap(([,a,b],i) => a !== b ? [i] : []).join(',');
  assert(!(await gameAction(data,'puzzle',{puzzleId:'puz_003',answer:'217'})).correct);
  await solve('npc_claire', changed);
  assert.equal(store.coreCount(state()), 5);
  assert(!state().isDeductionReady);
  const early = await speak('npc_claire', 'interrogate', 'clue_005');
  assert(early.lead && !early.triggerPuzzleId && !early.unlockedClueId && !early.dialogue.includes('아서'));
  const seal = { puzzleId:'puz_007', answer:'아서', collectedClues:state().collectedClues };
  assert.equal(await gameAction(data,'puzzle',seal),null);
  await inspect('obj_press_02','zone_harbor');
  await inspect('obj_school_02','zone_antique');
  await inspect('obj_harbor_01','zone_harbor');
  const clerk = await speak('npc_claire','interrogate','clue_005');
  assert.equal(clerk.triggerPuzzleId,seal.puzzleId);
  const imprint = view.puzzles.find(p => p.id === 'puz_007');
  const matching = imprint.options.filter((_, i) => imprint.stamp.every((c,k) => !c || c === imprint.samples[i][k]));
  assert.deepEqual(matching, [seal.answer]);
  const result = await gameAction(data,'puzzle',{...seal,inspectedObjects:state().inspectedObjects});
  assert(result.correct);
  store.solvePuzzle(seal.puzzleId,'npc_claire',result);
  assert(!state().isDeductionReady);
  const denial = await speak('npc_arthur','interrogate','clue_006');
  assert(denial.recordedDenial && denial.dialogue.includes('정지 레버'));
  assert(state().isDeductionReady);
  await solve('npc_ella','4');
  const replies = new Set();
  for (const npc of data.npcs) for (const clue of data.clues) {
    const r = await gameAction(data,'dialogue',{
      episodeId:'ep01',npcId:npc.id,mode:'interrogate',presentedClueId:clue.id,gameState:state(),
    });
    assert(r.dialogue && !r.dialogue.includes('덧붙일 말'));
    replies.add(r.dialogue);
  }
  assert.equal(replies.size,72);
  let calls = 0;
  const director = createDialogueEngine({env:{OPENAI_API_KEYS:'test-a,test-b'},request:async () => {
    calls++;
    if(calls===2) return Response.json({output:[{content:[{type:'output_text',text:'{"index":1,"reward":100}'}]}]});
    if(calls===3) return new Response(null,{status:429});
    return Response.json({output:[{content:[{type:'output_text',text:'{"index":1}'}]}]});
  }});
  const act = useAI => gameAction(data,'dialogue',{episodeId:'ep01',npcId:'npc_arthur',mode:'interrogate',
    presentedClueId:'clue_006',useAI,gameState:state()},director);
  assert.equal((await act(false)).source,'local');
  const selected = await act(true);
  assert.equal(selected.source,'openai');
  assert(selected.recordedDenial && !selected.unlockedClueId && !selected.triggerPuzzleId);
  for (let i=0;i<3;i++) assert.equal((await act(true)).source,'local');
  assert.equal(calls,3);
  for (const item of field.coins) {
    const result = await gameAction(data, 'coin', item);
    assert(store.collectCoin(item.id, result.amount));
    assert(!store.collectCoin(item.id, result.amount));
  }
  for (const puzzleId of ['puz_004','puz_005']) {
    const hint = await gameAction(data, 'hint', { puzzleId, index: 0, hintCoins: state().hintCoins });
    assert(store.openHint(puzzleId, 0, hint));
    const answer = puzzleId === 'puz_004' ? '010' : '246';
    const result = await gameAction(data, 'puzzle', { puzzleId, answer });
    assert(result.correct);
    store.solvePuzzle(puzzleId, null, result);
  }
  assert.equal(state().hintCoins, 8);
  assert(store.changeZone('zone_topfloor'));
  const verdict = {
    sealChallenged: state().sealChallenged, inspectedObjects: state().inspectedObjects,
    line: solution.contradiction, solvedPuzzles: state().solvedPuzzles,
    culpritId: solution.culpritId, evidenceId: solution.evidenceId, motiveId: solution.motiveId,
    zoneId: state().currentZoneId, collectedClues: state().collectedClues, picarats: state().picarats,
  };
  const wrongVerdict = await gameAction(data, 'deduction', { ...verdict, culpritId: 'npc_barton' });
  assert(wrongVerdict.hint && !wrongVerdict.correct);
  const mismatch = await gameAction(data, 'deduction', { ...verdict, line: 0 });
  assert.equal(mismatch.penalty, 1);
  store.loseLife(mismatch.penalty);
  assert.equal(state().lives, 2);
  const wrongMotive = await gameAction(data, 'deduction', { ...verdict, motiveId: 'quiet' });
  assert(wrongMotive.hint && !wrongMotive.correct);
  const talk = (npcId, dialogueTurn = 0, collectedClues = []) => gameAction(data, 'dialogue', {
    episodeId: 'ep01', npcId, mode: 'talk', dialogueTurn, gameState: { collectedClues },
  });
  for (const npc of data.npcs) {
    const first = await talk(npc.id);
    const second = await talk(npc.id, first.dialogueTurn);
    assert.notEqual(first.dialogue, second.dialogue, npc.id);
    let line = second;
    while (!line.dialogueEnded) {
      assert(line.dialogueTurn < 20, npc.id);
      const next = await talk(npc.id, line.dialogueTurn);
      assert(next.dialogueTurn > line.dialogueTurn, npc.id);
      line = next;
    }
    const revisit = await talk(npc.id, line.dialogueTurn);
    assert(revisit.dialogueEnded && revisit.trustDelta === 0 && revisit.dialogue !== first.dialogue, npc.id);
  }
  for (const room of Object.values(rooms).filter(item => item.zoneId)) {
    store.changeZone(room.zoneId);
    store.setIndoors(true, false, Object.keys(rooms).find(id => rooms[id] === room));
    assert.equal(rooms[createGameStore(view, storage).getState().sideRoom], room);
    store.setIndoors(false);
    assert.equal(state().sideRoom, null);
  }
  for (const pair of data.objects.filter(item => item.compareWith)) {
    const other = data.objects.find(item => item.id === pair.compareWith);
    for (const [first, last] of [[pair, other], [other, pair]]) {
      const request = { objectId: last.id, zoneId: last.zoneId };
      assert.equal((await gameAction(data, 'inspect', request)).comment, last.comment);
      const result = await gameAction(data, 'inspect', { ...request, inspectedObjects: [first.id] });
      assert(result.comment.includes(pair.comparison) && !result.clueId && !result.coin);
    }
  }
  assert.equal((await talk('npc_arthur', 1, ['clue_005'])).laterDialogue, true);
  const ending = await gameAction(data, 'deduction', verdict);
  assert(ending.correct && ending.rank === 'S');
  assert(!ending.ending.includes('\\n') && ending.ending.split('\n\n').length === 7);
  assert.equal(await gameAction(data,'deduction',{...verdict,sealChallenged:false}),null);
  assert.equal((await gameAction(data,'deduction',{...verdict,solvedPuzzles:['puz_004']})).rank,'A');
  let wins=0;
  for(const [culpritId, lines] of Object.entries(view.deduction.statements))
    for(const line of lines.keys()) for(const evidenceId of view.deduction.evidenceOptions)
      for(const {id:motiveId} of view.deduction.motiveOptions) {
        const r=await gameAction(data,'deduction',{...verdict,culpritId,line,evidenceId,motiveId});
        assert(r.correct || (r.penalty === 1 && r.hint));
        if (r.correct) wins++;
      }
  assert.equal(wins,1);
  assert.equal((await gameAction(data, 'deduction', { ...verdict, picarats: 70 })).rank, 'A');
  assert.equal((await gameAction(data, 'deduction', { ...verdict, picarats: 69 })).rank, 'B');
  store.clearGame(ending);
  const atBell = state().picarats;
  await inspect('obj_antique_01','zone_antique');
  assert.equal(state().ending.score,atBell);
  assert.equal(state().picarats,atBell+10);
  assert.deepEqual(createGameStore(view, storage).getState(), state());
  store.reset();
  assert.deepEqual(state(), freshState);
  assert.deepEqual(createGameStore(view, storage).getState(), freshState);
}

console.log(data.usingMock ? 'Track 3: 내장 사건 전 구간·저장·초기화 통과' : 'Track 3: ep01 병합 참조 검증 통과');
