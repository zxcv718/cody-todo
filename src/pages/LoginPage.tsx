import { useState, type FormEvent } from 'react';
import { Navigate, useLocation } from 'react-router';
import { Alert } from '../components/Alert';
import { Button } from '../components/Button';
import { FormField } from '../components/FormField';
import { useAuth } from '../context/authContext';
import { supabase } from '../lib/supabase';
import { toMessage } from '../lib/toMessage';

type Mode = 'login' | 'signup';

export function LoginPage() {
  const { session } = useAuth();
  const location = useLocation();
  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // 로그인 성공 → onAuthStateChange가 전역 session 갱신 → 이 페이지가 다시 렌더되며 여기서 이동
  if (session) {
    const from = (location.state as { from?: { pathname: string } } | null)?.from?.pathname ?? '/todos';
    return <Navigate to={from} replace />;
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const found: typeof errors = {};
    if (!/^\S+@\S+\.\S+$/.test(email)) found.email = '올바른 이메일을 입력하세요.';
    if (password.length < 6) found.password = '비밀번호는 6자 이상이어야 합니다.';
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    setSubmitError(null);
    setNotice(null);
    try {
      if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      } else {
        const { data, error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        // 이메일 인증이 켜져 있으면 세션 없이 가입만 됨
        if (!data.session) setNotice('가입 확인 메일을 보냈습니다. 메일의 링크를 누른 뒤 로그인하세요.');
      }
    } catch (err) {
      setSubmitError(toMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  const isLogin = mode === 'login';

  return (
    <section className="auth">
      <h1>{isLogin ? '로그인' : '회원가입'}</h1>
      <form className="card form" onSubmit={handleSubmit} noValidate>
        {submitError && <Alert type="error">{submitError}</Alert>}
        {notice && <Alert type="success">{notice}</Alert>}

        <FormField id="email" label="이메일" required error={errors.email}>
          <input
            id="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={!!errors.email}
            aria-describedby={errors.email ? 'email-error' : undefined}
          />
        </FormField>

        <FormField id="password" label="비밀번호" required error={errors.password}>
          <input
            id="password"
            type="password"
            autoComplete={isLogin ? 'current-password' : 'new-password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={!!errors.password}
            aria-describedby={errors.password ? 'password-error' : undefined}
          />
        </FormField>

        <Button type="submit" loading={submitting}>
          {isLogin ? '로그인' : '가입하기'}
        </Button>

        <button
          type="button"
          className="link-button"
          onClick={() => {
            setMode(isLogin ? 'signup' : 'login');
            setSubmitError(null);
            setErrors({});
          }}
        >
          {isLogin ? '계정이 없나요? 회원가입' : '이미 계정이 있나요? 로그인'}
        </button>
      </form>
    </section>
  );
}
