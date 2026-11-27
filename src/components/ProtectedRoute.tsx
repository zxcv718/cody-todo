import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from '../context/authContext';
import { Loading } from './Loading';

// 보너스 3: 로그인하지 않으면 /login으로 보내고, 로그인 후 원래 가려던 곳으로 돌아오게 한다.
// (화면 보호는 UX일 뿐, 실제 데이터 보호는 Supabase RLS가 담당)
export function ProtectedRoute() {
  const { session, loading } = useAuth();
  const location = useLocation();

  // 저장된 세션 확인 전에 리다이렉트하면 새로고침할 때마다 로그인 페이지로 튕긴다
  if (loading) return <Loading message="로그인 상태 확인 중…" />;
  if (!session) return <Navigate to="/login" replace state={{ from: location }} />;
  return <Outlet />;
}
