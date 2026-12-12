import {
  ArrowLeftRight,
  ArrowRight,
  BookmarkPlus,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Layers,
  RotateCcw,
  Search,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  ALLOMORPH_VARGA_RULES,
  DERIVED_CONTRAST_PAIRS,
  DERIVED_SERIES_PARTS,
  DERIVED_WORD_ENTRIES,
  DERIVED_WORDS_QUIZ,
  ORIGINAL_FOOTNOTES,
  SOURCE_CITATION,
  THEORY_TERMINOLOGY_NOTES,
  type AllomorphCode,
  type DerivedQuizQuestion,
  type DerivedSeriesPart,
  type DerivedWordEntry,
  type InfixRegister,
} from '../data/derivedWordsLesson';
import type { KhmerNoteCategory, SubjectId } from '../types';

export type DerivedWorkspaceTab = 'explorer' | 'theory' | 'quiz';

interface DerivedWordsStudyViewProps {
  initialEntryId?: string | null;
  initialTab?: DerivedWorkspaceTab;
  onSaveNote: (
    subjectId: SubjectId | KhmerNoteCategory,
    title: string,
    content: string
  ) => void;
}

const KHMER_OPTION_LETTERS = ['ក', 'ខ', 'គ', 'ឃ'];

const ALLOMORPH_FILTERS: Array<{
  id: 'all' | AllomorphCode;
  label: string;
}> = [
  { id: 'all', label: 'ទាំងអស់' },
  { id: 'ម', label: "[-អ'ម-]" },
  { id: 'ន', label: "[-អ'ន-]" },
  { id: 'ណ', label: "[-អ'ណ-]" },
  { id: 'ញ', label: "[-អ'ញ-]" },
  { id: 'ង', label: "[-អ'ង-]" },
];

