# 평가 대비 Q&A — B4-2 버튼 누르면 화면이 스르륵 바뀌는 요즘 웹사이트 만들기

평가항목표 16문항에 1:1로 대응합니다. 확인형 5문항은 명령과 출력으로, 설명형 11문항은 코드 흐름과 대안 비교로 답합니다.
기준 커밋 `f18dd72` (2026-11-28) — 줄 번호 인용은 이 커밋 기준입니다.

**먼저 준비** — 아래 명령들을 돌리기 전에 한 번

```bash
npm install
cp .env.example .env   # VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY 채우기
npm run dev            # http://localhost:5173
# 배포본: https://cody-todo.vercel.app  ·  테스트 계정 e2e-test@example.com / test1234!
```

---

# 항목 1 — 기능 재현 (5)

## 1-1. 최소 5개 이상의 라우트가 동작하고, 잘못된 주소 접근 시 Not Found 페이지가 표시되는가?

> **한 줄 답** — 라우트는 8개(공개 2, 로그인 필요 5, 404 1)이고, 목록에 없는 주소는 `*` 라우트가 받아 "\"/no-such-page\" 페이지를 찾을 수 없습니다."를 보여 줍니다.

```bash
grep -nE '<Route (index|path)' src/App.tsx
```

```
17:        <Route index element={<HomePage />} />
18:        <Route path="login" element={<LoginPage />} />
20:          <Route path="todos" element={<TodoListPage />} />
21:          <Route path="todos/new" element={<TodoNewPage />} />
22:          <Route path="todos/:id" element={<TodoDetailPage />} />
23:          <Route path="todos/:id/edit" element={<TodoEditPage />} />
24:          <Route path="profile" element={<ProfilePage />} />
26:        <Route path="*" element={<NotFoundPage />} />
```

```bash
for p in / /login /todos /todos/new /todos/1 /todos/1/edit /profile /no-such-page; do
  printf "%-16s " $p; curl -s -o /dev/null -w '%{http_code}\n' https://cody-todo.vercel.app$p; done
```

```
/                200
/login           200
…
/no-such-page    200     ← 서버는 index.html을 주고, 화면의 404는 React Router가 그린다
```

**근거** — `App.tsx:26` `*`가 다른 라우트에 걸리지 않은 모든 주소를 `NotFoundPage`로 보냅니다. `NotFoundPage.tsx:5~13`이 현재 주소를 문구에 넣어 보여 줍니다. 새로고침해도 404가 나지 않는 것은 `vercel.json:2`의 rewrite가 모든 주소에 `index.html`을 주기 때문입니다. 공통 헤더는 `Layout.tsx:5~13`이 모든 라우트를 감싸서 붙입니다.

## 1-2. 목록 조회, 상세 조회, 등록, 수정, 삭제가 모두 정상 동작하는가?

> **한 줄 답** — 다섯 동작 모두 원격 Supabase를 기준으로 동작합니다. 테스트 계정으로 등록 → 상세 조회 → 수정 → 삭제 → 삭제 후 조회를 돌리면 마지막이 `null`입니다.

```bash
node crud.mjs   # 테스트 계정으로 supabase-js 직접 호출 (2026-11-28 실행)
```

```
login ok
create id=5
read explainer 실측
update is_done true
delete ok
read after delete null
```

**근거** — 다섯 동작은 `lib/todoApi.ts`의 함수 5개입니다.

| 동작 | 함수 | 화면 | 성공 후 |
|---|---|---|---|
| 목록 | `todoApi.ts:9~16` `fetchTodos` | `TodoListPage.tsx:14` | 카드 리스트 |
| 상세 | `todoApi.ts:18~24` `fetchTodo` | `TodoDetailPage.tsx:13~14` (`useParams`의 `id`) | 카드 + 등록일 |
| 등록 | `todoApi.ts:26~30` `createTodo` | `TodoNewPage.tsx:10~13` | 새 상세로 이동 + 알림 |
| 수정 | `todoApi.ts:32~37` `updateTodo` | `TodoEditPage.tsx:13~17` | 상세로 이동 + 알림 |
| 삭제 | `todoApi.ts:39~42` `deleteTodo` | `TodoDetailPage.tsx:20~32` | 목록으로 이동 + 알림 |

## 1-3. 로딩/에러/빈 상태가 모든 핵심 화면에서 일관된 방식으로 표시되는가?

> **한 줄 답** — 데이터를 불러오는 4개 화면(목록·상세·수정·프로필)이 모두 같은 컴포넌트 `AsyncContent`로 로딩 "불러오는 중…", 에러 "요청에 실패했습니다. 다시 시도하세요.", 빈 상태 "표시할 데이터가 없습니다."를 보여 줍니다.

```bash
grep -n '<AsyncContent' src/pages/*.tsx
grep -c -E 'spinner|요청에 실패|불러오는 중' src/pages/*.tsx
```

```
src/pages/ProfilePage.tsx:30:      <AsyncContent status={status} error={error} onRetry={refetch}>
src/pages/TodoDetailPage.tsx:44:      <AsyncContent status={status} error={error} onRetry={refetch}>
src/pages/TodoEditPage.tsx:25:      <AsyncContent status={status} error={error} onRetry={refetch}>
src/pages/TodoListPage.tsx:47:      <AsyncContent
src/pages/*.tsx  → 8개 파일 모두 0       ← 페이지가 직접 그린 스피너·에러 문구는 없다
```

