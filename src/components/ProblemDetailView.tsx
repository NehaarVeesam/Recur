import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Approach, generateProblemText } from '../utils/parser';
import { useData } from '../context/DataContext';
import {
  ArrowLeftIcon, CalendarIcon, TagIcon, StarIcon, LayoutIcon,
  Edit3Icon, Trash2Icon,
  SaveIcon, XIcon, PlusIcon,
} from 'lucide-react';
import { cn } from '../utils/cn';
import { SidebarToggle } from './SidebarToggle';
import { Markdown } from './Markdown';
import { MarkdownTextarea } from './MarkdownTextarea';
import { titleToFilename, isDraftFilename } from '../utils/filename';
import { PROBLEM_TABS, DraftTabId, saveStoredDraft, loadStoredDraft, clearStoredDraft } from '../utils/draftStorage';
import { hasUnsavedWork, confirmDiscard } from '../utils/unsavedChanges';
import { getDifficultyBadgeClass } from '../utils/themeColors';
import { isTypingTarget } from '../hooks/useIsTypingTarget';
import { authHeaders } from '../utils/authStorage';
import { PythonCodeBlock } from './PythonCodeBlock';
import toast from 'react-hot-toast';

interface OverviewDraft {
  title: string;
  statement: string;
  tagsInput: string;
  difficulty: string;
  platform: string;
  date: string;
}

const inputClass =
  'w-full bg-[#010101] border border-white/10 text-sm text-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:border-indigo-500/50';
const textareaClass =
  'w-full bg-[#010101] border border-white/10 text-sm font-mono text-slate-300 rounded-lg p-3 min-h-[160px] resize-y focus:outline-none focus:border-indigo-500/50 leading-relaxed';

const TabEditBar: React.FC<{
  isEditing: boolean;
  createMode?: boolean;
  onEdit: () => void;
  onSave: () => void;
  onCancel: () => void;
}> = ({ isEditing, createMode, onEdit, onSave, onCancel }) => (
  <div className="flex justify-end gap-2 mb-4">
    {isEditing ? (
      <>
        <button
          onClick={onCancel}
          className="flex items-center gap-1.5 px-3 py-2 sm:py-1.5 min-h-11 sm:min-h-0 text-xs text-slate-400 border border-white/10 rounded-lg hover:bg-white/5 transition-colors"
        >
          <XIcon className="w-3.5 h-3.5" /> {createMode ? 'Done' : 'Cancel'}
        </button>
        <button
          onClick={onSave}
          className="flex items-center gap-1.5 px-3 py-2 sm:py-1.5 min-h-11 sm:min-h-0 text-xs text-indigo-400 border border-indigo-500/50 bg-indigo-500/10 rounded-lg hover:bg-indigo-500/20 transition-colors"
        >
          <SaveIcon className="w-3.5 h-3.5" /> Save
        </button>
      </>
    ) : (
      <button
        onClick={onEdit}
        className="flex items-center gap-1.5 px-3 py-2 sm:py-1.5 min-h-11 sm:min-h-0 text-xs text-slate-400 border border-white/10 rounded-lg hover:bg-white/5 hover:text-slate-200 transition-colors"
      >
        <Edit3Icon className="w-3.5 h-3.5" /> Edit
      </button>
    )}
  </div>
);

