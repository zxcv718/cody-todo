// 로컬 시간 기준 'YYYY-MM-DD'. (toISOString은 UTC라 한국 오전 9시 전엔 어제 날짜가 됨)
export function todayString(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
