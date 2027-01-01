# 🛡️ 장지석 · EHS 안전관리 포트폴리오 (`safety-portfolio`)

산업안전보건법 제36조 서식 기반 **위험성평가 5단계 & PDCA 대장**, 한·영·베 **3개 국어 안전 브리핑 & 디지털 작업허가(PTW)**, **3D 시나리오 시뮬레이션 & TBM 5분 안전교육 일지**를 하나의 포트폴리오 사이트로 통합했습니다.

- 배포 예정 주소: `https://jiseok8250.github.io/safety-portfolio/`
- 작성자: **장지석** — 서경대학교 나노화학생명공학과 졸업예정 · 산업안전기사 · 위험물산업기사
- 문의: [wkdwltjr4@gmail.com](mailto:wkdwltjr4@gmail.com) · [github.com/jiseok8250](https://github.com/jiseok8250)

> **정직한 면책 안내** — 본 포트폴리오의 데이터·시나리오·영상은 취업 포트폴리오 시연용 가상 자료이며, 실제 기관·학교의 공식 안전 기록이 아닙니다. 실시간 CCTV 관제·AI 영상 분석은 구현되어 있지 않으며, 3D 화면은 미리 정의된 가상 시나리오를 재생하는 시뮬레이션입니다. 모든 데이터는 방문자의 브라우저(`localStorage`)에만 저장됩니다.

---

## 사이트 구성

```
safety-portfolio/
├── index.html              # 메인 랜딩 — 장지석 EHS·안전관리 포트폴리오
├── safenet/index.html      # ① SafeNet — 공간 기반 위험성평가 5단계 & PDCA 대장
├── safepass/index.html     # ② SafePass — 3개 국어 안전 브리핑 & 디지털 작업허가(PTW) QR
├── vision/index.html       # ③ Vision 3D — 3D 시나리오 시뮬레이션 & TBM 5분 안전교육 일지
├── assets/
│   ├── base.css            # 공통 디자인 시스템 (deep navy/slate + emerald/amber)
│   ├── favicon.svg
│   ├── og-image.png        # 1200×630 링크 미리보기 이미지
│   └── vendor/
│       ├── three.min.js    # three.js r128 (자체 호스팅)
│       └── qrcode.min.js   # qrcodejs 1.0.0 (자체 호스팅)
├── .nojekyll               # GitHub Pages Jekyll 처리 생략
└── README.md
```

공통 사항
- 상단 프로젝트 내비게이션(홈 · SafeNet · SafePass · Vision 3D)과 공통 푸터(작성자 · GitHub · 이메일 · 면책 문구)를 모든 페이지에 적용
- `title` / `meta description` / OG / Twitter 카드 / canonical / favicon 적용
- Pretendard 웹폰트 CDN 사용, Tailwind Play CDN·Google Sites 껍데기·Netlify 배지 제거
- 외부 전송 없음 — 서버·API 키 없이 정적 파일만으로 동작
- 공개 웹에 전화번호·생년월일·주소·주민번호 등 민감 정보를 넣지 않음

---

## ① SafeNet — 공간 기반 위험성평가 5단계 & PDCA 대장 (`safenet/`)

서경대학교 정릉 캠퍼스 **13개 구역** 공간 안전 맵, 실제 사고·아차사고 KPI, 고용노동부 「새로운 위험성평가 안내서」 표준 **5단계 위자드**(빈도·강도법 5×4, 3단계 판단법, 체크리스트법), **공학적→관리적→개인보호구 3순위 감소대책**, PDCA 추적 대장, **산안법 제36조 서식 기반 위험성평가표** 출력을 제공합니다.

### 기존 사이트(진단 리포트)에서 고친 문제
- **날짜 하드코딩 제거** — 위자드 요약 작성일·위험성평가표 실시일자·기본 완료기한(+14일)·차트 최근 6개월 라벨을 `new Date()` 기준으로 동적 생성 (`2026-11-29` 등 고정 날짜 제거)
- **인쇄·PDF 모달 상단 잘림 수정** — 오버레이가 스크롤되는 `align-items:flex-start` + `overflow-y:auto` 구조로 바꾸고 모달 헤더를 `position:sticky`로 고정해 어떤 창 높이에서도 [인쇄 / PDF로 저장] 버튼에 접근 가능
- **초기 샘플 데이터 복원 전 확인창** — 추가·수정한 평가가 삭제됨을 알리는 `confirm()` 추가
- **첫 페인트 0건/0% 깜빡임 제거** — `window.onload` 지연 렌더를 즉시 렌더로 바꾸고, 초기 HTML은 `—` 플레이스홀더로 시작
- **표현 완화** — "공식 위험성평가표" → **"산안법 제36조 서식 기반 위험성평가표"**, 출력물 푸터에 시연용 가상 데이터 고지
- **JSON/CSV 내보내기·불러오기** — 전체 데이터 JSON, 대장 CSV(한글 Excel 호환 BOM) 내보내기, JSON(전체 복원)·CSV(대장 행 추가) 불러오기 + 형식 검증·오류 토스트
- **모바일 카드 레이아웃** — 좁은 화면에서는 8열 표 대신 카드형 대장으로 표시
- **Google Sites 껍데기·Tailwind CDN 제거** — 독립 페이지 + 자체 CSS
- **추가 개선** — 차트가 "캠퍼스 전체 샘플 추이"임을 명시, 동적 HTML 전반에 HTML 이스케이프 적용, `localStorage` 데이터 형식 검증(`sku_safenet_clean_v4`), 모달 배경 클릭·ESC 닫기, 접근성 라벨

---

## ② SafePass — 한·영·베 3개 국어 안전 브리핑 & 디지털 작업허가(PTW) (`safepass/`)

6개 작업구역(화학·연구실, 건설·토목, 제조·설비 LOTO, 물류·지게차, 밀폐공간, 화기·전기)을 **한국어·영어·베트남어**로 브리핑하고, 필수 보호구·안전조치 3종 확인 → 작업자 서명 → PTW 발급 → QR 공유까지 이어지는 현장 안전 브리핑 도구입니다.

### 기존 사이트(진단 리포트)에서 고친 문제
- **언어 전환 버그 수정** — PASS 승인 메시지, 발급 결과 카드, 작업허가서 모달, 최근 발급 기록, **문서 타이틀(`document.title`)·`<html lang>`** 까지 KO/EN/VI 전환이 즉시 반영
- **작업자 서명 누락 해결** — HTML5 Canvas 포인터 이벤트 기반 **실제 서명 패드**(터치·마우스, 지우기, 서명 전 발급 버튼 잠금)
- **진짜 PTW 발급** — 발급번호 `PTW-YYYYMMDD-XXXX`(당일 순번), 발급 시각, **유효기한 8시간**, 승인자(안전관리자), 서명 이미지 저장
- **최근 발급 기록** — `localStorage`(`safepass_ptw_log_v1`, 최대 10건)에 저장, 유효/만료 상태 표시, 허가서 다시 보기, 기록 지우기(확인창)
- **인쇄 가능한 작업허가서(A4)** — 서명 이미지·3종 확인 항목·승인자란이 포함된 작업허가서 슬립 + 인쇄 전용 CSS, scroll-safe 모달
- **면책 문구·작성자/연락처 푸터·meta/OG 태그 추가**
- **`?zone=` QR 딥링크 정리** — `history.replaceState`로 주소를 `?zone=` 형식으로 유지, 자체 호스팅 `qrcodejs`로 QR 생성(실패 시에만 대체 API)
- **무거운 24MB 영상 자동 로드 제거** — 구역별 **경량 SVG 안전 브리핑 다이어그램**과 핵심 기준치 칩으로 대체. 기존 AI 생성 영상은 자동 재생·호스팅하지 않고, 원문 링크(외부 Netlify 호스팅)를 클릭했을 때만 새 창에서 열리도록 안내
- **"3D" 오표기 정리** — "SafePass — 3개 국어 현장 안전 브리핑 & 디지털 작업허가(PTW)"로 통일, Netlify 배지 제거
- **추가 개선** — 링크 복사 실패 시 폴백, 모달 배경 클릭·ESC 닫기, 접근성 속성

---

## ③ Vision 3D — 3D 시나리오 시뮬레이션 & TBM 5분 안전교육 일지 (`vision/`)

은주관 실험실·스콘 스퀘어·폭풍의 언덕·유담관 회차로 4개 취약구역을 three.js 3D 공간으로 구성한 **가상 시나리오 시뮬레이션**과, 포착 장면 스냅샷을 담는 **TBM 5분 안전교육 일지(시연용)**를 제공합니다.

### 기존 사이트(진단 리포트)에서 고친 문제
- **과장 표현 제거** — "실시간 3D AI 관제 가동 중" → **"3D 시나리오 시뮬레이션"**, "AI가 미리 잡아낸" → "미리 정의된 가상 시나리오", "위험 판단 97%" → "시나리오 위험도 97%", "평균 대응 시간 18초" → "시나리오상 대응 시간(가상 설정값)"으로 표기. 상단 배너·푸터·인쇄물에 가상 자료 고지
- **문서 제목·브랜드 통일** — `SafeNet Vision 3D — 3D 안전 시나리오 시뮬레이션 & TBM 5분 안전교육 일지`, 문서 내 "공식 기록" 문구 삭제
- **날짜 동적화** — TBM 일지 일자를 `new Date()` 기준 오늘 날짜로 출력, 알림 시각도 현재 시각 기준 `-3/-6/-9/-12분`으로 생성해 헤더 시계·"오늘"과 일치
- **미리보기와 기록 분리** — 하단 토글은 **"안전 개선 상태 미리보기(보기 전용)"** 로, 조치 완료·KPI는 우측 알림 카드의 **"조치 완료 기록"** 버튼(상태 변경)으로만 이뤄지도록 분리
- **상태 저장** — 조치 완료 기록을 `localStorage`(`safenet_vision_v2`)에 저장·복원(기록 되돌리기는 확인창), 미리보기 상태는 저장하지 않음
- **초기 화면 개선** — 샘플 초기 상태(1/4 조치 완료 기록)에서 시작해 0% 빈 대시보드 인상 제거, "샘플 초기 상태" 안내
- **TBM 일지 정리** — "작업 전 5분 안전교육 (TBM) 일지 (시연용)", scroll-safe 모달 + sticky 헤더, 인쇄 CSS, 하단 면책 문구, 3D 스냅샷 포함
- **three.js 자체 호스팅** — CDN 의존 제거(`assets/vendor/three.min.js`), WebGL 미지원 환경 폴백 메시지
- **모바일 대응** — 4개 구역 카드 2열, 쿼드뷰/단일뷰, HUD 반응형, 세로 스크롤 개선

---

## ④ Cleanroom Lab 3D — 반도체 클린룸 · 화학 분석실 3D 디지털 트윈 (`lab3d/`)

반도체 클린룸과 화학 분석 실험실을 한 공간(12m × 9m)에 통합해 Three.js 8단계 고도화(색 상자 → 디테일 모델링 → 클린룸 타일·배관 → PBR 재질 → 에폭시 바닥 평면 반사 → 발광 경고등·유도등 → 기류/누출/소화 입자 → ACES 색보정 + MSDS 점검 카드)로 구현한 3D 디지털 트윈입니다.

- 9개 핵심 설비(화학 흄후드, 스테인리스 시약장, 특수가스 캐비닛 2연식, 가스 감지기, XRF 분석대, 클린벤치, PPE/MSDS 스테이션, 비상 샤워기·세안기, 소화기·비상구)
- 3종 입자 시뮬레이션(정상 배기 기류, 특수가스 누출 경보, 화재·소화기 분사) 및 1단계 블록아웃 ↔ 8단계 완성 비교 모드
- 설비별 적용 법규 · MSDS 주의사항 · 일상 점검 체크리스트(36항목 `localStorage` 저장)

---

## 메인 랜딩 (`index.html`)

- 히어로: **장지석** · 서경대학교 나노화학생명공학과 졸업예정 · 산업안전기사 · 위험물산업기사 · 목표 직무(반도체·연구실 안전관리 / SHE)
- **검증된 사실만 사용한 핵심 이력**: 한국인터텍테스팅서비스(주) 무기팀 근로(2026.06.22–08.21) · 국가기술자격 2종 · 안전관리 웹·3D 도구 4종
- 프로젝트 4종 카드 → `safenet/`, `safepass/`, `vision/`, `lab3d/`
- 법령·직무 역량(산업안전보건법 제36조·기준규칙, 위험물안전관리법, 연구실안전법, 화학물질관리법·MSDS/GHS, XRF 시료 분석·장비 점검, Python·웹 프로토타이핑)
- 실무 경험·자격·학력, 연락처(GitHub·이메일)

---

## 로컬에서 확인하기

```bash
cd safety-portfolio

# 정적 서버 (권장 — localStorage·QR 딥링크가 정상 동작)
python3 -m http.server 8000
# 브라우저에서 http://localhost:8000/ 접속

# 또는 VS Code Live Server 등 정적 서버 사용
```

> `file://`로 직접 열어도 화면은 동작하지만, 일부 브라우저에서 `localStorage`·클립보드·QR 링크가 제한될 수 있으므로 로컬 서버 사용을 권장합니다.

### 브라우저 데이터 초기화가 필요할 때
- SafeNet: 화면 상단 **초기 샘플 데이터 복원** 버튼(확인창) 또는 개발자도구에서 `sku_safenet_clean_v4` 삭제
- SafePass: 최근 발급 기록의 **기록 지우기** 또는 `safepass_ptw_log_v1` 삭제
- Vision 3D: **기록 되돌리기** 또는 `safenet_vision_v2` 삭제

---

## GitHub Pages 배포 방법 (`jiseok8250/safety-portfolio`)

### 1) 저장소 만들기 & 첫 푸시

저장소가 아직 없다면 아래 중 하나를 선택합니다.

**방법 A — GitHub CLI (`gh` 로그인 상태)**
```bash
cd safety-portfolio
git init -b main
git add .
git commit -m "feat: 장지석 EHS 안전관리 포트폴리오 (SafeNet · SafePass · Vision 3D)"
gh repo create jiseok8250/safety-portfolio --public --source=. --remote=origin --push
```

**방법 B — GitHub 웹에서 빈 저장소 생성 후 푸시**
1. https://github.com/new 에서 Repository name `safety-portfolio`, Public 선택, README/라이선스 추가 없이 **Create repository**
2. 터미널에서:
```bash
cd safety-portfolio
git init -b main
git add .
git commit -m "feat: 장지석 EHS 안전관리 포트폴리오 (SafeNet · SafePass · Vision 3D)"
git remote add origin https://github.com/jiseok8250/safety-portfolio.git
git push -u origin main
```

### 2) GitHub Pages 켜기
1. 저장소 → **Settings** → 왼쪽 **Pages**
2. **Build and deployment** → **Source**: `Deploy from a branch`
3. **Branch**: `main` / `/(root)` → **Save**
4. 1~2분 뒤 배포 완료 → **`https://jiseok8250.github.io/safety-portfolio/`**
   - SafeNet: `https://jiseok8250.github.io/safety-portfolio/safenet/`
   - SafePass: `https://jiseok8250.github.io/safety-portfolio/safepass/`
   - Vision 3D: `https://jiseok8250.github.io/safety-portfolio/vision/`

### 3) 배포 후 확인
- 메인·3개 프로젝트 페이지와 `assets/` 리소스가 모두 200으로 열리는지 확인
- SafePass에서 구역별 **QR 코드**를 스캔했을 때 `?zone=화학id` 주소로 모바일에서 해당 구역이 열리는지 확인 (예: `.../safepass/?zone=chemical`)
- 이력서·자기소개서·지원서의 기존 링크 3개(Google Sites 2개, Netlify 1개)를 위 주소로 교체
- (선택) 기존 Google Sites 2곳에는 새 사이트로 이동 안내를 남기고, Netlify 프로젝트는 정리

### 참고 — 기존 링크와의 관계
| 기존 자산 | 변경 후 |
|---|---|
| Google Sites `sku-safenet-jjs` | `safenet/` (새 사이트로 통합·업그레이드) |
| Google Sites `sku-safenet-ai-jjs` | `vision/` (정직한 시뮬레이션 프레이밍으로 통합) |
| Netlify `safepass-jjs` | `safepass/` (GitHub Pages로 이전, 기존 영상은 링크로만 참조) |

---

## 기술 스택

- **HTML5 / CSS3 / Vanilla JavaScript** — 빌드 도구·프레임워크 없음(GitHub Pages 정적 호스팅에 바로 적합)
- **three.js r128** (WebGL 3D 시나리오), **qrcodejs 1.0.0** (구역별 QR) — `assets/vendor/`에 자체 호스팅
- **Pretendard** 웹폰트 (jsDelivr CDN)
- **HTML5 Canvas** — 작업자 서명 패드, 3D 스냅샷
- **localStorage** — 브라우저별 저장(서버 없음)

## 한계 및 유의사항

- 모든 데이터는 정적 샘플이며 **서버·데이터베이스·계정·실시간 AI 분석이 없습니다.**
- SafeNet·SafePass의 저장 내용은 해당 브라우저/기기에서만 보이고, 다른 기기·면접관 화면에는 공유되지 않습니다. 필요하면 SafeNet의 **JSON/CSV 내보내기**로 파일을 전달하세요.
- SafePass 베트남어 번역은 업무 용어를 바탕으로 작성했으나 원어민 감수를 거치지 않았습니다.
- 작업허가서·위험성평가표·TBM 일지는 모두 **시연용 양식**이며 법적 효력이 없습니다.
- 브라우저의 `localStorage`를 지우면 저장된 데이터가 사라집니다.
