// Shared checklist for the server rules, field objective and notebook.
export const records = [
  ['obj_school_02', '분교의 받아쓰기 공책', '언덕 분교에서 아이의 공책을 찾아보자.'],
  ['obj_press_02', '인쇄소의 교정지', '부두 인쇄소에서 어젯밤 교정지를 확인하자.'],
  ['obj_harbor_01', '선착장의 출입판', '선착장에 들어가 부두 출입판의 사고 기록을 읽자.'],
];

export function missingProof(state) {
  if (!state.collectedClues.includes('clue_001')) return '시계탑 기계실 왼편의 정지 레버를 살펴보자.';
  if (!state.collectedClues.includes('clue_004')) return '시계탑 밖에서 아서와 손잡이의 자국을 확인하자.';
  return records.find(([id]) => !state.inspectedObjects.includes(id))?.[2];
}

export function discoveries(state) {
  return [
    ['마리의 오르골 · 골동품점 엘라', state.solvedPuzzles.includes('puz_006')],
    ['백합 인장 · 저택 2층 보석함', state.solvedPuzzles.includes('puz_005')],
    ['27호 장갑 · 유실물 보관소와 우편국', ['obj_store_02','obj_post_02'].every(id => state.inspectedObjects.includes(id))],
  ];
}

export function nextLead(state) {
  const has = id => state.collectedClues.includes(id);
  if (state.gameCleared) return '사건 해결 완료 · 종루에서 기록을 다시 읽을 수 있다.';
  if (!has('clue_002')) return '광장 분수 왼쪽, 경비원 바턴의 출입표를 확인하자.';
  if (!has('clue_003')) return '바턴에게 시각을 바로잡은 출입표를 제시하자.';
  if (!has('clue_005')) return '저택 밖 클레어와 두 장의 승선 명단을 대조하자.';
  if (!has('clue_001') || !has('clue_004')) return missingProof(state);
  if (!has('clue_006')) return missingProof(state) ||
    (state.pendingPuzzles.npc_claire === 'puz_007' ? '클레어에게 돌아가 봉인의 문양을 맞춰 보자.' :
    '저택 밖 클레어에게 두 명단을 제시하자.');
  if (!state.sealChallenged) return '시계탑 밖 아서에게 11시 봉인 기록을 제시하자.';
  if (state.currentZoneId === 'zone_topfloor') return '거대 종을 조사해 증언을 대조하자.';
  return '시계탑 기계실 오른쪽 계단으로 올라가자.';
}
