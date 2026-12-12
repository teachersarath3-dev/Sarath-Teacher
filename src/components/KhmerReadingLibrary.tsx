import {
  BookmarkPlus,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  FileText,
  GraduationCap,
  Maximize2,
  PenLine,
  Search,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ALL_GRADE_1_TO_12_LESSONS,
  KHMER_TEXTBOOKS_1_TO_12,
  type KhmerGradeTextbook,
  type TextbookLesson,
} from '../data/khmerTextbooks1to12';
import type { ProtectedLessonRecord } from '../lib/authAccess';
import type { KhmerEducationTier } from '../types';

interface KhmerReadingLibraryProps {
  readLessonIds?: string[];
  onToggleReadLesson?: (lessonId: string) => void;
  onSavePassageToNotes: (title: string, content: string) => void;
  onPracticeRelatedPaper?: (paperNumber: number) => void;
  onNavigateEssays?: () => void;
  onNavigateDictation?: (paperId?: string) => void;
  initialLessonId?: string | null;
  articleReadCounts?: Record<string, number>;
  onRecordLessonRead?: (lessonId: string) => void;
  protectedLessons?: ProtectedLessonRecord[];
}

const TIER_FILTERS: Array<{ id: 'all' | KhmerEducationTier; label: string }> = [
  { id: 'all', label: 'ទាំងអស់ (ទី១–១២)' },
  { id: 'បឋមសិក្សា', label: 'បឋមសិក្សា (ទី១–៦)' },
  { id: 'អនុវិទ្យាល័យ', label: 'អនុវិទ្យាល័យ (ទី៧–៩)' },
  { id: 'វិទ្យាល័យ', label: 'វិទ្យាល័យ (ទី១០–១២)' },
];

