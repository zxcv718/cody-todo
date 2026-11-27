# B4-2 구현 계획 — 할 일 관리 SPA (React + TypeScript + Supabase)

> 기준 문서: `B4-2 버튼 누르면 화면이 스르륵 바뀌는 요즘 웹사이트 만들기.md`
> 결정 사항: 주제 **할 일 관리(todos)** · 백엔드 **Supabase** · 언어 **TypeScript** · 보너스 3종 모두 포함

---

## 0. 한눈에 보기

| 항목 | 선택 | 이유 (평가 때 말할 것) |
|---|---|---|
| 빌드 도구 | Vite + `react-ts` 템플릿 | CRA 지원 종료, 설정 없이 바로 시작 |
| React | 19.x (요구사항 "18 이상" 충족) | 템플릿 기본값 |
| 라우터 | `react-router` v7 (Declarative mode: `<BrowserRouter>` + `<Routes>`) | 중첩 라우트 + `<Outlet>`으로 공통 레이아웃/보호 라우트 표현이 쉬움 |
| 백엔드 | `@supabase/supabase-js` v2 | Postgres 테이블이라 스키마가 SQL로 명확, Auth와 RLS를 같은 SDK로 처리 |
| 스타일 | 순수 CSS (`index.css` 하나 + 필요 시 CSS Modules) | 추가 의존성 0, 평가 중심은 구조 |
| 전역 상태 | Context API (`AuthContext`) | 보너스 1. 라이브러리 없이 충분 |
| 테스트 | Vitest 1개 파일 (`validateTodo`) | 순수 함수인 검증 로직만 자동 검사 |
| 배포 | Vercel | Vite 자동 감지, 환경변수 대시보드 |

**추가하지 않는 것**: 상태관리 라이브러리(Redux/Zustand), React Query, 폼 라이브러리, UI 키트.
→ 과제 목표가 "useState/useEffect로 직접 흐름을 만들고 설명하기"이므로 라이브러리가 그 흐름을 숨기면 오히려 감점 요인.

---

## 1. 데이터 설계 (Supabase)

### 1-1. 테이블 SQL — Supabase Dashboard → SQL Editor에서 실행

```sql
create table public.todos (
  id          bigint generated always as identity primary key,
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  title       text not null check (char_length(title) between 1 and 100),
  description text not null default '' check (char_length(description) <= 500),
  priority    text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  due_date    date,
  is_done     boolean not null default false,
  created_at  timestamptz not null default now()
);

alter table public.todos enable row level security;

-- 보너스 3(인증)과 짝: 로그인한 본인 행만 CRUD 가능
create policy "own todos" on public.todos
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
```

- `user_id default auth.uid()` → 클라이언트가 insert 시 user_id를 보낼 필요 없음 (위조 불가).
- DB `check` 제약 = 최후 방어선. 프론트 검증(`validateTodo`)과 규칙을 맞춰 둔다.
- `updated_at`은 생략 (화면에서 쓸 곳 없음. 필요해지면 트리거로 추가).

### 1-2. Auth 설정 (Dashboard → Authentication)

- **Email provider 사용**, 평가자가 바로 가입할 수 있도록 **"Confirm email" 끄기** (켜두면 메일 인증 없이는 로그인 불가 → 평가 실패 위험).
- 배포 후 **URL Configuration → Site URL**을 Vercel 주소로 변경.
- README에 테스트 계정(예: `test@example.com / test1234!`)도 적어 둔다.

### 1-3. 프론트 타입 (`src/lib/types.ts`)

```ts
export type Priority = 'low' | 'medium' | 'high';

export interface Todo {
  id: number;
  title: string;
  description: string;
  priority: Priority;
  due_date: string | null;   // 'YYYY-MM-DD'
  is_done: boolean;
  created_at: string;
}

// 폼이 다루는 값 (서버가 채우는 id/created_at/user_id 제외)
export type TodoInput = Pick<Todo, 'title' | 'description' | 'priority' | 'due_date' | 'is_done'>;

export type Status = 'loading' | 'success' | 'error';
```

---