export default function DerivedWordsStudyView({
  initialEntryId,
  initialTab = 'explorer',
  onSaveNote,
}: DerivedWordsStudyViewProps) {
  const [activeTab, setActiveTab] = useState<DerivedWorkspaceTab>(initialTab);
  const [partFilter, setPartFilter] = useState<'all' | DerivedSeriesPart>('all');
  const [registerFilter, setRegisterFilter] = useState<'all' | InfixRegister>(
    'all'
  );
  const [allomorphFilter, setAllomorphFilter] = useState<'all' | AllomorphCode>(
    'all'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string>(
    initialEntryId || DERIVED_WORD_ENTRIES[0].id
  );
  const [activeVargaCode, setActiveVargaCode] = useState<AllomorphCode>('ម');
  const [savedNoticeId, setSavedNoticeId] = useState<string | null>(null);

  // Quiz state
  const [quizCategory, setQuizCategory] = useState<
    'all' | DerivedQuizQuestion['category']
  >('all');
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});

  useEffect(() => {
    if (initialEntryId) {
      const target = DERIVED_WORD_ENTRIES.find((e) => e.id === initialEntryId);
      if (target) {
        setActiveTab('explorer');
        setSelectedId(target.id);
        setPartFilter('all');
        setRegisterFilter('all');
        setAllomorphFilter('all');
        setSearchQuery('');
      }
    }
  }, [initialEntryId]);

  const partCounts = useMemo(() => {
    const counts = new Map<DerivedSeriesPart, number>();
    for (const part of DERIVED_SERIES_PARTS) counts.set(part, 0);
    for (const entry of DERIVED_WORD_ENTRIES) {
      counts.set(entry.seriesPart, (counts.get(entry.seriesPart) ?? 0) + 1);
    }
    return counts;
  }, []);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return DERIVED_WORD_ENTRIES.filter((entry) => {
      if (partFilter !== 'all' && entry.seriesPart !== partFilter) {
        return false;
      }
      if (registerFilter !== 'all' && entry.register !== registerFilter) {
        return false;
      }
      if (allomorphFilter !== 'all' && entry.allomorph !== allomorphFilter) {
        return false;
      }
      if (!q) return true;
      return (
        entry.rootWord.toLowerCase().includes(q) ||
        entry.derivedCluster.toLowerCase().includes(q) ||
        entry.derivedSeparate.toLowerCase().includes(q) ||
        entry.meaning.toLowerCase().includes(q) ||
        entry.orderNo.includes(q) ||
        entry.infixNotation.toLowerCase().includes(q)
      );
    });
  }, [partFilter, registerFilter, allomorphFilter, searchQuery]);

  const selectedEntry: DerivedWordEntry = useMemo(() => {
    return (
      filteredEntries.find((e) => e.id === selectedId) ??
      filteredEntries[0] ??
      DERIVED_WORD_ENTRIES.find((e) => e.id === selectedId) ??
      DERIVED_WORD_ENTRIES[0]
    );
  }, [filteredEntries, selectedId]);

  const currentIdx = filteredEntries.findIndex(
    (e) => e.id === selectedEntry.id
  );

  // Sibling entries that share the exact same rootWord (e.g. ស្ទុះ → សម្ទុះ / សន្ទុះ)
  const siblingEntries = useMemo(() => {
    const normalizeRoot = (w: string) => w.replace(/[¹²³⁴⁵⁶⁷⁸]/g, '').trim();
    const targetRoot = normalizeRoot(selectedEntry.rootWord);
    return DERIVED_WORD_ENTRIES.filter(
      (e) =>
        normalizeRoot(e.rootWord) === targetRoot && e.id !== selectedEntry.id
    );
  }, [selectedEntry]);

  const activeVargaRule = useMemo(
    () =>
      ALLOMORPH_VARGA_RULES.find((r) => r.allomorph === activeVargaCode) ??
      ALLOMORPH_VARGA_RULES[4],
    [activeVargaCode]
  );

  const filteredQuiz = useMemo(() => {
    if (quizCategory === 'all') return DERIVED_WORDS_QUIZ;
    return DERIVED_WORDS_QUIZ.filter((q) => q.category === quizCategory);
  }, [quizCategory]);

  const totalAnswered = Object.keys(quizAnswers).length;
  const totalCorrect = DERIVED_WORDS_QUIZ.filter(
    (q) => quizAnswers[q.id] === q.correctIndex
  ).length;

  const handleSaveEntryNote = (entry: DerivedWordEntry) => {
    const separateLabel =
      entry.derivedSeparate === '-' || entry.derivedSeparate === 'គ្មានព្យាង្គរាយ'
        ? 'គ្មានទម្រង់ព្យាង្គរាយ'
        : entry.derivedSeparate;
    const noteTarget =
      entry.derivedCluster === 'គ្មានព្យាង្គតម្រួត'
        ? entry.derivedSeparate
        : entry.derivedCluster;
    const content = [
      `ល.រ ${entry.orderNo} (${entry.seriesPart}) · ប្រភព៖ ${SOURCE_CITATION.journal}`,
      `ពាក្យដើម (ព្យាង្គតម្រួត)៖ ${entry.rootWord} (${entry.rootPos})`,
      `អន្តេបទ៖ ${entry.infixNotation} (${entry.register} · កាឡារូបសព្ទ [${entry.allomorph}])`,
      `ពាក្យកម្លាយ (ព្យាង្គតម្រួត)៖ ${entry.derivedCluster} (${entry.derivedPos})`,
      `ព្យាង្គរាយ៖ ${separateLabel}`,
      '',
      `ន័យសេចក្ដី៖ ${entry.meaning}`,
      `ក្បួនអក្ខរាវិរុទ្ធ៖ ${entry.orthographyNote}`,
      `ឧទាហរណ៍៖ ${entry.exampleSentence}`,
    ].join('\n');
    onSaveNote('khmer', `ពាក្យក្លាយ៖ ${entry.rootWord} → ${noteTarget}`, content);
    setSavedNoticeId(entry.id);
    window.setTimeout(() => setSavedNoticeId(null), 2200);
  };

  const handleJumpToWord = (derivedWord: string) => {
    const stripFn = (s: string) => s.replace(/[¹²³⁴⁵⁶⁷⁸]/g, '').trim();
    const target = stripFn(derivedWord);
    const match = DERIVED_WORD_ENTRIES.find(
      (e) =>
        stripFn(e.derivedCluster) === target ||
        stripFn(e.derivedSeparate) === target ||
        stripFn(e.rootWord) === target
    );
    if (match) {
      setPartFilter('all');
      setRegisterFilter('all');
      setAllomorphFilter('all');
      setSearchQuery('');
      setSelectedId(match.id);
      setActiveTab('explorer');
    }
  };

  const primaryDerivedWord =
    selectedEntry.derivedCluster === 'គ្មានព្យាង្គតម្រួត'
      ? selectedEntry.derivedSeparate
      : selectedEntry.derivedCluster;

  return (
    <div className="space-y-5">
      {/* Top Banner Header */}
      <section className="rounded-2xl bg-[#06394d] dark:bg-[#0B2230] border border-[#0a4c66] dark:border-[#128ab6]/30 text-white px-5 py-4 sm:px-6 sm:py-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#7DD3FC]">
              <span>{SOURCE_CITATION.journal}</span>
              <span aria-hidden="true">·</span>
              <span>រូបសព្ទអន្តេបទ {SOURCE_CITATION.morphemePair}</span>
              <span aria-hidden="true">·</span>
              <span>{SOURCE_CITATION.researcher}</span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold tracking-tight text-white tabular-nums">
              ពាក្យក្លាយ និងពាក្យកម្លាយព្យាង្គតម្រួត (ភាគ ០១ ដល់ ១០ · សរុប {DERIVED_WORD_ENTRIES.length} ពាក្យ)
            </h2>
          </div>

          {/* Workspace Mode Switcher */}
          <div className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-white/10 p-1 border border-white/15">
            <button
              type="button"
              onClick={() => setActiveTab('explorer')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'explorer'
                  ? 'bg-white text-[#06394d] shadow-xs'
                  : 'text-slate-200 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              <span>តារាង និងម៉ាស៊ីនវិភាគ</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('theory')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'theory'
                  ? 'bg-white text-[#06394d] shadow-xs'
                  : 'text-slate-200 hover:bg-white/10 hover:text-white'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>ក្បួនកាឡារូបសព្ទ និងទ្រឹស្តី</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('quiz')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'quiz'
                  ? 'bg-white text-[#06394d] shadow-xs'
                  : 'text-slate-200 hover:bg-white/10 hover:text-white'
              }`}
            >
              <ClipboardCheck className="h-3.5 w-3.5" />
              <span className="tabular-nums">
                លំហាត់ប្រតិបត្តិ ({DERIVED_WORDS_QUIZ.length})
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* === TAB 1: EXPLORER & MORPHOLOGICAL DECOMPOSER === */}
      {activeTab === 'explorer' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* LEFT RAIL: Scope, Search & Interactive Table */}
          <aside className="lg:col-span-5 rounded-2xl border border-[#DCE5EE] dark:border-slate-700/80 bg-white dark:bg-[#132030] p-4 space-y-3.5 shadow-xs">
            {/* Series Part Selector (All 10 Parts · 292 Words) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-[#707a90] dark:text-slate-400">
                  ជ្រើសរើសភាគ (០១–១០)
                </span>
                <span className="text-[11px] font-mono font-bold text-[#128ab6] dark:text-sky-300 tabular-nums whitespace-nowrap">
                  បង្ហាញ {filteredEntries.length} / {DERIVED_WORD_ENTRIES.length} ពាក្យ
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setPartFilter('all')}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-bold border transition-colors whitespace-nowrap shrink-0 tabular-nums cursor-pointer ${
                    partFilter === 'all'
                      ? 'border-[#06394d] bg-[#06394d] text-white dark:border-[#128ab6] dark:bg-[#128ab6]'
                      : 'border-[#DCE5EE] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900 text-[#475569] dark:text-slate-300 hover:border-[#128ab6]/60'
                  }`}
                >
                  ទាំងអស់ ({DERIVED_WORD_ENTRIES.length})
                </button>
                {DERIVED_SERIES_PARTS.map((part) => {
                  const isActive = partFilter === part;
                  const count = partCounts.get(part) ?? 0;
                  return (
                    <button
                      key={part}
                      type="button"
                      onClick={() => setPartFilter(part)}
                      className={`rounded-lg px-2 py-1 text-[11px] font-bold border transition-colors whitespace-nowrap shrink-0 tabular-nums cursor-pointer ${
                        isActive
                          ? 'border-[#06394d] bg-[#06394d] text-white dark:border-[#128ab6] dark:bg-[#128ab6]'
                          : 'border-[#DCE5EE] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900 text-[#475569] dark:text-slate-300 hover:border-[#128ab6]/60'
                      }`}
                    >
                      {part.replace('ភាគ ', '')} ({count})
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Search Bar */}
            <div className="relative">
              <Search className="h-4 w-4 text-[#707a90] dark:text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ស្វែងរកពាក្យដើម ពាក្យកម្លាយ ឬលេខ (ឧ. ក្ដាប់, ចង្អើរ, ២៤២)..."
                className="w-full rounded-xl border border-[#DCE5EE] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900 pl-9 pr-3 py-2 text-xs text-[#06394d] dark:text-white placeholder:text-[#707a90] dark:placeholder:text-slate-400 focus:border-[#128ab6] focus:outline-none"
              />
            </div>

            {/* Allomorph & Register Filter Buttons */}
            <div className="space-y-1.5">
              <div className="flex flex-wrap gap-1.5">
                {ALLOMORPH_FILTERS.map((flt) => {
                  const isActive = allomorphFilter === flt.id;
                  return (
                    <button
                      key={flt.id}
                      type="button"
                      onClick={() => setAllomorphFilter(flt.id)}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-bold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isActive
                          ? 'border-[#128ab6] bg-[#128ab6]/14 text-[#06394d] dark:bg-[#128ab6]/25 dark:text-sky-200 dark:border-sky-400/50'
                          : 'border-[#DCE5EE] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900 text-[#475569] dark:text-slate-300 hover:border-[#128ab6]/60'
                      }`}
                    >
                      {flt.label}
                    </button>
                  );
                })}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'all', label: 'សំឡេងទាំងពីរ' },
                    { id: 'អឃោសៈ', label: "សំឡេងអឃោសៈ /-អ'ង-/" },
                    { id: 'ឃោសៈ', label: "សំឡេងឃោសៈ /-អ៝'ង-/" },
                  ] as const
                ).map((reg) => (
                  <button
                    key={reg.id}
                    type="button"
                    onClick={() => setRegisterFilter(reg.id)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      registerFilter === reg.id
                        ? 'border-[#f24570]/60 bg-[#f24570]/10 text-[#9f1239] dark:bg-[#f24570]/20 dark:text-rose-200 dark:border-rose-500/40'
                        : 'border-[#DCE5EE] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900 text-[#707a90] dark:text-slate-400 hover:border-[#128ab6]/60'
                    }`}
                  >
                    {reg.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Word Table List */}
            <div className="max-h-[540px] overflow-y-auto pr-1 space-y-1.5">
              {filteredEntries.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#DCE5EE] dark:border-slate-700 py-8 px-4 text-center text-xs text-[#707a90] dark:text-slate-400">
                  មិនមានពាក្យត្រូវនឹងការស្វែងរកទេ — សូមប្ដូរតម្រង ឬចុច «ទាំងអស់»។
                </div>
              ) : (
                filteredEntries.map((entry) => {
                  const isSelected = entry.id === selectedEntry.id;
                  const isClusterless =
                    entry.derivedCluster === 'គ្មានព្យាង្គតម្រួត';
                  const rowDerivedDisplay = isClusterless
                    ? entry.derivedSeparate
                    : entry.derivedCluster;
                  const hasSeparate =
                    entry.derivedSeparate !== '-' &&
                    entry.derivedSeparate !== 'គ្មានព្យាង្គរាយ';
                  return (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={() => setSelectedId(entry.id)}
                      className={`w-full text-left rounded-xl border px-3.5 py-2.5 transition-colors cursor-pointer ${
                        isSelected
                          ? 'border-[#128ab6] bg-[#128ab6]/10 dark:bg-[#128ab6]/20 dark:border-sky-400'
                          : 'border-[#E2EAF2] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/50 hover:border-[#128ab6]/60'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-mono text-[11px] font-bold text-[#707a90] dark:text-slate-400 tabular-nums shrink-0">
                            {entry.orderNo}
                          </span>
                          <span className="text-sm font-bold text-[#06394d] dark:text-white truncate">
                            {entry.rootWord}
                          </span>
                          <ArrowRight className="h-3 w-3 text-[#128ab6] dark:text-sky-400 shrink-0" />
                          <span className="text-sm font-bold text-[#128ab6] dark:text-sky-300 truncate">
                            {rowDerivedDisplay}
                          </span>
                        </div>
                        <span className="font-mono text-[11px] font-semibold text-[#707a90] dark:text-slate-300 shrink-0">
                          {entry.infixNotation}
                        </span>
                      </div>

                      <div className="mt-1 flex items-center justify-between gap-2 text-[11px] text-[#707a90] dark:text-slate-400">
                        <span className="truncate">
                          {isClusterless ? (
                            <>គ្មានព្យាង្គតម្រួត (ប្រើតែព្យាង្គរាយ)</>
                          ) : hasSeparate ? (
                            <>ព្យាង្គរាយ៖ {entry.derivedSeparate}</>
                          ) : (
                            <>
                              {entry.derivedSeparate === 'គ្មានព្យាង្គរាយ'
                                ? 'គ្មានព្យាង្គរាយ'
                                : 'ប្រើតែព្យាង្គតម្រួត'}
                            </>
                          )}
                        </span>
                        <span className="shrink-0">
                          {entry.seriesPart} ·{' '}
                          {entry.derivedPos === '-'
                            ? entry.rootPos === '-'
                              ? '—'
                              : entry.rootPos
                            : entry.derivedPos}
                        </span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </aside>

          {/* RIGHT STAGE: LIVE MORPHOLOGICAL BREAKDOWN WORKBENCH */}
          <section className="lg:col-span-7 space-y-4">
            <div className="rounded-2xl border border-[#DCE5EE] dark:border-slate-700/80 bg-white dark:bg-[#132030] p-5 sm:p-6 shadow-xs space-y-5">
              {/* Top Controls & Metadata Row (zero pill badges) */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-[#E2EAF2] dark:border-slate-800">
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#707a90] dark:text-slate-400">
                    <span className="font-mono font-bold text-[#128ab6] dark:text-sky-300 tabular-nums">
                      ល.រ {selectedEntry.orderNo}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{selectedEntry.seriesPart}</span>
                    <span aria-hidden="true">·</span>
                    <span>សំឡេង{selectedEntry.register}</span>
                    <span aria-hidden="true">·</span>
                    <span>កាឡារូបសព្ទ [{selectedEntry.allomorph}]</span>
                  </div>
                  <h3 className="text-lg sm:text-xl font-bold text-[#06394d] dark:text-white">
                    ការបំបែករចនាសម្ព័ន្ធ៖ {selectedEntry.rootWord} →{' '}
                    <span className="text-[#128ab6] dark:text-sky-300">
                      {primaryDerivedWord}
                    </span>
                  </h3>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={currentIdx <= 0}
                    onClick={() =>
                      currentIdx > 0 &&
                      setSelectedId(filteredEntries[currentIdx - 1].id)
                    }
                    aria-label="ពាក្យមុន"
                    className="rounded-xl border border-[#DCE5EE] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800 p-2 text-[#06394d] dark:text-slate-200 disabled:opacity-40 hover:border-[#128ab6] cursor-pointer disabled:cursor-not-allowed"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={
                      currentIdx < 0 || currentIdx >= filteredEntries.length - 1
                    }
                    onClick={() =>
                      currentIdx >= 0 &&
                      currentIdx < filteredEntries.length - 1 &&
                      setSelectedId(filteredEntries[currentIdx + 1].id)
                    }
                    aria-label="ពាក្យបន្ទាប់"
                    className="rounded-xl border border-[#DCE5EE] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800 p-2 text-[#06394d] dark:text-slate-200 disabled:opacity-40 hover:border-[#128ab6] cursor-pointer disabled:cursor-not-allowed"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSaveEntryNote(selectedEntry)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#06394d] hover:bg-[#094e69] dark:bg-[#128ab6] dark:hover:bg-[#169ece] text-white px-3.5 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <BookmarkPlus className="h-3.5 w-3.5" />
                    <span>
                      {savedNoticeId === selectedEntry.id
                        ? 'បានរក្សាទុក!'
                        : 'រក្សាទុកចូលកំណត់ត្រា'}
                    </span>
                  </button>
                </div>
              </div>

              {/* 3-STAGE MORPHOLOGICAL TRANSFORMATION PIPELINE */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                {/* Stage 1: Consonant-Cluster Root */}
                <div className="rounded-2xl border border-[#DCE5EE] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900/60 p-4 space-y-2.5">
                  <div className="text-[11px] font-bold text-[#707a90] dark:text-slate-400">
                    ១. ពាក្យដើម (ព្យាង្គតម្រួត)
                  </div>
                  <div className="text-2xl font-bold text-[#06394d] dark:text-white tracking-wide">
                    {selectedEntry.rootWord}
                  </div>
                  <div className="pt-2 border-t border-[#E2EAF2] dark:border-slate-800 space-y-1 text-xs text-[#475569] dark:text-slate-300">
                    <div className="flex justify-between">
                      <span>ព្យញ្ជនៈដើម៖</span>
                      <span className="font-bold text-[#06394d] dark:text-white">
                        {selectedEntry.rootHead}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>ជើងព្យញ្ជនៈតម្រួត៖</span>
                      <span className="font-bold text-[#128ab6] dark:text-sky-300">
                        {selectedEntry.rootSubscript}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>ប្រភេទពាក្យដើម៖</span>
                      <span className="font-semibold">
                        {selectedEntry.rootPos === '-'
                          ? 'មិនបញ្ជាក់ក្នុងតារាង'
                          : selectedEntry.rootPos}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Stage 2: Infix & Allomorph Rule */}
                <div className="rounded-2xl border border-[#128ab6]/35 dark:border-sky-500/40 bg-[#128ab6]/8 dark:bg-[#128ab6]/15 p-4 space-y-2.5">
                  <div className="text-[11px] font-bold text-[#128ab6] dark:text-sky-300">
                    ២. អន្តេបទបញ្ចូល (Infix)
                  </div>
                  <div className="font-mono text-2xl font-bold text-[#06394d] dark:text-white">
                    {selectedEntry.infixNotation}
                  </div>
                  <div className="pt-2 border-t border-[#128ab6]/20 dark:border-sky-500/30 space-y-1 text-xs text-[#06394d] dark:text-slate-200">
                    <div className="flex justify-between">
                      <span>កាឡារូបសព្ទចុង៖</span>
                      <span className="font-bold text-[#f24570] dark:text-rose-300">
                        [{selectedEntry.allomorph}]
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>រូបសព្ទគោល៖</span>
                      <span className="font-mono font-semibold">
                        {selectedEntry.register === 'ឃោសៈ'
                          ? "/-អ៝'ង-/"
                          : "/-អ'ង-/"}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>ដំណើរការកម្លាយ៖</span>
                      <span className="font-semibold">
                        {selectedEntry.rootHead} + {selectedEntry.infixNotation}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Stage 3: Derived Word Forms (Cluster vs Separate) */}
                <div className="rounded-2xl border border-[#DCE5EE] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900/60 p-4 space-y-2.5">
                  <div className="text-[11px] font-bold text-[#707a90] dark:text-slate-400">
                    ៣. លទ្ធផលពាក្យកម្លាយ
                  </div>
                  <div className="text-2xl font-bold text-[#128ab6] dark:text-sky-300 tracking-wide">
                    {primaryDerivedWord}
                  </div>
                  <div className="pt-2 border-t border-[#E2EAF2] dark:border-slate-800 space-y-1 text-xs text-[#475569] dark:text-slate-300">
                    <div className="flex justify-between">
                      <span>ព្យាង្គតម្រួត៖</span>
                      <span
                        className={`font-bold ${
                          selectedEntry.derivedCluster === 'គ្មានព្យាង្គតម្រួត'
                            ? 'text-[#f24570] dark:text-rose-300'
                            : 'text-[#06394d] dark:text-white'
                        }`}
                      >
                        {selectedEntry.derivedCluster}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>ព្យាង្គរាយ៖</span>
                      <span
                        className={`font-bold ${
                          selectedEntry.derivedSeparate === '-' ||
                          selectedEntry.derivedSeparate === 'គ្មានព្យាង្គរាយ'
                            ? 'text-[#f24570] dark:text-rose-300'
                            : 'text-emerald-700 dark:text-emerald-300'
                        }`}
                      >
                        {selectedEntry.derivedSeparate === '-'
                          ? 'គ្មាន (ប្រើតម្រួត)'
                          : selectedEntry.derivedSeparate}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>ប្រភេទពាក្យកម្លាយ៖</span>
                      <span className="font-semibold">
                        {selectedEntry.derivedPos === '-'
                          ? 'មិនបញ្ជាក់ក្នុងតារាង'
                          : selectedEntry.derivedPos}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Dual-Infix Sibling Quick Switcher (when root takes 2 different allomorphs like ស្ទុះ / ស្ទូង / ស្ទេះ) */}
              {siblingEntries.length > 0 && (
                <div className="rounded-xl border border-amber-300/80 dark:border-amber-700/60 bg-amber-50/70 dark:bg-amber-950/25 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs text-amber-950 dark:text-amber-200">
                    <ArrowLeftRight className="h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300" />
                    <span>
                      ពាក្យដើម <strong>«{selectedEntry.rootWord}»</strong>{' '}
                      មានទម្រង់អន្តេបទមួយទៀតក្នុងតារាង៖
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {siblingEntries.map((sib) => (
                      <button
                        key={sib.id}
                        type="button"
                        onClick={() => setSelectedId(sib.id)}
                        className="rounded-lg border border-amber-400/70 dark:border-amber-600/60 bg-white dark:bg-slate-900 px-3 py-1 text-xs font-bold text-[#06394d] dark:text-amber-200 hover:bg-amber-100/70 dark:hover:bg-amber-900/40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        ល.រ {sib.orderNo} · {sib.infixNotation} →{' '}
                        {sib.derivedCluster}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Meaning, Orthography Rule & Example Usage */}
              <div className="space-y-3.5">
                <div className="rounded-xl border border-[#E2EAF2] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/50 p-4 space-y-1.5">
                  <div className="text-xs font-bold text-[#06394d] dark:text-white">
                    និយមន័យ និងអត្ថន័យប្រើប្រាស់
                  </div>
                  <p className="khmer-reading-prose text-sm text-[#1e293b] dark:text-slate-200 leading-relaxed">
                    {selectedEntry.meaning}
                  </p>
                </div>

                <div className="rounded-xl border border-[#E2EAF2] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/50 p-4 space-y-1.5">
                  <div className="text-xs font-bold text-[#128ab6] dark:text-sky-300">
                    ចំណុចផ្ទៀងផ្ទាត់អក្ខរាវិរុទ្ធ (វចនានុក្រមសម្ដេច ជួន ណាត)
                  </div>
                  <p className="khmer-reading-prose text-sm text-[#1e293b] dark:text-slate-200 leading-relaxed">
                    {selectedEntry.orthographyNote}
                  </p>
                </div>

                <div className="rounded-xl border border-[#E2EAF2] dark:border-slate-800 bg-white dark:bg-slate-900/40 p-4 space-y-1.5">
                  <div className="text-xs font-bold text-[#707a90] dark:text-slate-400">
                    ឧទាហរណ៍ក្នុងល្បះ
                  </div>
                  <p className="khmer-reading-prose text-base font-medium text-[#06394d] dark:text-white leading-relaxed">
                    «{selectedEntry.exampleSentence}»
                  </p>
                </div>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* === TAB 2: THEORY, ALLOMORPH VARGA MATRIX & CONTRAST RULES === */}
      {activeTab === 'theory' && (
        <div className="space-y-5">
          {/* Interactive Allomorph Varga Explorer */}
          <section className="rounded-2xl border border-[#DCE5EE] dark:border-slate-700/80 bg-white dark:bg-[#132030] p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-[#06394d] dark:text-white">
                  តារាងអន្តរកម្ម៖ កាឡារូបសព្ទទាំង ៥ នៃរូបសព្ទ /-អ'ង-/ និង /-អ៝'ង-/
                </h3>
                <p className="text-xs text-[#707a90] dark:text-slate-400">
                  ចុចលើកាឡារូបសព្ទនីមួយៗដើម្បីមើលក្បួនបត់បែនតាមវគ្គព្យញ្ជនៈ និងចុចលើពាក្យគំរូដើម្បីបំបែក
                </p>
              </div>
            </div>

            {/* 5 Allomorph Selector Buttons */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              {ALLOMORPH_VARGA_RULES.map((rule) => {
                const isSelected = rule.allomorph === activeVargaCode;
                return (
                  <button
                    key={rule.allomorph}
                    type="button"
                    onClick={() => setActiveVargaCode(rule.allomorph)}
                    className={`text-left rounded-xl border p-3.5 transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-[#128ab6] bg-[#128ab6]/12 dark:bg-[#128ab6]/25 dark:border-sky-400'
                        : 'border-[#DCE5EE] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900/50 hover:border-[#128ab6]/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xl font-bold text-[#06394d] dark:text-white">
                        [{rule.allomorph}]
                      </span>
                      <span className="font-mono text-[11px] font-bold text-[#128ab6] dark:text-sky-300">
                        {rule.morphemeTags[0]}
                      </span>
                    </div>
                    <div className="mt-1 text-[11px] font-medium text-[#707a90] dark:text-slate-400 truncate">
                      {rule.vargaLabel.split('(')[0].trim()}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Active Varga Rule Panel */}
            <div className="rounded-2xl border border-[#DCE5EE] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900/60 p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E2EAF2] dark:border-slate-800">
                <div>
                  <div className="text-xs font-bold text-[#128ab6] dark:text-sky-300">
                    {activeVargaRule.morphemeTags.join(' / ')} ·{' '}
                    {activeVargaRule.vargaLabel}
                  </div>
                  <div className="mt-1 text-xs text-[#707a90] dark:text-slate-400">
                    ជើងព្យញ្ជនៈគោលដៅ៖{' '}
                    <strong className="text-[#06394d] dark:text-white">
                      {activeVargaRule.targetConsonants}
                    </strong>
                  </div>
                </div>
              </div>

              <p className="khmer-reading-prose text-sm text-[#1e293b] dark:text-slate-200 leading-relaxed">
                {activeVargaRule.ruleSummary}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {activeVargaRule.examples.map((ex) => (
                  <button
                    key={ex.derived}
                    type="button"
                    onClick={() => handleJumpToWord(ex.derived)}
                    className="group text-left rounded-xl border border-[#DCE5EE] dark:border-slate-700 bg-white dark:bg-[#132030] p-3.5 hover:border-[#128ab6] transition-colors cursor-pointer space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-sm font-bold text-[#06394d] dark:text-white">
                        {ex.root} →{' '}
                        <span className="text-[#128ab6] dark:text-sky-300">
                          {ex.derived}
                        </span>
                      </span>
                      <Sparkles className="h-3.5 w-3.5 text-[#128ab6] opacity-70 group-hover:opacity-100 shrink-0" />
                    </div>
                    {ex.separate && (
                      <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                        ព្យាង្គរាយ៖ {ex.separate}
                      </div>
                    )}
                    <div className="text-xs text-[#707a90] dark:text-slate-400 leading-snug">
                      {ex.gloss}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Key Linguistic Terminology (from NCLL Bulletin No. 3, 2010) */}
          <section className="rounded-2xl border border-[#DCE5EE] dark:border-slate-700/80 bg-white dark:bg-[#132030] p-5 sm:p-6 shadow-xs space-y-4">
            <div>
              <h3 className="text-base font-bold text-[#06394d] dark:text-white">
                កំណត់ចំណាំសូរវិទ្យា និងវាក្យសព្ទមូលដ្ឋាន (គ.ជ.ភ.ខ.)
              </h3>
              <p className="text-xs text-[#707a90] dark:text-slate-400">
                {SOURCE_CITATION.baseDictionary}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {THEORY_TERMINOLOGY_NOTES.map((note, idx) => (
                <div
                  key={note.id}
                  className="rounded-xl border border-[#E2EAF2] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/50 p-4 space-y-1.5"
                >
                  <div className="flex items-center gap-2 text-xs font-bold text-[#06394d] dark:text-white">
                    <span className="font-mono text-[#128ab6] dark:text-sky-300 tabular-nums">
                      ០{idx + 1}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{note.term}</span>
                  </div>
                  <p className="khmer-reading-prose text-xs sm:text-sm text-[#475569] dark:text-slate-300 leading-relaxed">
                    {note.summary}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* 3 Crucial Contrast Rules (Separate vs Cluster + Dual Infixes) */}
          <section className="space-y-4">
            {DERIVED_CONTRAST_PAIRS.map((group) => (
              <div
                key={group.id}
                className="rounded-2xl border border-[#DCE5EE] dark:border-slate-700/80 bg-white dark:bg-[#132030] p-5 sm:p-6 shadow-xs space-y-3.5"
              >
                <div className="space-y-1">
                  <h4 className="text-sm sm:text-base font-bold text-[#06394d] dark:text-white">
                    {group.title}
                  </h4>
                  <p className="text-xs text-[#475569] dark:text-slate-300 leading-relaxed">
                    {group.explanation}
                  </p>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-[#DCE5EE] dark:border-slate-700 text-[11px] font-bold text-[#707a90] dark:text-slate-400">
                        <th className="py-2 pr-3">ពាក្យដើម</th>
                        <th className="py-2 px-3">ប្រភេទ</th>
                        <th className="py-2 px-3">អន្តេបទ</th>
                        <th className="py-2 px-3">ព្យាង្គតម្រួត</th>
                        <th className="py-2 px-3">ព្យាង្គរាយ</th>
                        <th className="py-2 pl-3">អត្ថន័យ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EEF3F8] dark:divide-slate-800">
                      {group.items.map((item, idx) => (
                        <tr key={`${group.id}-${idx}`}>
                          <td className="py-2.5 pr-3 font-bold text-[#06394d] dark:text-white whitespace-nowrap">
                            {item.root}
                          </td>
                          <td className="py-2.5 px-3 text-[#707a90] dark:text-slate-400 whitespace-nowrap">
                            {item.rootType}
                          </td>
                          <td className="py-2.5 px-3 font-mono font-semibold text-[#128ab6] dark:text-sky-300 whitespace-nowrap">
                            {item.infix}
                          </td>
                          <td className="py-2.5 px-3 font-bold text-[#06394d] dark:text-white whitespace-nowrap">
                            {item.derivedCluster}
                          </td>
                          <td className="py-2.5 px-3 font-semibold text-emerald-700 dark:text-emerald-300 whitespace-nowrap">
                            {item.derivedSeparate ?? '—'}
                          </td>
                          <td className="py-2.5 pl-3 text-[#475569] dark:text-slate-300">
                            {item.meaning}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </section>

          {/* Original 8 Scholarly Footnotes from NCLL Bulletin Tables */}
          <section className="rounded-2xl border border-[#DCE5EE] dark:border-slate-700/80 bg-white dark:bg-[#132030] p-5 sm:p-6 shadow-xs space-y-4">
            <div>
              <h3 className="text-base font-bold text-[#06394d] dark:text-white">
                កំណត់សម្គាល់និងលេខយោងដើម (១–៨) ពីតារាង គ.ជ.ភ.ខ.
              </h3>
              <p className="text-xs text-[#707a90] dark:text-slate-400">
                សេចក្ដីពន្យល់ពិសេសចំពោះមេពាក្យ និងការផ្ទៀងផ្ទាត់អក្ខរាវិរុទ្ធក្នុងវចនានុក្រមសម្ដេចព្រះសង្ឃរាជ ជួន ណាត
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {ORIGINAL_FOOTNOTES.map((fn) => (
                <div
                  key={fn.id}
                  className="rounded-xl border border-[#E2EAF2] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/50 p-4 space-y-1.5"
                >
                  <div className="text-xs font-bold text-[#128ab6] dark:text-sky-300">
                    លេខយោង {fn.marker}
                  </div>
                  <p className="khmer-reading-prose text-xs sm:text-sm text-[#475569] dark:text-slate-300 leading-relaxed">
                    {fn.text}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* === TAB 3: INTERACTIVE PRACTICE QUIZ === */}
      {activeTab === 'quiz' && (
        <section className="space-y-4">
          <div className="rounded-2xl border border-[#DCE5EE] dark:border-slate-700/80 bg-white dark:bg-[#132030] p-4 sm:p-5 shadow-xs flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: 'សំណួរទាំងអស់' },
                  { id: 'allomorph', label: 'កាឡារូបសព្ទ' },
                  { id: 'orthography', label: 'អក្ខរាវិរុទ្ធ' },
                  { id: 'morpheme', label: 'រូបសព្ទ' },
                  { id: 'contrast', label: 'ប្រៀបធៀប' },
                ] as const
              ).map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setQuizCategory(cat.id)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    quizCategory === cat.id
                      ? 'border-[#06394d] bg-[#06394d] text-white dark:border-[#128ab6] dark:bg-[#128ab6]'
                      : 'border-[#DCE5EE] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900 text-[#475569] dark:text-slate-300'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3">
              <div className="text-xs font-bold text-[#06394d] dark:text-white tabular-nums">
                ពិន្ទុបច្ចុប្បន្ន៖{' '}
                <span className="text-[#128ab6] dark:text-sky-300 font-mono">
                  {totalCorrect}/{totalAnswered}
                </span>
              </div>
              {totalAnswered > 0 && (
                <button
                  type="button"
                  onClick={() => setQuizAnswers({})}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#DCE5EE] dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-[#707a90] dark:text-slate-300 hover:text-[#06394d] dark:hover:text-white cursor-pointer whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>ធ្វើឡើងវិញ</span>
                </button>
              )}
            </div>
          </div>

          <div className="space-y-4">
            {filteredQuiz.map((q, idx) => {
              const chosen = quizAnswers[q.id];
              const isAnswered = chosen !== undefined;
              const isCorrect = isAnswered && chosen === q.correctIndex;

              return (
                <div
                  key={q.id}
                  className="rounded-2xl border border-[#DCE5EE] dark:border-slate-700/80 bg-white dark:bg-[#132030] p-5 space-y-3.5 shadow-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#707a90] dark:text-slate-400">
                    <span className="font-mono font-bold text-[#128ab6] dark:text-sky-300 tabular-nums">
                      សំណួរទី {String(idx + 1).padStart(2, '0')}
                    </span>
                    {q.promptWord && (
                      <span className="font-bold text-[#06394d] dark:text-slate-200">
                        ពាក្យគោល៖ {q.promptWord}
                      </span>
                    )}
                  </div>

                  <h4 className="khmer-reading-prose text-sm sm:text-base font-bold text-[#06394d] dark:text-white leading-relaxed">
                    {q.question}
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {q.options.map((opt, optIdx) => {
                      const isPicked = chosen === optIdx;
                      const isRightOpt = q.correctIndex === optIdx;
                      let optionStyle =
                        'border-[#DCE5EE] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900/50 text-[#06394d] dark:text-slate-200 hover:border-[#128ab6]';

                      if (isAnswered) {
                        if (isRightOpt) {
                          optionStyle =
                            'border-emerald-500 bg-emerald-50/80 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-200';
                        } else if (isPicked && !isRightOpt) {
                          optionStyle =
                            'border-[#f24570] bg-rose-50/80 dark:bg-rose-950/40 text-rose-950 dark:text-rose-200';
                        } else {
                          optionStyle =
                            'border-[#E2EAF2] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/30 text-[#707a90] dark:text-slate-500 opacity-75';
                        }
                      }

                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() =>
                            setQuizAnswers((prev) => ({
                              ...prev,
                              [q.id]: optIdx,
                            }))
                          }
                          className={`flex items-center justify-between gap-2.5 rounded-xl border px-3.5 py-2.5 text-left text-xs sm:text-sm font-medium transition-colors cursor-pointer ${optionStyle}`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="font-bold shrink-0">
                              {KHMER_OPTION_LETTERS[optIdx]}.
                            </span>
                            <span>{opt}</span>
                          </div>
                          {isAnswered && isRightOpt && (
                            <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                          )}
                          {isAnswered && isPicked && !isRightOpt && (
                            <XCircle className="h-4 w-4 text-[#f24570] shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {isAnswered && (
                    <div
                      className={`rounded-xl border p-3.5 text-xs space-y-1 ${
                        isCorrect
                          ? 'border-emerald-300/80 dark:border-emerald-800 bg-emerald-50/60 dark:bg-emerald-950/25 text-emerald-950 dark:text-emerald-200'
                          : 'border-rose-300/80 dark:border-rose-800 bg-rose-50/60 dark:bg-rose-950/25 text-rose-950 dark:text-rose-200'
                      }`}
                    >
                      <div className="font-bold">
                        {isCorrect ? 'ត្រឹមត្រូវ!' : 'ពិនិត្យឡើងវិញ៖'} {q.keyRule}
                      </div>
                      <p className="leading-relaxed">{q.explanation}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
