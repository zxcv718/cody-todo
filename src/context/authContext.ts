import type { Session, User } from '@supabase/supabase-js';
import { createContext, useContext } from 'react';

export interface AuthValue {
  session: Session | null;
  user: User | null;
  loading: boolean; // 저장된 세션을 아직 확인 중인지
  signOut: () => Promise<void>;
}

export const AuthContext = createContext<AuthValue | null>(null);

export function useAuth(): AuthValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth는 <AuthProvider> 안에서만 쓸 수 있습니다.');
  return ctx;
}
