const $ = (id) => document.getElementById(id);
const sessions = new Map();
const labels = {
  lateral_thinking: '발상의 전환', alibi_logic: '알리바이·논리', spatial_geometry: '도형·공간',
  cipher_code: '기호 해독', weighing_crossing: '저울·이동',
};
let mode = 'start';
let busy = false;
let selectedPuzzle;
let lastStatement = new Map();

async function api(action, fields = {}) {
  const response = await fetch('/api/sandbox', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, sessionId: sessions.get(mode)?.sessionId, ...fields }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error);
  return data;
}

function options(select, items, placeholder) {
  const previous = select.value;
  select.replaceChildren(...(placeholder ? [new Option(placeholder, '')] : []),
    ...items.map(([value, name]) => new Option(name, value)));
  if ([...select.options].some(({ value }) => value === previous)) select.value = previous;
}

function paragraph(text, element = 'p') {
  const node = document.createElement(element);
  node.textContent = text;
  return node;
}

function renderInterview(state) {
  options($('npc'), state.npcs.map(({ id, name, occupation }) => [id, `${name} · ${occupation}`]));
  const npc = state.npcs.find(({ id }) => id === $('npc').value);
  $('profile').textContent = `${npc.zone} · ${npc.age}세 · 신뢰도 ${npc.trust}/100`;
  $('statement').textContent = lastStatement.get(`${state.episode.id}:${npc.id}`) ?? '';
  $('chat').replaceChildren(...npc.recent.map(({ question, evidence, witness, dialogue, source, emotion }) => {
    const item = document.createElement('li');
    const prompt = [question, evidence && `제시: ${evidence}`, witness && `대조: ${witness}`].filter(Boolean).join(' · ');
    const moods = { happy: '반가움', nervous: '동요', angry: '분노', neutral: '침착' };
    if (prompt) item.append(paragraph(prompt, 'small'));
    item.append(paragraph(dialogue), paragraph(`${moods[emotion]} · ${source === 'openai' ? 'OpenAI' : '로컬 대화'}`, 'small'));
    return item;
  }));
  $('chat').scrollTop = $('chat').scrollHeight;
  options($('clue'), state.evidence.map(({ id, title }) => [id, title]), '제시하지 않음');
  options($('witness'), state.npcs.filter(({ id, heard }) => heard && id !== npc.id)
    .map(({ id, name }) => [id, name]), '언급하지 않음');
}

function renderPuzzle(state) {
  const select = $('puzzle');
  options(select, state.puzzles.map(({ id, title, solved, track }) =>
    [id, `${solved ? '✓ ' : ''}${{ main: '메인', side: '의뢰', daily: '일일' }[track]} · ${title}`]));
  if (selectedPuzzle && state.puzzles.some(({ id }) => selectedPuzzle === id)) select.value = selectedPuzzle;
  const item = state.puzzles.find(({ id }) => id === select.value);
  selectedPuzzle = item.id;
  $('puzzle-meta').textContent = `${labels[item.category]} · 번뜩임 ${item.picarats}점`;
  $('puzzle-question').textContent = item.question;
  $('diagram').hidden = !item.svgDiagram;
  if (item.svgDiagram) $('diagram').src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(item.svgDiagram);
  else $('diagram').removeAttribute('src');
  $('options').replaceChildren(paragraph('답 선택', 'legend'), ...item.options.map((option, index) => {
    const label = document.createElement('label');
    const input = document.createElement('input');
    input.type = 'radio';
    input.name = 'answer';
    input.value = index;
    input.required = true;
    input.disabled = item.solved;
    label.append(input, ` ${option}`);
    return label;
  }));
  $('hint-list').replaceChildren(...item.hints.map((hint) => paragraph(hint, 'li')));
  $('explanation').textContent = item.explanation ?? '';
  $('hint').disabled = item.solved || item.hints.length === 3;
  $('submit-answer').disabled = item.solved;
}

