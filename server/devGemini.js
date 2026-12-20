const endpoint = 'https://generativelanguage.googleapis.com/v1beta/models/';

export function createDevGemini({ env = process.env, request = fetch, clock = Date.now } = {}) {
  const key = (env.GEMINI_API_KEYS || env.GEMINI_API_KEY || '').split(',').map(value => value.trim()).find(Boolean);
  const model = env.GEMINI_MODEL?.trim();
  if (!key || !model) return null;
  let nextRequest = -Infinity;

  return async ({ question, npc, replies }) => {
    const now = clock();
    if (replies.length < 2 || now < nextRequest) return null;
    nextRequest = now + 10_000;
    try {
      const response = await request(`${endpoint}${encodeURIComponent(model)}:generateContent`, {
        method: 'POST',
        headers: { 'x-goog-api-key': key, 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(3000),
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: '당신은 추리 게임 대사 선택기입니다. 주민이 질문에 답하기에 가장 적절한 replies 항목의 1부터 시작하는 숫자만 출력하세요.' }] },
          contents: [{ parts: [{ text: JSON.stringify({ question, npc, replies }) }] }],
          generationConfig: { temperature: 0, maxOutputTokens: 64 },
        }),
      });
      if (response.status === 429) {
        const retry = response.headers.get('retry-after');
        const delay = /^\d+$/.test(retry ?? '') ? Number(retry) * 1000 : Date.parse(retry) - now;
        nextRequest = now + Math.max(60_000, Number.isFinite(delay) ? delay : 0);
      }
      if (!response.ok) return null;
      const body = await response.json();
      const answer = body.candidates?.[0]?.content?.parts?.find(part => !part.thought && typeof part.text === 'string')?.text?.trim();
      return /^\d+$/.test(answer ?? '') ? replies[Number(answer) - 1] ?? null : null;
    } catch {
      return null;
    }
  };
}
