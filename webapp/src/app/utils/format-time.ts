/** 152 -> "2:32" */
export function formatTime(seconds: number | null): string {
  const total = Math.floor(seconds || 0);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}
