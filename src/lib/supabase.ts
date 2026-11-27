import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;

// 배포 환경에서 환경변수 누락을 조용히 넘기지 않고 즉시 드러낸다.
if (!url || !key) {
  throw new Error(
    'VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY 환경변수가 없습니다. .env 또는 배포 환경변수를 확인하세요.',
  );
}

export const supabase = createClient(url, key);
