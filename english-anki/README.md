# EchoDeck — 아이폰용 Anki 스타일 영어 SRS 암기 앱 (PWA)

과학적 간격 반복(SM-2 SRS), 예문·뉘앙스 중심 암기, 미국식 원어민 음성(TTS), 발음기호(IPA) 교정, 텅 트위스터, ChatGPT 프롬프트, 대량 가져오기 및 Google Drive용 JSON 백업을 하나의 무설치 PWA 앱으로 통합했습니다.

---

## 📱 아이폰에서 진짜 앱처럼 설치·실행하는 방법

아이폰에서 홈 화면 앱(PWA)으로 설치하려면 **HTTPS 주소**로 한 번 접속해야 합니다. 별도 빌드(`npm build`)가 필요 없는 순수 정적 파일이므로 아래 두 가지 중 편한 방법으로 1분 만에 배포할 수 있습니다.

### 방법 1: 기존 GitHub Pages(`jhlee0619.github.io`)에 올리기 (추천)
1. 이 `english-anki` 폴더 전체를 `jhlee0619.github.io` 리포지토리 안에 복사하고 푸시합니다.
2. 아이폰 **Safari**에서 `https://jhlee0619.github.io/english-anki/` 에 접속합니다.
3. Safari 하단 **공유(□↑)** 버튼 → **홈 화면에 추가** → **추가**를 누릅니다.
4. 홈 화면에 생성된 **EchoDeck** 아이콘으로 실행하면 상단 주소창 없는 네이티브 앱 화면으로 동작하며, **비행기 모드/지하철에서도 오프라인 실행**됩니다.

### 방법 2: Netlify Drop으로 10초 만에 HTTPS 링크 만들기
1. PC 브라우저에서 https://app.netlify.com/drop 을 엽니다.
2. 이 `english-anki` 폴더 전체를 드래그 앤 드롭합니다.
3. 생성된 `https://...netlify.app` 주소를 아이폰 Safari로 열어 **공유 → 홈 화면에 추가**하면 끝!

### PC에서 바로 실행하기
- 폴더 내 `index.html`을 크롬/엣지/사파리에서 바로 더블클릭해 열면 별도 서버 없이 즉시 작동합니다.

---

## ✨ 포함된 전체 기능 (10가지)
1. **확장형 카드 구조:** 영단어 + 미국식 발음기호(IPA) + 품사 + 뜻 + 실전 예문(영/한) + 뉘앙스 메모 + 발음 태그
2. **SM-2 간격 반복 알고리즘(SRS):** `다시 / 어려움 / 알맞음 / 쉬움` 4단계 평가, 다음 복습 간격 실시간 미리보기, 방금 평가 되돌리기(`Undo`)
3. **복습 폭탄 방지 일일 큐:** 하루 신규 단어 한도·최대 복습 한도 설정 및 덱별/통합 학습
4. **인출 연습(Active Recall) UX:** 터치/탭 및 키보드 단축키(`Space` 정답 확인, `1~4` 평가, `R` 음성 다시 듣기, `Z` 되돌리기)
5. **미국식 TTS 원어민 발음:** 단어 듣기 + 예문 전체 듣기 + 속도 조절(`0.7x` / `0.85x` / `1.0x`) + 자동 재생 옵션
6. **발음기호(IPA) 14종 & 텅 트위스터 12종 + ChatGPT 프롬프트 4종:** 혀·입 모양 가이드, 연속 듣기, 일일 텅 트위스터 완료 기록, 변수 자동 치환 프롬프트 복사
7. **고빈도 샘플 덱 45장 기본 탑재 + CSV/TSV/ChatGPT 대량 가져오기:** ChatGPT 출력을 붙여넣기만 하면 중복 검사 후 카드로 일괄 등록
8. **대시보드 & 통계:** 일일 목표 달성률, 연속 학습일(Streak), 정답률, 카드 숙련도 분포 바, 최근 12주(84일) 학습 잔디 히트맵
9. **자동 저장 + JSON/CSV 백업·복원:** 아이폰에서는 `JSON 전체 백업` 시 iOS 공유 시트가 열려 **Google Drive 앱**이나 **파일 앱**에 바로 백업 가능
10. **iOS 네이티브급 반응형 UI & 다크 모드 & 오프라인 PWA:** Safe-Area(노치/다이내믹 아일랜드) 대응, Service Worker 오프라인 캐시

---

## 🔊 원어민 고품질 TTS (Kokoro-FastAPI · 무료 원어민 MP3 · 로컬 Kokoro-82M)

앱 자체는 GitHub Pages(`https://jhlee0619.github.io/english-anki/`)를 그대로 사용하고, 필요할 때만 서버에 **Kokoro-FastAPI**를 띄워 연결하면 로그인 없이 아이폰에서도 초고품질 원어민 음성을 쓸 수 있습니다.

1. **기본(무료 · 설정 불필요):** 영단어는 Free Dictionary API에서 **실제 미국인 원어민 녹음 MP3**를 자동 재생하고 기기(IndexedDB)에 캐싱합니다.
2. **PC 로컬 Kokoro-82M (무료 · 서버 불필요):** `[설정 → PC에서 브라우저 로컬 Kokoro-82M 사용]`을 켜면 Chrome/Edge 브라우저 안에서 Kokoro-82M 모델을 직접 실행합니다.
3. **아이폰 + PC 공용 Kokoro-FastAPI 서버 연결 (최강 추천):**
   ```bash
   # NVIDIA GPU 서버
   docker run -d --name kokoro --gpus all -p 8880:8880 --restart unless-stopped ghcr.io/remsky/kokoro-fastapi-gpu:latest

   # CPU 전용 서버
   docker run -d --name kokoro -p 8880:8880 --restart unless-stopped ghcr.io/remsky/kokoro-fastapi-cpu:latest
   ```
   Cloudflare Tunnel(`cloudflared tunnel --url http://localhost:8880`)이나 Tailscale Funnel로 HTTPS 주소를 만든 뒤 앱 `[설정 → Kokoro 서버 URL]`에 입력하면 됩니다. 한 번 생성한 오디오는 아이폰 IndexedDB에 자동 저장되어 오프라인에서도 재사용됩니다.

---

## 📁 파일 구성
- `index.html` — 앱 메인 화면 및 iOS PWA 메타태그
- `styles.css` — 라이트/다크 모드 및 iOS Safe-Area 반응형 스타일
- `srs.js` — SM-2 간격 반복(SRS) 스케줄링 엔진
- `tts.js` — Kokoro-FastAPI / 로컬 kokoro-js / 무료 원어민 사전 MP3 / IndexedDB 오디오 캐시 엔진
- `data.js` — 고빈도 기본 덱 45장, 미국식 IPA 14종, 텅 트위스터 12종, ChatGPT 프롬프트 4종
- `app.js` — 상태 관리, 대량 파서, 히트맵, iOS 공유 백업 등 앱 컨트롤러
- `manifest.json` / `sw.js` — PWA 매니페스트 및 오프라인 Service Worker
- `icons/` — 아이폰 홈 화면용 앱 아이콘(`apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `icon.svg`)
