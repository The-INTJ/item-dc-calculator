'use client';

import { useState } from 'react';
import { Button } from '@/components/ui';
import { contestApi } from '@/contest/lib/api/contestApi';

interface ContestantCtaProps {
  contestId: string;
  userDisplayName: string;
  contestantLabel: string;
  entryLabel: string;
  simultaneous?: boolean;
}

export function ContestantCta({
  contestId,
  userDisplayName,
  contestantLabel,
  entryLabel,
  simultaneous,
}: ContestantCtaProps) {
  const [registering, setRegistering] = useState(false);
  const [error, setError] = useState('');

  const handleClick = async () => {
    setRegistering(true);
    setError('');
    try {
      const result = await contestApi.registerAsContestant(contestId, userDisplayName);
      if (!result.success) setError(result.error ?? 'Could not register. Please try again.');
    } catch {
      setError('Could not connect. Please try registering again.');
    } finally {
      setRegistering(false);
    }
  };

  return (
    <section className="contestant-cta" aria-label={`Register as a ${contestantLabel}`}>
      <p className="contestant-cta__prompt">
        {simultaneous ? `Bringing a ${entryLabel.toLowerCase()}? Register to give it a name and a place at the table.`
          : `Ready to compete? Sign up — you'll name your ${entryLabel.toLowerCase()} once you're matched up.`}
      </p>
      <Button
        variant="primary"
        onClick={handleClick}
        disabled={registering}
      >
        {registering ? 'Registering...' : `Be a ${contestantLabel}`}
      </Button>
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
