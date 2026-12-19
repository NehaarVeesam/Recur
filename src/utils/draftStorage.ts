import { Approach, generateProblemText, parseProblem } from './parser';

const STORAGE_KEY = 'recur:unsaved-draft';

export const PROBLEM_TABS = ['overview', 'approach', 'code'] as const;
export type DraftTabId = typeof PROBLEM_TABS[number];

export interface OverviewDraftData {
  title: string;
  statement: string;
  tagsInput: string;
  difficulty: string;
  platform: string;
  date: string;
}

export interface StoredDraft {
  problemFilename: string;
  problemContent: string;
  createMode: boolean;
  activeTab: DraftTabId;
  editingTab: DraftTabId | null;
  overviewDraft: OverviewDraftData | null;
  approachesDraft: Approach[] | null;
  codeDraft: string | null;
  savedAt: number;
}

export function loadStoredDraft(): StoredDraft | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredDraft;
    if (!parsed?.problemFilename) return null;
    if (!('learningDraft' in parsed || 'mistakesDraft' in parsed)) return parsed;

    const draft: StoredDraft = {
      problemFilename: parsed.problemFilename,
      problemContent: generateProblemText(parseProblem(parsed.problemFilename, parsed.problemContent)),
      createMode: parsed.createMode,
      activeTab: PROBLEM_TABS.includes(parsed.activeTab) ? parsed.activeTab : 'overview',
      editingTab: parsed.editingTab && PROBLEM_TABS.includes(parsed.editingTab) ? parsed.editingTab : null,
      overviewDraft: parsed.overviewDraft,
      approachesDraft: parsed.approachesDraft,
      codeDraft: parsed.codeDraft,
      savedAt: parsed.savedAt,
    };
    saveStoredDraft(draft);
    return draft;
  } catch {
    return null;
  }
}

export function saveStoredDraft(draft: StoredDraft): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...draft, savedAt: Date.now() }));
  } catch {
    // storage full or unavailable
  }
}

export function clearStoredDraft(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}