## 2. 라우트 설계 (7개 + 404)

| 경로 | 페이지 | 보호 | 핵심 동작 |
|---|---|---|---|
| `/` | `HomePage` | ✗ | 서비스 소개, 로그인/목록으로 가는 CTA |
| `/login` | `LoginPage` | ✗ | 로그인/회원가입 토글, 성공 시 원래 가려던 곳으로 복귀 |
| `/todos` | `TodoListPage` | ✓ | 목록 조회, 상태 필터 + 검색, 완료 토글 |
| `/todos/new` | `TodoNewPage` | ✓ | 등록 폼 → 성공 시 상세로 이동 |
| `/todos/:id` | `TodoDetailPage` | ✓ | 상세 조회(라우트 파라미터), 삭제 → 목록 이동 |
| `/todos/:id/edit` | `TodoEditPage` | ✓ | 기존 값 채운 수정 폼 → 성공 시 상세로 이동 |
| `/profile` | `ProfilePage` | ✓ | 이메일, 내 할 일 통계(전체/완료/진행), 로그아웃 |
| `*` | `NotFoundPage` | ✗ | 잘못된 주소 안내 + 홈 링크 |

### 라우트 트리 (`src/App.tsx`)

```tsx
<Routes>
  <Route element={<Layout />}>                      {/* 공통 헤더/네비 */}
    <Route index element={<HomePage />} />
    <Route path="login" element={<LoginPage />} />
    <Route element={<ProtectedRoute />}>            {/* 보너스 3: 보호 라우트 */}
      <Route path="todos" element={<TodoListPage />} />
      <Route path="todos/new" element={<TodoNewPage />} />
      <Route path="todos/:id" element={<TodoDetailPage />} />
      <Route path="todos/:id/edit" element={<TodoEditPage />} />
      <Route path="profile" element={<ProfilePage />} />
    </Route>
    <Route path="*" element={<NotFoundPage />} />
  </Route>
</Routes>
```

> `todos/new`와 `todos/:id`는 React Router가 정적 세그먼트를 우선 매칭하므로 순서 상관없이 충돌하지 않는다. `/todos/abc`처럼 숫자가 아닌 id는 상세 페이지에서 "없는 할 일" 처리.

---

## 3. 폴더 구조

```
cody_react/
├─ .env                  # git 제외 (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY)
├─ .env.example          # 키 이름만 커밋
├─ .gitignore            # .env, .env.* , !.env.example 포함 확인
├─ vercel.json           # SPA rewrite
├─ README.md
└─ src/
   ├─ main.tsx           # createRoot → <BrowserRouter><AuthProvider><App/></AuthProvider></BrowserRouter>
   ├─ App.tsx            # 라우트 정의만
   ├─ index.css
   ├─ lib/               # React와 무관한 순수 코드
   │  ├─ supabase.ts     # createClient + env 누락 시 즉시 throw
   │  ├─ todoApi.ts      # fetchTodos / fetchTodo / createTodo / updateTodo / deleteTodo
   │  ├─ validateTodo.ts # 순수 검증 함수
   │  ├─ validateTodo.test.ts
   │  └─ types.ts
   ├─ hooks/             # React 상태 + 부수효과를 묶은 커스텀 훅
   │  ├─ useTodos.ts     # 목록 조회 + 완료 토글
   │  └─ useTodo.ts      # 상세 조회(id)
   ├─ context/
   │  └─ AuthContext.tsx # session 전역 상태 + useAuth()
   ├─ components/        # 재사용 UI (라우트를 모름)
   │  ├─ Layout.tsx  Header.tsx  ProtectedRoute.tsx
   │  ├─ Button.tsx  TextField.tsx  Alert.tsx
   │  ├─ Loading.tsx  ErrorState.tsx  EmptyState.tsx  AsyncContent.tsx
   │  ├─ FilterTabs.tsx  PriorityBadge.tsx
   │  └─ TodoCard.tsx  TodoList.tsx  TodoForm.tsx
   └─ pages/             # 라우트 1개 = 파일 1개, 데이터 연결 담당
      ├─ HomePage.tsx  LoginPage.tsx  ProfilePage.tsx  NotFoundPage.tsx
      └─ TodoListPage.tsx  TodoDetailPage.tsx  TodoNewPage.tsx  TodoEditPage.tsx
```

