import { Approach, Problem } from './parser';
import { DraftTabId, OverviewDraftData } from './draftStorage';

export function confirmDiscard(
  message = 'You have unsaved changes. Discard them and leave?'
): boolean {
  return window.confirm(message);
}

function normalizeTags(tags: string[]): string {
  return tags.join(', ');
}

function approachesEqual(a: Approach[], b: Approach[]): boolean {
  if (a.length !== b.length) return false;
  return a.every((item, i) => {
    const other = b[i];
    return (
      item.title === other.title &&
      (item.timeComplexity || '') === (other.timeComplexity || '') &&
      (item.spaceComplexity || '') === (other.spaceComplexity || '') &&
      item.content === other.content &&
      (item.code ?? '') === (other.code ?? '')
    );
  });
}

export function hasCreateModeChanges(
  overview: OverviewDraftData | null,
  approaches: Approach[] | null,
  code: string | null
): boolean {
  if (!overview || approaches === null || code === null) {
    return false;
  }

  const hasApproachContent = approaches.some(
    (a) =>
      a.content.trim() ||
      a.code?.trim() ||
      a.timeComplexity?.trim() ||
      a.spaceComplexity?.trim() ||
      (a.title.trim() && a.title.trim() !== 'Approach 1')
  );

  return !!(
    overview.title.trim() ||
    overview.statement.trim() ||
    overview.tagsInput.trim() ||
    overview.platform.trim() ||
    code.trim() ||
    hasApproachContent
  );
}

export function hasTabEditChanges(
  tab: DraftTabId,
  problem: Problem,
  overview: OverviewDraftData | null,
  approaches: Approach[] | null,
  code: string | null
): boolean {
  switch (tab) {
    case 'overview':
      if (!overview) return false;
      return (
        overview.title !== (problem.title || '') ||
        overview.statement !== (problem.statement || '') ||
        overview.tagsInput !== normalizeTags(problem.tags) ||
        overview.difficulty !== (problem.difficulty || 'Easy') ||
        overview.platform !== (problem.platform || '') ||
        overview.date !== (problem.date || '')
      );
    case 'approach':
      if (!approaches) return false;
      return !approachesEqual(approaches, problem.approaches);
    case 'code':
      return code !== null && code !== (problem.code || '');
    default:
      return false;
  }
}

export function hasUnsavedWork(params: {
  createMode: boolean;
  editingTab: DraftTabId | null;
  problem: Problem;
  overviewDraft: OverviewDraftData | null;
  approachesDraft: Approach[] | null;
  codeDraft: string | null;
}): boolean {
  const {
    createMode,
    editingTab,
    problem,
    overviewDraft,
    approachesDraft,
    codeDraft,
  } = params;

  if (createMode) {
    return hasCreateModeChanges(
      overviewDraft,
      approachesDraft,
      codeDraft
    );
  }

  if (!editingTab) return false;

  return hasTabEditChanges(
    editingTab,
    problem,
    overviewDraft,
    approachesDraft,
    codeDraft
  );
}
