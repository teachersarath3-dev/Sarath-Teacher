import {
  ArrowLeft,
  BookmarkPlus,
  CheckCircle2,
  Clock,
  Eye,
  FileCheck2,
  RotateCcw,
  Search,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { getAllExamPapersForSubject, getExamPaper } from '../data/examEngine';
import { SUBJECT_MAP } from '../data/subjects';
import type {
  DifficultyTier,
  ExamAttempt,
  ExamPaper,
  ExamQuestion,
  KhmerNoteCategory,
  SubjectId,
} from '../types';

interface SubjectsExamsViewProps {
  attempts: Record<string, ExamAttempt>;
  onSaveAttempt: (attempt: ExamAttempt) => void;
  onSaveNoteFromQuestion: (
    subjectId: SubjectId | KhmerNoteCategory,
    title: string,
    content: string
  ) => void;
  initialPaperNumber?: number | null;
}

export default function SubjectsExamsView({
  attempts,
  onSaveAttempt,
  onSaveNoteFromQuestion,
  initialPaperNumber = null,
}: SubjectsExamsViewProps) {
  const khmerSubject = SUBJECT_MAP.khmer;
  const papersForKhmer = useMemo(
    () => getAllExamPapersForSubject('khmer'),
    []
  );

  const [activePaperNumber, setActivePaperNumber] = useState<number | null>(
    initialPaperNumber
  );
  const [difficultyFilter, setDifficultyFilter] = useState<'all' | DifficultyTier>(
    'all'
  );
  const [paperSearch, setPaperSearch] = useState('');

  // Exam runner state
  const [runnerMode, setRunnerMode] = useState<'take' | 'solutions'>('take');
  const [answers, setAnswers] = useState<Record<string, number>>(() => {
    if (initialPaperNumber) {
      const p = getExamPaper('khmer', initialPaperNumber);
      return attempts[p.id]?.answers ?? {};
    }
    return {};
  });
  const [submitted, setSubmitted] = useState<boolean>(() => {
    if (initialPaperNumber) {
      const p = getExamPaper('khmer', initialPaperNumber);
      return Boolean(attempts[p.id]);
    }
    return false;
  });
  const [secondsLeft, setSecondsLeft] = useState<number>(
    khmerSubject.examDurationMinutes * 60
  );
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [savedNoticeId, setSavedNoticeId] = useState<string | null>(null);

  const activePaper: ExamPaper | null = useMemo(() => {
    if (!activePaperNumber) return null;
    return getExamPaper('khmer', activePaperNumber);
  }, [activePaperNumber]);

  const filteredPapers = useMemo(() => {
    return papersForKhmer.filter((p) => {
      if (difficultyFilter !== 'all' && p.difficulty !== difficultyFilter) {
        return false;
      }
      if (paperSearch.trim()) {
        const q = paperSearch.trim().toLowerCase();
        return (
          p.title.toLowerCase().includes(q) ||
          p.focusTopic.toLowerCase().includes(q) ||
          String(p.paperNumber).includes(q)
        );
      }
      return true;
    });
  }, [papersForKhmer, difficultyFilter, paperSearch]);

  useEffect(() => {
    if (!activePaper || runnerMode !== 'take' || submitted) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activePaper, runnerMode, submitted]);

  const openPaper = (paper: ExamPaper, mode: 'take' | 'solutions') => {
    const existing = attempts[paper.id];
    setActivePaperNumber(paper.paperNumber);
    setRunnerMode(mode);
    if (mode === 'take' && existing) {
      setAnswers(existing.answers);
      setSubmitted(true);
      setSecondsLeft(paper.durationMinutes * 60);
      setElapsedSeconds(existing.timeSpentSeconds);
    } else {
      setAnswers({});
      setSubmitted(false);
      setSecondsLeft(paper.durationMinutes * 60);
      setElapsedSeconds(0);
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleRetake = () => {
    if (!activePaper) return;
    setAnswers({});
    setSubmitted(false);
    setRunnerMode('take');
    setSecondsLeft(activePaper.durationMinutes * 60);
    setElapsedSeconds(0);
  };

  const handleSubmitExam = () => {
    if (!activePaper) return;
    let earned = 0;
    for (const q of activePaper.questions) {
      if (answers[q.id] === q.correctIndex) {
        earned += q.points;
      }
    }
    const percentage = Math.round((earned / activePaper.totalPoints) * 100);
    onSaveAttempt({
      examId: activePaper.id,
      subjectId: 'khmer',
      paperNumber: activePaper.paperNumber,
      score: earned,
      totalPoints: activePaper.totalPoints,
      percentage,
      answers,
      completedAt: new Date().toISOString(),
      timeSpentSeconds: Math.max(15, elapsedSeconds),
    });
    setSubmitted(true);
  };

  const handleSaveQuestionNote = (q: ExamQuestion) => {
    if (!activePaper) return;
    const content = [
      `សំណួរ៖ ${q.question}`,
      `ចម្លើយត្រឹមត្រូវ៖ ${q.options[q.correctIndex]}`,
      '',
      'ការពន្យល់លម្អិត៖',
      ...q.explanationSteps.map((s, idx) => `${idx + 1}. ${s}`),
      '',
      `ច្បាប់គោល៖ ${q.keyRule}`,
    ].join('\n');
    onSaveNoteFromQuestion(
      'khmer',
      `${q.topic} — វិញ្ញាសាទី ${activePaper.paperNumber}`,
      content
    );
    setSavedNoticeId(q.id);
    window.setTimeout(() => setSavedNoticeId(null), 2000);
  };

  // ============================================
  // ACTIVE KHMER EXAM PAPER / EXPLANATION VIEW
  // ============================================
  if (activePaper) {
    const answeredCount = Object.keys(answers).length;
    const totalQ = activePaper.questions.length;
    const currentScore = activePaper.questions.reduce(
      (sum, q) => sum + (answers[q.id] === q.correctIndex ? q.points : 0),
      0
    );
    const currentPct = Math.round((currentScore / activePaper.totalPoints) * 100);
    const minsLeft = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
    const secsLeft = String(secondsLeft % 60).padStart(2, '0');

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-[22px] bg-white dark:bg-[#18202F] p-5 border border-[#E3D7C4] dark:border-slate-700/80 shadow-xs">
          <div className="flex items-start gap-3">
            <button
              type="button"
              onClick={() => setActivePaperNumber(null)}
              className="mt-0.5 inline-flex items-center gap-1.5 rounded-xl border border-[#DFD2BE] dark:border-slate-700 bg-[#FAF5EC] dark:bg-slate-800 px-3 py-2 text-xs font-bold text-stone-700 dark:text-slate-200 hover:bg-amber-50 dark:hover:bg-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              ត្រឡប់ក្រោយ
            </button>
            <div>
              <h2 className="text-lg font-bold text-stone-900 dark:text-white">
                {activePaper.title}
              </h2>
              <p className="mt-0.5 text-xs text-stone-600 dark:text-slate-300">
                <span className="font-bold text-emerald-700 dark:text-emerald-300">
                  {khmerSubject.nameKm}
                </span>{' '}
                · កម្រិត៖ {activePaper.difficulty} · ពិន្ទុសរុប {activePaper.totalPoints} · រយៈពេល {activePaper.durationMinutes} នាទី
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 rounded-xl bg-[#F5EFE4] dark:bg-slate-900 p-1 border border-[#E3D7C4] dark:border-slate-700">
              <button
                type="button"
                onClick={() => setRunnerMode('take')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  runnerMode === 'take'
                    ? 'bg-emerald-700 text-white shadow-xs dark:bg-emerald-500 dark:text-stone-950'
                    : 'text-stone-700 dark:text-slate-300'
                }`}
              >
                <FileCheck2 className="h-3.5 w-3.5" />
                ធ្វើតេស្តសាកល្បង
              </button>
              <button
                type="button"
                onClick={() => setRunnerMode('solutions')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  runnerMode === 'solutions'
                    ? 'bg-amber-700 text-white shadow-xs dark:bg-amber-500 dark:text-stone-950'
                    : 'text-stone-700 dark:text-slate-300'
                }`}
              >
                <Eye className="h-3.5 w-3.5" />
                មើលចម្លើយ និងការពន្យល់លម្អិត
              </button>
            </div>

            {runnerMode === 'take' && !submitted && (
              <div className="inline-flex items-center gap-1.5 rounded-xl bg-amber-100 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-700 px-3 py-2 font-mono text-xs font-bold text-amber-900 dark:text-amber-300 tabular-nums">
                <Clock className="h-3.5 w-3.5" />
                {minsLeft}:{secsLeft}
              </div>
            )}
          </div>
        </div>

        {/* Result Summary Banner */}
        {runnerMode === 'take' && submitted && (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-emerald-700 to-teal-700 p-6 text-white shadow-md">
            <div>
              <div className="text-xs font-medium text-emerald-100">
                លទ្ធផលនៃការធ្វើតេស្តរបស់អ្នក
              </div>
              <div className="mt-1 text-2xl font-bold tabular-nums">
                {currentScore} / {activePaper.totalPoints} ពិន្ទុ ({currentPct}%)
              </div>
              <div className="mt-1 text-xs text-emerald-50">
                {currentPct >= 80
                  ? 'ល្អប្រសើរណាស់! អ្នកមានមូលដ្ឋានគ្រឹះភាសាខ្មែររឹងមាំសម្រាប់វិញ្ញាសានេះ។'
                  : currentPct >= 50
                  ? 'មធ្យម — សូមពិនិត្យមើលការពន្យល់លម្អិតខាងក្រោមដើម្បីបង្កើនពិន្ទុបន្ថែម។'
                  : 'ត្រូវពង្រឹងបន្ថែម — សូមអានជំហានពន្យល់លម្អិតខាងក្រោម ហើយសាកល្បងធ្វើម្តងទៀត។'}
              </div>
            </div>
            <button
              type="button"
              onClick={handleRetake}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-bold text-stone-900 hover:bg-emerald-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              ធ្វើតេស្តម្តងទៀត
            </button>
          </div>
        )}

        {/* Questions List */}
        <div className="space-y-4">
          {activePaper.questions.map((q, qIdx) => {
            const selectedOpt = answers[q.id];
            const showExplanation = runnerMode === 'solutions' || submitted;
            const isCorrect = selectedOpt === q.correctIndex;

            return (
              <article
                key={q.id}
                className="rounded-[20px] bg-white dark:bg-[#18202F] p-5 sm:p-6 border border-[#E3D7C4] dark:border-slate-700/80 shadow-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500 dark:text-slate-400">
                  <div>
                    <span className="font-bold text-indigo-700 dark:text-indigo-300">
                      សំណួរទី {qIdx + 1}
                    </span>
                    <span aria-hidden="true"> · </span>
                    <span>{q.partLabel}</span>
                    <span aria-hidden="true"> · </span>
                    <span className="font-semibold text-amber-800 dark:text-amber-300">
                      {q.topic}
                    </span>
                  </div>
                  <span className="font-mono font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
                    {q.points} ពិន្ទុ
                  </span>
                </div>

                <h3 className="mt-2.5 khmer-reading-prose font-bold text-stone-900 dark:text-white">
                  {q.question}
                </h3>

                {q.formulaHint && (
                  <p className="mt-2.5 rounded-xl bg-amber-50/90 dark:bg-amber-950/30 px-3.5 py-2 text-xs font-semibold text-amber-950 dark:text-amber-200 border border-amber-200 dark:border-amber-800/60">
                    គន្លឹះចងចាំ៖ {q.formulaHint}
                  </p>
                )}

                {/* Options */}
                <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {q.options.map((opt, optIdx) => {
                    const letter = ['ក', 'ខ', 'គ', 'ឃ'][optIdx] ?? String(optIdx + 1);
                    const isSelected = selectedOpt === optIdx;
                    const isAnswerKey = q.correctIndex === optIdx;

                    let stateStyles =
                      'border-[#DFD2BE] dark:border-slate-700 bg-[#FAF5EC]/55 dark:bg-slate-900/50 hover:bg-amber-50/70 dark:hover:bg-slate-800 text-stone-900 dark:text-slate-100';
                    if (showExplanation) {
                      if (isAnswerKey) {
                        stateStyles =
                          'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-950 dark:text-emerald-100 font-semibold';
                      } else if (isSelected && !isAnswerKey) {
                        stateStyles =
                          'border-rose-500 bg-rose-50 dark:bg-rose-950/50 text-rose-950 dark:text-rose-100';
                      }
                    } else if (isSelected) {
                      stateStyles =
                        'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-950 dark:text-indigo-100 font-semibold';
                    }

                    return (
                      <button
                        key={optIdx}
                        type="button"
                        disabled={showExplanation}
                        onClick={() =>
                          setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                        }
                        className={`flex items-start justify-between gap-3 rounded-xl border p-3.5 text-left text-sm transition-colors cursor-pointer disabled:cursor-default ${stateStyles}`}
                      >
                        <div className="flex items-start gap-2.5">
                          <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-white dark:bg-slate-800 border border-black/10 dark:border-white/10 text-xs font-bold text-stone-800 dark:text-slate-200">
                            {letter}
                          </span>
                          <span className="leading-relaxed">{opt}</span>
                        </div>

                        {showExplanation && isAnswerKey && (
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        )}
                        {showExplanation && isSelected && !isAnswerKey && (
                          <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Detailed Step-by-Step Explanation */}
                {showExplanation && (
                  <div className="mt-5 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/20 p-4 border border-emerald-200 dark:border-emerald-800/50">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs font-bold text-stone-900 dark:text-white">
                        {runnerMode === 'take' && submitted && (
                          <span
                            className={
                              isCorrect
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-rose-700 dark:text-rose-400'
                            }
                          >
                            {isCorrect ? 'ត្រឹមត្រូវ' : 'មិនត្រឹមត្រូវ'} ·{' '}
                          </span>
                        )}
                        <span className="text-emerald-900 dark:text-emerald-300">
                          ការពន្យល់ចម្លើយលម្អិត
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleSaveQuestionNote(q)}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-700 dark:text-amber-300 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <BookmarkPlus className="h-3.5 w-3.5" />
                        {savedNoticeId === q.id
                          ? 'បានរក្សាទុកក្នុងកំណត់ត្រា'
                          : 'រក្សាទុកក្នុងកំណត់ត្រា'}
                      </button>
                    </div>

                    <ol className="mt-2.5 space-y-1.5 text-sm leading-relaxed text-stone-800 dark:text-slate-200">
                      {q.explanationSteps.map((step, sIdx) => (
                        <li key={sIdx} className="flex gap-2">
                          <span className="font-mono text-xs font-bold text-emerald-700 dark:text-emerald-300 mt-1">
                            {sIdx + 1}.
                          </span>
                          <span>{step}</span>
                        </li>
                      ))}
                    </ol>

                    <p className="mt-3 pt-2.5 border-t border-emerald-200/80 dark:border-emerald-800/50 text-xs font-bold text-amber-900 dark:text-amber-300">
                      ច្បាប់គោល និងការចងចាំ៖ {q.keyRule}
                    </p>
                  </div>
                )}
              </article>
            );
          })}
        </div>

        {/* Bottom Submit Action Bar */}
        {runnerMode === 'take' && !submitted && (
          <div className="sticky bottom-4 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#FFFDF9]/95 dark:bg-[#18202F]/95 backdrop-blur px-6 py-4 border border-[#DFD2BE] dark:border-slate-700 shadow-lg">
            <div className="text-sm text-stone-700 dark:text-slate-300 tabular-nums">
              បានជ្រើសរើស{' '}
              <span className="font-bold text-stone-900 dark:text-white">
                {answeredCount} / {totalQ}
              </span>{' '}
              សំណួរ
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setRunnerMode('solutions')}
                className="rounded-xl border border-[#DFD2BE] dark:border-slate-700 bg-[#FAF5EC] dark:bg-slate-800 px-4 py-2 text-xs font-bold text-stone-800 dark:text-slate-200 hover:bg-amber-50 dark:hover:bg-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
              >
                មើលចម្លើយលម្អិត
              </button>
              <button
                type="button"
                onClick={handleSubmitExam}
                className="rounded-xl bg-emerald-700 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                បញ្ជូន និងពិនិត្យពិន្ទុ
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ============================================
  // KHMER LANGUAGE 30 EXAM PAPERS DIRECTORY
  // ============================================
  const completedInKhmer = papersForKhmer.filter((p) =>
    Boolean(attempts[p.id])
  ).length;

  return (
    <div className="space-y-6">
      <div className="rounded-[22px] border border-[#E3D7C4] dark:border-slate-700/80 bg-white dark:bg-[#18202F] p-5 sm:p-6 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-stone-900 dark:text-white">
              {khmerSubject.nameKm}{' '}
              <span className="text-sm font-medium text-stone-500 dark:text-slate-400">
                ({khmerSubject.nameEn})
              </span>
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-stone-600 dark:text-slate-300 max-w-3xl">
              {khmerSubject.description}
            </p>
            <p className="mt-2 text-xs font-bold text-emerald-800 dark:text-emerald-300 tabular-nums">
              ចំនួនសរុប ៣០ វិញ្ញាសា · បានធ្វើ {completedInKhmer}/30 · រយៈពេល {khmerSubject.examDurationMinutes} នាទី/វិញ្ញាសា · ពិន្ទុពេញ {khmerSubject.totalPoints}
            </p>
          </div>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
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
                    ? 'bg-emerald-700 text-white shadow-xs dark:bg-emerald-500 dark:text-stone-950'
                    : 'text-stone-700 dark:text-slate-300 hover:text-stone-950 dark:hover:text-white'
                }`}
              >
                {tier === 'all' ? 'ទាំង ៣០ វិញ្ញាសា' : tier}
              </button>
            )
          )}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400 dark:text-slate-400" />
          <input
            type="text"
            value={paperSearch}
            onChange={(e) => setPaperSearch(e.target.value)}
            placeholder="ស្វែងរកវិញ្ញាសា ឬប្រធានបទ..."
            className="w-full rounded-xl border border-[#DFD2BE] dark:border-slate-700 bg-white dark:bg-[#18202F] py-2 pl-9 pr-3 text-xs font-medium text-stone-900 dark:text-white placeholder:text-stone-400 dark:placeholder:text-slate-500 focus:border-emerald-600 focus:outline-none"
          />
        </div>
      </div>

      {/* 30 Khmer Exam Papers Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filteredPapers.map((paper) => {
          const attempt = attempts[paper.id];
          return (
            <div
              key={paper.id}
              className="flex flex-col justify-between rounded-[20px] border border-[#E3D7C4] dark:border-slate-700/80 bg-white dark:bg-[#18202F] p-5 hover:border-emerald-500 dark:hover:border-emerald-500 transition-colors shadow-xs"
            >
              <div>
                <div className="flex items-center justify-between text-xs text-stone-600 dark:text-slate-300">
                  <span>
                    វិញ្ញាសាទី{' '}
                    <strong className="font-mono text-emerald-700 dark:text-emerald-300">
                      {String(paper.paperNumber).padStart(2, '0')}
                    </strong>
                    <span aria-hidden="true"> · </span>
                    <span className="font-semibold">{paper.difficulty}</span>
                  </span>
                  <span className="font-mono tabular-nums text-stone-500 dark:text-slate-400">
                    {paper.questions.length} សំណួរ / {paper.totalPoints} ពិន្ទុ
                  </span>
                </div>

                <h3 className="mt-2 text-base font-bold text-stone-900 dark:text-white">
                  {paper.focusTopic}
                </h3>

                {attempt && (
                  <div className="mt-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800/50 px-3 py-1.5 text-xs font-bold text-emerald-800 dark:text-emerald-300 tabular-nums">
                    បានធ្វើរួច៖ {attempt.score}/{attempt.totalPoints} ពិន្ទុ ({attempt.percentage}%)
                  </div>
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-[#EFE6D6] dark:border-slate-800 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openPaper(paper, 'take')}
                  className="flex-1 rounded-xl bg-emerald-700 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {attempt ? 'ធ្វើម្តងទៀត' : 'ធ្វើតេស្ត'}
                </button>
                <button
                  type="button"
                  onClick={() => openPaper(paper, 'solutions')}
                  className="flex-1 rounded-xl border border-[#DFD2BE] dark:border-slate-700 bg-[#FAF5EC] dark:bg-slate-800 px-3 py-2 text-xs font-bold text-stone-800 dark:text-slate-200 hover:bg-amber-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  មើលចម្លើយលម្អិត
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
