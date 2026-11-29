# ✓ 할 일 관리 (Cody Todo)

React로 만든 할 일 관리 SPA입니다. 할 일을 등록·조회·수정·삭제하고, 우선순위와 마감일로 정리하며, 로그인한 사용자 본인의 데이터만 다룹니다.

- **배포 URL**: https://cody-todo.vercel.app
- **GitHub**: https://github.com/zxcv718/cody-todo
- **테스트 계정**: `e2e-test@example.com` / `test1234!` (회원가입도 바로 가능)

## 기술 스택

| 구분 | 사용 기술 |
|---|---|
| UI | React 19, TypeScript |
| 빌드 | Vite |
| 라우팅 | React Router v7 |
| 백엔드 | Supabase (Postgres + Auth + Row Level Security) |
| 스타일 | 순수 CSS (라이트/다크 모드) |
| 테스트 | Vitest |
| 배포 | Vercel |

## 로컬 실행

```bash
npm install
cp .env.example .env   # 값 채우기 (아래 참고)
npm run dev            # http://localhost:5173
```

`.env`

```
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=sb_publishable_...
```

| 명령어 | 설명 |
|---|---|
| `npm run dev` | 개발 서버 |
| `npm run build` | 타입 검사 + 프로덕션 빌드 |
| `npm test` | 입력 검증 로직 단위 테스트 |
| `npm run lint` | oxlint |

## 라우트

| 경로 | 화면 | 로그인 필요 |
|---|---|---|
| `/` | 홈 | |
| `/login` | 로그인 / 회원가입 | |
| `/todos` | 목록 (상태 필터, 검색, 완료 토글) | ✓ |
| `/todos/new` | 등록 | ✓ |
| `/todos/:id` | 상세, 삭제 | ✓ |
| `/todos/:id/edit` | 수정 | ✓ |
| `/profile` | 내 정보, 통계, 로그아웃 | ✓ |
| `*` | 404 | |

## 폴더 구조

```
src/
├─ pages/       라우트 1개 = 파일 1개. 훅으로 데이터를 받아 컴포넌트에 내려주고, 이벤트 결과로 이동한다
├─ components/  props만 받아 그리는 재사용 UI (Supabase·URL을 모름)
├─ hooks/       상태 + useEffect 비동기 흐름 (useTodos, useTodo, useFlash)
├─ context/     전역 상태 (로그인 세션)
└─ lib/         React와 무관한 코드 (API 호출, 검증, 타입)
```

- 재사용 컴포넌트 12개 (prop에 따라 표시·동작이 달라짐): `Button`, `FormField`, `Alert`, `Loading`, `ErrorState`, `EmptyState`, `AsyncContent`, `FilterTabs`, `PriorityBadge`, `TodoCard`, `TodoList`, `TodoForm` · 레이아웃·라우팅용 3개 (prop 없음): `Header`, `Layout`, `ProtectedRoute`
- 로딩·에러·빈 상태는 모든 페이지가 `AsyncContent` 하나로 처리합니다.

## 보너스 구현

- **전역 상태**: `AuthProvider`(Context)로 로그인 세션 관리
- **메모이제이션**: `useMemo`(필터 결과·통계), `React.memo`(`TodoCard`), `useCallback`(`toggleDone`, `refetch`)
- **인증 + 보호 라우트**: Supabase Auth 이메일 로그인, `ProtectedRoute`로 비로그인 접근 시 `/login` 이동 후 원래 페이지로 복귀

## DB 스키마 (Supabase SQL Editor)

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

create index todos_user_id_idx on public.todos (user_id);
alter table public.todos enable row level security;

create policy "own todos" on public.todos
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.todos to authenticated;
revoke all on public.todos from anon;
```

Authentication → Email 설정에서 "Confirm email"을 끄면 가입 즉시 로그인됩니다.