**분리 기준 (평가 항목 2 답변용)**
- `pages`: URL과 1:1. 훅으로 데이터를 가져오고, 컴포넌트에 props로 내려주고, 이벤트 결과로 `navigate` 한다. → "무엇을 보여줄지" 결정
- `components`: props만 받아 그린다. supabase도 router 파라미터도 모른다. → "어떻게 보여줄지" 결정
- `hooks`: 상태 + `useEffect` 비동기 흐름을 페이지에서 떼어냄 → 페이지는 "결과(status/data)"만 소비
- `lib`: React 없이도 돌아가는 코드(API 호출, 검증) → 단위 테스트 가능

---

## 4. 재사용 컴포넌트 목록 (요구 8개 → 계획 15개)

| 컴포넌트 | 주요 props | prop에 따라 달라지는 것 |
|---|---|---|
| `Button` | `variant: 'primary'\|'danger'\|'ghost'`, `loading`, 기본 button props | 색상, `loading`이면 disabled + "처리 중…" |
| `TextField` | `label`, `error`, `multiline`, input props | `error` 있으면 빨간 테두리 + 메시지, `multiline`이면 textarea |
| `Alert` | `type: 'success'\|'error'`, `children` | 색상/아이콘 (폼 상단 에러, 저장 성공 알림) |
| `Loading` | `message?` | 스피너 + 문구 |
| `ErrorState` | `message`, `onRetry?` | "요청에 실패했습니다. 다시 시도하세요." + 재시도 버튼 |
| `EmptyState` | `message`, `action?` | "표시할 데이터가 없습니다." + 선택적 CTA(새 할 일) |
| `AsyncContent` | `status`, `error`, `isEmpty`, `onRetry`, `emptyMessage`, `children` | **로딩/에러/빈/성공 4분기를 한 곳에서** |
| `FilterTabs` | `options`, `value`, `onChange` | 선택된 탭 강조 |
| `PriorityBadge` | `priority` | 색상/라벨(낮음·보통·높음) |
| `TodoCard` | `todo`, `onToggle?`, `linkTo?` | 완료 시 취소선, 마감 지남 표시, 링크 여부 (미리보기 재사용) |
| `TodoList` | `todos`, `onToggle` | 카드 목록 렌더 |
| `TodoForm` | `initialValues`, `submitLabel`, `onSubmit` | 등록/수정 겸용 |
| `Header` | (AuthContext 소비) | 로그인 여부로 메뉴 변경 |
| `Layout` | — | 헤더 + `<Outlet/>` |
| `ProtectedRoute` | — | 세션 없으면 `/login` 리다이렉트 |

### 핵심: `AsyncContent` — 로딩/에러/빈 상태 통일 (평가 항목 1·2·3)

```tsx
interface Props {
  status: Status;
  error?: string | null;
  isEmpty?: boolean;
  emptyMessage?: string;
  onRetry?: () => void;
  children: React.ReactNode;
}

export function AsyncContent({ status, error, isEmpty, emptyMessage, onRetry, children }: Props) {
  if (status === 'loading') return <Loading />;
  if (status === 'error') return <ErrorState message={error ?? '요청에 실패했습니다. 다시 시도하세요.'} onRetry={onRetry} />;
  if (isEmpty) return <EmptyState message={emptyMessage ?? '표시할 데이터가 없습니다.'} />;
  return <>{children}</>;
}
```

목록·상세·수정·프로필 4개 페이지가 전부 이 컴포넌트로 감싼다 → "페이지마다 따로 만들지 않았다"를 코드 한 줄로 증명.

---

## 5. 상태 설계 — 어디에 무엇을 두나

