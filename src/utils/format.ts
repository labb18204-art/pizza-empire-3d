export function formatMoney(amount: number): string {
  if (!Number.isFinite(amount) || amount < 0) return '$0';
  if (amount < 1000) {
    return `$${Math.floor(amount).toLocaleString('en-US')}`;
  }
  const suffixes = ['', 'K', 'M', 'B', 'T', 'Qa'];
  const tier = Math.min(Math.floor(Math.log10(amount) / 3), suffixes.length - 1);
  const scaled = amount / Math.pow(10, tier * 3);
  return `$${scaled.toFixed(scaled >= 100 ? 0 : scaled >= 10 ? 1 : 2)}${suffixes[tier]}`;
}

export function formatCountdown(msRemaining: number): string {
  const totalSec = Math.max(0, Math.ceil(msRemaining / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  if (mins > 0) {
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }
  return `${secs}s`;
}
