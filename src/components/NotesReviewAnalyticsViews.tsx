import {
  BarChart3,
  BookMarked,
  CheckCircle2,
  Eye,
  Plus,
  RefreshCw,
  Trash2,
  XCircle,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { ALL_DICTATION_EXAMS } from '../data/dictationExams';
import {
  CANONICAL_ESSAY_GROUPS,
  getCanonicalEssayGroup,
  getCanonicalGroupLabel,
  getEssayClassificationLabel,
} from '../data/essayClassification';
import { ALL_ESSAYS } from '../data/essays100';
import { ALL_GRADE_1_TO_12_LESSONS } from '../data/khmerTextbooks1to12';
import { getExamPaper } from '../data/examEngine';
import { KHMER_CATEGORY_OPTIONS, SUBJECT_MAP } from '../data/subjects';
import type {
  ExamAttempt,
  KhmerEducationTier,
  KhmerNoteCategory,
  StudyNote,
  SubjectId,
} from '../types';

const CATEGORY_LABEL_MAP = Object.fromEntries(
  KHMER_CATEGORY_OPTIONS.map((c) => [c.id, c.label])
) as Record<KhmerNoteCategory, string>;

const CATEGORY_COLOR_MAP: Record<string, string> = {
  reading: 'text-rose-700 dark:text-rose-300',
  essay: 'text-indigo-700 dark:text-indigo-300',
  dictation: 'text-amber-800 dark:text-amber-300',
  khmer: 'text-emerald-700 dark:text-emerald-300',
};

// ==========================================
// 1. KHMER NOTES VIEW
// ==========================================
interface NotesViewProps {
  notes: StudyNote[];
  onAddNote: (
    subjectId: SubjectId | KhmerNoteCategory,
    title: string,
    content: string
  ) => void;
  onDeleteNote: (id: string) => void;
}

export function NotesView({ notes, onAddNote, onDeleteNote }: NotesViewProps) {
  const [filterCat, setFilterCat] = useState<'all' | KhmerNoteCategory>('all');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<KhmerNoteCategory>('reading');
  const [content, setContent] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    onAddNote(category, title.trim(), content.trim());
    setTitle('');
    setContent('');
  };

  const filtered = notes.filter((n) =>
    filterCat === 'all' ? true : n.subjectId === filterCat
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Create Note Form */}
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-5 rounded-[22px] border border-[#E3D7C4] dark:border-slate-700/80 bg-white dark:bg-[#18202F] p-6 shadow-xs space-y-4"
      >
        <h2 className="text-lg font-bold text-stone-900 dark:text-white">
          បន្ថែមកំណត់ត្រា និងពាក្យគន្លឹះភាសាខ្មែរ
        </h2>

        <div>
          <label className="block text-xs font-bold text-stone-700 dark:text-slate-300 mb-1.5">
            ផ្នែកសិក្សា
          </label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as KhmerNoteCategory)}
            className="w-full rounded-xl border border-[#DFD2BE] dark:border-slate-700 bg-[#FAF5EC] dark:bg-slate-900 px-3 py-2.5 text-sm text-stone-900 dark:text-white focus:border-sky-600 focus:outline-none"
          >
            {KHMER_CATEGORY_OPTIONS.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-bold text-stone-700 dark:text-slate-300 mb-1.5">
            ចំណងជើងកំណត់ត្រា
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="ឧ. ក្បួនកំណាព្យបទកាកគតិ ឬ ពាក្យគន្លឹះអំណាន..."
            className="w-full rounded-xl border border-[#DFD2BE] dark:border-slate-700 bg-[#FAF5EC] dark:bg-slate-900 px-3.5 py-2.5 text-sm text-stone-900 dark:text-white placeholder:text-stone-400 focus:border-sky-600 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-stone-700 dark:text-slate-300 mb-1.5">
            ខ្លឹមសារសង្ខេប
          </label>
          <textarea
            rows={5}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="កត់ត្រាពាក្យពន្យល់ ច្បាប់អក្ខរាវិរុទ្ធ គម្រោងតែងសេចក្តី ឬគំនិតអប់រំ..."
            className="khmer-notebook-textarea w-full rounded-xl border border-[#DFD2BE] dark:border-slate-700 bg-[#FFFCF5] dark:bg-slate-900 px-3.5 py-2.5 text-sm text-stone-900 dark:text-white placeholder:text-stone-400 focus:border-sky-600 focus:outline-none"
          />
        </div>

        <button
          type="submit"
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-sky-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-sky-800 transition-colors cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          រក្សាទុកកំណត់ត្រា
        </button>
      </form>

      {/* Notes List */}
      <div className="lg:col-span-7 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-[#E3D7C4] dark:border-slate-700/80 bg-white dark:bg-[#18202F] px-5 py-4 shadow-xs">
          <span className="text-sm font-bold text-stone-900 dark:text-white tabular-nums">
            កំណត់ត្រាសរុប ({filtered.length})
          </span>
          <select
            value={filterCat}
            onChange={(e) =>
              setFilterCat(e.target.value as 'all' | KhmerNoteCategory)
            }
            className="rounded-xl border border-[#DFD2BE] dark:border-slate-700 bg-[#FAF5EC] dark:bg-slate-900 px-3 py-1.5 text-xs font-bold text-stone-900 dark:text-white"
          >
            <option value="all">គ្រប់ផ្នែកអក្សរសាស្ត្រខ្មែរ</option>
            {KHMER_CATEGORY_OPTIONS.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-[22px] border border-[#E3D7C4] dark:border-slate-700/80 bg-white dark:bg-[#18202F] p-10 text-center shadow-xs">
            <BookMarked className="mx-auto h-8 w-8 text-amber-600/60 dark:text-amber-400/50" />
            <p className="mt-3 text-sm font-medium text-stone-600 dark:text-slate-300">
              មិនទាន់មានកំណត់ត្រាទេ — អ្នកអាចបន្ថែមកំណត់ត្រាថ្មី ឬរក្សាទុកពីសៀវភៅអំណាន តែងសេចក្តី និងសរសេរតាមអាន។
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((note) => {
              const catLabel =
                CATEGORY_LABEL_MAP[note.subjectId as KhmerNoteCategory] ??
                SUBJECT_MAP[note.subjectId as SubjectId]?.nameKm ??
                'ភាសាខ្មែរ';
              const catColor =
                CATEGORY_COLOR_MAP[note.subjectId] ??
                'text-indigo-700 dark:text-amber-300';
              return (
                <article
                  key={note.id}
                  className="rounded-[20px] border border-[#E3D7C4] dark:border-slate-700/80 bg-white dark:bg-[#18202F] p-5 shadow-xs"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-xs text-stone-500 dark:text-slate-400">
                        <span className={`font-bold ${catColor}`}>
                          {catLabel}
                        </span>
                        <span aria-hidden="true"> · </span>
                        <span className="tabular-nums">
                          {new Date(note.updatedAt).toLocaleDateString('km-KH')}
                        </span>
                      </div>
                      <h3 className="mt-1 text-base font-bold text-stone-900 dark:text-white">
                        {note.title}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteNote(note.id)}
                      aria-label="លុបកំណត់ត្រា"
                      className="rounded-lg p-1.5 text-stone-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <p className="khmer-notebook-paper mt-2.5 whitespace-pre-line text-sm sm:text-[15px] text-stone-800 dark:text-slate-200 bg-[#FFFCF5] dark:bg-slate-900/50 rounded-xl p-4 border border-[#EFE6D6] dark:border-slate-800">
                    {note.content}
                  </p>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

// ==========================================
// 2. KHMER REVIEW MISTAKES VIEW
// ==========================================
interface ReviewViewProps {
  attempts: Record<string, ExamAttempt>;
  onNavigateToExams: () => void;
}

export function ReviewView({ attempts, onNavigateToExams }: ReviewViewProps) {
  const [onlyWrong, setOnlyWrong] = useState(true);

  const khmerAttempts = useMemo(
    () => Object.values(attempts).filter((a) => a.subjectId === 'khmer'),
    [attempts]
  );

  const reviewItems = useMemo(() => {
    const items: Array<{
      attempt: ExamAttempt;
      questionText: string;
      userAnswerText: string;
      correctAnswerText: string;
      isCorrect: boolean;
      explanationSteps: string[];
      keyRule: string;
      topic: string;
    }> = [];

    for (const attempt of khmerAttempts) {
      const paper = getExamPaper('khmer', attempt.paperNumber);
      for (const q of paper.questions) {
        const chosen = attempt.answers[q.id];
        if (chosen === undefined) continue;
        const isCorrect = chosen === q.correctIndex;
        if (onlyWrong && isCorrect) continue;
        items.push({
          attempt,
          questionText: q.question,
          userAnswerText: q.options[chosen] ?? '',
          correctAnswerText: q.options[q.correctIndex] ?? '',
          isCorrect,
          explanationSteps: q.explanationSteps,
          keyRule: q.keyRule,
          topic: q.topic,
        });
      }
    }
    return items;
  }, [khmerAttempts, onlyWrong]);

  const attemptCount = khmerAttempts.length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-[22px] border border-[#E3D7C4] dark:border-slate-700/80 bg-white dark:bg-[#18202F] p-5 sm:p-6 shadow-xs">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-stone-900 dark:text-white">
            រំលឹកឡើងវិញ និងវិភាគចំណុចខ្វះខាតភាសាខ្មែរ
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-stone-600 dark:text-slate-300">
            ពិនិត្យមើលសំណួរវេយ្យាករណ៍ អក្ខរាវិរុទ្ធ និងអក្សរសិល្ប៍ដែលធ្លាប់ធ្វើខុស ព្រមទាំងអានការពន្យល់លម្អិត។
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-xl bg-[#F5EFE4] dark:bg-slate-900 p-1 border border-[#E3D7C4] dark:border-slate-700">
          <button
            type="button"
            onClick={() => setOnlyWrong(true)}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              onlyWrong
                ? 'bg-rose-700 text-white shadow-xs dark:bg-rose-500'
                : 'text-stone-700 dark:text-slate-300'
            }`}
          >
            តែសំណួរធ្វើខុស
          </button>
          <button
            type="button"
            onClick={() => setOnlyWrong(false)}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              !onlyWrong
                ? 'bg-amber-700 text-white shadow-xs dark:bg-amber-500 dark:text-stone-950'
                : 'text-stone-700 dark:text-slate-300'
            }`}
          >
            សំណួរបានធ្វើទាំងអស់
          </button>
        </div>
      </div>

      {attemptCount === 0 ? (
        <div className="rounded-[22px] border border-[#E3D7C4] dark:border-slate-700/80 bg-white dark:bg-[#18202F] p-12 text-center shadow-xs">
          <RefreshCw className="mx-auto h-8 w-8 text-amber-600/70 dark:text-amber-400/60" />
          <h3 className="mt-3 text-base font-bold text-stone-900 dark:text-white">
            មិនទាន់មានប្រវត្តិធ្វើវិញ្ញាសាភាសាខ្មែរនៅឡើយទេ
          </h3>
          <p className="mt-1 text-sm text-stone-600 dark:text-slate-300">
            សូមចូលទៅធ្វើវិញ្ញាសាភាសាខ្មែរសាកល្បងជាមុនសិន ដើម្បីប្រមូលសំណួរមករំលឹកឡើងវិញនៅទីនេះ។
          </p>
          <button
            type="button"
            onClick={onNavigateToExams}
            className="mt-4 rounded-xl bg-emerald-700 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-800 cursor-pointer"
          >
            ចូលទៅធ្វើវិញ្ញាសាភាសាខ្មែរ
          </button>
        </div>
      ) : reviewItems.length === 0 ? (
        <div className="rounded-[22px] border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/75 dark:bg-emerald-950/25 p-10 text-center shadow-xs">
          <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-600" />
          <p className="mt-3 text-sm font-bold text-emerald-900 dark:text-emerald-200">
            អបអរសាទរ! អ្នកមិនមានចំណុចខុសក្នុងវិញ្ញាសាភាសាខ្មែរដែលបានធ្វើរួចនោះទេ។
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {reviewItems.map((item, idx) => (
            <article
              key={`${item.attempt.examId}-${idx}`}
              className="rounded-[20px] border border-[#E3D7C4] dark:border-slate-700/80 bg-white dark:bg-[#18202F] p-5 sm:p-6 space-y-3 shadow-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500 dark:text-slate-400">
                <span>
                  <strong className="text-indigo-700 dark:text-amber-300">
                    ភាសាខ្មែរ
                  </strong>
                  <span aria-hidden="true"> · </span>
                  <span>វិញ្ញាសាទី {item.attempt.paperNumber}</span>
                  <span aria-hidden="true"> · </span>
                  <span className="font-semibold">{item.topic}</span>
                </span>
                <span
                  className={`inline-flex items-center gap-1 font-bold ${
                    item.isCorrect
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-rose-700 dark:text-rose-400'
                  }`}
                >
                  {item.isCorrect ? (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  ) : (
                    <XCircle className="h-3.5 w-3.5" />
                  )}
                  {item.isCorrect ? 'ត្រឹមត្រូវ' : 'ចម្លើយខុស'}
                </span>
              </div>

              <h3 className="text-base font-bold text-stone-900 dark:text-white">
                {item.questionText}
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl bg-rose-50/75 dark:bg-rose-950/30 p-3 border border-rose-200 dark:border-rose-800/60">
                  <span className="font-bold text-rose-700 dark:text-rose-300">
                    ចម្លើយដែលអ្នកបានជ្រើស៖{' '}
                  </span>
                  <span className="font-semibold text-stone-900 dark:text-white">
                    {item.userAnswerText}
                  </span>
                </div>
                <div className="rounded-xl bg-emerald-50/75 dark:bg-emerald-950/30 p-3 border border-emerald-200 dark:border-emerald-800/60">
                  <span className="font-bold text-emerald-700 dark:text-emerald-300">
                    ចម្លើយត្រឹមត្រូវ៖{' '}
                  </span>
                  <span className="font-semibold text-emerald-950 dark:text-emerald-100">
                    {item.correctAnswerText}
                  </span>
                </div>
              </div>

              <div className="rounded-xl bg-[#FAF5EC] dark:bg-slate-900/60 p-4 text-sm text-stone-800 dark:text-slate-200 space-y-1 border border-[#E6DBC8] dark:border-slate-800">
                {item.explanationSteps.map((s, i) => (
                  <p key={i}>
                    {i + 1}. {s}
                  </p>
                ))}
                <p className="pt-2 text-xs font-bold text-amber-900 dark:text-amber-300">
                  ច្បាប់គោល៖ {item.keyRule}
                </p>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

// ==========================================
// 3. KHMER LITERATURE LIBRARY ANALYTICS VIEW
// ==========================================
interface AnalyticsViewProps {
  attempts: Record<string, ExamAttempt>;
  practicedEssayIds: number[];
  completedDictationIds: string[];
  readLessonIds: string[];
  studySeconds: number;
  articleReadCounts?: Record<string, number>;
}

const TIER_BREAKDOWN: Array<{ tier: KhmerEducationTier; label: string; barColor: string }> = [
  { tier: 'បឋមសិក្សា', label: 'បឋមសិក្សា (ថ្នាក់ទី១–៦)', barColor: 'bg-rose-600 dark:bg-rose-400' },
  { tier: 'អនុវិទ្យាល័យ', label: 'អនុវិទ្យាល័យ (ថ្នាក់ទី៧–៩)', barColor: 'bg-indigo-600 dark:bg-indigo-400' },
  { tier: 'វិទ្យាល័យ', label: 'វិទ្យាល័យ (ថ្នាក់ទី១០–១២)', barColor: 'bg-amber-600 dark:bg-amber-400' },
];

const ESSAY_GROUP_ORDER = CANONICAL_ESSAY_GROUPS;

export function AnalyticsView({
  attempts,
  practicedEssayIds,
  completedDictationIds,
  readLessonIds,
  studySeconds,
  articleReadCounts = {},
}: AnalyticsViewProps) {
  const khmerAttempts = Object.values(attempts).filter(
    (a) => a.subjectId === 'khmer'
  );
  const avgExamPct =
    khmerAttempts.length > 0
      ? Math.round(
          khmerAttempts.reduce((sum, a) => sum + a.percentage, 0) /
            khmerAttempts.length
        )
      : 0;

  const totalArticleReads = useMemo(
    () =>
      Object.values(articleReadCounts).reduce(
        (sum, count) => sum + (Number.isFinite(count) ? count : 0),
        0
      ),
    [articleReadCounts]
  );

  const topReadArticles = useMemo(() => {
    const items: Array<{
      id: string;
      categoryLabel: string;
      title: string;
      reads: number;
    }> = [];

    for (const lesson of ALL_GRADE_1_TO_12_LESSONS) {
      const reads = articleReadCounts[`lesson_${lesson.id}`] ?? 0;
      if (reads > 0) {
        items.push({
          id: `lesson_${lesson.id}`,
          categoryLabel: lesson.gradeLabel,
          title: lesson.title,
          reads,
        });
      }
    }
    for (const essay of ALL_ESSAYS) {
      const reads = articleReadCounts[`essay_${essay.id}`] ?? 0;
      if (reads > 0) {
        items.push({
          id: `essay_${essay.id}`,
          categoryLabel: `តែងសេចក្តី · ${getEssayClassificationLabel(essay)}`,
          title: `ប្រធានទី ${String(essay.id).padStart(3, '0')} · ${essay.prompt}`,
          reads,
        });
      }
    }
    for (const dict of ALL_DICTATION_EXAMS) {
      const reads = articleReadCounts[`dictation_${dict.id}`] ?? 0;
      if (reads > 0) {
        items.push({
          id: `dictation_${dict.id}`,
          categoryLabel: 'សរសេរតាមអាន',
          title: dict.title,
          reads,
        });
      }
    }

    return items.sort((a, b) => b.reads - a.reads).slice(0, 8);
  }, [articleReadCounts]);

  const pillarRows = [
    {
      title: 'សៀវភៅភាសាខ្មែរ (ទី១–១២)',
      sub: 'មេរៀនអក្ខរក្រម វេយ្យាករណ៍ និងអំណានគ្រប់កម្រិត',
      done: readLessonIds.length,
      total: ALL_GRADE_1_TO_12_LESSONS.length,
      metric: 'បានអាន',
      barColor: 'bg-rose-600 dark:bg-rose-400',
    },
    {
      title: 'តែងសេចក្តី (ទី៧–១២)',
      sub: '១-បែបពន្យល់ · ២-បែបពិភាក្សា · ៣-បែបប្រៀបធៀប (និង ពិពណ៌នា · សំបុត្រ)',
      done: practicedEssayIds.length,
      total: ALL_ESSAYS.length,
      metric: 'បានអនុវត្ត',
      barColor: 'bg-indigo-600 dark:bg-indigo-400',
    },
    {
      title: 'សរសេរតាមអាន',
      sub: 'កែអក្ខរាវិរុទ្ធ ពន្យល់ពាក្យ និងវេយ្យាករណ៍',
      done: completedDictationIds.length,
      total: ALL_DICTATION_EXAMS.length,
      metric: 'បានហាត់',
      barColor: 'bg-amber-600 dark:bg-amber-400',
    },
    {
      title: 'វិញ្ញាសាភាសាខ្មែរ',
      sub: `ពិន្ទុមធ្យម៖ ${khmerAttempts.length > 0 ? `${avgExamPct}%` : '—'}`,
      done: khmerAttempts.length,
      total: 30,
      metric: 'បានធ្វើ',
      barColor: 'bg-emerald-600 dark:bg-emerald-400',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="rounded-[22px] border border-[#E3D7C4] dark:border-slate-700/80 bg-white dark:bg-[#18202F] p-5 sm:p-6 shadow-xs">
        <div className="flex items-center gap-2.5">
          <BarChart3 className="h-5 w-5 text-amber-700 dark:text-amber-300" />
          <h2 className="text-lg sm:text-xl font-bold text-stone-900 dark:text-white">
            ស្ថិតិវឌ្ឍនភាពបណ្ណាល័យអក្សរសាស្ត្រខ្មែរ
          </h2>
        </div>
        <p className="mt-1.5 text-xs sm:text-sm text-stone-600 dark:text-slate-300 tabular-nums">
          សៀវភៅ ទី១–១២៖{' '}
          <strong className="text-rose-700 dark:text-rose-300">
            {readLessonIds.length}/{ALL_GRADE_1_TO_12_LESSONS.length}
          </strong>{' '}
          មេរៀន · តែងសេចក្តី៖{' '}
          <strong className="text-indigo-700 dark:text-indigo-300">
            {practicedEssayIds.length}/{ALL_ESSAYS.length}
          </strong>{' '}
          · សរសេរតាមអាន៖{' '}
          <strong className="text-amber-800 dark:text-amber-300">
            {completedDictationIds.length}/{ALL_DICTATION_EXAMS.length}
          </strong>{' '}
          · ម៉ោងសិក្សាសរុប៖ {(studySeconds / 3600).toFixed(1)} ម៉ោង ·{' '}
          អ្នកចូលអានសរុប៖{' '}
          <strong className="text-emerald-700 dark:text-emerald-300">
            {totalArticleReads.toLocaleString()} នាក់
          </strong>
        </p>
      </div>

      {/* 4 Core Pillars Table (Book-Log Amber Header) */}
      <div className="rounded-[22px] border border-[#E3D7C4] dark:border-slate-700/80 bg-white dark:bg-[#18202F] overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#E3B842] dark:border-amber-700/50 bg-[#F6C453]/90 dark:bg-amber-500/20 text-xs font-bold text-stone-950 dark:text-amber-200">
              <tr>
                <th className="px-6 py-3.5">ផ្នែកស្នូលភាសាខ្មែរ</th>
                <th className="px-6 py-3.5 text-right">ចំនួនសម្រេចបាន</th>
                <th className="px-6 py-3.5 w-60">វឌ្ឍនភាព</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFE6D6] dark:divide-slate-800">
              {pillarRows.map((row) => {
                const pct = Math.round((row.done / Math.max(1, row.total)) * 100);
                return (
                  <tr
                    key={row.title}
                    className="hover:bg-[#FAF5EC] dark:hover:bg-slate-800/40"
                  >
                    <td className="px-6 py-4">
                      <div className="font-bold text-stone-900 dark:text-white">
                        {row.title}
                      </div>
                      <div className="text-xs text-stone-600 dark:text-slate-400">
                        {row.sub}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right font-mono font-bold tabular-nums text-stone-800 dark:text-slate-200">
                      {row.metric} {row.done} / {row.total}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[#F5EFE4] dark:bg-slate-800">
                          <div
                            className={`h-full rounded-full ${row.barColor}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="w-10 text-right font-mono text-xs font-bold text-stone-700 dark:text-slate-300 tabular-nums">
                          {pct}%
                        </span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Tier Breakdown + Essay Type Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-[22px] border border-[#E3D7C4] dark:border-slate-700/80 bg-white dark:bg-[#18202F] p-6 shadow-xs space-y-4">
          <h3 className="text-base font-bold text-stone-900 dark:text-white">
            វឌ្ឍនភាពសៀវភៅភាសាខ្មែរតាមកម្រិតសិក្សា (ទី១–១២)
          </h3>
          <div className="space-y-3.5">
            {TIER_BREAKDOWN.map((tb) => {
              const tierLessons = ALL_GRADE_1_TO_12_LESSONS.filter(
                (l) => l.tier === tb.tier
              );
              const readCount = tierLessons.filter((l) =>
                readLessonIds.includes(l.id)
              ).length;
              const pct = Math.round(
                (readCount / Math.max(1, tierLessons.length)) * 100
              );
              return (
                <div key={tb.tier} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-stone-800 dark:text-white">
                      {tb.label}
                    </span>
                    <span className="font-mono font-semibold tabular-nums text-stone-600 dark:text-slate-300">
                      {readCount}/{tierLessons.length} មេរៀន ({pct}%)
                    </span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-[#F5EFE4] dark:bg-slate-800">
                    <div
                      className={`h-full rounded-full ${tb.barColor}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-[22px] border border-[#E3D7C4] dark:border-slate-700/80 bg-white dark:bg-[#18202F] p-6 shadow-xs space-y-4">
          <h3 className="text-base font-bold text-stone-900 dark:text-white">
            វឌ្ឍនភាពតែងសេចក្តីតាមប្រភេទប្រធាន
          </h3>
          <div className="space-y-3">
            {ESSAY_GROUP_ORDER.map((egroup) => {
              const pool = ALL_ESSAYS.filter(
                (e) => getCanonicalEssayGroup(e.essayType) === egroup
              );
              const done = pool.filter((e) =>
                practicedEssayIds.includes(e.id)
              ).length;
              const pct = Math.round((done / Math.max(1, pool.length)) * 100);
              return (
                <div key={egroup} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-stone-800 dark:text-white">
                      {getCanonicalGroupLabel(egroup, true)}
                    </span>
                    <span className="font-mono font-semibold tabular-nums text-stone-600 dark:text-slate-300">
                      {done}/{pool.length} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-[#F5EFE4] dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-indigo-600 dark:bg-indigo-400"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Top Read Articles Across Library */}
      <section className="rounded-[22px] border border-[#E3D7C4] dark:border-slate-700/80 bg-white dark:bg-[#18202F] p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Eye className="h-5 w-5 text-amber-700 dark:text-amber-300" />
            <h3 className="text-base font-bold text-stone-900 dark:text-white">
              អត្ថបទដែលមានអ្នកចូលអានច្រើនជាងគេ
            </h3>
          </div>
          <span className="font-mono text-xs font-bold text-amber-800 dark:text-amber-300 tabular-nums">
            ចូលអានសរុប {totalArticleReads.toLocaleString()} នាក់
          </span>
        </div>

        {topReadArticles.length === 0 ? (
          <p className="text-xs sm:text-sm text-stone-500 dark:text-slate-400">
            មិនទាន់មានទិន្នន័យអ្នកចូលអាននៅឡើយទេ — ចំនួនអ្នកចូលអាននឹងកើនឡើងដោយស្វ័យប្រវត្តិពេលបើកអានមេរៀន តែងសេចក្តី ឬសរសេរតាមអាន។
          </p>
        ) : (
          <div className="divide-y divide-[#EFE6D6] dark:divide-slate-800">
            {topReadArticles.map((item, idx) => (
              <div
                key={item.id}
                className="py-3 flex items-center justify-between gap-4"
              >
                <div className="min-w-0 flex items-center gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#FAF5EC] dark:bg-slate-800 border border-[#E3D7C4] dark:border-slate-700 font-mono text-xs font-bold text-amber-800 dark:text-amber-300 tabular-nums">
                    {idx + 1}
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-stone-900 dark:text-white truncate">
                      {item.title}
                    </div>
                    <div className="text-xs text-stone-500 dark:text-slate-400 truncate">
                      {item.categoryLabel}
                    </div>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800/50 px-3 py-1 font-mono text-xs font-bold text-amber-900 dark:text-amber-300 tabular-nums shrink-0">
                  <Eye className="h-3.5 w-3.5" />
                  {item.reads} នាក់
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