export const ProblemDetailView: React.FC = () => {
  const {
    selectedProblemInfo,
    navigateToProblem,
    saveProblem,
    deleteProblem,
    createModeFilename,
    setCreateModeFilename,
    problems,
    registerLeaveConfirm,
    isSidebarOpen,
  } = useData();
  const [activeTab, setActiveTab] = useState<DraftTabId>('overview');
  const [editingTab, setEditingTab] = useState<DraftTabId | null>(null);
  const [saving, setSaving] = useState(false);

  const [overviewDraft, setOverviewDraft] = useState<OverviewDraft | null>(null);
  const [approachesDraft, setApproachesDraft] = useState<Approach[] | null>(null);
  const [codeDraft, setCodeDraft] = useState<string | null>(null);
  const [formattingBlock, setFormattingBlock] = useState<string | null>(null);
  const draftHydratedRef = useRef(false);
  const keyHandlersRef = useRef({
    onSave: () => {},
    onTab: (_tab: DraftTabId) => {},
  });

  const getUnsavedState = useCallback(() => {
    if (!selectedProblemInfo) return false;
    return hasUnsavedWork({
      createMode: createModeFilename === selectedProblemInfo.filename,
      editingTab,
      problem: selectedProblemInfo,
      overviewDraft,
      approachesDraft,
      codeDraft,
    });
  }, [
    selectedProblemInfo,
    createModeFilename,
    editingTab,
    overviewDraft,
    approachesDraft,
    codeDraft,
  ]);

  useEffect(() => {
    draftHydratedRef.current = false;
  }, [selectedProblemInfo?.filename]);

  useEffect(() => {
    if (!selectedProblemInfo) return;

    const stored = loadStoredDraft();
    if (stored && stored.problemFilename === selectedProblemInfo.filename && !draftHydratedRef.current) {
      draftHydratedRef.current = true;
      setOverviewDraft(stored.overviewDraft);
      setApproachesDraft(stored.approachesDraft);
      setCodeDraft(stored.codeDraft);
      setActiveTab(stored.activeTab);
      setEditingTab(stored.editingTab);
      return;
    }

    if (createModeFilename === selectedProblemInfo.filename && !draftHydratedRef.current) {
      draftHydratedRef.current = true;
      setOverviewDraft({
        title: '',
        statement: '',
        tagsInput: '',
        difficulty: 'Easy',
        platform: '',
        date: selectedProblemInfo.date || new Date().toISOString().split('T')[0],
      });
      setApproachesDraft([{ title: 'Approach 1', timeComplexity: '', spaceComplexity: '', content: '' }]);
      setCodeDraft('');
      setActiveTab('overview');
    }
  }, [selectedProblemInfo?.filename, createModeFilename]);

  useEffect(() => {
    if (createModeFilename === selectedProblemInfo?.filename) return;
    setEditingTab(null);
    setOverviewDraft(null);
    setApproachesDraft(null);
    setCodeDraft(null);
  }, [activeTab, selectedProblemInfo?.filename, createModeFilename]);

  useEffect(() => {
    if (!selectedProblemInfo) return;
    const inCreateMode = createModeFilename === selectedProblemInfo.filename;
    if (!inCreateMode && !editingTab) {
      clearStoredDraft();
      return;
    }

    const timeout = window.setTimeout(() => {
      saveStoredDraft({
        problemFilename: selectedProblemInfo.filename,
        problemContent: generateProblemText(selectedProblemInfo),
        createMode: inCreateMode,
        activeTab,
        editingTab,
        overviewDraft,
        approachesDraft,
        codeDraft,
        savedAt: Date.now(),
      });
    }, 400);

    return () => window.clearTimeout(timeout);
  }, [
    selectedProblemInfo,
    createModeFilename,
    activeTab,
    editingTab,
    overviewDraft,
    approachesDraft,
    codeDraft,
  ]);

  useEffect(() => {
    registerLeaveConfirm(() => {
      if (!getUnsavedState()) return true;
      return confirmDiscard();
    });
    return () => registerLeaveConfirm(null);
  }, [registerLeaveConfirm, getUnsavedState]);

  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (!getUnsavedState()) return;
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [getUnsavedState]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) return;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        keyHandlersRef.current.onSave();
        return;
      }

      if (e.altKey && !e.metaKey && !e.ctrlKey) {
        const idx = parseInt(e.key, 10);
        if (idx >= 1 && idx <= PROBLEM_TABS.length) {
          e.preventDefault();
          keyHandlersRef.current.onTab(PROBLEM_TABS[idx - 1]);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  if (!selectedProblemInfo) return null;
  const p = selectedProblemInfo;
  const createMode = createModeFilename === p.filename;

  const exitCreateMode = () => {
    setCreateModeFilename(null);
    setEditingTab(null);
    setOverviewDraft(null);
    setApproachesDraft(null);
    setCodeDraft(null);
    clearStoredDraft();
  };

  const discardEdit = () => {
    setEditingTab(null);
    setOverviewDraft(null);
    setApproachesDraft(null);
    setCodeDraft(null);
    clearStoredDraft();
  };

  const cancelEdit = () => {
    if (getUnsavedState() && !confirmDiscard()) return;
    if (createMode) {
      exitCreateMode();
      return;
    }
    discardEdit();
  };

  const startEdit = (tab: DraftTabId) => {
    setEditingTab(tab);
    switch (tab) {
      case 'overview':
        setOverviewDraft({
          title: p.title || '',
          statement: p.statement || '',
          tagsInput: p.tags.join(', '),
          difficulty: p.difficulty || 'Easy',
          platform: p.platform || '',
          date: p.date || '',
        });
        break;
      case 'approach':
        setApproachesDraft(
          p.approaches.length > 0
            ? p.approaches.map(a => ({ ...a }))
            : [{ title: 'Approach 1', timeComplexity: '', spaceComplexity: '', content: '' }]
        );
        break;
      case 'code':
        setCodeDraft(p.code || '');
        break;
    }
  };

  const handleSaveAll = async () => {
    if (
      saving ||
      !overviewDraft ||
      approachesDraft === null ||
      codeDraft === null
    ) {
      return;
    }
    if (!overviewDraft.title.trim()) {
      toast.error('Please enter a problem title');
      setActiveTab('overview');
      return;
    }
    setSaving(true);
    try {
      const targetFilename = isDraftFilename(p.filename)
        ? titleToFilename(overviewDraft.title, problems.map(prob => prob.filename))
        : p.filename;

      await saveProblem({
        filename: targetFilename,
        title: overviewDraft.title.trim(),
        statement: overviewDraft.statement,
        tags: overviewDraft.tagsInput.split(',').map(t => t.trim()).filter(Boolean),
        difficulty: overviewDraft.difficulty,
        platform: overviewDraft.platform || undefined,
        date: overviewDraft.date,
        approaches: approachesDraft.filter(
          a => a.title.trim() || a.content.trim() || a.timeComplexity?.trim() || a.spaceComplexity?.trim() || a.code?.trim()
        ),
        code: codeDraft,
      });
      exitCreateMode();
    } finally {
      setSaving(false);
    }
  };

  const handleSaveTab = async () => {
    if (createMode) return;
    if (!editingTab || saving) return;
    setSaving(true);
    try {
      switch (editingTab) {
        case 'overview':
          if (!overviewDraft) return;
          await saveProblem({
            filename: p.filename,
            title: overviewDraft.title,
            statement: overviewDraft.statement,
            tags: overviewDraft.tagsInput.split(',').map(t => t.trim()).filter(Boolean),
            difficulty: overviewDraft.difficulty,
            platform: overviewDraft.platform || undefined,
            date: overviewDraft.date,
          });
          break;
        case 'approach':
          if (!approachesDraft) return;
          await saveProblem({
            filename: p.filename,
            approaches: approachesDraft.filter(a => a.title.trim() || a.content.trim() || a.code?.trim()),
          });
          break;
        case 'code':
          if (codeDraft === null) return;
          await saveProblem({ filename: p.filename, code: codeDraft });
          break;
      }
      discardEdit();
    } finally {
      setSaving(false);
    }
  };

  const handleToggleFavorite = async () => {
    await saveProblem({ filename: p.filename, favorite: !p.favorite });
  };

  const handleDelete = async () => {
    if (confirm('Are you sure you want to delete this problem log?')) {
      await deleteProblem(p.filename);
    }
  };

  const formatCode = async (
    block: string,
    source: string,
    applyFormatted: (formatted: string) => void | Promise<unknown>
  ) => {
    if (formattingBlock || !source.trim()) return;
    setFormattingBlock(block);
    try {
      const res = await fetch('/api/format-python', {
        method: 'POST',
        headers: { ...authHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: source }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          data.error ||
          (res.status === 404
            ? 'Format API unavailable — restart the dev server (Ctrl+C, then npm run dev)'
            : 'Format failed')
        );
      }
      if (!data.formatted) throw new Error('No formatted output returned');
      await applyFormatted(data.formatted);
      toast.success('Formatted with Black');
    } catch (e: any) {
      toast.error(e.message || 'Could not format Python code');
    } finally {
      setFormattingBlock(null);
    }
  };

  const handleTabChange = (tab: DraftTabId) => {
    if (!createMode && editingTab) {
      if (getUnsavedState() && !confirmDiscard('Discard unsaved changes on this tab?')) return;
      discardEdit();
    }
    setActiveTab(tab);
  };

  keyHandlersRef.current = {
    onSave: () => {
      if (createMode) void handleSaveAll();
      else if (editingTab) void handleSaveTab();
    },
    onTab: handleTabChange,
  };

  const updateApproach = (idx: number, field: keyof Approach, value: string) => {
    setApproachesDraft(current => current?.map((approach, index) => (
      index === idx && approach[field] !== value ? { ...approach, [field]: value } : approach
    )) ?? null);
  };

  const renderApproachCode = (approach: Approach, index: number, editing: boolean) => {
    const block = 'approach-' + index;
    const value = approach.code ?? '';
    return (
      <PythonCodeBlock
        compact
        label={approach.title || 'Approach ' + (index + 1)}
        value={value}
        onChange={editing ? code => updateApproach(index, 'code', code) : undefined}
        onFormat={() => formatCode(block, value, formatted => {
          const withFormattedCode = (item: Approach) => item === approach ? { ...item, code: formatted } : item;
          if (editing) {
            setApproachesDraft(current => current?.map(withFormattedCode) ?? null);
            return;
          }
          return saveProblem({ filename: p.filename, approaches: p.approaches.map(withFormattedCode) });
        })}
        formatting={formattingBlock === block}
        formatDisabled={formattingBlock !== null}
      />
    );
  };

  const addApproach = () => {
    setApproachesDraft([
      ...(approachesDraft || []),
      { title: `Approach ${(approachesDraft?.length || 0) + 1}`, timeComplexity: '', spaceComplexity: '', content: '' },
    ]);
  };

  const removeApproach = (idx: number) => {
    if (!approachesDraft) return;
    setApproachesDraft(approachesDraft.filter((_, i) => i !== idx));
  };

  const renderTabContent = () => {
    const isEditing = (tab: DraftTabId) => createMode || editingTab === tab;

    switch (activeTab) {
      case 'overview':
        return (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
            {!createMode && (
              <TabEditBar
                isEditing={isEditing('overview')}
                createMode={createMode}
                onEdit={() => startEdit('overview')}
                onSave={handleSaveTab}
                onCancel={cancelEdit}
              />
            )}
            {isEditing('overview') && overviewDraft ? (
              <div className="space-y-4">
                <div className="bg-white/5 border border-white/5 rounded-xl p-6 space-y-4">
                  <div>
                    <label className="text-[10px] uppercase tracking-widest text-slate-500 font-bold mb-2 block">Title</label>
                    <input className={inputClass} value={overviewDraft.title} onChange={e => setOverviewDraft({ ...overviewDraft, title: e.target.value })} placeholder="e.g. Two Sum" />
                  </div>
                  <div>
                    <label className="text-[10px] uppercase tracking-widest text-slate-500 font-bold mb-2 block">Problem Statement</label>
                    <MarkdownTextarea className={textareaClass} value={overviewDraft.statement} onChange={v => setOverviewDraft({ ...overviewDraft, statement: v })} placeholder="Describe the problem here..." />
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-white/5 border border-white/5 rounded-xl p-6 space-y-4">
                    <div>
                      <label className="text-[10px] uppercase tracking-widest text-slate-500 font-bold mb-2 block">Tags (comma-separated)</label>
                      <input className={inputClass} value={overviewDraft.tagsInput} onChange={e => setOverviewDraft({ ...overviewDraft, tagsInput: e.target.value })} placeholder="Array, HashMap, DP" />
                    </div>
                    <div>
                      <label className="text-[10px] uppercase tracking-widest text-slate-500 font-bold mb-2 block">Platform</label>
                      <input className={inputClass} value={overviewDraft.platform} onChange={e => setOverviewDraft({ ...overviewDraft, platform: e.target.value })} placeholder="LeetCode" />
                    </div>
                  </div>
                  <div className="bg-white/5 border border-white/5 rounded-xl p-6 space-y-4">
                    <div>
                      <label className="text-[10px] uppercase tracking-widest text-slate-500 font-bold mb-2 block">Difficulty</label>
                      <select className={inputClass} value={overviewDraft.difficulty} onChange={e => setOverviewDraft({ ...overviewDraft, difficulty: e.target.value })}>
                        <option value="Easy">Easy</option>
                        <option value="Medium">Medium</option>
                        <option value="Hard">Hard</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] uppercase tracking-widest text-slate-500 font-bold mb-2 block">Date Solved</label>
                      <input className={inputClass} type="date" value={overviewDraft.date} onChange={e => setOverviewDraft({ ...overviewDraft, date: e.target.value })} />
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <>
                <div className="bg-white/5 border border-white/5 rounded-xl p-6">
                  <h4 className="text-sm font-semibold text-slate-400 uppercase tracking-widest mb-4">Problem Statement</h4>
                  {p.statement ? (
                    <Markdown content={p.statement} />
                  ) : (
                    <span className="text-slate-600 italic">No problem statement recorded yet.</span>
                  )}
                </div>
                <div className="bg-white/5 border border-white/5 rounded-xl p-6">
                  <h4 className="text-sm font-semibold text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2"><TagIcon className="w-4 h-4"/> Tags & Topics</h4>
                  <div className="flex flex-wrap gap-2">
                    {p.tags.length > 0 ? p.tags.map(tag => (
                      <span key={tag} className="px-2 py-1 bg-white/5 border border-white/10 rounded-md text-xs tracking-wide text-slate-300">{tag}</span>
                    )) : <p className="text-sm text-slate-600">No tags assigned.</p>}
                  </div>
                  {p.platform && <p className="text-xs text-slate-500 mt-4">Platform: <span className="text-slate-400">{p.platform}</span></p>}
                </div>
              </>
            )}
          </div>
        );

      case 'approach':
        return (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
            <div className="flex items-center justify-between mb-4">
              <div />
              <div className="flex gap-2">
                {isEditing('approach') && (
                  <button onClick={addApproach} className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-slate-400 border border-white/10 rounded-lg hover:bg-white/5 transition-colors">
                    <PlusIcon className="w-3.5 h-3.5" /> Add Approach
                  </button>
                )}
                {!createMode && (
                  <TabEditBar isEditing={isEditing('approach')} createMode={createMode} onEdit={() => startEdit('approach')} onSave={handleSaveTab} onCancel={cancelEdit} />
                )}
              </div>
            </div>
            {isEditing('approach') && approachesDraft ? (
              approachesDraft.map((app, idx) => (
                <div key={idx} className="bg-white/5 border border-white/5 rounded-xl p-6 space-y-4">
                  <div className="flex items-center justify-between gap-4">
                    <input className={cn(inputClass, 'font-medium')} value={app.title} onChange={e => updateApproach(idx, 'title', e.target.value)} placeholder="Approach name" />
                    {approachesDraft.length > 1 && (
                      <button onClick={() => removeApproach(idx)} className="text-xs text-red-500 hover:text-red-400 shrink-0">Remove</button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-[10px] uppercase tracking-widest text-slate-500 font-bold mb-2 block">Time Complexity</label>
                      <input className={inputClass} value={app.timeComplexity || ''} onChange={e => updateApproach(idx, 'timeComplexity', e.target.value)} placeholder="O(n)" />
                    </div>
                    <div>
                      <label className="text-[10px] uppercase tracking-widest text-slate-500 font-bold mb-2 block">Space Complexity</label>
                      <input className={inputClass} value={app.spaceComplexity || ''} onChange={e => updateApproach(idx, 'spaceComplexity', e.target.value)} placeholder="O(1)" />
                    </div>
                  </div>
                  <div>
                    <label className="text-[10px] uppercase tracking-widest text-slate-500 font-bold mb-2 block">Explanation</label>
                    <MarkdownTextarea className={textareaClass} value={app.content} onChange={v => updateApproach(idx, 'content', v)} placeholder="Explain your approach here..." />
                  </div>
                  {renderApproachCode(app, idx, true)}
                </div>
              ))
            ) : p.approaches.length > 0 ? (
              p.approaches.map((app, idx) => (
                <div key={idx} className="bg-white/5 border border-white/5 rounded-xl p-6">
                  <div className="flex flex-col md:flex-row md:items-center justify-between mb-4 border-b border-white/10 pb-4">
                    <h4 className="text-sm font-semibold text-indigo-400 uppercase tracking-widest flex items-center gap-2">
                      <LayoutIcon className="w-4 h-4"/> {app.title || `Approach ${idx + 1}`}
                    </h4>
                    <div className="flex items-center gap-4 mt-3 md:mt-0">
                      {app.timeComplexity && (
                        <div className="flex items-center gap-2 bg-black/40 px-3 py-1.5 rounded-md border border-white/5">
                          <span className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">Time</span>
                          <span className="text-sm font-mono text-indigo-300">{app.timeComplexity}</span>
                        </div>
                      )}
                      {app.spaceComplexity && (
                        <div className="flex items-center gap-2 bg-black/40 px-3 py-1.5 rounded-md border border-white/5">
                          <span className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">Space</span>
                          <span className="text-sm font-mono text-purple-400">{app.spaceComplexity}</span>
                        </div>
                      )}
                    </div>
                  </div>
                  {app.content ? (
                    <Markdown content={app.content} />
                  ) : (
                    <span className="text-slate-600 italic">No description provided.</span>
                  )}
                  <div className="mt-4">
                    {renderApproachCode(app, idx, false)}
                  </div>
                </div>
              ))
            ) : (
              <div className="bg-white/5 border border-white/5 rounded-xl p-6 flex flex-col items-center justify-center text-slate-500 min-h-[300px]">
                <LayoutIcon className="w-8 h-8 mb-3 opacity-50" />
                <p>No approaches recorded yet.</p>
              </div>
            )}
          </div>
        );

      case 'code': {
        const codeEditing = isEditing('code');
        const codeValue = codeEditing && codeDraft !== null ? codeDraft : p.code;
        return (
          <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
            {!createMode && (
              <TabEditBar isEditing={codeEditing} createMode={createMode} onEdit={() => startEdit('code')} onSave={handleSaveTab} onCancel={cancelEdit} />
            )}
            <PythonCodeBlock
              label={p.filename}
              value={codeValue}
              onChange={codeEditing ? setCodeDraft : undefined}
              onFormat={() => formatCode('solution', codeValue, formatted => {
                if (codeEditing) {
                  setCodeDraft(current => current === codeValue ? formatted : current);
                  return;
                }
                return saveProblem({ filename: p.filename, code: formatted });
              })}
              formatting={formattingBlock === 'solution'}
              formatDisabled={formattingBlock !== null}
            />
          </div>
        );
      }
    }
  };

  return (
    <div className="h-full flex flex-col bg-[#0A0A0A] min-w-0">
      <div className="flex-none border-b border-white/5 bg-[#0A0A0A]/50 backdrop-blur z-10 sticky top-0 safe-area-top">
        <div className="flex items-center gap-1 px-4 sm:px-6 md:px-8 h-12">
          {!isSidebarOpen && (
            <SidebarToggle mode="open" className="h-9 w-9 shrink-0" />
          )}
          <button
            onClick={() => navigateToProblem(null)}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg px-2 text-slate-400 hover:text-white hover:bg-white/5 text-sm transition-colors group min-w-0"
          >
            <ArrowLeftIcon className="w-4 h-4 shrink-0 group-hover:-translate-x-1 transition-transform" />
            <span className="truncate">Back to Problems</span>
          </button>
        </div>

        <div className="px-4 sm:px-6 md:px-8 pb-3 pt-1">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-start gap-2 sm:gap-3 mb-2">
                <h1 className={cn(
                  'text-xl sm:text-2xl md:text-3xl font-bold tracking-tight break-words min-w-0 flex-1',
                  createMode && !overviewDraft?.title.trim() ? 'text-slate-500 italic' : 'text-white'
                )}>
                  {createMode ? (overviewDraft?.title.trim() || 'New Problem') : (p.title || p.filename)}
                </h1>
                <button
                  onClick={handleToggleFavorite}
                  className="text-slate-500 hover:text-yellow-500 transition-colors shrink-0 mt-0.5"
                  disabled={!!editingTab || createMode}
                >
                  <StarIcon className={cn('w-6 h-6', p.favorite && 'fill-yellow-500 text-yellow-500')} />
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-slate-400">
                <span className="flex items-center gap-1.5 font-mono text-xs">
                  <CalendarIcon className="w-4 h-4 shrink-0" /> {p.date} {p.time}
                </span>
                <span className={cn(
                  'px-2 py-0.5 rounded border font-medium text-[10px] uppercase tracking-wider',
                  getDifficultyBadgeClass(p.difficulty)
                )}>
                  {p.difficulty}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {createMode && (
                <button
                  onClick={handleSaveAll}
                  disabled={saving}
                  className="flex items-center gap-2 px-3 py-2 sm:px-4 min-h-10 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-500 rounded-lg transition-colors disabled:opacity-50"
                >
                  <SaveIcon className="w-4 h-4" />
                  <span className="hidden sm:inline">{saving ? 'Saving…' : 'Save Problem'}</span>
                  <span className="sm:hidden">{saving ? '…' : 'Save'}</span>
                </button>
              )}
              {!createMode && (
                <button
                  onClick={handleDelete}
                  title="Delete Record"
                  className="flex h-10 w-10 items-center justify-center border border-red-900/50 text-red-500 rounded-lg hover:bg-red-950 transition-colors"
                >
                  <Trash2Icon className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4 sm:gap-6 px-4 sm:px-6 md:px-8 overflow-x-auto no-scrollbar border-t border-white/5 pt-1">
          {PROBLEM_TABS.map(tab => (
            <button
              key={tab}
              onClick={() => handleTabChange(tab)}
              className={cn(
                'pb-3 text-sm font-medium capitalize border-b-2 transition-colors whitespace-nowrap shrink-0',
                activeTab === tab
                  ? 'border-indigo-400 text-indigo-400'
                  : 'border-transparent text-slate-500 hover:text-slate-300 hover:border-slate-700',
                !createMode && editingTab && editingTab !== tab && 'opacity-50'
              )}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto overflow-x-hidden p-4 sm:p-6 md:p-8 relative max-w-5xl w-full mx-auto">
        {renderTabContent()}
      </div>
    </div>
  );
};
