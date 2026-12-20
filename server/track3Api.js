import { stat } from 'node:fs/promises';
import reactions from '../src/data/reactions.json' with { type: 'json' };
import { sharedDialogue } from './dialogueEngine.js';
import { missingProof, discoveries } from '../src/data/investigation.js';
import { silentiumDialogue } from './silentiumDialogue.js';
import field from '../src/data/field.json' with { type: 'json' };
import { loadEpisode, publicEpisode } from './episode.js';

const soundIds = new Set(['typewriter', 'puzzle_start', 'hint_open', 'correct', 'wrong', 'shock', 'clue_get']);
const emotions = new Set(['neutral', 'happy', 'nervous', 'angry']);
const dialogueModes = new Set(['talk', 'interrogate']);
const normalize = value => String(value ?? '').normalize('NFKC').trim().toLowerCase().replace(/\s+/g, ' ');
const list = value => Array.isArray(value) ? value : [];
const engineUrl = new URL('./dialogueEngine.js', import.meta.url);

let engine;
async function getEngine() {
  if (!engine) engine = stat(engineUrl)
    .then(() => import(engineUrl.href))
    .then(module => module.requestNpcDialogue ?? module.default)
    .catch(() => null);
  return engine;
}

const alternateTakes = {
  npc_barton: { clue_002: '아… 다섯 분. 열한 시에 저 문을 지난 사람은 아서 한 명입니다. 제 시계가 빨랐다고 꼭 적어 주세요.' },
  npc_claire: { clue_005: '아버지 서명이에요. …잠깐, 이게 왜 여기 있지? 열쇠 자국이 남은 종이예요. 견본이랑 대조해 주시겠어요?' },
  npc_arthur: {
    clue_001: '축에만 바릅니다. 그 아래까지 묻으려면 누군가 손잡이를 내려야 해요.',
    clue_006: '제 열쇠예요. 하지만 그날 밤 저는 정지 레버를 한 번도 당기지 않았습니다. …그보다, 명단을 벌써 읽었습니까?',
  },
  npc_thomas: { clue_005: '편지는 내가 보냈소. 시계를 쥔 그 작은 손에 힘이 얼마나 세던지… 도저히 떼어 낼 수가 없었지.' },
};

function presentEvidence(npc, payload) {
  const id = payload.presentedClueId;
  const lines = reactions[npc.id];
  const impact = npc.interrogations?.[id];
  const denial = npc.id === 'npc_arthur' && id === 'clue_006';
  const reaction = { dialogue: lines[id], trustDelta: impact?.trustDelta ?? (impact || denial ? -5 : 0),
    emotion: impact || denial ? 'nervous' : 'neutral',
    action: denial ? '천을 떨어뜨린다. 기록지 대신 광장 쪽을 본다.' : lines.gesture,
    soundEffect: impact || denial ? 'shock' : null, recordedDenial: denial,
    unlockedClueId: impact?.unlockedClueId, triggerPuzzleId: impact?.triggerPuzzleId };
  if (npc.id === 'npc_claire' && id === 'clue_005') {
    if (payload.gameState.collectedClues.includes('clue_006')) return {
      dialogue: '기록지는 이제 당신이 갖고 계세요. 열쇠 주인에게 직접 물어보셨나요?', emotion: 'neutral', trustDelta: 0,
    };
    const lead = missingProof(payload.gameState);
    if (lead) return { dialogue: '아버지 서명이에요. …두 장이 왜 다른지 먼저 확인해 주시겠어요? 그동안 전 서류를 더 찾아볼게요.',
      action: lines.gesture, lead, emotion: 'nervous', trustDelta: 0 };
  }
  return reaction;
}

