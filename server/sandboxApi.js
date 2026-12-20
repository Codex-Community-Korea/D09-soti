import { randomUUID } from 'node:crypto';
import { sharedDialogue } from './dialogueEngine.js';
import { startStory, snapshot, talk, solvePuzzle, revealHint, submitVerdict, puzzleList } from './story.js';

const maxAge = 2 * 60 * 60 * 1000;
const maxBody = 8192;

function send(response, status, payload) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  }).end(JSON.stringify(payload));
}

export function createSandboxApi(engine = sharedDialogue) {
  const sessions = new Map();
  return async function handle(request, response) {
    if (request.method !== 'POST') return send(response, 405, { error: 'POST로 요청하세요.' });
    if (request.headers.origin && request.headers.origin !== `http://${request.headers.host}`) {
      return send(response, 403, { error: '같은 주소에서 샌드박스를 열어 주세요.' });
    }
    if (request.headers['content-type']?.split(';')[0] !== 'application/json') {
      return send(response, 415, { error: 'JSON 요청이 필요합니다.' });
    }
    let body;
    try {
      const parts = [];
      let length = 0;
      for await (const chunk of request) {
        length += chunk.length;
        if (length > maxBody) return send(response, 413, { error: '입력이 너무 깁니다.' });
        parts.push(chunk);
      }
      body = JSON.parse(Buffer.concat(parts).toString('utf8'));
      if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Error('Invalid request');
    } catch {
      return send(response, 400, { error: 'JSON 요청을 읽을 수 없습니다.' });
    }

    const now = Date.now();
    if (body.action === 'start' || body.action === 'practice') {
      for (const [id, entry] of sessions) if (!entry.busy && now - entry.updated > maxAge) sessions.delete(id);
      if (sessions.size >= 64) return send(response, 503, { error: '열린 세션이 너무 많습니다.' });
      const sessionId = randomUUID();
      const state = startStory();
      const practice = body.action === 'practice';
      if (practice) state.puzzleIds = new Set(puzzleList.map(({ id }) => id));
      sessions.set(sessionId, { state, updated: now, busy: false, practice });
      return send(response, 200, { sessionId, state: snapshot(state), aiAvailable: engine.available });
    }

    const entry = sessions.get(body.sessionId);
    if (!entry || now - entry.updated > maxAge) return send(response, 404, { error: '세션이 만료됐습니다. 새로고침해 주세요.' });
    if (entry.busy) return send(response, 409, { error: '앞선 응답을 기다려 주세요.' });
    entry.updated = now;
    entry.busy = true;
    try {
      const { state } = entry;
      let result;
      switch (body.action) {
        case 'talk':
          if (entry.practice) return send(response, 400, { error: '탐문은 사건 진행 탭에서 하세요.' });
          result = await talk(state, body, engine);
          break;
        case 'hint': result = revealHint(state, body.puzzleId); break;
        case 'solve': result = solvePuzzle(state, body.puzzleId, body.answerIndex); break;
        case 'verdict':
          if (entry.practice) return send(response, 400, { error: '연습 세션의 증거는 사건에 제출할 수 없습니다.' });
          result = submitVerdict(state, body.culpritId, body.evidenceIds);
          break;
        default: return send(response, 400, { error: '지원하지 않는 요청입니다.' });
      }
      return send(response, result.error ? 400 : 200, { result, state: snapshot(state), error: result.error });
    } catch {
      return send(response, 500, { error: '요청 처리 중 오류가 발생했습니다.' });
    } finally {
      entry.busy = false;
    }
  };
}
