# 말하지 않은 마을 · 아트 작업실

메인 게임과 별도로 실행하는 지도·일러스트 프리뷰입니다.

## 실행

Node.js 22.12 이상과 npm이 필요합니다. Windows PowerShell에서는 아래 명령을 사용합니다.

```powershell
cd art-studio
npm.cmd install
npm.cmd start
```

터미널에 표시된 로컬 주소를 열면 중앙 광장에서 시작합니다. 방향키나 WASD로 걷거나 바닥과 출구 표지판을 클릭하세요. 주민이나 소품 가까이에 나타나는 말풍선을 보고 E를 누르면 프리뷰가 열립니다. **최상층 열기**를 체크한 뒤 시계탑 거리 북쪽 계단을 지나면 최상층에 도착합니다. **일러스트 갤러리**에서 주민의 기본·동요 표정을 바꿔 볼 수 있습니다.

## 에셋 생성

```powershell
npm.cmd run art -- --offline
npm.cmd run art
```

첫 명령은 네트워크 없이 SVG 배경 6장, 투명 SVG 초상화 16장, 필드 지도 6장, 소품·타일 8종을 재생성합니다. 두 번째 명령은 현재 프로세스 또는 작업실의 `.env`에 있는 `OPENAI_API_KEY`로 이미지를 요청합니다. 생성된 PNG는 다시 사용하고, `--force-png`를 붙이면 새로 요청합니다. 키나 요청이 실패하면 SVG를 사용합니다. 시계탑을 포함한 6개 필드는 좌표와 그림을 맞추기 위해 SVG로 유지합니다.

- OpenAI 이미지 생성 기본 모델은 `gpt-image-2.6-sunburst`입니다. `OPENAI_IMAGE_MODEL`로 투명 출력과 사용자 지정 크기를 지원하는 모델을 선택할 수 있습니다.
- 배경 PNG는 1536×864입니다. 초상화는 처음부터 투명 배경으로 요청하고, 동요 표정은 기본 표정 PNG를 참조 이미지로 편집합니다.
- `public/assets/manifest.json`은 갤러리에서 사용할 경로를 기록합니다. 지도 배치를 바꾼 뒤에는 생성 명령을 다시 실행하세요.
- API 키는 생성 스크립트에서만 읽습니다. 프리뷰 실행과 빌드 결과는 에셋 파일을 사용합니다.

## 메인 게임 연동

React 프로젝트에 `src/components/map/`, `src/data/mapLayout.json`, `src/data/characters.json`, `src/styles/theme.css`, `public/assets/`를 함께 복사합니다. 테마 CSS를 한 번 불러오고 지도를 아래처럼 렌더링합니다. Vite 이외 환경으로 가져갈 경우 기본 에셋 경로의 `import.meta.env.BASE_URL`을 해당 빌드 도구에 맞게 지정합니다.

```jsx
<WorldMapViewer
  assetBase="/assets/"
  unlockedZones={atticUnlocked ? ['attic'] : []}
  onInteractNPC={openConversation}
  onInspectObject={openInspection}
  onZoneChange={recordZone}
/>
```

각 콜백은 해당 구역·주민·소품의 ID 문자열 하나를 받습니다. `onZoneChange`는 출구를 통과해 인접 구역에 도착했을 때 호출됩니다. 잠금 상태는 메인 게임이 `unlockedZones`로 전달합니다. 세 콜백은 선택 사항입니다.

## 검증과 출처

- `npm.cmd run check`는 지도 연결, 이동 경로, 에셋 파일과 빌드를 확인합니다.
- React, React DOM. MIT. 컴포넌트와 브라우저 렌더링에 사용. [React](https://github.com/facebook/react/blob/main/LICENSE)
- Vite. MIT. 개발 서버와 빌드에 사용. [Vite](https://github.com/vitejs/vite/blob/main/LICENSE)
- OpenAI Images API. 배경과 초상화 생성에 선택적으로 사용. [이미지 생성 문서](https://developers.openai.com/api/docs/guides/image-generation) · [OpenAI 이용약관](https://openai.com/policies/terms-of-use/)
- SVG와 테마는 이 작업실에 구현된 원본입니다. 글꼴은 설치된 글꼴을 순서대로 사용합니다.
