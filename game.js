const canvas = document.querySelector('#village');
const context = canvas.getContext('2d');
const dialogue = document.querySelector('#dialogue');
const askPaper = document.querySelector('#ask-paper');
const puzzle = document.querySelector('#route-puzzle');
const notebook = document.querySelector('#notebook');
const keys = new Set();
const movement = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyA', 'KeyD', 'KeyW', 'KeyS'];
const player = { x: 400, y: 386 };
const resident = { x: 516, y: 219 };
const well = { x: 600, y: 204 };
const trees = [[57, 62], [126, 75], [195, 58], [280, 82], [348, 51],
  [474, 68], [565, 54], [653, 80], [741, 57], [65, 313], [107, 364],
  [165, 423], [717, 327], [762, 366], [683, 414]];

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
const map = document.querySelector('#route-map');
const mapDrawing = map.querySelector('svg');
const routeLine = document.querySelector('#route-line');
const feedback = document.querySelector('#puzzle-feedback');
const undoRoute = document.querySelector('#undo-route');
const confirmRoute = document.querySelector('#confirm-route');
const openNotebook = document.querySelector('#open-notebook');
const rewardNotebook = document.querySelector('#reward-notebook');
const landmarkButtons = new Map();
let route = ['well'];
let hasDelaySlip = false;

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

askPaper.addEventListener('click', () => {
  keys.clear();
  route = ['well'];
  feedback.textContent = '';
  rewardNotebook.hidden = true;
  showRoute();
  puzzle.showModal();
  landmarkButtons.get('well').focus();
});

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
  feedback.textContent = hasDelaySlip
    ? '이 경로에서 찾은 점검 연기표는 이미 수첩에 기록되어 있어요.'
    : '봉투를 찾았어요. 점검 연기표를 수첩에 기록했습니다.';
  hasDelaySlip = true;
  rewardNotebook.hidden = false;
  document.querySelector('#evidence-count').textContent = '1';
  document.querySelector('#empty-notebook').hidden = true;
  document.querySelector('#delay-slip').hidden = false;
});

openNotebook.addEventListener('click', () => {
  keys.clear();
  notebook.showModal();
});
rewardNotebook.addEventListener('click', () => {
  puzzle.close();
  openNotebook.focus();
  notebook.showModal();
});

function ellipse(x, y, width, height, color) {
  context.fillStyle = color;
  context.beginPath();
  context.ellipse(x, y, width, height, 0, 0, Math.PI * 2);
  context.fill();
}

function rect(x, y, width, height, color) {
  context.fillStyle = color;
  context.fillRect(x, y, width, height);
}

function drawVillage() {
  rect(0, 0, 800, 450, '#7e9970');
  ellipse(169, 230, 184, 84, '#8da67a');
  ellipse(657, 150, 153, 104, '#8da67a');
  ellipse(480, 221, 229, 113, '#929663');

  context.strokeStyle = '#928368';
  context.lineWidth = 60;
  context.beginPath();
  context.moveTo(407, 455);
  context.bezierCurveTo(414, 346, 325, 311, 411, 244);
  context.bezierCurveTo(509, 168, 666, 268, 805, 208);
  context.stroke();
  context.strokeStyle = '#d9bf8c';
  context.lineWidth = 50;
  context.stroke();
  ellipse(551, 226, 137, 63, '#d9bf8c');

  for (let index = 0; index < 100; index++) {
    const x = (index * 127 + 21) % 800;
    const y = (index * 83 + 47) % 450;
    const underlay = context.getImageData(x, y, 1, 1).data[0];
    if (underlay < 152) rect(x, y, 5, 2, '#66825d');
  }

  for (const [x, y] of trees) {
    ellipse(x + 5, y + 16, 30, 12, '#657d58');
    rect(x - 4, y - 10, 8, 27, '#614c3d');
    ellipse(x, y - 19, 29, 26, '#3f664e');
    ellipse(x - 8, y - 27, 19, 17, '#507d57');
  }

  ellipse(well.x + 5, well.y + 14, 32, 14, '#ae976c');
  ellipse(well.x, well.y + 6, 28, 20, '#67716a');
  ellipse(well.x, well.y - 3, 28, 14, '#adb3a1');
  ellipse(well.x, well.y - 4, 20, 9, '#384f4a');
  ellipse(well.x, well.y - 2, 15, 4, '#55766c');
}

function drawPerson({ x, y }, coat, hair) {
  ellipse(x + 2, y + 1, 13, 5, '#665c4580');
  rect(x - 7, y - 8, 5, 8, '#303a36');
  rect(x + 2, y - 8, 5, 8, '#303a36');
  ellipse(x, y - 13, 11, 12, coat);
  ellipse(x, y - 30, 9, 10, hair);
  ellipse(x, y - 28, 7, 7, '#efd0a7');
  rect(x - 4, y - 29, 2, 2, '#303a36');
  rect(x + 2, y - 29, 2, 2, '#303a36');
}

function label(text, x, y, background) {
  context.font = 'bold 14px system-ui, sans-serif';
  context.textAlign = 'center';
  const width = context.measureText(text).width + 20;
  rect(x - width / 2, y - 18, width, 23, background);
  context.fillStyle = '#fff4dc';
  context.fillText(text, x, y - 2);
}

const nearby = () => Math.hypot(player.x - resident.x, player.y - resident.y) <= 62;

window.addEventListener('keydown', (event) => {
  if (puzzle.open || notebook.open) return;
  if (movement.includes(event.code)) {
    if (!dialogue.hidden) return;
    event.preventDefault();
    keys.add(event.code);
  }
  if (event.code === 'KeyE' && !event.repeat) {
    if (!dialogue.hidden) dialogue.hidden = true;
    else if (nearby()) {
      keys.clear();
      dialogue.hidden = false;
      askPaper.focus();
    }
  }
});
window.addEventListener('keyup', (event) => keys.delete(event.code));
window.addEventListener('blur', () => keys.clear());

// Keep the scenery on a separate canvas so movement only redraws the actors.
drawVillage();
const scenery = document.createElement('canvas');
scenery.width = canvas.width;
scenery.height = canvas.height;
scenery.getContext('2d').drawImage(canvas, 0, 0);

let previousTime = performance.now();
function frame(time) {
  const elapsed = Math.min((time - previousTime) / 1000, 0.05);
  previousTime = time;

  const dx = Number(keys.has('ArrowRight') || keys.has('KeyD')) -
    Number(keys.has('ArrowLeft') || keys.has('KeyA'));
  const dy = Number(keys.has('ArrowDown') || keys.has('KeyS')) -
    Number(keys.has('ArrowUp') || keys.has('KeyW'));
  if (dialogue.hidden && !puzzle.open && !notebook.open && (dx || dy)) {
    const step = 170 * elapsed / Math.hypot(dx, dy);
    const x = Math.max(14, Math.min(786, player.x + dx * step));
    const y = Math.max(44, Math.min(442, player.y + dy * step));
    if (Math.hypot(x - well.x, y - well.y) >= 30 &&
        Math.hypot(x - resident.x, y - resident.y) >= 17) {
      player.x = x;
      player.y = y;
    }
  }

  context.drawImage(scenery, 0, 0);
  for (const actor of [resident, player].sort((first, second) => first.y - second.y)) {
    if (actor === player) drawPerson(actor, '#334d6e', '#293239');
    else drawPerson(actor, '#934939', '#45362c');
  }
  label(nearby() && dialogue.hidden ? 'E  대화' : '은서', resident.x, resident.y - 46, '#273d32');
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
