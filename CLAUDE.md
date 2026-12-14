# 빨드 AI 저장소 — Claude 작업 규칙

사용자는 한국어를 써요. 답변은 자연스러운 존댓말 한국어로 간결하게. (빨드 "다능체"는 앱 속 캐릭터 말투일 뿐이에요.)

## 버전 (자동으로 올라가요)
- 앱 버전은 `src/version.js` 의 `APP_VERSION` 하나가 원본이에요 (화면의 v1.x.x 배지·캐시 갱신 `?v=` 도 여기서 나와요).
- **수정할 때마다 올려요**: 커밋하면 `.githooks/pre-commit` 이 patch 를 자동으로 올려요. (훅은 `npm install` 시 `prepare` 로 켜져요. 안 켜졌으면 `git config core.hooksPath .githooks`)
- 큰 변경은 직접: `npm run bump:minor` / `npm run bump:major`, 특정 버전으로 바로: `node scripts/bump.mjs 1.2.0`. (이미 올린 커밋은 훅이 또 올리지 않아요.)
- 오픈 기념 라벨 "v1.0.0 정식 오픈"은 `src/config.js` 의 `LAUNCH_VERSION` 으로 코드에 고정돼 있어 앱 버전과 별개예요.

## 브랜치 · 배포
- 작업 브랜치 `claude/admiring-franklin-bemiyx` → PR → `main` 머지가 배포 흐름이에요 (Cloudflare 자동 배포).
- `wrangler.toml` 의 `workers_dev=false`, `preview_urls=false`, `bbald-origin.ramalok.kr` 라우트는 되돌리지 않아요. 비밀값(`BBALD_PROXY_SECRET` 등)은 코드에 넣지 않아요.

## 확인
- `npm test` (모의 서버 회귀 테스트) 통과 후 커밋.
