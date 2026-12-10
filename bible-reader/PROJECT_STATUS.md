# PROJECT STATUS — bible-reader

- 마지막 기술상태 갱신: 2026-12-10
- 저장소 역할: `gsh4124-cyber/page-tools`의 `main / bible-reader/`가 성경 읽기 웹서비스의 실제 코드·배포·기술상태 원본
- 상위 사업구조: 황제 Vault `직장/바이브코딩/_INDEX.md`
- 빠르게 변하는 운영상태·Portfolio Mode·Gate·다음 행동: Supabase `hwangje_ops` / project key `vibecoding`
- 로컬 checkout 경로: 환경별로 다를 수 있으며 Canonical로 고정하지 않음. 작업 시 `page-tools/main`의 실제 checkout 위치를 확인
- 운영 주소: https://bible-reader-1iz.pages.dev/

## 2026-12-10 읽기 동선·상단 컨트롤 개선 (f3e09ac)

- 새 파일 `reading-bar.js`·`reading-bar.css`(`index.html`에서 `memory-quiz` 다음에 로드).
- 읽는 중 위로 스크롤하면, 장 제목과 아래쪽 장 이동이 안 보일 때 하단 고정 막대(이전 장·현재 장·다음 장·검색)를 띄운다. 기존 `#prevChapterTitle`·`#nextChapterTitle`·`#chapterTitle`·`#searchToggle`을 눌러 동작을 재사용한다. 열린 대화상자·검색·집중 모드에서는 숨긴다(닫힌 `role=dialog`가 있어 보임 여부로 판단).
- 상단 버튼(비교·노트·더보기) 모양 통일, 외우기 버튼 강조, 넓은 화면(≥1180px)에 서비스 이름 링크(`.rb-brand`).
- 검증: Bible Reader Monorepo QA·Product Health Monitor SUCCESS, 운영 확인.

### 다음 작업자가 알아야 할 검사 조건

- `production-smoke`의 `assertCompactTopbar`: 휴대폰 2줄, ≥700px 1줄, 컨트롤의 x/y 순서 고정. 상단 버튼 위치를 바꾸면 깨진다.
- 외우기 테스트는 `#toolbarMoreToggle` → `.memory-menu-button`/`.memory-practice-menu-button`을 누른다.
- 전체 빌드는 느린 PC에서 5분 넘게 걸릴 수 있다. 검사는 개별 validator로 나눠 돌릴 수 있다.

## 현재 단계

**S-DESIGN / PUBLIC CLOUDFLARE PRODUCTION / 9 UI LANGUAGES / PRODUCTION QA EVIDENCE / CLEAN PAGE-VIEW OBSERVATION / SEARCH DISTRIBUTION OBSERVATION / ADSENSE_REVIEW_SUBMITTED**

`S-DESIGN`은 현재 제품의 기술·QA·운영경계·복구구조가 S급 설계기준으로 닫혔다는 뜻이다. 실제 외부사용·검색노출·수익에서 반복 시장증거가 확인됐다는 뜻이 아니며, 그 전에는 `S-VERIFIED`로 승격하지 않는다.

현재 Portfolio Mode와 다음 행동은 Supabase live-state에서 회수한다. 실제 기술 FAIL이나 의미 있는 외부 신호 없이 새 기능개발·실기기 Gate·깊은 QA를 반복하지 않는다.

> 구현 완료 ≠ 자동 QA PASS ≠ 배포 성공 ≠ 실제 브라우저 PASS ≠ 실제 외부사용 ≠ 검색노출 ≠ 수익

## 2026-10-04 S-DESIGN 회귀검수

