import { Link, NavLink } from 'react-router';
import { useAuth } from '../context/authContext';
import { Button } from './Button';

// 전역 session 값에 따라 메뉴가 바뀐다 (로그인 ↔ 내 정보/로그아웃)
export function Header() {
  const { user, signOut } = useAuth();

  return (
    <header className="header">
      <div className="container header-inner">
        <Link to="/" className="logo">
          ✓ 할 일 관리
        </Link>
        <nav className="nav">
          {user ? (
            <>
              <NavLink to="/todos" end>
                목록
              </NavLink>
              <NavLink to="/todos/new">새 할 일</NavLink>
              <NavLink to="/profile">내 정보</NavLink>
              <Button variant="ghost" onClick={signOut}>
                로그아웃
              </Button>
            </>
          ) : (
            <NavLink to="/login">로그인</NavLink>
          )}
        </nav>
      </div>
    </header>
  );
}
