const categories = ['lateral_thinking', 'alibi_logic', 'spatial_geometry', 'cipher_code', 'weighing_crossing'];
const places = ['항구 잔교', '시계공 공방', '저택 온실', '찻집 창가', '광장 게시판', '고서점 뒤뜰', '창고 처마'];
const marks = ['◎', '◆', '▲', '✦', '■', '○', '◇'];

function shuffle(values, seed) {
  const result = [...values];
  for (let index = result.length - 1; index > 0; index--) {
    seed = Math.imul(seed ^ (seed >>> 15), 2246822519) >>> 0;
    const other = seed % (index + 1);
    [result[index], result[other]] = [result[other], result[index]];
  }
  return result;
}

export function dailyPuzzle(date = new Date().toISOString().slice(0, 10)) {
  const day = Math.floor(Date.parse(`${date}T00:00:00Z`) / 86400000);
  if (!Number.isFinite(day) || new Date(day * 86400000).toISOString().slice(0, 10) !== date) {
    throw new Error('Invalid daily puzzle date');
  }
  const variant = ((day % 5) + 5) % 5;
  const [a, b, c] = shuffle(places, day + 7);
  const [first, second, third] = shuffle(marks, day + 107);
  let title, question, options, solution, hints, explanation, svgDiagram = '';
  switch (variant) {
    case 0:
      title = '도장의 두 층';
      question = `${a}의 기록은 잉크가 투명 봉인층 아래로 이어지고, ${b}의 잉크는 봉인 위에만 남았다.\n봉인층은 한 번 붙인 뒤 뜯지 않았다. 봉인 전에 쓰인 기록은?`;
      options = [a, b, '둘 다'];
      solution = a;
      hints = ['글자가 놓인 층을 보세요.', '봉인 위와 아래는 작성 순서가 다릅니다.', '봉인 아래의 글은 봉인을 붙이기 전에 썼습니다.'];
      explanation = `${a}의 기록만 봉인층에 덮였다.`;
      break;
    case 1:
      title = '배달 순서를 돌려 읽다';
      question = `세 곳에 한 번씩 들렀다. ${a}에는 ${b}보다 나중에 갔고 ${c}에는 ${a}보다 먼저 갔다.\n마지막으로 간 곳은?`;
      options = [a, b, c];
      solution = a;
      hints = ['가능한 순서를 따로 적어 보세요.', '첫 방문은 하나로 정해지지 않아도 됩니다.', '다른 두 곳 모두 한 장소보다 앞섭니다.'];
      explanation = `${b}와 ${c}의 앞뒤를 바꿔도 ${a}는 마지막이다.`;
      break;
    case 2: {
      title = '지도 위 접힌 자국';
      const row = (day >>> 3) % 3 + 1;
      question = `3×3 지도에서 ${row}행 왼쪽 칸에 잉크를 찍었다.\n가운데 열을 축으로 지도 양쪽을 접으면 어느 칸으로 잉크가 옮겨지나?`;
      options = [`${row}행 오른쪽`, `${row}행 가운데`, `${4 - row}행 왼쪽`];
      solution = options[0];
      hints = ['축은 가운데 열입니다.', '행은 위아래로 바뀌지 않습니다.', '같은 행 오른쪽 끝이 왼쪽 끝의 짝입니다.'];
      explanation = `${row}행은 유지되고 왼쪽과 오른쪽만 바뀐다.`;
      svgDiagram = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 110"><rect width="180" height="110" fill="#f2e5cb"/><path d="M45 10H135V100H45Z M75 10V100 M105 10V100 M45 40H135 M45 70H135" stroke="#624a38" fill="none"/><circle cx="60" cy="${25 + (row - 1) * 30}" r="6" fill="#315d58"/></svg>`;
      break;
    }
    case 3:
      title = '반대편 부호';
      question = `지도 표기에서 ${first}는 ${a}, ${second}는 ${b}, ${third}는 ${c}다.\n전달표에 ${first}${third}${second}가 적혔다. 뒤에서 읽을 때 두 번째 정류장은?`;
      options = [a, b, c];
      solution = c;
      hints = ['기호의 뜻을 하나씩 바꾸세요.', '문자열의 앞뒤만 바꿉니다.', '기호 세 개의 가운데는 그대로입니다.'];
      explanation = `가운데 기호 ${third}가 가리키는 ${c}다.`;
      break;
    case 4:
      title = '봉인 상자 세 개';
      question = `${a}·${b}·${c}에서 온 상자는 내용물이 같은 무게지만, 하나만 바닥에 쇳조각이 들었다.\n천칭에서 ${c} 상자가 있는 접시가 ${b} 상자 쪽보다 내려갔다. 쇳조각은 어느 상자에 있나?`;
      options = [a, b, c];
      solution = c;
      hints = ['바닥 쇳조각은 무게를 더합니다.', '가벼운 접시와 내려가는 접시를 혼동하지 마세요.', '내려간 접시에 올린 상자만 무거웠습니다.'];
      explanation = `${c}의 상자가 더 무겁고, 이것이 쇳조각의 효과다.`;
      break;
  }
  options = shuffle(options, day + 301);
  return { id: `daily-${date}`, title: `${date} · ${title}`, track: 'daily', category: categories[variant],
    picarats: 30 + variant * 5, question, svgDiagram, options, answerIndex: options.indexOf(solution),
    hints, laytonExplanation: `실마리가 풀렸군요. ${explanation}`, rewardClueId: null, rewardText: null };
}