- Bible Reader 전용 CI의 `push` 기준 브랜치를 폐기된 migration branch에서 현행 `main`으로 정정하고 `pull_request`도 `main` 기준으로 맞췄다.
- 수정 직후 `main`에서 Bible Reader Monorepo QA가 실제 자동기동됐고 Static Guardrails / Behavior QA / Combined Quality Gate가 모두 SUCCESS했다.
- README와 본 상태문서에서 폐기된 독립 repo와 고정 PC 절대경로를 기술 원본으로 사용하지 않도록 정정했다.
- 공통 Product Health Monitor의 실제 외부 readback에서 운영 URL HTTP 200, `robots.txt` HTTP 200, `sitemap.xml` HTTP 200, sitemap 9 URL, robots의 sitemap 선언을 확인했다.
- 현행 CI는 대표 secret pattern/민감 파일, JavaScript 문법, 필수 runtime, Cloudflare SEO origin 계약, 다국어 무결성, 제목 탐색 동작을 검사한다.
- 과거 검증된 사용자경험 revision에서는 Cloudflare Production Browser QA PASS가 기록돼 있다.
- 현재 GitHub repo만으로 Cloudflare 최신 배포 revision과 최신 `main`의 정확한 동일성을 직접 증명할 수 없는 경우 이를 추정으로 승격하지 않는다. 최신 배포 identity가 다음 판단에 필요하면 Cloudflare/실서비스 배포 원본에서 별도 readback한다.
- 이 정합화는 새 시장검증을 의미하지 않는다. 실제 외부사용·검색노출·수익 상태는 live state와 현실 readback을 별도로 본다.

## 검증된 사용자경험 기준선 — 2026-09-28

검증된 사용자 경험 runtime identity는 `f42e6ec88df8e94f68ab9d031100d8097eb553da`다.

검증계약 타이밍 보정까지 포함해 Cloudflare Production Browser QA가 통과한 main은 `0482bec464d7ebbeccdd8f2d252e07cb60a42ce7`, Final QA and Cloudflare Production Check **#328 PASS**다.

해당 기준선에서 확인된 핵심 흐름:
- 성경 주소 즉시 이동 검색과 범위 강조
- 읽기 위치 이전/다음 history
- 다중 구절 선택·복사·메모·하이라이트·5색상·공유·실행취소
- 역본·절 범위를 보존하는 deep link
- 집중 읽기 모드
- 타이핑 암기 시험: 절 하나씩/장 한 번에 두 보기, 기본은 현재 장 전체. 절 보기에서 Enter 답 확인 → 정답이면 다음 Enter로 다음 절, 오답은 수정 후 재확인, 마지막 절까지 연속 진행. Shift+Enter 줄바꿈·IME/길게 누르기 보호. 시작 시 펼쳐진 범위 설정에서 성경책·선택 구절·여러 장도 지원하며 장 보기 역시 장별로 끝까지 진행. 첫 답 확인 기준 결과·틀린 절만 재시험·원래 전체 범위 재시험. 답안 저장/전송 없음.
- 암기 시험 사용성: 입력 부분과 분리된 하단 조작부, 장 보기의 간결한 자동 높이 입력칸·Tab 이동·입력 진행 표시, 기본/hover 상태의 주요 버튼 대비 유지. 시험 중 본문 보기·힌트 제공 없음. 본문 미리보기는 시작 전에만 제공.
- 암기 시험 문구: 진행 중 설명·중복 제목을 제거하고 구절·입력·조작에 집중. 긴 채점/단축키/답안 처리 안내는 시작 화면 도움말에 접어서 제공.
- 암기 시험 채점: 오자 빨간 글자·대각선·빠진 글자 회색 밑줄·더 쓴 글자 회색 취소선, 안내 표기와 밑줄/점선/취소선 병행. 밝은/어두운 화면 및 비교 글자 크기 일관성 검증.
- 오답 탐색: 채점 후 첫 오답 입력칸으로 자동 포커스/스크롤, 해당 절 아래 비교 결과, 재채점 시 남은 첫 오답으로 이동. 수정 안내는 하단 한 번만 표시.
- 입력/키보드 대응: 절 보기 입력칸 자동 높이·축소, VisualViewport 기준 시험 창 크기/위치 조절, 일반 창 크기 변경 대체, 핀치 확대 보존. 모의 키보드 검증과 실물 확인은 별도 기록.
- 휴대폰 공통 대응: 보이는 폭·높이와 위/아래 안전 영역 반영. 매우 짧은 화면에서는 안내를 입력 스크롤 영역에 옮기고 조작 버튼을 나란히 유지한다. 두 보기의 Chromium·WebKit·Firefox 모바일 레이아웃 회귀를 CI에 포함하며 특정 사용자 기종을 전체 호환성의 완료 기준으로 삼지 않는다.
- `/`, `←/→`, `F`, `C`, `H`, `N`, `S`, `Esc` 키보드 가속
- 제목 빠른 이동 `책 → 장 → 절`
- 기존 다국어 UI/역본 언어 분리

