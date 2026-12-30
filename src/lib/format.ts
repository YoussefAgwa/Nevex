export function toYmd(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(base: Date, days: number): Date {
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate());
  d.setDate(d.getDate() + days);
  return d;
}

export function parseYmd(ymd: string): Date {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function startOfWeek(date: Date): Date {
  // Start week on Saturday (clinic week in Egypt/MENA)
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = d.getDay(); // 0=Sun..6=Sat
  const diff = (day + 1) % 7;
  d.setDate(d.getDate() - diff);
  return d;
}

export function getWeekDays(date: Date): Date[] {
  const start = startOfWeek(date);
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

export function getMonthGrid(year: number, monthIndex: number): Array<{ date: Date; inMonth: boolean }> {
  const firstOfMonth = new Date(year, monthIndex, 1);
  const startOffset = (firstOfMonth.getDay() + 1) % 7; // Sat=0
  const gridStart = addDays(firstOfMonth, -startOffset);
  return Array.from({ length: 42 }, (_, i) => {
    const d = addDays(gridStart, i);
    return { date: d, inMonth: d.getMonth() === monthIndex };
  });
}

export function formatShortDate(ymd: string): string {
  const d = parseYmd(ymd);
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

export function formatMonthYear(year: number, monthIndex: number): string {
  return new Date(year, monthIndex, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
}

export function formatMoney(amount: number, hidden = false, currency = 'EGP'): string {
  if (hidden) return `••••• ${currency}`;
  return `${Math.round(amount).toLocaleString('en-US')} ${currency}`;
}

export function formatMoneyExact(amount: number, hidden = false, currency = 'EGP'): string {
  if (hidden) return `••••• ${currency}`;
  return `${Number(amount || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} ${currency}`;
}

export function isSameWeek(ymd: string, refDate: Date): boolean {
  const start = toYmd(startOfWeek(refDate));
  const end = toYmd(addDays(startOfWeek(refDate), 6));
  return ymd >= start && ymd <= end;
}

export function isSameMonth(ymd: string, refDate: Date): boolean {
  const d = parseYmd(ymd);
  return d.getFullYear() === refDate.getFullYear() && d.getMonth() === refDate.getMonth();
}
