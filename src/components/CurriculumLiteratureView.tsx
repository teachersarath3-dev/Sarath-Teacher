import {
  BookMarked,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  FileText,
  GraduationCap,
  Maximize2,
  NotebookPen,
  Search,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  CURRICULUM_LITERARY_WORKS,
  type CurriculumLiteraryWork,
  type LiteraryMovement,
} from '../data/curriculumLiterature';
import { getEssayClassificationLabel } from '../data/essayClassification';
import { ALL_ESSAYS } from '../data/essays100';
import type { GradeLevel, KhmerNoteCategory, SubjectId } from '../types';

interface CurriculumLiteratureViewProps {
  initialWorkId?: string | null;
  onOpenEssay?: (essayId: number) => void;
  onSaveNote: (
    subjectId: SubjectId | KhmerNoteCategory,
    title: string,
    content: string
  ) => void;
}

const GRADE_FILTERS: Array<'ទាំងអស់' | GradeLevel> = [
  'ទាំងអស់',
  'ថ្នាក់ទី៧',
  'ថ្នាក់ទី៨',
  'ថ្នាក់ទី៩',
  'ថ្នាក់ទី១០',
  'ថ្នាក់ទី១១',
  'ថ្នាក់ទី១២',
];

const MOVEMENT_FILTERS: Array<'ទាំងអស់' | LiteraryMovement> = [
  'ទាំងអស់',
  'ប្រជាប្រិយ',
  'ព្រាហ្មណ៍និយម',
  'ពុទ្ធនិយម',
  'ខេមរនិយម',
];

const ESSAY_MAP = new Map(ALL_ESSAYS.map((e) => [e.id, e]));