**근거** — `AsyncContent.tsx:17~22`이 4갈래를 한 곳에서 고릅니다. 에러 화면에는 원인 문장(예: "네트워크 연결을 확인하세요.")과 "다시 시도" 버튼이 함께 나옵니다(`ErrorState.tsx:8~20`). 배포본에서 오프라인으로 바꾸고 목록으로 이동하면 헤더는 그대로 두고 데이터 자리에만 에러가 뜹니다(2026-11-28 실측).

## 1-4. 폼에서 필수값 검증, 에러 메시지 표시, 제출 중 상태 표시가 동작하는가?

> **한 줄 답** — 제목을 비우고 "등록"을 누르면 요청을 보내지 않고 제목 아래에 "제목을 입력하세요."가 뜹니다. 통과하면 버튼이 잠기고 "저장 중…" 스피너로 바뀌며, 저장이 실패하면 폼 위에 "저장에 실패했습니다. {원인}"이 뜹니다.

```bash
npx vitest run
```

```
 ✓ src/lib/validateTodo.test.ts (4 tests)
 Test Files  1 passed (1)
      Tests  4 passed (4)
```

**근거**

- 검증 — `validateTodo.ts:18~27` 제목 필수·100자, 설명 500자, 등록 시 지난 마감일 금지. 순수 함수라 위 테스트 4개로 확인합니다.
- 에러 표시 — `TodoForm.tsx:38~41`이 에러가 있으면 요청 없이 `setErrors`만 하고, `FormField.tsx:24~28`이 필드 바로 아래에 `role="alert"`로 그립니다.
- 제출 중 — `TodoForm.tsx:42`의 `submitting`이 `Button.tsx:24`에서 버튼을 잠그고 `Button.tsx:28~31`에서 스피너와 "저장 중…"으로 바꿉니다.
- 요청 실패 — `TodoForm.tsx:46~47`이 입력값은 그대로 두고 `Alert`를 띄웁니다(`TodoForm.tsx:58`).
- DB도 빈 제목을 막습니다: `crud.mjs`에서 `title: ''`로 넣으면 `23514 todos_title_check`(`README.md:82`의 `check` 제약).

## 1-5. 배포된 URL에서 CRUD를 포함한 모든 기능이 정상 동작하는가?

> **한 줄 답** — https://cody-todo.vercel.app 에서 라우트 8개가 모두 응답하고, 로그인 후 목록·등록·상세·수정·삭제가 동작합니다. 환경변수가 빠지면 조용히 깨지지 않고 앱이 시작할 때 바로 에러를 냅니다.

```bash
curl -s -o /dev/null -w '%{http_code}\n' https://cody-todo.vercel.app/todos/1   # 새로고침과 같은 요청
grep -c '^\.env' .gitignore ; git ls-files | grep env
```

```
200
3
.env.example        ← 저장소에 올라간 env 파일은 예시 1개뿐
```

**근거** — `supabase.ts:7~11`이 `VITE_SUPABASE_URL`·`VITE_SUPABASE_ANON_KEY`가 없으면 시작하자마자 throw합니다. 값은 Vercel 대시보드의 Environment Variables에 따로 등록했고(명세 155행), 키는 `.gitignore`에 `.env`가 있어 저장소에 없습니다. 로그인 없이 공개 키만으로 표를 읽으면 `42501 permission denied for table todos`가 나와(`README.md:98~99`), 키가 번들에 들어 있어도 데이터는 RLS가 지킵니다.

---

# 항목 2 — 구조 설계 (5)

## 2-1. 데이터 조회/갱신 흐름 중 최소 1개 이상이 커스텀 훅으로 분리되어 있고 왜 분리했는지 설명할 수 있는가?

> **한 줄 답** — 목록 조회·완료 토글은 `useTodos()`, 상세 조회는 `useTodo(id)`로 분리했습니다. 같은 데이터를 페이지 2곳씩 쓰기 때문에, 요청·상태 3개·재시도·늦은 응답 무시를 한 곳에만 두려고 분리했습니다.

### 코드 흐름

1. `useTodos.ts:8~13` — 상태 6개(`todos`, `status`, `error`, `actionError`, `pendingIds`, `reloadKey`)를 훅 안에 둡니다. 페이지는 이 상태를 만들지 않습니다.
2. `useTodos.ts:15~31` — 마운트 때와 `reloadKey`가 바뀔 때 `fetchTodos()`를 부르고, 결과에 따라 `success` 또는 `error`로 바꿉니다.
3. `useTodos.ts:34~38` — `refetch`는 로딩으로 바꾸고 `reloadKey`를 1 올립니다. 그러면 2번 effect가 다시 돕니다.
4. `useTodos.ts:42~57` — `toggleDone`이 서버를 갱신하고, 응답으로 받은 항목 하나만 목록에서 교체합니다.
5. `useTodos.ts:59` — 페이지에는 값과 함수만 돌려줍니다. 페이지는 `TodoListPage.tsx:14`처럼 꺼내 쓰기만 합니다.

### 왜 이렇게 했나

| 대안 | 무너지는 지점 | 이 프로젝트 |
|---|---|---|
| 페이지마다 `useEffect`로 직접 요청 | 목록 데이터를 쓰는 `TodoListPage`와 `ProfilePage`에 같은 코드가 2벌 생기고, 한쪽에서 늦은 응답 처리를 빠뜨리면 그 페이지만 깨집니다 | 훅 하나를 두 페이지가 씁니다 (`TodoListPage.tsx:14`, `ProfilePage.tsx:9`) |
| 전역 Context에 목록 저장 | 목록을 안 보는 화면에서도 상태가 살아 있고, 언제 다시 불러올지 따로 정해야 합니다 | 화면이 열릴 때 불러오고 닫히면 사라집니다 |
| 페이지가 `supabase`를 직접 호출 | 페이지가 요청 방법까지 알게 되어 화면 코드와 데이터 코드가 섞입니다 | 훅은 `lib/todoApi.ts`만 부르고, 페이지는 훅만 압니다 |

