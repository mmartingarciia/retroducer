/** 1300000000 -> "1,3 GB"; por debajo de 1 GB, en MB enteros. */
export function formatBytes(bytes: number): string {
  if (bytes >= 1e9) {
    return `${(bytes / 1e9).toLocaleString('es', { maximumFractionDigits: 1 })} GB`;
  }
  return `${Math.round(bytes / 1e6)} MB`;
}