| 상태 | 위치 | 종류 | 왜 거기? |
|---|---|---|---|
| `session` / `user` | `AuthContext` | 전역 | 헤더·보호 라우트·프로필이 모두 필요 (props drilling 회피) |
| 목록 `todos`, `status`, `error` | `useTodos()` (→ `TodoListPage`, `ProfilePage`) | 서버 데이터 | 페이지 단위로 필요, 다른 화면과 공유 안 함 |
| 상세 `todo`, `status`, `error` | `useTodo(id)` (→ 상세/수정 페이지) | 서버 데이터 | id가 바뀌면 다시 받아야 함 |
| `filter`, `search` | `TodoListPage` | UI | 목록 페이지에서만 의미, URL 공유 불필요 |
| 폼 `values`, `errors`, `submitting`, `submitError` | `TodoForm` 내부 | 로컬 | 폼 바깥은 "최종 제출값"만 알면 됨 |
| 저장/삭제 성공 알림 | `navigate(to, { state: { flash } })` → 도착 페이지가 `location.state` 읽음 | 라우터 상태 | 페이지 이동을 건너는 1회성 메시지. 전역 토스트 시스템은 과함 |

**흐름 방향**
- 하향(props): Page → `TodoList` → `TodoCard`로 `todo` 데이터와 `onToggle` 함수 전달
- 상향(콜백): `TodoCard` 체크박스 클릭 → `onToggle(id)` 호출 → 상태 소유자(`useTodos`)가 갱신 → 다시 하향 렌더
- 폼: `TodoForm`이 `onSubmit(values)` 콜백으로 값만 올림 → 페이지가 API 호출 + 이동 결정

---

## 6. 커스텀 훅 상세

### 6-1. `useTodos()` — 목록

```ts
export function useTodos() {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [status, setStatus] = useState<Status>('loading');
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let ignore = false;                 // 언마운트/재요청 시 늦게 온 응답 무시
    setStatus('loading');
    fetchTodos()
      .then((data) => { if (!ignore) { setTodos(data); setStatus('success'); } })
      .catch((e) => { if (!ignore) { setError(toMessage(e)); setStatus('error'); } });
    return () => { ignore = true; };
  }, [reloadKey]);                      // 마운트 시 1회 + refetch() 호출 시

  const refetch = useCallback(() => setReloadKey((k) => k + 1), []);

  const toggleDone = useCallback(async (id: number) => {
    const target = todos.find((t) => t.id === id);   // ponytail: todos 의존 → 콜백이 매번 새로 생김. 문제되면 setTodos(prev=>...) 패턴으로
    if (!target) return;
    const updated = await updateTodo(id, { is_done: !target.is_done });
    setTodos((prev) => prev.map((t) => (t.id === id ? updated : t)));
  }, [todos]);

  return { todos, status, error, refetch, toggleDone };
}
```

### 6-2. `useTodo(id)` — 상세

- 의존성 `[id]` → `/todos/1`에서 `/todos/2`로 이동하면 컴포넌트는 재사용되지만 effect가 다시 실행되어 새 데이터를 받음. **평가 항목 3 "의존성 배열 역할" 설명의 핵심 예시.**
- `ignore` 플래그 → 1번 응답이 2번 응답보다 늦게 와도 화면에 1번이 덮어쓰지 않음 (race condition 방지).
- 숫자가 아닌 id / 없는 id → `status: 'error'`, 메시지 "할 일을 찾을 수 없습니다."

### 6-3. 왜 훅으로 뺐나 (평가 답변)
1. 상세·수정 두 페이지가 같은 `useTodo(id)` 재사용, 목록·프로필이 같은 `useTodos()` 재사용
2. 페이지 컴포넌트에 `useEffect`·`ignore`·`try/catch`가 사라지고 "status에 따라 그린다"만 남음
3. 로딩/에러 상태 모양(`{status, error}`)이 모든 데이터 훅에서 동일 → `AsyncContent`에 그대로 꽂힘

### 6-4. `lib/todoApi.ts`

