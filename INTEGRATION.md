# 🧩 프로젝트 통합 연동 규격서 (INTEGRATION.md)

본 문서는 3개의 독립 트랙으로 개발되는 《이상한 마을의 시계탑 사건》 웹 추리 어드벤처 프로젝트를 **단일 메인 코어 프로젝트로 무결점 통합(Merge)**하기 위한 표준 인터페이스 및 데이터 계약서(Data Contract)입니다.

---

## 1. 프로젝트 역할 및 산출물 매핑 (3-Track Architecture)

| 트랙 | 프로젝트 역할 | 메인 프로젝트로 복사할 산출물 경로 |
| :--- | :--- | :--- |
| **Track 1: 아트 & 월드맵** | 배경·NPC 일러스트, 테마 CSS, 6개 구역 2D 이동 맵 | • `public/assets/**`<br>• `src/styles/theme.css`<br>• `src/data/mapLayout.json`<br>• `src/components/map/WorldMapViewer.jsx` |
| **Track 2: 내러티브 & 퍼즐** | 시나리오, 10명 NPC 데이터, 퍼즐 데이터, AI 대화 엔진 | • `src/data/episodes/ep01/scenario.json`<br>• `src/data/episodes/ep01/npcs.json`<br>• `src/data/episodes/ep01/puzzles.json`<br>• `src/data/episodes/ep01/clues.json`<br>• `server/dialogueEngine.js` |
| **Track 3: 메인 코어** | 전역 상태 관리, 대화창, 퍼즐 모달, 탐정 수첩, 사운드 합성 | • `src/store/useGameStore.js`<br>• `src/components/ui/**` (DialogueBox, PuzzleModal, Notebook)<br>• `src/services/soundEngine.js`<br>• `src/App.jsx` |

---

## 2. 마스터 ID 명명 규칙 (Master ID Convention)
3개 프로젝트에서 공통으로 참조하는 **고유 식별자(ID)는 반드시 아래 규칙을 준수**해야 합니다.

### ① 구역 ID (`zoneId` - 총 6개)
- `zone_plaza` : 중앙 광장 (초기 시작 위치)
- `zone_clocktower` : 낡은 시계탑 거리
- `zone_mansion` : 붉은 벽돌 저택 & 정원
- `zone_harbor` : 안개 낀 항구 부두
- `zone_antique` : 구시가지 골동품점 & 찻집
- `zone_topfloor` : 시계탑 최상층 (핵심 단서 6개 이상 보유 시 잠금 해제)

### ② NPC ID (`npcId` - 총 10명 예시 규격)
- 형식: `npc_[영문이름]` (예: `npc_barton`, `npc_arthur`, `npc_claire`, `npc_sebastian`, `npc_marta` 등)
- **에셋 파일명 매핑 규칙**:
  - Track 2의 `npcs.json`에 `npc_barton`이 정의되면, Track 1은 반드시 `public/assets/npcs/npc_barton_[emotion].png` (또는 `.svg`) 파일을 생성해야 함.
  - 허용되는 감정(`emotion`) 키워드 (4종 고정): `neutral` | `happy` | `nervous` | `angry`

### ③ 퍼즐 및 단서 ID (`puzzleId`, `clueId`)
- 퍼즐 ID 형식: `puz_[번호3자리]` (예: `puz_001` ~ `puz_027`)
- 단서 ID 형식: `clue_[번호3자리]` (예: `clue_001` ~ `clue_012`)
- 조사 오브젝트 ID 형식: `obj_[구역약어]_[번호2자리]` (예: `obj_plaza_01`, `obj_clock_02`)

---

## 3. 컴포넌트 및 API 인터페이스 규약 (Contract)

### A. Track 1 (`WorldMapViewer.jsx`) ↔ Track 3 (`App.jsx`) 연동 Props
메인 코어는 월드맵 컴포넌트에 현재 게임 상태를 내려주고, 월드맵에서 발생한 상호작용 이벤트를 콜백으로 전달받습니다.

```typescript
interface WorldMapViewerProps {
  currentZoneId: string;               // 현재 플레이어가 위치한 구역 ID
  unlockedZones: string[];             // 잠금 해제된 구역 ID 배열 (예: ['zone_plaza', ...])
  collectedObjectIds: string[];        // 이미 조사를 완료한 오브젝트 ID 배열
  npcsInZone: Array<{                  // 현재 구역에 배치할 NPC 요약 정보
    id: string;
    name: string;
    hasUnreadHint: boolean;            // 머리 위 '!' 표시 여부
  }>;
  onZoneChange: (nextZoneId: string) => void;
  onInteractNPC: (npcId: string) => void;
  onInspectObject: (objectId: string) => void;
}
```

