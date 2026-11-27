// 어떤 형태의 에러든 화면에 보여줄 한국어 문장으로 바꾼다.
const KNOWN: [RegExp, string][] = [
  [/failed to fetch|networkerror|load failed/i, '네트워크 연결을 확인하세요.'],
  [/invalid login credentials/i, '이메일 또는 비밀번호가 올바르지 않습니다.'],
  [/user already registered/i, '이미 가입된 이메일입니다.'],
  [/email not confirmed/i, '이메일 인증이 완료되지 않았습니다.'],
  [/row-level security|permission denied/i, '권한이 없습니다. 다시 로그인해 주세요.'],
];

export function toMessage(e: unknown): string {
  const raw =
    e && typeof e === 'object' && 'message' in e && typeof e.message === 'string' ? e.message : '';
  if (!raw) return '알 수 없는 오류가 발생했습니다.';
  return KNOWN.find(([pattern]) => pattern.test(raw))?.[1] ?? raw;
}