Final QA and Cloudflare Production Check #328에서 Static Guardrails, Behavior QA, Combined Quality Gate, Notify IndexNow, Cloudflare Production Browser QA가 PASS했다. 이 PASS는 자동·실제 Cloudflare production browser 기준이며 Android/iPhone 물리기기 터치 체감을 `MOBILE REAL-USE PASS`로 과장하지 않는다.

## 핵심 목적

> **PC에서 실제로 편하게 읽을 수 있는 성경 페이지를 만든다.**

기능 수보다 장시간 읽기 편안함, 빠른 위치 이동, 역본 비교, 기록 회수, 실제 사용 피드백을 우선한다.

## 지원 UI 언어 / URL

- ko: `/`
- en: `/en/`
- fr: `/fr/`
- de: `/de/`
- zh: `/zh/`
- ru: `/ru/`
- la: `/la/`
- pt: `/pt/`
- ar: `/ar/`

IP 강제 리다이렉트는 사용하지 않는다.

## UI 언어와 역본 언어

UI 언어와 선택 역본 언어를 분리한다. 사용자가 역본을 바꾸면 페이지 UI 언어는 유지하고 Scripture 영역만 해당 역본 언어를 따른다. UI 언어 변경은 고정 언어 URL로 이동하며 해당 언어 기본 역본으로 전환한다.

현재 주요 역본:
`개역한글 1961 / KJV / WEB / ASV / Louis Segond 1910 / Lutherbibel 1912 / CUV / Russian Synodal / Vulgata / Almeida 1819 / Smith–Van Dyck`

실행선에는 공개도메인 또는 재배포 가능성이 확인된 역본만 둔다. 현대 한국어 역본은 권리자 허가 없이 포함하지 않는다.

## 핵심 기능

- 66권·장·절 이동 및 장·절 숫자 직접 입력
- 제목 클릭형 빠른 이동: `성경책 → 장 → 절 → 본문 위치`
- 성경 주소 즉시 이동 + 주소가 아닌 입력의 현재 역본 전체검색
- 읽기 위치 이전/다음 history
- 이전/다음 장, 글자 크기, 본문 폭, 라이트/다크
- 집중 읽기 모드
- 한 면/양면 보기, 2역본 비교
- 구절 탭 다중선택 후 일괄 복사·선택 메모·하이라이트·5색 하이라이트·공유
- 선택 범위 deep link
- 하이라이트 변경 실행취소
- PC 키보드 단축키
- 직접 텍스트 선택영역 복사
- 절 하이라이트·절 저장·장 저장
- `나의 기록`의 하이라이트·저장한 성구·저장한 장·선택 메모
- 기록 JSON 백업/복원
- 마지막 읽기 위치·역본·읽기 설정·기록 localStorage 저장

구약/신약/전체 선택기는 제거 완료했으며 숨김 runtime으로 되살리지 않는다. 빠른 이동 모달 안의 `구약 / 신약` 전환 버튼은 책 목록을 나누는 탐색 UI이며 과거 상단 native 선택기를 복원한 것이 아니다. 난하주·관주는 현재 runtime에서 제외한다.

## 개인정보·telemetry

개인 읽기기록은 `localStorage only`다. 로그인/계정/개인 기록 서버 동기화는 없다.

읽기 위치 history는 현재 세션의 `sessionStorage`에만 저장한다. 공유 URL에는 사용자가 선택한 역본·성경 주소만 포함하며 개인 메모·하이라이트 데이터는 포함하지 않는다.

광고·유입 판단용 익명 page view만 날짜별 aggregate로 수집한다. 사용자 ID·세션 ID·IP·검색어·읽은 성구·하이라이트·메모를 저장하지 않는다.

과거 Production Browser QA가 실제 page-view에 섞이는 문제가 확인돼 자동 QA analytics 제외처리를 배포했다. **2026-09-09 이후를 clean baseline**으로 사용하고 이전 집계를 외부 사용자 수요로 역산하지 않는다.

