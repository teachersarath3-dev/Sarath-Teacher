import {
  ArrowLeft,
  BookmarkPlus,
  BookOpenCheck,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  EyeOff,
  FileCheck2,
  Image as ImageIcon,
  Lightbulb,
  PenLine,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import {
  ALL_DICTATION_EXAMS,
  type DictationExamPaper,
  type DictationGrammarQuestion,
} from '../data/dictationExams';
import {
  loadCustomDictationPapers,
  loadCustomExercisesByPaper,
  loadDictationWritingDrafts,
  saveCustomDictationPapers,
  saveCustomExercisesByPaper,
  saveDictationWritingDrafts,
  type DictationWritingDraft,
} from '../lib/customDictations';
import type { DifficultyTier, KhmerNoteCategory, SubjectId } from '../types';
import {
  DictationPaperCreatorModal,
  ExtraExerciseBuilderPanel,
} from './DictationBuilderPanels';
import KhmerSyntaxTreeDiagram from './KhmerSyntaxTreeDiagram';

interface DictationExamsViewProps {
  completedDictationIds: string[];
  onMarkDictationCompleted: (paperId: string) => void;
  onSaveNoteFromQuestion: (
    subjectId: SubjectId | KhmerNoteCategory,
    title: string,
    content: string
  ) => void;
  embeddedInKhmer?: boolean;
  initialPaperId?: string | null;
  articleReadCounts?: Record<string, number>;
  onRecordDictationRead?: (paperId: string) => void;
}

type HighlightVariant = 'wrong' | 'correct';

function renderHighlightedPassage(
  text: string,
  targets: string[],
  variant: HighlightVariant
) {
  const cleanTargets = Array.from(
    new Set(targets.filter((t) => t.trim().length > 0))
  ).sort((a, b) => b.length - a.length);
  if (cleanTargets.length === 0) return text;

  const escaped = cleanTargets.map((t) =>
    t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  );
  const regex = new RegExp(`(${escaped.join('|')})`, 'g');
  const parts = text.split(regex);
  const targetSet = new Set(cleanTargets);

  return parts.map((part, idx) => {
    if (!targetSet.has(part)) {
      return <Fragment key={idx}>{part}</Fragment>;
    }
    return (
      <mark
        key={idx}
        className={
          variant === 'wrong'
            ? 'rounded px-1 py-0.5 bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-200 underline decoration-rose-500 decoration-wavy underline-offset-4 font-bold'
            : 'rounded px-1 py-0.5 bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 underline decoration-emerald-500 decoration-2 underline-offset-4 font-bold'
        }
      >
        {part}
      </mark>
    );
  });
}

export default function DictationExamsView({
  completedDictationIds,
  onMarkDictationCompleted,
  onSaveNoteFromQuestion,
  embeddedInKhmer = false,
  initialPaperId = null,
  articleReadCounts = {},
  onRecordDictationRead = () => {},
}: DictationExamsViewProps) {
  const [selectedPaperId, setSelectedPaperId] = useState<string | null>(
    initialPaperId
  );
  const [mode, setMode] = useState<'solutions' | 'practice'>('solutions');
  const [difficultyFilter, setDifficultyFilter] = useState<
    'all' | DifficultyTier
  >('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Passage display toggles
  const [passageTab, setPassageTab] = useState<'original' | 'corrected'>(
    'corrected'
  );
  const [highlightTerms, setHighlightTerms] = useState(true);
  const [hidePassageForListening, setHidePassageForListening] = useState(false);
  const [showReferenceSheets, setShowReferenceSheets] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  // Teacher & Student custom additions (persisted in localStorage)
  const [customPapers, setCustomPapers] = useState<DictationExamPaper[]>(() =>
    loadCustomDictationPapers()
  );
  const [customExercisesByPaper, setCustomExercisesByPaper] = useState<
    Record<string, DictationGrammarQuestion[]>
  >(() => loadCustomExercisesByPaper());
  const [savedDraftsByPaper, setSavedDraftsByPaper] = useState<
    Record<string, DictationWritingDraft>
  >(() => loadDictationWritingDrafts());

  const [showCreatePaperModal, setShowCreatePaperModal] = useState(false);
  const [showAddExerciseForm, setShowAddExerciseForm] = useState(false);
  const [showTeacherStudentPad, setShowTeacherStudentPad] = useState(false);
  const [importFeedback, setImportFeedback] = useState<string | null>(null);
  const importFileRef = useRef<HTMLInputElement>(null);

  // Practice interactive states
  const [secondsLeft, setSecondsLeft] = useState(60 * 60);
  const [checkedPractice, setCheckedPractice] = useState(false);
  const [dictationScratchpad, setDictationScratchpad] = useState('');
  const [teacherStudentNote, setTeacherStudentNote] = useState('');
  const [userSpellingInputs, setUserSpellingInputs] = useState<
    Array<{ wrong: string; correct: string }>
  >(() => Array.from({ length: 10 }, () => ({ wrong: '', correct: '' })));
  const [mcqAnswers, setMcqAnswers] = useState<Record<string, number>>({});
  const [vocabDrafts, setVocabDrafts] = useState<Record<string, string>>({});
  const [grammarDrafts, setGrammarDrafts] = useState<Record<number, string>>({});
  const [revealedGrammarNums, setRevealedGrammarNums] = useState<number[]>([]);
  const [savedNoticeKey, setSavedNoticeKey] = useState<string | null>(null);

  useEffect(() => {
    saveCustomDictationPapers(customPapers);
  }, [customPapers]);

  useEffect(() => {
    saveCustomExercisesByPaper(customExercisesByPaper);
  }, [customExercisesByPaper]);

  useEffect(() => {
    saveDictationWritingDrafts(savedDraftsByPaper);
  }, [savedDraftsByPaper]);

  const allPapers = useMemo(
    () => [...ALL_DICTATION_EXAMS, ...customPapers],
    [customPapers]
  );

  useEffect(() => {
    if (initialPaperId) {
      setSelectedPaperId(initialPaperId);
      setMode('solutions');
      setPassageTab('corrected');
      onRecordDictationRead(initialPaperId);
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [initialPaperId, onRecordDictationRead]);

  const activeBasePaper: DictationExamPaper | null = useMemo(
    () => allPapers.find((p) => p.id === selectedPaperId) ?? null,
    [allPapers, selectedPaperId]
  );

  const activePaper: DictationExamPaper | null = useMemo(() => {
    if (!activeBasePaper) return null;
    const extras = customExercisesByPaper[activeBasePaper.id] ?? [];
    if (extras.length === 0) return activeBasePaper;
    return {
      ...activeBasePaper,
      grammarQuestions: [...activeBasePaper.grammarQuestions, ...extras],
    };
  }, [activeBasePaper, customExercisesByPaper]);

  // Hydrate writing drafts whenever selectedPaperId changes
  useEffect(() => {
    if (!selectedPaperId) return;
    const existingDraft = savedDraftsByPaper[selectedPaperId];
    setDictationScratchpad(existingDraft?.scratchpad ?? '');
    setTeacherStudentNote(existingDraft?.teacherStudentNote ?? '');
    setVocabDrafts(existingDraft?.vocabDrafts ?? {});
    setGrammarDrafts(existingDraft?.grammarDrafts ?? {});
    setShowAddExerciseForm(false);
    setShowTeacherStudentPad(Boolean(existingDraft?.teacherStudentNote));
  }, [selectedPaperId]);

  // Persist current paper's writing drafts automatically
  useEffect(() => {
    if (!selectedPaperId) return;
    setSavedDraftsByPaper((prev) => ({
      ...prev,
      [selectedPaperId]: {
        scratchpad: dictationScratchpad,
        teacherStudentNote,
        vocabDrafts,
        grammarDrafts,
      },
    }));
  }, [
    selectedPaperId,
    dictationScratchpad,
    teacherStudentNote,
    vocabDrafts,
    grammarDrafts,
  ]);

  const filteredPapers = useMemo(() => {
    return allPapers.filter((p) => {
      if (difficultyFilter !== 'all' && p.difficulty !== difficultyFilter) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        return (
          p.title.toLowerCase().includes(q) ||
          p.source.toLowerCase().includes(q) ||
          String(p.paperNumber).includes(q)
        );
      }
      return true;
    });
  }, [allPapers, difficultyFilter, searchQuery]);

  // Timer in practice mode
  useEffect(() => {
    if (!activePaper || mode !== 'practice' || checkedPractice) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activePaper, mode, checkedPractice]);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [selectedPaperId]);

  const stopSpeech = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  };

  const openPaper = (
    paper: DictationExamPaper,
    targetMode: 'solutions' | 'practice'
  ) => {
    stopSpeech();
    setSelectedPaperId(paper.id);
    setMode(targetMode);
    setPassageTab(targetMode === 'solutions' ? 'corrected' : 'original');
    setHighlightTerms(true);
    setHidePassageForListening(false);
    setShowReferenceSheets(false);
    setSecondsLeft(paper.durationMinutes * 60);
    setCheckedPractice(false);
    setUserSpellingInputs(
      Array.from(
        { length: Math.max(1, paper.spellingCorrections.length) },
        () => ({ wrong: '', correct: '' })
      )
    );
    setMcqAnswers({});
    setRevealedGrammarNums([]);
    onRecordDictationRead(paper.id);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleToggleSpeech = () => {
    if (
      !activePaper ||
      typeof window === 'undefined' ||
      !('speechSynthesis' in window)
    ) {
      return;
    }
    if (isSpeaking) {
      stopSpeech();
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(activePaper.correctedPassage);
    utterance.lang = 'km-KH';
    utterance.rate = 0.86;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const handleCheckPractice = () => {
    if (!activePaper) return;
    setCheckedPractice(true);
    setHidePassageForListening(false);
    setPassageTab('corrected');
    setHighlightTerms(true);
    onMarkDictationCompleted(activePaper.id);
  };

  const handleResetPractice = () => {
    if (!activePaper) return;
    stopSpeech();
    setMode('practice');
    setPassageTab('original');
    setShowReferenceSheets(false);
    setSecondsLeft(activePaper.durationMinutes * 60);
    setCheckedPractice(false);
    setDictationScratchpad('');
    setUserSpellingInputs(
      Array.from(
        { length: Math.max(1, activePaper.spellingCorrections.length) },
        () => ({ wrong: '', correct: '' })
      )
    );
    setMcqAnswers({});
    setVocabDrafts({});
    setGrammarDrafts({});
    setRevealedGrammarNums([]);
  };

  const handleSaveWholePaperNote = (paper: DictationExamPaper) => {
    const lines: string[] = [
      `${paper.title}`,
      `ប្រភព៖ ${paper.source}`,
      '',
      'I.១ កែពាក្យខុស ១០ ពាក្យ៖',
      ...paper.spellingCorrections.map(
        (c, i) => `${i + 1}. ${c.wrong} → ${c.correct} (${c.rule})`
      ),
      '',
      'I.៣ ពន្យល់ពាក្យ៖',
      ...paper.vocabularyItems.map(
        (v) => `• ${v.term} (${v.partOfSpeech})៖ ${v.definition}`
      ),
      '',
      'II. ចម្លើយសង្ខេបវេយ្យាករណ៍ និងអក្សរសិល្ប៍៖',
      ...paper.grammarQuestions.map(
        (g) => `${g.number}. ${g.question}\n→ ${g.shortSummary}`
      ),
    ];
    onSaveNoteFromQuestion(
      'dictation',
      `សរសេរតាមអាន ទី ${String(paper.paperNumber).padStart(2, '0')} — អត្រាកំណែ`,
      lines.join('\n')
    );
    setSavedNoticeKey('whole');
    window.setTimeout(() => setSavedNoticeKey(null), 2200);
  };

  const handleSaveGrammarNote = (
    paper: DictationExamPaper,
    g: DictationGrammarQuestion
  ) => {
    const content = [
      `សំណួរទី ${g.number} (${g.points} ពិន្ទុ)៖ ${g.question}`,
      '',
      ...g.detailedAnswer,
      '',
      `គន្លឹះចងចាំ៖ ${g.memoryTip}`,
    ].join('\n');
    onSaveNoteFromQuestion(
      'dictation',
      `សរសេរតាមអាន ${String(paper.paperNumber).padStart(2, '0')} · សំណួរទី ${g.number}`,
      content
    );
    setSavedNoticeKey(`g-${g.number}`);
    window.setTimeout(() => setSavedNoticeKey(null), 2200);
  };

  const handleAddExtraExercise = (
    paperId: string,
    newQuestion: DictationGrammarQuestion
  ) => {
    setCustomExercisesByPaper((prev) => ({
      ...prev,
      [paperId]: [...(prev[paperId] ?? []), newQuestion],
    }));
    setShowAddExerciseForm(false);
    setRevealedGrammarNums((prev) =>
      prev.includes(newQuestion.number) ? prev : [...prev, newQuestion.number]
    );
  };

  const handleDeleteExtraExercise = (paperId: string, qNumber: number) => {
    setCustomExercisesByPaper((prev) => {
      const current = prev[paperId] ?? [];
      const baseCount =
        (allPapers.find((p) => p.id === paperId)?.grammarQuestions.length ?? 0);
      const filtered = current
        .filter((item) => item.number !== qNumber)
        .map((item, idx) => ({ ...item, number: baseCount + idx + 1 }));
      return { ...prev, [paperId]: filtered };
    });
  };

  const handleCreateCustomPaper = (paper: DictationExamPaper) => {
    setCustomPapers((prev) => [...prev, paper]);
    setShowCreatePaperModal(false);
    openPaper(paper, 'solutions');
  };

  const handleDeleteCustomPaper = (paperId: string) => {
    setCustomPapers((prev) => prev.filter((p) => p.id !== paperId));
    if (selectedPaperId === paperId) {
      setSelectedPaperId(null);
    }
  };

  const handleExportCustomData = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      customPapers,
      customExercisesByPaper,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'khmer-dictation-custom.json';
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleImportCustomFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as {
          customPapers?: DictationExamPaper[];
          customExercisesByPaper?: Record<string, DictationGrammarQuestion[]>;
        };
        let addedCount = 0;
        if (Array.isArray(parsed.customPapers)) {
          setCustomPapers((prev) => {
            const existingIds = new Set(prev.map((p) => p.id));
            const incoming = parsed.customPapers!.filter(
              (p) => p && typeof p.id === 'string' && !existingIds.has(p.id)
            );
            addedCount += incoming.length;
            return [...prev, ...incoming];
          });
        }
        if (
          parsed.customExercisesByPaper &&
          typeof parsed.customExercisesByPaper === 'object'
        ) {
          setCustomExercisesByPaper((prev) => {
            const merged = { ...prev };
            for (const [pid, items] of Object.entries(
              parsed.customExercisesByPaper!
            )) {
              if (!Array.isArray(items)) continue;
              const current = merged[pid] ?? [];
              const seenQ = new Set(current.map((q) => q.question));
              const fresh = items.filter((q) => q && !seenQ.has(q.question));
              if (fresh.length > 0) {
                addedCount += fresh.length;
                merged[pid] = [...current, ...fresh];
              }
            }
            return merged;
          });
        }
        setImportFeedback(
          addedCount > 0
            ? `បាននាំចូលទិន្នន័យថ្មីចំនួន ${addedCount} ដោយជោគជ័យ`
            : 'គ្មានទិន្នន័យថ្មីសម្រាប់បន្ថែមទេ'
        );
      } catch {
        setImportFeedback('មិនអាចអានឯកសារ JSON បានទេ សូមពិនិត្យម្តងទៀត');
      }
      window.setTimeout(() => setImportFeedback(null), 3200);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleSaveMarginNoteToStudyNotes = (paper: DictationExamPaper) => {
    if (!teacherStudentNote.trim()) return;
    onSaveNoteFromQuestion(
      'dictation',
      `សំណេរបន្ថែម · ${paper.title}`,
      teacherStudentNote.trim()
    );
    setSavedNoticeKey('margin-note');
    window.setTimeout(() => setSavedNoticeKey(null), 2200);
  };

  // =========================================================
  // ACTIVE PAPER VIEW (DETAILED SOLUTIONS / PRACTICE)
  // =========================================================
  if (activePaper) {
    const showAnswers = mode === 'solutions' || checkedPractice;
    const minsLeft = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
    const secsLeft = String(secondsLeft % 60).padStart(2, '0');

    const expectedCorrectionPairs = new Map(
      activePaper.spellingCorrections.map((c) => [
        c.wrong.trim(),
        c.correct.trim(),
      ])
    );
    const matchedSpellingCount = userSpellingInputs.reduce((count, row) => {
      const w = row.wrong.trim();
      const c = row.correct.trim();
      if (w && expectedCorrectionPairs.get(w) === c) {
        return count + 1;
      }
      return count;
    }, 0);

    const mcqEarned = activePaper.comprehensionMcqs.reduce(
      (sum, q) => sum + (mcqAnswers[q.id] === q.correctIndex ? q.points : 0),
      0
    );

    const speechSupported =
      typeof window !== 'undefined' && 'speechSynthesis' in window;

    return (
      <div className="space-y-6">
        {/* Top Paper Toolbar */}
        <div className="rounded-[22px] bg-white dark:bg-[#18202F] p-5 border border-[#E3D7C4] dark:border-slate-700/80 shadow-xs space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <button
                type="button"
                onClick={() => {
                  stopSpeech();
                  setSelectedPaperId(null);
                }}
                className="mt-0.5 inline-flex items-center gap-1.5 rounded-xl border border-[#DFD2BE] dark:border-slate-700 bg-[#FAF5EC] dark:bg-slate-800 px-3 py-2 text-xs font-bold text-stone-700 dark:text-slate-200 hover:bg-amber-50 dark:hover:bg-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                ត្រឡប់ក្រោយ
              </button>
              <div>
                <p className="text-xs font-bold text-amber-800 dark:text-amber-300">
                  វិញ្ញាសាសរសេរតាមអាន · ពិន្ទុពេញ {activePaper.totalPoints} · រយៈពេល {activePaper.durationMinutes} នាទី
                  {activePaper.isOfficialSample ? ' · វិញ្ញាសាគំរូសញ្ញាបត្រ' : ''}
                </p>
                <h2 className="mt-1 text-lg sm:text-xl font-bold text-stone-900 dark:text-white">
                  {activePaper.title}
                </h2>
                <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-500 dark:text-slate-400">
                  <span>{activePaper.source}</span>
                  <span className="inline-flex items-center gap-1 font-mono font-bold text-amber-800 dark:text-amber-300 tabular-nums">
                    <Eye className="h-3.5 w-3.5" />
                    អ្នកចូលអាន {articleReadCounts[`dictation_${activePaper.id}`] ?? 0} នាក់
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 rounded-xl bg-[#F5EFE4] dark:bg-slate-900 p-1 border border-[#E3D7C4] dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => {
                    setMode('solutions');
                    setHidePassageForListening(false);
                    setPassageTab('corrected');
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    mode === 'solutions'
                      ? 'bg-amber-700 text-white shadow-xs dark:bg-amber-500 dark:text-stone-950'
                      : 'text-stone-700 dark:text-slate-300'
                  }`}
                >
                  <Eye className="h-3.5 w-3.5" />
                  ចម្លើយពិស្តារពេញលេញ
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('practice');
                    if (!checkedPractice) setPassageTab('original');
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    mode === 'practice'
                      ? 'bg-emerald-700 text-white shadow-xs dark:bg-emerald-500 dark:text-stone-950'
                      : 'text-stone-700 dark:text-slate-300'
                  }`}
                >
                  <FileCheck2 className="h-3.5 w-3.5" />
                  ហាត់ធ្វើវិញ្ញាសា
                </button>
              </div>

              {mode === 'practice' && !checkedPractice && (
                <div className="inline-flex items-center gap-1.5 rounded-xl bg-amber-100 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-700 px-3 py-2 font-mono text-xs font-bold text-amber-900 dark:text-amber-300 tabular-nums">
                  <Clock className="h-3.5 w-3.5" />
                  {minsLeft}:{secsLeft}
                </div>
              )}

              <button
                type="button"
                onClick={() => handleSaveWholePaperNote(activePaper)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/40 px-3 py-2 text-xs font-bold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <BookmarkPlus className="h-3.5 w-3.5" />
                {savedNoticeKey === 'whole'
                  ? 'បានរក្សាទុកអត្រាកំណែ'
                  : 'រក្សាទុកក្នុងកំណត់ត្រា'}
              </button>
            </div>
          </div>

          {mode === 'practice' && checkedPractice && (
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-gradient-to-r from-amber-700 to-orange-700 p-5 text-white">
              <div>
                <div className="text-xs font-medium text-amber-100">
                  លទ្ធផលផ្ទៀងផ្ទាត់ស្វ័យប្រវត្តិ (ផ្នែក I.១ និង I.២)
                </div>
                <div className="mt-1 text-xl font-bold tabular-nums">
                  កែពាក្យត្រូវ {matchedSpellingCount}/{activePaper.spellingCorrections.length} ពាក្យ ({matchedSpellingCount} ពិន្ទុ) · សំណួរអាន {mcqEarned}/{activePaper.comprehensionMcqs.reduce((s, q) => s + q.points, 0)} ពិន្ទុ
                </div>
                <div className="mt-1 text-xs text-amber-50">
                  សូមផ្ទៀងផ្ទាត់ចម្លើយពន្យល់ពាក្យ និងសំណួរទី ១–{activePaper.grammarQuestions.length} ជាមួយអត្រាកំណែពិស្តារខាងក្រោម។
                </div>
              </div>
              <button
                type="button"
                onClick={handleResetPractice}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-bold text-stone-900 hover:bg-amber-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                ហាត់ធ្វើម្តងទៀត
              </button>
            </div>
          )}
        </div>

        {/* PART 0: PASSAGE SECTION */}
        <section className="rounded-[22px] bg-white dark:bg-[#18202F] p-5 sm:p-6 border border-[#E3D7C4] dark:border-slate-700/80 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-stone-900 dark:text-white">
                អត្ថបទសរសេរតាមអាន
              </h3>
              <p className="text-xs text-stone-600 dark:text-slate-400">
                អត្ថបទដើមមានពាក្យសរសេរខុសចំនួន ១០ កន្លែងសម្រាប់ហ្វឹកហាត់ពិនិត្យអក្ខរាវិរុទ្ធ
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {speechSupported && (
                <button
                  type="button"
                  onClick={handleToggleSpeech}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#DFD2BE] dark:border-slate-700 bg-[#FAF5EC] dark:bg-slate-800 px-3 py-1.5 text-xs font-bold text-stone-800 dark:text-slate-200 hover:bg-amber-50 dark:hover:bg-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isSpeaking ? (
                    <>
                      <VolumeX className="h-3.5 w-3.5 text-rose-600" />
                      បញ្ឈប់សំឡេង
                    </>
                  ) : (
                    <>
                      <Volume2 className="h-3.5 w-3.5 text-amber-700 dark:text-amber-300" />
                      ស្តាប់អត្ថបទ
                    </>
                  )}
                </button>
              )}

              {mode === 'practice' && !checkedPractice && (
                <button
                  type="button"
                  onClick={() => setHidePassageForListening((h) => !h)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#DFD2BE] dark:border-slate-700 bg-[#FAF5EC] dark:bg-slate-800 px-3 py-1.5 text-xs font-bold text-stone-800 dark:text-slate-200 hover:bg-amber-50 dark:hover:bg-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {hidePassageForListening ? (
                    <>
                      <Eye className="h-3.5 w-3.5" />
                      បង្ហាញអត្ថបទ
                    </>
                  ) : (
                    <>
                      <EyeOff className="h-3.5 w-3.5" />
                      លាក់អត្ថបទ (ហាត់ស្តាប់)
                    </>
                  )}
                </button>
              )}

              {showAnswers && (
                <>
                  <div className="flex items-center gap-1 rounded-xl bg-[#F5EFE4] dark:bg-slate-900 p-1 border border-[#E3D7C4] dark:border-slate-700">
                    <button
                      type="button"
                      onClick={() => setPassageTab('original')}
                      className={`rounded-lg px-2.5 py-1 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                        passageTab === 'original'
                          ? 'bg-rose-700 text-white shadow-xs dark:bg-rose-500'
                          : 'text-stone-700 dark:text-slate-300'
                      }`}
                    >
                      អត្ថបទដើម (មានខុស {activePaper.spellingCorrections.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setPassageTab('corrected')}
                      className={`rounded-lg px-2.5 py-1 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                        passageTab === 'corrected'
                          ? 'bg-emerald-700 text-white shadow-xs dark:bg-emerald-500 dark:text-stone-950'
                          : 'text-stone-700 dark:text-slate-300'
                      }`}
                    >
                      អត្ថបទកែត្រឹមត្រូវ ១០០%
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setHighlightTerms((v) => !v)}
                    className="rounded-xl border border-[#DFD2BE] dark:border-slate-700 bg-[#FAF5EC] dark:bg-slate-800 px-3 py-1.5 text-xs font-bold text-stone-800 dark:text-slate-200 hover:bg-amber-50 dark:hover:bg-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {highlightTerms ? 'លាក់ពណ៌សម្គាល់' : 'បន្លិចពាក្យកែ'}
                  </button>
                </>
              )}

              {activePaper.referenceImages &&
                activePaper.referenceImages.length > 0 &&
                !hidePassageForListening && (
                  <button
                    type="button"
                    onClick={() => setShowReferenceSheets((v) => !v)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#DFD2BE] dark:border-slate-700 bg-[#FAF5EC] dark:bg-slate-800 px-3 py-1.5 text-xs font-bold text-stone-800 dark:text-slate-200 hover:bg-amber-50 dark:hover:bg-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <ImageIcon className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-300" />
                    {showReferenceSheets ? 'លាក់សន្លឹកអត្ថបទដើម' : 'មើលសន្លឹកអត្ថបទដើម'}
                  </button>
                )}

              <button
                type="button"
                onClick={() => setShowTeacherStudentPad((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  showTeacherStudentPad
                    ? 'border-[#128ab6] bg-[#128ab6] text-white'
                    : 'border-[#DCE5EE] dark:border-slate-700 bg-[#F5F9FC] dark:bg-slate-800 text-[#06394d] dark:text-sky-200 hover:bg-[#128ab6]/10'
                }`}
              >
                <PenLine className="h-3.5 w-3.5" />
                {showTeacherStudentPad
                  ? 'បិទប្រអប់សរសេរថែម'
                  : 'សរសេរថែម (សិស្ស/គ្រូ)'}
              </button>
            </div>
          </div>

          {showReferenceSheets &&
            activePaper.referenceImages &&
            activePaper.referenceImages.length > 0 &&
            !hidePassageForListening && (
              <div className="rounded-xl border border-[#E3D7C4] dark:border-slate-700 bg-[#FAF5EC] dark:bg-slate-900/50 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-stone-800 dark:text-slate-200">
                    សន្លឹកវិញ្ញាសាដើម ({activePaper.referenceImages.length} ទំព័រ)
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowReferenceSheets(false)}
                    className="text-xs font-bold text-indigo-700 dark:text-amber-300 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    បិទផ្ទាំងរូបភាព
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {activePaper.referenceImages.map((imgSrc, imgIdx) => (
                    <figure
                      key={imgSrc}
                      className="overflow-hidden rounded-xl border border-[#E3D7C4] dark:border-slate-700 bg-white dark:bg-slate-900"
                    >
                      <img
                        src={imgSrc}
                        alt={`${activePaper.title} - ទំព័រទី ${imgIdx + 1}`}
                        referrerPolicy="no-referrer"
                        className="w-full h-auto object-contain"
                      />
                      <figcaption className="px-3 py-2 text-xs font-bold text-stone-600 dark:text-slate-300 border-t border-[#EFE6D6] dark:border-slate-800">
                        ទំព័រទី {imgIdx + 1}
                      </figcaption>
                    </figure>
                  ))}
                </div>
              </div>
            )}

          {hidePassageForListening ? (
            <div className="rounded-xl border border-dashed border-[#DFD2BE] dark:border-slate-700 bg-[#FAF5EC] dark:bg-slate-900/40 p-5 text-center space-y-3">
              <p className="text-sm font-semibold text-stone-700 dark:text-slate-200">
                អត្ថបទត្រូវបានលាក់ដើម្បីហាត់សរសេរតាមអានដោយស្តាប់សំឡេង ឬឱ្យមិត្តភក្តិអានជូន។
              </p>
              <textarea
                rows={5}
                value={dictationScratchpad}
                onChange={(e) => setDictationScratchpad(e.target.value)}
                placeholder="សរសេរអត្ថបទតាមអានរបស់អ្នកនៅទីនេះ..."
                className="khmer-notebook-textarea w-full rounded-xl border border-[#DFD2BE] dark:border-slate-700 bg-[#FFFCF5] dark:bg-slate-900 p-4 text-sm text-stone-900 dark:text-white focus:border-amber-600 focus:outline-none"
              />
            </div>
          ) : (
            <div className="khmer-notebook-paper whitespace-pre-line rounded-2xl bg-[#FFFCF5] dark:bg-slate-900/70 p-5 sm:p-6 border border-[#E6DBC8] dark:border-slate-700 khmer-reading-prose text-stone-900 dark:text-slate-100">
              {showAnswers && passageTab === 'corrected'
                ? highlightTerms
                  ? renderHighlightedPassage(
                      activePaper.correctedPassage,
                      activePaper.spellingCorrections.map((c) => c.correct),
                      'correct'
                    )
                  : activePaper.correctedPassage
                : showAnswers && highlightTerms
                ? renderHighlightedPassage(
                    activePaper.passageWithErrors,
                    activePaper.spellingCorrections.map((c) => c.wrong),
                    'wrong'
                  )
                : activePaper.passageWithErrors}
            </div>
          )}

          {showTeacherStudentPad && (
            <div className="rounded-xl border border-[#128ab6]/30 dark:border-sky-700/50 bg-[#F5F9FC] dark:bg-slate-900/70 p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-xs sm:text-sm font-bold text-[#06394d] dark:text-sky-200">
                    ប្រអប់សរសេរហ្វឹកហាត់ ឬកំណត់ចំណាំបន្ថែម (រក្សាទុកស្វ័យប្រវត្តិ)
                  </h4>
                  <p className="text-[11px] text-[#707a90] dark:text-slate-400">
                    សិស្សអាចសរសេរប្រយោគឧទាហរណ៍បន្ថែម ឬគ្រូអាចកត់ចំណាំពន្យល់ផ្ទាល់សម្រាប់អត្ថបទនេះ
                  </p>
                </div>
                {teacherStudentNote.trim() && (
                  <button
                    type="button"
                    onClick={() => handleSaveMarginNoteToStudyNotes(activePaper)}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#06394d] dark:bg-[#128ab6] px-3 py-1.5 text-[11px] font-bold text-white hover:opacity-95 cursor-pointer"
                  >
                    <BookmarkPlus className="h-3.5 w-3.5" />
                    {savedNoticeKey === 'margin-note'
                      ? 'បានរក្សាទុកចូលកំណត់ត្រា'
                      : 'ផ្ទេរទៅកំណត់ត្រាសិក្សា'}
                  </button>
                )}
              </div>
              <textarea
                rows={4}
                value={teacherStudentNote}
                onChange={(e) => setTeacherStudentNote(e.target.value)}
                placeholder="សរសេរសំណេរបន្ថែម ពាក្យបន្ថែម ល្បះឧទាហរណ៍ ឬសេចក្ដីពន្យល់របស់គ្រូ/សិស្សនៅទីនេះ..."
                className="khmer-notebook-textarea w-full rounded-xl border border-[#DCE5EE] dark:border-slate-700 bg-[#FFFCF5] dark:bg-slate-950 p-3.5 text-xs sm:text-sm text-stone-900 dark:text-white focus:border-[#128ab6] focus:outline-none"
              />
            </div>
          )}
        </section>

        {/* SECTION I.1: SPELLING CORRECTIONS */}
        <section className="rounded-[22px] bg-white dark:bg-[#18202F] p-5 sm:p-6 border border-[#E3D7C4] dark:border-slate-700/80 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-stone-900 dark:text-white">
                I.១ ចូររកពាក្យខុសពីក្នុងអត្ថបទខាងលើចំនួន {activePaper.spellingCorrections.length} ពាក្យ ហើយកែពាក្យទាំងនោះឱ្យទៅជាត្រូវវិញ
              </h3>
              <p className="text-xs text-stone-600 dark:text-slate-400">
                ១ ពាក្យត្រឹមត្រូវ = ១ ពិន្ទុ · ពិន្ទុសរុបផ្នែកនេះ {activePaper.spellingCorrections.length} ពិន្ទុ
              </p>
            </div>
            <span className="font-mono text-xs font-bold text-amber-800 dark:text-amber-300 tabular-nums">
              {activePaper.spellingCorrections.length} ពិន្ទុ
            </span>
          </div>

          {mode === 'practice' && !checkedPractice ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {userSpellingInputs.map((row, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-2 rounded-xl border border-[#DFD2BE] dark:border-slate-700 bg-[#FAF5EC] dark:bg-slate-900/50 p-2.5"
                >
                  <span className="w-6 text-center font-mono text-xs font-bold text-stone-600 dark:text-slate-400 tabular-nums">
                    {idx + 1}.
                  </span>
                  <input
                    type="text"
                    value={row.wrong}
                    onChange={(e) =>
                      setUserSpellingInputs((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, wrong: e.target.value } : item
                        )
                      )
                    }
                    placeholder="ពាក្យខុស..."
                    className="flex-1 min-w-0 rounded-lg border border-rose-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-rose-700 dark:text-rose-300 focus:border-rose-500 focus:outline-none"
                  />
                  <span className="text-xs text-stone-400">→</span>
                  <input
                    type="text"
                    value={row.correct}
                    onChange={(e) =>
                      setUserSpellingInputs((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, correct: e.target.value } : item
                        )
                      )
                    }
                    placeholder="កែឱ្យត្រូវ..."
                    className="flex-1 min-w-0 rounded-lg border border-emerald-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-[#E3D7C4] dark:border-slate-700">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F6C453]/90 dark:bg-amber-500/20 text-xs font-bold text-stone-950 dark:text-amber-200 border-b border-[#E3B842] dark:border-amber-700/50">
                    <th className="py-3 px-4 w-12">ល.រ</th>
                    <th className="py-3 px-4">ពាក្យខុសក្នុងអត្ថបទ</th>
                    <th className="py-3 px-4">កែជាពាក្យត្រូវ</th>
                    <th className="py-3 px-4">ការពន្យល់ក្បួនអក្ខរាវិរុទ្ធ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFE6D6] dark:divide-slate-800 text-sm">
                  {activePaper.spellingCorrections.map((item, idx) => (
                    <tr
                      key={idx}
                      className="hover:bg-[#FAF5EC] dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3 px-4 font-mono text-xs font-bold text-stone-500 dark:text-slate-400 tabular-nums">
                        {String(idx + 1).padStart(2, '0')}
                      </td>
                      <td className="py-3 px-4 font-bold text-rose-700 dark:text-rose-400 whitespace-nowrap">
                        {item.wrong}
                      </td>
                      <td className="py-3 px-4 font-bold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                        {item.correct}
                      </td>
                      <td className="py-3 px-4 text-xs sm:text-[13px] leading-relaxed text-stone-700 dark:text-slate-200">
                        {item.rule}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* SECTION I.2: COMPREHENSION MCQs */}
        <section className="rounded-[22px] bg-white dark:bg-[#18202F] p-5 sm:p-6 border border-[#E3D7C4] dark:border-slate-700/80 shadow-xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-stone-900 dark:text-white">
                I.២ ចូរគូសរង្វង់ជុំវិញចម្លើយត្រឹមត្រូវ
              </h3>
              <p className="text-xs text-stone-600 dark:text-slate-400">
                ២ សំណួរ × ២ ពិន្ទុ = ៤ ពិន្ទុ
              </p>
            </div>
            <span className="font-mono text-xs font-bold text-amber-800 dark:text-amber-300 tabular-nums">
              ០៤ ពិន្ទុ
            </span>
          </div>

          <div className="space-y-5">
            {activePaper.comprehensionMcqs.map((q, qIdx) => {
              const selectedOpt = mcqAnswers[q.id];
              return (
                <div
                  key={q.id}
                  className="rounded-xl bg-[#FAF5EC]/75 dark:bg-slate-900/50 p-4 border border-[#E6DBC8] dark:border-slate-700 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-bold text-stone-900 dark:text-white">
                      {qIdx + 1}. {q.question}
                    </p>
                    <span className="font-mono text-xs font-semibold text-stone-500 dark:text-slate-400 shrink-0 tabular-nums">
                      ({q.points} ពិន្ទុ)
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {q.options.map((opt, optIdx) => {
                      const letter =
                        ['ក', 'ខ', 'គ', 'ឃ'][optIdx] ?? String(optIdx + 1);
                      const isSelected = selectedOpt === optIdx;
                      const isKey = q.correctIndex === optIdx;

                      let btnStyle =
                        'border-[#DFD2BE] dark:border-slate-700 bg-white dark:bg-slate-900 text-stone-800 dark:text-slate-200 hover:bg-amber-50 dark:hover:bg-slate-800';
                      if (showAnswers) {
                        if (isKey) {
                          btnStyle =
                            'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-950 dark:text-emerald-100 font-bold';
                        } else if (isSelected && !isKey) {
                          btnStyle =
                            'border-rose-500 bg-rose-50 dark:bg-rose-950/50 text-rose-950 dark:text-rose-100';
                        }
                      } else if (isSelected) {
                        btnStyle =
                          'border-amber-600 bg-amber-50 dark:bg-amber-950/40 text-amber-950 dark:text-amber-100 font-bold';
                      }

                      return (
                        <button
                          key={optIdx}
                          type="button"
                          disabled={showAnswers}
                          onClick={() =>
                            setMcqAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                          }
                          className={`flex items-start justify-between gap-2.5 rounded-xl border p-3 text-left text-xs sm:text-sm transition-colors cursor-pointer disabled:cursor-default ${btnStyle}`}
                        >
                          <div className="flex items-start gap-2.5">
                            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#F5EFE4] dark:bg-slate-800 text-xs font-bold text-stone-800 dark:text-slate-200">
                              {letter}
                            </span>
                            <span className="leading-relaxed">{opt}</span>
                          </div>
                          {showAnswers && isKey && (
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                          )}
                          {showAnswers && isSelected && !isKey && (
                            <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {showAnswers && (
                    <p className="text-xs leading-relaxed text-emerald-900 dark:text-emerald-200 bg-emerald-50/80 dark:bg-emerald-950/30 rounded-lg p-2.5 border border-emerald-200/80 dark:border-emerald-800/50">
                      <strong>ពន្យល់៖ </strong>
                      {q.explanation}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* SECTION I.3: VOCABULARY EXPLANATION */}
        <section className="rounded-[22px] bg-white dark:bg-[#18202F] p-5 sm:p-6 border border-[#E3D7C4] dark:border-slate-700/80 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-stone-900 dark:text-white">
                I.៣ ពន្យល់ពាក្យ (ប្រាប់ថ្នាក់ពាក្យ និងនិយមន័យ)
              </h3>
              <p className="text-xs text-stone-600 dark:text-slate-400">
                ៣ ពាក្យ × ២ ពិន្ទុ = ៦ ពិន្ទុ
              </p>
            </div>
            <span className="font-mono text-xs font-bold text-amber-800 dark:text-amber-300 tabular-nums">
              ០៦ ពិន្ទុ
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3">
            {activePaper.vocabularyItems.map((vocab) => (
              <div
                key={vocab.term}
                className="rounded-xl border border-amber-200 dark:border-amber-800/50 bg-amber-50/55 dark:bg-amber-950/20 p-4 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-sm font-bold text-stone-900 dark:text-white">
                    •{' '}
                    <span className="text-indigo-800 dark:text-amber-300">
                      {vocab.term}
                    </span>{' '}
                    {showAnswers && (
                      <span className="font-semibold text-rose-700 dark:text-rose-300">
                        ({vocab.partOfSpeech})
                      </span>
                    )}
                  </div>
                  <span className="font-mono text-xs text-stone-500 dark:text-slate-400 tabular-nums">
                    ({vocab.points} ពិន្ទុ)
                  </span>
                </div>

                {!showAnswers ? (
                  <textarea
                    rows={2}
                    value={vocabDrafts[vocab.term] ?? ''}
                    onChange={(e) =>
                      setVocabDrafts((prev) => ({
                        ...prev,
                        [vocab.term]: e.target.value,
                      }))
                    }
                    placeholder="សរសេរថ្នាក់ពាក្យ និងនិយមន័យពាក្យនេះ..."
                    className="khmer-notebook-textarea w-full rounded-lg border border-[#DFD2BE] dark:border-slate-700 bg-[#FFFCF5] dark:bg-slate-900 p-3 text-xs sm:text-sm text-stone-900 dark:text-white focus:border-amber-600 focus:outline-none"
                  />
                ) : (
                  <div className="space-y-1.5 text-sm leading-relaxed text-stone-800 dark:text-slate-200">
                    <p>
                      <strong className="text-stone-900 dark:text-white">
                        និយមន័យ៖{' '}
                      </strong>
                      {vocab.definition}
                    </p>
                    <p className="text-xs text-stone-700 dark:text-slate-300">
                      <strong className="text-amber-900 dark:text-amber-300">
                        ឧទាហរណ៍៖{' '}
                      </strong>
                      {vocab.exampleSentence}
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* SECTION II: GRAMMAR & LITERATURE QUESTIONS */}
        <section className="rounded-[22px] bg-white dark:bg-[#18202F] p-5 sm:p-6 border border-[#E3D7C4] dark:border-slate-700/80 shadow-xs space-y-5">
          {(() => {
            const grammarCount = activePaper.grammarQuestions.length;
            const grammarPoints = activePaper.grammarQuestions.reduce(
              (sum, item) => sum + item.points,
              0
            );
            return (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-stone-900 dark:text-white">
                    II. សំណួរវេយ្យាករណ៍ និងអក្សរសិល្ប៍ ({grammarCount} សំណួរ)
                  </h3>
                  <p className="text-xs text-stone-600 dark:text-slate-400">
                    អត្រាកំណែពិស្តារលម្អិតសម្រាប់សំណួរទាំង {grammarCount} ផ្នែក · ពិន្ទុសរុប {grammarPoints} ពិន្ទុ
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-mono text-xs font-bold text-indigo-700 dark:text-indigo-300 tabular-nums">
                    {grammarPoints} ពិន្ទុ
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowAddExerciseForm((v) => !v)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#06394d] dark:bg-[#128ab6] px-3.5 py-2 text-xs font-bold text-white hover:opacity-95 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    បន្ថែមលំហាត់ ឬសំណួរថ្មី (គ្រូ/សិស្ស)
                  </button>
                </div>
              </div>
            );
          })()}

          {showAddExerciseForm && (
            <ExtraExerciseBuilderPanel
              nextQuestionNumber={activePaper.grammarQuestions.length + 1}
              onAddExercise={(q) => handleAddExtraExercise(activePaper.id, q)}
              onClose={() => setShowAddExerciseForm(false)}
            />
          )}

          <div className="space-y-4">
            {activePaper.grammarQuestions.map((g) => {
              const isRevealed =
                showAnswers || revealedGrammarNums.includes(g.number);

              return (
                <article
                  key={`${g.number}-${g.question.slice(0, 20)}`}
                  className="rounded-xl border border-[#E3D7C4] dark:border-slate-700 bg-[#FAF5EC]/75 dark:bg-slate-900/50 p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      {(g.exerciseType || g.addedByRole) && (
                        <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                          {g.exerciseType && (
                            <span className="text-[#128ab6] dark:text-sky-300">
                              {g.exerciseType}
                            </span>
                          )}
                          {g.exerciseType && g.addedByRole && (
                            <span aria-hidden="true" className="text-stone-400">
                              ·
                            </span>
                          )}
                          {g.addedByRole && (
                            <span className="text-[#f24570] dark:text-rose-300">
                              បន្ថែមដោយ
                              {g.addedByRole === 'teacher' ? 'គ្រូ' : 'សិស្ស'}
                              {g.addedByName ? ` (${g.addedByName})` : ''}
                            </span>
                          )}
                        </div>
                      )}
                      <h4 className="text-sm sm:text-base font-bold leading-relaxed text-stone-900 dark:text-white">
                        <span className="font-mono text-indigo-700 dark:text-indigo-300 mr-1.5">
                          ({g.points} ពិន្ទុ)
                        </span>
                        {g.number}. {g.question}
                      </h4>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      {!showAnswers && (
                        <button
                          type="button"
                          onClick={() =>
                            setRevealedGrammarNums((prev) =>
                              prev.includes(g.number)
                                ? prev.filter((n) => n !== g.number)
                                : [...prev, g.number]
                            )
                          }
                          className="text-xs font-bold text-indigo-700 dark:text-amber-300 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          {isRevealed ? 'លាក់ចម្លើយ' : 'មើលចម្លើយពិស្តារ'}
                        </button>
                      )}
                      {isRevealed && (
                        <button
                          type="button"
                          onClick={() => handleSaveGrammarNote(activePaper, g)}
                          className="inline-flex items-center gap-1 text-xs font-bold text-indigo-700 dark:text-amber-300 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <BookmarkPlus className="h-3.5 w-3.5" />
                          {savedNoticeKey === `g-${g.number}`
                            ? 'បានរក្សាទុក'
                            : 'រក្សាទុក'}
                        </button>
                      )}
                      {g.addedByRole && (
                        <button
                          type="button"
                          onClick={() =>
                            handleDeleteExtraExercise(activePaper.id, g.number)
                          }
                          aria-label="លុបលំហាត់បន្ថែម"
                          className="inline-flex items-center gap-1 text-xs font-bold text-rose-600 dark:text-rose-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          លុប
                        </button>
                      )}
                    </div>
                  </div>

                  {(!showAnswers || Boolean(grammarDrafts[g.number]?.trim())) && (
                    <textarea
                      rows={2}
                      value={grammarDrafts[g.number] ?? ''}
                      onChange={(e) =>
                        setGrammarDrafts((prev) => ({
                          ...prev,
                          [g.number]: e.target.value,
                        }))
                      }
                      placeholder="សរសេរចម្លើយហ្វឹកហាត់ ឬសំណេរបន្ថែមរបស់អ្នកនៅទីនេះ..."
                      className="khmer-notebook-textarea w-full rounded-xl border border-[#DFD2BE] dark:border-slate-700 bg-[#FFFCF5] dark:bg-slate-900 p-3.5 text-xs sm:text-sm text-stone-900 dark:text-white focus:border-indigo-500 focus:outline-none"
                    />
                  )}

                  {isRevealed && (
                    <div className="rounded-xl bg-white dark:bg-slate-900 p-4 border border-[#E3D7C4] dark:border-slate-700 space-y-3">
                      <p className="text-xs sm:text-[13px] font-bold text-emerald-800 dark:text-emerald-300 bg-emerald-50/80 dark:bg-emerald-950/30 rounded-lg px-3 py-2 border border-emerald-200/70 dark:border-emerald-800/50">
                        ចម្លើយសង្ខេប៖ {g.shortSummary}
                      </p>
                      <div className="space-y-1.5 text-sm leading-relaxed text-stone-800 dark:text-slate-200">
                        {g.detailedAnswer.map((line, lIdx) => (
                          <p key={lIdx}>{line}</p>
                        ))}
                      </div>
                      {g.syntaxTree && (
                        <KhmerSyntaxTreeDiagram
                          sentence={g.diagramSentence}
                          tree={g.syntaxTree}
                        />
                      )}
                      <div className="pt-2 border-t border-[#EFE6D6] dark:border-slate-800 flex items-start gap-2 text-xs font-bold text-amber-800 dark:text-amber-300">
                        <Lightbulb className="h-4 w-4 shrink-0 mt-0.5" />
                        <span>គន្លឹះចងចាំ៖ {g.memoryTip}</span>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </section>

        {/* Bottom Check Bar in Practice Mode */}
        {mode === 'practice' && !checkedPractice && (
          <div className="sticky bottom-4 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#FFFDF9]/95 dark:bg-[#18202F]/95 backdrop-blur px-6 py-4 border border-[#DFD2BE] dark:border-slate-700 shadow-lg">
            <div className="text-xs sm:text-sm text-stone-700 dark:text-slate-300">
              ចុចប៊ូតុងខាងស្តាំដើម្បីផ្ទៀងផ្ទាត់អក្ខរាវិរុទ្ធ និងបើកមើលអត្រាកំណែពិស្តារទាំងស្រុង
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setMode('solutions');
                  setPassageTab('corrected');
                }}
                className="rounded-xl border border-[#DFD2BE] dark:border-slate-700 bg-[#FAF5EC] dark:bg-slate-800 px-4 py-2 text-xs font-bold text-stone-800 dark:text-slate-200 hover:bg-amber-50 dark:hover:bg-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
              >
                មើលចម្លើយពិស្តារ
              </button>
              <button
                type="button"
                onClick={handleCheckPractice}
                className="rounded-xl bg-amber-700 px-5 py-2.5 text-xs font-bold text-white hover:bg-amber-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                ផ្ទៀងផ្ទាត់ និងបង្ហាញអត្រាកំណែ
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================
  // DIRECTORY VIEW: CURATED + CUSTOM DICTATION EXAM PAPERS
  // =========================================================
  return (
    <div className="space-y-6">
      {!embeddedInKhmer && (
        <div className="rounded-[22px] bg-white dark:bg-[#18202F] p-5 sm:p-6 border border-[#E3D7C4] dark:border-slate-700/80 shadow-xs">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-bold text-amber-800 dark:text-amber-300">
                បណ្ណាល័យអក្សរសាស្ត្រខ្មែរ · សរសេរតាមអាន · {allPapers.length} វិញ្ញាសា · ៤០ ពិន្ទុ / ៦០ នាទី
              </p>
              <h2 className="mt-1 text-lg sm:text-xl font-bold text-stone-900 dark:text-white">
                វិញ្ញាសាសរសេរតាមអាន សម្រាំង និងចម្លើយពិស្តារ
              </h2>
              <p className="mt-1.5 text-xs sm:text-sm text-stone-600 dark:text-slate-300 max-w-3xl">
                រៀបចំតាមទម្រង់វិញ្ញាសាប្រឡងពិតប្រាកដ៖ កែពាក្យខុស ១០ ពាក្យ (១០ ពិន្ទុ) សំណួរអត្ថបទអាន (៤ ពិន្ទុ) ពន្យល់ពាក្យ ៣ (៦ ពិន្ទុ) និងសំណួរវេយ្យាករណ៍-មែកធាង ៦–៧ សំណួរ (២០ ពិន្ទុ) ព្រមទាំងអាចបន្ថែមអត្ថបទ និងលំហាត់ថ្មីដោយគ្រូឬសិស្ស។
              </p>
            </div>
            <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/50 px-3.5 py-2 text-xs font-bold text-amber-900 dark:text-amber-300 tabular-nums">
              បានហាត់រួច{' '}
              <span className="font-mono">
                {completedDictationIds.length} / {allPapers.length}
              </span>{' '}
              វិញ្ញាសា
            </div>
          </div>
        </div>
      )}

      {/* Filter, Search & Teacher/Student Creation Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 rounded-xl bg-[#F5EFE4] dark:bg-slate-900 p-1 border border-[#E3D7C4] dark:border-slate-700">
          {(['all', 'មូលដ្ឋាន', 'ស្តង់ដារប្រឡង', 'កម្រិតខ្ពស់'] as const).map(
            (tier) => (
              <button
                key={tier}
                type="button"
                onClick={() => setDifficultyFilter(tier)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  difficultyFilter === tier
                    ? 'bg-amber-700 text-white shadow-xs dark:bg-amber-500 dark:text-stone-950'
                    : 'text-stone-700 dark:text-slate-300 hover:text-stone-950 dark:hover:text-white'
                }`}
              >
                {tier === 'all' ? `ទាំង ${allPapers.length} វិញ្ញាសា` : tier}
              </button>
            )
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400 dark:text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ស្វែងរកវិញ្ញាសា ឬប្រភពរឿង..."
              className="w-full rounded-xl border border-[#DFD2BE] dark:border-slate-700 bg-white dark:bg-[#18202F] py-2 pl-9 pr-3 text-xs font-medium text-stone-900 dark:text-white placeholder:text-stone-400 focus:border-amber-600 focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() => setShowCreatePaperModal(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#06394d] dark:bg-[#128ab6] px-3.5 py-2 text-xs font-bold text-white hover:opacity-95 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            បន្ថែមអត្ថបទថ្មី (គ្រូ/សិស្ស)
          </button>

          {(customPapers.length > 0 ||
            Object.values(customExercisesByPaper).some((arr) => arr.length > 0)) && (
            <button
              type="button"
              onClick={handleExportCustomData}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE5EE] dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-bold text-[#06394d] dark:text-sky-200 hover:bg-slate-50 dark:hover:bg-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              នាំចេញ
            </button>
          )}

          <button
            type="button"
            onClick={() => importFileRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE5EE] dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-bold text-[#06394d] dark:text-sky-200 hover:bg-slate-50 dark:hover:bg-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5" />
            នាំចូល
          </button>
          <input
            ref={importFileRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportCustomFile}
            className="hidden"
          />
        </div>
      </div>

      {importFeedback && (
        <p className="rounded-xl bg-[#F5F9FC] dark:bg-slate-800 border border-[#128ab6]/30 px-4 py-2.5 text-xs font-bold text-[#06394d] dark:text-sky-200">
          {importFeedback}
        </p>
      )}

      {/* Curated + Custom Dictation Papers Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredPapers.map((paper) => {
          const isCompleted = completedDictationIds.includes(paper.id);
          const extraQsCount = (customExercisesByPaper[paper.id] ?? []).length;
          const totalGrammarCount = paper.grammarQuestions.length + extraQsCount;

          return (
            <div
              key={paper.id}
              className="flex flex-col justify-between rounded-[20px] bg-white dark:bg-[#18202F] p-5 border border-[#E3D7C4] dark:border-slate-700/80 hover:border-amber-500 dark:hover:border-amber-500 transition-colors shadow-xs"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500 dark:text-slate-400">
                  <span>
                    វិញ្ញាសាទី{' '}
                    <strong className="font-mono text-amber-800 dark:text-amber-300">
                      {String(paper.paperNumber).padStart(2, '0')}
                    </strong>
                    <span aria-hidden="true"> · </span>
                    <span className="font-semibold text-stone-700 dark:text-slate-300">
                      {paper.difficulty}
                    </span>
                    {paper.isOfficialSample && (
                      <>
                        <span aria-hidden="true"> · </span>
                        <span className="font-bold text-indigo-700 dark:text-indigo-300">
                          វិញ្ញាសាគំរូសញ្ញាបត្រ
                        </span>
                      </>
                    )}
                    {paper.isCustom && (
                      <>
                        <span aria-hidden="true"> · </span>
                        <span className="font-bold text-[#f24570] dark:text-rose-300">
                          បន្ថែមដោយ
                          {paper.addedByRole === 'teacher' ? 'គ្រូ' : 'សិស្ស'}
                        </span>
                      </>
                    )}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono tabular-nums">
                      {paper.durationMinutes} នាទី · {paper.totalPoints} ពិន្ទុ
                    </span>
                    {paper.isCustom && (
                      <button
                        type="button"
                        onClick={() => handleDeleteCustomPaper(paper.id)}
                        aria-label="លុបអត្ថបទបន្ថែម"
                        className="text-rose-600 hover:text-rose-700 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <h3 className="mt-2 text-base font-bold leading-snug text-stone-900 dark:text-white">
                  {paper.title}
                </h3>

                <p className="mt-1 text-xs text-stone-500 dark:text-slate-400 line-clamp-1">
                  {paper.source}
                </p>

                <p className="mt-2.5 text-xs text-stone-700 dark:text-slate-300 leading-relaxed line-clamp-2 bg-[#FFFCF5] dark:bg-slate-900/50 rounded-xl p-2.5 border border-[#EFE6D6] dark:border-slate-800">
                  {paper.passageWithErrors}
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-2.5 text-xs text-stone-600 dark:text-slate-400 tabular-nums font-medium">
                  <span className="text-rose-700 dark:text-rose-300">
                    កែពាក្យ {paper.spellingCorrections.length}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="text-sky-700 dark:text-sky-300">
                    អាន {paper.comprehensionMcqs.length}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="text-amber-800 dark:text-amber-300">
                    ពន្យល់ពាក្យ {paper.vocabularyItems.length}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="text-indigo-700 dark:text-indigo-300">
                    សំណួរ II {totalGrammarCount}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 font-mono text-stone-600 dark:text-slate-300">
                    <Eye className="h-3.5 w-3.5 text-amber-700 dark:text-amber-300" />
                    អ្នកចូលអាន {articleReadCounts[`dictation_${paper.id}`] ?? 0}
                  </span>
                  {isCompleted && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 font-bold text-emerald-700 dark:text-emerald-400">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        បានហាត់រួច
                      </span>
                    </>
                  )}
                </div>
              </div>

              <div className="mt-4 pt-3.5 border-t border-[#EFE6D6] dark:border-slate-800 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openPaper(paper, 'solutions')}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-700 px-3 py-2 text-xs font-bold text-white hover:bg-amber-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <BookOpenCheck className="h-3.5 w-3.5" />
                  មើលចម្លើយពិស្តារ
                </button>
                <button
                  type="button"
                  onClick={() => openPaper(paper, 'practice')}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#DFD2BE] dark:border-slate-700 bg-[#FAF5EC] dark:bg-slate-800 px-3 py-2 text-xs font-bold text-stone-800 dark:text-slate-200 hover:bg-amber-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <FileCheck2 className="h-3.5 w-3.5" />
                  ហាត់ធ្វើវិញ្ញាសា
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {showCreatePaperModal && (
        <DictationPaperCreatorModal
          nextPaperNumber={allPapers.length + 1}
          onCreatePaper={handleCreateCustomPaper}
          onClose={() => setShowCreatePaperModal(false)}
        />
      )}
    </div>
  );
}