### 직접 확인

```bash
grep -nE 'useTodos\(\)|useTodo\(id\)' src/pages/*.tsx
```

```
src/pages/TodoEditPage.tsx:10:  const { todo, status, error, refetch } = useTodo(id); // 상세 페이지와 같은 훅 재사용
src/pages/TodoDetailPage.tsx:14:  const { todo, status, error, refetch } = useTodo(id);
src/pages/ProfilePage.tsx:9:  const { todos, status, error, refetch } = useTodos(); // 목록 페이지와 같은 훅 재사용
src/pages/TodoListPage.tsx:14:  const { todos, status, error, refetch, toggleDone, actionError, pendingIds } = useTodos();
```

## 2-2. pages, components, hooks(또는 lib)로 폴더가 분리되어 있고 이 구조를 선택한 이유를 설명할 수 있는가?

> **한 줄 답** — `pages`·`components`·`hooks`·`context`·`lib` 5개로 나눴고, 기준은 "무엇을 아는가"입니다. 컴포넌트는 props만 알고, 훅은 상태와 요청 시점을 알고, `lib`만 Supabase를 압니다. 그래서 의존이 위에서 아래로 한 방향으로만 흐릅니다.

### 코드 흐름

1. `README.md:58~65` — 폴더별 역할을 한 줄씩 적었습니다.
2. `pages/` (8) — 라우트 1개 = 파일 1개. 훅으로 데이터를 받고, 컴포넌트에 내려 주고, 이벤트 결과로 이동합니다(`TodoNewPage.tsx:10~13`).
3. `components/` (15) — URL도 Supabase도 모릅니다. 예를 들어 `TodoCard`는 링크 주소조차 `linkTo` prop으로 받습니다(`TodoCard.tsx:10`).
4. `hooks/` (3) — `useState`와 `useEffect`로 비동기 흐름을 관리합니다.
5. `context/` (2) — 여러 화면이 함께 쓰는 로그인 세션만 둡니다(`AuthProvider.tsx:8~9`).
6. `lib/` (7) — React와 무관한 코드: API 호출(`todoApi.ts`), 검증(`validateTodo.ts`), 타입, 날짜, 에러 문구.

### 왜 이렇게 했나

| 대안 | 무너지는 지점 | 이 프로젝트 |
|---|---|---|
| 기능별 폴더 (`todos/`, `auth/`) | 이 과제는 데이터가 할 일 1종이라 기능 폴더가 사실상 1개가 되어 나누는 의미가 없습니다 | 역할별로 나눠 명세 요구(명세 67~70행)와 1:1로 맞춥니다 |
| 컴포넌트에서 `supabase` 직접 호출 | `TodoCard`를 폼 미리보기에 재사용할 수 없습니다. 미리보기는 저장 전 데이터라 서버를 부르면 안 됩니다 | 컴포넌트에서 `supabase`를 import한 파일 0개 |
| 검증을 폼 컴포넌트 안에 | React를 띄워야 테스트할 수 있습니다 | `lib/validateTodo.ts`가 순수 함수라 `vitest`로 바로 테스트합니다 |

### 직접 확인

```bash
grep -rln "supabase" src/components src/hooks src/pages src/context
```

```
src/pages/LoginPage.tsx           ← 로그인 요청 1곳 (예외)
src/context/authContext.ts        ← 세션 타입 import
src/context/AuthProvider.tsx      ← 세션 구독
```

`components/`와 `hooks/`는 한 줄도 나오지 않습니다. 훅은 `lib/todoApi.ts`를 거쳐서만 Supabase에 닿습니다.

## 2-3. 최소 8개 이상의 재사용 컴포넌트가 있고 어떤 기준으로 컴포넌트를 나눴는지 구체적으로 말할 수 있는가?

> **한 줄 답** — 명세의 정의(prop 1개 이상을 받아 표시나 동작이 달라지는 컴포넌트)로 세면 12개입니다. 기준은 둘입니다: 같은 모양이 두 곳 이상에서 반복되면 뽑았고, 따로 바뀔 수 있는 책임 하나가 보이면 뽑았습니다.

### 코드 흐름

| 컴포넌트 | 달라지게 하는 prop | 뽑은 이유 | 위치 |
|---|---|---|---|
| `Button` | `variant`, `loading` | 반복: 제출·삭제·재시도·로그아웃 6곳 | `Button.tsx:10~38` |
| `FormField` | `label`, `error`, `hint` | 책임: 라벨-입력-에러 연결 | `FormField.tsx:13~31` |
| `Alert` | `type` | 반복: 성공 알림·실패 알림 | `Alert.tsx:8~15` |
| `Loading` | `message` | 반복: 데이터 로딩·세션 확인 | `Loading.tsx:1~8` |
| `ErrorState` | `message`, `onRetry` | 반복: 페이지 4곳의 실패 화면 | `ErrorState.tsx:8~20` |
| `EmptyState` | `message`, `action` | 반복: 빈 목록·검색 0건·404 | `EmptyState.tsx:8~15` |
| `AsyncContent` | `status`, `isEmpty` | 책임: 4갈래 분기 | `AsyncContent.tsx:17~22` |
| `FilterTabs` | `options`, `value`, `onChange` | 책임: 선택 상태 표시 | `FilterTabs.tsx:13~30` |
| `PriorityBadge` | `priority` | 책임: 값 → 라벨·색 | `PriorityBadge.tsx:3~5` |
| `TodoCard` | `todo`, `onToggle`, `linkTo` | 반복: 목록·상세·미리보기 | `TodoCard.tsx:14~48` |
| `TodoList` | `todos`, `onToggle` | 책임: 목록 렌더 | `TodoList.tsx:10~25` |
| `TodoForm` | `mode`, `initialValues`, `onSubmit` | 반복: 등록·수정 | `TodoForm.tsx:22~134` |