raw telemetry는 실제 page-view 집계 원천이 기술 원본이며, 운영 판단에 필요한 current snapshot·stale 여부·다음 행동은 Supabase `hwangje_ops`에서 회수한다. 과거 Vault analytics snapshot을 current live-state owner로 복원하지 않는다.

## Production / SEO

현재 주 운영·검색 주소는 **Cloudflare Pages production**이다. 과거 GitHub Pages 주소를 운영·SEO 기준으로 복원하지 않는다.

9개 언어 URL의 `html lang / title / description / canonical / reciprocal hreflang / x-default / sitemap / robots`를 Cloudflare origin과 일치하게 유지한다.

같은 revision에 대한 충분한 CI·Production QA 증거가 있으면 시간경과만으로 재검증하지 않는다. 기술 head·CI·배포 identity는 이 repo 최신 `main + Actions + PROJECT_STATUS.md`가 소유하며, 운영 우선순위·Gate·다음 행동은 Supabase live-state를 우선한다.

## 모바일 재발방지

과거 Android native select 회귀에서 다음을 유지한다.
- native picker 활성 중 select/option DOM 재작성 금지
- 동적 번역 walker에서 SELECT/OPTION 제외
- 장/절 visible UI는 custom 숫자 input + menu 사용
- 자동 검사 PASS만으로 실제 모바일 체감을 과장하지 않음

새 UX 변경이 없는데 과거 모바일 Human Gate를 시간경과만으로 되살리지 않는다. 실제 물리기기 확인이 다음 판단을 바꿀 때만 연다.

## 검색 유통

- `robots.txt`
- `sitemap.xml`
- Google Search Console 소유확인
- Naver/Bing 등록 및 sitemap 제출 이력
- IndexNow 제출 이력

제출 성공 ≠ 크롤링 ≠ 색인 ≠ 노출 ≠ 실제 유입이다. 현재 다음 판단은 실제 검색 색인·노출·유입 변화로 한다.

## AdSense — 현재

**`ADSENSE_REVIEW_SUBMITTED`**

승인 완료나 광고수익 발생으로 승격하지 않는다. 현재 심사·`ads.txt` 상태의 최신 판단은 실제 AdSense/live-state에서 확인한다.

## 현재 다음 Gate

구체 현재 Gate·우선순위는 Supabase live-state를 회수한다. 장기 판단기준은 다음과 같다.

1. 2026-09-09 clean baseline 이후 실제 외부 page-view 신호 관찰
2. 실제 검색 색인·노출·유입 변화 관찰
3. AdSense 심사와 `ads.txt` 상태 관찰
4. Production/CI에 실제 FAIL이 발생하면 원인분리 후 최소복구
5. 새 UX 변경 또는 실제 사용 증거가 생길 때만 물리기기 Gate 재개
6. 최신 배포 identity가 의사결정에 필요할 때만 Cloudflare 원본에서 별도 readback

> **현재 제품은 더 만드는 단계보다 외부 사용·검색·수익화 증거를 기다리는 단계다. 활동량을 만들기 위해 닫힌 기술 Gate를 반복해서 열지 않는다.**

- 시험 시작 화면에서 66권 중 성경책과 시작·마지막 장·절을 바로 고릅니다. 시험 범위는 읽던 위치와 독립적이며, 다른 책을 불러오지 못하면 이전 본문으로 시험을 시작하지 않습니다.

- 시험 중 이전·다음 절 버튼으로 자유롭게 이동하며 입력 초안은 해당 시험 동안 메모리에 유지됩니다. 장 보기에서는 이전·다음 장으로 이동합니다. Enter의 답 확인/정답 후 다음 절 규칙은 유지합니다. 최종 결과에서 아직 확인하지 않은 초안도 채점하고, 이미 확인한 답은 첫 채점 기록을 유지합니다. 탭 종료 후 답안을 보존하지 않습니다.