### B. Track 2 (`dialogueEngine.js`) ↔ Track 3 (`DialogueBox.jsx`) API 규약
프론트엔드 대화창이 백엔드(또는 로컬 폴백 엔진)의 `requestNpcDialogue()`를 호출할 때 주고받는 표준 JSON 페이로드입니다.

*   **Request Payload (프론트엔드 → 대화 엔진)**:
```json
{
  "episodeId": "ep01",
  "npcId": "npc_claire",
  "mode": "talk | interrogate | free_chat",
  "playerMessage": "어젯밤 11시에 어디 계셨죠?",
  "presentedClueId": "clue_003",
  "gameState": {
    "trustScore": 65,
    "collectedClues": ["clue_001", "clue_002", "clue_003"],
    "solvedPuzzles": ["puz_001"]
  }
}
```

*   **Response Payload (대화 엔진 → 프론트엔드)**:
```json
{
  "dialogue": "어머나, 그 장갑을 어디서 찾으신 거죠...? 잠깐만요, 그건 제 것이 아니에요!",
  "emotion": "nervous",
  "trustDelta": -15,
  "unlockedClueId": "clue_004",
  "triggerPuzzleId": "puz_005",
  "soundEffect": "shock"
}
```

### C. Track 2 (`puzzles.json`) 데이터 스키마 규약
메인 코어의 `PuzzleModal.jsx`가 어떤 퍼즐 데이터든 즉시 렌더링할 수 있도록 모든 퍼즐 객체는 아래 구조를 따릅니다.

```json
{
  "id": "puz_001",
  "title": "수수께끼 01 : 경비원의 엇갈린 시계",
  "category": "lateral_thinking",
  "picarats": 30,
  "question": "문제 본문 텍스트...",
  "svgDiagram": "<svg viewBox='0 0 300 150'>...</svg>",
  "answerType": "multiple_choice | text_input",
  "options": ["10번", "15번", "12번"],
  "correctAnswer": "15번",
  "hints": [
    "1단계 힌트: 방향 제시",
    "2단계 힌트: 함정 경고",
    "3단계 힌트: 결정적 단서"
  ],
  "laytonExplanation": "모든 수수께끼는 해명되었네! 해설 내용...",
  "rewardClueId": "clue_001"
}
```

---

## 4. 전역 게임 상태 표준 (`useGameStore.js` - Track 3 기준)
메인 코어 프로젝트는 아래 상태 구조를 `localStorage`에 자동 저장하며, 모든 UI 컴포넌트는 이 스토어를 단일 진실 공급원(Single Source of Truth)으로 사용합니다.

```javascript
const initialGameState = {
  episodeId: "ep01",
  currentZoneId: "zone_plaza",
  unlockedZones: ["zone_plaza", "zone_clocktower", "zone_mansion", "zone_harbor", "zone_antique"],
  picarats: 0,                        // 누적 번뜩임 코인
  collectedClues: [],                 // 획득한 clueId 배열
  solvedPuzzles: [],                  // 해결한 puzzleId 배열
  inspectedObjects: [],               // 조사 완료한 objectId 배열
  npcTrustMap: {                      // NPC별 현재 신뢰도 (초기값은 npcs.json에서 로드)
    npc_barton: 50,
    npc_arthur: 50,
    npc_claire: 50
  },
  isDeductionReady: false,            // 핵심 단서 6개 이상 수집 시 true
  gameCleared: false
};
```

---

## 5. 최종 통합(Merge) 체크리스트
3개 트랙의 개발이 완료되면 메인 코어 프로젝트 루트에서 아래 순서대로 병합 및 검증을 수행합니다.

1. **파일 복사**: Track 1의 `assets/`, `theme.css`, `WorldMapViewer.jsx`, `mapLayout.json`과 Track 2의 `episodes/`, `dialogueEngine.js`를 메인 프로젝트 지정 경로에 배치.
2. **환경변수 설정**: 루트 `.env` 파일에 `GEMINI_API_KEYS` (쉼표로 구분된 다중 키) 설정.
3. **무결성 검증 실행**: `npm run validate`를 실행하여 `mapLayout.json`의 NPC/오브젝트 ID와 `npcs.json`, `clues.json`, `puzzles.json` 간의 참조 오류가 `0건`인지 확인.
4. **에셋 폴백 확인**: `.png` 일러스트가 누락된 캐릭터가 있을 경우 자동으로 `.svg` 폴백 이미지가 렌더링되는지 확인.
