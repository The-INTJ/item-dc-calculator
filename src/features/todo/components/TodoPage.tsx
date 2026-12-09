'use client';

import { BackToExperiments } from '@/components/ui/BackToExperiments';
import { AuthProvider, useAuth } from '@/contest/contexts/auth/AuthContext';
import { PlantSignInForm } from '@/plants/components/PlantSignInForm';
import { isPlantTrackerEmailAllowed } from '@/plants/lib/access';
import { TaskBoard } from './TaskBoard';
import styles from './todo.module.scss';

function Access() {
  const { session, loading, logout, isAuthenticated } = useAuth();
  if (loading) return <p role="status">Opening your list…</p>;
  if (!isAuthenticated) return <section className={styles.login}>
    <PlantSignInForm title="To Do" message="Sign in to open your list." />
  </section>;
  if (!isPlantTrackerEmailAllowed(session?.profile.email)) return <section className={styles.login}>
    <h1>To Do</h1><p>Sign in with Drew’s account to open this list.</p>
    <button onClick={() => void logout()}>Switch account</button>
  </section>;
  return <TaskBoard />;
}

export function TodoPage() {
  return <main className={styles.page}><div className={styles.sheet}>
    <BackToExperiments className={styles.back} />
    <AuthProvider restoreContestProfile={false}><Access /></AuthProvider>
  </div></main>;
}
