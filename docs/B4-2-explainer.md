# 상태 셋, 분기 넷

> B4-2 · 웹 기초와 프론트엔드 — React 19 · TypeScript · React Router 7 · Supabase · Vercel

할 일을 등록·조회·수정·삭제하는 React SPA를 만들어 Vercel에 배포했다. 핵심 결정은 비동기 상태를 `loading`·`success`·`error` *3개*로만 두고, "빈 상태"는 저장하지 않고 파생시켜 `AsyncContent` 하나가 *4갈래*로 그리게 한 것이다. 평가표 16문항 중 4개가 로딩·에러·빈 상태와 그 공통화를 묻고 나머지가 그 상태를 누가 어디서 바꾸는지를 묻기 때문에, 이 한 곳이 과제의 중심이다.

| 라우트 | 재사용 컴포넌트 | 커스텀 훅 | useEffect | 평가 문항 | 런타임 의존성 |
|---|---|---|---|---|---|
| 8 (7 + 404) | 12 (props 기준) | 3 | 4 | 16 | 4 |

## What — 무엇을 만들었나

로그인한 사용자가 자기 할 일만 다루는 SPA 하나다. 제출물은 배포 URL(https://cody-todo.vercel.app), GitHub 저장소, 실행 방법과 기술 스택을 적은 README 세 가지다.

### 명세가 요구한 것: 결과물 5, 요구사항 8, 평가 16

명세는 결과물 5개(명세 29~45행), 기능 요구사항 8개(명세 61~110행), 보너스 3개(명세 114~121행), 평가항목 4개 아래 16문항(명세 194~222행)으로 이루어진다. 평가 16문항 가운데 "동작하는가"를 묻는 확인형은 항목 1의 5문항뿐이고, 나머지 11문항은 "설명할 수 있는가"를 묻는다. 즉 평가의 2/3가 코드를 짚어 가며 말로 설명하는 일이다.

| 명세 요구 | 최소치 | 이 프로젝트 | 위치 |
|---|---|---|---|
| 페이지 라우트 | 5 | 8 (7 + 404) | `App.tsx:15~28` |
| 재사용 컴포넌트 (prop 1개 이상) | 8 | 12 | `src/components/` |
| 커스텀 훅으로 분리한 데이터 흐름 | 1 | 3 | `useTodos.ts:7`, `useTodo.ts:7`, `useFlash.ts:6` |
| 상태 변경 → 렌더링 변화 지점 | 3 | 8 | How 절의 표 |
| 보너스 | 0 (선택) | 3 / 3 | `AuthProvider.tsx:7`, `TodoCard.tsx:52`, `ProtectedRoute.tsx:7` |

그림: 명세의 요구사항 8개가 평가 문항 16개로 이어지는 지도. 요구사항 8개는 모두 평가 문항에 대응하지만, 환경변수 조건(명세 110행)은 평가표에 따로 나오지 않고 1-5 "배포된 URL에서 모든 기능" 안에 숨어 있다.

그림: 최소치와 구현 수치를 같은 축에 놓은 막대그래프. 모든 항목이 최소치를 넘는다.

### 라우트 여덟, 보호 다섯

라우트는 공개 2개(`/`, `/login`), 로그인 필요 5개, 404 1개다. 모두 `Layout`의 자식이라 헤더가 공통으로 붙고, 로그인 필요 라우트 5개는 `ProtectedRoute` 한 겹 아래에 모여 있다.

| 경로 | 화면 | 보호 | 위치 |
|---|---|---|---|
| `/` | 홈 | | `App.tsx:17` |
| `/login` | 로그인 / 회원가입 | | `App.tsx:18` |
| `/todos` | 목록, 필터, 검색, 완료 토글 | ✓ | `App.tsx:20` |
| `/todos/new` | 등록 | ✓ | `App.tsx:21` |
| `/todos/:id` | 상세, 삭제 | ✓ | `App.tsx:22` |
| `/todos/:id/edit` | 수정 | ✓ | `App.tsx:23` |
| `/profile` | 내 정보, 통계, 로그아웃 | ✓ | `App.tsx:24` |
| `*` | 404 | | `App.tsx:26` |

그림: 라우트 트리. `Layout` → `ProtectedRoute` → 5개로 중첩되어, 보호 조건을 라우트마다 쓰지 않고 한 번만 쓴다.

### 폴더 다섯, 의존은 한 방향

`src/` 아래 폴더는 `pages`·`components`·`hooks`·`context`·`lib` 5개다. 화살표는 한 방향으로만 흐른다: 페이지는 훅과 컴포넌트를 쓰고, 훅은 `lib`를 쓰고, `lib`만 Supabase를 안다. 컴포넌트 중 Supabase를 import하는 파일은 0개다.

```
src/
├─ pages/       라우트 1개 = 파일 1개 (8)
├─ components/  props만 받아 그리는 UI (15)
├─ hooks/       상태 + useEffect 비동기 흐름 (3)
├─ context/     전역 로그인 세션 (2)
└─ lib/         React와 무관한 코드: API·검증·타입 (7, 테스트 1 포함)
```

`README.md:58~65`

그림: 계층 의존 그림. 위에서 아래로만 화살표가 있다. 예외는 `LoginPage`가 `supabase.auth`를 직접 부르는 1곳이다.

### 재사용 컴포넌트 열둘

명세는 재사용 컴포넌트를 "최소 1개 이상의 prop을 받아 동작이나 표시가 달라지는 컴포넌트"로 정의한다(명세 81행). 컴포넌트 파일은 15개지만 이 정의를 만족하는 것은 12개다. `Header`·`Layout`·`ProtectedRoute` 3개는 prop 없이 Context와 라우터에서 값을 꺼내므로 세지 않았다.

| 컴포넌트 | 달라지게 하는 prop | 쓰는 곳 | 위치 |
|---|---|---|---|
| `Button` | `variant`, `loading`, `loadingText` | 폼 제출 2, 삭제, 재시도, 로그아웃 2 | `Button.tsx:10~38` |
| `FormField` | `label`, `error`, `hint`, `required` | 등록·수정·로그인 폼 | `FormField.tsx:13~31` |
| `Alert` | `type` (success / error) | 플래시, 저장·삭제·토글 실패 | `Alert.tsx:8~15` |
| `Loading` | `message` | `AsyncContent`, 보호 라우트 | `Loading.tsx:1~8` |
| `ErrorState` | `message`, `onRetry` | `AsyncContent` | `ErrorState.tsx:8~20` |
| `EmptyState` | `message`, `action` | 목록 빈 상태, 검색 0건, 404 | `EmptyState.tsx:8~15` |
| `AsyncContent` | `status`, `error`, `isEmpty`, `empty` | 페이지 4개 | `AsyncContent.tsx:17~22` |
| `FilterTabs` | `options`, `value`, `onChange` | 목록 | `FilterTabs.tsx:13~30` |
| `PriorityBadge` | `priority` | `TodoCard` | `PriorityBadge.tsx:3~5` |
| `TodoCard` | `todo`, `onToggle`, `linkTo`, `toggling` | 목록, 상세, 폼 미리보기 | `TodoCard.tsx:14~48` |
| `TodoList` | `todos`, `onToggle`, `pendingIds` | 목록 | `TodoList.tsx:10~25` |
| `TodoForm` | `mode`, `initialValues`, `onSubmit` | 등록, 수정 | `TodoForm.tsx:22~134` |

그림: 컴포넌트를 나눈 기준 두 가지. 같은 모양이 두 곳 이상에서 반복되면 뽑았고(`Button`, `EmptyState`), 하나의 책임이 따로 바뀔 수 있으면 뽑았다(`FormField`는 라벨-입력-에러 연결, `AsyncContent`는 상태 분기).

### 제출물과 범위

| 제출물 | 상태 | 위치 |
|---|---|---|
| 배포 URL | https://cody-todo.vercel.app | `README.md:5` |
| GitHub | https://github.com/zxcv718/cody-todo | `README.md:6` |
| 실행 방법 | `npm install` → `.env` → `npm run dev` | `README.md:23~27` |
| 기술 스택 | 표 7행 | `README.md:11~19` |
| DB 스키마 | SQL과 RLS 정책 | `README.md:78~100` |

> **범위 밖으로 둔 것** — 컴포넌트 파일 15개 중 prop이 없는 3개는 재사용 컴포넌트로 세지 않았고, README도 12개와 3개를 나눠 적었다(`README.md:67`). 낙관적 업데이트는 하지 않았다: 완료 토글은 서버 응답이 온 뒤에 화면을 바꾸고, 그동안 체크박스를 잠근다. 수정 저장 뒤에는 기록에 같은 상세 주소가 2번 쌓여 뒤로가기 1번이 제자리처럼 보인다.

## Why — 왜 이렇게 설계했나

결정은 5개다. 로딩·에러·빈 상태를 컴포넌트 하나로 그린다, 데이터 흐름을 훅으로 뺀다, 상태는 쓰는 곳 가장 가까이에 둔다, Supabase의 실패를 `throw`로 바꾼다, 백엔드는 Supabase를 쓴다.

### 로딩·에러·빈 상태는 AsyncContent 하나로

페이지마다 `if (loading) return <Spinner/>`를 쓰면 4개 페이지가 같은 분기를 4번 반복하고, 한 곳만 문구를 바꿔도 "일관된 방식"(명세 40행)이 깨진다. 그래서 상태는 `Status = 'loading' | 'success' | 'error'` 3개만 두고(`types.ts:30~31`), "빈 상태"는 `success`이면서 데이터가 0건인 경우로 파생시켰다. `AsyncContent`가 이 3개 상태와 `isEmpty`를 받아 4갈래로 그린다(`AsyncContent.tsx:17~22`).

| | 기각한 방식 | 채택한 방식 ← 이 프로젝트 |
|---|---|---|
| 방식 | 페이지마다 if 분기 4개, 상태 4개(`empty` 포함) | 상태 3개 + `isEmpty` 파생, `AsyncContent` 1곳 |
| 무너지는 / 버티는 지점 | `status === 'empty'`인데 데이터가 들어오는 모순 상태가 가능하다 | 빈 상태는 데이터에서 계산되므로 모순이 생길 수 없다 |
| 판정 | 페이지 4개 × 분기 4개 = 16곳을 고쳐야 한다 | 페이지 안에 직접 쓴 스피너·에러 문구 0건 |

그림: 상태 3개가 분기 4개로 펼쳐지는 상태도.

> **저장하지 말고 계산하라** — 다른 상태에서 계산할 수 있는 값을 상태로 저장하면 두 값이 어긋나는 순간이 생긴다. 빈 상태(`isEmpty`), 필터 결과(`filtered`), 통계(`stats`), 기한 지남(`overdue`)이 모두 같은 원리로 계산값이다.

### 데이터 흐름은 훅으로

목록 데이터는 목록 페이지와 프로필 통계가 함께 쓰고(`TodoListPage.tsx:14`, `ProfilePage.tsx:9`), 상세 데이터는 상세 페이지와 수정 페이지가 함께 쓴다(`TodoDetailPage.tsx:14`, `TodoEditPage.tsx:10`). `useEffect` + 상태 3개 + 재요청 + 늦은 응답 무시를 페이지마다 쓰면 같은 코드가 2벌씩 생긴다. 훅으로 빼면 페이지는 `{ todos, status, error }`만 받아 그린다.

| | 기각한 방식 | 채택한 방식 ← 이 프로젝트 |
|---|---|---|
| 방식 | 페이지 안에서 `useEffect`로 직접 요청 | `useTodos()`, `useTodo(id)` |
| 무너지는 / 버티는 지점 | 늦은 응답 무시(`ignore`)를 한 페이지에서 빠뜨리면 그 페이지만 깨진다 | 경쟁 상태 처리가 훅 1곳에만 있다 (`useTodo.ts:24~38`) |
| 판정 | 2벌 × 2 = 중복 4곳 | 훅 2개를 페이지 4곳이 재사용 |

### 상태는 쓰는 곳 가장 가까이

`useState`는 29번 호출된다. 각 상태를 쓰는 컴포넌트 중 가장 아래에 두었다. 여러 페이지가 쓰는 로그인 세션만 Context로 올렸고(`AuthProvider.tsx:8~9`), 폼 입력값·에러·제출 중 상태는 `TodoForm` 안에만 있다(`TodoForm.tsx:23~26`). 페이지는 저장 방법(`onSubmit`)만 props로 내려 주고, 폼은 결과만 알린다.

그림: 상태가 사는 층 5개(전역·훅·페이지·폼·URL)와, props가 아래로 내려가고 이벤트가 위로 올라오는 방향.

> **props는 읽기 전용, state는 주인이 바꾼다** — `TodoCard`는 `todo`를 props로만 받는다. 완료 표시를 바꾸고 싶으면 스스로 바꾸지 않고 `onToggle(todo)`로 주인(`useTodos`)에게 알린다(`TodoCard.tsx:26`). 그래서 같은 카드가 목록에서는 체크박스가 있고 미리보기에서는 없다.

### Supabase의 실패를 throw로 바꾼다

Supabase 클라이언트는 실패해도 예외를 던지지 않고 `{ data, error }`를 돌려준다. 이대로 두면 호출하는 쪽마다 `if (error)`를 써야 하고, 하나를 빠뜨리면 실패가 성공처럼 지나간다. `lib/todoApi.ts`의 함수 5개가 모두 `if (error) throw error`로 바꿔(`todoApi.ts:6~7`), 훅은 `.catch`, 폼은 `try/catch` 하나로 실패를 받는다.

| | 기각한 방식 | 채택한 방식 ← 이 프로젝트 |
|---|---|---|
| 방식 | 페이지·훅에서 `supabase.from(...)` 직접 호출 | `lib/todoApi.ts` 함수 5개 경유 |
| 무너지는 / 버티는 지점 | 내 것이 아닌 할 일 수정은 에러 없이 0건이 된다 | 0건이면 `NOT_FOUND`를 던진다 (`todoApi.ts:35`) |
| 판정 | 실패가 조용히 성공처럼 보인다 | 실패는 반드시 화면 문구가 된다 (`toMessage.ts:10~15`) |

### 백엔드는 Supabase

명세는 Supabase와 Firebase 중 하나를 고르라고 한다(명세 136행). 할 일은 제목·우선순위·마감일·완료 여부를 가진 표 한 장이라 관계형 테이블이 자연스럽고, `check` 제약으로 제목 길이(1~100자)를 DB에서도 막을 수 있다(`README.md:82`). 인증과 행 단위 권한(RLS)이 같은 서비스에 있어, 정책 1개로 "내 할 일만" 보이게 했다(`README.md:93~96`).

| | Firebase (Firestore) | Supabase ← 이 프로젝트 |
|---|---|---|
| 데이터 | 문서·컬렉션 | Postgres 테이블 + `check` 제약 |
| 권한 | Security Rules 문법 | SQL 정책 (`auth.uid() = user_id`) |
| 판정 | 이 과제의 표 1장에는 문서 모델의 이점이 적다 | 제약·권한을 SQL 한 곳에서 본다 |

## How — 어떻게 동작하나

평가표 16문항을 코드 위치에 하나씩 연결하고, 평가 4-1이 요구하는 "라우팅 → 컴포넌트 → 상태 → 이벤트 → 렌더링"을 완료 토글 하나로 줄 단위 추적한다. 이어서 `useEffect` 4곳, 폼 제출 흐름, 상태가 화면을 바꾸는 8곳, 이번에 찾아 고친 함정 하나, 배포본 실측을 순서대로 본다.

### 평가표 16문항 지도

| 문항 | 유형 | 답의 근거 | 위치 |
|---|---|---|---|
| 1-1 라우트 5개 + 404 | 확인 | 라우트 8개, `*` → NotFound | `App.tsx:15~28` |
| 1-2 CRUD 동작 | 확인 | API 함수 5개 | `todoApi.ts:9~42` |
| 1-3 로딩/에러/빈 일관 | 확인 | 페이지 4곳이 같은 컴포넌트 | `AsyncContent.tsx:17~22` |
| 1-4 폼 검증·에러·제출 중 | 확인 | 순수 함수 검증 + `Button loading` | `validateTodo.ts:14~30` |
| 1-5 배포 URL에서 전부 | 확인 | 환경변수 누락 시 즉시 throw | `supabase.ts:7~11` |
| 2-1 훅 분리와 이유 | 설명 | 페이지 2곳씩 재사용 | `useTodos.ts:7~60` |
| 2-2 폴더 구조와 이유 | 설명 | 5개 폴더, 의존 한 방향 | `README.md:58~65` |
| 2-3 재사용 컴포넌트 8+ | 설명 | props 기준 12개 | `src/components/` |
| 2-4 상태 UI 공통화 | 설명 | 페이지 직접 스피너 0건 | `AsyncContent.tsx:16` |
| 2-5 훅으로 뺀 이유 | 설명 | 경쟁 상태 처리 1곳 | `useTodo.ts:24~38` |
| 3-1 props vs state | 설명 | `TodoCard` props, 상태 5층 | `TodoCard.tsx:7~12` |
| 3-2 useEffect와 의존성 | 설명 | effect 4곳 | `useTodos.ts:15~31` |
| 3-3 비동기 4상태 | 설명 | 상태 3 + 파생 1 | `types.ts:30~31` |
| 3-4 상태 → 화면 3곳+ | 설명 | 8곳 | `TodoListPage.tsx:16~27` |
| 4-1 라우팅→…→렌더링 | 설명 | 완료 토글 추적 | `useTodos.ts:42~57` |
| 4-2 Supabase 이유·어려움 | 설명 | 어려움 4개 | `todoApi.ts:6~7` |

그림: 16문항을 유형(확인 5 / 설명 11)과 겹치는 쌍으로 묶은 지도. 2-1과 2-5는 같은 질문(훅 분리 이유)이고, 1-3과 2-4는 같은 사실을 "보이는가"와 "코드로 보여 줄 수 있는가"로 두 번 묻는다. 답을 준비할 단위는 사실상 13개다.

### 완료 토글 한 번: 라우팅에서 렌더링까지

1. **라우팅** `App.tsx:20` — `/todos`가 `ProtectedRoute` 안의 `TodoListPage`를 고른다. 세션이 없으면 여기까지 오지 못한다.
2. **컴포넌트** `TodoListPage.tsx:77` — 페이지가 `TodoList`에 `todos`, `onToggle={toggleDone}`, `pendingIds`를 props로 내려 준다. `TodoList`는 다시 카드마다 `TodoCard`에 넘긴다(`TodoList.tsx:15~20`).
3. **상태** `useTodos.ts:8` — 목록 데이터의 주인은 훅이다. 페이지와 카드는 읽기만 한다.
4. **이벤트** `TodoCard.tsx:26` — 체크박스 `onChange`가 `onToggle(todo)`를 부른다. 카드는 값을 바꾸지 않고 알리기만 한다.
5. **상태 변경** `useTodos.ts:44~47` — `pendingIds`에 id를 넣어 체크박스를 잠그고, 서버 응답이 오면 `setTodos`로 그 항목 하나만 바꾼다.
6. **렌더링** `TodoCard.tsx:18`, `TodoCard.tsx:52` — 바뀐 카드는 `is-done` 클래스가 붙어 다시 그려진다. `toggleDone`의 참조가 그대로라(`useTodos.ts:42`, 의존성 `[]`) 나머지 카드는 `memo`가 건너뛴다.

그림: 위 6단계를 한 줄로 이은 흐름도. 이벤트는 아래에서 위로(카드 → 훅), 데이터는 위에서 아래로(훅 → 카드) 흐른다.

### useEffect가 도는 네 곳

`useEffect`는 4곳에만 있다. 모두 "렌더링이 끝난 뒤, 의존성 배열의 값이 지난번과 달라졌을 때" 실행된다.

| 위치 | 의존성 | 언제 실행되나 | 정리(cleanup) |
|---|---|---|---|
| `AuthProvider.tsx:11` | `[]` | 앱 시작 때 1번 | 구독 해제 (`AuthProvider.tsx:18`) |
| `useTodos.ts:15` | `[reloadKey]` | 마운트 + 재시도 클릭마다 | 늦은 응답 무시 (`useTodos.ts:29`) |
| `useTodo.ts:23` | `[id, reloadKey]` | `/todos/1` → `/todos/2`처럼 id가 바뀔 때도 | 늦은 응답 무시 (`useTodo.ts:37`) |
| `useFlash.ts:12` | `[incoming, location.pathname, navigate]` | 플래시 메시지를 받았을 때 | 없음 |

그림: `useTodo`의 타임라인. id가 1에서 2로 바뀌면 1번 effect의 정리 함수가 먼저 돌아 `ignore = true`가 되고, 늦게 도착한 1번 응답은 버려진다.

> **재시도는 effect가 아니라 이벤트에서** — `refetch`는 `reloadKey`만 1 올린다(`useTodos.ts:34~38`). 로딩으로 바꾸는 일은 재시도 버튼을 누른 그 순간에 하고, effect는 "키가 바뀌었으니 다시 가져온다"만 한다. 개발 모드의 `StrictMode`(`main.tsx:9`)가 effect를 두 번 돌려도 정리 함수 덕분에 결과가 같다.

### 폼 제출 한 번

1. **입력** `TodoForm.tsx:29~32` — 입력마다 `values`를 바꾸고 그 필드의 에러를 지운다. 미리보기 카드와 글자 수가 즉시 다시 그려진다.
2. **검증** `TodoForm.tsx:37` — 순수 함수 `validateTodo`가 에러 객체를 돌려준다. 에러가 있으면 요청을 보내지 않고 필드 아래에 표시한다(`FormField.tsx:24~28`).
3. **제출 중** `TodoForm.tsx:42` — `submitting`이 `true`가 되어 버튼이 잠기고 "저장 중…"으로 바뀐다(`Button.tsx:24~31`).
4. **저장** `TodoForm.tsx:45` — 페이지가 준 `onSubmit`을 부른다. 성공하면 페이지가 상세로 이동한다(`TodoNewPage.tsx:12`).
5. **실패** `TodoForm.tsx:47` — 입력값은 그대로 두고 폼 상단에 `Alert`로 원인을 보여 준다.

그림: 제출 흐름의 갈림길 3개(검증 실패 / 저장 실패 / 성공).

### 상태가 화면을 바꾸는 여덟 곳

| 이벤트 | 바뀌는 상태 | 바뀌는 화면 | 위치 |
|---|---|---|---|
| 필터 탭 클릭 | `filter` | 목록이 걸러진다 | `TodoListPage.tsx:16~27` |
| 검색어 입력 | `search` | 목록이 걸러진다 | `TodoListPage.tsx:70` |
| 폼 입력 | `values` | 미리보기 카드, 글자 수 | `TodoForm.tsx:53` |
| 완료 체크 | `pendingIds`, `todos` | 체크박스 잠김 → 완료 표시 | `useTodos.ts:44~47` |
| 제출 클릭 | `submitting` | 버튼 스피너 "저장 중…" | `TodoForm.tsx:42` |
| 저장 성공 | `history.state.flash` | 상세에 성공 알림 | `useFlash.ts:9~10` |
| 로그인 | `session` (전역) | 헤더 메뉴가 바뀐다 | `Header.tsx:16` |
| 다시 시도 클릭 | `status` | 에러 → 스피너 → 목록 | `useTodos.ts:34~38` |

### 찾은 함정: 삭제 후 뒤로가기

삭제에 성공하면 `/todos`로 이동하는데, 처음에는 이 이동이 기록을 새로 쌓았다. 그래서 목록에서 뒤로가기를 누르면 방금 삭제한 `/todos/4`로 돌아가 "할 일을 찾을 수 없습니다" 에러가 났다. 등록·수정 뒤의 뒤로가기도 제출한 폼으로 돌아갔다. 완료 후 이동 3곳에 `replace: true`를 붙여, 지나온 주소를 기록에서 덮어쓰게 고쳤다(`TodoDetailPage.tsx:27`, `TodoEditPage.tsx:16`, `TodoNewPage.tsx:12`).

```diff
-      navigate('/todos', { state: { flash: '할 일을 삭제했습니다.' } });
+      // replace: 삭제된 상세 페이지를 기록에서 지워 뒤로가기로 돌아가지 않게 한다
+      navigate('/todos', { replace: true, state: { flash: '할 일을 삭제했습니다.' } });
```

그림: 고치기 전후의 기록 스택. push는 `/todos/4` 위에 `/todos`를 얹고, replace는 `/todos/4` 자리를 `/todos`로 바꾼다.

### 배포본 실측

```console
$ for p in / /login /todos /todos/new /todos/1 /todos/1/edit /profile /no-such-page; do curl -s -o /dev/null -w '%{http_code}' https://cody-todo.vercel.app$p; done
200 ×8                                    # 새로고침해도 404가 아니다 — rewrite (1-1, 1-5)
$ node crud.mjs   # 테스트 계정, 원격 Supabase
login ok · create id=5 · read · update is_done true · delete ok · read after delete null   # (1-2)
empty title 23514 todos_title_check       # DB도 빈 제목을 막는다 (1-4)
distinct owners visible 1                 # 다른 사용자 할 일은 안 보인다 — RLS
$ curl $SUPABASE_URL/rest/v1/todos -H "apikey: $ANON"     # 로그인 없이
42501 permission denied for table todos   # 공개 키만으로는 표를 못 읽는다
$ npx vitest run ; npx oxlint ; npm run build
Tests 4 passed · lint exit 0 · index.js 495.29 kB (gzip 144.22 kB)
$ grep -c '^\.env' .gitignore ; git ls-files | grep env
3 · .env.example 1개만 추적             # 키는 저장소에 없다 (명세 153~154행)
```

그림: 화면 코드(JS 144 KB)와 HTML(0.31 KB)의 크기 비교. CSR이라 첫 화면은 JS 번들이 도착하고 실행된 뒤에 그려진다.

---

할 일 관리 SPA · React 19 + TypeScript + React Router 7 + Supabase · 런타임 의존성 4
라우트 8 / 재사용 컴포넌트 12 / 커스텀 훅 3 / useEffect 4 / useState 29 / 평가 문항 16
`npm install && npm run dev` · https://cody-todo.vercel.app · 코드 줄 번호는 2026-11-28 커밋 `f18dd72` 기준
