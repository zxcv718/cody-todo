import { Outlet } from 'react-router';
import { Header } from './Header';

// 모든 페이지 공통 틀. 자식 라우트가 <Outlet /> 자리에 그려진다.
export function Layout() {
  return (
    <>
      <Header />
      <main className="container main">
        <Outlet />
      </main>
    </>
  );
}
