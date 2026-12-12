import { notFound } from 'next/navigation';
import { getContestByParam } from '@/contest/lib/backend/serverProvider';
import { LiveDisplay } from './LiveDisplay';

export const dynamic = 'force-dynamic';

export default async function ContestDisplayPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { contest } = await getContestByParam(id);
  if (!contest) notFound();
  const { id: contestId, name, slug, config, rounds, scoringMode, judgingPhase } = contest;
  return <LiveDisplay initialContest={{
    id: contestId, name, slug, config, rounds, scoringMode, judgingPhase, voters: [],
    promptedAdvance: contest.promptedAdvance, awardStep: contest.awardStep,
    contestants: contest.contestants.map(({ id, displayName }) => ({ id, displayName })),
  }} />;
}
