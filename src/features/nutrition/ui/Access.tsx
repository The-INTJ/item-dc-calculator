'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { AuthProvider, useAuth } from '@/contest/contexts/auth/AuthContext';
import { isPlantTrackerEmailAllowed } from '@/plants/lib/access';
import { PlantSignInForm } from '@/plants/components/PlantSignInForm';
import styles from '@/plants/components/PlantAccessBoundary.module.scss';

interface Props { children: ReactNode; fallback?: ReactNode }

function Gate({ children, fallback }: Props) {
  const { loading, session, isAuthenticated, logout } = useAuth();
  if (isAuthenticated && isPlantTrackerEmailAllowed(session?.profile.email)) return children;
  if (fallback) return fallback;
  return <main className={styles.frame + ' ' + styles.page}>
    <Link className={styles.backLink} href="/">← Experiments</Link>
    <section className={styles.card}>
      {loading ? <p role="status">Opening your diary…</p> : isAuthenticated ? <>
        <h1 className={styles.title}>Private diary</h1>
        <p>Sign in with the owner account to view Nutrition.</p>
        <button className={styles.secondaryButton} onClick={() => void logout()}>Sign out</button>
      </> : <PlantSignInForm title="Nutrition" message="Sign in to open your private food diary and trends." />}
    </section>
  </main>;
}

export function Access(props: Props) {
  return <AuthProvider restoreContestProfile={false}><Gate {...props} /></AuthProvider>;
}