export default function CurriculumLiteratureView({
  initialWorkId,
  onOpenEssay,
  onSaveNote,
}: CurriculumLiteratureViewProps) {
  const [selectedGrade, setSelectedGrade] = useState<'ទាំងអស់' | GradeLevel>('ទាំងអស់');
  const [selectedMovement, setSelectedMovement] = useState<'ទាំងអស់' | LiteraryMovement>('ទាំងអស់');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string>(
    initialWorkId && CURRICULUM_LITERARY_WORKS.some((w) => w.id === initialWorkId)
      ? initialWorkId
      : CURRICULUM_LITERARY_WORKS[0].id
  );
  const [savedWorkIds, setSavedWorkIds] = useState<string[]>([]);
  const [isPopupOpen, setIsPopupOpen] = useState(false);
  const modalBodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (
      initialWorkId &&
      CURRICULUM_LITERARY_WORKS.some((w) => w.id === initialWorkId)
    ) {
      setSelectedId(initialWorkId);
      setSelectedGrade('ទាំងអស់');
      setSelectedMovement('ទាំងអស់');
      setSearchQuery('');
    }
  }, [initialWorkId]);

  useEffect(() => {
    if (!isPopupOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsPopupOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isPopupOpen]);

  const filteredWorks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return CURRICULUM_LITERARY_WORKS.filter((work) => {
      if (
        selectedGrade !== 'ទាំងអស់' &&
        !work.gradeLevels.includes(selectedGrade)
      ) {
        return false;
      }
      if (selectedMovement !== 'ទាំងអស់' && work.movement !== selectedMovement) {
        return false;
      }
      if (!q) return true;
      return (
        work.title.toLowerCase().includes(q) ||
        work.author.toLowerCase().includes(q) ||
        work.genre.toLowerCase().includes(q) ||
        work.movement.toLowerCase().includes(q) ||
        work.historicalContext.toLowerCase().includes(q) ||
        work.mainCharacters.some(
          (c) =>
            c.name.toLowerCase().includes(q) ||
            c.traits.toLowerCase().includes(q)
        ) ||
        work.plotSummary.some((p) => p.toLowerCase().includes(q)) ||
        work.themesAndIdeology.some((t) => t.toLowerCase().includes(q)) ||
        work.baciiEssayAngles.some((b) => b.toLowerCase().includes(q))
      );
    });
  }, [selectedGrade, selectedMovement, searchQuery]);

  const activeWork: CurriculumLiteraryWork = useMemo(() => {
    const found = filteredWorks.find((w) => w.id === selectedId);
    return found ?? filteredWorks[0] ?? CURRICULUM_LITERARY_WORKS[0];
  }, [filteredWorks, selectedId]);

  const movementCounts = useMemo(() => {
    const map: Record<LiteraryMovement, number> = {
      ប្រជាប្រិយ: 0,
      ព្រាហ្មណ៍និយម: 0,
      ពុទ្ធនិយម: 0,
      ខេមរនិយម: 0,
    };
    for (const w of CURRICULUM_LITERARY_WORKS) {
      map[w.movement] += 1;
    }
    return map;
  }, []);

  const handleSelectWork = (workId: string) => {
    setSelectedId(workId);
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(max-width: 1023px)').matches
    ) {
      setIsPopupOpen(true);
    }
  };

  const handleStepWork = (dir: -1 | 1) => {
    if (filteredWorks.length <= 1) return;
    const idx = filteredWorks.findIndex((w) => w.id === activeWork.id);
    if (idx === -1) return;
    const nextIdx = (idx + dir + filteredWorks.length) % filteredWorks.length;
    setSelectedId(filteredWorks[nextIdx].id);
    modalBodyRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveSummaryNote = (work: CurriculumLiteraryWork) => {
    const noteContent = [
      `ថ្នាក់៖ ${work.gradeLevels.join(', ')} | ចលនា៖ ${work.movement} | ប្រភេទ៖ ${work.genre}`,
      `អ្នកនិពន្ធ៖ ${work.author} (${work.yearOrPeriod})`,
      '',
      `សង្គមបរិយាកាស៖ ${work.historicalContext}`,
      '',
      'ដំណើររឿងសង្ខេប៖',
      ...work.plotSummary,
      '',
      'តួអង្គសំខាន់ៗ៖',
      ...work.mainCharacters.map((c) => `- ${c.name} (${c.role})៖ ${c.traits}`),
      '',
      'ប្រធានរឿង មូលបញ្ហា និងឧត្តមគតិ៖',
      ...work.themesAndIdeology.map((t) => `- ${t}`),
      '',
      'គន្លឹះភស្តុតាងតែងសេចក្តីបាក់ឌុប៖',
      ...work.baciiEssayAngles.map((a) => `- ${a}`),
    ].join('\n');

    onSaveNote('reading', `សង្ខេបអក្សរសិល្ប៍៖ ${work.title}`, noteContent);
    setSavedWorkIds((prev) => (prev.includes(work.id) ? prev : [...prev, work.id]));
  };

  const renderDossier = (work: CurriculumLiteraryWork, inModal: boolean) => {
    const relatedEssays = (work.relatedEssayIds ?? [])
      .map((id) => ESSAY_MAP.get(id))
      .filter((e): e is NonNullable<typeof e> => Boolean(e));
    const isSaved = savedWorkIds.includes(work.id);

    return (
      <div className="space-y-6">
        {/* Header Metadata & Title */}
        <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#EFE6D6] dark:border-slate-800">
          <div className="min-w-0 flex-1">
            <div className="text-xs text-stone-600 dark:text-slate-300 leading-relaxed">
              <span className="font-mono font-bold text-[#128ab6] dark:text-sky-300 tabular-nums">
                ស្នាដៃទី {String(work.orderNumber).padStart(2, '0')}
              </span>
              <span aria-hidden="true"> · </span>
              <span className="font-bold text-stone-900 dark:text-white">
                {work.gradeLevels.join(' / ')}
              </span>
              <span aria-hidden="true"> · </span>
              <span className="font-semibold text-amber-800 dark:text-amber-300">
                ចលនា{work.movement}
              </span>
              <span aria-hidden="true"> · </span>
              <span>{work.genre}</span>
            </div>

            <h3 className="mt-2 text-xl sm:text-2xl font-bold tracking-tight text-stone-900 dark:text-white leading-snug">
              {work.title}
            </h3>

            <p className="mt-1.5 text-xs sm:text-[13px] text-stone-600 dark:text-slate-300">
              <span className="font-semibold text-stone-800 dark:text-slate-100">
                អ្នកនិពន្ធ៖ {work.author}
              </span>
              <span aria-hidden="true"> · </span>
              <span>កាលបរិច្ឆេទ / សម័យកាល៖ {work.yearOrPeriod}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {!inModal && (
              <button
                type="button"
                onClick={() => setIsPopupOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#DFD2BE] dark:border-slate-700 bg-[#FAF5EC] dark:bg-slate-800 px-3.5 py-2 text-xs font-bold text-stone-800 dark:text-slate-200 hover:bg-amber-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Maximize2 className="h-3.5 w-3.5" />
                <span>អានពេញអេក្រង់</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => handleSaveSummaryNote(work)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isSaved
                  ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                  : 'bg-[#06394d] text-white hover:bg-[#094e69] dark:bg-[#128ab6] dark:hover:bg-[#169ece]'
              }`}
            >
              {isSaved ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  <span>បានរក្សាទុកក្នុងកំណត់ត្រា</span>
                </>
              ) : (
                <>
                  <NotebookPen className="h-3.5 w-3.5" />
                  <span>រក្សាទុកសង្ខេប</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* 1. Historical Context */}
        <section className="rounded-2xl border border-[#E6DBC8] dark:border-slate-700 bg-[#FFFCF5] dark:bg-slate-900/60 p-4 sm:p-5 space-y-2">
          <h4 className="flex items-center gap-2 text-sm font-bold text-[#06394d] dark:text-sky-300">
            <BookOpen className="h-4 w-4 shrink-0" />
            <span>១. សង្គមបរិយាកាស និងប្រវត្តិស្នាដៃ</span>
          </h4>
          <p className="khmer-reading-prose khmer-notebook-paper text-stone-800 dark:text-slate-200 text-justify">
            {work.historicalContext}
          </p>
        </section>

        {/* 2. Plot Summary */}
        <section className="rounded-2xl border border-[#E6DBC8] dark:border-slate-700 bg-white dark:bg-[#141D2B] p-4 sm:p-5 space-y-3">
          <h4 className="flex items-center gap-2 text-sm font-bold text-amber-800 dark:text-amber-300">
            <FileText className="h-4 w-4 shrink-0" />
            <span>២. ដំណើររឿងសង្ខេបតាមលំដាប់ (ផ្តើម · តួ · បញ្ចប់)</span>
          </h4>
          <div className="khmer-notebook-paper rounded-xl bg-[#FFFCF5] dark:bg-slate-900/50 p-4 border border-[#EFE6D6] dark:border-slate-800">
            {work.plotSummary.map((para, idx) => (
              <p
                key={idx}
                className="khmer-reading-prose text-stone-900 dark:text-slate-100 indent-6 text-justify"
              >
                {para}
              </p>
            ))}
          </div>
        </section>

        {/* 3. Main Characters */}
        <section className="space-y-3">
          <h4 className="flex items-center gap-2 text-sm font-bold text-[#06394d] dark:text-sky-300">
            <Users className="h-4 w-4 shrink-0" />
            <span>៣. តួអង្គសំខាន់ៗ និងគុណសម្បត្តិ-គុណវិបត្តិ ({work.mainCharacters.length} តួអង្គ)</span>
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {work.mainCharacters.map((char, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-[#E6DBC8] dark:border-slate-700 bg-[#FAF5EC]/70 dark:bg-slate-800/50 p-3.5 space-y-1"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="text-sm font-bold text-stone-900 dark:text-white">
                    {char.name}
                  </span>
                  <span className="text-[11px] font-semibold text-[#128ab6] dark:text-sky-300">
                    {char.role}
                  </span>
                </div>
                <p className="text-xs sm:text-[13px] leading-relaxed text-stone-700 dark:text-slate-300">
                  {char.traits}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* 4 & 5. Themes / Ideology and Artistic / Moral Values */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <section className="rounded-2xl border border-[#E6DBC8] dark:border-slate-700 bg-[#FFFCF5] dark:bg-slate-900/50 p-4 space-y-2.5">
            <h4 className="text-sm font-bold text-indigo-800 dark:text-indigo-300">
              ៤. ប្រធានរឿង មូលបញ្ហា និងឧត្តមគតិ
            </h4>
            <ul className="space-y-2 text-xs sm:text-[13.5px] leading-relaxed text-stone-800 dark:text-slate-200 list-disc pl-4">
              {work.themesAndIdeology.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </section>

          <section className="rounded-2xl border border-[#E6DBC8] dark:border-slate-700 bg-[#FFFCF5] dark:bg-slate-900/50 p-4 space-y-2.5">
            <h4 className="text-sm font-bold text-emerald-800 dark:text-emerald-300">
              ៥. តម្លៃអប់រំ និងសិល្ប៍វិធីតែងនិពន្ធ
            </h4>
            <ul className="space-y-2 text-xs sm:text-[13.5px] leading-relaxed text-stone-800 dark:text-slate-200 list-disc pl-4">
              {work.artisticAndMoralValues.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </section>
        </div>

        {/* 6. BacII Essay Angles & Cross-links */}
        <section className="rounded-2xl border border-[#DCE5EE] dark:border-slate-700 bg-[#F4F8FB] dark:bg-slate-900/70 p-4 sm:p-5 space-y-3">
          <h4 className="flex items-center gap-2 text-sm font-bold text-[#06394d] dark:text-sky-300">
            <GraduationCap className="h-4 w-4 shrink-0" />
            <span>៦. គន្លឹះប្រើជាភស្តុតាងក្នុងតែងសេចក្តីបាក់ឌុប</span>
          </h4>
          <ul className="space-y-2 text-xs sm:text-[13.5px] leading-relaxed text-stone-800 dark:text-slate-200 list-disc pl-4">
            {work.baciiEssayAngles.map((angle, idx) => (
              <li key={idx}>{angle}</li>
            ))}
          </ul>

          {relatedEssays.length > 0 && onOpenEssay && (
            <div className="pt-3 border-t border-[#DCE5EE] dark:border-slate-800 space-y-2">
              <div className="text-xs font-bold text-stone-700 dark:text-slate-300">
                ប្រធានតែងសេចក្តីពាក់ព័ន្ធ (ចុចដើម្បីអានសំណេរគំរូពេញលេញ)៖
              </div>
              <div className="space-y-2">
                {relatedEssays.map((essay) => (
                  <button
                    key={essay.id}
                    type="button"
                    onClick={() => {
                      setIsPopupOpen(false);
                      onOpenEssay(essay.id);
                    }}
                    className="w-full flex items-center justify-between gap-3 rounded-xl border border-[#DCE5EE] dark:border-slate-700 bg-white dark:bg-slate-800/80 px-3.5 py-2.5 text-left hover:border-[#128ab6] dark:hover:border-sky-400 transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-[11px] font-mono font-bold text-[#128ab6] dark:text-sky-300 tabular-nums">
                        ប្រធានទី {String(essay.id).padStart(3, '0')} · {getEssayClassificationLabel(essay)}
                      </div>
                      <div className="mt-0.5 text-xs sm:text-[13px] font-semibold text-stone-900 dark:text-white line-clamp-2">
                        «{essay.prompt}»
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[#06394d] dark:text-sky-300 whitespace-nowrap shrink-0">
                      <span>បើកសំណេរ</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <section className="rounded-[22px] border border-[#E3D7C4] dark:border-slate-700/80 bg-[#FAF5EC] dark:bg-[#18202F] p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-stone-600 dark:text-slate-300 tabular-nums">
              <span className="inline-flex items-center gap-1 font-bold text-[#06394d] dark:text-sky-300">
                <BookMarked className="h-3.5 w-3.5" />
                កម្មវិធីសិក្សាក្រសួងអប់រំ (ថ្នាក់ទី៧–១២)
              </span>
              <span aria-hidden="true">·</span>
              <span>សរុប {CURRICULUM_LITERARY_WORKS.length} ស្នាដៃ</span>
              <span aria-hidden="true">·</span>
              <span>ប្រជាប្រិយ ({movementCounts['ប្រជាប្រិយ']})</span>
              <span aria-hidden="true">·</span>
              <span>ព្រាហ្មណ៍និយម ({movementCounts['ព្រាហ្មណ៍និយម']})</span>
              <span aria-hidden="true">·</span>
              <span>ពុទ្ធនិយម ({movementCounts['ពុទ្ធនិយម']})</span>
              <span aria-hidden="true">·</span>
              <span>ខេមរនិយម ({movementCounts['ខេមរនិយម']})</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-stone-900 dark:text-white">
              សិក្សាអត្ថបទអក្សរសិល្ប៍ ស្របតាមកម្មវិធីសិក្សា
            </h2>
            <p className="text-xs sm:text-sm text-stone-600 dark:text-slate-300">
              សង្ខេបដំណើររឿង តួអង្គ ប្រធានរឿង មូលបញ្ហា តម្លៃអប់រំ និងគន្លឹះភស្តុតាងសម្រាប់សរសេរតែងសេចក្តីប្រឡងសញ្ញាបត្រមធ្យមសិក្សាទុតិយភូមិ។
            </p>
          </div>
        </div>

        {/* Filters Row */}
        <div className="space-y-3 pt-2 border-t border-[#E6DBC8] dark:border-slate-700/80">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold text-stone-500 dark:text-slate-400 mr-1">
              កម្រិតថ្នាក់៖
            </span>
            {GRADE_FILTERS.map((grade) => {
              const active = selectedGrade === grade;
              return (
                <button
                  key={grade}
                  type="button"
                  onClick={() => setSelectedGrade(grade)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#06394d] text-white dark:bg-[#128ab6]'
                      : 'border border-[#DFD2BE] dark:border-slate-700 bg-white dark:bg-slate-800 text-stone-700 dark:text-slate-300 hover:bg-amber-50 dark:hover:bg-slate-700'
                  }`}
                >
                  {grade}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-bold text-stone-500 dark:text-slate-400 mr-1">
                ចលនាអក្សរសិល្ប៍៖
              </span>
              {MOVEMENT_FILTERS.map((mov) => {
                const active = selectedMovement === mov;
                return (
                  <button
                    key={mov}
                    type="button"
                    onClick={() => setSelectedMovement(mov)}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-amber-700 text-white dark:bg-amber-500 dark:text-stone-950'
                        : 'border border-[#DFD2BE] dark:border-slate-700 bg-white dark:bg-slate-800 text-stone-700 dark:text-slate-300 hover:bg-amber-50 dark:hover:bg-slate-700'
                    }`}
                  >
                    {mov}
                  </button>
                );
              })}
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ស្វែងរកឈ្មោះរឿង តួអង្គ អ្នកនិពន្ធ..."
                className="w-full rounded-xl border border-[#DFD2BE] dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-8 py-2 text-xs sm:text-sm text-stone-900 dark:text-white placeholder:text-stone-400 focus:border-[#128ab6] focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="សម្អាតពាក្យស្វែងរក"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 dark:hover:text-white cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Works Directory */}
        <aside className="lg:col-span-4 rounded-[22px] border border-[#E3D7C4] dark:border-slate-700/80 bg-white dark:bg-[#18202F] overflow-hidden shadow-xs">
          <div className="px-4 py-3 border-b border-[#EFE6D6] dark:border-slate-800 bg-[#FAF5EC]/80 dark:bg-slate-900/60 flex items-center justify-between text-xs">
            <span className="font-bold text-stone-800 dark:text-slate-200">
              បញ្ជីស្នាដៃអក្សរសិល្ប៍
            </span>
            <span className="font-mono font-bold text-[#128ab6] dark:text-sky-300 tabular-nums">
              {filteredWorks.length} / {CURRICULUM_LITERARY_WORKS.length} រឿង
            </span>
          </div>

          <div className="divide-y divide-[#EFE6D6] dark:divide-slate-800 max-h-[680px] overflow-y-auto">
            {filteredWorks.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <p className="text-sm text-stone-600 dark:text-slate-300">
                  មិនមានស្នាដៃត្រូវនឹងលក្ខខណ្ឌស្វែងរកទេ។
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedGrade('ទាំងអស់');
                    setSelectedMovement('ទាំងអស់');
                    setSearchQuery('');
                  }}
                  className="rounded-lg bg-[#06394d] text-white px-3.5 py-1.5 text-xs font-bold cursor-pointer"
                >
                  បង្ហាញស្នាដៃទាំងអស់
                </button>
              </div>
            ) : (
              filteredWorks.map((work) => {
                const isActive = work.id === activeWork.id;
                const isSaved = savedWorkIds.includes(work.id);
                return (
                  <button
                    key={work.id}
                    type="button"
                    onClick={() => handleSelectWork(work.id)}
                    className={`w-full px-4 py-3.5 text-left transition-colors cursor-pointer min-h-[58px] ${
                      isActive
                        ? 'bg-[#EAF4FA] dark:bg-[#128ab6]/20'
                        : 'hover:bg-[#FAF5EC] dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] text-stone-500 dark:text-slate-400">
                      <span className="font-mono font-bold text-[#128ab6] dark:text-sky-300 tabular-nums whitespace-nowrap">
                        ទី {String(work.orderNumber).padStart(2, '0')}
                      </span>
                      <span className="truncate font-medium">
                        {work.gradeLevels.join(', ')} · {work.movement}
                      </span>
                    </div>
                    <div className="mt-1 flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p
                          className={`text-sm leading-snug ${
                            isActive
                              ? 'text-[#06394d] dark:text-white font-bold'
                              : 'text-stone-900 dark:text-slate-100 font-semibold'
                          }`}
                        >
                          {work.title}
                        </p>
                        <p className="mt-0.5 text-[11px] text-stone-500 dark:text-slate-400 truncate">
                          {work.author}
                        </p>
                      </div>
                      <div className="mt-0.5 flex items-center gap-1 shrink-0">
                        {isSaved && (
                          <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                        )}
                        <ChevronRight className="h-4 w-4 text-stone-400 dark:text-slate-500" />
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Right Detail Dossier */}
        <section className="hidden lg:block lg:col-span-8 rounded-[22px] border border-[#E3D7C4] dark:border-slate-700/80 bg-white dark:bg-[#18202F] p-6 shadow-xs">
          {renderDossier(activeWork, false)}
        </section>
      </div>

      {/* Fullscreen / Mobile Reading Portal */}
      {isPopupOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={activeWork.title}
            onClick={() => setIsPopupOpen(false)}
            className="fixed inset-0 z-[100] flex items-stretch sm:items-center justify-center bg-stone-950/65 backdrop-blur-xs p-0 sm:p-6"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full h-[100dvh] sm:h-auto sm:max-h-[90dvh] sm:max-w-4xl flex flex-col rounded-none sm:rounded-[26px] border-0 sm:border border-[#DFD2BE] dark:border-slate-700 bg-[#FFFDF9] dark:bg-[#131A26] text-stone-900 dark:text-white shadow-2xl overflow-hidden"
            >
              <div className="shrink-0 flex items-center justify-between gap-3 px-4 sm:px-6 py-3 border-b border-[#E6DBC8] dark:border-slate-800 bg-[#FAF5EC] dark:bg-[#101622]">
                <div className="min-w-0 flex items-center gap-2 text-xs">
                  <span className="font-mono font-bold text-[#128ab6] dark:text-sky-300 tabular-nums whitespace-nowrap">
                    ស្នាដៃទី {String(activeWork.orderNumber).padStart(2, '0')}
                  </span>
                  <span aria-hidden="true" className="text-stone-400">
                    ·
                  </span>
                  <span className="truncate font-bold text-stone-800 dark:text-slate-200">
                    {activeWork.title}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {filteredWorks.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleStepWork(-1)}
                        aria-label="ស្នាដៃមុន"
                        className="inline-flex items-center justify-center min-h-[40px] min-w-[40px] rounded-xl border border-[#DFD2BE] dark:border-slate-700 bg-white dark:bg-slate-800 text-stone-700 dark:text-white hover:bg-amber-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStepWork(1)}
                        aria-label="ស្នាដៃបន្ទាប់"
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
                    className="inline-flex items-center gap-1.5 min-h-[40px] rounded-xl bg-[#06394d] text-white dark:bg-[#128ab6] px-3.5 text-xs font-bold hover:bg-[#094e69] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                    <span>បិទ</span>
                  </button>
                </div>
              </div>

              <div
                ref={modalBodyRef}
                className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-7"
              >
                {renderDossier(activeWork, true)}
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
