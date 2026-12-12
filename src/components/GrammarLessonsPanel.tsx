import {
  ArrowUpRight,
  BookmarkPlus,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  GitFork,
  RotateCcw,
  Table2,
  XCircle,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  GRAMMAR_PRACTICE_QUIZ,
  GRAMMAR_SYNTAX_LESSONS,
  type GrammarLessonId,
} from '../data/grammarLessonsSyntax';
import { SYNTAX_TREE_COMPENDIUM } from '../data/syntaxTreeCompendium';
import type { KhmerNoteCategory, SubjectId } from '../types';
import KhmerSyntaxTreeDiagram from './KhmerSyntaxTreeDiagram';

interface GrammarLessonsPanelProps {
  initialLessonId?: GrammarLessonId;
  onSaveNote: (
    subjectId: SubjectId | KhmerNoteCategory,
    title: string,
    content: string
  ) => void;
  onOpenTreeInLibrary: (treeId: string) => void;
}

type PanelTab = GrammarLessonId | 'quiz';
type QuizFilter = 'all' | GrammarLessonId;

const KHMER_OPTION_LETTERS = ['ក', 'ខ', 'គ', 'ឃ'];

export default function GrammarLessonsPanel({
  initialLessonId = 'preposition',
  onSaveNote,
  onOpenTreeInLibrary,
}: GrammarLessonsPanelProps) {
  const [activeTab, setActiveTab] = useState<PanelTab>(initialLessonId);
  const [selectedLinkedTreeByLesson, setSelectedLinkedTreeByLesson] = useState<
    Record<GrammarLessonId, string>
  >({
    preposition: GRAMMAR_SYNTAX_LESSONS[0].linkedTreeIds[0],
    conjunction: GRAMMAR_SYNTAX_LESSONS[1].linkedTreeIds[0],
    compound: GRAMMAR_SYNTAX_LESSONS[2].linkedTreeIds[0],
  });
  const [savedLessonId, setSavedLessonId] = useState<string | null>(null);

  // Quiz state shared between inline lesson check and full 12-question practice mode
  const [quizFilter, setQuizFilter] = useState<QuizFilter>('all');
  const [answers, setAnswers] = useState<Record<string, number>>({});

  const activeLesson = useMemo(
    () =>
      activeTab === 'quiz'
        ? null
        : GRAMMAR_SYNTAX_LESSONS.find((l) => l.id === activeTab) ??
          GRAMMAR_SYNTAX_LESSONS[0],
    [activeTab]
  );

  const activeLinkedTrees = useMemo(() => {
    if (!activeLesson) return [];
    return activeLesson.linkedTreeIds
      .map((id) => SYNTAX_TREE_COMPENDIUM.find((entry) => entry.id === id))
      .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry));
  }, [activeLesson]);

  const currentLinkedTree = useMemo(() => {
    if (!activeLesson || activeLinkedTrees.length === 0) return null;
    const chosenId = selectedLinkedTreeByLesson[activeLesson.id];
    return (
      activeLinkedTrees.find((t) => t.id === chosenId) ?? activeLinkedTrees[0]
    );
  }, [activeLesson, activeLinkedTrees, selectedLinkedTreeByLesson]);

  const lessonInlineQuestions = useMemo(() => {
    if (!activeLesson) return [];
    return GRAMMAR_PRACTICE_QUIZ.filter((q) => q.lessonId === activeLesson.id);
  }, [activeLesson]);

  const filteredQuizQuestions = useMemo(() => {
    if (quizFilter === 'all') return GRAMMAR_PRACTICE_QUIZ;
    return GRAMMAR_PRACTICE_QUIZ.filter((q) => q.lessonId === quizFilter);
  }, [quizFilter]);

  const totalAnsweredAll = Object.keys(answers).length;
  const totalCorrectAll = GRAMMAR_PRACTICE_QUIZ.filter(
    (q) => answers[q.id] === q.correctIndex
  ).length;

  const handleSaveLesson = () => {
    if (!activeLesson) return;
    const contentLines = [
      `${activeLesson.title}`,
      `រូបមន្តស្នូល៖ ${activeLesson.coreFormula}`,
      '',
      `និយមន័យ៖ ${activeLesson.definition}`,
      '',
      'ក្បួនតាងមែកធាង៖',
      ...activeLesson.treeRules.map((r, i) => `${i + 1}. ${r}`),
      '',
      'ចំណាត់ថ្នាក់សំខាន់ៗ៖',
      ...activeLesson.classifications.map(
        (c) =>
          `• ${c.title} (${c.markers.join(', ')})\n  ឧ. ${c.exampleSentence}`
      ),
    ];
    onSaveNote('khmer', activeLesson.title, contentLines.join('\n'));
    setSavedLessonId(activeLesson.id);
    window.setTimeout(() => setSavedLessonId(null), 2200);
  };

  const renderQuizCardList = (questions: typeof GRAMMAR_PRACTICE_QUIZ) => (
    <div className="space-y-4">
      {questions.map((q, idx) => {
        const chosen = answers[q.id];
        const isAnswered = chosen !== undefined;
        const isCorrect = isAnswered && chosen === q.correctIndex;
        const lessonMeta = GRAMMAR_SYNTAX_LESSONS.find(
          (l) => l.id === q.lessonId
        );

        return (
          <div
            key={q.id}
            className="rounded-2xl border border-[#DCE5EE] dark:border-slate-700 bg-white dark:bg-[#132030] p-4 sm:p-5 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#707a90] dark:text-slate-400">
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-[#128ab6] dark:text-sky-300 tabular-nums">
                  សំណួរទី {String(idx + 1).padStart(2, '0')}
                </span>
                {activeTab === 'quiz' && lessonMeta && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>
                      {lessonMeta.id === 'preposition'
                        ? 'មេរៀនធ្នាក់'
                        : lessonMeta.id === 'conjunction'
                        ? 'មេរៀនឈ្នាប់ឃ្លា'
                        : 'មេរៀនល្បះក្រង'}
                    </span>
                  </>
                )}
              </div>
              {isAnswered && (
                <span
                  className={`inline-flex items-center gap-1 font-bold ${
                    isCorrect
                      ? 'text-emerald-700 dark:text-emerald-300'
                      : 'text-[#f24570] dark:text-rose-300'
                  }`}
                >
                  {isCorrect ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>ត្រឹមត្រូវ</span>
                    </>
                  ) : (
                    <>
                      <XCircle className="h-3.5 w-3.5" />
                      <span>មិនទាន់ត្រូវ</span>
                    </>
                  )}
                </span>
              )}
            </div>

            <p className="text-sm sm:text-[15px] font-bold text-[#06394d] dark:text-white leading-relaxed">
              {q.question}
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {q.options.map((opt, optIdx) => {
                const selectedThis = chosen === optIdx;
                const isRightOption = optIdx === q.correctIndex;

                let btnClass =
                  'border-[#DCE5EE] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900/60 text-[#06394d] dark:text-slate-200 hover:border-[#128ab6] dark:hover:border-sky-400';

                if (isAnswered) {
                  if (isRightOption) {
                    btnClass =
                      'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-200';
                  } else if (selectedThis) {
                    btnClass =
                      'border-[#f24570] bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200';
                  } else {
                    btnClass =
                      'border-[#E2EAF2] dark:border-slate-800 bg-[#F8FAFC]/60 dark:bg-slate-900/30 text-[#707a90] dark:text-slate-500';
                  }
                }

                return (
                  <button
                    key={optIdx}
                    type="button"
                    onClick={() =>
                      setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                    }
                    className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-left text-xs sm:text-[13px] font-medium transition-colors cursor-pointer ${btnClass}`}
                  >
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-current/25 font-bold text-[11px]">
                      {KHMER_OPTION_LETTERS[optIdx] ?? optIdx + 1}
                    </span>
                    <span className="leading-relaxed">{opt}</span>
                  </button>
                );
              })}
            </div>

            {isAnswered && (
              <div className="rounded-xl border border-[#DCE5EE] dark:border-slate-700 bg-[#F4F8FB] dark:bg-slate-900/70 px-3.5 py-2.5 text-xs sm:text-[13px] text-[#06394d] dark:text-slate-200 leading-relaxed">
                <span className="font-bold text-[#128ab6] dark:text-sky-300">
                  ការពន្យល់៖{' '}
                </span>
                {q.explanation}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );

  return (
    <div className="space-y-5">
      {/* Top Lesson Selector Tabs */}
      <section className="rounded-2xl border border-[#DCE5EE] dark:border-slate-700 bg-white dark:bg-[#132030] p-3.5 sm:p-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {GRAMMAR_SYNTAX_LESSONS.map((lesson) => {
              const isSelected = activeTab === lesson.id;
              const shortLabel =
                lesson.id === 'preposition'
                  ? 'មេរៀនទី ១៖ ធ្នាក់ (ធ)'
                  : lesson.id === 'conjunction'
                  ? 'មេរៀនទី ២៖ ឈ្នាប់ឃ្លា (ឈ.ឃ)'
                  : 'មេរៀនទី ៣៖ ល្បះក្រង';
              return (
                <button
                  key={lesson.id}
                  type="button"
                  onClick={() => setActiveTab(lesson.id)}
                  className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs sm:text-[13px] font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isSelected
                      ? 'bg-[#06394d] text-white dark:bg-[#128ab6]'
                      : 'bg-[#F2F6F9] dark:bg-slate-800 text-[#06394d] dark:text-slate-200 hover:bg-[#E2EAF2] dark:hover:bg-slate-700'
                  }`}
                >
                  <BookOpen className="h-3.5 w-3.5 shrink-0" />
                  <span>{shortLabel}</span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setActiveTab('quiz')}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs sm:text-[13px] font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'quiz'
                  ? 'bg-[#f24570] text-white'
                  : 'bg-[#f24570]/10 text-[#9f1239] dark:text-rose-200 hover:bg-[#f24570]/20'
              }`}
            >
              <ClipboardCheck className="h-3.5 w-3.5 shrink-0" />
              <span>តេស្តប្រតិបត្តិ ({GRAMMAR_PRACTICE_QUIZ.length} សំណួរ)</span>
            </button>
          </div>

          <div className="text-xs font-medium text-[#707a90] dark:text-slate-400 tabular-nums">
            <span>ពិន្ទុប្រតិបត្តិ៖ </span>
            <span className="font-mono font-bold text-[#06394d] dark:text-white">
              {totalCorrectAll}/{GRAMMAR_PRACTICE_QUIZ.length}
            </span>
          </div>
        </div>
      </section>

      {/* ACTIVE LESSON CONTENT */}
      {activeLesson ? (
        <div className="space-y-5">
          {/* 1. Definition & Core Formula */}
          <section className="rounded-2xl border border-[#DCE5EE] dark:border-slate-700 bg-white dark:bg-[#132030] p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E2EAF2] dark:border-slate-800 pb-4">
              <div className="space-y-1 max-w-3xl">
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#128ab6] dark:text-sky-300">
                  <span>វេយ្យាករណ៍ខ្មែរទំនើប</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">{activeLesson.symbolTag}</span>
                </div>
                <h3 className="text-base sm:text-lg font-bold text-[#06394d] dark:text-white">
                  {activeLesson.title}
                </h3>
                <p className="text-xs text-[#707a90] dark:text-slate-400">
                  {activeLesson.subtitle}
                </p>
              </div>

              <button
                type="button"
                onClick={handleSaveLesson}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#128ab6]/35 bg-[#128ab6]/10 hover:bg-[#128ab6]/20 px-3.5 py-2 text-xs font-bold text-[#06394d] dark:text-sky-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <BookmarkPlus className="h-3.5 w-3.5 text-[#128ab6] dark:text-sky-300" />
                <span>
                  {savedLessonId === activeLesson.id
                    ? 'បានរក្សាទុកមេរៀន!'
                    : 'រក្សាទុកចូលកំណត់ត្រា'}
                </span>
              </button>
            </div>

            <p className="khmer-reading-prose text-sm sm:text-[15px] text-stone-800 dark:text-slate-200 leading-relaxed">
              {activeLesson.definition}
            </p>

            <div className="rounded-xl border border-[#E2EAF2] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/60 px-4 py-3 flex flex-wrap items-center gap-2 text-xs sm:text-[13px]">
              <span className="font-bold text-[#06394d] dark:text-white">
                រូបមន្តបំបែកមូលដ្ឋាន៖
              </span>
              <code className="font-mono font-bold text-[#128ab6] dark:text-sky-300 break-words">
                {activeLesson.coreFormula}
              </code>
            </div>
          </section>

          {/* 2. Tree Diagramming Rules */}
          <section className="rounded-2xl border border-[#DCE5EE] dark:border-slate-700 bg-white dark:bg-[#132030] p-5 sm:p-6 shadow-xs space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-[#06394d] dark:text-white">
              <GitFork className="h-4 w-4 text-[#128ab6] dark:text-sky-300" />
              <span>ក្បួនសំខាន់ៗសម្រាប់តាងមែកធាង និងប្រអប់</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {activeLesson.treeRules.map((rule, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-3 rounded-xl border border-[#E2EAF2] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/50 p-3.5"
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#06394d] dark:bg-[#128ab6] font-mono text-[11px] font-bold text-white tabular-nums">
                    {idx + 1}
                  </span>
                  <p className="text-xs sm:text-[13px] text-stone-700 dark:text-slate-300 leading-relaxed">
                    {rule}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* 3. Classifications & Examples */}
          <section className="rounded-2xl border border-[#DCE5EE] dark:border-slate-700 bg-white dark:bg-[#132030] p-5 sm:p-6 shadow-xs space-y-4">
            <div>
              <h4 className="text-sm sm:text-base font-bold text-[#06394d] dark:text-white">
                ចំណាត់ថ្នាក់ តួនាទី និងឧទាហរណ៍ប្រើប្រាស់
              </h4>
              <p className="text-xs text-[#707a90] dark:text-slate-400">
                ពិនិត្យពាក្យសម្គាល់ មុខងារក្នុងល្បះ និងកន្សោមគំរូ
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
              {activeLesson.classifications.map((cls) => (
                <div
                  key={cls.title}
                  className="rounded-xl border border-[#E2EAF2] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/50 p-4 space-y-2.5 flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <h5 className="text-xs sm:text-sm font-bold text-[#06394d] dark:text-white">
                      {cls.title}
                    </h5>
                    <div className="text-xs font-mono font-bold text-[#128ab6] dark:text-sky-300 leading-relaxed">
                      ពាក្យសម្គាល់៖ {cls.markers.join(' · ')}
                    </div>
                    <p className="text-xs sm:text-[13px] text-stone-700 dark:text-slate-300 leading-relaxed">
                      {cls.functionDesc}
                    </p>
                  </div>

                  <div className="rounded-lg border border-[#DCE5EE] dark:border-slate-700 bg-white dark:bg-slate-950/60 px-3 py-2.5 space-y-1 text-xs">
                    <div className="font-bold text-[#06394d] dark:text-white">
                      ឧ. «{cls.exampleSentence}»
                    </div>
                    <div className="text-[11px] font-semibold text-[#f24570] dark:text-rose-300">
                      ចំណុចសង្កត់៖ {cls.highlightedPart}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* 4. Comparison Table */}
          <section className="rounded-2xl border border-[#DCE5EE] dark:border-slate-700 bg-white dark:bg-[#132030] p-5 sm:p-6 shadow-xs space-y-3">
            <div className="flex items-center gap-2 text-sm sm:text-base font-bold text-[#06394d] dark:text-white">
              <Table2 className="h-4 w-4 text-[#128ab6] dark:text-sky-300" />
              <span>{activeLesson.comparisonTitle}</span>
            </div>

            <div className="overflow-x-auto rounded-xl border border-[#E2EAF2] dark:border-slate-800">
              <table className="w-full text-left border-collapse text-xs sm:text-[13px]">
                <thead>
                  <tr className="bg-[#06394d] text-white dark:bg-slate-900">
                    {activeLesson.comparisonHeaders.map((header) => (
                      <th
                        key={header}
                        className="px-3.5 py-2.5 font-bold whitespace-nowrap"
                      >
                        {header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2EAF2] dark:divide-slate-800">
                  {activeLesson.comparisonRows.map((row) => (
                    <tr
                      key={row.criterion}
                      className="bg-white dark:bg-[#132030] odd:bg-[#F8FAFC] dark:odd:bg-slate-900/40"
                    >
                      <td className="px-3.5 py-2.5 font-bold text-[#06394d] dark:text-sky-200 align-top whitespace-nowrap">
                        {row.criterion}
                      </td>
                      <td className="px-3.5 py-2.5 text-stone-700 dark:text-slate-300 align-top leading-relaxed">
                        {row.colA}
                      </td>
                      <td className="px-3.5 py-2.5 text-stone-700 dark:text-slate-300 align-top leading-relaxed">
                        {row.colB}
                      </td>
                      {row.colC && (
                        <td className="px-3.5 py-2.5 text-stone-700 dark:text-slate-300 align-top leading-relaxed">
                          {row.colC}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* 5. Linked Live Syntax Tree Examples */}
          {currentLinkedTree && (
            <section className="rounded-2xl border border-[#DCE5EE] dark:border-slate-700 bg-white dark:bg-[#132030] p-5 sm:p-6 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h4 className="text-sm sm:text-base font-bold text-[#06394d] dark:text-white">
                    គំនូសតាងមែកធាងគំរូផ្ទាល់ក្នុងមេរៀន ({activeLinkedTrees.length} ល្បះ)
                  </h4>
                  <p className="text-xs text-[#707a90] dark:text-slate-400">
                    ចុចជ្រើសល្បះដើម្បីប្តូរទស្សនៈរវាង «មែកធាង» និង «ប្រអប់»
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenTreeInLibrary(currentLinkedTree.id)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE5EE] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800 hover:border-[#128ab6] px-3 py-1.5 text-xs font-bold text-[#06394d] dark:text-sky-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>បើកក្នុងកម្រង {SYNTAX_TREE_COMPENDIUM.length} គំរូ</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* Linked tree selector strip */}
              <div className="flex flex-wrap items-center gap-1.5">
                {activeLinkedTrees.map((tree) => {
                  const active = tree.id === currentLinkedTree.id;
                  return (
                    <button
                      key={tree.id}
                      type="button"
                      onClick={() =>
                        setSelectedLinkedTreeByLesson((prev) => ({
                          ...prev,
                          [activeLesson.id]: tree.id,
                        }))
                      }
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-[#128ab6] text-white'
                          : 'bg-[#F2F6F9] dark:bg-slate-800 text-[#06394d] dark:text-slate-200 hover:bg-[#E2EAF2] dark:hover:bg-slate-700'
                      }`}
                    >
                      គំរូទី {String(tree.number).padStart(2, '0')} ·{' '}
                      {tree.pageRef}
                    </button>
                  );
                })}
              </div>

              <div className="rounded-xl border border-[#E2EAF2] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/50 p-4 space-y-1.5">
                <div className="text-xs font-bold text-[#128ab6] dark:text-sky-300">
                  {currentLinkedTree.subTopic} · {currentLinkedTree.pageRef}
                </div>
                <p className="khmer-reading-prose font-bold text-[#06394d] dark:text-white">
                  «{currentLinkedTree.sentence}»
                </p>
                <div className="text-xs font-mono font-semibold text-[#707a90] dark:text-slate-300">
                  រូបមន្ត៖ {currentLinkedTree.formula}
                </div>
              </div>

              <KhmerSyntaxTreeDiagram
                key={currentLinkedTree.id}
                sentence={currentLinkedTree.sentence}
                tree={currentLinkedTree.tree}
                defaultView={currentLinkedTree.defaultView ?? 'tree'}
              />

              <ul className="space-y-1 text-xs sm:text-[13px] text-stone-700 dark:text-slate-300">
                {currentLinkedTree.grammarNotes.map((note, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#128ab6]" />
                    <span>{note}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* 6. Quick Lesson Self-Check */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-sm sm:text-base font-bold text-[#06394d] dark:text-white">
                  លំហាត់ប្រតិបត្តិប្រចាំមេរៀន ({lessonInlineQuestions.length} សំណួរ)
                </h4>
                <p className="text-xs text-[#707a90] dark:text-slate-400">
                  ជ្រើសចម្លើយត្រឹមត្រូវ ដើម្បីមើលការពន្យល់វេយ្យាករណ៍ភ្លាមៗ
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setQuizFilter('all');
                  setActiveTab('quiz');
                }}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#128ab6] dark:text-sky-300 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>ធ្វើតេស្តសរុបទាំង ១២ សំណួរ</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>
            {renderQuizCardList(lessonInlineQuestions)}
          </section>
        </div>
      ) : (
        /* FULL PRACTICE QUIZ TAB */
        <div className="space-y-4">
          <section className="rounded-2xl border border-[#DCE5EE] dark:border-slate-700 bg-white dark:bg-[#132030] p-4 sm:p-5 shadow-xs flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: 'ទាំងអស់ (១២)' },
                  { id: 'preposition', label: 'ធ្នាក់ (៤)' },
                  { id: 'conjunction', label: 'ឈ្នាប់ឃ្លា (៤)' },
                  { id: 'compound', label: 'ល្បះក្រង (៤)' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setQuizFilter(f.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    quizFilter === f.id
                      ? 'bg-[#06394d] text-white dark:bg-[#128ab6]'
                      : 'bg-[#F2F6F9] dark:bg-slate-800 text-[#06394d] dark:text-slate-200 hover:bg-[#E2EAF2] dark:hover:bg-slate-700'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3">
              <div className="text-xs font-medium text-[#707a90] dark:text-slate-300 tabular-nums">
                បានឆ្លើយ {totalAnsweredAll}/{GRAMMAR_PRACTICE_QUIZ.length} ·
                ត្រូវ{' '}
                <span className="font-mono font-bold text-emerald-700 dark:text-emerald-300">
                  {totalCorrectAll}
                </span>
              </div>
              {totalAnsweredAll > 0 && (
                <button
                  type="button"
                  onClick={() => setAnswers({})}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#DCE5EE] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800 px-2.5 py-1.5 text-xs font-bold text-[#06394d] dark:text-slate-200 hover:bg-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>ធ្វើឡើងវិញ</span>
                </button>
              )}
            </div>
          </section>

          {renderQuizCardList(filteredQuizQuestions)}
        </div>
      )}
    </div>
  );
}
