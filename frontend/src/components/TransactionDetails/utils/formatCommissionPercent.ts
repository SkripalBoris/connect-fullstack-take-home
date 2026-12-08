export function formatCommissionPercent(fee: number, gross: number): string {
  if (gross === 0) return '0%';
  const pct = (fee / gross) * 100;
  return `${pct % 1 === 0 ? pct.toFixed(0) : pct.toFixed(1)}%`;
}