`Header`·`Layout`·`ProtectedRoute`도 `components/`에 있지만 prop이 없어 세지 않았습니다. README도 같은 기준으로 12개와 3개를 나눠 적었습니다(`README.md:67`).

### 왜 이렇게 했나

| 대안 | 무너지는 지점 | 이 프로젝트 |
|---|---|---|
| 페이지 하나에 마크업을 통째로 | 등록과 수정 화면이 같은 폼을 두 번 쓰고, 한쪽만 고쳐져 어긋납니다 | `TodoForm` 하나를 `mode`로 구분합니다 (`TodoForm.tsx:108`, `TodoForm.tsx:116`) |
| 아주 잘게 (`Label`, `Input`, `ErrorText` 각각) | 세 개를 매번 같이 쓰고 `id`를 손으로 맞춰야 합니다 | `FormField` 하나가 `htmlFor`와 에러 `id`를 맞춥니다 (`FormField.tsx:17`, `FormField.tsx:25`) |

같은 `TodoCard`가 prop 조합에 따라 세 모습이 됩니다: 목록은 `onToggle`+`linkTo`, 상세는 둘 다 없음, 미리보기도 둘 다 없음(`TodoList.tsx:15~20`, `TodoDetailPage.tsx:47`, `TodoForm.tsx:130`).

### 직접 확인

```bash
for f in src/components/*.tsx; do printf '%s ' "$(basename $f .tsx)";
  grep -qE 'export function [A-Z][A-Za-z]*\(\)' $f && echo 'props 없음' || echo 'props 있음'; done | sort -k2
```

```
Alert props 있음
…(12개)
TodoList props 있음
Header props 없음
Layout props 없음
ProtectedRoute props 없음
```

## 2-4. 로딩/에러/빈 상태 UI가 페이지마다 따로 구현되지 않고 공통 컴포넌트로 통일되어 있는지 코드에서 보여줄 수 있는가?

> **한 줄 답** — `AsyncContent` 한 컴포넌트가 4갈래를 고르고, 페이지는 `status`·`error`·`isEmpty`만 넘깁니다. 페이지 파일 8개에서 스피너나 에러 문구를 직접 쓴 곳은 0곳입니다.

### 코드 흐름

1. `types.ts:30~31` — 비동기 상태는 `'loading' | 'success' | 'error'` 3개뿐입니다. "빈 상태"는 따로 저장하지 않습니다.
2. `AsyncContent.tsx:17~22` — 3개 상태와 `isEmpty`를 받아 순서대로 고릅니다.

```tsx
if (status === 'loading') return <Loading />;
if (status === 'error') return <ErrorState message={error ?? undefined} onRetry={onRetry} />;
if (isEmpty) return <>{empty ?? <EmptyState />}</>;
return <>{children}</>;
```

3. `TodoListPage.tsx:47~53` — 목록 페이지는 `isEmpty={todos.length === 0}`을 계산해서 넘기고, 빈 상태에 "새 할 일 만들기" 버튼을 넣고 싶어서 `empty`만 바꿉니다.
4. `TodoDetailPage.tsx:44`, `TodoEditPage.tsx:25`, `ProfilePage.tsx:30` — 나머지 세 페이지는 같은 한 줄입니다.

### 왜 이렇게 했나

| 대안 | 무너지는 지점 | 이 프로젝트 |
|---|---|---|
| 페이지마다 `if (loading) …` 4줄 | 페이지 4개 × 분기 4개 = 16곳. 한 곳만 문구를 바꾸면 일관성이 깨집니다 | 문구는 `Loading.tsx:1`, `ErrorState.tsx:11`, `EmptyState.tsx:8` 한 곳씩 |
| `status`에 `'empty'`를 추가 | `status === 'empty'`인데 `todos`에 항목이 있는 모순 상태가 생길 수 있습니다 | 빈 상태는 `todos.length === 0`에서 계산되므로 모순이 생기지 않습니다 |

### 직접 확인

```bash
grep -n '<AsyncContent' src/pages/*.tsx ; grep -c -E 'spinner|요청에 실패|불러오는 중' src/pages/*.tsx
```

```
4개 페이지에서 <AsyncContent 사용 · 페이지 8개 파일 모두 0
```

## 2-5. 커스텀 훅으로 분리한 데이터 흐름이 1개 이상 있고 왜 훅으로 분리했는지 이유를 말할 수 있는가?

> **한 줄 답** — `useTodo(id)`가 대표입니다. 상세와 수정 두 페이지가 쓰는데, 주소의 `id`가 바뀔 때 이전 요청의 늦은 응답이 새 화면을 덮어쓰지 않게 막는 코드가 까다로워서, 그 처리를 훅 한 곳에만 두려고 분리했습니다.

### 코드 흐름

1. `TodoDetailPage.tsx:13~14` — 페이지는 주소에서 `id`를 꺼내 `useTodo(id)`에 넘기기만 합니다.
2. `useTodo.ts:15~21` — `/todos/1`에서 `/todos/2`로 가면 컴포넌트는 재사용되고 `id`만 바뀝니다. 렌더 중에 바로 로딩으로 되돌려 이전 할 일이 잠깐도 보이지 않게 합니다.
3. `useTodo.ts:23~39` — 의존성 `[id, reloadKey]`. `id`가 바뀌면 이전 effect의 정리 함수가 먼저 돌아 `ignore = true`가 되고(`useTodo.ts:37`), 늦게 도착한 1번 응답은 `if (ignore) return`에서 버려집니다(`useTodo.ts:27`).
4. `useTodo.ts:41~45` — `refetch`는 `useCallback`으로 참조를 고정해, 에러 화면의 "다시 시도" 버튼에 넘겨도 불필요하게 바뀌지 않습니다.