export default function KhmerReadingLibrary({
  readLessonIds = [],
  onToggleReadLesson = () => {},
  onSavePassageToNotes,
  onPracticeRelatedPaper,
  onNavigateEssays,
  onNavigateDictation,
  initialLessonId = null,
  articleReadCounts = {},
  onRecordLessonRead = () => {},
  protectedLessons = [],
}: KhmerReadingLibraryProps) {
  const [tierFilter, setTierFilter] = useState<'all' | KhmerEducationTier>('all');
  const [selectedGrade, setSelectedGrade] = useState<number | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLessonId, setSelectedLessonId] = useState<string>(
    initialLessonId ?? ALL_GRADE_1_TO_12_LESSONS[0].id
  );
  const [showSyllabusDetails, setShowSyllabusDetails] = useState(true);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPopupOpen, setIsPopupOpen] = useState<boolean>(Boolean(initialLessonId));
  const modalBodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (initialLessonId) {
      setSelectedLessonId(initialLessonId);
      setTierFilter('all');
      setSelectedGrade('all');
      setSearchQuery('');
      setIsPopupOpen(true);
      onRecordLessonRead(initialLessonId);
    }
  }, [initialLessonId, onRecordLessonRead]);

  useEffect(() => {
    if (!isPopupOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsPopupOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isPopupOpen]);

  const visibleGrades: KhmerGradeTextbook[] = useMemo(() => {
    if (tierFilter === 'all') return KHMER_TEXTBOOKS_1_TO_12;
    return KHMER_TEXTBOOKS_1_TO_12.filter((g) => g.tier === tierFilter);
  }, [tierFilter]);

  const activeGradeBook: KhmerGradeTextbook | null = useMemo(() => {
    if (selectedGrade === 'all') return null;
    return (
      KHMER_TEXTBOOKS_1_TO_12.find((g) => g.gradeNumber === selectedGrade) ?? null
    );
  }, [selectedGrade]);

  const filteredLessons = useMemo(() => {
    return ALL_GRADE_1_TO_12_LESSONS.filter((lesson) => {
      if (tierFilter !== 'all' && lesson.tier !== tierFilter) return false;
      if (selectedGrade !== 'all' && lesson.gradeNumber !== selectedGrade) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        return (
          lesson.title.toLowerCase().includes(q) ||
          lesson.summary.toLowerCase().includes(q) ||
          lesson.gradeLabel.toLowerCase().includes(q) ||
          lesson.chapterLabel.toLowerCase().includes(q) ||
          lesson.authorOrSource.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [tierFilter, selectedGrade, searchQuery]);

  const activeLesson: TextbookLesson = useMemo(() => {
    const found = filteredLessons.find((l) => l.id === selectedLessonId);
    return found ?? filteredLessons[0] ?? ALL_GRADE_1_TO_12_LESSONS[0];
  }, [filteredLessons, selectedLessonId]);

  const activeLessonBook: KhmerGradeTextbook = useMemo(() => {
    return (
      KHMER_TEXTBOOKS_1_TO_12.find(
        (g) => g.gradeNumber === activeLesson.gradeNumber
      ) ?? KHMER_TEXTBOOKS_1_TO_12[0]
    );
  }, [activeLesson.gradeNumber]);

  useEffect(() => {
    if (isPopupOpen && modalBodyRef.current) {
      modalBodyRef.current.scrollTop = 0;
    }
  }, [isPopupOpen, activeLesson.id]);

  // Cancel TTS when switching lesson or unmounting
  useEffect(() => {
    setIsSpeaking(false);
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [selectedLessonId, isPopupOpen]);

  const activeFilteredIndex = useMemo(
    () => filteredLessons.findIndex((l) => l.id === activeLesson.id),
    [filteredLessons, activeLesson.id]
  );

  const handleSelectLesson = (lessonId: string) => {
    setSelectedLessonId(lessonId);
    setIsPopupOpen(true);
    onRecordLessonRead(lessonId);
  };

  const handleStepLesson = (delta: number) => {
    if (filteredLessons.length === 0) return;
    const currentIdx = activeFilteredIndex >= 0 ? activeFilteredIndex : 0;
    const nextIdx =
      (currentIdx + delta + filteredLessons.length) % filteredLessons.length;
    const nextLesson = filteredLessons[nextIdx];
    setSelectedLessonId(nextLesson.id);
    onRecordLessonRead(nextLesson.id);
  };

  const handleSelectTier = (nextTier: 'all' | KhmerEducationTier) => {
    setTierFilter(nextTier);
    if (nextTier !== 'all' && selectedGrade !== 'all') {
      const book = KHMER_TEXTBOOKS_1_TO_12.find(
        (g) => g.gradeNumber === selectedGrade
      );
      if (book && book.tier !== nextTier) {
        setSelectedGrade('all');
      }
    }
  };

  const handleToggleSpeech = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(
      `${activeLesson.title}។ ${activeLesson.paragraphs.join(' ')}`
    );
    utterance.lang = 'km-KH';
    utterance.rate = 0.88;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const handleSaveToNotes = (lesson: TextbookLesson) => {
    const noteBody = [
      `${lesson.gradeLabel} · ${lesson.chapterLabel}`,
      `ប្រភព៖ ${lesson.authorOrSource}`,
      '',
      'សង្ខេបមេរៀន៖',
      lesson.summary,
      '',
      'គំនិតសំខាន់ៗ៖',
      ...lesson.mainIdeas.map((m, idx) => `${idx + 1}. ${m}`),
      '',
      'ពាក្យគន្លឹះ៖',
      ...lesson.vocabulary.map((v) => `• ${v.term}៖ ${v.meaning}`),
      '',
      `គំនិតអប់រំ៖ ${lesson.moralLesson}`,
    ].join('\n');
    onSavePassageToNotes(`${lesson.gradeLabel} — ${lesson.title}`, noteBody);
    setSavedId(lesson.id);
    window.setTimeout(() => setSavedId(null), 2000);
  };

  const speechSupported =
    typeof window !== 'undefined' && 'speechSynthesis' in window;
  const isRead = readLessonIds.includes(activeLesson.id);
  const activeLessonReads =
    articleReadCounts[`lesson_${activeLesson.id}`] ?? 0;

  return (
    <div className="space-y-5">
      {/* Header Summary & Filter Card */}
      <div className="rounded-[22px] border border-[#E3D7C4] dark:border-slate-700/80 bg-white dark:bg-[#18202F] p-5 sm:p-6 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <h2 className="text-lg sm:text-xl font-bold text-stone-900 dark:text-white">
              សៀវភៅភាសាខ្មែរ និងមេរៀនអំណានគ្រប់កម្រិតថ្នាក់ (ទី១ – ទី១២)
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-stone-600 dark:text-slate-300">
              ប្រមូលផ្តុំមេរៀនអក្ខរក្រម វេយ្យាករណ៍ អក្ខរាវិរុទ្ធ អត្ថបទអំណានស្តង់ដារក្រសួងអប់រំ និងអក្សរសិល្ប៍ខ្មែរ ចាប់ពីបឋមសិក្សា រហូតដល់វិទ្យាល័យ។
            </p>
          </div>
          <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 px-3.5 py-2 text-xs font-bold text-emerald-800 dark:text-emerald-300 tabular-nums">
            បានអានរួច {readLessonIds.length} / {ALL_GRADE_1_TO_12_LESSONS.length} មេរៀន
          </div>
        </div>

        {/* Tier Filter & Search Row */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 rounded-xl bg-[#F5EFE4] dark:bg-slate-900 p-1 border border-[#E3D7C4] dark:border-slate-700">
            {TIER_FILTERS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleSelectTier(tab.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  tierFilter === tab.id
                    ? 'bg-rose-700 text-white shadow-xs dark:bg-rose-500'
                    : 'text-stone-700 dark:text-slate-300 hover:text-stone-950 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400 dark:text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ស្វែងរកមេរៀន កម្រិតថ្នាក់ ឬរឿង..."
              className="w-full rounded-xl border border-[#DFD2BE] dark:border-slate-700 bg-[#FAF5EC] dark:bg-slate-900 py-2 pl-10 pr-4 text-xs font-medium text-stone-900 dark:text-white placeholder:text-stone-400 dark:placeholder:text-slate-500 focus:border-rose-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Grade 1-12 Selector Strip */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedGrade('all')}
            className={`rounded-xl px-3 py-1.5 text-xs font-bold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              selectedGrade === 'all'
                ? 'bg-amber-700 border-amber-700 text-white dark:bg-amber-500 dark:text-stone-950'
                : 'border-[#DFD2BE] dark:border-slate-700 bg-[#FAF5EC] dark:bg-slate-800 text-stone-700 dark:text-slate-200 hover:bg-amber-50 dark:hover:bg-slate-700'
            }`}
          >
            គ្រប់ថ្នាក់
          </button>
          {visibleGrades.map((g) => {
            const active = selectedGrade === g.gradeNumber;
            return (
              <button
                key={g.gradeNumber}
                type="button"
                onClick={() => {
                  setSelectedGrade(g.gradeNumber);
                  if (g.lessons.length > 0) {
                    setSelectedLessonId(g.lessons[0].id);
                  }
                }}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold border transition-colors whitespace-nowrap shrink-0 tabular-nums cursor-pointer ${
                  active
                    ? 'bg-amber-700 border-amber-700 text-white dark:bg-amber-500 dark:text-stone-950'
                    : 'border-[#DFD2BE] dark:border-slate-700 bg-[#FAF5EC] dark:bg-slate-800 text-stone-700 dark:text-slate-200 hover:bg-amber-50 dark:hover:bg-slate-700'
                }`}
              >
                {g.gradeLabel}
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Grade Textbook Syllabus & Grammar Highlights */}
      {(() => {
        const displayBook = activeGradeBook ?? activeLessonBook;
        return (
          <section className="rounded-[22px] border border-[#E3D7C4] dark:border-slate-700/80 bg-white dark:bg-[#18202F] p-5 sm:p-6 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-600 text-white">
                  <GraduationCap className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-rose-700 dark:text-rose-300">
                    {displayBook.tier} · {displayBook.gradeLabel}
                  </div>
                  <h3 className="text-base font-bold text-stone-900 dark:text-white truncate">
                    {displayBook.bookTitle}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowSyllabusDetails((s) => !s)}
                className="rounded-xl border border-[#DFD2BE] dark:border-slate-700 bg-[#FAF5EC] dark:bg-slate-800 px-3.5 py-1.5 text-xs font-bold text-stone-700 dark:text-slate-200 hover:bg-amber-50 dark:hover:bg-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {showSyllabusDetails ? 'បង្រួមមាតិកាសៀវភៅ' : 'បង្ហាញមាតិកាសៀវភៅ'}
              </button>
            </div>

            {showSyllabusDetails && (
              <div className="mt-4 pt-4 border-t border-[#EFE6D6] dark:border-slate-800 grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs sm:text-[13px]">
                <div className="rounded-2xl bg-[#FAF5EC]/80 dark:bg-slate-900/50 border border-[#E3D7C4] dark:border-slate-800 p-4">
                  <div className="font-bold text-stone-900 dark:text-white mb-2">
                    មាតិកាជំពូកសិក្សា ({displayBook.gradeLabel})
                  </div>
                  <p className="text-stone-600 dark:text-slate-300 mb-2.5 leading-relaxed">
                    {displayBook.focusSummary}
                  </p>
                  <ul className="space-y-1.5 text-stone-800 dark:text-slate-200">
                    {displayBook.chapters.map((ch, idx) => (
                      <li key={idx} className="flex gap-2">
                        <span className="font-mono text-rose-600 dark:text-rose-400 font-bold">
                          •
                        </span>
                        <span>{ch}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-2.5">
                  <div className="font-bold text-stone-900 dark:text-white">
                    ចំណុចស្នូលវេយ្យាករណ៍ និងអក្ខរាវិរុទ្ធប្រចាំថ្នាក់
                  </div>
                  {displayBook.grammarHighlights.map((gh, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl bg-amber-50/85 dark:bg-amber-950/25 p-3.5 border border-amber-200/80 dark:border-amber-800/50 space-y-1.5"
                    >
                      <div className="font-bold text-amber-900 dark:text-amber-300">
                        {gh.title}
                      </div>
                      <p className="text-stone-800 dark:text-slate-200 leading-relaxed">
                        {gh.rule}
                      </p>
                      <div className="text-xs text-stone-600 dark:text-slate-300 space-y-0.5 pt-1">
                        {gh.examples.map((ex, i) => (
                          <div key={i}>— {ex}</div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        );
      })()}

      {/* Split Book-Log Directory + Warm Cream Full Lesson Reader */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Lessons Directory (Book-Log Amber Header Strip) */}
        <aside className="lg:col-span-5 rounded-[22px] border border-[#E3D7C4] dark:border-slate-700/80 bg-white dark:bg-[#18202F] overflow-hidden shadow-xs">
          <div className="px-4 py-3 bg-[#F6C453]/90 dark:bg-amber-500/20 border-b border-[#E3B842] dark:border-amber-700/50 flex items-center justify-between gap-2 text-xs font-bold text-stone-950 dark:text-amber-200">
            <span>
              បញ្ជីមេរៀនអំណាន ({selectedGrade === 'all' ? 'ទី១–១២' : `ថ្នាក់ទី${selectedGrade}`})
            </span>
            <span className="font-mono tabular-nums">
              {filteredLessons.length} មេរៀន
            </span>
          </div>

          <div className="max-h-[720px] overflow-y-auto divide-y divide-[#EFE6D6] dark:divide-slate-800">
            {filteredLessons.length === 0 ? (
              <div className="p-8 text-center text-xs text-stone-500 dark:text-slate-400 space-y-2">
                <p>មិនមានមេរៀនត្រូវនឹងពាក្យស្វែងរកឡើយ។</p>
                <button
                  type="button"
                  onClick={() => {
                    setTierFilter('all');
                    setSelectedGrade('all');
                    setSearchQuery('');
                  }}
                  className="font-bold text-rose-700 dark:text-amber-300 underline cursor-pointer"
                >
                  បង្ហាញមេរៀនទាំងអស់វិញ
                </button>
              </div>
            ) : (
              filteredLessons.map((lesson) => {
                const isActive = lesson.id === activeLesson.id;
                const lessonRead = readLessonIds.includes(lesson.id);
                const lessonReads = articleReadCounts[`lesson_${lesson.id}`] ?? 0;
                return (
                  <button
                    key={lesson.id}
                    type="button"
                    onClick={() => handleSelectLesson(lesson.id)}
                    className={`w-full p-4 text-left transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-amber-50 dark:bg-amber-950/35'
                        : 'hover:bg-[#FAF5EC] dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] text-stone-500 dark:text-slate-400">
                      <span className="font-bold text-rose-700 dark:text-rose-300 truncate">
                        {lesson.gradeLabel} · {lesson.tier}
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="inline-flex items-center gap-1 font-mono text-stone-500 dark:text-slate-400 tabular-nums">
                          <Eye className="h-3 w-3" />
                          {lessonReads}
                        </span>
                        {lesson.relatedDictationId && (
                          <span className="inline-flex items-center gap-1 font-semibold text-orange-700 dark:text-orange-300">
                            <PenLine className="h-3 w-3" />
                            សរសេរតាមអាន
                          </span>
                        )}
                        {lessonRead && (
                          <span className="inline-flex items-center gap-1 font-bold text-emerald-700 dark:text-emerald-300">
                            <Check className="h-3.5 w-3.5" />
                            បានអាន
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="mt-1 flex items-start justify-between gap-2">
                      <h4
                        className={`text-sm font-bold leading-snug ${
                          isActive
                            ? 'text-amber-950 dark:text-amber-200'
                            : 'text-stone-900 dark:text-white'
                        }`}
                      >
                        {lesson.title}
                      </h4>
                      <ChevronRight className="mt-0.5 h-4 w-4 shrink-0 text-stone-400 dark:text-slate-400" />
                    </div>
                    <p className="mt-1 text-xs text-stone-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                      {lesson.summary}
                    </p>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Right Desktop Preview Lesson Reader */}
        <article className="hidden lg:block lg:col-span-7 rounded-[22px] border border-[#E3D7C4] dark:border-slate-700/80 bg-white dark:bg-[#18202F] p-5 sm:p-7 shadow-xs space-y-6">
          <div className="border-b border-[#EFE6D6] dark:border-slate-800 pb-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold text-rose-700 dark:text-rose-300">
                  {activeLesson.gradeLabel} · {activeLesson.tier} ·{' '}
                  {activeLesson.chapterLabel}
                </div>
                <h3 className="mt-1.5 text-xl font-bold text-stone-900 dark:text-white leading-snug">
                  {activeLesson.title}
                </h3>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-500 dark:text-slate-400">
                  <span>ប្រភពឯកសារ៖ {activeLesson.authorOrSource}</span>
                  <span className="inline-flex items-center gap-1 font-mono font-bold text-amber-800 dark:text-amber-300 tabular-nums">
                    <Eye className="h-3.5 w-3.5" />
                    អ្នកចូលអាន {activeLessonReads} នាក់
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  onRecordLessonRead(activeLesson.id);
                  setIsPopupOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#DFD2BE] dark:border-slate-700 bg-[#FAF5EC] dark:bg-slate-800 px-3.5 py-2 text-xs font-bold text-stone-800 dark:text-slate-200 hover:bg-amber-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Maximize2 className="h-3.5 w-3.5" />
                អានពេញអេក្រង់
              </button>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onRecordLessonRead(activeLesson.id);
                  onToggleReadLesson(activeLesson.id);
                }}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isRead
                    ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                    : 'bg-amber-700 text-white hover:bg-amber-800 dark:bg-amber-500 dark:text-stone-950'
                }`}
              >
                <Check className="h-3.5 w-3.5" />
                {isRead ? 'បានអានមេរៀននេះរួច' : 'សម្គាល់ថាបានអានរួច'}
              </button>

              {speechSupported && (
                <button
                  type="button"
                  onClick={handleToggleSpeech}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#DFD2BE] dark:border-slate-700 bg-[#FAF5EC] dark:bg-slate-800 px-3.5 py-2 text-xs font-bold text-stone-700 dark:text-slate-200 hover:bg-amber-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isSpeaking ? (
                    <>
                      <VolumeX className="h-3.5 w-3.5 text-rose-600" />
                      បញ្ឈប់សំឡេង
                    </>
                  ) : (
                    <>
                      <Volume2 className="h-3.5 w-3.5 text-amber-700 dark:text-amber-300" />
                      ស្តាប់អំណាន
                    </>
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={() => handleSaveToNotes(activeLesson)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#DFD2BE] dark:border-slate-700 bg-[#FAF5EC] dark:bg-slate-800 px-3.5 py-2 text-xs font-bold text-stone-700 dark:text-slate-200 hover:bg-amber-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <BookmarkPlus className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-300" />
                {savedId === activeLesson.id
                  ? 'បានរក្សាទុកក្នុងកំណត់ត្រា'
                  : 'រក្សាទុកក្នុងកំណត់ត្រា'}
              </button>
            </div>
          </div>

          {/* Full Reading Text on Warm Cream Notebook Paper */}
          <div className="rounded-2xl bg-[#FFFCF5] dark:bg-slate-900/65 border border-[#EFE6D6] dark:border-slate-800 p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-1.5 text-xs font-bold text-amber-800 dark:text-amber-300">
              <FileText className="h-4 w-4" />
              ខ្លឹមសារអំណានពេញលេញ
            </div>
            <div className="khmer-notebook-paper">
              {activeLesson.paragraphs.map((para, idx) => (
                <p
                  key={idx}
                  className="khmer-reading-prose text-stone-900 dark:text-slate-100 indent-7 text-justify"
                >
                  {para}
                </p>
              ))}
            </div>
          </div>

          {/* Key Vocabulary Highlight Box */}
          <div className="rounded-2xl bg-amber-50/85 dark:bg-amber-950/25 p-4 sm:p-5 border border-amber-200 dark:border-amber-800/50 space-y-2.5">
            <div className="text-xs sm:text-sm font-bold text-amber-950 dark:text-amber-300">
              ពាក្យគន្លឹះ និងពន្យល់ន័យ
            </div>
            <dl className="space-y-2 text-xs sm:text-[13px] leading-relaxed">
              {activeLesson.vocabulary.map((v, idx) => (
                <div key={idx}>
                  <dt className="inline font-bold text-indigo-800 dark:text-indigo-300">
                    {v.term}៖{' '}
                  </dt>
                  <dd className="inline text-stone-800 dark:text-slate-200">
                    {v.meaning}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Color-Highlighted Main Ideas & Moral Lesson */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-2xl bg-emerald-50/85 dark:bg-emerald-950/30 p-4 border border-emerald-200 dark:border-emerald-800/60">
              <div className="text-xs sm:text-sm font-bold text-emerald-900 dark:text-emerald-300">
                គំនិតសំខាន់ៗប្រចាំមេរៀន
              </div>
              <ul className="mt-2 space-y-1.5 text-xs sm:text-[13px] leading-relaxed text-stone-800 dark:text-slate-200">
                {activeLesson.mainIdeas.map((idea, idx) => (
                  <li key={idx} className="flex gap-2">
                    <span className="font-mono font-bold text-emerald-700 dark:text-emerald-300">
                      {idx + 1}.
                    </span>
                    <span>{idea}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl bg-rose-50/85 dark:bg-rose-950/30 p-4 border border-rose-200 dark:border-rose-800/60">
              <div className="flex items-center gap-1.5 text-xs sm:text-sm font-bold text-rose-900 dark:text-rose-300">
                <Sparkles className="h-4 w-4" />
                គំនិតអប់រំ និងតម្លៃសីលធម៌
              </div>
              <p className="mt-2 text-xs sm:text-[13px] leading-relaxed text-stone-800 dark:text-slate-200">
                {activeLesson.moralLesson}
              </p>
            </div>
          </div>

          {/* Connected Practice Actions */}
          {(onPracticeRelatedPaper || onNavigateEssays || onNavigateDictation) && (
            <div className="pt-3 border-t border-[#EFE6D6] dark:border-slate-800 flex flex-wrap items-center gap-2.5">
              {onPracticeRelatedPaper && activeLesson.relatedPaperNumber && (
                <button
                  type="button"
                  onClick={() =>
                    onPracticeRelatedPaper(activeLesson.relatedPaperNumber!)
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  ហាត់ធ្វើវិញ្ញាសាទី {String(activeLesson.relatedPaperNumber).padStart(2, '0')}
                </button>
              )}
              {onNavigateDictation && (
                <button
                  type="button"
                  onClick={() => onNavigateDictation(activeLesson.relatedDictationId)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-orange-600 px-4 py-2 text-xs font-bold text-white hover:bg-orange-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <PenLine className="h-3.5 w-3.5" />
                  {activeLesson.relatedDictationId
                    ? `ហាត់សរសេរតាមអាន · លំហាត់`
                    : 'ហាត់សរសេរតាមអាន'}
                </button>
              )}
              {onNavigateEssays && (
                <button
                  type="button"
                  onClick={onNavigateEssays}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#DFD2BE] dark:border-slate-700 bg-[#FAF5EC] dark:bg-slate-800 px-4 py-2 text-xs font-bold text-stone-700 dark:text-slate-200 hover:bg-amber-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <FileText className="h-3.5 w-3.5 text-indigo-700 dark:text-indigo-300" />
                  ទៅកាន់តែងសេចក្តី
                </button>
              )}
            </div>
          )}
        </article>
      </div>

      {/* Published Protected Lessons stored in Firestore (Paid Students & Admin) */}
      {protectedLessons.length > 0 && (
        <section className="rounded-[24px] bg-white dark:bg-[#18202F] p-5 sm:p-6 border border-[#E3D7C4] dark:border-slate-700/80 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFE6D6] dark:border-slate-800 pb-3">
            <div>
              <div className="text-xs font-bold text-[#128ab6] dark:text-sky-300">
                ឯកសារពិសេសសម្រាប់សិស្សមានសិទ្ធិ (Firestore Protected Lessons)
              </div>
              <h3 className="text-base sm:text-lg font-bold text-stone-900 dark:text-white">
                មេរៀនបន្ថែមពីគ្រូបង្រៀន ({protectedLessons.length})
              </h3>
            </div>
          </div>

          <div className="space-y-4">
            {protectedLessons.map((pl) => (
              <article
                key={pl.lessonId}
                className="rounded-2xl border border-[#EFE6D6] dark:border-slate-700 bg-[#FFFCF5] dark:bg-slate-900/65 p-5 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-rose-700 dark:text-rose-300">
                      {pl.category} · {pl.gradeLabel}
                    </div>
                    <h4 className="mt-1 text-base sm:text-lg font-bold text-stone-900 dark:text-white">
                      {pl.title}
                    </h4>
                    {pl.summary && (
                      <p className="mt-1 text-xs sm:text-sm text-stone-600 dark:text-slate-300">
                        {pl.summary}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onSavePassageToNotes(pl.title, pl.content)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#DFD2BE] dark:border-slate-700 bg-[#FAF5EC] dark:bg-slate-800 px-3 py-1.5 text-xs font-bold text-stone-700 dark:text-slate-200 hover:bg-amber-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <BookmarkPlus className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-300" />
                    រក្សាទុកក្នុងកំណត់ត្រា
                  </button>
                </div>

                <div className="khmer-notebook-paper whitespace-pre-line khmer-reading-prose text-stone-900 dark:text-slate-100 text-justify pt-2 border-t border-[#EFE6D6] dark:border-slate-800">
                  {pl.content}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Instant Lesson Reader Modal via Portal */}
      {isPopupOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={activeLesson.title}
            onClick={() => setIsPopupOpen(false)}
            className="fixed inset-0 z-[100] flex items-stretch sm:items-center justify-center bg-stone-950/65 backdrop-blur-xs p-0 sm:p-6"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full h-[100dvh] sm:h-auto sm:max-h-[90dvh] sm:max-w-4xl flex flex-col rounded-none sm:rounded-[26px] border-0 sm:border border-[#DFD2BE] dark:border-slate-700 bg-[#FFFDF9] dark:bg-[#131A26] text-stone-900 dark:text-white shadow-2xl overflow-hidden"
            >
              {/* Sticky Modal Header Bar */}
              <div className="shrink-0 flex items-center justify-between gap-3 px-4 sm:px-6 py-3 border-b border-[#E6DBC8] dark:border-slate-800 bg-[#FAF5EC] dark:bg-[#101622]">
                <div className="min-w-0 flex items-center gap-2 text-xs">
                  <span className="font-bold text-rose-700 dark:text-rose-300 whitespace-nowrap">
                    {activeLesson.gradeLabel}
                  </span>
                  <span aria-hidden="true" className="text-stone-400">
                    ·
                  </span>
                  <span className="truncate font-bold text-stone-800 dark:text-slate-200">
                    {activeLesson.title}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {filteredLessons.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleStepLesson(-1)}
                        aria-label="មេរៀនមុន"
                        className="inline-flex items-center justify-center min-h-[40px] min-w-[40px] rounded-xl border border-[#DFD2BE] dark:border-slate-700 bg-white dark:bg-slate-800 text-stone-700 dark:text-white hover:bg-amber-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStepLesson(1)}
                        aria-label="មេរៀនបន្ទាប់"
                        className="inline-flex items-center justify-center min-h-[40px] min-w-[40px] rounded-xl border border-[#DFD2BE] dark:border-slate-700 bg-white dark:bg-slate-800 text-stone-700 dark:text-white hover:bg-amber-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => setIsPopupOpen(false)}
                    aria-label="បិទផ្ទាំងអាន"
                    className="inline-flex items-center gap-1.5 min-h-[40px] rounded-xl bg-amber-700 text-white dark:bg-amber-500 dark:text-stone-950 px-3.5 text-xs font-bold hover:bg-amber-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                    <span>បិទ</span>
                  </button>
                </div>
              </div>

              {/* Scrollable Lesson Content Inside Modal */}
              <div
                ref={modalBodyRef}
                className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-7 space-y-5"
              >
                <div className="border-b border-[#EFE6D6] dark:border-slate-800 pb-4">
                  <div className="text-xs font-bold text-rose-700 dark:text-rose-300">
                    {activeLesson.gradeLabel} · {activeLesson.tier} ·{' '}
                    {activeLesson.chapterLabel}
                  </div>
                  <h3 className="mt-1.5 text-lg sm:text-xl font-bold text-stone-900 dark:text-white leading-snug">
                    {activeLesson.title}
                  </h3>
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-500 dark:text-slate-400">
                    <span>ប្រភពឯកសារ៖ {activeLesson.authorOrSource}</span>
                    <span className="inline-flex items-center gap-1 font-mono font-bold text-amber-800 dark:text-amber-300 tabular-nums">
                      <Eye className="h-3.5 w-3.5" />
                      អ្នកចូលអាន {activeLessonReads} នាក់
                    </span>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onRecordLessonRead(activeLesson.id);
                        onToggleReadLesson(activeLesson.id);
                      }}
                      className={`inline-flex items-center gap-1.5 min-h-[40px] rounded-xl px-3.5 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isRead
                          ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                          : 'bg-amber-700 text-white hover:bg-amber-800 dark:bg-amber-500 dark:text-stone-950'
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" />
                      {isRead ? 'បានអានមេរៀននេះរួច' : 'សម្គាល់ថាបានអានរួច'}
                    </button>

                    {speechSupported && (
                      <button
                        type="button"
                        onClick={handleToggleSpeech}
                        className="inline-flex items-center gap-1.5 min-h-[40px] rounded-xl border border-[#DFD2BE] dark:border-slate-700 bg-[#FAF5EC] dark:bg-slate-800 px-3.5 py-2 text-xs font-bold text-stone-700 dark:text-slate-200 hover:bg-amber-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {isSpeaking ? (
                          <>
                            <VolumeX className="h-3.5 w-3.5 text-rose-600" />
                            បញ្ឈប់សំឡេង
                          </>
                        ) : (
                          <>
                            <Volume2 className="h-3.5 w-3.5 text-amber-700 dark:text-amber-300" />
                            ស្តាប់អំណាន
                          </>
                        )}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleSaveToNotes(activeLesson)}
                      className="inline-flex items-center gap-1.5 min-h-[40px] rounded-xl border border-[#DFD2BE] dark:border-slate-700 bg-[#FAF5EC] dark:bg-slate-800 px-3.5 py-2 text-xs font-bold text-stone-700 dark:text-slate-200 hover:bg-amber-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <BookmarkPlus className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-300" />
                      {savedId === activeLesson.id
                        ? 'បានរក្សាទុកក្នុងកំណត់ត្រា'
                        : 'រក្សាទុកក្នុងកំណត់ត្រា'}
                    </button>
                  </div>
                </div>

                {/* Full Reading Text on Warm Cream Notebook Paper */}
                <div className="rounded-2xl bg-[#FFFCF5] dark:bg-slate-900/65 border border-[#EFE6D6] dark:border-slate-800 p-5 sm:p-6 space-y-4">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-amber-800 dark:text-amber-300">
                    <FileText className="h-4 w-4" />
                    ខ្លឹមសារអំណានពេញលេញ
                  </div>
                  <div className="khmer-notebook-paper">
                    {activeLesson.paragraphs.map((para, idx) => (
                      <p
                        key={idx}
                        className="khmer-reading-prose text-stone-900 dark:text-slate-100 indent-7 text-justify"
                      >
                        {para}
                      </p>
                    ))}
                  </div>
                </div>

                {/* Key Vocabulary Highlight Box */}
                <div className="rounded-2xl bg-amber-50/85 dark:bg-amber-950/25 p-4 sm:p-5 border border-amber-200 dark:border-amber-800/50 space-y-2.5">
                  <div className="text-xs sm:text-sm font-bold text-amber-950 dark:text-amber-300">
                    ពាក្យគន្លឹះ និងពន្យល់ន័យ
                  </div>
                  <dl className="space-y-2 text-xs sm:text-[13px] leading-relaxed">
                    {activeLesson.vocabulary.map((v, idx) => (
                      <div key={idx}>
                        <dt className="inline font-bold text-indigo-800 dark:text-indigo-300">
                          {v.term}៖{' '}
                        </dt>
                        <dd className="inline text-stone-800 dark:text-slate-200">
                          {v.meaning}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>

                {/* Color-Highlighted Main Ideas & Moral Lesson */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="rounded-2xl bg-emerald-50/85 dark:bg-emerald-950/30 p-4 border border-emerald-200 dark:border-emerald-800/60">
                    <div className="text-xs sm:text-sm font-bold text-emerald-900 dark:text-emerald-300">
                      គំនិតសំខាន់ៗប្រចាំមេរៀន
                    </div>
                    <ul className="mt-2 space-y-1.5 text-xs sm:text-[13px] leading-relaxed text-stone-800 dark:text-slate-200">
                      {activeLesson.mainIdeas.map((idea, idx) => (
                        <li key={idx} className="flex gap-2">
                          <span className="font-mono font-bold text-emerald-700 dark:text-emerald-300">
                            {idx + 1}.
                          </span>
                          <span>{idea}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-2xl bg-rose-50/85 dark:bg-rose-950/30 p-4 border border-rose-200 dark:border-rose-800/60">
                    <div className="flex items-center gap-1.5 text-xs sm:text-sm font-bold text-rose-900 dark:text-rose-300">
                      <Sparkles className="h-4 w-4" />
                      គំនិតអប់រំ និងតម្លៃសីលធម៌
                    </div>
                    <p className="mt-2 text-xs sm:text-[13px] leading-relaxed text-stone-800 dark:text-slate-200">
                      {activeLesson.moralLesson}
                    </p>
                  </div>
                </div>

                {/* Connected Practice Actions inside Modal */}
                {(onPracticeRelatedPaper ||
                  onNavigateEssays ||
                  onNavigateDictation) && (
                  <div className="pt-3 border-t border-[#EFE6D6] dark:border-slate-800 flex flex-wrap items-center gap-2.5">
                    {onPracticeRelatedPaper && activeLesson.relatedPaperNumber && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsPopupOpen(false);
                          onPracticeRelatedPaper(activeLesson.relatedPaperNumber!);
                        }}
                        className="inline-flex items-center gap-1.5 min-h-[40px] rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <BookOpen className="h-3.5 w-3.5" />
                        ហាត់ធ្វើវិញ្ញាសាទី {String(activeLesson.relatedPaperNumber).padStart(2, '0')}
                      </button>
                    )}
                    {onNavigateDictation && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsPopupOpen(false);
                          onNavigateDictation(activeLesson.relatedDictationId);
                        }}
                        className="inline-flex items-center gap-1.5 min-h-[40px] rounded-xl bg-orange-600 px-4 py-2 text-xs font-bold text-white hover:bg-orange-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <PenLine className="h-3.5 w-3.5" />
                        {activeLesson.relatedDictationId
                          ? 'ហាត់សរសេរតាមអាន · លំហាត់'
                          : 'ហាត់សរសេរតាមអាន'}
                      </button>
                    )}
                    {onNavigateEssays && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsPopupOpen(false);
                          onNavigateEssays();
                        }}
                        className="inline-flex items-center gap-1.5 min-h-[40px] rounded-xl border border-[#DFD2BE] dark:border-slate-700 bg-[#FAF5EC] dark:bg-slate-800 px-4 py-2 text-xs font-bold text-stone-700 dark:text-slate-200 hover:bg-amber-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <FileText className="h-3.5 w-3.5 text-indigo-700 dark:text-indigo-300" />
                        ទៅកាន់តែងសេចក្តី
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
