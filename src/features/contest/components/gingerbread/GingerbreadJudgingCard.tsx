import type { ContestConfig } from '@/contest/contexts/contest/contestTypes';
import { BakeryStamp } from './BakeryStamp';

export function GingerbreadJudgingCard({ config, expanded = false }: { config: ContestConfig; expanded?: boolean }) {
  return (
    <details className="bakery-judging-card" open={expanded || undefined}>
      <summary>Judging guide <span>{config.attributes.length} categories</span></summary>
      <ul>
        {config.attributes.map((category) => (
          <li key={category.id}>
            <BakeryStamp shape={category.id} />
            <div><strong>{category.label}</strong><p>{category.description}</p>
              <small>{category.min ?? 0}–{category.max ?? 10} points</small></div>
          </li>
        ))}
      </ul>
    </details>
  );
}
