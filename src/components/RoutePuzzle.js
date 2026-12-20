const landmarks = {
  well: { name: '우물', mark: '◎', x: 50, y: 85 },
  pine: { name: '소나무', mark: '▲', x: 22, y: 61 },
  rock: { name: '큰 바위', mark: '◆', x: 78, y: 61 },
  bridge: { name: '다리', mark: '═', x: 50, y: 43 },
  lantern: { name: '등불 기둥', mark: '✦', x: 22, y: 17 },
  sign: { name: '이정표', mark: '⚑', x: 78, y: 17 },
};
const roads = [
  ['well', 'pine'], ['well', 'rock'],
  ['pine', 'bridge'], ['rock', 'bridge'],
  ['pine', 'lantern'], ['rock', 'sign'],
  ['bridge', 'lantern'], ['bridge', 'sign'],
];
const solution = ['well', 'pine', 'bridge', 'lantern'];
export function setupRoutePuzzle({ onReward, openNotebook }) {
  const puzzle = document.querySelector('#route-puzzle');
  const map = document.querySelector('#route-map');
  const mapDrawing = map.querySelector('svg');
  const routeLine = document.querySelector('#route-line');
  const feedback = document.querySelector('#puzzle-feedback');
  const undoRoute = document.querySelector('#undo-route');
  const confirmRoute = document.querySelector('#confirm-route');
  const rewardNotebook = document.querySelector('#reward-notebook');
  const landmarkButtons = new Map();
  let route = ['well'];

  function mapShape(tag, attributes) {
    const element = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
    mapDrawing.append(element);
    return element;
  }

  for (const [start, end] of roads) {
    const from = landmarks[start];
    const to = landmarks[end];
    mapShape('line', { x1: from.x, y1: from.y, x2: to.x, y2: to.y, class: 'road' });
  }
  const ink = mapShape('polyline', { class: 'ink-route' });

  function canChooseLandmark(id) {
    const last = route.at(-1);
    return route.length < solution.length && !route.includes(id) &&
      roads.some((edge) => edge.includes(last) && edge.includes(id));
  }

  function showRoute() {
    ink.setAttribute('points', route.map((id) => {
      const { x, y } = landmarks[id];
      return `${x},${y}`;
    }).join(' '));
    routeLine.textContent = route.map((id) => landmarks[id].name).join(' → ');
    for (const [id, button] of landmarkButtons) {
      button.setAttribute('aria-pressed', String(route.includes(id)));
      button.dataset.next = String(canChooseLandmark(id));
    }
    undoRoute.disabled = route.length === 1;
    confirmRoute.disabled = route.length !== solution.length;
  }

  for (const [id, { name, mark, x, y }] of Object.entries(landmarks)) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'landmark';
    button.style.left = `${x}%`;
    button.style.top = `${y}%`;
    const icon = document.createElement('span');
    icon.className = 'mark';
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = mark;
    button.append(icon, name);
    button.addEventListener('click', () => {
      if (!canChooseLandmark(id)) {
        feedback.textContent = route.length === solution.length
          ? '선택을 마쳤어요. 경로를 확인하거나 되돌려 주세요.'
          : '아직 들르지 않은 표식 중 현재 위치와 길로 이어진 곳을 골라 주세요.';
        return;
      }
      route.push(id);
      feedback.textContent = '';
      showRoute();
    });
    landmarkButtons.set(id, button);
    map.append(button);
  }

  function openRoute() {
    route = ['well'];
    feedback.textContent = '';
    rewardNotebook.hidden = true;
    showRoute();
    puzzle.showModal();
    landmarkButtons.get('well').focus();
  }

  undoRoute.addEventListener('click', () => {
    const undone = route.pop();
    feedback.textContent = '';
    rewardNotebook.hidden = true;
    showRoute();
    landmarkButtons.get(undone).focus();
  });

  confirmRoute.addEventListener('click', () => {
    if (!solution.every((id, index) => route[index] === id)) {
      feedback.textContent = '단서와 맞지 않는 길이에요. 되돌리기로 경로를 고쳐 보세요.';
      return;
    }
    const awarded = onReward();
    feedback.textContent = awarded
      ? '봉투를 찾았어요. 점검 연기표를 수첩에 기록했습니다.'
      : '이 경로에서 찾은 점검 연기표는 이미 수첩에 기록되어 있어요.';
    rewardNotebook.hidden = false;
  });

  rewardNotebook.addEventListener('click', () => {
    puzzle.close();
    openNotebook();
  });

  return openRoute;
}
