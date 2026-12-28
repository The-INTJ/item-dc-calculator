export function eastern(now = new Date()) {
  const parts = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).format(now);
  return { today: parts.slice(0, 10), time: parts.slice(-5) };
}

export function offset(date: string, count: number) {
  const day = new Date(date + 'T00:00:00Z');
  day.setUTCDate(day.getUTCDate() + count);
  return day.toISOString().slice(0, 10);
}

export function monday(date: string) {
  return offset(date, -((new Date(date).getUTCDay() + 6) % 7));
}

export function shortDate(date: string, year = false) {
  return new Date(date).toLocaleDateString('en-US', {
    timeZone: 'UTC', day: 'numeric', month: 'short', year: year ? 'numeric' : undefined,
  });
}

export function clock(time: string) {
  const h = Number(time.slice(0, 2));
  return (h % 12 || 12) + time.slice(2) + (h < 12 ? ' am' : ' pm');
}
