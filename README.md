# 한 잔의 기준 — 홈카페·커피 장비 큐레이션

`https://bestgreen97-source.github.io/` 에서 열리는 홈카페·커피 장비 큐레이션 사이트입니다.
GitHub Pages(무료)로 바로 배포되며, 빌드 과정 없이 정적 파일만 올라갑니다.

## 구조

```
index.html                 페이지 본체 (hero · 오늘의 픽 · 큐레이션 · 고르는 법 · 푸터)
assets/products.json       상품 데이터 (여기만 고치면 사이트에 반영됩니다)
assets/today-deal.json     오늘의 픽 (상품 id + 한 줄 헤드라인)
assets/styles.css          디자인 (크림·에스프레소 브라운·로스팅 오렌지)
assets/app.js              카테고리 · 검색 · 오늘의 픽 렌더링
assets/images/products/    상품별 실제 제품 사진 (600x600, 파일명 = 상품 id).jpg
.nojekyll                  GitHub Pages의 Jekyll 처리 생략
```

## 자주 하는 수정

### 1) 쿠팡 파트너스 승인 후 링크 교체

`assets/products.json` 의 각 상품에서 `coupangUrl` 값만 파트너스 링크로 바꾸면 됩니다.

```json
"coupangUrl": "https://link.coupang.com/a/XXXXXXX"
```

- 현재 값은 `https://www.coupang.com/np/search?q=...` (쿠팡 검색 결과 연결)입니다.
- 파트너스 링크로 바꾸면 `link.coupang.com` 이 포함되므로, 버튼에 `rel="sponsored"` 가 자동으로 붙습니다.
- 파일 맨 위 `"linkType"` 을 `"partner"` 로 바꿔 두면 나중에 구분하기 쉽습니다.

### 2) 상품 추가·삭제

`products` 배열에 객체를 하나 더 넣거나 지우면 됩니다.
카테고리별 개수와 탭 숫자는 자동으로 다시 계산됩니다.

필드 설명

| 필드 | 설명 |
| --- | --- |
| `id` | 고유값. `오늘의 픽`에서 이 값으로 상품을 가리킵니다 |
| `image` | 카드·오늘의 픽에 쓰는 제품 사진 경로 (`assets/images/products/{id}.jpg`) |
| `name` / `nameSub` | 제품명 / 모델·규격 |
| `brand` | 브랜드 |
| `category` | `dripper` `grinder` `kettle` `filter` `bean` 중 하나 |
| `badge` | 카드 좌상단 배지 (`label`, `tone`: `orange` `green` `dark`) |
| `summary` | 카드에 보이는 한 줄 요약 |
| `reason` | 선택 이유 (카드에서 펼쳐 보기) |
| `checkpoints` | 구매 전 체크포인트 3~4개 |
| `tags` | 태그 (검색에도 포함) |
| `coupangUrl` | 연결 링크 |
| `featured` | `true` 면 오늘의 픽 자동 순환 후보 |

### 3) 오늘의 픽 바꾸기

`assets/today-deal.json` 의 `productId` 를 바꾸면 즉시 반영됩니다.
`date` 가 오늘(한국 시간)과 다르면 `featured: true` 상품 중에서 날짜 기준으로 자동 선택합니다.
JSON을 비워 두거나 파일이 없어도 사이트는 정상 동작합니다.

## 배포

```bash
git add .
git commit -m "홈카페 큐레이션 사이트"
git push origin main
```

푸시 후 1~2분이면 `https://bestgreen97-source.github.io/` 에 반영됩니다.
Pages 설정: Settings → Pages → Source = `Deploy from a branch`, Branch = `main` / `/ (root)`.

> CSS/JS를 고친 뒤 방문자에게 바로 반영되게 하려면 `index.html` 끝부분의 `?v=20261214` 숫자를
> 올려 주세요(`assets/styles.css?v=...`, `assets/app.js?v=...`). 브라우저 캐시 때문에 예전 파일이 보이는 것을 막습니다.

## 안내 문구

푸터에 쿠팡 파트너스 대가성 문구가 들어 있습니다.

> 이 페이지에는 쿠팡 파트너스 활동의 일환으로 이에 따른 일정액의 수수료를 제공받는 링크가 포함될 수 있습니다.