```ts
export async function fetchTodos(): Promise<Todo[]> {
  const { data, error } = await supabase.from('todos').select('*').order('created_at', { ascending: false });
  if (error) throw error;
  return data;
}
export async function fetchTodo(id: number) { /* .eq('id', id).single() */ }
export async function createTodo(input: TodoInput) { /* .insert(input).select().single() */ }
export async function updateTodo(id: number, patch: Partial<TodoInput>) { /* .update(patch).eq('id', id).select().single() */ }
export async function deleteTodo(id: number) { /* .delete().eq('id', id) */ }
```

> Supabase는 실패해도 **throw하지 않고 `{ error }`를 돌려준다.** 여기서 `throw`로 바꿔야 훅의 `.catch`가 동작한다. → 평가 항목 4 "연동하며 겪은 어려움" 소재.

---

## 7. 폼 UX (`TodoForm`)

### 필드
- `title` (필수, 1~100자) · `description` (선택, ≤500자, 글자 수 카운터) · `priority` (select) · `due_date` (`<input type="date">`) · `is_done` (수정 폼에서만 체크박스)

### 검증 (`lib/validateTodo.ts`) — 순수 함수
```ts
export type TodoErrors = Partial<Record<keyof TodoInput, string>>;
export function validateTodo(values: TodoInput, today: string): TodoErrors { /* 규칙 */ }
```
- 제목 공백만 → "제목을 입력하세요." / 100자 초과 → "제목은 100자 이하로 입력하세요."
- 설명 500자 초과 → 에러
- 마감일이 오늘 이전 → "마감일은 오늘 이후여야 합니다." (등록 시에만 — 수정 시 이미 지난 할 일 편집 가능해야 함)
- `today`를 인자로 받는 이유: 테스트에서 날짜 고정 가능

### 제출 흐름
```
submit 이벤트 → e.preventDefault()
 → errors = validateTodo(values)
 → 에러 있으면 setErrors → 필드 아래 메시지 렌더, 요청 안 보냄
 → 없으면 setSubmitting(true) → 버튼 disabled + "저장 중…"
 → await onSubmit(values)
     성공: 페이지가 navigate(`/todos/${id}`, { state: { flash: '저장했습니다.' } })
     실패: setSubmitError(메시지) → 폼 상단 <Alert type="error">, 입력값은 유지
 → finally: setSubmitting(false)
```
- 입력 시 해당 필드 에러는 즉시 지움 (UX)
- 모든 입력은 controlled (`value` + `onChange`)

---

## 8. "상태 변경 → 렌더링 변화" 지점 (요구 3개 → 6개)

| # | 이벤트 | 바뀌는 상태 | 렌더 결과 | 위치 |
|---|---|---|---|---|
| 1 | 필터 탭 클릭 / 검색어 입력 | `filter`, `search` | `useMemo`로 계산된 목록이 즉시 바뀜, 개수 표시 갱신 | `TodoListPage` |
| 2 | 폼 입력 | `values` | 우측 **미리보기 `TodoCard`** + 글자 수 카운터 실시간 변경 | `TodoForm` |
| 3 | 저장 성공 | 라우터 `state.flash` | 이동한 상세 페이지 상단에 성공 `Alert` | 새/수정 → 상세 |
| 4 | 완료 체크박스 | `todos[i].is_done` | 카드 취소선 + 진행/완료 탭 개수 변경 | `TodoCard` → `useTodos` |
| 5 | 제출 클릭 | `submitting` | 버튼 비활성 + "저장 중…" | `TodoForm` |
| 6 | 로그인/로그아웃 | `AuthContext.session` | 헤더 메뉴(로그인 ↔ 내 정보/로그아웃) 변경, 보호 페이지 접근 차단 | `Header`, `ProtectedRoute` |

---

## 9. 보너스 구현

### 보너스 1 — 전역 상태 (`context/AuthContext.tsx`)
```tsx
const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);   // 초기 세션 확인 전엔 리다이렉트 금지

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setLoading(false); });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => subscription.unsubscribe();       // cleanup 예시로도 설명 가능
  }, []);

  const value = useMemo(() => ({ session, user: session?.user ?? null, loading }), [session, loading]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
```
- `loading` 플래그가 없으면 새로고침 직후 session이 잠깐 null → 로그인 페이지로 튕기는 버그 발생. **평가 때 꼭 언급할 함정.**

