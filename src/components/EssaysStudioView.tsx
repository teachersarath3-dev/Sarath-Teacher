import {
  BookOpenCheck,
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  FileText,
  Maximize2,
  PenLine,
  Search,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ALL_ESSAYS } from '../data/essays100';
import {
  CANONICAL_ESSAY_GROUPS,
  ESSAY_TOPIC_NATURES,
  getCanonicalEssayGroup,
  getCanonicalGroupLabel,
  getDiscussionSubMode,
  getEssayClassificationLabel,
  getEssayTopicNature,
  isAnalyticalGroup,
  type CanonicalEssayGroup,
  type EssayTopicNature,
} from '../data/essayClassification';
import {
  MOEYS_SCORING_RUBRICS,
  MOEYS_TYPE_GUIDES,
  NGS_INTRO_TECHNIQUES,
} from '../data/moeysRubricsAndGuides';
import type {
  EssayCategory,
  EssayPrompt,
  EssayType,
  GradeLevel,
  KhmerNoteCategory,
  SubjectId,
} from '../types';
import { ColorCodedOutline, StructuredSampleEssay } from './EssayStandardRenderer';
import EssayTipsGuidePanel from './EssayTipsGuidePanel';

interface EssaysStudioViewProps {
  practicedEssayIds: number[];
  essayDrafts: Record<number, string>;
  onSaveEssayDraft: (essayId: number, text: string) => void;
  onTogglePracticedEssay: (essayId: number) => void;
  onSaveNote?: (
    subjectId: SubjectId | KhmerNoteCategory,
    title: string,
    content: string
  ) => void;
  initialEssayId?: number | null;
  articleReadCounts?: Record<string, number>;
  onRecordEssayRead?: (essayId: number) => void;
}

const GRADE_FILTERS: ('ទាំងអស់' | GradeLevel)[] = [
  'ទាំងអស់',
  'ថ្នាក់ទី៧',
  'ថ្នាក់ទី៨',
  'ថ្នាក់ទី៩',
  'ថ្នាក់ទី១០',
  'ថ្នាក់ទី១១',
  'ថ្នាក់ទី១២',
];

const ESSAY_GROUPS: ('ទាំងអស់' | CanonicalEssayGroup)[] = [
  'ទាំងអស់',
  ...CANONICAL_ESSAY_GROUPS,
];

type AnalyticalSubFilter =
  | 'ទាំងអស់'
  | EssayTopicNature
  | 'ពិភាក្សាសុទ្ធ'
  | 'ពិភាក្សាប្រៀបធៀប';

const CATEGORIES: ('ទាំងអស់' | EssayCategory)[] = [
  'ទាំងអស់',
  'ការសិក្សា និងចំណេះវិជ្ជា',
  'គុណធម៌ និងសីលធម៌',
  'គ្រួសារ និងមិត្តភាព',
  'ការងារ និងការព្យាយាម',
  'សង្គម វប្បធម៌ និងជាតិ',
  'បរិស្ថាន សុខភាព និងបច្ចេកវិទ្យា',
];

function getPracticePlaceholder(type: EssayType): string {
  if (type === 'ពិពណ៌នា') {
    return 'សូមសរសេរតាមលំដាប់៖ ១. សេចក្តីផ្តើម (ពេលវេលា ទីកន្លែង) → ២. តួសេចក្តី (រៀបរាប់ពីឆ្ងាយមកជិត ឬមុន-កំពុង-ក្រោយ ប្រើញ្ញាណទាំង៥) → ៣. សេចក្តីបញ្ចប់ (ចំណាប់អារម្មណ៍)...';
  }
  if (type === 'សរសេរសំបុត្រ') {
    return 'សូមសរសេរតាមទម្រង់សំបុត្រ៖ ១. កាលបរិច្ឆេទ និងទីកន្លែង → ២. ពាក្យគោរព និងសួរសុខទុក្ខ → ៣. តួសំបុត្រ (គោលបំណងចម្បង) → ៤. ពាក្យជូនពរ និងហត្ថលេខា...';
  }
  if (type === 'អត្ថាធិប្បាយពិភាក្សាសុទ្ធ' || type === 'អត្ថាធិប្បាយពិភាក្សាប្រៀបធៀប') {
    return 'សូមសរសេរតាមលំដាប់៖ I. សេចក្តីផ្តើម (លំនាំ ចំណូល ចំណោទបែបពិភាក្សា) → II. តួសេចក្តី (ឃ្លាភ្ជាប់ → ពន្យល់ពាក្យ-ន័យ → ១. មតិស្រប + សរុប → ២. មតិផ្ទុយ + សរុប → ៣. សំយោគមតិ ក. ខ. គ.) → III. សេចក្តីបញ្ចប់...';
  }
  if (type === 'អត្ថាធិប្បាយប្រៀបធៀប') {
    return 'សូមសរសេរតាមលំដាប់៖ ក. ផ្តើមសេចក្តី (១.០០) → ខ. តួសេចក្តី (៧.០០៖ ឃ្លាភ្ជាប់-ពាក្យ-ន័យ → + លក្ខណៈដូចគ្នា ២.០០ → + លក្ខណៈខុសគ្នា ២.០០ → – សរុបមតិ ១.០០) → គ. បញ្ចប់សេចក្តី (១.០០) + រចនាបថ (១.០០)...';
  }
  return 'សូមសរសេរតាមលំដាប់ (ចុះបន្ទាត់ ០៦ ឬ ០៧ ដង)៖ I. សេចក្តីផ្តើម (ចុះបន្ទាត់ ០២ ដង៖ លំនាំ + ចំណូល · ចំណោទ) → II. តួសេចក្តី (១. ឃ្លាភ្ជាប់ · ២. ពន្យល់ពាក្យ · ៣. ពន្យល់ន័យ · ៤. បកស្រាយ៖ គំនិតសំខាន់-សង្គម-ប្រវត្តិសាស្ត្រ-អក្សរសិល្ប៍ ៣ រឿងជានិច្ច · ៥. សរុប) → III. បញ្ចប់សេចក្តី (១. វាយតម្លៃប្រធាន · ២. មតិផ្ទាល់ខ្លួន)...';
}