### 왜 이렇게 했나

| 대안 | 무너지는 지점 | 이 프로젝트 |
|---|---|---|
| 상세·수정 페이지에 같은 effect를 복사 | 경쟁 상태 처리(3번)를 한쪽에서 빠뜨리면 빠르게 이동할 때 다른 할 일의 내용이 보입니다 | 처리는 훅 1곳, 쓰는 곳은 2곳 |
| `ignore` 없이 요청 | 1번 요청이 2번보다 늦게 오면 화면이 `/todos/2`인데 할 일 1이 그려집니다 | 정리 함수가 오래된 응답을 버립니다 |

훅으로 빼면 페이지는 "무엇을 그릴지"만 남고, "언제 무엇을 요청할지"는 훅이 맡습니다. 2-1이 목록 쪽(`useTodos`)의 같은 이유입니다.

### 직접 확인

```bash
grep -n 'ignore' src/hooks/useTodo.ts
```

```
24:    let ignore = false;
27:        if (ignore) return;
32:        if (ignore) return;
37:      ignore = true; // 1번 응답이 늦게 와도 2번 화면을 덮어쓰지 않는다
```

---

# 항목 3 — React 원리 (4)

## 3-1. props와 state의 차이를 구분하고 상태를 어디에 두었는지 흐름을 따라가며 대답할 수 있는가?

> **한 줄 답** — state는 컴포넌트가 직접 바꾸는 값이고, props는 부모가 내려 줘서 읽기만 하는 값입니다. 상태는 그 값을 쓰는 컴포넌트 중 가장 아래에 두었고(29개), 아래 컴포넌트는 props로 받고 바꾸고 싶으면 콜백으로 위에 알립니다.

### 개념

state는 바뀌면 그 컴포넌트가 다시 렌더링되는 내 값입니다. props는 부모의 값이 나에게 전달된 것이라, 내가 고치면 부모와 어긋나므로 고치지 않습니다. 그래서 데이터는 위에서 아래로(props), 바꾸고 싶다는 요청은 아래에서 위로(콜백 props) 흐릅니다.

### 이 코드에서 그 개념이 보이는 줄

| 층 | 상태 | 위치 |
|---|---|---|
| URL | `id`(주소), 플래시 메시지(`history.state`) | `TodoDetailPage.tsx:13`, `useFlash.ts:9` |
| 전역 Context | `session`, `loading` | `AuthProvider.tsx:8~9` |
| 훅 | `todos`, `status`, `error`, `pendingIds` … | `useTodos.ts:8~13` |
| 페이지 | `filter`, `search` | `TodoListPage.tsx:16~17` |
| 폼 | `values`, `errors`, `submitting`, `submitError` | `TodoForm.tsx:23~26` |

완료 토글로 흐름을 따라가면:

1. `useTodos.ts:8` — `todos`의 주인은 훅입니다.
2. `TodoListPage.tsx:77` — 페이지가 `todos`와 `onToggle={toggleDone}`을 `TodoList`에 props로 내려 줍니다.
3. `TodoList.tsx:15~20` — `TodoList`가 각 `todo`를 `TodoCard`에 props로 내려 줍니다.
4. `TodoCard.tsx:23`, `TodoCard.tsx:26` — 카드는 `todo.is_done`을 읽어 체크 표시만 하고, 클릭되면 `onToggle(todo)`로 위에 알립니다. 카드 안에는 `useState`가 없습니다.
5. `useTodos.ts:47` — 주인인 훅이 `setTodos`로 바꾸면 위에서부터 다시 그려집니다.

### 이 원칙이 깨지면

카드가 `todo.is_done`을 자기 state로 복사해서 바꾸면, 서버 저장이 실패해도 카드는 완료로 보이고 목록 통계(`TodoListPage.tsx:29`)는 미완료로 셉니다. 같은 사실이 두 곳에 있으면 어긋납니다. 폼은 반대로 입력 중인 값을 부모가 알 필요가 없어서 `TodoForm` 안에만 두었고, 페이지는 저장 방법(`onSubmit`)만 props로 넘깁니다(`TodoNewPage.tsx:20`).

## 3-2. useEffect가 언제 실행되는지, 의존성 배열이 어떤 역할을 하는지 본인 코드 기준으로 짚어가며 답변할 수 있는가?

> **한 줄 답** — `useEffect`는 화면이 그려진 뒤에 실행되고, 의존성 배열의 값이 지난 렌더와 달라졌을 때만 다시 실행됩니다. 이 프로젝트에는 4곳이 있고, 데이터 요청은 "무엇이 바뀌면 다시 가져와야 하는가"를 의존성 배열에 적는 방식으로 썼습니다.

### 코드 흐름

| 위치 | 의존성 | 실행 시점 | 정리 함수 |
|---|---|---|---|
| `AuthProvider.tsx:11~19` | `[]` | 앱이 처음 뜰 때 1번 | 세션 구독 해제 (`AuthProvider.tsx:18`) |
| `useTodos.ts:15~31` | `[reloadKey]` | 목록 화면이 열릴 때 + "다시 시도"마다 | 늦은 응답 무시 (`useTodos.ts:29`) |
| `useTodo.ts:23~39` | `[id, reloadKey]` | 상세가 열릴 때 + 주소의 `id`가 바뀔 때 + "다시 시도"마다 | 늦은 응답 무시 (`useTodo.ts:37`) |
| `useFlash.ts:12~14` | `[incoming, location.pathname, navigate]` | 플래시 메시지를 받았을 때 | 없음 |

