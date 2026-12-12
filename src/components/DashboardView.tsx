import {
  ArrowRight,
  BookMarked,
  BookOpen,
  Check,
  FileCheck2,
  FileText,
  Flame,
  GitFork,
  Layers,
  Pause,
  PenLine,
  Play,
  Plus,
  RotateCcw,
  Search,
  Send,
  Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { ALL_DICTATION_EXAMS } from '../data/dictationExams';
import { ALL_ESSAYS } from '../data/essays100';
import { ALL_GRADE_1_TO_12_LESSONS } from '../data/khmerTextbooks1to12';
import { KHMER_CATEGORY_OPTIONS, SUBJECT_MAP } from '../data/subjects';
import BrandLogo from './BrandLogo';
import type {
  ExamAttempt,
  KhmerNoteCategory,
  StudyTask,
  SubjectId,
} from '../types';
import EssayTipsGuidePanel from './EssayTipsGuidePanel';
import ExpositoryEssayGuideCard from './ExpositoryEssayGuideCard';

interface DashboardViewProps {
  attempts: Record<string, ExamAttempt>;
  practicedEssayIds: number[];
  completedDictationIds: string[];
  readLessonIds: string[];
  studySeconds: number;
  onAddStudySeconds: (secs: number) => void;
  tasks: StudyTask[];
  onToggleTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
  onOpenAddTask: (defaultDay?: number) => void;
  streakDays: number;
  onNavigateTextbooks: () => void;
  onNavigateEssays: () => void;
  onNavigateDictation: () => void;
  onNavigateExams: () => void;
  onNavigateSyntax?: () => void;
  onNavigateMorphology?: () => void;
  onNavigateLiterature?: () => void;
  onNavigateAnalytics: () => void;
  onQuickAddNote: (
    subjectId: SubjectId | KhmerNoteCategory,
    title: string,
    content: string
  ) => void;
  onNavigateNotes: () => void;
  onOpenGlobalSearch?: () => void;
}

type PillarKey = 'all' | 'reading' | 'essay' | 'dictation' | 'khmer';

const DAYS_KM = [
  { short: 'អា', full: 'អាទិត្យ' },
  { short: 'ច', full: 'ចន្ទ' },
  { short: 'អ', full: 'អង្គារ' },
  { short: 'ព', full: 'ពុធ' },
  { short: 'ព្រ', full: 'ព្រហស្បតិ៍' },
  { short: 'សុ', full: 'សុក្រ' },
  { short: 'ស', full: 'សៅរ៍' },
];

const CATEGORY_MAP = Object.fromEntries(
  KHMER_CATEGORY_OPTIONS.map((c) => [c.id, c])
) as Record<KhmerNoteCategory, (typeof KHMER_CATEGORY_OPTIONS)[number]>;

const CATEGORY_COLORS: Record<string, string> = {
  reading:
    'bg-[#128ab6]/12 text-[#06394d] border-[#128ab6]/35 dark:bg-[#128ab6]/25 dark:text-sky-200 dark:border-sky-500/40',
  essay:
    'bg-[#06394d]/10 text-[#06394d] border-[#06394d]/25 dark:bg-cyan-950/60 dark:text-cyan-200 dark:border-cyan-700',
  dictation:
    'bg-[#f24570]/12 text-[#9f1239] border-[#f24570]/35 dark:bg-[#f24570]/20 dark:text-rose-200 dark:border-rose-600/40',
  khmer:
    'bg-emerald-500/12 text-emerald-900 border-emerald-500/35 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-700',
};

function buildSmoothSvgPath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const cx = (p0.x + p1.x) / 2;
    d += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
  }
  return d;
}

