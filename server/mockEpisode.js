import casePuzzles from '../src/data/casePuzzles.json' with { type: 'json' };
import residents from '../src/data/residents.json' with { type: 'json' };
import locks from '../src/data/locks.json' with { type: 'json' };
import traces from '../src/data/traces.json' with { type: 'json' };

export const mockEpisode = {
  scenario: {
    title: '제1장 · 울리지 않은 종',
    subtitle: '당신은 그 배에서 살아남았습니다.',
    objective: '열한 시의 종을 멈춘 사람과, 그 종이 지켜 온 비밀을 밝혀내자.',
    deduction: {
      suspectOptions: ['npc_barton', 'npc_arthur', 'npc_claire'],
      statements: {
        npc_barton: ['저는 광장과 종실 사이의 문을 지켰습니다.', '제 손목시계는 빠릅니다.', '출입표에 찍힌 시각은 11시 05분입니다.'],
        npc_arthur: ['추모식에 쓸 승선 명단은 저택에 있었습니다.', '밤 11시, 종실에 잠깐 들렀습니다.', '그날 밤 저는 정지 레버를 한 번도 당기지 않았습니다.', '종은 끝내 울리지 않았어요.'],
        npc_claire: ['저는 저택에서 추모 명단을 준비했습니다.', '열한 시 종이 울리면 열다섯 해 전 사고 기록을 낭독하기로 했어요.', '종이 멎어서 낭독도 미뤘습니다.'],
      },
      contradiction: 2,
      confession: '아서가 고개를 떨궜다. “제가 레버를 당겼습니다. 클레어가 두 판본을 대조할 때까지만 시간을 벌고 싶었습니다. 그 명단을 그대로 읽으면, 그날 죽은 사람들이 두 번 지워지는 거니까요.”',
      evidenceOptions: ['clue_001', 'clue_002', 'clue_003', 'clue_004', 'clue_005', 'clue_006'],
      motiveOptions: [
        { id: 'cover', label: '조작된 승선 명단의 공식 낭독을 막기 위해' },
        { id: 'quiet', label: '고장 난 시계를 수리할 시간을 벌기 위해' },
        { id: 'theft', label: '원본을 없애고 위원회의 책임을 숨기기 위해' },
      ],
      culpritId: 'npc_arthur',
      evidenceId: 'clue_006',
      motiveId: 'cover',
      hints: {
        culprit: '수동 정지 레버를 쓰고 종실에 들어온 사람을 출입 기록에서 확인하세요.',
        evidence: '멎은 시각에 누가 종을 정지시켰는지 직접 기록한 증거를 찾으세요.',
        motive: '같은 번호의 두 명단이 어떻게 다른지, 종이 울리면 무엇을 읽기로 했는지 비교하세요.',
      },
      ending: [
        '열다섯 해 전, 위원회는 무허가 화물선을 들이려고 등대와 입항 신호를 껐다. 여객선은 암초에 걸렸다. 낭독본에는 그날 폭풍이 왔다고 적혀 있었다.',
        '클레어가 광장에서 원본을 펼쳤다. 아서는 바늘을 열한 시에 그대로 둔 채 타종 장치만 풀었다. 어젯밤 울리지 못한 종이 울렸다.',
        '“마리.”',
        '누군가 숨을 두 번 들이켰다. “네.” 딸의 이름을 들은 아서는 그제야 계단에 앉았다.',
        '다음은 구조 기록이었다. 클레어가 내 회중시계 번호를 읽었다. 맨 앞줄 아이 하나가 나를 돌아보더니 반 걸음 옆으로 비켜 주었다.',
        '나는 그 자리에 섰다. “네. 제가 여기 있습니다.”',
      ].join('\n\n'),
    },
  },
  npcs: [
    ...residents,
    {
      id: 'npc_barton', name: '바턴', role: '광장 경비원', zoneId: 'zone_plaza', initialTrust: 50, puzzleId: 'puz_001',
      profile: '광장과 종실 사이의 문을 지키는 경비원. 자신이 본 일을 기록과 비교하는 버릇이 있다.',
      interrogations: {
        clue_002: { unlockedClueId: 'clue_003' },
      },
    },
    {
      id: 'npc_arthur', name: '아서', role: '시계공', zoneId: 'zone_clocktower', initialTrust: 55, puzzleId: 'puz_002',
      profile: '시계탑의 기계 장치를 수리한다. 사건 당일에는 계단 쪽에서 돌아왔다고 말한다.',
      interrogations: {
        clue_001: { trustDelta: -8 },
      },
    },
    {
      id: 'npc_claire', name: '클레어', role: '저택 기록 담당', zoneId: 'zone_mansion', initialTrust: 50, puzzleId: 'puz_003',
      profile: '추모식에 낭독할 사고 기록을 맡았다. 관리위원회에서 물러난 아버지의 서명이 사본에 있다.',
      interrogations: {
        clue_005: { triggerPuzzleId: 'puz_007' },
      },
    },
  ],
  objects: [
    ...traces,
    { id: 'obj_mansion_03', zoneId: 'zone_mansion', label: '가족 초상화', comment: '액자 아래 백합 인장이 새겨져 있다. 보석함의 문장과 같은 모양이다.' },
    { id: 'obj_mansion_04', zoneId: 'zone_mansion', label: '잠긴 보석함', comment: '보석함 속에는 가문의 백합 인장이 놓여 있다.' },
    { id: 'obj_antique_03', zoneId: 'zone_antique', label: '회중시계 작업대', comment: '시계 오차표 옆에 경비원의 이름과 +5분이 적혀 있다.' },
    { id: 'obj_antique_04', zoneId: 'zone_antique', label: '특수 윤활유', comment: '라벨에 정지 레버 전용이라고 적혀 있다. 기계실의 자국과 비교해 보자.' },
    { id: 'obj_bell_01', zoneId: 'zone_topfloor', label: '멈춘 거대 종', comment: '종 아래에 수첩을 펼쳤다.' },
    { id: 'obj_bell_02', zoneId: 'zone_topfloor', label: '범인의 유류품', comment: '기름에 젖은 작업 장갑이다. 안쪽의 흐릿한 도장만으로는 주인을 단정하기 어렵다.' },
    { id: 'obj_mansion_01', zoneId: 'zone_mansion', label: '기록 담당의 책상', comment: '장부 위에 추모식 낭독 순서가 적혀 있다. 첫 줄에는 “밤 11시 종이 울리면 시작”이라고 쓰여 있다.' },
    { id: 'obj_mansion_02', zoneId: 'zone_mansion', label: '서가의 장부', comment: '황동 책갈피 사이에 사고 기록은 추모식 직후 봉인한다는 지시가 적혀 있다.' },
    { id: 'obj_antique_02', zoneId: 'zone_antique', label: '황동 축음기', comment: '나팔 안에 쌓인 먼지 위로 손끝이 스친 가느다란 선이 보인다.' },
    { id: 'obj_clock_02', zoneId: 'zone_clocktower', label: '황동 톱니바퀴', comment: '기어의 옆면이 유난히 반짝인다. 시계공에게 회전 방향을 물어보자.' },
    { id: 'obj_harbor_02', zoneId: 'zone_harbor', label: '밧줄과 나무 상자', comment: '밧줄은 바닷물에 젖어 있다. 나무 상자 옆면에는 소금기가 하얗게 말랐다.' },
    { id: 'obj_plaza_01', zoneId: 'zone_plaza', label: '분수 옆 빈 화분', x: 68, y: 72, reward: 'coin', comment: '화분 안에 오래된 구리 동전이 숨겨져 있다.', revisit: '화분 바닥에는 마른 흙이 남아 있다.' },
    { id: 'obj_clock_01', zoneId: 'zone_clocktower', label: '정지 레버', x: 66, y: 49, clueId: 'clue_001', comment: '레버 아래에 멎은 시곗바늘과 젖은 기름의 흔적이 보인다.' },
    { id: 'obj_harbor_01', zoneId: 'zone_harbor', label: '부두 출입판', x: 65, y: 56, comment: '217항차 사고 조사표. ‘위원회 지시로 무허가 화물선 입항 중 등대 소등, 입항 종 정지. 여객선이 암초에 좌초.’ 아래엔 한 줄이 더 있다. ‘아동 한 명 구조. 회중시계는 아이와 함께 보냄.’' },
    { id: 'obj_antique_01', zoneId: 'zone_antique', label: '오르골 진열장', x: 69, y: 53, reward: 'coin', comment: '오르골 바닥에 ‘마리에게, 아빠가’라는 글씨가 새겨져 있다. 작은 구리 동전도 있다.', revisit: '오르골의 마지막 음이 유독 오래 남는다.' },
  ],
  clues: [
    { id: 'clue_001', title: '정지 레버의 기름 자국', description: '레버 아래에 갓 묻은 기름 자국이 보인다. 시계가 11시를 가리킨 채 멎었다.' },
    { id: 'clue_002', title: '시각을 바로잡은 출입표', description: '5분 빠른 시계에 기록된 11시 05분은 실제 11시다.' },
    { id: 'clue_003', title: '바턴의 보완 진술', description: '실제 11시에 종실에 들어간 사람은 시계공 아서 한 명이었다.', npcId: 'npc_barton' },
    { id: 'clue_004', title: '손으로 눌린 기어', description: '수동 레버가 당겨질 때만 맞물리는 기어에 새 흠집이 났다.', npcId: 'npc_arthur' },
    { id: 'clue_005', title: '같은 항차의 두 명단', description: '217항차 낭독본에는 폭풍과 사망자 11명. 원본에는 신호 소등과 사망자 12명, 구조 아동 한 명. 소지품 번호가 내 시계와 같다.', npcId: 'npc_claire' },
    { id: 'clue_006', title: '11시 정지 레버 봉인 기록', description: '11시에 레버를 내릴 때 찍힌 자국. 남은 네 칸이 아서의 정비 열쇠와 일치한다. 당시 출입자도 확인해야 한다.', npcId: 'npc_claire' },
  ],
  puzzles: [...casePuzzles, ...locks],
};