1. **실행 순서** — 렌더링(JSX 계산) → 화면 반영 → effect 실행. 그래서 첫 화면은 항상 `status = 'loading'`(`useTodos.ts:9`)으로 스피너가 먼저 보이고, 그 뒤에 요청이 나갑니다.
2. **의존성 배열** — React가 렌더마다 배열 값을 이전과 비교합니다. `useTodo`의 `[id, reloadKey]`는 "할 일 번호가 바뀌거나 재시도를 누르면 다시 가져와라"는 뜻입니다. `id`를 빼면 `/todos/1`에서 `/todos/2`로 가도 1번 내용이 남습니다.
3. **정리 함수** — 다음 effect가 돌기 전, 또는 화면에서 사라질 때 실행됩니다. 요청 effect에서는 `ignore = true`로 오래된 응답을 버립니다.
4. **재시도** — `refetch`(`useTodos.ts:34~38`)는 `reloadKey`만 1 올립니다. 배열 값이 바뀌었으니 effect가 다시 돕니다. effect를 직접 호출하는 방법은 없고, 의존성을 바꾸는 것이 유일한 방법입니다.

### 왜 이렇게 했나

| 대안 | 무너지는 지점 | 이 프로젝트 |
|---|---|---|
| 의존성 배열 생략 | 렌더마다 실행 → `setTodos` → 다시 렌더 → 다시 요청, 무한 반복입니다 | 배열을 항상 적습니다 |
| `[]`만 쓰고 재시도는 effect 밖에서 요청 | 같은 요청 코드가 두 곳에 생깁니다 | `reloadKey`를 의존성에 넣어 요청 코드는 1곳 |
| 로딩 전환을 effect 안에서 | effect 안 `setState`는 렌더 한 번을 더 부르고 린트(`set-state-in-effect`)에 걸립니다 | 로딩 전환은 원인 이벤트(재시도 클릭)에서 합니다 (`useTodos.ts:33~35`) |

### 직접 확인

```bash
grep -rn '}, \[' src --include='*.ts' --include='*.tsx' | grep -E 'useTodo|useFlash|AuthProvider'
```

```
src/context/AuthProvider.tsx:19:  }, []);
src/hooks/useFlash.ts:14:  }, [incoming, location.pathname, navigate]);
src/hooks/useTodos.ts:31:  }, [reloadKey]); // 마운트 시 1회 + refetch()로 reloadKey가 바뀔 때마다
src/hooks/useTodo.ts:39:  }, [id, reloadKey]); // URL의 id가 바뀌거나 refetch()가 호출되면 다시 요청
…
```

개발 모드에서는 `StrictMode`(`main.tsx:9`)가 effect를 일부러 두 번 실행합니다. 정리 함수가 있어서 결과는 같습니다.

## 3-3. 비동기 데이터 요청 시 로딩/성공/실패/빈 상태를 React에서 어떤 방식으로 처리했는지 보여주고 설명할 수 있는가?

> **한 줄 답** — 상태는 `loading`·`success`·`error` 3개만 저장하고, 빈 상태는 `success`이면서 데이터가 0건인 경우로 계산합니다. 요청 결과로 상태를 바꾸면 `AsyncContent`가 4갈래 중 하나를 그립니다.

### 코드 흐름

1. `types.ts:30~31` — `Status = 'loading' | 'success' | 'error'`. 주석에 "빈 상태는 success + 데이터 0건으로 파생한다"고 적었습니다.
2. `useTodos.ts:9` — 시작값은 `loading`입니다. 화면이 처음 뜨는 순간부터 스피너가 보입니다.
3. `useTodos.ts:17~21` — 성공하면 `setTodos(data)`와 `setStatus('success')`.
4. `useTodos.ts:23~26` — 실패하면 `toMessage`로 한국어 문장을 만들어 `setError`, 그리고 `setStatus('error')`.
5. `TodoListPage.tsx:51` — 빈 상태는 저장하지 않고 `isEmpty={todos.length === 0}`으로 계산합니다.
6. `AsyncContent.tsx:18~21` — 로딩 → 에러 → 빈 → 성공 순서로 하나를 고릅니다.
7. `TodoListPage.tsx:74~78` — 성공했는데 필터·검색 결과가 0건이면 "조건에 맞는 할 일이 없습니다."로, 전체가 빈 상태와 구분합니다.

실패 원인은 `toMessage.ts:2~8`이 사람이 읽을 문장으로 바꿉니다. 예: `Failed to fetch` → "네트워크 연결을 확인하세요.", RLS 거부 → "권한이 없습니다. 다시 로그인해 주세요."

### 왜 이렇게 했나

| 대안 | 무너지는 지점 | 이 프로젝트 |
|---|---|---|
| `isLoading`, `isError` 불리언 2개 | 둘 다 `true`인 상태가 가능합니다 | 하나의 `status` 값이라 동시에 두 상태가 될 수 없습니다 |
| `'empty'`를 상태로 저장 | 데이터와 상태가 따로 놀 수 있습니다 | 데이터에서 계산합니다 |
| 실패를 `console.error`만 | 명세 101행 "실패 사실이 화면에 표시"를 못 지킵니다 | 원인 문장 + "다시 시도" 버튼 (`ErrorState.tsx:11~17`) |

