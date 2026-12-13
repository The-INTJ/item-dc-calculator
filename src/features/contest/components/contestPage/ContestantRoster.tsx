'use client';

import { Glass } from '../mixology/Glass';
import type { Contest } from '../../contexts/contest/contestTypes';
import { getContestantLabelPlural } from '../../lib/domain/contestLabels';
import { buildCredit } from '../../lib/domain/buildTeams';

interface ContestantRosterProps {
  contest: Contest;
  contestantLabel: string;
}

/** Show the complete party roster, or a short roster preview for other contests. */
export function ContestantRoster({ contest, contestantLabel }: ContestantRosterProps) {
  const contestantCount = contest.contestants?.length ?? 0;
  const plural = getContestantLabelPlural(contest.config);

  return (
    <section className="contest-entry-preview" aria-label={`${contestantLabel} preview`}>
      <div className="contest-entry-preview__header">
        <h2>{contestantCount === 1 ? contestantLabel : plural}</h2>
        <span className="muted">{contestantCount}</span>
      </div>
      {contest.contestants.length === 0 ? (
        <p className="contest-empty">No {plural.toLowerCase()} have registered yet.</p>
      ) : (
        <div className="contest-entry-preview__list">
          {(contest.config?.theme ? contest.contestants : contest.contestants.slice(0, 6)).map((c, i) => (
            <div key={c.id} className="contest-entry-row">
              <span className="contest-entry-row__image" aria-hidden="true">
                {contest.config?.theme === 'mixology' && <Glass index={i} />}
              </span>
              <span className="contest-entry-row__body">
                <strong>{buildCredit(contest, c)}</strong>
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
