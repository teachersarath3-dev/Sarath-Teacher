import {
  BookmarkPlus,
  BookOpen,
  BookOpenCheck,
  ChevronLeft,
  ChevronRight,
  GitFork,
  Layers,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { SyntaxTreeNode } from '../data/dictationExamsTypes';
import type { GrammarLessonId } from '../data/grammarLessonsSyntax';
import {
  loadCustomSyntaxTrees,
  saveCustomSyntaxTrees,
  SYNTAX_ABBREVIATIONS,
  SYNTAX_CATEGORY_META,
  SYNTAX_PATTERNS_SUMMARY,
  SYNTAX_TREE_COMPENDIUM,
  type CustomSyntaxTreeEntry,
  type SyntaxCategoryId,
  type SyntaxTreeEntry,
} from '../data/syntaxTreeCompendium';
import {
  buildSyntaxTreeFromTokens,
  type TreeTokenInput,
} from '../lib/customDictations';
import type { KhmerNoteCategory, SubjectId } from '../types';
import GrammarLessonsPanel from './GrammarLessonsPanel';
import KhmerSyntaxTreeDiagram from './KhmerSyntaxTreeDiagram';

interface SyntaxTreeLibraryViewProps {
  initialTreeId?: string | null;
  initialMode?: 'trees' | 'lessons';
  initialGrammarLessonId?: GrammarLessonId;
  onSaveNote: (
    subjectId: SubjectId | KhmerNoteCategory,
    title: string,
    content: string
  ) => void;
}

type FilterKey = 'all' | SyntaxCategoryId | 'custom';

const POS_CHOICES = [
  'ន',
  'ព(គុ)',
  'ព',
  'កំ',
  'កំ(គុ.ច)',
  'កំ(គុ.ក)',
  'កំ(គុ.ចំ)',
  'ន.រនាប់',
  'កិ',
  'គុ.កិ',
  'សព្វ',
  'ស.ឈ',
  'ធ',
  'ឈ.ច',
] as const;

export default function SyntaxTreeLibraryView({
  initialTreeId,
  initialMode = 'trees',
  initialGrammarLessonId = 'preposition',
  onSaveNote,
}: SyntaxTreeLibraryViewProps) {
  const [workspaceMode, setWorkspaceMode] = useState<'trees' | 'lessons'>(
    initialMode
  );
  const [activeGrammarLessonId, setActiveGrammarLessonId] =
    useState<GrammarLessonId>(initialGrammarLessonId);
  const [customEntries, setCustomEntries] = useState<CustomSyntaxTreeEntry[]>(
    () => loadCustomSyntaxTrees()
  );
  const [activeFilter, setActiveFilter] = useState<FilterKey>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string>(
    initialTreeId || SYNTAX_TREE_COMPENDIUM[0].id
  );
  const [referencePanel, setReferencePanel] = useState<
    'none' | 'abbr' | 'patterns'
  >('none');
  const [savedNoticeId, setSavedNoticeId] = useState<string | null>(null);
  const [creatorOpen, setCreatorOpen] = useState(false);

  // Sync if user jumped from global search
  useEffect(() => {
    if (initialTreeId) {
      setWorkspaceMode('trees');
      setSelectedId(initialTreeId);
      setActiveFilter('all');
      setSearchQuery('');
    }
  }, [initialTreeId]);

  useEffect(() => {
    if (initialMode === 'lessons') {
      setWorkspaceMode('lessons');
      setActiveGrammarLessonId(initialGrammarLessonId);
    }
  }, [initialMode, initialGrammarLessonId]);

  useEffect(() => {
    saveCustomSyntaxTrees(customEntries);
  }, [customEntries]);

  const allEntries: Array<SyntaxTreeEntry | CustomSyntaxTreeEntry> = useMemo(
    () => [...SYNTAX_TREE_COMPENDIUM, ...customEntries],
    [customEntries]
  );

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allEntries.filter((entry) => {
      if (activeFilter === 'custom') {
        if (!('isCustom' in entry)) return false;
      } else if (activeFilter !== 'all') {
        if (entry.category !== activeFilter) return false;
      }

      if (!q) return true;
      return (
        entry.sentence.toLowerCase().includes(q) ||
        entry.subTopic.toLowerCase().includes(q) ||
        entry.formula.toLowerCase().includes(q) ||
        entry.pageRef.toLowerCase().includes(q) ||
        String(entry.number).includes(q)
      );
    });
  }, [allEntries, activeFilter, searchQuery]);

  const activeEntry = useMemo(() => {
    const exact = filteredEntries.find((e) => e.id === selectedId);
    if (exact) return exact;
    return filteredEntries[0] ?? allEntries[0];
  }, [filteredEntries, selectedId, allEntries]);

  const activeIndexInFiltered = useMemo(() => {
    if (!activeEntry) return -1;
    return filteredEntries.findIndex((e) => e.id === activeEntry.id);
  }, [filteredEntries, activeEntry]);

  const activeCategoryInfo = useMemo(
    () =>
      SYNTAX_CATEGORY_META.find((c) => c.id === activeEntry?.category) ??
      SYNTAX_CATEGORY_META[0],
    [activeEntry]
  );

  const handleSaveEntryToNotes = (entry: SyntaxTreeEntry) => {
    const noteContent = [
      `ល្បះ/ចង្កោម៖ ${entry.sentence}`,
      `រូបមន្តបំបែក៖ ${entry.formula}`,
      `ប្រភេទ៖ ${entry.subTopic} (${entry.pageRef})`,
      ...entry.grammarNotes.map((n) => `• ${n}`),
    ].join('\n');
    onSaveNote('khmer', `មែកធាង៖ ${entry.sentence}`, noteContent);
    setSavedNoticeId(entry.id);
    window.setTimeout(() => setSavedNoticeId(null), 2200);
  };

  const handleDeleteCustomEntry = (id: string) => {
    setCustomEntries((prev) => prev.filter((item) => item.id !== id));
    if (selectedId === id) {
      setSelectedId(SYNTAX_TREE_COMPENDIUM[0].id);
    }
  };

  const handlePrev = () => {
    if (activeIndexInFiltered > 0) {
      setSelectedId(filteredEntries[activeIndexInFiltered - 1].id);
    }
  };

  const handleNext = () => {
    if (
      activeIndexInFiltered >= 0 &&
      activeIndexInFiltered < filteredEntries.length - 1
    ) {
      setSelectedId(filteredEntries[activeIndexInFiltered + 1].id);
    }
  };

  return (
    <div className="space-y-5">
      {/* 1. Executive Header Band */}
      <section className="rounded-2xl bg-[#06394d] dark:bg-[#0B2230] border border-[#0a4c66] dark:border-[#128ab6]/30 text-white px-5 py-4 sm:px-6 sm:py-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#7DD3FC]">
              <span>សៀវភៅ «សិក្សាគន្លឹះនៃការតាងមែកធាងល្បះខ្មែរ»</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{allEntries.length} គំរូសម្បូរបែប</span>
              <span aria-hidden="true">·</span>
              <span>មេរៀនធ្នាក់ ឈ្នាប់ឃ្លា ល្បះក្រង</span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold tracking-tight text-white">
              កម្រងល្បះមែកធាង ចង្កោមពាក្យ និងមេរៀនវេយ្យាករណ៍
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Primary Workspace Mode Switcher */}
            <div
              role="tablist"
              aria-label="ជ្រើសរើសរបៀបសិក្សា"
              className="inline-flex items-center rounded-xl bg-white/10 p-1 border border-white/15"
            >
              <button
                type="button"
                role="tab"
                aria-selected={workspaceMode === 'trees'}
                onClick={() => setWorkspaceMode('trees')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  workspaceMode === 'trees'
                    ? 'bg-white text-[#06394d] shadow-xs'
                    : 'text-slate-100 hover:bg-white/10'
                }`}
              >
                <GitFork className="h-3.5 w-3.5" />
                <span>កម្រងមែកធាង ({allEntries.length})</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={workspaceMode === 'lessons'}
                onClick={() => setWorkspaceMode('lessons')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  workspaceMode === 'lessons'
                    ? 'bg-white text-[#06394d] shadow-xs'
                    : 'text-slate-100 hover:bg-white/10'
                }`}
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span>មេរៀនធ្នាក់ · ឈ្នាប់ · ល្បះក្រង</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() =>
                setReferencePanel((p) => (p === 'abbr' ? 'none' : 'abbr'))
              }
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                referencePanel === 'abbr'
                  ? 'border-white bg-white text-[#06394d]'
                  : 'border-white/20 bg-white/10 text-white hover:bg-white/15'
              }`}
            >
              <BookOpenCheck className="h-3.5 w-3.5" />
              <span>តារាងអក្សរសង្ខេប</span>
            </button>

            <button
              type="button"
              onClick={() =>
                setReferencePanel((p) =>
                  p === 'patterns' ? 'none' : 'patterns'
                )
              }
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                referencePanel === 'patterns'
                  ? 'border-white bg-white text-[#06394d]'
                  : 'border-white/20 bg-white/10 text-white hover:bg-white/15'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              <span>រូបមន្ត ៦ ទម្រង់</span>
            </button>

            {workspaceMode === 'trees' && (
              <button
                type="button"
                onClick={() => setCreatorOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#f24570] hover:bg-[#e1345f] text-white px-3.5 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>បង្កើតមែកធាងថ្មី</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Optional Reference Drawer: Abbreviations (ទំព័រ ច) */}
      {referencePanel === 'abbr' && (
        <section className="rounded-2xl border border-[#DCE5EE] dark:border-slate-700 bg-white dark:bg-[#132030] p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between gap-3 border-b border-[#E2EAF2] dark:border-slate-800 pb-3">
            <div>
              <h3 className="text-sm font-bold text-[#06394d] dark:text-white">
                តារាងអក្សរសង្ខេប និងនិមិត្តសញ្ញាស្តង់ដារ (ទំព័រ ច)
              </h3>
              <p className="text-xs text-[#707a90] dark:text-slate-400">
                ប្រើសម្រាប់តាងថ្នាក់ពាក្យ និងមុខងារចង្កោមក្នុងល្បះខ្មែរទាំងទម្រង់មែកធាង និងប្រអប់
              </p>
            </div>
            <button
              type="button"
              onClick={() => setReferencePanel('none')}
              aria-label="បិទតារាងអក្សរសង្ខេប"
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {SYNTAX_ABBREVIATIONS.map((item) => (
              <div
                key={item.abbr}
                className="flex items-start gap-3 rounded-xl border border-[#E2EAF2] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/60 px-3.5 py-2.5"
              >
                <span className="w-24 shrink-0 font-bold text-xs text-[#128ab6] dark:text-sky-300">
                  {item.abbr}
                </span>
                <div className="min-w-0 text-xs">
                  <div className="font-bold text-[#06394d] dark:text-white">
                    {item.fullName}
                  </div>
                  <div className="text-[#707a90] dark:text-slate-400 leading-relaxed">
                    {item.roleDesc}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Optional Reference Drawer: Structural Patterns Summary */}
      {referencePanel === 'patterns' && (
        <section className="rounded-2xl border border-[#DCE5EE] dark:border-slate-700 bg-white dark:bg-[#132030] p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between gap-3 border-b border-[#E2EAF2] dark:border-slate-800 pb-3">
            <div>
              <h3 className="text-sm font-bold text-[#06394d] dark:text-white">
                សង្ខេបរូបមន្តបំបែកទម្រង់ល្បះ និងចង្កោម
              </h3>
              <p className="text-xs text-[#707a90] dark:text-slate-400">
                គ្រោងសង្ខេបសម្រាប់វិភាគល្បះទោល ល្បះផ្សំ ល្បះក្រង និងល្បះផ្គប់
              </p>
            </div>
            <button
              type="button"
              onClick={() => setReferencePanel('none')}
              aria-label="បិទរូបមន្ត"
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {SYNTAX_PATTERNS_SUMMARY.map((pat) => (
              <div
                key={pat.patternName}
                className="rounded-xl border border-[#E2EAF2] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/60 p-3.5 space-y-1.5"
              >
                <div className="text-xs font-bold text-[#06394d] dark:text-white">
                  {pat.patternName}
                </div>
                <div className="text-[11px] font-mono font-semibold text-[#128ab6] dark:text-sky-300 leading-relaxed">
                  {pat.formula}
                </div>
                <div className="text-xs text-[#707a90] dark:text-slate-300 leading-relaxed">
                  ឧ. «{pat.example}»
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* WORKSPACE CONTENT SWITCH: Grammar Lessons vs. 66-Tree Explorer */}
      {workspaceMode === 'lessons' ? (
        <GrammarLessonsPanel
          key={activeGrammarLessonId}
          initialLessonId={activeGrammarLessonId}
          onSaveNote={onSaveNote}
          onOpenTreeInLibrary={(treeId) => {
            setWorkspaceMode('trees');
            setActiveFilter('all');
            setSearchQuery('');
            setSelectedId(treeId);
          }}
        />
      ) : (
        <>
          {/* 2. Category Tabs & Search Toolbar */}
          <section className="rounded-2xl border border-[#DCE5EE] dark:border-slate-700 bg-white dark:bg-[#132030] p-4 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Interactive Category Filter Buttons */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setActiveFilter('all')}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeFilter === 'all'
                  ? 'bg-[#06394d] text-white dark:bg-[#128ab6]'
                  : 'bg-[#F2F6F9] dark:bg-slate-800 text-[#06394d] dark:text-slate-200 hover:bg-[#E2EAF2] dark:hover:bg-slate-700'
              }`}
            >
              ទាំងអស់ ({allEntries.length})
            </button>
            {SYNTAX_CATEGORY_META.map((cat) => {
              const count = allEntries.filter(
                (e) => e.category === cat.id
              ).length;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveFilter(cat.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeFilter === cat.id
                      ? 'bg-[#06394d] text-white dark:bg-[#128ab6]'
                      : 'bg-[#F2F6F9] dark:bg-slate-800 text-[#06394d] dark:text-slate-200 hover:bg-[#E2EAF2] dark:hover:bg-slate-700'
                  }`}
                >
                  {cat.shortLabel} ({count})
                </button>
              );
            })}
            {customEntries.length > 0 && (
              <button
                type="button"
                onClick={() => setActiveFilter('custom')}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeFilter === 'custom'
                    ? 'bg-[#f24570] text-white'
                    : 'bg-[#f24570]/10 text-[#9f1239] dark:text-rose-200 hover:bg-[#f24570]/20'
                }`}
              >
                របស់ខ្ញុំ ({customEntries.length})
              </button>
            )}
          </div>

          {/* Search Input */}
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#707a90]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ស្វែងរកល្បះ ប្រភេទ ឬលេខទំព័រ..."
              className="w-full rounded-xl border border-[#DCE5EE] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900 pl-8 pr-8 py-2 text-xs font-medium text-[#06394d] dark:text-white placeholder:text-[#707a90] focus:border-[#128ab6] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="សម្អាត"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* 3. Two-Zone Explorer: Selector Rail (Left) + Interactive Tree Stage (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left List Selector */}
        <aside className="lg:col-span-4 rounded-2xl border border-[#DCE5EE] dark:border-slate-700 bg-white dark:bg-[#132030] p-3.5 shadow-xs flex flex-col">
          <div className="flex items-center justify-between gap-2 px-1 pb-2.5 border-b border-[#E2EAF2] dark:border-slate-800">
            <span className="text-xs font-bold text-[#06394d] dark:text-white">
              បញ្ជីល្បះ និងចង្កោម ({filteredEntries.length})
            </span>
            <span className="text-[11px] font-medium text-[#707a90] dark:text-slate-400">
              ចុចជ្រើសដើម្បីបង្ហាញ
            </span>
          </div>

          <div className="mt-2.5 space-y-1.5 max-h-[620px] overflow-y-auto pr-1">
            {filteredEntries.length === 0 ? (
              <div className="py-10 px-4 text-center text-xs text-[#707a90] dark:text-slate-400">
                មិនមានគំរូមែកធាងត្រូវនឹង «{searchQuery}» ទេ — សូមសាកល្បងពាក្យផ្សេង។
              </div>
            ) : (
              filteredEntries.map((entry) => {
                const isSelected = activeEntry?.id === entry.id;
                const isCustom = 'isCustom' in entry;
                return (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => setSelectedId(entry.id)}
                    className={`w-full text-left rounded-xl border px-3 py-2.5 transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-[#128ab6] bg-[#128ab6]/10 dark:bg-[#128ab6]/20 dark:border-sky-400'
                        : 'border-transparent bg-[#F8FAFC] dark:bg-slate-900/50 hover:border-[#DCE5EE] dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <span
                        className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg font-mono text-[11px] font-bold tabular-nums ${
                          isSelected
                            ? 'bg-[#06394d] text-white dark:bg-[#128ab6]'
                            : 'bg-white dark:bg-slate-800 text-[#06394d] dark:text-slate-200 border border-[#DCE5EE] dark:border-slate-700'
                        }`}
                      >
                        {String(entry.number).padStart(2, '0')}
                      </span>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="text-xs sm:text-[13px] font-bold text-[#06394d] dark:text-white leading-snug line-clamp-2">
                          {entry.sentence}
                        </div>
                        <div className="text-[11px] text-[#707a90] dark:text-slate-400 truncate">
                          <span>{entry.subTopic}</span>
                          <span aria-hidden="true"> · </span>
                          <span>{isCustom ? 'បន្ថែមផ្ទាល់ខ្លួន' : entry.pageRef}</span>
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Right Interactive Diagram & Grammatical Breakdown Stage */}
        {activeEntry && (
          <section className="lg:col-span-8 rounded-2xl border border-[#DCE5EE] dark:border-slate-700 bg-white dark:bg-[#132030] p-4 sm:p-6 shadow-xs flex flex-col justify-between space-y-5">
            <div className="space-y-4">
              {/* Top Controls & Typographic Metadata */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2EAF2] dark:border-slate-800 pb-3.5">
                <div className="space-y-0.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#707a90] dark:text-slate-400">
                    <span className="font-mono font-bold text-[#128ab6] dark:text-sky-300 tabular-nums">
                      គំរូទី {String(activeEntry.number).padStart(2, '0')}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{activeCategoryInfo.shortLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>{activeEntry.pageRef}</span>
                    {'isCustom' in activeEntry && activeEntry.addedByName && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>ដោយ {activeEntry.addedByName}</span>
                      </>
                    )}
                  </div>
                  <h3 className="text-sm sm:text-base font-bold text-[#06394d] dark:text-white">
                    {activeEntry.subTopic}
                  </h3>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <div className="inline-flex items-center rounded-xl border border-[#DCE5EE] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900 p-0.5">
                    <button
                      type="button"
                      onClick={handlePrev}
                      disabled={activeIndexInFiltered <= 0}
                      aria-label="គំរូមុន"
                      className="rounded-lg p-1.5 text-[#06394d] dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <span className="px-2 font-mono text-[11px] font-bold text-[#707a90] dark:text-slate-300 tabular-nums">
                      {activeIndexInFiltered + 1}/{filteredEntries.length}
                    </span>
                    <button
                      type="button"
                      onClick={handleNext}
                      disabled={
                        activeIndexInFiltered < 0 ||
                        activeIndexInFiltered >= filteredEntries.length - 1
                      }
                      aria-label="គំរូបន្ទាប់"
                      className="rounded-lg p-1.5 text-[#06394d] dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSaveEntryToNotes(activeEntry)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#128ab6]/35 bg-[#128ab6]/10 hover:bg-[#128ab6]/20 px-3 py-1.5 text-xs font-bold text-[#06394d] dark:text-sky-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <BookmarkPlus className="h-3.5 w-3.5 text-[#128ab6] dark:text-sky-300" />
                    <span>
                      {savedNoticeId === activeEntry.id
                        ? 'បានរក្សាទុក!'
                        : 'រក្សាទុកចំណាំ'}
                    </span>
                  </button>

                  {'isCustom' in activeEntry && (
                    <button
                      type="button"
                      onClick={() => handleDeleteCustomEntry(activeEntry.id)}
                      aria-label="លុបមែកធាងផ្ទាល់ខ្លួន"
                      className="rounded-xl border border-rose-200 dark:border-rose-800/70 bg-rose-50 dark:bg-rose-950/40 p-1.5 text-rose-600 dark:text-rose-300 hover:bg-rose-100 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Sentence & Rewrite Formula */}
              <div className="rounded-xl border border-[#E2EAF2] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/50 p-4 space-y-2">
                <p className="khmer-reading-prose font-bold text-[#06394d] dark:text-white">
                  «{activeEntry.sentence}»
                </p>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-bold text-[#707a90] dark:text-slate-400">
                    រូបមន្តបំបែក៖
                  </span>
                  <code className="font-mono font-semibold text-[#128ab6] dark:text-sky-300 break-words">
                    {activeEntry.formula}
                  </code>
                </div>
              </div>

              {/* Live SVG Syntax Tree & Nested Box Diagram */}
              <KhmerSyntaxTreeDiagram
                key={activeEntry.id}
                sentence={activeEntry.sentence}
                tree={activeEntry.tree}
                defaultView={activeEntry.defaultView ?? 'tree'}
              />
            </div>

            {/* Grammatical Notes */}
            <div className="rounded-xl border border-[#E2EAF2] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/40 p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-[#06394d] dark:text-sky-200">
                <GitFork className="h-3.5 w-3.5 text-[#128ab6] dark:text-sky-300" />
                <span>សេចក្តីពន្យល់ និងចំណុចសម្គាល់វេយ្យាករណ៍</span>
              </div>
              <ul className="space-y-1.5 text-xs sm:text-[13px] text-stone-700 dark:text-slate-300 leading-relaxed">
                {activeEntry.grammarNotes.map((note, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#128ab6]" />
                    <span>{note}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}
      </div>
        </>
      )}

      {/* Custom Tree / Cluster Creator Modal */}
      {creatorOpen && (
        <CustomSyntaxTreeModal
          nextNumber={allEntries.length + 1}
          onClose={() => setCreatorOpen(false)}
          onCreate={(entry) => {
            setCustomEntries((prev) => [...prev, entry]);
            setWorkspaceMode('trees');
            setSelectedId(entry.id);
            setActiveFilter('all');
            setCreatorOpen(false);
          }}
        />
      )}
    </div>
  );
}

interface CustomSyntaxTreeModalProps {
  nextNumber: number;
  onClose: () => void;
  onCreate: (entry: CustomSyntaxTreeEntry) => void;
}

function CustomSyntaxTreeModal({
  nextNumber,
  onClose,
  onCreate,
}: CustomSyntaxTreeModalProps) {
  const [mode, setMode] = useState<'sentence' | 'cluster'>('sentence');
  const [role, setRole] = useState<'teacher' | 'student'>('teacher');
  const [authorName, setAuthorName] = useState('');
  const [subTopic, setSubTopic] = useState('');
  const [noteText, setNoteText] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Sentence mode tokens
  const [subjectTokens, setSubjectTokens] = useState<TreeTokenInput[]>([
    { label: 'ន', word: 'យុវជន' },
    { label: 'ព(គុ)', word: 'ខ្មែរ' },
  ]);
  const [verbTokens, setVerbTokens] = useState<TreeTokenInput[]>([
    { label: 'កិ', word: 'ថែរក្សា' },
  ]);
  const [objectTokens, setObjectTokens] = useState<TreeTokenInput[]>([
    { label: 'ន', word: 'វប្បធម៌' },
    { label: 'ព', word: 'ជាតិ' },
  ]);
  const [prepWord, setPrepWord] = useState('ដោយ');
  const [prepObjectTokens, setPrepObjectTokens] = useState<TreeTokenInput[]>([
    { label: 'ន', word: 'មោទនភាព ។' },
  ]);

  // Cluster mode tokens
  const [clusterCoreTokens, setClusterCoreTokens] = useState<TreeTokenInput[]>([
    { label: 'ន', word: 'សិស្ស' },
    { label: 'ព(គុ)', word: 'ឆ្នើម' },
    { label: 'កំ(គុ.ចំ)', word: 'ម្នាក់' },
  ]);
  const [clusterPrepWord, setClusterPrepWord] = useState('នៃ');
  const [clusterPrepTokens, setClusterPrepTokens] = useState<TreeTokenInput[]>([
    { label: 'ន', word: 'វិទ្យាល័យ' },
    { label: 'កំ(គុ.ច)', word: 'នេះ' },
  ]);

  const previewData = useMemo<{
    sentence: string;
    formula: string;
    tree: SyntaxTreeNode;
  } | null>(() => {
    if (mode === 'sentence') {
      const built = buildSyntaxTreeFromTokens({
        subjectTokens,
        verbTokens,
        objectTokens,
        prepToken: prepWord.trim() ? { label: 'ធ', word: prepWord.trim() } : null,
        prepObjectTokens,
      });
      if (!built) return null;
      const hasObj = objectTokens.some((t) => t.word.trim());
      const hasPrep =
        Boolean(prepWord.trim()) && prepObjectTokens.some((t) => t.word.trim());
      const formula = `ល → កន.ប្រ + កកិ[កិ${hasObj ? ' + កន' : ''}${
        hasPrep ? ' + កមធ' : ''
      }]`;
      return { ...built, formula };
    }

    const core = clusterCoreTokens.filter((t) => t.word.trim());
    const prepObj = clusterPrepTokens.filter((t) => t.word.trim());
    if (core.length === 0) return null;

    const hasClusterPrep = Boolean(clusterPrepWord.trim()) && prepObj.length > 0;
    const coreNode: SyntaxTreeNode = {
      label: 'កន',
      children: core.map((t) => ({
        label: t.label || 'ន',
        word: t.word.trim(),
      })),
    };

    const children: SyntaxTreeNode[] = hasClusterPrep
      ? [
          coreNode,
          {
            label: 'កមធ=(ព)',
            children: [
              { label: 'ធ', word: clusterPrepWord.trim() },
              {
                label: 'កន',
                children: prepObj.map((t) => ({
                  label: t.label || 'ន',
                  word: t.word.trim(),
                })),
              },
            ],
          },
        ]
      : coreNode.children!;

    const words = [
      ...core.map((t) => t.word.trim()),
      ...(hasClusterPrep
        ? [clusterPrepWord.trim(), ...prepObj.map((t) => t.word.trim())]
        : []),
    ];

    return {
      sentence: words.join(' '),
      formula: hasClusterPrep
        ? 'កន → កន[...] + កមធ=(ព)[ធ + កន[...]]'
        : `កន → ${core.map((c) => c.label).join(' + ')}`,
      tree: {
        label: 'កន',
        children,
      },
    };
  }, [
    mode,
    subjectTokens,
    verbTokens,
    objectTokens,
    prepWord,
    prepObjectTokens,
    clusterCoreTokens,
    clusterPrepWord,
    clusterPrepTokens,
  ]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!previewData) {
      setErrorMsg('សូមបំពេញពាក្យយ៉ាងតិច ១ ចង្កោម ឬ ប្រធាន និងកិរិយា ដើម្បីបង្កើតមែកធាង។');
      return;
    }

    const id = `custom-tree-${Date.now()}`;
    const entry: CustomSyntaxTreeEntry = {
      id,
      number: nextNumber,
      category: mode === 'cluster' ? 'cluster' : 'simple-vp',
      subTopic:
        subTopic.trim() ||
        (mode === 'cluster'
          ? 'ចង្កោមកន្សោមនាមបង្កើតថ្មី'
          : 'ល្បះមែកធាងបង្កើតថ្មី'),
      pageRef: 'បន្ថែមផ្ទាល់ខ្លួន',
      sentence: previewData.sentence,
      formula: previewData.formula,
      grammarNotes: [
        noteText.trim() ||
          `គំនូសតាងបង្កើតដោយ${role === 'teacher' ? 'គ្រូបង្រៀន' : 'សិស្ស'}${
            authorName.trim() ? ` (${authorName.trim()})` : ''
          }។`,
      ],
      tree: previewData.tree,
      isCustom: true,
      addedByRole: role,
      addedByName: authorName.trim() || undefined,
      createdAt: new Date().toISOString(),
    };
    onCreate(entry);
  };

  const renderTokenEditor = (
    title: string,
    tokens: TreeTokenInput[],
    setTokens: React.Dispatch<React.SetStateAction<TreeTokenInput[]>>,
    defaultLabel: string
  ) => (
    <div className="space-y-2 rounded-xl border border-[#DCE5EE] dark:border-slate-700 bg-white dark:bg-slate-900 p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-[#06394d] dark:text-sky-200">
          {title}
        </span>
        <button
          type="button"
          onClick={() =>
            setTokens((prev) => [...prev, { label: defaultLabel, word: '' }])
          }
          className="inline-flex items-center gap-1 text-[11px] font-bold text-[#128ab6] dark:text-sky-300 hover:underline cursor-pointer"
        >
          <Plus className="h-3 w-3" />
          ថែមពាក្យ
        </button>
      </div>
      <div className="space-y-1.5">
        {tokens.map((tok, idx) => (
          <div key={idx} className="flex items-center gap-2">
            <select
              value={tok.label}
              onChange={(e) =>
                setTokens((prev) =>
                  prev.map((item, i) =>
                    i === idx ? { ...item, label: e.target.value } : item
                  )
                )
              }
              className="w-24 rounded-lg border border-[#DCE5EE] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800 px-2 py-1.5 text-xs font-bold text-[#06394d] dark:text-white"
            >
              {POS_CHOICES.map((pos) => (
                <option key={pos} value={pos}>
                  {pos}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={tok.word}
              onChange={(e) => {
                setTokens((prev) =>
                  prev.map((item, i) =>
                    i === idx ? { ...item, word: e.target.value } : item
                  )
                );
                setErrorMsg('');
              }}
              placeholder="បញ្ចូលពាក្យ..."
              className="flex-1 min-w-0 rounded-lg border border-[#DCE5EE] dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs text-stone-900 dark:text-white focus:border-[#128ab6] focus:outline-none"
            />
            <button
              type="button"
              onClick={() =>
                setTokens((prev) => prev.filter((_, i) => i !== idx))
              }
              aria-label="លុបពាក្យ"
              className="rounded-lg p-1 text-stone-400 hover:text-rose-600 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="បង្កើតមែកធាង ឬចង្កោមថ្មី"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#06394d]/60 backdrop-blur-xs p-3 sm:p-5"
    >
      <div className="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-[22px] bg-white dark:bg-[#101B28] border border-[#DCE5EE] dark:border-slate-700 shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 bg-white dark:bg-[#101B28] border-b border-[#E2EAF2] dark:border-slate-800 px-5 py-4">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-[#06394d] dark:text-white">
              បង្កើតគំរូល្បះមែកធាង ឬចង្កោមពាក្យថ្មី (ទី {nextNumber})
            </h3>
            <p className="text-xs text-[#707a90] dark:text-slate-400">
              ជ្រើសរើសបង្កើតល្បះពេញលេញ (ល) ឬចង្កោមកន្សោមនាម (កន) រួចមើលគំនូសតាងភ្លាមៗ
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="បិទ"
            className="rounded-xl p-2 text-stone-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {errorMsg && (
            <p className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 px-3.5 py-2 text-xs font-semibold text-rose-700 dark:text-rose-300">
              {errorMsg}
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-bold text-stone-700 dark:text-slate-300 mb-1">
                ប្រភេទគំនូសតាង
              </label>
              <div className="flex rounded-xl bg-[#F5F9FC] dark:bg-slate-900 p-1 border border-[#DCE5EE] dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setMode('sentence')}
                  className={`flex-1 rounded-lg py-1.5 text-xs font-bold cursor-pointer ${
                    mode === 'sentence'
                      ? 'bg-[#06394d] text-white'
                      : 'text-stone-600 dark:text-slate-300'
                  }`}
                >
                  ល្បះ (ល)
                </button>
                <button
                  type="button"
                  onClick={() => setMode('cluster')}
                  className={`flex-1 rounded-lg py-1.5 text-xs font-bold cursor-pointer ${
                    mode === 'cluster'
                      ? 'bg-[#128ab6] text-white'
                      : 'text-stone-600 dark:text-slate-300'
                  }`}
                >
                  ចង្កោម (កន)
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 dark:text-slate-300 mb-1">
                អ្នកបង្កើត
              </label>
              <div className="flex rounded-xl bg-[#F5F9FC] dark:bg-slate-900 p-1 border border-[#DCE5EE] dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setRole('teacher')}
                  className={`flex-1 rounded-lg py-1.5 text-xs font-bold cursor-pointer ${
                    role === 'teacher'
                      ? 'bg-[#06394d] text-white'
                      : 'text-stone-600 dark:text-slate-300'
                  }`}
                >
                  គ្រូ
                </button>
                <button
                  type="button"
                  onClick={() => setRole('student')}
                  className={`flex-1 rounded-lg py-1.5 text-xs font-bold cursor-pointer ${
                    role === 'student'
                      ? 'bg-[#128ab6] text-white'
                      : 'text-stone-600 dark:text-slate-300'
                  }`}
                >
                  សិស្ស
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 dark:text-slate-300 mb-1">
                ឈ្មោះ (បើមាន)
              </label>
              <input
                type="text"
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="ឈ្មោះគ្រូ ឬសិស្ស..."
                className="w-full rounded-xl border border-[#DCE5EE] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-stone-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 dark:text-slate-300 mb-1">
                ចំណងជើងមេរៀន
              </label>
              <input
                type="text"
                value={subTopic}
                onChange={(e) => setSubTopic(e.target.value)}
                placeholder="ឧ. ល្បះមាន កមធ បំបែប..."
                className="w-full rounded-xl border border-[#DCE5EE] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-stone-900 dark:text-white"
              />
            </div>
          </div>

          {mode === 'sentence' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {renderTokenEditor(
                'កន.ប្រ (ប្រធាន)',
                subjectTokens,
                setSubjectTokens,
                'ន'
              )}
              {renderTokenEditor(
                'កិរិយាស្នូលក្នុង កកិ',
                verbTokens,
                setVerbTokens,
                'កិ'
              )}
              {renderTokenEditor(
                'កន កម្មបទ (បើមាន)',
                objectTokens,
                setObjectTokens,
                'ន'
              )}
              <div className="space-y-2 rounded-xl border border-[#DCE5EE] dark:border-slate-700 bg-white dark:bg-slate-900 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#06394d] dark:text-sky-200">
                    កមធ (ធ្នាក់ + កន បើមាន)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setPrepObjectTokens((prev) => [
                        ...prev,
                        { label: 'ន', word: '' },
                      ])
                    }
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-[#128ab6] dark:text-sky-300 hover:underline cursor-pointer"
                  >
                    <Plus className="h-3 w-3" />
                    ថែមពាក្យ
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-24 rounded-lg bg-[#F8FAFC] dark:bg-slate-800 border border-[#DCE5EE] dark:border-slate-700 px-2 py-1.5 text-center text-xs font-bold text-[#06394d] dark:text-white">
                    ធ (ធ្នាក់)
                  </span>
                  <input
                    type="text"
                    value={prepWord}
                    onChange={(e) => setPrepWord(e.target.value)}
                    placeholder="ឧ. ក្នុង / នៅ / ដោយ..."
                    className="flex-1 min-w-0 rounded-lg border border-[#DCE5EE] dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs"
                  />
                </div>
                {prepObjectTokens.map((tok, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <select
                      value={tok.label}
                      onChange={(e) =>
                        setPrepObjectTokens((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, label: e.target.value } : item
                          )
                        )
                      }
                      className="w-24 rounded-lg border border-[#DCE5EE] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800 px-2 py-1.5 text-xs font-bold"
                    >
                      {POS_CHOICES.map((pos) => (
                        <option key={pos} value={pos}>
                          {pos}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={tok.word}
                      onChange={(e) =>
                        setPrepObjectTokens((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, word: e.target.value } : item
                          )
                        )
                      }
                      placeholder="បំពេញនាម..."
                      className="flex-1 min-w-0 rounded-lg border border-[#DCE5EE] dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setPrepObjectTokens((prev) =>
                          prev.filter((_, i) => i !== idx)
                        )
                      }
                      aria-label="លុប"
                      className="rounded-lg p-1 text-stone-400 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {renderTokenEditor(
                'ចង្កោមនាមស្នូល (កន)',
                clusterCoreTokens,
                setClusterCoreTokens,
                'ព(គុ)'
              )}
              <div className="space-y-2 rounded-xl border border-[#DCE5EE] dark:border-slate-700 bg-white dark:bg-slate-900 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#06394d] dark:text-sky-200">
                    កមធ=(ព) ពង្រីកបន្ថែម (បើមាន)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setClusterPrepTokens((prev) => [
                        ...prev,
                        { label: 'ន', word: '' },
                      ])
                    }
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-[#128ab6] dark:text-sky-300 hover:underline cursor-pointer"
                  >
                    <Plus className="h-3 w-3" />
                    ថែមពាក្យ
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-24 rounded-lg bg-[#F8FAFC] dark:bg-slate-800 border border-[#DCE5EE] dark:border-slate-700 px-2 py-1.5 text-center text-xs font-bold">
                    ធ (ធ្នាក់)
                  </span>
                  <input
                    type="text"
                    value={clusterPrepWord}
                    onChange={(e) => setClusterPrepWord(e.target.value)}
                    placeholder="ឧ. នៃ / របស់..."
                    className="flex-1 min-w-0 rounded-lg border border-[#DCE5EE] dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs"
                  />
                </div>
                {clusterPrepTokens.map((tok, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <select
                      value={tok.label}
                      onChange={(e) =>
                        setClusterPrepTokens((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, label: e.target.value } : item
                          )
                        )
                      }
                      className="w-24 rounded-lg border border-[#DCE5EE] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800 px-2 py-1.5 text-xs font-bold"
                    >
                      {POS_CHOICES.map((pos) => (
                        <option key={pos} value={pos}>
                          {pos}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={tok.word}
                      onChange={(e) =>
                        setClusterPrepTokens((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, word: e.target.value } : item
                          )
                        )
                      }
                      placeholder="បំពេញពាក្យ..."
                      className="flex-1 min-w-0 rounded-lg border border-[#DCE5EE] dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setClusterPrepTokens((prev) =>
                          prev.filter((_, i) => i !== idx)
                        )
                      }
                      aria-label="លុប"
                      className="rounded-lg p-1 text-stone-400 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-stone-700 dark:text-slate-300 mb-1">
              ការពន្យល់វេយ្យាករណ៍ (បើមាន)
            </label>
            <input
              type="text"
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="សរសេរចំណុចសម្គាល់ខ្លីៗសម្រាប់សិស្សចងចាំ..."
              className="w-full rounded-xl border border-[#DCE5EE] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-stone-900 dark:text-white"
            />
          </div>

          {previewData && (
            <div className="space-y-1.5">
              <div className="text-xs font-bold text-[#128ab6] dark:text-sky-300">
                មើលជាមុន (Preview) · {previewData.formula}
              </div>
              <KhmerSyntaxTreeDiagram
                sentence={previewData.sentence}
                tree={previewData.tree}
              />
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E2EAF2] dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#DCE5EE] dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-xs font-bold text-stone-700 dark:text-slate-200 hover:bg-slate-100 cursor-pointer"
            >
              បោះបង់
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#06394d] dark:bg-[#128ab6] px-5 py-2 text-xs font-bold text-white hover:opacity-95 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              រក្សាទុកចូលកម្រងមែកធាង
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