### 직접 확인

배포본에 로그인한 뒤 개발자 도구에서 네트워크를 Offline으로 바꾸고 "목록"을 누르면 "요청에 실패했습니다. 다시 시도하세요. / 네트워크 연결을 확인하세요. [다시 시도]"가 뜹니다. 온라인으로 돌리고 "다시 시도"를 누르면 스피너 → 목록 순으로 바뀝니다(2026-11-28 실측).

## 3-4. 상태 변경이 화면 변화로 이어지는 지점을 3군데 이상 코드에서 짚어가며 설명할 수 있는가?

> **한 줄 답** — 8곳입니다. 대표 3곳은 필터 탭 클릭 → 목록 걸러짐, 폼 입력 → 미리보기 카드 변경, 저장 성공 → 상세에 알림 표시입니다.

### 코드 흐름

| 이벤트 | 바뀌는 상태 | 화면 변화 | 위치 |
|---|---|---|---|
| 필터 탭 클릭 | `filter` | 목록이 걸러지고 탭이 강조됩니다 | `FilterTabs.tsx:22`, `TodoListPage.tsx:16~27` |
| 검색어 입력 | `search` | 제목·설명에 검색어가 있는 것만 남습니다 | `TodoListPage.tsx:70`, `TodoListPage.tsx:25` |
| 폼 입력 | `values` | 미리보기 카드와 글자 수(`0/100`)가 즉시 바뀝니다 | `TodoForm.tsx:29~32`, `TodoForm.tsx:53`, `TodoForm.tsx:60` |
| 완료 체크 | `pendingIds` → `todos` | 체크박스가 잠겼다가 카드가 완료 모양으로 바뀝니다 | `useTodos.ts:44~47`, `TodoCard.tsx:18`, `TodoCard.tsx:24` |
| 제출 클릭 | `submitting` | 버튼이 "저장 중…" 스피너로 바뀝니다 | `TodoForm.tsx:42`, `Button.tsx:28~31` |
| 저장 성공 | `history.state.flash` | 상세 화면 위에 "할 일을 등록했습니다." | `TodoNewPage.tsx:12`, `useFlash.ts:9~10`, `TodoDetailPage.tsx:41` |
| 로그인 | `session` (전역) | 헤더가 "로그인"에서 "목록·새 할 일·내 정보·로그아웃"으로 | `AuthProvider.tsx:14~15`, `Header.tsx:16~29` |
| 다시 시도 클릭 | `status` | 에러 → 스피너 → 목록 | `useTodos.ts:34~38`, `AsyncContent.tsx:18` |

대표 하나를 줄 단위로 따라가면 (필터):

1. `FilterTabs.tsx:22` — 탭 버튼 `onClick`이 `onChange(opt.value)`를 부릅니다.
2. `TodoListPage.tsx:57` — `onChange`는 `setFilter`입니다. `filter` 상태가 `'done'`으로 바뀝니다.
3. `TodoListPage.tsx:20~27` — 다시 렌더링되며 `useMemo`가 의존성 `[todos, filter, search]` 중 `filter`가 바뀐 것을 보고 `filtered`를 다시 계산합니다.
4. `TodoListPage.tsx:77` — `TodoList`가 새 `filtered`로 그려지고, `FilterTabs.tsx:20`에서 선택된 탭에 `is-active`가 붙습니다.

### 왜 이렇게 했나

| 대안 | 무너지는 지점 | 이 프로젝트 |
|---|---|---|
| 걸러진 목록을 state로 저장 | `todos`가 바뀔 때(토글) 걸러진 목록도 손으로 다시 맞춰야 합니다 | `filtered`는 계산값이라 항상 최신입니다 |
| DOM을 직접 숨기기 (`style.display`) | React가 모르는 변경이라 다음 렌더에서 덮입니다 | 상태만 바꾸고 화면은 React가 다시 그립니다 |

---

# 항목 4 — 흐름 종합 (2)

## 4-1. 하나의 기능이 동작하기까지 라우팅 → 컴포넌트 → 상태 → 이벤트 → 렌더링이 어떻게 이어지는지 설명할 수 있는가?

> **한 줄 답** — "목록에서 할 일 완료 체크" 하나로 보면: 주소 `/todos`가 `TodoListPage`를 고르고 → 페이지가 `TodoList`·`TodoCard`를 조립하고 → 데이터는 `useTodos`가 갖고 → 체크박스 클릭이 `onToggle`로 올라가 → 서버 응답 후 `setTodos`가 바뀐 카드 하나만 다시 그립니다.

### 코드 흐름

1. **라우팅** `App.tsx:19~20` — `/todos`는 `ProtectedRoute` 안에 있습니다. `ProtectedRoute.tsx:12~14`가 세션을 확인하고, 있으면 `<Outlet />` 자리에 `TodoListPage`를 그립니다.
2. **컴포넌트** `TodoListPage.tsx:47~79` — `AsyncContent` 안에 `FilterTabs`, 검색창, `TodoList`를 놓습니다. `TodoList`는 할 일마다 `TodoCard`를 만듭니다(`TodoList.tsx:13~21`).
3. **상태** `useTodos.ts:8`, `useTodos.ts:15~31` — 페이지가 열리면 effect가 목록을 불러와 `todos`에 넣습니다. 이 값이 props로 카드까지 내려갑니다.
4. **이벤트** `TodoCard.tsx:26` — 사용자가 체크박스를 누르면 `onChange`가 `onToggle(todo)`를 부릅니다. 이 함수는 훅의 `toggleDone`입니다(`TodoListPage.tsx:77`).
5. **상태 변경** `useTodos.ts:44` — 먼저 `pendingIds`에 id를 넣어 그 체크박스를 잠급니다(`TodoCard.tsx:24`, 응답 전 재클릭 방지). `useTodos.ts:46~47` — 서버가 돌려준 항목으로 그 하나만 교체합니다.
6. **렌더링** `TodoCard.tsx:18` — 바뀐 카드에는 `is-done` 클래스가 붙고, 탭의 개수(`TodoListPage.tsx:59~61`)도 다시 계산됩니다. `toggleDone`은 의존성 `[]`로 참조가 고정돼 있어서(`useTodos.ts:42`, `useTodos.ts:57`) 다른 카드는 `memo`(`TodoCard.tsx:52`)가 다시 그리지 않습니다.

