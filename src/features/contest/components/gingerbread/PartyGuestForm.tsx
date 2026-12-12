'use client';

import { useState, type FormEvent } from 'react';
import { useAuth } from '@/contest/contexts/auth/AuthContext';
import { playCue, unlockSound } from '../../lib/gingerbreadSounds';

/** Join in place so a guest opening a shared party or display link stays at this contest. */
export function PartyGuestForm({ display = false, birthday = true, results = false }: { display?: boolean; birthday?: boolean; results?: boolean }) {
  const { startGuestSession } = useAuth();
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function join(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    if (!name.trim()) {
      setError('Enter a name to join.');
      return;
    }
    if (birthday) unlockSound();
    setBusy(true);
    setError('');
    try {
      const result = await startGuestSession(name.trim());
      if (result.success && birthday) playCue('welcome');
      if (!result.success) setError(result.error ?? 'Please try joining again.');
    } catch {
      setError('Could not connect. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="bakery-guest" onSubmit={join}>
      <h2>{display ? 'Open the live display' : results ? 'See the results' : birthday ? 'Join the gingerbread jury' : 'Join the judging table'}</h2>
      <label htmlFor="party-guest-name">{display ? 'Name for this screen' : 'Your name'}</label>
      <div><input id="party-guest-name" autoComplete={display ? 'off' : 'given-name'} value={name}
        onChange={(event) => setName(event.target.value)} disabled={busy} required />
        <button className="btn btn--primary" disabled={busy}>{busy ? 'Joining…' : display ? 'Start display' : results ? 'View results' : birthday ? 'Join party' : 'Join contest'}</button>
      </div>
      {error && <p role="alert">{error}</p>}
    </form>
  );
}