function renderStory(state) {
  renderInterview(state);
  options($('suspect'), state.npcs.map(({ id, name }) => [id, name]));
  const previous = new Set([...$('verdict-evidence').querySelectorAll(':checked')].map(({ value }) => value));
  $('verdict-evidence').replaceChildren(paragraph('제출할 근거', 'legend'), ...state.evidence.map(({ id, title }) => {
    const label = document.createElement('label');
    label.className = 'check';
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.name = 'evidence';
    input.checked = previous.has(id);
    input.value = id;
    label.append(input, title);
    return label;
  }));
  $('verdict-button').disabled = !state.episode.verdictReady || state.complete;
  $('verdict-help').textContent = state.complete ? '두 사건을 모두 해결했습니다.' :
    state.episode.verdictReady ? '인물과 근거를 선택해 결론을 제출하세요.' : '핵심 증거를 더 모으면 결론을 제출할 수 있습니다.';
  $('leads').replaceChildren(...state.leads.map(({ npc, clue, witness }) =>
    paragraph(witness ? `${witness}의 증언을 먼저 들은 뒤 ${npc}에게 ‘${clue}’을 제시하세요.` : `${npc}에게 ‘${clue}’을 제시해 보세요.`)));
  $('notebook').replaceChildren(...(state.evidence.length ? state.evidence.map(({ title, text }) => {
    const entry = document.createElement('article');
    entry.className = 'record';
    entry.append(paragraph(title, 'h3'), paragraph(text));
    return entry;
  }) : [paragraph('아직 확보한 증거가 없습니다.')]));
}

function render() {
  const { state, aiAvailable } = sessions.get(mode);
  const practice = mode === 'practice';
  $('story-mode').setAttribute('aria-pressed', String(!practice));
  $('practice-mode').setAttribute('aria-pressed', String(practice));
  for (const id of ['interview-panel', 'verdict-panel', 'notebook-panel']) $(id).hidden = practice;
  $('episode-title').textContent = practice ? '퍼즐 검수' : state.episode.title;
  $('episode-summary').textContent = practice ? '메인 12개, 의뢰 15개와 오늘의 문제를 살펴봅니다. 사건 진행 기록과는 별도입니다.' : state.episode.summary;
  $('progress').textContent = `${practice ? '' : `핵심 증거 ${state.episode.count}/${state.episode.target} · `}번뜩임 ${state.points}점`;
  $('use-ai').disabled = !aiAvailable;
  $('ai-status').textContent = aiAvailable ? '체크한 질문만 OpenAI로 보냅니다. 호출 실패 시 로컬에서 응답합니다.' : 'OpenAI 설정이 없어 로컬 대화로 응답합니다.';
  if (!practice) renderStory(state);
  renderPuzzle(state);
}

async function run(work) {
  if (busy) return;
  busy = true;
  $('global-status').textContent = '';
  try {
    await work();
  } catch (error) {
    $('global-status').textContent = error.message;
  } finally {
    busy = false;
  }
}

function switchMode(next) {
  return run(async () => {
    if (!sessions.has(next)) sessions.set(next, await api(next));
    mode = next;
    selectedPuzzle = null;
    $('puzzle-status').textContent = '';
    render();
  });
}

async function act(action, fields) {
  const session = sessions.get(mode);
  const { state, result } = await api(action, fields);
  session.state = state;
  return result;
}

$('story-mode').onclick = () => switchMode('start');
$('practice-mode').onclick = () => switchMode('practice');
$('npc').onchange = () => renderInterview(sessions.get(mode).state);
$('puzzle').onchange = () => {
  selectedPuzzle = $('puzzle').value;
  $('puzzle-status').textContent = '';
  renderPuzzle(sessions.get(mode).state);
};
$('interview').onsubmit = (event) => {
  event.preventDefault();
  return run(async () => {
    const npcId = $('npc').value;
    const reply = await act('talk', {
      npcId, question: $('question').value, clueId: $('clue').value, witnessId: $('witness').value, useAI: $('use-ai').checked,
    });
    lastStatement.set(`${sessions.get(mode).state.episode.id}:${npcId}`, reply.statement);
    $('question').value = '';
    $('clue').value = '';
    $('witness').value = '';
    if (reply.triggerPuzzleId) {
      selectedPuzzle = reply.triggerPuzzleId;
      $('puzzle-status').textContent = '주민의 새 퍼즐이 열렸습니다.';
    }
    render();
  });
};
$('hint').onclick = () => run(async () => {
  const result = await act('hint', { puzzleId: selectedPuzzle });
  $('puzzle-status').textContent = result.message;
  render();
});
$('answer').onsubmit = (event) => {
  event.preventDefault();
  return run(async () => {
    const answer = new FormData(event.currentTarget);
    if (!answer.has('answer')) return;
    const result = await act('solve', { puzzleId: selectedPuzzle, answerIndex: Number(answer.get('answer')) });
    $('puzzle-status').textContent = result.message;
    render();
  });
};
$('verdict').onsubmit = (event) => {
  event.preventDefault();
  return run(async () => {
    const result = await act('verdict', {
      culpritId: $('suspect').value, evidenceIds: new FormData(event.currentTarget).getAll('evidence'),
    });
    $('resolution').textContent = result.message;
    render();
  });
};
switchMode('start');
