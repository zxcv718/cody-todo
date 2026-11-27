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
      signOut: async () => {
        await supabase.auth.signOut();
      },
    }),
    [session, loading],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
