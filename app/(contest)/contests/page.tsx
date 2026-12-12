import SignedOutLanding from '@/contest/components/home/SignedOutLanding';
import { getCurrentUser } from '@/contest/lib/server/serverAuth';
import ContestList from '@/contest/components/home/ContestList';
import { GingerbreadJoin } from '@/contest/components/gingerbread/GingerbreadJoin';
import styles from './page.module.scss';

export const dynamic = 'force-dynamic';

export default async function ContestsPage({
  searchParams,
}: {
  searchParams: Promise<{ contest?: string; join?: string }>;
}) {
  const { contest: featuredContestId, join } = await searchParams;
  if (!featuredContestId && join === 'gingerbread') return <GingerbreadJoin />;
  const user = await getCurrentUser();

  return (
    <div className={styles.landingPage}>
      {!featuredContestId && !user && <SignedOutLanding />}
      {!featuredContestId && user ? (
        <ContestList user={user} />
      ) : (
        <ContestList featuredContestId={featuredContestId} />
      )}
    </div>
  );
}
