[README.md](https://github.com/user-attachments/files/36550460/README.md)# Extract Zero (v295, 파일 분할판)

`index.html` 을 열면 실행됩니다. GitHub Pages 에 그대로 올리면 됩니다 (빌드 단계 없음).

| 파일 | 내용 |
|---|---|
| `index.html` | 화면 구조(HTML)만 |
| `css/style.css` | 모든 스타일 |
| `js/compat.js`, `js/error-hud.js` | 구형 브라우저 호환 · 오류 표시 |
| `js/firebase-auth.js` | 로그인 · 클라우드 저장 · 친구·우편 (Firebase) |
| `js/game-01.js` ~ `js/game-09.js` | 게임 본체 (순서대로 로드 — 순서를 바꾸지 마세요) |
| `js/multiplayer.js` | 멀티플레이 1단계 (방·시작) |
| `js/update-check.js` | 새 버전 안내 |
| `tools/bundle.py` | 예전처럼 파일 하나로 합치기 (`python3 tools/bundle.py`) |

`game-NN.js` 는 원래 하나의 큰 함수였던 게임 본체를 문장 경계에서 잘라 놓은 것이라 전부 같은 전역 공간을 공유합니다.
각 파일 첫 줄의 `'use strict';` 와 `index.html` 의 `<script>` 순서를 유지해야 합니다.