- 2026-11-14 후속 UX: 채점 본문 통합, 모두 맞은 답도 본문 표시, 이어진 오자 묶음에 빨간 대각선 하나·해당 단어 위 정답 단어·빠짐 파란 점선·더 쓴 글자 회색 취소선. 입력 중 가운데 재배치와 보이는 textarea의 높이 초기화를 제거해 연속 입력 시 떨림을 수정했습니다. 기존 개역한글 데이터 66권·1,189장·31,102절을 같은 출처에서 변경 없이 묶어 외부 호스트 왕복을 줄였습니다. 외국어 공급 경로·원문·읽기 위치는 보존합니다. 운영 결과와 배포 커밋은 DB owner의 최신 기록을 따릅니다.

- 키보드·회전 모의 검사에서 320px 폭·큰 글씨·키보드로 줄어든 240px 높이의 입력/정답 공간 부족을 확인했습니다. 짧고 좁은 화면의 반복 제목만 시각적으로 접고 닫기 버튼과 접근성 이름을 유지해 공간을 확보합니다. 복구 조건에서는 원래 제목으로 돌아갑니다. 실물 휴대폰의 OS 키보드 동작 검증과는 구분하며, 최신 검증·배포 결과는 DB owner의 키보드/회전 검수 기록을 따릅니다.

가로 화면에서도 큰 글씨·보이는 높이 180px의 공간 부족을 재현해 진행 중 320px 미만에서는 제목 줄을 접고 44px 닫기 아이콘을 하단 조작부로 옮깁니다. 일반 화면·범위 선택·결과 화면에서는 원래 닫기 버튼과 제목으로 돌아오며 대화상자의 접근성 이름은 유지합니다.

좁은 화면의 큰 글씨에서는 조작부를 두 줄로 배치해 Check answer·Passage 같은 문구의 단어 중간 줄바꿈을 막습니다. 닫기 버튼의 DOM 순서도 시각적 배치와 맞추고, 표시용 Enter 화살표만 접어 실제 단축키는 보존합니다.

2026-11-15 세부 검수: 장 시험의 답을 수정해 채점 본문이 지워질 때 다른 입력칸의 이전 오답 테두리/접근성 상태도 함께 초기화합니다. 범위 변경으로 돌아오면 성경책 선택에 포커스를 주어 키보드·보조기기 조작이 이어집니다. 재현 및 운영 검증 근거는 owner의 최신 세부 검수 기록을 따릅니다.

2026-11-15 추가 요청: 빈 답안도 Enter/답 확인으로 원문을 빠진 글자 표시와 함께 볼 수 있습니다. 빈 답안은 정답/자동 이동으로 처리하지 않고 첫 확인 점수는0으로 유지합니다. 읽기·메모·구절 선택 검수에서 메모 버튼의 배경 장 이동, 메모장/메모창의 Esc·Tab·초점 복귀, 선택 도구창에 가려지던 저장 버튼, PC 메모장 토글 후 남던 배경막을 보완했습니다. PC의 나란한 읽기·메모 동작과 저장 형식·기존 기록은 유지합니다. 최신 검증/운영 근거는 owner의 reading_memo_detail_review를 따릅니다.

## 2026-11-15 성구 모음과 시험창 유지

- 시험 범위에서 여러 책·장의 구절을 `성구 모음`에 추가하고 그 모음만 시험 볼 수 있다. 중복 주소는 한 번만 추가하고, 개별 제거·전체 비우기를 제공한다. 읽던 위치는 바꾸지 않는다.
- 성구 주소만 브라우저에 저장하며 답안은 저장·전송하지 않는다. 모음 본문을 불러오지 못하면 일부만 시험하지 않고 시작을 막고 다시 불러오기를 제공한다.
- 같은 장·절 번호라도 책이 다르면 별도 문제로 유지한다. 모음의 불연속 범위를 연속 범위로 표시하지 않는다.
- 시험창 바깥 클릭은 닫기로 처리하지 않는다. 명시적인 닫기와 Escape는 유지한다.
- 요한계시록 7:6처럼 반복되는 문장에서 정확한 앞부분을 쓴 경우, 생략된 뒷부분에만 빠진 글자 표시가 붙는다. 끝부분을 쓰지 않은 답을 정답으로 처리하지 않는다.
- 새 모음 회귀와 기존 채점·입력·모바일·다국어 검사를 실행하며, 실제 운영 버전·파일 검증은 회차 산출물에 별도 기록한다. 물리 휴대폰 검증으로 표현하지 않는다.
