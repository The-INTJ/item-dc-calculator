'use client';

import { useEffect } from 'react';
import { Dialog, useMediaQuery, useTheme } from '@mui/material';
import type { Contest, Matchup, ScoreEntry } from '../../contexts/contest/contestTypes';
import { getRoundLabel } from '../../lib/domain/contestGetters';
import { useMatchupVoting } from '../../lib/hooks/useMatchupVoting';
import { VoteSheetBody } from './voteSheet';
import { getEntryLabel, getEntryLabelPlural } from '../../lib/domain/contestLabels';
import { SoundToggle } from '../party/SoundToggle';
import { playCue } from '../../lib/partySounds';

interface VoteModalProps {
  open: boolean;
  onClose: () => void;
  onSubmitted?: (scores: ScoreEntry[]) => void;
  contest: Contest;
  matchup: Matchup;
  savedScores?: ScoreEntry[];
}

export function VoteModal({ open, onClose, onSubmitted, contest, matchup, savedScores }: VoteModalProps) {
  const roundName = getRoundLabel(contest, matchup.roundId);
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down('sm'));
  const voting = useMatchupVoting(contest, matchup, savedScores, onSubmitted);
  const { status, isMatchupOpen } = voting;
  const isBakery = contest.config?.theme === 'gingerbread';
  const mixology = contest.config?.theme === 'mixology';
  const party = isBakery || mixology;
  const simultaneous = contest.scoringMode === 'simultaneous';
  const ballotLabel = isBakery ? 'Sugar ballot' : mixology ? 'Tasting card' : 'Judging table';

  // The matchup closed while the modal was open (live phase flip via the
  // realtime subscription), or a submit raced the close and was rejected.
  // Keep the "Scores submitted!" confirmation when the vote landed in time.
  const votingClosed = (!isMatchupOpen || status === 'closed') && status !== 'success';

  useEffect(() => {
    if (party && status === 'success') playCue('saved');
  }, [party, status]);

  useEffect(() => {
    if (!open || status !== 'success') return;
    const timer = setTimeout(onClose, 1500);
    return () => clearTimeout(timer);
  }, [open, status, onClose]);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      className="vote-sheet"
      data-bakery={isBakery || undefined}
      data-mixology={mixology || undefined}
      fullWidth
      maxWidth="sm"
      fullScreen={fullScreen}
      aria-labelledby="vote-sheet-title"
      slotProps={{
        paper: { className: 'vote-sheet__paper' },
        backdrop: { className: 'vote-sheet__backdrop' },
      }}
    >
      <div className="vote-sheet__grabber" aria-hidden="true" />
      <header className="vote-sheet__header">
        <div>
          <p className="eyebrow vote-sheet__eyebrow">{simultaneous ? ballotLabel : `${roundName} / Live`}</p>
          <h2 id="vote-sheet-title">{simultaneous ? `Score this ${getEntryLabel(contest.config).toLowerCase()}`
            : party ? `Score ${getEntryLabelPlural(contest.config).toLowerCase()}` : 'Score entries'}</h2>
        </div>
        {party && <SoundToggle compact />}
        <button type="button" className="vote-sheet__close" onClick={onClose} aria-label="Close">
          X
        </button>
      </header>

      <VoteSheetBody voting={voting} matchupId={matchup.id} votingClosed={votingClosed}
        theme={contest.config?.theme} simultaneous={simultaneous}
        glassIndices={mixology ? voting.drinks.map(drink =>
          contest.contestants.findIndex(person => person.id === drink.contestantId)) : undefined} />
    </Dialog>
  );
}
