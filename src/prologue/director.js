// Seconds at the default pace. A line change is also a cue for the camera and score.
const line = (text, duration, delay = .25, speaker = '') => ({ text, duration, delay, speaker });
export const cuts = [
  { id: 'watch', description: '회중시계의 초침이 열두 시 눈금 앞에서 멈춘다.', lines: [
    line('눈을 감으면, 그날의 소리가 들린다.', 3.9, .68),
    line('파도보다 먼저, 초침 소리가.', 3.6),
  ] },
  { id: 'sea', description: '안개 속으로 여객선의 마지막 불빛이 사라진다.', lines: [
    line('열다섯 해 전, 배 한 척이 돌아오지 않았다.', 4.8, .8),
    line('그해부터 해마다, 마을 아이들은 모르는 이름에 대답했다.', 5.3),
    line('“네.”', 2.1),
  ] },
  { id: 'letter', description: '붉은 밀랍이 갈라지고 편지가 펼쳐진다.', lines: [
    line('새벽에 편지 한 통이 왔다.', 3.5, .4),
    line('“당신은 그 배에서 살아남았습니다.\n올해는 직접 대답해 주시겠습니까?”', 6, .45),
  ] },
  { id: 'town', description: '선착장 너머로 광장과 시계탑이 보인다.', lines: [
    line('실렌티움.', 3.2, .55),
    line('어젯밤 열한 시, 광장에 모인 아이들이 숨을 들이켰다.', 4.7),
    line('첫 이름을 부를 신호인 종은 끝내 울리지 않았다.', 4.4),
  ] },
  { id: 'witnesses', description: '창문이 닫히고, 시각을 말하는 바턴이 손목을 소매 안으로 숨긴다.', lines: [
    line('“이 마을은 사람들이 서로 무슨 말을 할지\n기다리고만 있네요.”', 5.2, .4, '소피아'),
    line('“출입표의 시각은 정확히 옮겨 적었습니다.”', 4.9, .35, '바턴'),
  ] },
  { id: 'owl', description: '부엉이가 바턴 쪽을 살피다 탐정을 돌아본다.', lines: [
    line('탐정님, 방금 봤어?', 3.1, .45, '부엉이'),
    line('‘정확히’라고 할 때, 저 손이 어디로 갔지?', 4.7, .2, '부엉이'),
  ] },
  { id: 'echo', description: '닫히는 문, 회중시계, 편지와 배가 스친다. 시계탑에는 열한 시가 남아 있다.', lines: [
    line('문득 편지의 마지막 문장이 떠올랐다.', 4.2, .25),
    line('나는 누구의 이름에 대답하러 온 걸까.', 4.4, .2),
  ] },
  { id: 'title', description: '종소리와 함께 제목이 떠오른다.', lines: [
    { ...line('이 마을에서 가장 중요한 단서는\n대사에 적혀 있지 않습니다.', 5.6, 1.05), min: 2.25 },
    { duration: 3.8, min: .85 },
  ] },
  { id: 'landing', description: '시계탑에서 광장의 탐정에게 시선이 내려온다.', lines: [
    { duration: 4.6, min: 1.1 },
  ] },
];

export const clamp = value => Math.max(0, Math.min(1, value));
export function ease(from, to, value) {
  const x = clamp((value - from) / (to - from));
  return x * x * (3 - 2 * x);
}

export function createDirector(finish) {
  let index = 0, unlockedAt = 0, revealed = false;
  const frame = { cut: cuts[0], beat: 0, t: 0, age: 0, auto: true, done: false };
  function dialogue() {
    const row = frame.cut.lines[frame.beat];
    const text = row.text ?? '';
    const count = !text || revealed || frame.cut.id === 'title' ? text.length :
      Math.max(0, Math.floor((frame.age - row.delay) * 15));
    return { ...row, text, count: Math.min(text.length, count) };
  }

  function advance(manual = true) {
    const now = performance.now();
    if (frame.done || (manual && now < unlockedAt)) return;
    const { text, count, min } = dialogue();
    if (manual && count < text.length) {
      revealed = true;
      unlockedAt = now + 220;
      return;
    }
    if (min && frame.age < min) return;
    if (frame.beat + 1 < frame.cut.lines.length) {
      frame.beat++;
      unlockedAt = now + 220;
    } else if (index + 1 < cuts.length) {
      frame.cut = cuts[++index];
      frame.t = frame.beat = 0;
      unlockedAt = now + 300;
    } else {
      frame.done = true;
      finish();
    }
    frame.age = 0;
    revealed = false;
  }

  function tick(seconds) {
    frame.t += seconds;
    frame.age += seconds;
    const row = frame.cut.lines[frame.beat];
    if ((frame.auto || frame.cut.id === 'landing') && frame.age >= row.duration) advance(false);
  }
  return { frame, tick, advance, dialogue };
}
