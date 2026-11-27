import type { Session } from '@supabase/supabase-js';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { supabase } from '../lib/supabase';
import { AuthContext } from './authContext';

// 보너스 1: 로그인 사용자를 전역 상태로. 헤더·보호 라우트·프로필이 props 없이 꺼내 쓴다.
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // 구독 직후 INITIAL_SESSION 이벤트로 저장된 세션이 한 번 들어오고,
    // 이후 로그인/로그아웃/토큰 갱신 때마다 다시 호출된다.
    const { data } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      setLoading(false);
    });
    return () => data.subscription.unsubscribe(); // 언마운트 시 구독 해제
  }, []);

  const value = useMemo(
    () => ({
      session,
      user: session?.user ?? null,
      loading,
      // 'local' = "이 기기에서 로그아웃". 로컬 세션을 먼저 지운 뒤 서버에 현재 refresh token 폐기를 요청한다.
      // → 오프라인이어도 로그아웃이 확실히 된다. 기본값 'global'은 다른 기기 세션까지 끊지만,
      //   서버 요청이 실패하면 로컬 세션도 남겨 둔 채 조용히 실패한다.
      signOut: async () => {
        await supabase.auth.signOut({ scope: 'local' });
      },
    }),
    [session, loading],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