function localDialogue(npc, payload, script) {
  if (payload.mode === 'interrogate') {
    if (script && reactions[npc.id]?.[payload.presentedClueId]) return presentEvidence(npc, payload);
    const reply = npc.interrogations?.[payload.presentedClueId];
    return reply ? { emotion: 'nervous', trustDelta: -5, soundEffect: 'shock', ...reply } :
      { dialogue: '이 증거에 관해서는 제가 덧붙일 말이 없군요.', emotion: 'nervous', trustDelta: 0 };
  }
  const later = Boolean(script?.later && payload.gameState.collectedClues.includes(script.clue));
  const lines = later ? script.later : script?.opening;
  const turn = later === payload.laterDialogue ? payload.dialogueTurn : 0;
  if (lines && turn >= lines.length) {
    return {
      dialogue: lines.at(-1), action: reactions[npc.id]?.gesture, dialogueTurn: lines.length, laterDialogue: later,
      dialogueEnded: true, trustDelta: 0, triggerPuzzleId: npc.puzzleId,
    };
  }
  return {
    dialogueTurn: lines ? turn + 1 : null,
    dialogueEnded: !lines || turn + 1 >= lines.length,
    laterDialogue: Boolean(later),
    dialogue: lines?.[turn] ?? (typeof npc.talk === 'string' ? npc.talk : npc.dialogue ?? npc.profile ?? '무엇을 알아보고 계십니까?'),
    action: script && (turn === 0 || later) ? reactions[npc.id]?.gesture : null,
    emotion: script && ['npc_leo','npc_marco'].includes(npc.id) && turn === 0 && !later ? 'happy' :
      script && (npc.id === 'npc_claire' && turn === 1 || npc.id === 'npc_arthur' && later) ? 'nervous' : 'neutral', trustDelta: 3, triggerPuzzleId: npc.puzzleId, unlockedClueId: npc.talkClueId,
  };
}

async function requestDialogue(episode, payload, director) {
  const npc = episode.npcs.find(entry => entry.id === payload.npcId);
  if (!npc || payload.episodeId !== 'ep01' || !dialogueModes.has(payload.mode)) return null;
  const gameState = payload.gameState ?? {};
  const sanitized = {
    episodeId: 'ep01', npcId: npc.id, mode: payload.mode,
    playerMessage: '',
    dialogueTurn: Number.isSafeInteger(payload.dialogueTurn) && payload.dialogueTurn >= 0 ? payload.dialogueTurn : 0,
    laterDialogue: payload.laterDialogue === true,
    presentedClueId: payload.presentedClueId ?? null,
    gameState: {
      trustScore: Math.max(0, Math.min(100, Number(gameState.trustScore) || 0)),
      collectedClues: list(gameState.collectedClues).filter(id => episode.clues.some(clue => clue.id === id)),
      inspectedObjects: list(gameState.inspectedObjects).filter(id => episode.objects.some(obj => obj.id === id)),
      solvedPuzzles: list(gameState.solvedPuzzles).filter(id => episode.puzzles.some(puzzle => puzzle.id === id)),
    },
  };
  if (sanitized.mode !== 'interrogate') sanitized.presentedClueId = null;
  if (sanitized.mode === 'interrogate' && !sanitized.gameState.collectedClues.includes(sanitized.presentedClueId)) return null;
  let reply = localDialogue(npc, sanitized, episode.usingMock ? silentiumDialogue[npc.id] : null);
  let directed = false;
  const alternate = alternateTakes[npc.id]?.[sanitized.presentedClueId];
  if (episode.usingMock && payload.useAI === true && alternate && director?.available && !reply.lead &&
      !sanitized.gameState.collectedClues.includes(reply.unlockedClueId) &&
      !(npc.id === 'npc_claire' && sanitized.gameState.collectedClues.includes('clue_006'))) {
    const choices = [reply.dialogue, alternate];
    const selected = await director.chooseDelivery({
      name: npc.name, role: npc.role, action: reply.action, trust: sanitized.gameState.trustScore,
      evidence: episode.clues.find(c => c.id === sanitized.presentedClueId)?.title,
      progress: sanitized.gameState.collectedClues.length,
    }, choices);
    if (choices.includes(selected)) {
      directed = true;
      reply = { ...reply, dialogue: selected };
    }
  }
  const handler = episode.usingMock ? null : await getEngine();
  if (typeof handler === 'function') {
    let timer;
    try {
      const result = await Promise.race([
        Promise.resolve().then(() => handler(sanitized)),
        new Promise(resolve => { timer = setTimeout(() => resolve(null), 3500); }),
      ]);
      if (typeof result?.dialogue === 'string' && result.dialogue.trim()) reply = result;
    } catch {
      // Keep the episode playable if the optional dialogue engine fails.
    } finally {
      clearTimeout(timer);
    }
  }
  return {
    source: directed ? 'openai' : 'local', action: reply.action, lead: reply.lead,
    recordedDenial: reply.recordedDenial === true,
    dialogue: typeof reply.dialogue === 'string' ? reply.dialogue.slice(0, 4000) : npc.profile ?? '…',
    emotion: emotions.has(reply.emotion) ? reply.emotion : 'neutral',
    trustDelta: Number.isFinite(reply.trustDelta) ? Math.max(-100, Math.min(100, reply.trustDelta)) : 0,
    unlockedClueId: episode.clues.some(clue => clue.id === reply.unlockedClueId) ? reply.unlockedClueId : null,
    triggerPuzzleId: episode.puzzles.some(puzzle => puzzle.id === reply.triggerPuzzleId && !sanitized.gameState.solvedPuzzles.includes(puzzle.id))
      ? reply.triggerPuzzleId : null,
    dialogueTurn: reply.dialogueTurn ?? null,
    dialogueEnded: reply.dialogueEnded ?? (reply.dialogueTurn == null),
    laterDialogue: reply.laterDialogue === true,
    soundEffect: soundIds.has(reply.soundEffect) ? reply.soundEffect : null,
  };
}