### 왜 이렇게 했나

| 대안 | 무너지는 지점 | 이 프로젝트 |
|---|---|---|
| 클릭 즉시 화면부터 바꾸기 (낙관적 업데이트) | 저장이 실패하면 되돌리는 코드가 필요합니다 | 응답 후에 바꾸고, 그동안 체크박스를 잠급니다. 실패하면 목록 위에 "상태 변경에 실패했습니다." (`TodoListPage.tsx:45`) |
| 토글 후 목록 전체 다시 요청 | 요청 2번, 스피너 깜빡임 | 응답 항목 1개만 교체 (`useTodos.ts:47`) |
| `toggleDone`이 `todos`를 직접 읽음 | 의존성에 `todos`가 들어가 매번 새 함수 → 모든 카드가 다시 렌더 | 함수형 업데이트 `prev =>`로 `todos`를 읽지 않습니다 |

### 직접 확인

React DevTools 설정에서 "Highlight updates when components render"를 켜고 체크박스 하나를 누릅니다. 카드 중에서는 누른 카드 하나만 테두리가 깜빡여야 합니다(이 문서 작성 시점에는 수동 확인 전).

## 4-2. Supabase 또는 Firebase를 선택한 이유와 연동하면서 겪은 어려움을 구체적으로 말할 수 있는가?

> **한 줄 답** — 할 일은 표 한 장으로 표현되는 데이터라 관계형 DB(Postgres)인 Supabase를 골랐고, 인증과 행 단위 권한(RLS)까지 SQL 한 곳에서 관리할 수 있었습니다. 어려움은 "실패해도 예외를 던지지 않는다", "권한 때문에 0건이 되어도 에러가 아니다", "새로고침 직후 세션이 아직 없다", "오프라인 로그아웃이 조용히 실패한다" 네 가지였습니다.

### 선택한 이유

| | Firebase (Firestore) | Supabase ← 선택 |
|---|---|---|
| 데이터 모델 | 문서·컬렉션 | Postgres 테이블 |
| 입력 제약 | 클라이언트·Rules에서 | `check` 제약 (`README.md:82~84`) |
| 권한 | Security Rules 문법 | SQL 정책 하나 (`README.md:93~96`) |
| 판정 | 할 일 표 1장에는 문서 모델의 이점이 적습니다 | 제약과 권한을 SQL로 같이 봅니다 |

### 겪은 어려움과 해결

1. **실패해도 throw하지 않습니다.** supabase-js는 `{ data, error }`를 돌려줘서, `try/catch`만 쓰면 실패가 성공처럼 지나갑니다. → `todoApi.ts:6~7`에 이유를 적고, 함수 5개가 모두 `if (error) throw error`로 바꿉니다(`todoApi.ts:14`). 그래서 훅의 `.catch`와 폼의 `try/catch`가 실패를 받습니다.
2. **남의 할 일을 수정하면 에러가 아니라 0건입니다.** RLS는 정책에 맞지 않는 행을 "안 보이게" 하므로, 업데이트가 0건이 되고 에러는 없습니다. → `.maybeSingle()`로 받고 결과가 없으면 "할 일을 찾을 수 없습니다."를 던집니다(`todoApi.ts:33~35`). `/todos/abc`처럼 숫자가 아닌 주소는 요청 전에 막습니다(`todoApi.ts:19`).
3. **새로고침 직후에는 세션이 아직 없습니다.** 저장된 세션을 읽기 전에 보호 라우트가 판단하면 로그인한 사용자도 매번 `/login`으로 튕깁니다. → `AuthProvider`가 `loading`을 두고(`AuthProvider.tsx:9`, `AuthProvider.tsx:14~17`), 보호 라우트는 확인이 끝날 때까지 "로그인 상태 확인 중…"을 보여 줍니다(`ProtectedRoute.tsx:11~12`).
4. **오프라인에서 로그아웃이 조용히 실패했습니다.** 기본값 `scope: 'global'`은 서버 요청이 실패하면 로컬 세션도 남겨 둡니다. → `scope: 'local'`로 이 기기의 세션을 먼저 지우게 했습니다(`AuthProvider.tsx:26~31`, 커밋 `fb25fa4`).

그 밖에, 배포 환경에서 환경변수가 빠지면 요청마다 알 수 없는 에러가 나는 대신 시작하자마자 원인을 말하게 했습니다(`supabase.ts:6~11`).

### 직접 확인

```bash
node crud.mjs   # 테스트 계정 (2026-11-28 실행)
```

```
distinct owners visible 1      ← 다른 사용자의 할 일은 조회 결과에 없다 (RLS)
empty title 23514 new row for relation "todos" violates check constraint "todos_title_check"
```

```bash
curl -s "$VITE_SUPABASE_URL/rest/v1/todos?select=id" -H "apikey: $VITE_SUPABASE_ANON_KEY"   # 로그인 없이
```

```
{"code":"42501", … "message":"permission denied for table todos"}
```