### 보너스 2 — 성능 최적화 (메모이제이션 3종 모두 사용)
| 도구 | 적용 위치 | 효과 |
|---|---|---|
| `useMemo` | `TodoListPage`의 `filteredTodos` (filter + search) | 무관한 리렌더 때 필터 재계산 생략 |
| `React.memo` | `TodoCard` | 한 카드만 토글돼도 나머지 카드는 props 동일 → 리렌더 생략 |
| `useCallback` | `refetch`, `onToggle` | `React.memo` 카드에 넘기는 함수 참조 유지 (없으면 memo 무력화) |

- 검증 방법: React DevTools Profiler에서 "Highlight updates" 켜고 체크박스 1개 토글 → 해당 카드만 깜빡이는지 확인. 스크린샷을 README/평가 자료에 첨부.
- ⚠️ 6-1 `toggleDone`이 `[todos]`에 의존하면 매 토글마다 새 함수 → 전 카드 리렌더. `setTodos(prev => ...)` 함수형 업데이트 + `todos` 대신 `prev`에서 대상 찾기로 의존성 제거해야 memo가 실제로 작동. **구현 시 반드시 Profiler로 확인할 것.**

### 보너스 3 — 인증 + 보호 라우트
- `LoginPage`: 이메일/비밀번호, `mode: 'login' | 'signup'` 토글, `signInWithPassword` / `signUp`, 실패 메시지 표시, 제출 중 상태 (`TodoForm`과 같은 `Button loading`, `TextField error` 재사용)
- `ProtectedRoute`:
  ```tsx
  const { session, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Loading />;
  if (!session) return <Navigate to="/login" replace state={{ from: location }} />;
  return <Outlet />;
  ```
- 로그인 성공 → `navigate(location.state?.from?.pathname ?? '/todos', { replace: true })`
- 이미 로그인 상태로 `/login` 접근 → `/todos`로 보냄
- RLS(1-1)로 서버에서도 본인 데이터만 접근 → 프론트 보호 라우트는 UX, 진짜 보안은 RLS

---

## 10. 구현 순서 (단계별 완료 조건 포함)

### Phase 0. 준비

> ✅ 2026-11-27 MCP로 완료: 프로젝트 `cody-todo` (ref `dqrldcfqufxdjtrglfud`, ap-northeast-2), `todos` 테이블 + RLS + `authenticated` GRANT 적용, security advisor 경고 0건, `.env` 작성(publishable key).
> ⏳ 남은 수동 작업: 3번(Confirm email OFF) — MCP에 Auth 설정 도구가 없음. GitHub 레포는 Phase 10에서.
1. supabase.com에서 프로젝트 생성 (리전: Northeast Asia (Seoul))
2. SQL Editor에서 1-1 SQL 실행 → Table Editor에 `todos` 보이면 완료
3. Authentication → Sign In / Providers → Email의 "Confirm email" OFF
4. Project Settings → API에서 `Project URL`, `anon`(또는 `publishable`) key 복사
5. GitHub에 빈 레포 생성 (public)

> ✅ 2026-11-27 Phase 1~11 완료 — https://cody-todo.vercel.app (GitHub: zxcv718/cody-todo). 로컬·배포 양쪽에서 CRUD/인증/RLS/에러·빈·로딩/404/딥링크 브라우저 검증.
> 남은 것: Phase 9의 React Profiler 스크린샷(수동), Phase 12 평가 대비 문서.

### Phase 1. 프로젝트 골격
- 현재 폴더에 과제 md와 `.omc/`가 있어 `create-vite`가 "비어있지 않음" 경고를 낸다 → **"Ignore files and continue" 선택** (⚠️ "Remove existing files" 선택 시 과제 md 삭제됨)
  ```bash
  npm create vite@latest . -- --template react-ts
  npm i react-router @supabase/supabase-js
  npm i -D vitest
  git init
  ```
- `.gitignore`에 `.env`, `.env.*`, `!.env.example`, `.omc/` 추가 → `git status`에 `.env`가 안 보이는지 확인
- `.env` / `.env.example` 작성, `package.json`에 `"test": "vitest run"` 추가
- **완료 조건**: `npm run dev` 기본 화면, `npm run build` 통과