export async function gameAction(episode, action, body, director = null) {
  switch (action) {
    case 'dialogue':
      return requestDialogue(episode, body, director);
    case 'coin':
      if (!episode.usingMock || !field.coins.some(coin => coin.id === body.id && coin.room === body.room)) return null;
      return { amount: list(body.found).includes(body.id) ? 0 : 1 };
    case 'inspect': {
      const object = episode.objects.find(item => item.id === body.objectId && item.zoneId === body.zoneId);
      if (!object) return null;
      if (object.id === 'obj_mansion_04' && episode.usingMock && !list(body.solvedPuzzles).includes('puz_005')) return null;
      const pair = object.compareWith ? object : episode.objects.find(item => item.compareWith === object.id);
      if (pair && list(body.inspectedObjects).includes(pair === object ? pair.compareWith : pair.id)) {
        return { comment: object.comment + '　〔대조〕 ' + pair.comparison };
      }
      return body.inspected ? { comment: object.revisit ?? object.comment } :
        { comment: object.comment, coin: object.reward === 'coin' ? 10 : 0, clueId: object.clueId };
    }
    case 'puzzle': {
      const puzzle = episode.puzzles.find(item => item.id === body.puzzleId);
      if (!puzzle || typeof body.answer !== 'string' || !body.answer.trim()) return null;
      if (episode.usingMock && puzzle.id === 'puz_007' &&
          (missingProof({ inspectedObjects: list(body.inspectedObjects), collectedClues: list(body.collectedClues) }) ||
          !list(body.collectedClues).includes('clue_005'))) return null;
      const clean = text => puzzle.interaction === 'arc' ?
        normalize(text).replace(/\s+/g, '').replace(/[.!。]+$/u, '').replace(/(?:입니다|이다|이에요|이요|으로(?:돈다|돌아요|돌아갑니다|돕니다)?)$/u, '') : normalize(text);
      const correct = [puzzle.correctAnswer, ...list(puzzle.acceptedAnswers)].some(value => clean(value) === clean(body.answer));
      return correct ? { correct, picarats: puzzle.picarats, clueId: puzzle.rewardClueId, explanation: puzzle.laytonExplanation } :
        { correct, penalty: 2 };
    }
    case 'hint': {
      const puzzle = episode.puzzles.find(item => item.id === body.puzzleId);
      const hint = puzzle?.hints?.[body.index];
      const useCoin = episode.usingMock && ['puz_004', 'puz_005'].includes(body.puzzleId);
      if (useCoin && !(body.hintCoins >= 1)) return null;
      return typeof hint === 'string' && Number.isInteger(body.index) && body.index >= 0 && body.index < 3 ?
        { hint, cost: useCoin || (episode.usingMock && body.index === 0) ? 0 : 3, coinCost: useCoin ? 1 : 0 } : null;
    }
    case 'deduction': {
      const matches = episode.clues.filter(clue => clue.isCore && list(body.collectedClues).includes(clue.id));
      const solution = episode.scenario.deduction;
      if (!solution || matches.length < 6 || body.zoneId !== 'zone_topfloor') return null;
      const { culpritId, evidenceId, motiveId } = body;
      const choices = publicEpisode(episode).deduction;
      if (solution.statements) {
        if (episode.usingMock && !body.sealChallenged) return null;
        const lines = solution.statements[culpritId];
        if (!list(body.solvedPuzzles).includes('puz_004') || !choices.suspectOptions.includes(culpritId) ||
          !Number.isInteger(body.line) || !lines?.[body.line] || !matches.some(item => item.id === evidenceId)) return null;
        const provedAction = culpritId === solution.culpritId && body.line === solution.contradiction && evidenceId === solution.evidenceId;
        const correct = provedAction && (!episode.usingMock || motiveId === solution.motiveId);
        if (provedAction && !correct) return { correct, penalty: 1, hint: solution.hints.motive };
        if (!correct) return { correct, penalty: 1, hint:
          culpritId !== solution.culpritId ? '보정한 출입표와 경비원의 진술을 겹쳐 보세요. 그때 문을 지난 사람은 누구였나요?' :
          body.line !== solution.contradiction ? '종실에 들어간 사실은 인정했습니다. 그가 끝까지 부인한 행동은 무엇이었나요?' :
          '그 자국은 누가 레버를 작동했는지까지 가리키나요? 열쇠의 문양을 확인하세요.' };
        const found = discoveries({ solvedPuzzles: list(body.solvedPuzzles), inspectedObjects: list(body.inspectedObjects) })
          .filter(([, done]) => done).length;
        const rank = body.picarats >= 100 && (!episode.usingMock || found >= 2) ? 'S' : body.picarats >= 70 ? 'A' : 'B';
        return { correct, rank, found, ending: solution.confession + '\n\n' + solution.ending };
      }
      if (!choices.suspectOptions.includes(culpritId) || !choices.evidenceOptions.includes(evidenceId) ||
        !list(body.collectedClues).includes(evidenceId) || !choices.motiveOptions.some(option => option.id === motiveId)) return null;
      const failed = culpritId !== solution.culpritId ? 'culprit' : evidenceId !== solution.evidenceId ? 'evidence' :
        motiveId !== solution.motiveId ? 'motive' : null;
      if (failed) return { correct: false, hint: solution.hints?.[failed] ?? '선택한 인물, 증거, 동기를 수첩의 기록과 다시 비교하세요.' };
      const total = Number(body.picarats) || 0;
      return { correct: true, ending: solution.ending, rank: total >= 100 ? 'S' : total >= 70 ? 'A' : 'B' };
    }
  }
  return null;
}