function MiniSparkline({
  values,
  strokeColor,
  gradientId,
}: {
  values: number[];
  strokeColor: string;
  gradientId: string;
}) {
  const w = 88;
  const h = 34;
  const pad = 3;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = Math.max(1, max - min);

  const pts = values.map((v, i) => ({
    x: pad + (i / Math.max(1, values.length - 1)) * (w - pad * 2),
    y: pad + (h - pad * 2) - ((v - min) / span) * (h - pad * 2),
  }));

  const line = buildSmoothSvgPath(pts);
  const area =
    pts.length > 0
      ? `${line} L ${pts[pts.length - 1].x} ${h} L ${pts[0].x} ${h} Z`
      : '';

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      className="h-9 w-22 shrink-0 overflow-visible"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={strokeColor} stopOpacity="0.28" />
          <stop offset="100%" stopColor={strokeColor} stopOpacity="0.02" />
        </linearGradient>
      </defs>
      {area && <path d={area} fill={`url(#${gradientId})`} />}
      {line && (
        <path
          d={line}
          fill="none"
          stroke={strokeColor}
          strokeWidth="2"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}

export default function DashboardView({
  attempts,
  practicedEssayIds,
  completedDictationIds,
  readLessonIds,
  studySeconds,
  onAddStudySeconds,
  tasks,
  onToggleTask,
  onDeleteTask,
  onOpenAddTask,
  streakDays,
  onNavigateTextbooks,
  onNavigateEssays,
  onNavigateDictation,
  onNavigateExams,
  onNavigateSyntax,
  onNavigateMorphology,
  onNavigateLiterature,
  onNavigateAnalytics,
  onQuickAddNote,
  onNavigateNotes,
  onOpenGlobalSearch,
}: DashboardViewProps) {
  const today = new Date();
  const currentDayOfWeek = today.getDay();

  const [focusPillar, setFocusPillar] = useState<PillarKey>('all');
  const [selectedDay, setSelectedDay] = useState<number | 'all'>('all');
  const [chartView, setChartView] = useState<'pillars' | 'recent'>('pillars');
  const [essayGuideMode, setEssayGuideMode] = useState<'expository' | 'tips'>(
    'tips'
  );

  // Pomodoro state
  const [mode, setMode] = useState<'focus' | 'short' | 'long'>('focus');
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);

  // Quick Note input
  const [quickNote, setQuickNote] = useState('');
  const [noteSavedMsg, setNoteSavedMsg] = useState(false);

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          return 0;
        }
        if (mode === 'focus') {
          onAddStudySeconds(1);
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [running, mode, onAddStudySeconds]);

  const switchMode = (nextMode: 'focus' | 'short' | 'long') => {
    setRunning(false);
    setMode(nextMode);
    setSecondsLeft(
      nextMode === 'focus' ? 25 * 60 : nextMode === 'short' ? 5 * 60 : 15 * 60
    );
  };

  const resetTimer = () => {
    setRunning(false);
    setSecondsLeft(
      mode === 'focus' ? 25 * 60 : mode === 'short' ? 5 * 60 : 15 * 60
    );
  };

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  const attemptList = useMemo(
    () =>
      Object.values(attempts)
        .filter((a) => a.subjectId === 'khmer')
        .sort(
          (a, b) =>
            new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime()
        ),
    [attempts]
  );

  const completedExamsCount = attemptList.length;
  const avgScore =
    completedExamsCount > 0
      ? Math.round(
          attemptList.reduce((acc, a) => acc + a.percentage, 0) /
            completedExamsCount
        )
      : 0;
  const studyHours = (studySeconds / 3600).toFixed(1);

  const totalLessonsCount = ALL_GRADE_1_TO_12_LESSONS.length;
  const totalEssaysCount = ALL_ESSAYS.length;
  const totalDictationsCount = ALL_DICTATION_EXAMS.length;
  const totalKhmerItems =
    totalLessonsCount + totalEssaysCount + totalDictationsCount + 30;
  const completedKhmerItems =
    readLessonIds.length +
    practicedEssayIds.length +
    completedDictationIds.length +
    completedExamsCount;
  const completionPct = Math.round(
    (completedKhmerItems / Math.max(1, totalKhmerItems)) * 100
  );

  const visibleTasks =
    selectedDay === 'all'
      ? tasks
      : tasks.filter((t) => t.dayIndex === selectedDay);

  // Core 4 Pillars Data (used in Cards, Donut, Bar Chart, and Tracking Table)
  const pillarMetrics = useMemo(
    () => [
      {
        id: 'reading' as const,
        code: 'ផ្នែក ០១',
        title: 'សៀវភៅ ទី១–១២',
        subtitle: 'អក្ខរក្រម និងអំណានគ្រប់កម្រិត',
        done: readLessonIds.length,
        total: totalLessonsCount,
        pct: Math.round(
          (readLessonIds.length / Math.max(1, totalLessonsCount)) * 100
        ),
        unit: 'មេរៀន',
        colorHex: '#128ab6',
        // Sky blue pastel card inspired by reference 2
        cardGradient:
          'bg-gradient-to-br from-[#94D8FA] via-[#6EC6F5] to-[#42AFE8] dark:from-[#0C4A6E] dark:via-[#0E5A82] dark:to-[#075985]',
        cardBorder: 'border-[#5AB8EB] dark:border-sky-600/60',
        iconBg: 'bg-white/85 text-[#06394d] dark:bg-slate-900/65 dark:text-sky-300',
        ringColor: 'border-[#06394d]/30 bg-white/45 text-[#06394d] dark:border-white/30 dark:bg-black/25 dark:text-white',
        icon: BookOpen,
        onClick: onNavigateTextbooks,
      },
      {
        id: 'essay' as const,
        code: 'ផ្នែក ០២',
        title: 'តែងសេចក្តី ទី៧–១២',
        subtitle: 'ពន្យល់ · ពិភាក្សា · ប្រៀបធៀប',
        done: practicedEssayIds.length,
        total: totalEssaysCount,
        pct: Math.round(
          (practicedEssayIds.length / Math.max(1, totalEssaysCount)) * 100
        ),
        unit: 'ប្រធាន',
        colorHex: '#06394d',
        // Warm apricot pastel card inspired by reference 2
        cardGradient:
          'bg-gradient-to-br from-[#FDE29B] via-[#FBC968] to-[#F5A847] dark:from-[#78350F] dark:via-[#92400E] dark:to-[#7C2D12]',
        cardBorder: 'border-[#F2B55A] dark:border-amber-600/60',
        iconBg: 'bg-white/85 text-[#06394d] dark:bg-slate-900/65 dark:text-amber-300',
        ringColor: 'border-[#06394d]/30 bg-white/45 text-[#06394d] dark:border-white/30 dark:bg-black/25 dark:text-white',
        icon: FileText,
        onClick: onNavigateEssays,
      },
      {
        id: 'dictation' as const,
        code: 'ផ្នែក ០៣',
        title: 'សរសេរតាមអាន',
        subtitle: 'កែពាក្យខុស ពន្យល់ពាក្យ និងសំណួរ',
        done: completedDictationIds.length,
        total: totalDictationsCount,
        pct: Math.round(
          (completedDictationIds.length / Math.max(1, totalDictationsCount)) * 100
        ),
        unit: 'វិញ្ញាសា',
        colorHex: '#f24570',
        // Soft coral pink pastel card inspired by reference 2
        cardGradient:
          'bg-gradient-to-br from-[#FFB8C2] via-[#FC94A5] to-[#F26685] dark:from-[#881337] dark:via-[#9F1239] dark:to-[#831843]',
        cardBorder: 'border-[#F57E97] dark:border-rose-600/60',
        iconBg: 'bg-white/85 text-[#9f1239] dark:bg-slate-900/65 dark:text-rose-300',
        ringColor: 'border-[#06394d]/30 bg-white/45 text-[#06394d] dark:border-white/30 dark:bg-black/25 dark:text-white',
        icon: PenLine,
        onClick: onNavigateDictation,
      },
      {
        id: 'khmer' as const,
        code: 'ផ្នែក ០៤',
        title: 'វិញ្ញាសាភាសាខ្មែរ',
        subtitle: 'វេយ្យាករណ៍ និងអក្សរសិល្ប៍',
        done: completedExamsCount,
        total: 30,
        pct: Math.round((completedExamsCount / 30) * 100),
        unit: 'វិញ្ញាសា',
        colorHex: '#707a90',
        // Fresh mint green pastel card inspired by reference 2
        cardGradient:
          'bg-gradient-to-br from-[#A6F0B8] via-[#76E096] to-[#3AC974] dark:from-[#064E3B] dark:via-[#065F46] dark:to-[#047857]',
        cardBorder: 'border-[#4FD283] dark:border-emerald-600/60',
        iconBg: 'bg-white/85 text-[#06394d] dark:bg-slate-900/65 dark:text-emerald-300',
        ringColor: 'border-[#06394d]/30 bg-white/45 text-[#06394d] dark:border-white/30 dark:bg-black/25 dark:text-white',
        icon: FileCheck2,
        onClick: onNavigateExams,
      },
    ],
    [
      readLessonIds.length,
      totalLessonsCount,
      practicedEssayIds.length,
      totalEssaysCount,
      completedDictationIds.length,
      totalDictationsCount,
      completedExamsCount,
      onNavigateTextbooks,
      onNavigateEssays,
      onNavigateDictation,
      onNavigateExams,
    ]
  );

  // KPI Sparkline Cards (matching Reference 1 top row)
  const kpiCards = [
    {
      label: 'មេរៀនអំណាន',
      value: `${readLessonIds.length}`,
      sub: `/${totalLessonsCount} មេរៀន`,
      trend: `${pillarMetrics[0].pct}%`,
      stroke: '#128ab6',
      spark: [8, 12, 11, 16, 20, Math.max(22, readLessonIds.length + 14)],
      onClick: onNavigateTextbooks,
    },
    {
      label: 'តែងសេចក្តី',
      value: `${practicedEssayIds.length}`,
      sub: `/${totalEssaysCount} ប្រធាន`,
      trend: `${pillarMetrics[1].pct}%`,
      stroke: '#06394d',
      spark: [6, 9, 13, 15, 19, Math.max(21, practicedEssayIds.length + 15)],
      onClick: onNavigateEssays,
    },
    {
      label: 'សរសេរតាមអាន',
      value: `${completedDictationIds.length}`,
      sub: `/${totalDictationsCount} វិញ្ញាសា`,
      trend: `${pillarMetrics[2].pct}%`,
      stroke: '#f24570',
      spark: [4, 7, 10, 9, 14, Math.max(16, completedDictationIds.length + 12)],
      onClick: onNavigateDictation,
    },
    {
      label: 'ពិន្ទុមធ្យមវិញ្ញាសា',
      value: `${avgScore}%`,
      sub: `${completedExamsCount}/30 វិញ្ញាសា`,
      trend: avgScore >= 50 ? 'ល្អប្រសើរ' : 'បន្តហាត់',
      stroke: '#128ab6',
      spark:
        attemptList.length > 1
          ? attemptList.slice(0, 6).reverse().map((a) => a.percentage)
          : [45, 58, 62, 68, 74, Math.max(60, avgScore)],
      onClick: onNavigateExams,
    },
    {
      label: 'ម៉ោងសិក្សាសរុប',
      value: `${studyHours}`,
      sub: 'ម៉ោង',
      trend: `${completionPct}% រួម`,
      stroke: '#707a90',
      spark: [10, 14, 13, 18, 22, Math.max(24, Number(studyHours) * 4 + 12)],
      onClick: onNavigateAnalytics,
    },
    {
      label: 'ជាប់លាប់ប្រចាំថ្ងៃ',
      value: `${streakDays}`,
      sub: 'ថ្ងៃ',
      trend: 'សកម្ម',
      stroke: '#f24570',
      spark: [3, 5, 4, 6, 7, Math.max(7, streakDays + 4)],
      onClick: onNavigateAnalytics,
    },
  ];

  // Donut Chart geometry (SVG circumference = 2 * pi * 46)
  const donutRadius = 46;
  const donutCircumference = 2 * Math.PI * donutRadius;
  const totalDoneSum = pillarMetrics.reduce((acc, p) => acc + Math.max(1, p.done), 0);
  const donutSegments = useMemo(() => {
    let offset = 0;
    return pillarMetrics.map((p) => {
      const weight = Math.max(1, p.done);
      const share = weight / totalDoneSum;
      const dash = share * donutCircumference;
      const seg = {
        ...p,
        sharePct: Math.round(share * 100),
        dash,
        offset,
      };
      offset += dash;
      return seg;
    });
  }, [pillarMetrics, totalDoneSum, donutCircumference]);

  // Performance Trend Chart Data
  const chartData = useMemo(() => {
    if (chartView === 'recent' && attemptList.length > 0) {
      return attemptList
        .slice(0, 6)
        .reverse()
        .map((a) => ({
          label: `វ-${a.paperNumber}`,
          value: a.percentage,
        }));
    }
    return pillarMetrics.map((p) => ({
      label: p.title.replace(' ទី១–១២', '').replace(' ទី៧–១២', ''),
      value: p.pct,
    }));
  }, [chartView, attemptList, pillarMetrics]);

  const svgWidth = 520;
  const svgHeight = 160;
  const padLeft = 36;
  const padRight = 24;
  const padTop = 16;
  const padBottom = 26;
  const innerW = svgWidth - padLeft - padRight;
  const innerH = svgHeight - padTop - padBottom;

  const chartPoints = chartData.map((d, idx) => {
    const x =
      chartData.length > 1
        ? padLeft + (idx / (chartData.length - 1)) * innerW
        : padLeft + innerW / 2;
    const y =
      padTop + innerH - (Math.min(100, Math.max(0, d.value)) / 100) * innerH;
    return { x, y, ...d };
  });

  const linePath = buildSmoothSvgPath(chartPoints);
  const areaPath =
    chartPoints.length > 0
      ? `${linePath} L ${chartPoints[chartPoints.length - 1].x} ${
          padTop + innerH
        } L ${chartPoints[0].x} ${padTop + innerH} Z`
      : '';

  const handleQuickNoteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickNote.trim()) return;
    onQuickAddNote('reading', 'កំណត់ត្រារហ័សពីផ្ទាំងសង្ខេប', quickNote.trim());
    setQuickNote('');
    setNoteSavedMsg(true);
    window.setTimeout(() => setNoteSavedMsg(false), 2500);
  };

  return (
    <div className="space-y-5">
      {/* 1. EXECUTIVE DEEP NAVY-TEAL HEADER BAND (#06394d — inspired by Reference 1) */}
      <section className="rounded-2xl bg-[#06394d] dark:bg-[#0B2230] border border-[#0a4c66] dark:border-[#128ab6]/30 text-white px-5 py-4 sm:px-6 sm:py-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <BrandLogo size="lg" />
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#7DD3FC]">
                <span>បណ្ណាល័យអក្សរសាស្ត្រខ្មែរ</span>
                <span aria-hidden="true">·</span>
                <span>ថ្នាក់ទី១ ដល់ ទី១២</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">សម្រេចរួម {completionPct}%</span>
              </div>
              <h2 className="text-lg sm:text-xl font-bold tracking-tight text-white">
                ផ្ទាំងគ្រប់គ្រង និងវិភាគការសិក្សាភាសាខ្មែរ
              </h2>
            </div>
          </div>

          {/* Segmented Pillar Focus Filter (matches Reference 1 top-right controls) */}
          <div className="flex flex-wrap items-center gap-1.5">
            <div
              role="tablist"
              aria-label="ជ្រើសរើសផ្នែកផ្តោតសំខាន់"
              className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-white/10 p-1 border border-white/15"
            >
              {(
                [
                  { id: 'all', label: 'ទាំងអស់' },
                  { id: 'reading', label: 'សៀវភៅ' },
                  { id: 'essay', label: 'តែងសេចក្តី' },
                  { id: 'dictation', label: 'តាមអាន' },
                  { id: 'khmer', label: 'វិញ្ញាសា' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={focusPillar === tab.id}
                  onClick={() => setFocusPillar(tab.id)}
                  className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    focusPillar === tab.id
                      ? 'bg-white text-[#06394d] shadow-xs'
                      : 'text-slate-200 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {onNavigateSyntax && (
              <button
                type="button"
                onClick={onNavigateSyntax}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 hover:bg-white/20 text-white px-3.5 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <GitFork className="h-3.5 w-3.5 text-[#7DD3FC]" />
                <span>មែកធាង · ធ្នាក់ ឈ្នាប់</span>
              </button>
            )}

            {onNavigateLiterature && (
              <button
                type="button"
                onClick={onNavigateLiterature}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 hover:bg-white/20 text-white px-3.5 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <BookMarked className="h-3.5 w-3.5 text-[#7DD3FC]" />
                <span>អក្សរសិល្ប៍ (កម្មវិធីសិក្សា)</span>
              </button>
            )}

            {onNavigateMorphology && (
              <button
                type="button"
                onClick={onNavigateMorphology}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 hover:bg-white/20 text-white px-3.5 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Layers className="h-3.5 w-3.5 text-[#7DD3FC]" />
                <span>ពាក្យក្លាយ (តម្រួត)</span>
              </button>
            )}

            {onOpenGlobalSearch && (
              <button
                type="button"
                onClick={onOpenGlobalSearch}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#128ab6] hover:bg-[#169ece] text-white px-3.5 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Search className="h-3.5 w-3.5" />
                <span>ស្វែងរករហ័ស</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* 2. TOP 6 KPI SPARKLINE CARDS STRIP (White cards + Slate/Cyan/Coral sparklines — Reference 1) */}
      <section aria-label="សូចនាករវឌ្ឍនភាពសំខាន់ៗ">
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3.5">
          {kpiCards.map((kpi, idx) => (
            <button
              key={kpi.label}
              type="button"
              onClick={kpi.onClick}
              className="group text-left rounded-2xl border border-[#DCE5EE] dark:border-slate-700/80 bg-white dark:bg-[#132030] p-3.5 sm:p-4 hover:border-[#128ab6] dark:hover:border-sky-400 transition-colors shadow-xs cursor-pointer flex flex-col justify-between"
            >
              <div className="text-[11px] font-semibold text-[#707a90] dark:text-slate-400 truncate">
                {kpi.label}
              </div>

              <div className="mt-2 flex items-end justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xl sm:text-2xl font-bold tracking-tight text-[#06394d] dark:text-white tabular-nums leading-none">
                    {kpi.value}
                  </div>
                  <div className="mt-1.5 flex items-center gap-1 text-[11px] font-medium text-[#707a90] dark:text-slate-400 tabular-nums truncate">
                    <span
                      style={{ color: kpi.stroke }}
                      className="font-bold"
                    >
                      ▲ {kpi.trend}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">{kpi.sub}</span>
                  </div>
                </div>

                <MiniSparkline
                  values={kpi.spark}
                  strokeColor={kpi.stroke}
                  gradientId={`kpi-spark-${idx}`}
                />
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* 3. FOUR COLORFUL PASTEL LESSON CARDS (Inspired directly by Reference 2) */}
      <section aria-label="ផ្នែកស្នូលទាំង ៤ នៃបណ្ណាល័យ">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-[#06394d] dark:text-white">
              មុខវិជ្ជា និងផ្នែកសិក្សាស្នូលទាំង ៤
            </h2>
            <p className="text-xs text-[#707a90] dark:text-slate-400">
              ចុចលើកាតនីមួយៗដើម្បីចូលអាន និងហាត់អនុវត្តផ្ទាល់
            </p>
          </div>
          <button
            type="button"
            onClick={onNavigateAnalytics}
            className="inline-flex items-center gap-1 text-xs font-bold text-[#128ab6] dark:text-sky-300 hover:underline cursor-pointer whitespace-nowrap shrink-0"
          >
            ស្ថិតិលម្អិត
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {pillarMetrics.map((pillar) => {
            const Icon = pillar.icon;
            const isHighlighted =
              focusPillar === 'all' || focusPillar === pillar.id;
            return (
              <button
                key={pillar.id}
                type="button"
                onClick={pillar.onClick}
                className={`group relative overflow-hidden text-left rounded-[20px] border p-5 transition-all duration-150 shadow-xs hover:shadow-md cursor-pointer flex flex-col justify-between min-h-[168px] ${
                  pillar.cardGradient
                } ${pillar.cardBorder} ${
                  isHighlighted ? 'opacity-100' : 'opacity-55 hover:opacity-100'
                }`}
              >
                {/* Top Row: Clean Lesson Number + Circular Status Ring (Reference 2 layout) */}
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold tracking-wide text-[#06394d]/90 dark:text-white/90">
                    {pillar.code}
                  </span>
                  <span
                    className={`flex h-8 w-8 items-center justify-center rounded-full border text-[11px] font-mono font-bold tabular-nums ${pillar.ringColor}`}
                  >
                    {pillar.pct}%
                  </span>
                </div>

                {/* Middle: Bold Khmer Title & Subtitle */}
                <div className="mt-3 pr-10">
                  <h3 className="text-base sm:text-[17px] font-bold text-[#06394d] dark:text-white leading-snug">
                    {pillar.title}
                  </h3>
                  <p className="mt-1 text-xs font-medium text-[#06394d]/80 dark:text-white/80 leading-relaxed">
                    {pillar.subtitle}
                  </p>
                </div>

                {/* Bottom: Progress Ratio + Illustrated Corner Icon Badge */}
                <div className="mt-4 pt-3 border-t border-[#06394d]/12 dark:border-white/15 flex items-center justify-between gap-2">
                  <div className="text-xs font-bold text-[#06394d] dark:text-white tabular-nums">
                    {pillar.done} / {pillar.total} {pillar.unit}
                  </div>
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-2xl shadow-sm transition-transform group-hover:scale-105 ${pillar.iconBg}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 4. ANALYTICS GRID: DONUT + HORIZONTAL BREAKDOWN + TRACKING TABLE (Reference 1) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* 4A. Donut Distribution Chart */}
        <div className="lg:col-span-4 rounded-2xl border border-[#DCE5EE] dark:border-slate-700/80 bg-white dark:bg-[#132030] p-5 shadow-xs flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-[#06394d] dark:text-white">
              សមាមាត្រសកម្មភាពសិក្សា
            </h3>
            <p className="text-[11px] text-[#707a90] dark:text-slate-400">
              ការបែងចែកស្នាដៃបានបញ្ចប់តាមផ្នែកទាំង ៤
            </p>
          </div>

          <div className="my-4 flex items-center justify-center gap-5">
            <div className="relative h-32 w-32 shrink-0">
              <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
                <circle
                  cx="60"
                  cy="60"
                  r={donutRadius}
                  fill="none"
                  stroke="#E2EAF2"
                  className="dark:stroke-slate-700"
                  strokeWidth="16"
                />
                {donutSegments.map((seg) => (
                  <circle
                    key={seg.id}
                    cx="60"
                    cy="60"
                    r={donutRadius}
                    fill="none"
                    stroke={seg.colorHex}
                    strokeWidth="16"
                    strokeDasharray={`${seg.dash} ${donutCircumference - seg.dash}`}
                    strokeDashoffset={-seg.offset}
                    opacity={
                      focusPillar === 'all' || focusPillar === seg.id ? 1 : 0.35
                    }
                  />
                ))}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-mono text-lg font-bold text-[#06394d] dark:text-white tabular-nums leading-none">
                  {completedKhmerItems}
                </span>
                <span className="mt-1 text-[10px] font-medium text-[#707a90] dark:text-slate-400">
                  សរុបសម្រេច
                </span>
              </div>
            </div>

            <ul className="space-y-2 flex-1 min-w-0 text-xs">
              {donutSegments.map((seg) => (
                <li
                  key={seg.id}
                  className="flex items-center justify-between gap-2"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setFocusPillar((prev) => (prev === seg.id ? 'all' : seg.id))
                    }
                    className="flex items-center gap-2 min-w-0 text-left cursor-pointer hover:underline"
                  >
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-xs"
                      style={{ backgroundColor: seg.colorHex }}
                    />
                    <span className="truncate font-medium text-[#06394d] dark:text-slate-200">
                      {seg.title.replace(' ទី១–១២', '').replace(' ទី៧–១២', '')}
                    </span>
                  </button>
                  <span className="font-mono text-[11px] font-bold text-[#707a90] dark:text-slate-300 tabular-nums shrink-0">
                    {seg.sharePct}%
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* 4B. Horizontal Pillar Breakdown Bar Chart (Reference 1 top-right bar chart) */}
        <div className="lg:col-span-4 rounded-2xl border border-[#DCE5EE] dark:border-slate-700/80 bg-white dark:bg-[#132030] p-5 shadow-xs flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-[#06394d] dark:text-white">
              ភាគរយសម្រេចតាមផ្នែក
            </h3>
            <p className="text-[11px] text-[#707a90] dark:text-slate-400">
              ប្រៀបធៀបវឌ្ឍនភាពជាភាគរយ (0% – 100%)
            </p>
          </div>

          <div className="my-4 space-y-3.5">
            {pillarMetrics.map((p) => {
              const active = focusPillar === 'all' || focusPillar === p.id;
              return (
                <div
                  key={p.id}
                  className={`space-y-1 transition-opacity ${
                    active ? 'opacity-100' : 'opacity-40'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#06394d] dark:text-slate-200 truncate">
                      {p.title}
                    </span>
                    <span className="font-mono font-bold text-[#06394d] dark:text-white tabular-nums">
                      {p.pct}%
                    </span>
                  </div>
                  <div className="h-3.5 w-full rounded-sm bg-[#EEF3F8] dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-sm transition-all duration-300"
                      style={{
                        width: `${Math.max(3, p.pct)}%`,
                        backgroundColor: p.colorHex,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 4C. Study Tracking Data Table (Reference 1 bottom-right tracking table with cyan inline bars) */}
        <div className="lg:col-span-4 rounded-2xl border border-[#DCE5EE] dark:border-slate-700/80 bg-white dark:bg-[#132030] p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 pb-2">
            <div>
              <h3 className="text-sm font-bold text-[#06394d] dark:text-white">
                តារាងតាមដានការសិក្សា
              </h3>
              <p className="text-[11px] text-[#707a90] dark:text-slate-400">
                ចុចលើជួរនីមួយៗដើម្បីបើកមេរៀន
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#DCE5EE] dark:border-slate-700 text-[11px] font-bold text-[#707a90] dark:text-slate-400">
                  <th className="py-2 pr-2">ផ្នែកសិក្សា</th>
                  <th className="py-2 px-2 text-right">រួច</th>
                  <th className="py-2 px-2 text-right">សរុប</th>
                  <th className="py-2 pl-2 text-right">វឌ្ឍនភាព</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF3F8] dark:divide-slate-800">
                {pillarMetrics.map((p) => (
                  <tr
                    key={p.id}
                    onClick={p.onClick}
                    className="hover:bg-[#F2F6F9] dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
                  >
                    <td className="py-2.5 pr-2 font-semibold text-[#06394d] dark:text-slate-100 whitespace-nowrap">
                      {p.title.replace(' ទី១–១២', '').replace(' ទី៧–១២', '')}
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono tabular-nums text-[#06394d] dark:text-slate-200">
                      {p.done}
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono tabular-nums text-[#707a90] dark:text-slate-400">
                      {p.total}
                    </td>
                    <td className="py-2.5 pl-2 text-right">
                      <div className="inline-flex items-center justify-end gap-1.5 min-w-[68px]">
                        <div className="w-12 h-3 rounded-xs bg-[#EEF3F8] dark:bg-slate-800 overflow-hidden">
                          <div
                            className="h-full bg-[#128ab6]"
                            style={{ width: `${Math.max(4, p.pct)}%` }}
                          />
                        </div>
                        <span className="font-mono text-[11px] font-bold text-[#06394d] dark:text-sky-300 tabular-nums w-8 text-right">
                          {p.pct}%
                        </span>
                      </div>
                    </td>
                  </tr>
                ))}
                <tr className="border-t border-[#DCE5EE] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900/50 font-bold">
                  <td className="py-2.5 pr-2 text-[#06394d] dark:text-white">
                    សរុបរួម
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums text-[#06394d] dark:text-white">
                    {completedKhmerItems}
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums text-[#707a90] dark:text-slate-300">
                    {totalKhmerItems}
                  </td>
                  <td className="py-2.5 pl-2 text-right font-mono tabular-nums text-[#128ab6] dark:text-sky-300">
                    {completionPct}%
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 5. WEEKLY SCHEDULE, TREND CURVE & STUDY TOOLS GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* LEFT PANEL: Weekly Khmer Study Schedule */}
        <section className="lg:col-span-5 flex flex-col justify-between rounded-2xl border border-[#DCE5EE] dark:border-slate-700/80 bg-white dark:bg-[#132030] p-5 sm:p-6 shadow-xs">
          <div>
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E2EAF2] dark:border-slate-800">
              <div>
                <h2 className="text-base font-bold text-[#06394d] dark:text-white">
                  កាលវិភាគសិក្សាប្រចាំសប្តាហ៍
                </h2>
                <p className="text-xs text-[#707a90] dark:text-slate-400">
                  ចុចលើកិច្ចការដើម្បីសម្គាល់ថាបានធ្វើរួច
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onOpenAddTask(
                    selectedDay === 'all' ? currentDayOfWeek : selectedDay
                  )
                }
                aria-label="បន្ថែមផែនការសិក្សា"
                className="rounded-xl border border-[#DCE5EE] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800 p-2 text-[#128ab6] dark:text-sky-300 hover:bg-[#128ab6]/10 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            {/* Compact 7-Day Selector Strip */}
            <div className="mt-4 grid grid-cols-8 gap-1 rounded-xl bg-[#F2F6F9] dark:bg-slate-900/70 p-1 border border-[#DCE5EE] dark:border-slate-800">
              <button
                type="button"
                onClick={() => setSelectedDay('all')}
                className={`rounded-lg py-1.5 text-[11px] font-bold transition-colors cursor-pointer ${
                  selectedDay === 'all'
                    ? 'bg-[#06394d] text-white shadow-xs dark:bg-[#128ab6]'
                    : 'text-[#707a90] dark:text-slate-300 hover:text-[#06394d] dark:hover:text-white'
                }`}
              >
                ទាំងអស់
              </button>
              {DAYS_KM.map((d, idx) => {
                const isSelected = selectedDay === idx;
                const isToday = idx === currentDayOfWeek;
                return (
                  <button
                    key={d.short}
                    type="button"
                    onClick={() => setSelectedDay(idx)}
                    title={d.full}
                    className={`rounded-lg py-1.5 text-[11px] font-bold transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#06394d] text-white shadow-xs dark:bg-[#128ab6]'
                        : isToday
                        ? 'bg-[#128ab6]/15 text-[#06394d] dark:bg-[#128ab6]/25 dark:text-sky-300'
                        : 'text-[#707a90] dark:text-slate-300 hover:text-[#06394d] dark:hover:text-white'
                    }`}
                  >
                    {d.short}
                  </button>
                );
              })}
            </div>

            {/* Tasks & Recent Khmer Activity List */}
            <div className="mt-4 space-y-2.5">
              {visibleTasks.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#DCE5EE] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900/40 py-6 px-4 text-center text-xs text-[#707a90] dark:text-slate-300">
                  មិនទាន់មានកិច្ចការសម្រាប់ថ្ងៃនេះទេ — ចុចប៊ូតុងខាងក្រោមដើម្បីបន្ថែម។
                </div>
              ) : (
                visibleTasks.map((task) => {
                  const catInfo =
                    CATEGORY_MAP[task.subjectId as KhmerNoteCategory];
                  const subjName =
                    catInfo?.label ??
                    SUBJECT_MAP[task.subjectId as SubjectId]?.nameKm ??
                    'ភាសាខ្មែរ';
                  const badgeText = catInfo?.shortBadge ?? 'ខ';
                  const dayLabel = DAYS_KM[task.dayIndex]?.full ?? '';
                  const badgeStyle =
                    CATEGORY_COLORS[task.subjectId] ?? CATEGORY_COLORS.khmer;

                  return (
                    <div
                      key={task.id}
                      className="group flex items-center justify-between gap-3 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/60 border border-[#E2EAF2] dark:border-slate-800 px-3.5 py-2.5 hover:border-[#128ab6] dark:hover:border-sky-500/60 transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => onToggleTask(task.id)}
                        className="flex items-center gap-3 text-left min-w-0 flex-1 cursor-pointer"
                      >
                        <span
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-bold border transition-colors ${
                            task.completed
                              ? 'bg-[#128ab6] border-[#128ab6] text-white'
                              : badgeStyle
                          }`}
                        >
                          {task.completed ? (
                            <Check className="h-4 w-4" />
                          ) : (
                            badgeText
                          )}
                        </span>
                        <div className="min-w-0">
                          <div
                            className={`text-sm font-semibold truncate ${
                              task.completed
                                ? 'line-through text-[#707a90] dark:text-slate-500'
                                : 'text-[#06394d] dark:text-white'
                            }`}
                          >
                            {task.title}
                          </div>
                          <div className="text-xs text-[#707a90] dark:text-slate-400 truncate">
                            <span>{subjName}</span>
                            <span aria-hidden="true"> · </span>
                            <span>ថ្ងៃ{dayLabel}</span>
                          </div>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteTask(task.id)}
                        aria-label="លុបកិច្ចការ"
                        className="opacity-70 lg:opacity-0 group-hover:opacity-100 rounded-lg p-1.5 text-[#707a90] hover:text-[#f24570] transition-opacity cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })
              )}

              {/* Recent Khmer Exam Activity Section */}
              {attemptList.length > 0 && (
                <div className="pt-3 border-t border-[#E2EAF2] dark:border-slate-800 space-y-2">
                  <div className="text-xs font-bold text-[#128ab6] dark:text-sky-300">
                    លទ្ធផលវិញ្ញាសាភាសាខ្មែរថ្មីៗ
                  </div>
                  {attemptList.slice(0, 2).map((att) => (
                    <button
                      key={att.examId}
                      type="button"
                      onClick={onNavigateExams}
                      className="w-full flex items-center justify-between gap-3 rounded-xl bg-[#128ab6]/8 dark:bg-[#128ab6]/15 border border-[#128ab6]/25 dark:border-sky-800/60 px-3.5 py-2.5 text-left hover:bg-[#128ab6]/14 dark:hover:bg-[#128ab6]/25 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#06394d] dark:bg-[#128ab6] text-xs font-bold text-white tabular-nums">
                          {att.percentage}%
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#06394d] dark:text-white truncate">
                            ភាសាខ្មែរ · វិញ្ញាសាទី {att.paperNumber}
                          </div>
                          <div className="text-[11px] text-[#707a90] dark:text-slate-300 tabular-nums">
                            {att.score}/{att.totalPoints} ពិន្ទុ
                          </div>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              onOpenAddTask(
                selectedDay === 'all' ? currentDayOfWeek : selectedDay
              )
            }
            className="mt-5 w-full rounded-xl bg-[#06394d] hover:bg-[#094e69] dark:bg-[#128ab6] dark:hover:bg-[#169ece] text-white py-2.5 text-xs font-bold shadow-xs transition-colors cursor-pointer"
          >
            + បន្ថែមផែនការសិក្សាថ្មី
          </button>
        </section>

        {/* RIGHT COLUMN: Performance Curve + Focus Timer & Quick Note */}
        <div className="lg:col-span-7 flex flex-col gap-5">
          {/* Performance Curve Card */}
          <section className="rounded-2xl border border-[#DCE5EE] dark:border-slate-700/80 bg-white dark:bg-[#132030] p-5 sm:p-6 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-[#06394d] dark:text-white">
                  ក្រាហ្វិកវឌ្ឍនភាពអក្សរសាស្ត្រខ្មែរ
                </h2>
                <p className="mt-0.5 text-xs text-[#707a90] dark:text-slate-300 tabular-nums">
                  ពិន្ទុមធ្យមវិញ្ញាសា{' '}
                  <strong className="text-[#128ab6] dark:text-sky-300">
                    {avgScore}%
                  </strong>{' '}
                  · ម៉ោងសិក្សា{' '}
                  <strong className="text-[#06394d] dark:text-white">
                    {studyHours} ម៉ោង
                  </strong>{' '}
                  · សម្រេចរួម{' '}
                  <strong className="text-[#f24570] dark:text-rose-300">
                    {completionPct}%
                  </strong>
                </p>
              </div>

              <div className="flex items-center gap-1 rounded-xl bg-[#F2F6F9] dark:bg-slate-900 p-1 border border-[#DCE5EE] dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setChartView('pillars')}
                  className={`rounded-lg px-3 py-1.5 text-[11px] font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    chartView === 'pillars'
                      ? 'bg-[#06394d] text-white dark:bg-[#128ab6] shadow-xs'
                      : 'text-[#707a90] dark:text-slate-300 hover:text-[#06394d] dark:hover:text-white'
                  }`}
                >
                  តាមផ្នែកសិក្សា
                </button>
                <button
                  type="button"
                  onClick={() => setChartView('recent')}
                  className={`rounded-lg px-3 py-1.5 text-[11px] font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    chartView === 'recent'
                      ? 'bg-[#06394d] text-white dark:bg-[#128ab6] shadow-xs'
                      : 'text-[#707a90] dark:text-slate-300 hover:text-[#06394d] dark:hover:text-white'
                  }`}
                >
                  វិញ្ញាសាថ្មីៗ
                </button>
              </div>
            </div>

            <div className="mt-4 w-full">
              <svg
                viewBox={`0 0 ${svgWidth} ${svgHeight}`}
                className="w-full h-44 overflow-visible"
                role="img"
                aria-label="ក្រាហ្វិកវឌ្ឍនភាពអក្សរសាស្ត្រខ្មែរ"
              >
                <defs>
                  <linearGradient id="oceanAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#128ab6" stopOpacity="0.30" />
                    <stop offset="100%" stopColor="#128ab6" stopOpacity="0.02" />
                  </linearGradient>
                </defs>

                {[0, 25, 50, 75, 100].map((tick) => {
                  const y = padTop + innerH - (tick / 100) * innerH;
                  return (
                    <g key={tick}>
                      <line
                        x1={padLeft}
                        x2={svgWidth - padRight}
                        y1={y}
                        y2={y}
                        stroke="currentColor"
                        strokeOpacity="0.10"
                        strokeWidth="1"
                      />
                      <text
                        x={padLeft - 8}
                        y={y + 4}
                        textAnchor="end"
                        className="fill-[#707a90] dark:fill-slate-400 font-mono text-[10px] tabular-nums"
                      >
                        {tick}
                      </text>
                    </g>
                  );
                })}

                {areaPath && <path d={areaPath} fill="url(#oceanAreaGrad)" />}

                {linePath && (
                  <path
                    d={linePath}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.75"
                    strokeLinecap="round"
                    className="text-[#128ab6] dark:text-sky-400"
                  />
                )}

                {chartPoints.map((pt, i) => (
                  <g key={`${pt.label}-${i}`}>
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r="4.5"
                      className="fill-[#06394d] dark:fill-sky-300 stroke-white dark:stroke-slate-900 stroke-[2]"
                    />
                    <text
                      x={pt.x}
                      y={svgHeight - 4}
                      textAnchor="middle"
                      className="fill-[#06394d] dark:fill-slate-300 text-[10px] font-semibold"
                    >
                      {pt.label}
                    </text>
                  </g>
                ))}
              </svg>
            </div>
          </section>

          {/* Bottom 2 Side-by-Side Tools: Focus Timer & Quick Note */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 flex-1">
            {/* Focus Timer */}
            <section className="flex flex-col justify-between rounded-2xl border border-[#DCE5EE] dark:border-slate-700/80 bg-white dark:bg-[#132030] p-5 shadow-xs">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Flame className="h-4 w-4 text-[#f24570]" />
                    <h2 className="text-sm font-bold text-[#06394d] dark:text-white">
                      ម៉ោងផ្ចង់អារម្មណ៍អាន
                    </h2>
                  </div>
                  <div className="flex items-center gap-1 rounded-lg bg-[#F2F6F9] dark:bg-slate-900 p-0.5 text-[11px] border border-[#DCE5EE] dark:border-slate-800">
                    {(
                      [
                        { id: 'focus', label: '២៥នា' },
                        { id: 'short', label: '៥នា' },
                        { id: 'long', label: '១៥នា' },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => switchMode(m.id)}
                        className={`rounded-md px-2 py-0.5 font-bold transition-colors cursor-pointer ${
                          mode === m.id
                            ? 'bg-[#06394d] text-white dark:bg-[#128ab6]'
                            : 'text-[#707a90] dark:text-slate-300'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-3.5 flex items-center justify-between gap-3 rounded-xl bg-[#F2F6F9] dark:bg-slate-900/75 border border-[#DCE5EE] dark:border-slate-700 px-4 py-3">
                  <div className="font-mono text-3xl font-bold tracking-tight tabular-nums text-[#06394d] dark:text-sky-300">
                    {mins}:{secs}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setRunning((r) => !r)}
                      aria-label={running ? 'ផ្អាក' : 'ចាប់ផ្តើម'}
                      className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#f24570] hover:bg-[#dc3560] text-white transition-colors cursor-pointer"
                    >
                      {running ? (
                        <Pause className="h-4 w-4" />
                      ) : (
                        <Play className="h-4 w-4 fill-current" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={resetTimer}
                      aria-label="កំណត់ឡើងវិញ"
                      className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#DCE5EE] dark:border-slate-700 bg-white dark:bg-slate-800 text-[#06394d] dark:text-slate-200 hover:bg-[#128ab6]/10 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                    >
                      <RotateCcw className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
              <p className="mt-3 text-[11px] text-[#707a90] dark:text-slate-400">
                ពេលចុចចាប់ផ្តើម នាទីសិក្សានឹងបូកបញ្ចូលក្នុងស្ថិតិដោយស្វ័យប្រវត្តិ។
              </p>
            </section>

            {/* Quick Note Input */}
            <section className="flex flex-col justify-between rounded-2xl border border-[#DCE5EE] dark:border-slate-700/80 bg-white dark:bg-[#132030] p-5 shadow-xs">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-bold text-[#06394d] dark:text-white">
                    កត់ត្រាពាក្យគន្លឹះរហ័ស
                  </h2>
                  <button
                    type="button"
                    onClick={onNavigateNotes}
                    className="text-xs font-semibold text-[#128ab6] dark:text-sky-300 hover:underline cursor-pointer"
                  >
                    មើលទាំងអស់
                  </button>
                </div>
                <p className="mt-1 text-xs text-[#707a90] dark:text-slate-400">
                  កត់ពាក្យពិបាក ឃ្លាភ្ជាប់ ឬគំនិតល្អៗទុករំលឹកពេលក្រោយ។
                </p>
              </div>

              <div className="mt-4">
                {noteSavedMsg && (
                  <div className="mb-2 flex items-center justify-between text-xs font-semibold text-[#128ab6] dark:text-sky-300">
                    <span>បានរក្សាទុកក្នុងកំណត់ត្រា!</span>
                    <button
                      type="button"
                      onClick={onNavigateNotes}
                      className="underline cursor-pointer"
                    >
                      បើកមើល
                    </button>
                  </div>
                )}
                <form
                  onSubmit={handleQuickNoteSubmit}
                  className="flex items-center gap-2 rounded-xl border border-[#DCE5EE] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900 px-3.5 py-2.5 focus-within:border-[#128ab6] dark:focus-within:border-sky-400"
                >
                  <input
                    type="text"
                    value={quickNote}
                    onChange={(e) => setQuickNote(e.target.value)}
                    placeholder="វាយពាក្យគន្លឹះ ឬឃ្លាល្អៗ..."
                    className="w-full bg-transparent text-xs font-medium text-[#06394d] dark:text-white placeholder:text-[#707a90] dark:placeholder:text-slate-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    aria-label="រក្សាទុកកំណត់ត្រារហ័ស"
                    className="shrink-0 rounded-lg bg-[#128ab6] hover:bg-[#0e749a] p-1.5 text-white transition-colors cursor-pointer"
                  >
                    <Send className="h-3.5 w-3.5" />
                  </button>
                </form>
              </div>
            </section>
          </div>
        </div>
      </div>

      {/* 6. COLOR-CODED WRITING GUIDES ON FRONT PAGE */}
      <section className="space-y-3 pt-1">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-[#06394d] dark:text-white">
              គម្រោង និងគន្លឹះតែងសេចក្តី (ច្នៃពណ៌តាមចំណុចសំខាន់ៗ)
            </h2>
            <p className="text-xs text-[#707a90] dark:text-slate-400">
              ជ្រើសរើសមើលគន្លឹះស្គាល់ប្រធានទាំង ៣ បែប ឬរៀនបំផុសគំនិតតាមជំហានចុះបន្ទាត់ ០៦ ដង។
            </p>
          </div>

          <div
            role="tablist"
            aria-label="មុខងារគម្រោង និងគន្លឹះតែងសេចក្តី"
            className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-white dark:bg-slate-900 p-1 border border-[#DCE5EE] dark:border-slate-700"
          >
            <button
              type="button"
              role="tab"
              aria-selected={essayGuideMode === 'tips'}
              onClick={() => setEssayGuideMode('tips')}
              className={`rounded-lg px-3.5 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                essayGuideMode === 'tips'
                  ? 'bg-[#06394d] text-white shadow-xs dark:bg-[#128ab6]'
                  : 'text-[#707a90] dark:text-slate-300 hover:text-[#06394d] dark:hover:text-white'
              }`}
            >
              គន្លឹះតែងសេចក្តី ៣ បែប
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={essayGuideMode === 'expository'}
              onClick={() => setEssayGuideMode('expository')}
              className={`rounded-lg px-3.5 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                essayGuideMode === 'expository'
                  ? 'bg-[#128ab6] text-white shadow-xs'
                  : 'text-[#707a90] dark:text-slate-300 hover:text-[#06394d] dark:hover:text-white'
              }`}
            >
              គម្រោងបំផុសគំនិតបែបពន្យល់ (៦ បន្ទាត់)
            </button>
          </div>
        </div>

        {essayGuideMode === 'tips' ? (
          <EssayTipsGuidePanel
            onSaveNote={onQuickAddNote}
            onNavigateEssays={onNavigateEssays}
          />
        ) : (
          <ExpositoryEssayGuideCard
            onQuickAddNote={onQuickAddNote}
            onNavigateEssays={onNavigateEssays}
          />
        )}
      </section>
    </div>
  );
}