### Phase 2. lib 계층
- `types.ts`, `supabase.ts`(env 없으면 `throw new Error('VITE_SUPABASE_URL 누락')`), `todoApi.ts`, `validateTodo.ts` + 테스트
- **완료 조건**: `npm test` 통과

### Phase 3. 공통 UI 컴포넌트
- Button, TextField, Alert, Loading, ErrorState, EmptyState, AsyncContent, PriorityBadge, FilterTabs
- **완료 조건**: 임시로 HomePage에 나열해 육안 확인 후 제거

### Phase 4. 인증 + 라우팅 골격
- AuthContext, ProtectedRoute, Layout/Header, App 라우트 트리, 8개 페이지 빈 껍데기, NotFound, LoginPage 완성
- **완료 조건**: 회원가입 → 로그인 → 헤더 메뉴 변경 → 로그아웃 → `/todos` 직접 입력 시 `/login`으로, 로그인 후 `/todos`로 복귀. `/asdf` → 404

### Phase 5. 목록 (R)
- `useTodos`, TodoCard(React.memo), TodoList, TodoListPage(필터/검색 useMemo, 토글)
- **완료 조건**: Table Editor에서 수동으로 넣은 행이 보임 / 0건이면 EmptyState / `.env` 키를 일부러 틀리게 → ErrorState + 재시도 버튼 / 네트워크 탭 Slow 3G → Loading

### Phase 6. 등록 (C)
- TodoForm(검증, 미리보기, 제출 중), TodoNewPage
- **완료 조건**: 빈 제목 제출 → 에러 표시, 요청 안 감 / 정상 제출 → 상세로 이동 + 성공 알림 / DevTools Offline 후 제출 → 폼 상단 실패 알림, 입력값 유지

### Phase 7. 상세 + 삭제 (R, D)
- `useTodo(id)`, TodoDetailPage, 삭제 버튼(`window.confirm` → `deleteTodo` → `navigate('/todos', { state: { flash: '삭제했습니다.' } })`), 삭제 중 버튼 비활성
- **완료 조건**: `/todos/99999` → "찾을 수 없음" ErrorState, `/todos/abc` 동일 / 삭제 후 목록에 없음

### Phase 8. 수정 (U)
- TodoEditPage: `useTodo(id)` → `AsyncContent` → `<TodoForm initialValues={todo} />`
- **완료 조건**: 기존 값이 채워짐 → 수정 저장 → 상세에 반영

### Phase 9. 프로필 + 보너스 2 검증
- ProfilePage: 이메일, `useTodos()` 재사용해 전체/완료/진행 개수, 로그아웃
- `toggleDone` 의존성 제거 리팩터 → Profiler로 카드 1개만 리렌더되는지 확인, 스크린샷 저장

### Phase 10. README + 배포
- `vercel.json`:
  ```json
  { "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }
  ```
  (없으면 `/todos/3`에서 새로고침 시 Vercel 404 — SPA 배포 단골 함정)
- GitHub push (push 전 `git ls-files | grep .env` 결과가 `.env.example`뿐인지 확인)
- Vercel → Import → **Environment Variables에 `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` 등록 후 배포**
  (Vite는 `VITE_` 변수를 **빌드 시점에** 코드에 박아 넣음 → 배포 후 변수를 추가했다면 **Redeploy 필수**)
- Supabase Authentication → URL Configuration → Site URL = Vercel 주소
- README: 서비스 소개, 배포 URL, 테스트 계정, 기술 스택, 로컬 실행(`npm i` → `.env` 작성 → `npm run dev`), SQL 스키마, 폴더 구조 설명

### Phase 11. 배포 URL 최종 점검 (시크릿 창에서)
- [ ] 회원가입/로그인/로그아웃
- [ ] 목록 → 상세 → 수정 → 삭제 → 등록 전부
- [ ] 딥링크 새로고침 (`/todos/1`, `/profile`)
- [ ] 404 페이지
- [ ] 빈 상태(새 계정), 에러 상태(DevTools Offline), 로딩 상태(Slow 3G)
- [ ] 다른 계정으로 로그인 시 이전 계정 데이터가 안 보임 (RLS)

