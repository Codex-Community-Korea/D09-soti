# SILENTIUM · 실렌티움

**Campus War: AI Game Build** · 2026년 12월 20일 · 서울대학교 39동

| 조 | 팀 번호 | 팀명 |
|---|---|---|
| D조 | D09 | 소티 |

시계탑의 종이 멈춘 마을에서 탐정과 부엉이가 주민의 말과 행동을 대조하며 사건을 풀어 가는 추리 게임입니다.

## 실행과 조작

Node.js 22.12 이상을 설치하고 저장소 최상위 폴더에서 아래 두 명령을 차례로 실행하세요. API 키 없이 엔딩까지 플레이할 수 있습니다.

```sh
npm ci
npm start
```

터미널에 표시된 주소(기본값 [http://127.0.0.1:5173/](http://127.0.0.1:5173/))를 열고 **새 수사 시작**을 선택하세요. Windows PowerShell에서 npm 실행이 제한되면 `npm.cmd ci`와 `npm.cmd start`를 사용하세요.

- **이동**은 방향키, WASD 또는 바닥 클릭으로 합니다. F로 대화하고 E로 주변을 조사합니다. Q는 부엉이 조사, N은 수사 수첩, I는 단서, M은 지도입니다.
- **핵심 장면**은 광장 바턴과의 대화입니다. 손목을 가리는 동작을 관찰하고 출입표의 시각을 대조한 뒤 증거를 제시해 바뀌는 증언을 확인하세요. 서막은 Esc로 건너뛸 수 있습니다.

## Codex 활용 기록

Codex로 `npm run validate`를 실행해 두 사건의 진행과 본편의 저장·초기화를 확인했습니다. 제출 과정에서는 게임 실행에 필요한 소스와 에셋을 모으고 실행 및 조작 안내를 정리했습니다.

---

## 개발 문서 · 서브텍스트 랩

두 사건을 진행하며 주민의 말과 증거를 맞춰 보는 개발용 샌드박스와 기존 광장 프로토타입이 같은 로컬 서버에서 실행됩니다. 샌드박스는 Node.js로도 단독 실행됩니다.

## Track 3 · 시계탑 사건

Node.js 22.12 이상에서 `npm.cmd install`을 한 번 실행하고 `npm.cmd start`를 실행하세요. [메인 게임](http://127.0.0.1:5173/)과 [기존 광장](http://127.0.0.1:5173/legacy/)을 로컬에서 열 수 있습니다. `npm.cmd run check`는 데이터 검증과 빌드를, `npm.cmd run preview`는 빌드한 게임의 로컬 실행을 담당합니다.

- 새 수사를 시작하면 9개 장면의 서막이 약 82초 동안 자동으로 진행됩니다. 왼쪽 아래에서 직접 진행으로 바꿀 수 있습니다. Space, Enter, 화면 클릭 또는 터치로 현재 대사를 완성하고 한 번 더 누르면 다음으로 넘어갑니다. Esc로 건너뛰기 여부를 선택합니다. 수사 이어하기는 서막을 생략합니다.
- 방향키나 WASD, 바닥 클릭으로 걷습니다. F는 대화, E는 조사, Q는 부엉이의 조사입니다. N은 수사 수첩, I는 단서 목록, M은 전체 지도입니다. 선택 버튼은 클릭하거나 Tab으로 이동해 Enter로 고릅니다.
- 단서 6개를 모으고 봉인 기록을 아서에게 제시한 뒤 톱니를 풀고 종루의 거대 종을 조사합니다. 계단이나 출구를 클릭하면 이동합니다. 실내에서는 나가기 버튼을 쓸 수 있습니다.
- 일반 퍼즐은 첫 힌트가 무료이고 다음 힌트는 번뜩임 3개입니다. 계단과 보석함의 힌트에는 코인을 한 개씩 씁니다. 오답은 번뜩임을 최대 2개 차감합니다. 사건 종결 당시 100점 이상에 마을의 사연 2가지 이상이면 S, 그 외 70점 이상은 A, 나머지는 B입니다. 마을의 사연은 수첩의 사건 개요에서 확인합니다.
- 진행은 브라우저에 저장됩니다. 첫 클릭이나 키 입력 후 배경음이 시작되고, 우측 상단 설정(Esc)에서 음소거·배경음·볼륨을 조절할 수 있습니다.
- 바턴의 손목 관찰과 부엉이의 시계탑 목격담은 단서 목록에서 다시 읽을 수 있습니다. 설정에서 새 게임을 시작하면 사건 진행이 초기화되고 서막으로 돌아갑니다.

### 본편의 선택 사항 · OpenAI 대사 연출

키 없이도 모든 퍼즐과 엔딩을 플레이할 수 있습니다. 게임 폴더 최상단에서 `.env.example`을 참고해 개인용 `.env`에 `OPENAI_API_KEY`를 설정합니다. 키를 채팅, 브라우저 코드, VITE_ 변수, 공개 저장소에 넣지 마세요. 여러 키를 쓰면 `OPENAI_API_KEYS`에 쉼표로 구분한 목록을 넣습니다. 목록이 있으면 단일 키보다 우선합니다.

서버를 다시 시작한 다음 마을에서 Esc → 주민 대사 연출을 켭니다. 새로고침하면 다시 꺼집니다. 일부 증거를 제시할 때만 주민 이름, 직업, 행동, 신뢰도, 증거 이름, 수집 개수와 준비된 대사 후보를 서버에서 전송합니다. [OpenAI Responses API의 구조화 출력](https://developers.openai.com/api/docs/guides/structured-outputs)으로 후보 번호만 받습니다. 기본 모델은 [GPT-6 Luna](https://developers.openai.com/api/docs/models/gpt-6-luna)입니다. 2.5초 시간 제한, 한도 초과, 응답 오류 시 로컬 대사로 진행합니다. 본편과 샌드박스는 같은 서버 프로세스에서 요청 한도를 공유합니다. API 호출은 비용이 발생할 수 있습니다.

<details><summary>개발자용 진행 순서 · 스포일러</summary>

1. 광장 바턴의 출입표를 풀고 보정한 시각을 제시합니다. 시계탑 밖 아서의 황동판을 풀고 기계실 왼쪽 레버를 조사합니다.
2. 저택 밖 클레어에게서 명단의 달라진 세 줄을 찾습니다. 지도 M으로 언덕 분교, 인쇄소, 안개 낀 항구를 찾아 공책, 교정지, 선착장 안의 출입판을 읽습니다. 조사 순서는 자유입니다.
3. 두 명단을 클레어에게 제시하고 열쇠 견본을 대조합니다. 아서에게 봉인 기록을 제시합니다. 선택 조사로 골동품점 엘라의 오르골, 저택 보석함, 유실물 보관소 연장표와 우편국 봉투가 있습니다.
4. 기계실 오른쪽 계단을 열고 거대 종을 조사합니다. 증언을 반박한 다음 종을 울리고 탐정의 답을 직접 선택하면 기록이 확정됩니다.

</details>

### 통합 90초 점검

| 목표 시간 | 조작과 확인 |
| --- | --- |
| 0~20초 | 새 수사 시작 → Esc → 광장에서 이동 → 바턴 대화. 손목 관찰 문구를 확인합니다. |
| 20~45초 | 바턴 퍼즐에서 11시 00분이 포함된 설명을 고르고 Tab과 Enter로 제출합니다. 출입표를 두 번 제시해도 핵심 단서는 2개입니다. |
| 45~70초 | 음소거 → M → 시계탑 → E로 목격담 닫기 → I로 다시 읽기. 광장에 들렀다 돌아와도 연출은 반복되지 않습니다. |
| 70~90초 | 아서에게 기록을 제시하고 톱니를 푼 별도 저장본에서 최종 추리를 제출합니다. 엔딩 확인 뒤 새 게임에서 단서 0개를 확인합니다. |

녹화 후보는 바턴이 손목을 가리는 장면부터 출입표를 제시해 보완 진술을 받는 구간, 시계탑 첫 접근부터 부엉이 목격담이 나오는 구간입니다.

### 병합

`INTEGRATION.md`의 위치에 Track 1의 지도 컴포넌트·배치·테마·에셋과 Track 2의 네 JSON을 배치한 뒤 서버를 다시 시작하고 `npm.cmd run validate`를 실행하세요. 병합에 필요한 ID는 `zone_*`, `npc_*`, `puz_###`, `clue_###`, `obj_*_##`입니다. `art-studio/`의 독립 프리뷰와 루트 `src/data/`의 샌드박스 데이터는 각각 고유한 ID를 사용합니다.

- 맵 배치는 `zones` 아래 구역별 `npcs`, `objects`, `exits`를 참조합니다. 오브젝트 보상은 `reward: "coin"` 또는 `clueId`로 정의합니다.
- 규격서에서 필드를 열어 둔 최종 추리는 `scenario.json`의 `deduction`에 둡니다. `culpritId`, `evidenceId`, `motiveId`가 정답이며, `motiveOptions`에는 `{ id, label }` 목록, `hints`에는 `culprit`, `evidence`, `motive`별 힌트, `ending`에는 엔딩 문장을 넣습니다. `suspectOptions`와 `evidenceOptions`로 보기 범위를 지정할 수 있습니다.
- Track 3는 `server/dialogueEngine.js`의 `requestNpcDialogue(payload)` 또는 기본 내보내기를 호출합니다. 내장 대화에는 NPC의 `talk`, `puzzleId`, `interrogations`를 사용합니다. Track 2의 기존 샌드박스를 함께 쓰려면 해당 모듈의 `createDialogueEngine` 내보내기도 유지합니다.

### 마을 조사

골동품점 왼쪽은 서쪽 언덕 마을, 저택 오른쪽은 동쪽 항구 창고가로 이어집니다. 전체 지도에서 두 지명을 클릭하면 탐정이 걸어갑니다.

주민을 클릭하거나 가까이에서 F를 누르면 이야기가 바로 시작됩니다. Q로 흔적을 찾아 조사하고, 배경에 숨은 코인으로 자물쇠 힌트를 열 수 있습니다. 기계실 계단의 톱니 퍼즐을 풀고 핵심 단서 6개와 아서의 증언을 확보한 뒤 종루의 거대 종을 조사하세요.

### Track 3 사용 기술

- React 및 React DOM. MIT. 화면과 UI 상태에 사용. [React 라이선스](https://github.com/facebook/react/blob/main/LICENSE)
- Vite. MIT. 개발 서버와 빌드에 사용. [Vite 라이선스](https://github.com/vitejs/vite/blob/main/LICENSE)
- 타이틀과 서막의 음악·효과음은 브라우저의 Web Audio로 연주합니다. 서막의 대사와 재생 시간은 `src/prologue/director.js`, 음악은 `src/prologue/score.js`에서 조정합니다. 자동 재생이 차단되면 타이틀 배경을 클릭하세요.
- 개발 중 만든 [The Silent Belfry - Opening Theme](https://suno.com/song/83690c5b-db41-4670-b6b7-54e3eef6eebd)는 Suno 무료 플랜의 비상업용 음원입니다. 원본은 `public/assets/audio/bgm_intro.mp3`에 포함했습니다. 현재 타이틀과 서막에서는 Web Audio로 연주한 음악이 재생됩니다.
- 마을 진입 시 탐험곡으로 전환합니다. 탐험·퍼즐·추궁 음악과 효과음은 Web Audio API로 합성합니다. [MDN Web Audio 사용 지침](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices)
- 마을 배경과 인물 그림은 OpenAI의 내장 이미지 생성 도구로 이 프로젝트를 위해 만들었습니다. 게임은 `public/assets/village/`의 PNG를 로컬에서 읽습니다. 지도 좌표와 이동할 수 있는 길은 `src/data/connectedVillage.json`에서 관리합니다.

<details>
<summary>연결 마을 그래픽 생성 프롬프트</summary>

OpenAI imagegen · public/assets/village/west.png

Create a new adjacent WEST map tile for this Victorian pixel art game, landscape 3:2. Use provided screenshots only as style reference. No characters, no UI, no signs, no labels, no floating icons. Top-down front facing RPG like reference, same extremely detailed warm dusk pixel art, scale, full bleed, no horizon. Winding uphill stone paths, cozy vintage stone cottages with glowing windows, wrought iron lamps, lush trees, flower bushes, wooden crates and barrels. On far right edge a brick shop with a striped awning. IMPORTANT for actual player walking: unobstructed horizontal tan cobblestone street across ENTIRE width exactly at mid-height y=49%, exiting right at center. Stairs climbing from center street up to cottages. At bottom a stone harbor quay at 78% height with dark reflective blue water below. Trees framing edges. Do not repeat town center, no clocktower or fountain.

OpenAI imagegen · public/assets/village/east.png

Create a new adjacent EAST map tile for this Victorian pixel art game, landscape 3:2. Use screenshots only as style reference. No characters, no UI, no signs, no labels, no floating icons. Top-down front facing RPG like reference, same extremely detailed warm dusk pixel art, scale, full bleed, no horizon. Far left glass greenhouse iron fence and manor garden, cozy brick townhouses with glowing windows, harbor warehouses and wooden cranes, moored sailing ships along the lower stone canal pier, cobblestone alleys, street lamps and lush garden foliage. IMPORTANT for actual player walking: unobstructed horizontal tan cobblestone street across ENTIRE width at mid-height y=49%, entering left at center. Vertical alley down the center connects street to wide horizontal stone pier along bottom at y=78% height with dark blue water below. Trees framing edges. Do not repeat town center, no clocktower or fountain.

주민 표정 시트 (public/assets/village/expressions.png)

Create a perfectly regular full bleed 6 column by 6 row sprite sheet of 36 original hand pixel art RPG dialogue bust portraits on solid chocolate brown background. Each cell same size square, no gutters, no labels or borders. Show each character from chest up wearing Edwardian period clothes. Each ROW is two characters with three poses each: first 3 columns repeat EXACT same identity with expressions neutral, shocked nervous eyes and open mouth, happy smiling eyes; last 3 columns repeat a second identity in those same three expressions. Row 1 left: old moustached watchman with tan military cap. Row 1 right: dark swept hair clean shaven young clockmaker burgundy shirt apron. Row 2 left: black bob young accountant sage green dress. Row 2 right: bald elderly antique dealer big white moustache brown waistcoat. Row 3 left: woman in blue flower bonnet. Row 3 right: mature woman burgundy dress matching feather hat. Row 4 left: young man cream suit and cream straw hat. Row 4 right: red bearded mechanic goggles on head. Row 5 left: brown hair female traveler in green wide brim hat. Row 5 right: gray bearded old fisherman brown knit cap yellow raincoat. Row 6 left: white hair thin moustache elderly butler in black tuxedo. Row 6 right: curly copper-haired young apprentice with white shirt and suspenders. Strict 6x6, 36 portraits evenly aligned, warm vintage golden lighting, high quality pixel art.

- OpenAI 내장 이미지 생성 도구로 만든 위층 배경과 신규 주민 및 부엉이의 경로는 `public/assets/village/`입니다.
- Three independent original background maps in three equal horizontal strips stacked vertically, full bleed portrait canvas 1024x2304, each strip a 4:3 scene, no borders, top-down three-quarter Edwardian RPG pixel art, detailed vintage brown and gold lamplight, huge empty floor across middle and bottom for walking in EVERY scene, exit at bottom center. Top third: red carpet brick mansion upstairs drawing room, large family portrait at back left, ornate jewel chest on right table. Middle third: music box repair workshop, oak boards, pocket watch workbench left, amber bottles of lubricant right, brass clockwork shelves. Bottom third: midnight bell tower with enormous suspended bronze bell at top center, red moon behind open arches, coils of rope, twilight roofs visible in distance. No characters, no UI, no words.
- A transparent PNG sprite atlas of 10 original full-body characters in crisp warm Edwardian pixel art, 5 equal columns by 2 rows, exactly one figure per cell, generous clear gutters, no overlap or text, standing facing viewer in three-quarter view, expressive faces, chunky chibi RPG proportions. Top row left to right: older moustached antique merchant in brown waistcoat, young woman customer in blue bonnet, elegant burgundy gown lady of manor, visitor in cream suit, muscular ginger clockmaker with goggles and apron. Bottom row left to right: female traveler with backpack in green hat, bearded old fisherman in yellow raincoat, elderly silver haired butler in black tails, young auburn apprentice in rolled sleeves with suspenders, adorable small tawny owl in brown detective cap. Feet aligned within each row. Transparent empty space between every character. Landscape 5:3 sheet.

- **실내와 선착장** — `public/assets/village/destinations.png` · OpenAI 내장 이미지 생성 도구 · 좌표는 `src/data/villageRooms.json`에 저장합니다.
  Create a production game background atlas, 2048x1536 landscape. EXACTLY FOUR equally sized 4:3 panels in a 2x2 grid, hard cuts at exact vertical and horizontal midlines, no borders or gutters. Each panel is an independent full-bleed game environment for an original Edwardian detective RPG. Crisp rich pixel art of an elevated near top-down three-quarter view, warm amber lamplight, finely detailed vintage wood and brick textures, burgundy, dark teal, golden brown, cozy intricate hand-pixelled scenery, like a lavish miniature diorama. NO people, no UI, no text. Crucial gameplay layout for ALL rooms: large open WALKABLE EMPTY FLOOR across the middle 60% width from y=42% all the way down to bottom center exit. All objects and furniture at outer edges. Top left panel: interior of quaint music box and antique shop, charming brass gramophones, shelves of tiny music boxes, ornate glass display cabinets on left and right edges, oak boards and red rug. Top right panel: interior of massive mechanical clock tower, from within, large glowing translucent clock dial, enormous brass cogwheels and chains on far wall, winding staircase on right, iron lever left edge, clear open plank floor. Bottom left panel: opulent red brick manor foyer library, green wallpaper, carved wood library, framed paintings, reading desk and account books on left, velvet armchairs on right, generous open crimson Persian carpet down center. Bottom right panel: a NEW twilight coastal fishing harbor with a distant lighthouse and pastel peach sky at top, sparkling teal ocean with moored boats along sides, broad wooden wharf across middle, wide connected pier from bottom center up to wharf, fishing nets, crates and barrels on edges, seabirds. All four maps equally sized, no dividers, no captions.

- **마을 배경** — Original raster background for a Korean detective adventure game, one entire seamlessly connected walkable village; not derived from any existing game map or visual assets. Use case illustration-story. Wide landscape 1536x1024 or wider. 16-bit deluxe pixel art, very high detail, consistent hard pixel edges, near-orthographic overhead three-quarter view looking north, ALL building fronts face the bottom of the frame. A small Edwardian clockmaking town at dusk with weathered amber sandstone, burgundy and charcoal roofs, mossy muted sage foliage, apricot window light, teal navy harbor water, muted charcoal sepia shadows. Very readable paths contrasted against plants/buildings. No clouds, sky, horizon, top border, or picture frame: fully navigable atlas seen from above, edge-to-edge art. Ground plan: wide connected pale cobblestone lanes at ground level form a cross in the middle, a broad central square around a small circular fountain centered around x=50% y=50%; keep generous open walkable ground to both sides and directly south of fountain. Large unmistakable Victorian clock tower at x=50% y=19%, with an obvious door facing south and broad plaza forecourt directly below it. Low antique shop with awning at x=21% y=38%, reached from central square along westbound lane below its facade; warm brick mansion with bay windows and curving garden fences at x=78% y=35%, reached from central square by eastbound lane below its facade. At bottom x=52% y=83% the cobblestone lane connects to a small decorated wood harbor pier and warehouse quay on dark water, with crates and moored boats further south and off both sides of dock. Small cottages and trees at the outer top corners; preserve open paths between and below these four anchors. Texture and structural detail like variegated overlapping hand-placed roof tiles, chimney stonework, curved awning, ivy, fallen leaves, crooked fences, arched windows, uneven brick, steps and custom ironwork. No characters, no lettering, no interface, no labels, no game logos. Slightly luminous warm welcoming ground even at dusk; don't make it black. This is a production level environment background. Composition prioritizes believable walkways on ONE physically connected plane, no inset sections.
- **탐정 기본 자세** — Use case illustration-story. Production-ready raster cutout, transparency REQUIRED. Draw ONE full body character for an original Edwardian clocktown detective adventure game: young adult Korean male detective with a dashing muted teal coat, brown flat cap, copper scarf, leather satchel across his chest, dark trousers, small boots. He stands looking toward camera, viewed from raised three-quarter bird's eye camera like a 16-bit top-down RPG, head and front of body clearly legible, human head eyes hair torso arms and two separate legs, feet on same baseline. Hard-edge hand-placed pixel clusters, bright readable warm face and teal coat, natural compact game-sprite proportions. Bold distinct silhouette, restrained outlines, solid small palette, no dithering near alpha edge. Character fills square frame with a small margin, centered single figure. No floor, no shadow cast on background, no outline bubble, no captions or lettering, no other imagery. Genuine transparent background. Completely original design.
- **주민 3명** — Use case illustration-story. Production raster sprite sheet for an original Edwardian Korean detective RPG. Output transparent alpha background. One horizontal row of exactly THREE isolated FULL BODY small human game sprites, with generous equal blank spacing, same simulated game scale, each centered at x=17%, 50%, 83%, feet aligned on same baseline, no overlap. Left: round-faced older male night watchman with moustache, tan peaked officer cap with badge, ochre and dark brown uniform. Center: lean tall adult Asian male horologist, short dark side-parted hair, maroon shirt and grey leather workshop apron, sleeves rolled. Right: adult Asian woman accountant, black bob haircut, cranberry neck tie, long warm sage dress and small brown ledger held at her chest. Draw each from raised three-quarter bird's-eye angle, facing front, compact retro 16-bit proportions, eye details, distinct silhouettes, limbs, hard-edged chunky colored pixel clusters with dark outlines and the same muted antique autumn and warm dusk palette. Designed for small-scale downsampling to about 40 px tall on-screen. No other sprites, no items off-body, no tiles, no floor, no letters or logos, no borders, no drop shadows. Transparent background across all empty gaps. Landscape aspect ratio approximately 3:1. Original characters.
- **이동 동작** — Using the attached original detective character as exact identity and palette reference, make a transparent gameplay walking sprite sheet. Preserve his teal knee-length coat, small brown flat cap, copper scarf and leather satchel. A clean 3 columns by 2 rows cell grid, no grid lines, six full body isolated sprites with ample surrounding alpha, equal scale. Column one faces DOWN toward camera at slight overhead angle; column two faces EAST in a true side profile; column three faces UP away from camera, with the back of head clearly visible and NO face. Top row shows left leg and opposite arm swinging forward, bottom row right leg and opposite arm forward. Natural two alternating walk poses. Center each figure on its cell, all boots aligned to the same baseline per row, leave wide transparent gutters. Each cell portrait proportion. High-quality crisp hard-edged hand-pixel art with a chunky vintage adventures visual grammar. No objects outside character, no words, no frame, no floor, no drawn shadow and true alpha transparency.

</details>

## 실행

PowerShell에서 프로젝트 폴더를 열고 아래 명령을 실행하세요.

```powershell
npm.cmd run puzzles
npm.cmd run validate
npm.cmd run start:legacy
```

- [수사 샌드박스](http://127.0.0.1:5173/sandbox/)의 **사건 진행**에서 메인 퍼즐을 풀어 증거를 확보하고 사람을 추궁합니다. **퍼즐 검수**에서는 메인 12개·의뢰 15개와 날짜별 챌린지를 바로 고를 수 있습니다.
- 프로젝트의 Vite 의존성이 설치되어 있다면 `npm.cmd start`로도 같은 샌드박스 주소를 열 수 있습니다.
- 첫 사건에서는 `봉투를 내린 곳`을 푼 뒤 하진에게 당시 행적을 묻고, 도윤에게 확보한 증거를 제시해 보세요. 수첩에 다음 탐문 대상이 표시됩니다.
- 터미널에서는 `npm.cmd run sandbox:cli`를 실행하고 `list`, `talk hajin 17시 55분에 어디 있었나요?`를 입력할 수 있습니다. 그림이 필요한 문제는 웹 샌드박스에서 도식과 함께 확인하세요.
- 사건 진행과 퍼즐 검수는 별도 기록입니다. 기록은 실행 중인 서버의 메모리에 있으며, 브라우저를 새로고침하면 새 세션으로 시작합니다.

## 선택 사항 · OpenAI 연결

기본값은 로컬 응답입니다. 연결할 때만 `.env.example`을 보고 프로젝트에 `.env`를 만든 뒤 `OPENAI_API_KEYS`에 권한이 있는 키를 쉼표로 구분해 넣고, `OPENAI_MODEL`에 계정이 사용할 수 있는 Structured Outputs 지원 모델을 지정하세요. 서버를 재시작하고 샌드박스의 **이 질문에 OpenAI 사용**을 선택하면 해당 요청에 한해 연결됩니다.

키는 서버에서만 읽습니다. 여러 키는 애플리케이션 공통 분당·일일 예산을 공유하고, 429를 받은 요청은 다른 키로 재시도하지 않습니다. 공급자의 실제 한도와 비용은 계정 설정에 따릅니다. 모델은 질문과 인물 설정을 참고해 허용된 답변 후보를 고릅니다. 증거 지급, 알리바이 번복과 퍼즐 개방은 서버 규칙으로 결정합니다. 네트워크 실패, 잘못된 응답, 예산 소진 시 로컬 응답으로 이어집니다.

## 데이터와 출처

- `src/data/npcs.json`의 주민 10명은 `worldMap.json`의 구역 키를 공유합니다. 사건, 추궁과 판정 조건은 `scenario.json`, `npcs.json`, `puzzles.json`에 나뉩니다.
- `scripts/puzzle_factory.js`는 검수용 고정 퍼즐을 재생성합니다. `server/dailyPuzzle.js`는 UTC 날짜로 다섯 유형 중 하나와 등장 장소·기호·보기 순서를 정합니다.
- Project Gutenberg의 [The Canterbury Puzzles](https://www.gutenberg.org/ebooks/27635)와 [Amusements in Mathematics](https://www.gutenberg.org/ebooks/16713)는 미국 공개 도메인으로 표기된 참고 목록입니다. 생성 데이터에는 원문이나 그림을 포함하지 않습니다. 퍼즐 지문과 SVG 도식은 이 프로젝트에서 작성했습니다.
- OpenAI 연동은 [Structured Outputs 공식 문서](https://developers.openai.com/api/docs/guides/structured-outputs)를 참고했습니다. 서버의 대화 처리는 Node.js 기본 기능을 씁니다.
- [Three.js](https://github.com/mrdoob/three.js/tree/r180) 0.180.0 (MIT) 및 기본 애드온을 탐험 화면의 WebGL 렌더링, 조명, 그림자, 후처리에 사용합니다. 저작권 및 라이선스는 `public/three-LICENSE.txt`에 있습니다.

검증기는 데이터 참조와 두 사건의 진행 가능성을 실제 서버 규칙으로 실행합니다. 퍼즐 문장과 정답의 의미상 타당성, 난이도와 재미는 검수 화면에서 확인합니다.
