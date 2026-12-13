'use client';

/**
 * ContestSetupForm - Form for creating a new contest with template selection.
 * MVP: name, slug (auto-generated), and template dropdown.
 */

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ContestConfigSetupForm } from './ContestConfigSetupForm';
import { ContestIdentityFields, useContestIdentity } from './ContestIdentityFields';
import { useContestConfigDraft } from './useContestConfigDraft';
import { useContestStore } from '../../contexts/contest/ContestContext';
import { contestApi } from '../../lib/api/contestApi';
import { setLastAdminContest } from '../../lib/hooks/useLastAdminContest';
import type { ScoringMode } from '../../contexts/contest/contestTypes';
import { ScoringModeField } from './ScoringModeField';
import { PromptedAdvanceField } from './PromptedAdvanceField';

interface ContestSetupFormProps {
  onSuccess?: () => void;
}

/**
 * Build the config from the draft, persist it as a template when asked, then create the contest.
 */
async function createContestFromDraft(
  name: string,
  slug: string,
  scoringMode: ScoringMode,
  promptedAdvance: boolean,
  draft: ReturnType<typeof useContestConfigDraft>,
) {
  const config = draft.buildConfig();

  if (!config) {
    throw new Error('Select a template before creating a contest.');
  }

  await draft.saveTemplateIfRequested(config);

  const createResult = await contestApi.createContest({
    name: name.trim(),
    slug: slug.trim(),
    scoringMode,
    ...(config.theme && promptedAdvance && { promptedAdvance }),
    config,
  });

  if (!createResult.success || !createResult.data) {
    throw new Error(createResult.error ?? 'Failed to create contest');
  }

  return createResult.data;
}

export function ContestSetupForm({ onSuccess }: ContestSetupFormProps) {
  const router = useRouter();
  const { upsertContest, loading } = useContestStore();
  const identity = useContestIdentity();
  const draft = useContestConfigDraft();
  const [scoringMode, setScoringMode] = useState<ScoringMode>('bracketed');
  const theme = draft.buildConfig()?.theme;
  const [promptedAdvance, setPromptedAdvance] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    // A pending list response could replace the newly created party before the dashboard opens.
    if (loading || isSubmitting) return;
    if (!identity.name.trim() || !identity.slug.trim()) {
      setError('Name and slug are required.');
      return;
    }

    const validationError = draft.validateDraft();
    if (validationError) {
      setError(validationError);
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const created = await createContestFromDraft(identity.name, identity.slug, scoringMode, promptedAdvance, draft);
      upsertContest(created);
      setLastAdminContest({ id: created.id, name: created.name });
      onSuccess?.();
      router.push('/admin');
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Failed to create contest.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form className="admin-contest-setup-form" onSubmit={handleSubmit}>
      <ContestIdentityFields identity={identity} />
      <ScoringModeField value={scoringMode} onChange={setScoringMode} disabled={isSubmitting} />

      <ContestConfigSetupForm
        configMode={draft.configMode}
        onConfigModeChange={draft.setConfigMode}
        configs={draft.configs}
        configsLoading={draft.configsLoading}
        configsError={draft.configsError}
        selectedTemplate={draft.selectedTemplate}
        onSelectedTemplateChange={draft.setSelectedTemplate}
        customTopic={draft.customTopic}
        onCustomTopicChange={draft.setCustomTopic}
        customAttributes={draft.customAttributes}
        onCustomAttributesChange={draft.setCustomAttributes}
        entryLabel={draft.entryLabel}
        onEntryLabelChange={draft.setEntryLabel}
        entryLabelPlural={draft.entryLabelPlural}
        onEntryLabelPluralChange={draft.setEntryLabelPlural}
        contestantLabel={draft.contestantLabel}
        onContestantLabelChange={draft.setContestantLabel}
        contestantLabelPlural={draft.contestantLabelPlural}
        onContestantLabelPluralChange={draft.setContestantLabelPlural}
        saveAsTemplate={draft.saveAsTemplate}
        onSaveAsTemplateChange={draft.setSaveAsTemplate}
        disabled={isSubmitting}
      />

      {theme &&
        <PromptedAdvanceField theme={theme} checked={promptedAdvance} disabled={isSubmitting} onChange={setPromptedAdvance} />}
      {error ? <p className="admin-phase-controls__message--error">{error}</p> : null}

      <SetupActions busy={isSubmitting} loading={loading} onCancel={() => router.push('/admin')} />
    </form>
  );
}

function SetupActions({ busy, loading, onCancel }: { busy: boolean; loading: boolean; onCancel: () => void }) {
  return (
    <div className="admin-contest-setup-form__actions">
      <button type="button" className="button-secondary" onClick={onCancel} disabled={busy}>
        Cancel
      </button>
      <button type="submit" className="button-primary" disabled={busy || loading} aria-busy={busy || loading}>
        {busy ? 'Creating...' : 'Create Contest'}
      </button>
    </div>
  );
}