async function readBody(request) {
  let size = 0;
  const chunks = [];
  for await (const chunk of request) {
    size += chunk.length;
    if (size <= 16384) chunks.push(chunk);
  }
  if (size > 16384) return null;
  try {
    const body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    return body && typeof body === 'object' && !Array.isArray(body) ? body : null;
  } catch {
    return null;
  }
}

const send = (response, status, body) => response.writeHead(status, {
  'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store',
}).end(JSON.stringify(body));

export function createTrack3Api(director = sharedDialogue) {
  let episode;
  return async (request, response, next) => {
    const action = request.url.split('?')[0].match(/^\/api\/track3\/(\w+)$/)?.[1];
    if (!action) return next();
    try {
      if (request.method === 'GET' && action === 'episode') {
        episode ??= loadEpisode();
        return send(response, 200, { ...publicEpisode(await episode), aiAvailable: director.available });
      }
      if (request.method !== 'POST' || !['dialogue', 'coin', 'inspect', 'puzzle', 'hint', 'deduction'].includes(action)) {
        return send(response, 405, { error: '지원하지 않는 요청입니다.' });
      }
      const origin = request.headers.origin;
      if (origin && origin !== `http://${request.headers.host}` && origin !== `https://${request.headers.host}`) {
        return send(response, 403, { error: '게임을 연 주소에서만 게임 요청을 보낼 수 있습니다.' });
      }
      if (request.headers['content-type']?.split(';')[0] !== 'application/json') {
        return send(response, 415, { error: 'JSON 요청이 필요합니다.' });
      }
      const body = await readBody(request);
      if (!body) return send(response, 400, { error: '요청을 읽을 수 없습니다.' });
      episode ??= loadEpisode();
      const result = await gameAction(await episode, action, body, director);
      return result ? send(response, 200, result) : send(response, 400, { error: '현재 상태에서는 이 행동을 할 수 없습니다.' });
    } catch (error) {
      console.error('[Track 3]', error.message);
      return send(response, 500, { error: '사건을 불러오는 중 문제가 생겼습니다. 실행 터미널을 확인해 주세요.' });
    }
  };
}