### Phase 12. 평가 대비
- `mission-docs` 스킬로 `qna.md`(평가항목표 전 문항에 코드 위치로 답변) 생성
- 아래 11장 매핑표를 기준으로 구술 연습

---

## 11. 평가항목 ↔ 구현 매핑

| 평가 문항 | 보여줄 코드/화면 |
|---|---|
| 5개+ 라우트, 404 | `App.tsx` 라우트 트리, `/asdf` 접속 |
| CRUD 전부 | Phase 11 체크리스트 시연 |
| 로딩/에러/빈 일관 | `AsyncContent.tsx` + 4개 페이지의 사용처 |
| 폼 검증/에러/제출 중 | `validateTodo.ts`, `TodoForm.tsx` |
| 배포 URL 동작 | Vercel URL |
| 커스텀 훅 + 이유 | `useTodos.ts`, `useTodo.ts` (6-3) |
| 폴더 분리 이유 | 3장 분리 기준 |
| 재사용 컴포넌트 8+ 기준 | 4장 표 (15개) |
| props vs state, 상태 위치 | 5장 표 + 흐름 방향 |
| useEffect 실행 시점/의존성 | `useTodo`의 `[id]`, `useTodos`의 `[reloadKey]`, `AuthContext`의 `[]` + cleanup |
| 비동기 4상태 | `Status` 타입 + `AsyncContent` |
| 상태→렌더 3군데+ | 8장 표 (6개) |
| 라우팅→컴포넌트→상태→이벤트→렌더 | "할 일 완료 토글" 한 기능을 끝까지 추적: `/todos` 라우트 → `TodoListPage` → `useTodos` 상태 → `TodoCard` 체크 이벤트 → `toggleDone` → `setTodos` → 카드 리렌더 |
| Supabase 선택 이유/어려움 | SQL 스키마 명확, Auth+RLS 통합 / 어려움: `{error}` 반환 방식, RLS 켜니 빈 배열만 옴(정책 누락), 새로고침 시 세션 로딩 플래시, 배포 env 빌드타임 주입 |

---

## 12. 직접 작성하면 좋은 부분 (학습 포인트)

구현 시 아래 두 곳은 시그니처와 TODO만 만들어 두고 직접 채우는 것을 권장 — 평가 구술에서 가장 많이 파고드는 부분이기 때문.

1. **`lib/validateTodo.ts`의 검증 규칙** (5~10줄) — 어떤 값을 거부할지가 곧 서비스 정책. 테스트가 이미 있으니 통과 여부로 바로 확인 가능.
2. **`TodoListPage`의 `filteredTodos` useMemo 본문** (5~8줄) — 필터 + 검색 조합 방식(대소문자 무시? 설명까지 검색?)과 의존성 배열을 직접 결정.

---

## 13. 위험 요소 & 대응

| 위험 | 대응 |
|---|---|
| Confirm email ON 상태로 배포 → 평가자 가입 불가 | Phase 0에서 OFF + README 테스트 계정 |
| RLS 켰는데 정책 누락 → 목록이 항상 빈 배열 (에러 아님!) | 1-1 SQL에 정책 포함, 빈 상태가 의심되면 정책부터 확인 |
| Vercel 딥링크 404 | `vercel.json` rewrite |
| env를 나중에 추가 → 배포본에 undefined | Redeploy, `supabase.ts`에서 누락 시 즉시 throw로 조기 발견 |
| `.env` 커밋 | `.gitignore` 선 작성, push 전 `git ls-files` 확인 |
| Supabase 무료 프로젝트 7일 미사용 시 일시정지 | 평가 직전 대시보드에 접속해 활성 상태인지 확인 |
| React StrictMode에서 effect 2회 실행 | 정상 동작(개발 모드 전용). `ignore` cleanup이 있어 결과 이상 없음 → 평가 때 설명 소재 |
