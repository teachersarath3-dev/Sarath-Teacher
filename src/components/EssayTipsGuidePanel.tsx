import {
  BookmarkPlus,
  BookOpen,
  CheckCircle2,
  Compass,
  FileText,
  HelpCircle,
  Image as ImageIcon,
  Lightbulb,
  ListChecks,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';
import {
  ESSAY_GENERAL_DEFINITION,
  ESSAY_TIPS_REFERENCE_PAGES,
  ESSAY_TYPE_TIPS,
  PROMPT_IDENTIFICATION_QUIZ,
  type EssayTipsCategoryId,
} from '../data/essayTipsGuide';
import type { KhmerNoteCategory, SubjectId } from '../types';

interface EssayTipsGuidePanelProps {
  onSaveNote: (
    subjectId: SubjectId | KhmerNoteCategory,
    title: string,
    content: string
  ) => void;
  onNavigateEssays?: () => void;
}

type ActiveTipsTab = EssayTipsCategoryId | 'quiz';

const OUTLINE_PART_THEMES = [
  {
    wrapper:
      'bg-sky-50/85 border-sky-200 dark:bg-sky-950/30 dark:border-sky-800/70',
    title: 'text-sky-800 dark:text-sky-300',
  },
  {
    wrapper:
      'bg-indigo-50/85 border-indigo-200 dark:bg-indigo-950/30 dark:border-indigo-800/70',
    title: 'text-indigo-800 dark:text-indigo-300',
  },
  {
    wrapper:
      'bg-emerald-50/85 border-emerald-200 dark:bg-emerald-950/30 dark:border-emerald-800/70',
    title: 'text-emerald-800 dark:text-emerald-300',
  },
];

export default function EssayTipsGuidePanel({
  onSaveNote,
  onNavigateEssays,
}: EssayTipsGuidePanelProps) {
  const [activeTab, setActiveTab] = useState<ActiveTipsTab>('expository');
  const [showRefPages, setShowRefPages] = useState(false);
  const [selectedRefPage, setSelectedRefPage] = useState<number>(1);
  const [quizAnswers, setQuizAnswers] = useState<
    Record<string, EssayTipsCategoryId>
  >({});
  const [savedNotice, setSavedNotice] = useState(false);

  const activeGuide =
    ESSAY_TYPE_TIPS.find((g) => g.id === activeTab) ?? ESSAY_TYPE_TIPS[0];

  const activeRefImage =
    ESSAY_TIPS_REFERENCE_PAGES.find((p) => p.pageNumber === selectedRefPage) ??
    ESSAY_TIPS_REFERENCE_PAGES[0];

  const quizCorrectCount = PROMPT_IDENTIFICATION_QUIZ.filter(
    (q) => quizAnswers[q.id] === q.correctType
  ).length;

  const handleSaveTypeTipsToNotes = () => {
    const lines: string[] = [
      activeGuide.title,
      `និយមន័យ៖ ${activeGuide.definition}`,
      `គោលការណ៍ស្នូល៖ ${activeGuide.coreRule}`,
      '',
      'គន្លឹះស្គាល់ប្រធាន៖',
      ...(activeGuide.promptClues.statementOpeners
        ? [
            `• ការបញ្ចេញមតិ៖ ${activeGuide.promptClues.statementOpeners.join(' | ')}`,
          ]
        : []),
      `• ពាក្យចោទសួរ៖ ${activeGuide.promptClues.questionWords.join(' | ')}`,
      `• ពាក្យបង្គាប់៖ ${activeGuide.promptClues.commandWords.join(' | ')}`,
      '',
      `${activeGuide.questionFormulas.heading}៖`,
      ...activeGuide.questionFormulas.groups.flatMap((grp) => [
        `[${grp.label}]`,
        ...grp.templates,
      ]),
      '',
      'ឃ្លាភ្ជាប់សេចក្តី៖',
      ...activeGuide.transitionPhrases.phrases,
      ...(activeGuide.transitionPhrases.counterArgumentPhrases ?? []),
      '',
      'គម្រោងតែងសេចក្តី៖',
      ...activeGuide.outline.flatMap((sec) => [
        sec.partTitle,
        ...sec.items.map((item) => `• ${item}`),
        ...(sec.subBlocks?.flatMap((sb) => [
          sb.heading,
          ...sb.points.map((pt) => `  - ${pt}`),
        ]) ?? []),
      ]),
    ];

    onSaveNote('essay', `គន្លឹះ៖ ${activeGuide.title}`, lines.join('\n'));
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2500);
  };

  return (
    <section className="rounded-2xl border border-[#DCE5EE] dark:border-slate-700/80 bg-white dark:bg-[#132030] p-5 sm:p-6 shadow-xs space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#E2EAF2] dark:border-slate-800">
        <div className="max-w-3xl">
          <div className="text-xs font-bold text-indigo-700 dark:text-amber-300 tabular-nums">
            ១- អត្ថាធិប្បាយបែបពន្យល់ · ២- អត្ថាធិប្បាយបែបពិភាក្សា · ៣- អត្ថាធិប្បាយបែបប្រៀបធៀប
          </div>
          <h3 className="mt-1 text-lg sm:text-xl font-bold text-stone-900 dark:text-white">
            មគ្គុទ្ទេសក៍គន្លឹះតែងសេចក្តី និងវិធីស្គាល់ប្រធាន ({ESSAY_TIPS_REFERENCE_PAGES.length} ទំព័រសង្ខេប)
          </h3>
          <p className="mt-1 text-xs sm:text-sm text-stone-600 dark:text-slate-300 leading-relaxed">
            សិក្សាពីពាក្យគន្លឹះស្គាល់ប្រភេទប្រធាន របៀបចោទសួរ ឃ្លាភ្ជាប់សេចក្តី គម្រោងតែងសេចក្តីពេញលេញ និងរបៀបបកស្រាយដោយមានពណ៌ចំណាំច្បាស់លាស់។
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowRefPages((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#DFD2BE] dark:border-slate-700 bg-[#FAF5EC] dark:bg-slate-800 px-3.5 py-2 text-xs font-bold text-stone-800 dark:text-white hover:bg-amber-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ImageIcon className="h-3.5 w-3.5 text-amber-700 dark:text-amber-300" />
            {showRefPages
              ? 'លាក់សន្លឹកមេរៀនដើម'
              : `មើលសន្លឹកមេរៀនដើម (${ESSAY_TIPS_REFERENCE_PAGES.length} ទំព័រ)`}
          </button>

          {activeTab !== 'quiz' && (
            <button
              type="button"
              onClick={handleSaveTypeTipsToNotes}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-700 hover:bg-indigo-800 dark:bg-indigo-500 dark:hover:bg-indigo-400 px-3.5 py-2 text-xs font-bold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <BookmarkPlus className="h-3.5 w-3.5" />
              {savedNotice ? 'បានរក្សាទុក!' : 'រក្សាទុកក្នុងកំណត់ត្រា'}
            </button>
          )}

          {onNavigateEssays && (
            <button
              type="button"
              onClick={onNavigateEssays}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-700 hover:bg-amber-800 dark:bg-amber-500 dark:text-stone-950 text-white px-3.5 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileText className="h-3.5 w-3.5" />
              បើកស្ទូឌីយោតែងសេចក្តី
            </button>
          )}
        </div>
      </div>

      {/* Collapsible 7 Original Reference Sheets Viewer */}
      {showRefPages && (
        <div className="rounded-2xl border border-[#E3D7C4] dark:border-slate-700 bg-[#FAF5EC] dark:bg-slate-900/70 p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-bold text-stone-900 dark:text-white">
              សន្លឹកមេរៀនដើម ({ESSAY_TIPS_REFERENCE_PAGES.length} ទំព័រ)
            </div>
            <div className="flex flex-wrap items-center gap-1">
              {ESSAY_TIPS_REFERENCE_PAGES.map((page) => (
                <button
                  key={page.pageNumber}
                  type="button"
                  onClick={() => setSelectedRefPage(page.pageNumber)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-bold tabular-nums whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedRefPage === page.pageNumber
                      ? 'bg-indigo-700 text-white'
                      : 'bg-white dark:bg-slate-800 text-stone-700 dark:text-slate-200 border border-[#DFD2BE] dark:border-slate-700 hover:bg-amber-50 dark:hover:bg-slate-700'
                  }`}
                >
                  ទំព័រ {page.pageNumber}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-7 overflow-hidden rounded-xl border border-[#E3D7C4] dark:border-slate-700 bg-white">
              <img
                src={activeRefImage.src}
                alt={activeRefImage.title}
                referrerPolicy="no-referrer"
                className="w-full h-auto object-contain"
              />
            </div>
            <div className="lg:col-span-5 space-y-2">
              <div className="text-xs font-bold text-indigo-700 dark:text-amber-300">
                {activeRefImage.title}
              </div>
              <div className="space-y-1.5">
                {ESSAY_TIPS_REFERENCE_PAGES.map((page) => (
                  <button
                    key={page.pageNumber}
                    type="button"
                    onClick={() => setSelectedRefPage(page.pageNumber)}
                    className={`w-full text-left rounded-xl px-3 py-2 text-xs border transition-colors cursor-pointer ${
                      selectedRefPage === page.pageNumber
                        ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-950 dark:text-white font-bold'
                        : 'border-[#E3D7C4] dark:border-slate-700 bg-white dark:bg-slate-800/70 text-stone-700 dark:text-slate-200 hover:bg-amber-50/70 dark:hover:bg-slate-800'
                    }`}
                  >
                    {page.title}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Foundational Definition Banner */}
      <div className="rounded-2xl border border-amber-200/90 dark:border-amber-800/60 bg-amber-50/70 dark:bg-amber-950/20 p-4 sm:p-5 space-y-3 text-xs sm:text-[13px] leading-relaxed">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold text-amber-950 dark:text-amber-200">
            <BookOpen className="h-4 w-4 text-amber-700 dark:text-amber-300" />
            {ESSAY_GENERAL_DEFINITION.title}
          </div>
          <span className="font-bold text-rose-700 dark:text-rose-300">
            {ESSAY_GENERAL_DEFINITION.etymology}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {ESSAY_GENERAL_DEFINITION.parts.map((p, idx) => (
            <div
              key={p.term}
              className="rounded-xl bg-white dark:bg-slate-900/75 border border-amber-200/70 dark:border-slate-700 px-3.5 py-2.5"
            >
              <strong
                className={
                  idx === 0
                    ? 'text-indigo-700 dark:text-indigo-300'
                    : 'text-emerald-700 dark:text-emerald-300'
                }
              >
                • {p.term}៖{' '}
              </strong>
              <span className="text-stone-800 dark:text-slate-200">
                {p.meaning}
              </span>
            </div>
          ))}
        </div>

        <p className="text-stone-800 dark:text-slate-200 font-medium">
          {ESSAY_GENERAL_DEFINITION.summary}
        </p>

        <div className="flex flex-wrap items-center gap-2 pt-1 font-bold">
          <span className="text-amber-900 dark:text-amber-300">
            ប្រភេទនៃតែងសេចក្តីអត្ថាធិប្បាយ៖
          </span>
          {ESSAY_GENERAL_DEFINITION.threeTypes.map((t, i) => (
            <span
              key={t}
              className={`inline-flex items-center gap-1 ${
                i === 0
                  ? 'text-sky-700 dark:text-sky-300'
                  : i === 1
                  ? 'text-rose-700 dark:text-rose-300'
                  : 'text-emerald-700 dark:text-emerald-300'
              }`}
            >
              <span>{t}</span>
              {i < ESSAY_GENERAL_DEFINITION.threeTypes.length - 1 && (
                <span aria-hidden="true" className="text-stone-400 mx-1">
                  ·
                </span>
              )}
            </span>
          ))}
        </div>
      </div>

      {/* Category Switcher Tabs */}
      <div
        role="tablist"
        aria-label="ជ្រើសរើសប្រភេទគន្លឹះតែងសេចក្តី"
        className="flex flex-wrap items-center gap-1.5 rounded-xl bg-[#F5EFE4] dark:bg-slate-900 p-1.5 border border-[#E3D7C4] dark:border-slate-700"
      >
        {ESSAY_TYPE_TIPS.map((guide, idx) => {
          const active = activeTab === guide.id;
          const tabLabel = `${idx + 1}- អត្ថាធិប្បាយ${guide.shortLabel}`;
          return (
            <button
              key={guide.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(guide.id)}
              className={`rounded-lg px-3.5 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-amber-700 text-white shadow-xs dark:bg-amber-500 dark:text-stone-950'
                  : 'text-stone-700 dark:text-slate-300 hover:text-stone-950 dark:hover:text-white hover:bg-white/70 dark:hover:bg-slate-800'
              }`}
            >
              {tabLabel}
            </button>
          );
        })}

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'quiz'}
          onClick={() => setActiveTab('quiz')}
          className={`rounded-lg px-3.5 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'quiz'
              ? 'bg-indigo-700 text-white shadow-xs dark:bg-indigo-500'
              : 'text-indigo-700 dark:text-indigo-300 hover:bg-white/70 dark:hover:bg-slate-800'
          }`}
        >
          ៤. ហាត់ស្គាល់ប្រភេទប្រធាន ({PROMPT_IDENTIFICATION_QUIZ.length})
        </button>
      </div>

      {/* TAB CONTENT */}
      {activeTab === 'quiz' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-200 dark:border-indigo-800/70 bg-indigo-50/75 dark:bg-indigo-950/30 p-4">
            <div>
              <h4 className="text-sm font-bold text-indigo-950 dark:text-white">
                ហាត់សង្កេតពាក្យគន្លឹះ និងកំណត់ប្រភេទប្រធានតែងសេចក្តី
              </h4>
              <p className="text-xs text-stone-700 dark:text-slate-300">
                អានប្រធានខាងក្រោម រួចសាកជ្រើសរើសថាតើជាប្រធាន «បែបពន្យល់» «បែបពិភាក្សា» ឬ «បែបប្រៀបធៀប»។
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className="font-mono text-xs font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
                ត្រឹមត្រូវ {quizCorrectCount} / {PROMPT_IDENTIFICATION_QUIZ.length}
              </span>
              <button
                type="button"
                onClick={() => setQuizAnswers({})}
                className="inline-flex items-center gap-1 rounded-xl border border-[#DFD2BE] dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-bold text-stone-700 dark:text-white hover:bg-amber-50 dark:hover:bg-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                ហាត់ម្តងទៀត
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {PROMPT_IDENTIFICATION_QUIZ.map((item, idx) => {
              const picked = quizAnswers[item.id];
              const isAnswered = picked !== undefined;
              const isCorrect = picked === item.correctType;

              return (
                <div
                  key={item.id}
                  className="rounded-2xl border border-[#E3D7C4] dark:border-slate-700 bg-[#FAF5EC]/75 dark:bg-slate-900/60 p-4 space-y-3"
                >
                  <div className="text-xs sm:text-sm font-bold text-stone-900 dark:text-white leading-relaxed">
                    <span className="font-mono text-amber-700 dark:text-amber-300 mr-1.5">
                      {idx + 1}.
                    </span>
                    {item.prompt}
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'expository', label: 'បែបពន្យល់' },
                        { id: 'discussion', label: 'បែបពិភាក្សា' },
                        { id: 'comparative', label: 'បែបប្រៀបធៀប' },
                      ] as const
                    ).map((opt) => {
                      const selected = picked === opt.id;
                      const isKey = item.correctType === opt.id;
                      let style =
                        'border-[#DFD2BE] dark:border-slate-700 bg-white dark:bg-slate-800 text-stone-700 dark:text-slate-200 hover:bg-amber-50 dark:hover:bg-slate-700';
                      if (isAnswered) {
                        if (isKey) {
                          style =
                            'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200 font-bold';
                        } else if (selected && !isKey) {
                          style =
                            'border-rose-500 bg-rose-50 dark:bg-rose-950/60 text-rose-900 dark:text-rose-200';
                        }
                      }

                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            setQuizAnswers((prev) => ({
                              ...prev,
                              [item.id]: opt.id,
                            }))
                          }
                          className={`rounded-xl border px-2.5 py-2 text-[11px] font-bold transition-colors whitespace-nowrap cursor-pointer ${style}`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>

                  {isAnswered && (
                    <div className="rounded-xl bg-white dark:bg-slate-800/80 border border-[#E3D7C4] dark:border-slate-700 p-3 text-xs space-y-1">
                      <div className="flex items-center gap-1.5 font-bold">
                        {isCorrect ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        ) : (
                          <XCircle className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400 shrink-0" />
                        )}
                        <span
                          className={
                            isCorrect
                              ? 'text-emerald-700 dark:text-emerald-300'
                              : 'text-rose-700 dark:text-rose-300'
                          }
                        >
                          {item.clueFound}
                        </span>
                      </div>
                      <p className="text-stone-700 dark:text-slate-300 leading-relaxed">
                        {item.explanation}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="space-y-5 text-xs sm:text-[13px] leading-relaxed">
          <div className="text-sm sm:text-base font-bold text-[#06394d] dark:text-amber-300">
            {activeGuide.title}
          </div>
          {/* 1. Definition & Prompt Recognition Clues */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-5 rounded-2xl border border-sky-200 dark:border-sky-800/60 bg-sky-50/75 dark:bg-sky-950/25 p-5 space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-sky-800 dark:text-sky-300">
                <Compass className="h-4 w-4 shrink-0" />
                ក. និយមន័យ និងគោលការណ៍សំខាន់
              </div>
              <p className="text-stone-800 dark:text-slate-100 leading-relaxed font-medium">
                {activeGuide.definition}
              </p>
              <div className="rounded-xl bg-amber-100/80 dark:bg-amber-950/50 border border-amber-300/80 dark:border-amber-700/60 p-3 text-amber-950 dark:text-amber-200">
                <strong className="block mb-0.5 text-amber-900 dark:text-amber-300">
                  ចំណាំស្នូល៖
                </strong>
                {activeGuide.coreRule}
              </div>
            </div>

            <div className="lg:col-span-7 rounded-2xl border border-[#E3D7C4] dark:border-slate-700 bg-[#FAF5EC]/80 dark:bg-slate-900/60 p-5 space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-stone-900 dark:text-white">
                <Lightbulb className="h-4 w-4 text-amber-600 dark:text-amber-300 shrink-0" />
                ខ. គន្លឹះដើម្បីស្គាល់ប្រធាន ({activeGuide.shortLabel})
              </div>

              {activeGuide.promptClues.statementOpeners && (
                <div className="rounded-xl bg-indigo-50/85 dark:bg-indigo-950/35 border border-indigo-200 dark:border-indigo-800/60 p-3 space-y-1">
                  <div className="font-bold text-indigo-800 dark:text-indigo-300">
                    • ការបញ្ចេញមតិក្នុងប្រធាន៖
                  </div>
                  <div className="text-stone-800 dark:text-slate-200 space-y-0.5">
                    {activeGuide.promptClues.statementOpeners.map((st, i) => (
                      <div key={i}>— {st}</div>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-xl bg-rose-50/85 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/60 p-3 space-y-1">
                  <div className="font-bold text-rose-800 dark:text-rose-300">
                    • ពាក្យចោទសួរ៖
                  </div>
                  <ul className="space-y-0.5 text-stone-800 dark:text-slate-200">
                    {activeGuide.promptClues.questionWords.map((qw, i) => (
                      <li key={i}>— {qw}</li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl bg-emerald-50/85 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 p-3 space-y-1">
                  <div className="font-bold text-emerald-800 dark:text-emerald-300">
                    • ពាក្យបង្គាប់៖
                  </div>
                  <ul className="space-y-0.5 text-stone-800 dark:text-slate-200">
                    {activeGuide.promptClues.commandWords.map((cw, i) => (
                      <li key={i}>— {cw}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>

          {/* 2. Question Formulas & Transition Phrases */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="rounded-2xl border border-indigo-200/80 dark:border-indigo-800/50 bg-indigo-50/55 dark:bg-indigo-950/20 p-5 space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-indigo-900 dark:text-indigo-200">
                <HelpCircle className="h-4 w-4 text-indigo-700 dark:text-indigo-300 shrink-0" />
                គ. {activeGuide.questionFormulas.heading}
              </div>
              <div className="space-y-3">
                {activeGuide.questionFormulas.groups.map((grp) => (
                  <div
                    key={grp.label}
                    className="rounded-xl bg-white dark:bg-slate-900/75 border border-indigo-200/70 dark:border-slate-700 p-3.5 space-y-1.5"
                  >
                    <div className="font-bold text-indigo-700 dark:text-amber-300">
                      {grp.label}៖
                    </div>
                    <ul className="space-y-1 text-stone-800 dark:text-slate-200">
                      {grp.templates.map((t, i) => (
                        <li key={i}>{t}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-amber-200/90 dark:border-amber-800/50 bg-amber-50/60 dark:bg-amber-950/20 p-5 space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-amber-950 dark:text-amber-200">
                <ListChecks className="h-4 w-4 text-amber-700 dark:text-amber-300 shrink-0" />
                ឃ. {activeGuide.transitionPhrases.heading}
              </div>
              <ul className="space-y-2 rounded-xl bg-white dark:bg-slate-900/75 border border-amber-200/70 dark:border-slate-700 p-3.5 text-stone-800 dark:text-slate-200 font-medium">
                {activeGuide.transitionPhrases.phrases.map((ph, i) => (
                  <li key={i}>{ph}</li>
                ))}
              </ul>

              {activeGuide.transitionPhrases.counterArgumentPhrases && (
                <div className="rounded-xl bg-rose-50/90 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-800/60 p-3.5 space-y-1.5">
                  <div className="font-bold text-rose-800 dark:text-rose-300">
                    {activeGuide.transitionPhrases.counterArgumentHeading}
                  </div>
                  <p className="text-stone-700 dark:text-slate-300">
                    {activeGuide.transitionPhrases.counterArgumentNote}
                  </p>
                  <ul className="space-y-1 font-bold text-rose-950 dark:text-white">
                    {activeGuide.transitionPhrases.counterArgumentPhrases.map(
                      (cp, i) => (
                        <li key={i}>{cp}</li>
                      )
                    )}
                  </ul>
                </div>
              )}
            </div>
          </div>

          {/* 3. Full Essay Outline (3 Colored Structural Parts) */}
          <div className="rounded-2xl border border-[#E3D7C4] dark:border-slate-700 bg-[#FAF5EC]/70 dark:bg-slate-900/50 p-5 space-y-4">
            <div className="text-sm font-bold text-stone-900 dark:text-white">
              ង. គម្រោងតែងសេចក្តីពេញលេញ ({activeGuide.shortLabel})
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {activeGuide.outline.map((sec, idx) => {
                const theme =
                  OUTLINE_PART_THEMES[idx] ?? OUTLINE_PART_THEMES[0];
                return (
                  <div
                    key={sec.partTitle}
                    className={`rounded-xl border p-4 space-y-2 ${theme.wrapper}`}
                  >
                    <div className={`text-xs sm:text-sm font-bold ${theme.title}`}>
                      {sec.partTitle}
                    </div>
                    <ul className="space-y-1.5 text-stone-800 dark:text-slate-200">
                      {sec.items.map((item, i) => (
                        <li key={i}>• {item}</li>
                      ))}
                    </ul>
                    {sec.subBlocks?.map((sb) => (
                      <div
                        key={sb.heading}
                        className="mt-2 pt-2 border-t border-black/10 dark:border-white/10 space-y-1"
                      >
                        <div className="font-bold text-stone-900 dark:text-white">
                          {sb.heading}
                        </div>
                        <ul className="space-y-1 text-stone-700 dark:text-slate-300 pl-2">
                          {sb.points.map((pt, i) => (
                            <li key={i}>{pt}</li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          </div>

          {/* 4. Elaboration Method & Synthesis vs Discussion Comparison */}
          <div className="rounded-2xl border border-[#E3D7C4] dark:border-slate-700 bg-white dark:bg-slate-900/50 p-5 space-y-3">
            <div className="text-sm font-bold text-stone-900 dark:text-white">
              ច. {activeGuide.elaborationMethod.heading}
            </div>
            <ul className="space-y-1.5 text-stone-800 dark:text-slate-200">
              {activeGuide.elaborationMethod.bullets.map((b, i) => (
                <li key={i}>• {b}</li>
              ))}
            </ul>

            {activeGuide.elaborationMethod.synthesisVsDiscussion && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                <div className="rounded-xl bg-emerald-50/90 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-700/60 p-4 space-y-2">
                  <div className="font-bold text-emerald-800 dark:text-emerald-300">
                    ១. ពេលណាត្រូវធ្វើ «សំយោគមតិ»?
                  </div>
                  <p className="text-stone-800 dark:text-slate-200">
                    {
                      activeGuide.elaborationMethod.synthesisVsDiscussion
                        .synthesisDefinition
                    }
                  </p>
                  <ul className="space-y-1 text-emerald-950 dark:text-emerald-100 font-semibold">
                    {activeGuide.elaborationMethod.synthesisVsDiscussion.whenSynthesis.map(
                      (w, i) => (
                        <li key={i}>→ {w}</li>
                      )
                    )}
                  </ul>
                </div>

                <div className="rounded-xl bg-amber-50/90 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-700/60 p-4 space-y-2">
                  <div className="font-bold text-amber-900 dark:text-amber-300">
                    ២. ពេលណាត្រូវធ្វើ «មតិពិភាក្សា»?
                  </div>
                  <p className="text-stone-800 dark:text-slate-200">
                    {
                      activeGuide.elaborationMethod.synthesisVsDiscussion
                        .discussionDefinition
                    }
                  </p>
                  <ul className="space-y-1 text-amber-950 dark:text-amber-100 font-semibold">
                    {activeGuide.elaborationMethod.synthesisVsDiscussion.whenDiscussion.map(
                      (w, i) => (
                        <li key={i}>→ {w}</li>
                      )
                    )}
                  </ul>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
