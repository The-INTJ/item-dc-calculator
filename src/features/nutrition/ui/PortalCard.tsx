'use client';

import Link from 'next/link';
import { Access } from './Access';
import { useDiary } from './useDiary';
import { fmt, label, signed, tone, totals } from '../energy';

const colors = { good: '#087347', over: '#b22836', maintain: '#205ab4' };

function Summary() {
  const { data, error } = useDiary('card');
  if (!data) return <>{error || 'Loading diary…'}</>;
  const day = data.days.find(d => d.date === data.today);
  const food = day && totals(day);
  return <>
    <span>{fmt(food?.calories ?? 0)} kcal · {food?.protein == null ? '—' : fmt(food.protein, 1)} g protein</span>
    <br />
    <strong style={{ color: colors[tone(data.running, data.settings.bulk)] }}>
      {signed(data.running)} kcal · {label(data.running)}
    </strong>
  </>;
}

export function PortalCard({ card, title, description }: Record<'card' | 'title' | 'description', string>) {
  return <Link href="/nutrition" className={card}>
    <span className={title}>Nutrition</span>
    <span className={description}>
      <Access fallback="Sign in to see calories, protein and your running balance."><Summary /></Access>
    </span>
  </Link>;
}