export default function EssaysStudioView({
  practicedEssayIds,
  essayDrafts,
  onSaveEssayDraft,
  onTogglePracticedEssay,
  onSaveNote,
  initialEssayId = null,
  articleReadCounts = {},
  onRecordEssayRead = () => {},
}: EssaysStudioViewProps) {
  const [selectedGrade, setSelectedGrade] = useState<'ទាំងអស់' | GradeLevel>('ទាំងអស់');
  const [selectedType, setSelectedType] = useState<'ទាំងអស់' | CanonicalEssayGroup>('ទាំងអស់');
  const [selectedSubFilter, setSelectedSubFilter] = useState<AnalyticalSubFilter>('ទាំងអស់');
  const [selectedCategory, setSelectedCategory] = useState<'ទាំងអស់' | EssayCategory>('ទាំងអស់');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<number>(initialEssayId ?? 1);
  const [detailTab, setDetailTab] = useState<'outline' | 'sample' | 'practice'>('sample');
  const [showRulesGuide, setShowRulesGuide] = useState(false);
  const [showTipsGuide, setShowTipsGuide] = useState(false);
  const [isPopupOpen, setIsPopupOpen] = useState(false);
  const modalBodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (initialEssayId) {
      setSelectedId(initialEssayId);
      setSelectedGrade('ទាំងអស់');
      setSelectedType('ទាំងអស់');
      setSelectedSubFilter('ទាំងអស់');
      setSelectedCategory('ទាំងអស់');
      setSearchQuery('');
      setIsPopupOpen(true);
      onRecordEssayRead(initialEssayId);
    }
  }, [initialEssayId, onRecordEssayRead]);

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

  useEffect(() => {
    if (isPopupOpen && modalBodyRef.current) {
      modalBodyRef.current.scrollTop = 0;
    }
  }, [isPopupOpen, selectedId, detailTab]);

  const gradeCounts = useMemo(() => {
    const map: Record<string, number> = { 'ទាំងអស់': ALL_ESSAYS.length };
    for (const g of GRADE_FILTERS) {
      if (g !== 'ទាំងអស់') {
        map[g] = ALL_ESSAYS.filter((e) => e.gradeLevels.includes(g)).length;
      }
    }
    return map;
  }, []);

  const gradePool = useMemo(() => {
    return selectedGrade === 'ទាំងអស់'
      ? ALL_ESSAYS
      : ALL_ESSAYS.filter((e) => e.gradeLevels.includes(selectedGrade));
  }, [selectedGrade]);

  const availableGroupsInGrade = useMemo(() => {
    const present = new Set(gradePool.map((e) => getCanonicalEssayGroup(e.essayType)));
    return ESSAY_GROUPS.filter((g) => g === 'ទាំងអស់' || present.has(g));
  }, [gradePool]);

  const groupCountsInGrade = useMemo(() => {
    const map: Record<string, number> = { 'ទាំងអស់': gradePool.length };
    for (const e of gradePool) {
      const g = getCanonicalEssayGroup(e.essayType);
      map[g] = (map[g] ?? 0) + 1;
    }
    return map;
  }, [gradePool]);

  const availableSubFilters = useMemo(() => {
    if (selectedType !== 'ទាំងអស់' && !isAnalyticalGroup(selectedType)) {
      return [] as Array<{ id: AnalyticalSubFilter; label: string; count: number }>;
    }
    const basePool =
      selectedType === 'ទាំងអស់'
        ? gradePool.filter((e) => isAnalyticalGroup(getCanonicalEssayGroup(e.essayType)))
        : gradePool.filter((e) => getCanonicalEssayGroup(e.essayType) === selectedType);

    const opts: Array<{ id: AnalyticalSubFilter; label: string; count: number }> = [
      { id: 'ទាំងអស់', label: 'ទាំងអស់', count: basePool.length },
    ];

    if (selectedType === 'អត្ថាធិប្បាយបែបពិភាក្សា') {
      const pureCount = basePool.filter((e) => getDiscussionSubMode(e) === 'ពិភាក្សាសុទ្ធ').length;
      const cmpCount = basePool.filter((e) => getDiscussionSubMode(e) === 'ពិភាក្សាប្រៀបធៀប').length;
      if (pureCount > 0) opts.push({ id: 'ពិភាក្សាសុទ្ធ', label: 'ពិភាក្សាសុទ្ធ', count: pureCount });
      if (cmpCount > 0) opts.push({ id: 'ពិភាក្សាប្រៀបធៀប', label: 'ពិភាក្សាប្រៀបធៀប', count: cmpCount });
    }

    for (const nat of ESSAY_TOPIC_NATURES) {
      const count = basePool.filter((e) => getEssayTopicNature(e) === nat).length;
      if (count > 0) {
        opts.push({ id: nat, label: nat, count });
      }
    }

    return opts.length > 1 ? opts : [];
  }, [gradePool, selectedType]);

  const filteredEssays = useMemo(() => {
    return gradePool.filter((e) => {
      const group = getCanonicalEssayGroup(e.essayType);
      if (selectedType !== 'ទាំងអស់' && group !== selectedType) {
        return false;
      }
      if (selectedSubFilter !== 'ទាំងអស់') {
        if (
          selectedSubFilter === 'ពិភាក្សាសុទ្ធ' ||
          selectedSubFilter === 'ពិភាក្សាប្រៀបធៀប'
        ) {
          if (getDiscussionSubMode(e) !== selectedSubFilter) return false;
        } else {
          if (!isAnalyticalGroup(group)) return false;
          if (getEssayTopicNature(e) !== selectedSubFilter) return false;
        }
      }
      if (selectedCategory !== 'ទាំងអស់' && e.category !== selectedCategory) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        return (
          e.prompt.toLowerCase().includes(q) ||
          e.source.toLowerCase().includes(q) ||
          e.essayType.toLowerCase().includes(q) ||
          getCanonicalGroupLabel(group, true).toLowerCase().includes(q) ||
          getEssayTopicNature(e).toLowerCase().includes(q) ||
          (e.subTypeLabel?.toLowerCase().includes(q) ?? false) ||
          e.gradeLevels.some((g) => g.toLowerCase().includes(q)) ||
          String(e.id).includes(q)
        );
      }
      return true;
    });
  }, [gradePool, selectedType, selectedSubFilter, selectedCategory, searchQuery]);

  const activeEssay: EssayPrompt = useMemo(() => {
    const foundInFiltered = filteredEssays.find((e) => e.id === selectedId);
    if (foundInFiltered) return foundInFiltered;
    return filteredEssays[0] ?? ALL_ESSAYS.find((e) => e.id === selectedId) ?? ALL_ESSAYS[0];
  }, [filteredEssays, selectedId]);

  const handleSelectGrade = (grade: 'ទាំងអស់' | GradeLevel) => {
    setSelectedGrade(grade);
    const nextPool =
      grade === 'ទាំងអស់'
        ? ALL_ESSAYS
        : ALL_ESSAYS.filter((e) => e.gradeLevels.includes(grade));
    const presentGroups = new Set(nextPool.map((e) => getCanonicalEssayGroup(e.essayType)));
    const nextGroup =
      selectedType !== 'ទាំងអស់' && !presentGroups.has(selectedType)
        ? 'ទាំងអស់'
        : selectedType;
    if (nextGroup !== selectedType) {
      setSelectedType('ទាំងអស់');
    }
    setSelectedSubFilter('ទាំងអស់');
    const matching = nextPool.filter(
      (e) =>
        (nextGroup === 'ទាំងអស់' || getCanonicalEssayGroup(e.essayType) === nextGroup) &&
        (selectedCategory === 'ទាំងអស់' || e.category === selectedCategory)
    );
    if (matching.length > 0 && !matching.some((e) => e.id === selectedId)) {
      setSelectedId(matching[0].id);
    }
  };

  const handleSelectType = (group: 'ទាំងអស់' | CanonicalEssayGroup) => {
    setSelectedType(group);
    setSelectedSubFilter('ទាំងអស់');
  };

  const handleSelectPrompt = (id: number) => {
    setSelectedId(id);
    setIsPopupOpen(true);
    onRecordEssayRead(id);
  };

  const activeFilteredIndex = useMemo(
    () => filteredEssays.findIndex((e) => e.id === activeEssay.id),
    [filteredEssays, activeEssay.id]
  );

  const handleStepPrompt = (delta: number) => {
    if (filteredEssays.length === 0) return;
    const currentIdx = activeFilteredIndex >= 0 ? activeFilteredIndex : 0;
    const nextIdx =
      (currentIdx + delta + filteredEssays.length) % filteredEssays.length;
    const nextEssay = filteredEssays[nextIdx];
    setSelectedId(nextEssay.id);
    onRecordEssayRead(nextEssay.id);
  };

  const currentDraft = essayDrafts[activeEssay.id] ?? '';
  const isPracticed = practicedEssayIds.includes(activeEssay.id);
  const wordCount = currentDraft.trim() ? currentDraft.trim().split(/\s+/).length : 0;
  const activeEssayReads = articleReadCounts[`essay_${activeEssay.id}`] ?? 0;

  return (
    <div className="space-y-5">
      {/* Header & Standard MoEYS Essay Structure Drawer */}
      <div className="rounded-[22px] border border-[#E3D7C4] dark:border-slate-700/80 bg-white dark:bg-[#18202F] p-5 sm:p-6 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <h2 className="text-lg sm:text-xl font-bold text-stone-900 dark:text-white">
              តែងសេចក្តីតាមកម្រិតថ្នាក់ (ទី៧ – ទី១២) និងស្តង់ដារបាក់ឌុប ({ALL_ESSAYS.length} ប្រធាន)
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-stone-600 dark:text-slate-300 leading-relaxed">
              ចងក្រងតាមសៀវភៅវិធីសាស្ត្រក្រសួងអប់រំ យុវជន និងកីឡា និងឯកសារវិទ្យាល័យព្រះស៊ីសុវត្ថិ (NGS) — ១-អត្ថាធិប្បាយបែបពន្យល់ (ពាក្យស្លោក សុភាសិត អក្សរសិល្ប៍ ទស្សនៈ) · ២-អត្ថាធិប្បាយបែបពិភាក្សា · ៣-អត្ថាធិប្បាយបែបប្រៀបធៀប (ព្រមទាំង ពិពណ៌នា និងសរសេរសំបុត្រ ថ្នាក់ទី៧–៨)។
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 px-3 py-1.5 text-xs font-bold text-emerald-800 dark:text-emerald-300 tabular-nums">
              បានអនុវត្ត {practicedEssayIds.length} / {ALL_ESSAYS.length} ប្រធាន
            </span>
            <button
              type="button"
              onClick={() => setShowTipsGuide((v) => !v)}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                showTipsGuide
                  ? 'bg-indigo-700 text-white hover:bg-indigo-800'
                  : 'border border-indigo-200 dark:border-indigo-700 bg-indigo-50/80 dark:bg-indigo-950/35 text-indigo-800 dark:text-indigo-200 hover:bg-indigo-100'
              }`}
            >
              {showTipsGuide ? 'លាក់គន្លឹះតែងសេចក្តី' : 'គន្លឹះតែងសេចក្តី (៣ បែប)'}
            </button>
            <button
              type="button"
              onClick={() => setShowRulesGuide((v) => !v)}
              className="rounded-xl border border-[#DFD2BE] dark:border-slate-700 bg-[#FAF5EC] dark:bg-slate-800 px-3.5 py-2 text-xs font-bold text-stone-800 dark:text-white hover:bg-amber-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {showRulesGuide ? 'លាក់ក្បួនខ្នាត និងអត្រាកំណែ' : 'ក្បួនខ្នាត និងអត្រាកំណែ MoEYS'}
            </button>
          </div>
        </div>

        {showRulesGuide && (
          <div className="mt-5 pt-5 border-t border-[#EFE6D6] dark:border-slate-800 space-y-5 text-xs leading-relaxed">
            <div>
              <h3 className="text-sm font-bold text-indigo-800 dark:text-indigo-300 mb-3">
                ក. គម្រោងតែងសេចក្តីតាមប្រភេទ (ថ្នាក់ទី៧ – ទី១២)
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {MOEYS_TYPE_GUIDES.map((guide) => (
                  <div
                    key={guide.id}
                    className="rounded-2xl bg-[#FAF5EC] dark:bg-slate-900/60 p-4 border border-[#E3D7C4] dark:border-slate-700 space-y-2"
                  >
                    <div className="font-bold text-indigo-700 dark:text-amber-300">
                      {guide.canonicalTitle}
                    </div>
                    {guide.subTypes && guide.subTypes.length > 0 && (
                      <div className="text-[11px] font-bold text-[#128ab6] dark:text-sky-300">
                        {guide.subTypes.join(' · ')}
                      </div>
                    )}
                    <div className="text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                      {guide.targetGrades.join(' · ')}
                    </div>
                    <p className="text-stone-700 dark:text-slate-300">
                      {guide.description}
                    </p>
                    <div className="space-y-1.5 pt-1 border-t border-[#E3D7C4] dark:border-slate-700">
                      {guide.parts.map((part) => (
                        <div key={part.title}>
                          <div className="font-bold text-stone-900 dark:text-white">
                            {part.title} ({part.ratio})
                          </div>
                          <ul className="pl-3 text-stone-700 dark:text-slate-300 space-y-0.5">
                            {part.steps.map((s, i) => (
                              <li key={i}>• {s}</li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-sm font-bold text-emerald-800 dark:text-emerald-300 mb-3">
                ខ. អត្រាកំណែស្តង់ដារក្រសួងអប់រំ យុវជន និងកីឡា
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {MOEYS_SCORING_RUBRICS.map((rubric) => (
                  <div
                    key={rubric.id}
                    className="rounded-2xl bg-emerald-50/75 dark:bg-emerald-950/25 p-4 border border-emerald-200 dark:border-emerald-800/60 space-y-2"
                  >
                    <div className="font-bold text-stone-900 dark:text-white">
                      {rubric.title}
                    </div>
                    <div className="text-[11px] text-emerald-800 dark:text-emerald-300 tabular-nums font-semibold">
                      {rubric.grades} · {rubric.duration} · សរុប {rubric.totalPoints} ពិន្ទុ
                    </div>
                    <ul className="space-y-1 pt-1 text-stone-800 dark:text-slate-200">
                      {rubric.breakdown.map((b) => (
                        <li key={b.label} className="flex items-start justify-between gap-2">
                          <span>{b.label}</span>
                          <span className="font-mono font-bold text-emerald-700 dark:text-emerald-300 shrink-0 tabular-nums">
                            {b.points}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-sm font-bold text-amber-800 dark:text-amber-300 mb-3">
                គ. របៀបផ្តើមសេចក្តី ទាំង ៣ បែប (វិទ្យាល័យព្រះស៊ីសុវត្ថិ NGS)
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                {NGS_INTRO_TECHNIQUES.map((tech) => (
                  <div
                    key={tech.id}
                    className="rounded-2xl bg-amber-50/75 dark:bg-amber-950/25 p-4 border border-amber-200 dark:border-amber-800/60 space-y-2"
                  >
                    <div className="font-bold text-amber-900 dark:text-amber-300">
                      {tech.title}
                    </div>
                    <p className="text-stone-800 dark:text-slate-200">
                      {tech.description}
                    </p>
                    <p className="pt-1.5 border-t border-amber-200 dark:border-amber-800/50 text-[11px] text-stone-600 dark:text-slate-300 leading-relaxed">
                      {tech.example}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {showTipsGuide && (
        <EssayTipsGuidePanel
          onSaveNote={(subjectId, title, content) =>
            onSaveNote?.(subjectId, title, content)
          }
        />
      )}

      {/* Primary Grade-Level Selector Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="ជ្រើសរើសកម្រិតថ្នាក់"
          className="flex flex-wrap items-center gap-1 rounded-xl bg-white dark:bg-[#18202F] p-1.5 border border-[#E3D7C4] dark:border-slate-700 shadow-xs"
        >
          {GRADE_FILTERS.map((grade) => {
            const active = selectedGrade === grade;
            return (
              <button
                key={grade}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleSelectGrade(grade)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-indigo-700 text-white shadow-xs dark:bg-indigo-500'
                    : 'text-stone-700 dark:text-slate-300 hover:text-stone-950 dark:hover:text-white hover:bg-[#FAF5EC] dark:hover:bg-slate-800'
                }`}
              >
                {grade}{' '}
                <span className="opacity-75 font-mono text-[11px] tabular-nums">
                  ({gradeCounts[grade] ?? 0})
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400 dark:text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ស្វែងរកប្រធាន តួអង្គ ឬលេខ..."
            className="w-full rounded-xl border border-[#DFD2BE] dark:border-slate-700 bg-white dark:bg-[#18202F] py-2 pl-10 pr-4 text-xs font-medium text-stone-900 dark:text-white placeholder:text-stone-400 dark:placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Secondary Filters: Canonical 3 Analytical Essay Types + Sub-Focus + Category */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 rounded-xl bg-[#F5EFE4] dark:bg-slate-900 p-1 border border-[#E3D7C4] dark:border-slate-700">
            {availableGroupsInGrade.map((group) => (
              <button
                key={group}
                type="button"
                onClick={() => handleSelectType(group)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedType === group
                    ? 'bg-amber-700 text-white dark:bg-amber-500 dark:text-stone-950 shadow-xs'
                    : 'text-stone-700 dark:text-slate-300 hover:text-stone-950 dark:hover:text-white'
                }`}
              >
                {group === 'ទាំងអស់' ? 'ទាំងអស់' : getCanonicalGroupLabel(group, true)}{' '}
                <span className="opacity-75 font-mono text-[11px] tabular-nums">
                  ({groupCountsInGrade[group] ?? 0})
                </span>
              </button>
            ))}
          </div>

          <select
            aria-label="ត្រងតាមប្រធានបទរួម"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value as 'ទាំងអស់' | EssayCategory)}
            className="rounded-xl border border-[#DFD2BE] dark:border-slate-700 bg-white dark:bg-[#18202F] px-3.5 py-2 text-xs font-bold text-stone-800 dark:text-white focus:outline-none cursor-pointer"
          >
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                ប្រធានបទ៖ {cat}
              </option>
            ))}
          </select>
        </div>

        {availableSubFilters.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-white dark:bg-[#18202F] px-3 py-2 border border-[#E3D7C4] dark:border-slate-700/80">
            <span className="text-[11px] font-bold text-stone-500 dark:text-slate-400 mr-1 whitespace-nowrap">
              ប្រភេទប្រធានរង៖
            </span>
            {availableSubFilters.map((sub) => {
              const active = selectedSubFilter === sub.id;
              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => setSelectedSubFilter(sub.id)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#06394d] text-white dark:bg-[#128ab6]'
                      : 'bg-[#FAF5EC] dark:bg-slate-800 text-stone-700 dark:text-slate-200 hover:bg-amber-50 dark:hover:bg-slate-700'
                  }`}
                >
                  {sub.label}{' '}
                  <span className="opacity-75 font-mono text-[11px] tabular-nums">
                    ({sub.count})
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Prompt Directory */}
        <aside className="lg:col-span-4 rounded-[22px] border border-[#E3D7C4] dark:border-slate-700/80 bg-white dark:bg-[#18202F] overflow-hidden shadow-xs">
          <div className="px-4 py-3 bg-[#F6C453]/90 dark:bg-amber-500/20 border-b border-[#E3B842] dark:border-amber-700/50 flex items-center justify-between gap-2 text-xs font-bold text-stone-950 dark:text-amber-200">
            <span>
              បញ្ជីប្រធាន ({selectedGrade})
              <span className="lg:hidden font-normal"> · ចុចដើម្បីបើកអាន</span>
            </span>
            <span className="font-mono tabular-nums whitespace-nowrap">
              {filteredEssays.length} ប្រធាន
            </span>
          </div>
          <div className="max-h-[75vh] lg:max-h-[700px] overflow-y-auto divide-y divide-[#EFE6D6] dark:divide-slate-800">
            {filteredEssays.length === 0 ? (
              <div className="p-8 text-center text-xs text-stone-500 dark:text-slate-400 space-y-2">
                <p>មិនមានប្រធានត្រូវនឹងលក្ខខណ្ឌស្វែងរកទេ។</p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedGrade('ទាំងអស់');
                    setSelectedType('ទាំងអស់');
                    setSelectedSubFilter('ទាំងអស់');
                    setSelectedCategory('ទាំងអស់');
                    setSearchQuery('');
                  }}
                  className="text-indigo-700 dark:text-amber-300 font-bold underline cursor-pointer"
                >
                  បង្ហាញប្រធានទាំងអស់វិញ
                </button>
              </div>
            ) : (
              filteredEssays.map((item) => {
                const isActive = item.id === activeEssay.id;
                const done = practicedEssayIds.includes(item.id);
                const essayReads = articleReadCounts[`essay_${item.id}`] ?? 0;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectPrompt(item.id)}
                    className={`w-full px-4 py-3.5 text-left transition-colors cursor-pointer min-h-[56px] ${
                      isActive
                        ? 'bg-indigo-50 dark:bg-indigo-950/40'
                        : 'hover:bg-[#FAF5EC] dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] text-stone-500 dark:text-slate-400">
                      <span className="font-mono font-bold text-indigo-700 dark:text-amber-300 tabular-nums whitespace-nowrap">
                        ទី {String(item.id).padStart(3, '0')}
                        {item.isMoeysCurriculum ? ' · ស្តង់ដារ' : ''}
                      </span>
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="truncate font-medium">
                          {item.gradeLevels.join(', ')} · {getEssayClassificationLabel(item)}
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono text-stone-500 dark:text-slate-400 tabular-nums shrink-0">
                          <Eye className="h-3 w-3" />
                          {essayReads}
                        </span>
                      </div>
                    </div>
                    <div className="mt-1 flex items-start justify-between gap-2">
                      <p
                        className={`text-sm leading-snug ${
                          isActive
                            ? 'text-indigo-950 dark:text-white font-bold'
                            : 'text-stone-900 dark:text-slate-100 font-semibold'
                        }`}
                      >
                        {item.prompt}
                      </p>
                      <div className="mt-0.5 flex items-center gap-1 shrink-0">
                        {done && (
                          <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                        )}
                        <ChevronRight className="h-4 w-4 text-stone-400 dark:text-slate-400" />
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Right Essay Detail & Practice Workspace */}
        <section className="hidden lg:block lg:col-span-8 rounded-[22px] border border-[#E3D7C4] dark:border-slate-700/80 bg-white dark:bg-[#18202F] p-6 shadow-xs space-y-5">
          {/* Active Essay Header */}
          <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#EFE6D6] dark:border-slate-800">
            <div>
              <div className="text-xs text-stone-600 dark:text-slate-300 leading-relaxed">
                <span className="font-mono font-bold text-indigo-700 dark:text-amber-300 tabular-nums">
                  ប្រធានទី {String(activeEssay.id).padStart(3, '0')}
                </span>
                <span aria-hidden="true"> · </span>
                <span className="font-bold text-stone-900 dark:text-white">
                  {activeEssay.gradeLevels.join(' / ')}
                </span>
                <span aria-hidden="true"> · </span>
                <span className="font-semibold text-amber-800 dark:text-amber-200">
                  {getEssayClassificationLabel(activeEssay)}
                </span>
                {activeEssay.subTypeLabel && (
                  <>
                    <span aria-hidden="true"> · </span>
                    <span>{activeEssay.subTypeLabel}</span>
                  </>
                )}
                <span aria-hidden="true"> · </span>
                <span>ប្រភព៖ {activeEssay.source}</span>
                <span aria-hidden="true"> · </span>
                <span className="inline-flex items-center gap-1 font-mono font-bold text-amber-800 dark:text-amber-300 tabular-nums">
                  <Eye className="h-3.5 w-3.5" />
                  អ្នកចូលអាន {activeEssayReads} នាក់
                </span>
              </div>
              <h3 className="mt-2 text-xl font-bold leading-snug text-stone-900 dark:text-white">
                «{activeEssay.prompt}»
              </h3>
              {activeEssay.examRubricHint && (
                <p className="mt-1 text-xs font-medium text-emerald-700 dark:text-emerald-300 tabular-nums">
                  ខ្នាតពិន្ទុណែនាំ៖ {activeEssay.examRubricHint}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  onRecordEssayRead(activeEssay.id);
                  setIsPopupOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#DFD2BE] dark:border-slate-700 bg-[#FAF5EC] dark:bg-slate-800 px-3.5 py-2 text-xs font-bold text-stone-800 dark:text-slate-200 hover:bg-amber-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Maximize2 className="h-3.5 w-3.5" />
                អានពេញអេក្រង់
              </button>
              <button
                type="button"
                onClick={() => {
                  onRecordEssayRead(activeEssay.id);
                  onTogglePracticedEssay(activeEssay.id);
                }}
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isPracticed
                    ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                    : 'border border-[#DFD2BE] dark:border-slate-700 text-stone-800 dark:text-white hover:bg-[#FAF5EC] dark:hover:bg-slate-800'
                }`}
              >
                <Check className="h-3.5 w-3.5" />
                {isPracticed ? 'បានរៀន និងអនុវត្តរួច' : 'សម្គាល់ថាបានសិក្សារួច'}
              </button>
            </div>
          </div>

          {/* Sub-navigation Tabs */}
          <div className="flex flex-wrap items-center gap-1 rounded-xl bg-[#F5EFE4] dark:bg-slate-900 p-1 w-fit border border-[#E3D7C4] dark:border-slate-700">
            <button
              type="button"
              onClick={() => setDetailTab('sample')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                detailTab === 'sample'
                  ? 'bg-amber-700 text-white dark:bg-amber-500 dark:text-stone-950 shadow-xs'
                  : 'text-stone-700 dark:text-slate-300'
              }`}
            >
              <FileText className="h-3.5 w-3.5" />
              សំណេរគំរូពេញលេញ
            </button>
            <button
              type="button"
              onClick={() => setDetailTab('outline')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                detailTab === 'outline'
                  ? 'bg-indigo-700 text-white dark:bg-indigo-500 shadow-xs'
                  : 'text-stone-700 dark:text-slate-300'
              }`}
            >
              <BookOpenCheck className="h-3.5 w-3.5" />
              គម្រោងតែងតាមក្បួនខ្នាត
            </button>
            <button
              type="button"
              onClick={() => setDetailTab('practice')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                detailTab === 'practice'
                  ? 'bg-emerald-700 text-white dark:bg-emerald-500 dark:text-stone-950 shadow-xs'
                  : 'text-stone-700 dark:text-slate-300'
              }`}
            >
              <PenLine className="h-3.5 w-3.5" />
              សរសេរអនុវត្តផ្ទាល់
            </button>
          </div>

          {detailTab === 'outline' && (
            <ColorCodedOutline activeEssay={activeEssay} />
          )}

          {detailTab === 'sample' && (
            <StructuredSampleEssay activeEssay={activeEssay} showPromptHeader={true} />
          )}

          {detailTab === 'practice' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-600 dark:text-slate-300">
                <span>
                  សរសេរតែងសេចក្តីអនុវត្តផ្ទាល់របស់អ្នក ({getEssayClassificationLabel(activeEssay)} ·{' '}
                  {activeEssay.gradeLevels.join(', ')}) — រក្សាទុកដោយស្វ័យប្រវត្តិ
                </span>
                <span className="font-mono font-bold tabular-nums text-indigo-700 dark:text-amber-300">
                  {wordCount} ពាក្យ · {currentDraft.length} តួអក្សរ
                </span>
              </div>

              <textarea
                rows={14}
                value={currentDraft}
                onChange={(e) => onSaveEssayDraft(activeEssay.id, e.target.value)}
                placeholder={getPracticePlaceholder(activeEssay.essayType)}
                className="khmer-notebook-textarea w-full rounded-2xl border border-[#DFD2BE] dark:border-slate-700 bg-[#FFFCF5] dark:bg-slate-900 p-4 sm:p-5 text-sm sm:text-[15.5px] text-stone-900 dark:text-white placeholder:text-stone-400 dark:placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
              />

              <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-stone-600 dark:text-slate-300">
                <span className="font-medium text-amber-800 dark:text-amber-300">
                  គន្លឹះពិន្ទុខ្ពស់៖ ប្រើអក្ខរាវិរុទ្ធត្រឹមត្រូវ មានឃ្លាភ្ជាប់សេចក្តី និងលើកឧទាហរណ៍អក្សរសិល្ប៍/សង្គម។
                </span>
                {!isPracticed && currentDraft.trim().length > 40 && (
                  <button
                    type="button"
                    onClick={() => onTogglePracticedEssay(activeEssay.id)}
                    className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    បញ្ចប់ការអនុវត្តប្រធាននេះ
                  </button>
                )}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Instant Popup Reader Modal via Portal */}
      {isPopupOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`សេចក្តីអធិប្បាយប្រធានទី ${activeEssay.id}`}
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
                  <span className="font-mono font-bold text-indigo-700 dark:text-amber-300 tabular-nums whitespace-nowrap">
                    ប្រធានទី {String(activeEssay.id).padStart(3, '0')}
                  </span>
                  <span aria-hidden="true" className="text-stone-400">
                    ·
                  </span>
                  <span className="truncate font-bold text-stone-800 dark:text-slate-200">
                    {getEssayClassificationLabel(activeEssay)}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {filteredEssays.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleStepPrompt(-1)}
                        aria-label="ប្រធានមុន"
                        className="inline-flex items-center justify-center min-h-[40px] min-w-[40px] rounded-xl border border-[#DFD2BE] dark:border-slate-700 bg-white dark:bg-slate-800 text-stone-700 dark:text-white hover:bg-amber-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStepPrompt(1)}
                        aria-label="ប្រធានបន្ទាប់"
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

              {/* Scrollable Essay Body Inside Modal */}
              <div
                ref={modalBodyRef}
                className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-7 space-y-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#EFE6D6] dark:border-slate-800">
                  <div>
                    <div className="text-xs text-stone-600 dark:text-slate-300 leading-relaxed">
                      <span className="font-bold text-stone-900 dark:text-white">
                        {activeEssay.gradeLevels.join(' / ')}
                      </span>
                      <span aria-hidden="true"> · </span>
                      <span className="font-semibold text-amber-800 dark:text-amber-300">
                        {getEssayClassificationLabel(activeEssay)}
                      </span>
                      {activeEssay.subTypeLabel && (
                        <>
                          <span aria-hidden="true"> · </span>
                          <span>{activeEssay.subTypeLabel}</span>
                        </>
                      )}
                      <span aria-hidden="true"> · </span>
                      <span>ប្រភព៖ {activeEssay.source}</span>
                      <span aria-hidden="true"> · </span>
                      <span className="inline-flex items-center gap-1 font-mono font-bold text-amber-800 dark:text-amber-300 tabular-nums">
                        <Eye className="h-3.5 w-3.5" />
                        អ្នកចូលអាន {activeEssayReads} នាក់
                      </span>
                    </div>
                    <h3 className="mt-2 text-lg sm:text-xl font-bold leading-snug text-stone-900 dark:text-white">
                      «{activeEssay.prompt}»
                    </h3>
                    {activeEssay.examRubricHint && (
                      <p className="mt-1 text-xs font-medium text-emerald-700 dark:text-emerald-300 tabular-nums">
                        ខ្នាតពិន្ទុណែនាំ៖ {activeEssay.examRubricHint}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onRecordEssayRead(activeEssay.id);
                      onTogglePracticedEssay(activeEssay.id);
                    }}
                    className={`inline-flex items-center gap-1.5 min-h-[40px] rounded-xl px-4 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isPracticed
                        ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                        : 'border border-[#DFD2BE] dark:border-slate-700 text-stone-800 dark:text-white hover:bg-[#FAF5EC] dark:hover:bg-slate-800'
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" />
                    {isPracticed ? 'បានរៀន និងអនុវត្តរួច' : 'សម្គាល់ថាបានសិក្សារួច'}
                  </button>
                </div>

                {/* Sub-navigation Tabs inside Modal */}
                <div className="flex flex-wrap items-center gap-1 rounded-xl bg-[#F5EFE4] dark:bg-slate-900 p-1 w-full sm:w-fit border border-[#E3D7C4] dark:border-slate-700">
                  <button
                    type="button"
                    onClick={() => setDetailTab('sample')}
                    className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 min-h-[40px] rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      detailTab === 'sample'
                        ? 'bg-amber-700 text-white dark:bg-amber-500 dark:text-stone-950 shadow-xs'
                        : 'text-stone-700 dark:text-slate-300'
                    }`}
                  >
                    <FileText className="h-3.5 w-3.5" />
                    សំណេរគំរូពេញលេញ
                  </button>
                  <button
                    type="button"
                    onClick={() => setDetailTab('outline')}
                    className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 min-h-[40px] rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      detailTab === 'outline'
                        ? 'bg-indigo-700 text-white dark:bg-indigo-500 shadow-xs'
                        : 'text-stone-700 dark:text-slate-300'
                    }`}
                  >
                    <BookOpenCheck className="h-3.5 w-3.5" />
                    គម្រោងតែងតាមក្បួនខ្នាត
                  </button>
                  <button
                    type="button"
                    onClick={() => setDetailTab('practice')}
                    className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 min-h-[40px] rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      detailTab === 'practice'
                        ? 'bg-emerald-700 text-white dark:bg-emerald-500 dark:text-stone-950 shadow-xs'
                        : 'text-stone-700 dark:text-slate-300'
                    }`}
                  >
                    <PenLine className="h-3.5 w-3.5" />
                    សរសេរអនុវត្តផ្ទាល់
                  </button>
                </div>

                {detailTab === 'sample' && (
                  <StructuredSampleEssay activeEssay={activeEssay} showPromptHeader={false} />
                )}

                {detailTab === 'outline' && (
                  <ColorCodedOutline activeEssay={activeEssay} />
                )}

                {detailTab === 'practice' && (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-600 dark:text-slate-300">
                      <span>
                        សរសេរតែងសេចក្តីអនុវត្តផ្ទាល់របស់អ្នក ({getEssayClassificationLabel(activeEssay)}) — រក្សាទុកដោយស្វ័យប្រវត្តិ
                      </span>
                      <span className="font-mono font-bold tabular-nums text-indigo-700 dark:text-amber-300">
                        {wordCount} ពាក្យ · {currentDraft.length} តួអក្សរ
                      </span>
                    </div>

                    <textarea
                      rows={12}
                      value={currentDraft}
                      onChange={(e) => onSaveEssayDraft(activeEssay.id, e.target.value)}
                      placeholder={getPracticePlaceholder(activeEssay.essayType)}
                      className="khmer-notebook-textarea w-full rounded-2xl border border-[#DFD2BE] dark:border-slate-700 bg-[#FFFCF5] dark:bg-slate-900 p-4 sm:p-5 text-sm sm:text-[15.5px] text-stone-900 dark:text-white placeholder:text-stone-400 dark:placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
                    />

                    <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-stone-600 dark:text-slate-300">
                      <span className="font-medium text-amber-800 dark:text-amber-300">
                        គន្លឹះពិន្ទុខ្ពស់៖ ប្រើអក្ខរាវិរុទ្ធត្រឹមត្រូវ មានឃ្លាភ្ជាប់សេចក្តី និងលើកឧទាហរណ៍អក្សរសិល្ប៍/សង្គម។
                      </span>
                      {!isPracticed && currentDraft.trim().length > 40 && (
                        <button
                          type="button"
                          onClick={() => onTogglePracticedEssay(activeEssay.id)}
                          className="min-h-[40px] rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          បញ្ចប់ការអនុវត្តប្រធាននេះ
                        </button>
                      )}
                    </div>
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
