import {
  ArrowLeft,
  ArrowRight,
  BookmarkPlus,
  Check,
  FileText,
  Lightbulb,
  PenLine,
  RotateCcw,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  BRAINSTORM_SAMPLE_PROMPTS,
  EXPOSITORY_EVIDENCE_PILLARS,
  EXPOSITORY_STEPS,
  type ExpositoryPartId,
} from '../data/expositoryEssayGuide';
import type { KhmerNoteCategory, SubjectId } from '../types';

interface ExpositoryEssayGuideCardProps {
  id?: string;
  onQuickAddNote: (
    subjectId: SubjectId | KhmerNoteCategory,
    title: string,
    content: string
  ) => void;
  onNavigateEssays: () => void;
}

const STORAGE_PROMPT_KEY = 'khmer_brainstorm_prompt';
const STORAGE_DRAFTS_KEY = 'khmer_brainstorm_step_drafts';

const PART_SECTIONS: Array<{
  id: ExpositoryPartId;
  heading: string;
  headingColor: string;
  boxTint: string;
  paraTagColor: string;
}> = [
  {
    id: 'intro',
    heading: 'I. សេចក្តីផ្តើម (ចុះបន្ទាត់ ០២ ដង)',
    headingColor: 'text-sky-800 dark:text-sky-300',
    boxTint:
      'bg-sky-50/70 border-sky-200/90 dark:bg-sky-950/25 dark:border-sky-800/60',
    paraTagColor: 'text-sky-700 dark:text-sky-300',
  },
  {
    id: 'body',
    heading: 'II. តួសេចក្តី (ចុះបន្ទាត់ ០៣ ឬ ០៤ ដងករណីចុះអក្សរសិល្ប៍)',
    headingColor: 'text-indigo-800 dark:text-indigo-300',
    boxTint:
      'bg-indigo-50/70 border-indigo-200/90 dark:bg-indigo-950/25 dark:border-indigo-800/60',
    paraTagColor: 'text-indigo-700 dark:text-indigo-300',
  },
  {
    id: 'conclusion',
    heading: 'III. បញ្ចប់សេចក្តី (ចុះបន្ទាត់ ០១ ដង)',
    headingColor: 'text-emerald-800 dark:text-emerald-300',
    boxTint:
      'bg-emerald-50/70 border-emerald-200/90 dark:bg-emerald-950/25 dark:border-emerald-800/60',
    paraTagColor: 'text-emerald-700 dark:text-emerald-300',
  },
];

export default function ExpositoryEssayGuideCard({
  id = 'expository-guide',
  onQuickAddNote,
  onNavigateEssays,
}: ExpositoryEssayGuideCardProps) {
  const [selectedStepId, setSelectedStepId] = useState<string>(
    EXPOSITORY_STEPS[0].id
  );
  const [exampleMode, setExampleMode] = useState<'general' | 'literary'>(
    'general'
  );
  const [activeEvidenceTab, setActiveEvidenceTab] = useState<
    'society' | 'history' | 'literature'
  >('society');

  const [practicePrompt, setPracticePrompt] = useState<string>(() => {
    try {
      return (
        window.localStorage.getItem(STORAGE_PROMPT_KEY) ||
        BRAINSTORM_SAMPLE_PROMPTS[0].prompt
      );
    } catch {
      return BRAINSTORM_SAMPLE_PROMPTS[0].prompt;
    }
  });

  const [stepDrafts, setStepDrafts] = useState<Record<string, string>>(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_DRAFTS_KEY);
      return raw ? (JSON.parse(raw) as Record<string, string>) : {};
    } catch {
      return {};
    }
  });

  const [savedToNotesMsg, setSavedToNotesMsg] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_PROMPT_KEY, practicePrompt);
    } catch {
      // ignore storage quota errors
    }
  }, [practicePrompt]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_DRAFTS_KEY, JSON.stringify(stepDrafts));
    } catch {
      // ignore storage quota errors
    }
  }, [stepDrafts]);

  const activeIndex = Math.max(
    0,
    EXPOSITORY_STEPS.findIndex((s) => s.id === selectedStepId)
  );
  const activeStep = EXPOSITORY_STEPS[activeIndex] ?? EXPOSITORY_STEPS[0];
  const activeEvidence =
    EXPOSITORY_EVIDENCE_PILLARS.find((p) => p.id === activeEvidenceTab) ??
    EXPOSITORY_EVIDENCE_PILLARS[0];

  const filledStepsCount = EXPOSITORY_STEPS.filter(
    (s) => (stepDrafts[s.id] ?? '').trim().length > 0
  ).length;

  const handleSaveBrainstormToNotes = () => {
    const lines: string[] = [
      `ប្រធានហាត់បំផុសគំនិត៖ «${practicePrompt.trim() || 'ប្រធានផ្ទាល់ខ្លួន'}»`,
      'ទម្រង់៖ វិធីសាស្រ្តតែងសេចក្តីប្រធានពន្យល់ទូទៅ (ចុះបន្ទាត់ ០៦ ឬ ០៧ ដង · ឧទាហរណ៍អក្សរសិល្ប៍ ៣ រឿងជានិច្ច)',
      '',
    ];

    for (const part of PART_SECTIONS) {
      lines.push(part.heading);
      const stepsInPart = EXPOSITORY_STEPS.filter((s) => s.partId === part.id);
      for (const st of stepsInPart) {
        const draft = (stepDrafts[st.id] ?? '').trim();
        lines.push(
          `• ចុះបន្ទាត់ទី ${st.paragraphNumber} — ${st.title}៖ ${
            draft || '(មិនទាន់បានបំពេញ)'
          }`
        );
      }
      lines.push('');
    }

    onQuickAddNote(
      'essay',
      `គម្រោងបំផុសគំនិត៖ ${practicePrompt.trim().slice(0, 48) || 'តែងសេចក្តីបែបពន្យល់'}`,
      lines.join('\n')
    );
    setSavedToNotesMsg(true);
    window.setTimeout(() => setSavedToNotesMsg(false), 2500);
  };

  return (
    <section
      id={id}
      className="rounded-2xl border border-[#DCE5EE] dark:border-slate-700/80 bg-white dark:bg-[#132030] p-5 sm:p-6 shadow-xs space-y-6"
    >
      {/* Top Section Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#E2EAF2] dark:border-slate-800">
        <div className="max-w-3xl">
          <div className="text-xs font-bold text-[#128ab6] dark:text-sky-300 tabular-nums">
            វិធីសាស្រ្តតែងសេចក្តីប្រធានពន្យល់ទូទៅ · ចុះបន្ទាត់ ០៦ ឬ ០៧ ដង
          </div>
          <h3 className="mt-1 text-lg sm:text-xl font-bold text-[#06394d] dark:text-white">
            វិធីសាស្រ្តតែងសេចក្តីប្រធានពន្យល់ទូទៅ និងការលើកឧទាហរណ៍អក្សរសិល្ប៍ ៣ រឿងជានិច្ច
          </h3>
          <p className="mt-1 text-xs sm:text-sm text-[#707a90] dark:text-slate-300 leading-relaxed">
            ចុចលើចំណុចនីមួយៗក្នុងគម្រោងខាងឆ្វេង ដើម្បីរៀនពីរបៀបសរសេរ សំណួរបំផុសគំនិតខ្លួនឯង ឧទាហរណ៍ជាក់ស្តែង (សង្គម · ប្រវត្តិសាស្ត្រ · អក្សរសិល្ប៍ ៣ រឿងជានិច្ច) និងហាត់ព្រាងគំនិតផ្ទាល់ខ្លួននៅខាងស្តាំ។
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <span className="text-xs font-bold text-[#128ab6] dark:text-sky-300 tabular-nums">
            បានព្រាងគំនិត {filledStepsCount} / {EXPOSITORY_STEPS.length} ចំណុច
          </span>
          <button
            type="button"
            onClick={onNavigateEssays}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#06394d] hover:bg-[#094e69] dark:bg-[#128ab6] dark:hover:bg-[#169ece] text-white px-4 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileText className="h-3.5 w-3.5" />
            បើកស្ទូឌីយោតែងសេចក្តី
          </button>
        </div>
      </div>

      {/* Two-Zone Interactive Workbench */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT ZONE: Color-Coded 6-7 Paragraph Master Outline Blueprint */}
        <div className="lg:col-span-5 rounded-2xl border border-[#DCE5EE] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900/60 p-4 sm:p-5 space-y-5">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E2EAF2] dark:border-slate-800">
            <div>
              <div className="text-sm font-bold text-[#06394d] dark:text-white">
                រចនាសម្ព័ន្ធចុះបន្ទាត់ ០៦ ឬ ០៧ ដង
              </div>
              <div className="text-[11px] text-stone-600 dark:text-slate-400">
                ជ្រើសចំណុចណាមួយដើម្បីមើលរបៀបធ្វើលម្អិត
              </div>
            </div>
            <span className="font-mono text-xs font-bold text-amber-800 dark:text-amber-300 tabular-nums">
              ១០ ចំណុច
            </span>
          </div>

          <div className="space-y-4">
            {PART_SECTIONS.map((part) => {
              const partSteps = EXPOSITORY_STEPS.filter(
                (s) => s.partId === part.id
              );
              const paragraphGroups = Array.from(
                new Set(partSteps.map((s) => s.paragraphNumber))
              );

              return (
                <div key={part.id} className="space-y-2">
                  <h4 className={`text-xs sm:text-sm font-bold ${part.headingColor}`}>
                    {part.heading}
                  </h4>

                  <div className="space-y-2">
                    {paragraphGroups.map((paraNum) => {
                      const groupSteps = partSteps.filter(
                        (s) => s.paragraphNumber === paraNum
                      );
                      return (
                        <div
                          key={paraNum}
                          className={`rounded-xl border p-2.5 space-y-1.5 ${part.boxTint}`}
                        >
                          <div
                            className={`px-1.5 text-[11px] font-bold tabular-nums ${part.paraTagColor}`}
                          >
                            ចុះបន្ទាត់ទី {paraNum}
                          </div>

                          {groupSteps.map((st) => {
                            const isSelected = st.id === activeStep.id;
                            const hasDraft =
                              (stepDrafts[st.id] ?? '').trim().length > 0;

                            return (
                              <button
                                key={st.id}
                                type="button"
                                onClick={() => setSelectedStepId(st.id)}
                                className={`w-full flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                                  isSelected
                                    ? 'bg-amber-700 text-white font-bold shadow-xs dark:bg-amber-500 dark:text-stone-950'
                                    : 'bg-white/85 dark:bg-slate-800/70 text-stone-800 dark:text-slate-100 hover:bg-white dark:hover:bg-slate-800 font-semibold'
                                }`}
                              >
                                <span className="truncate">
                                  ➤ {st.title}
                                </span>
                                <span className="flex items-center gap-1 shrink-0 font-mono text-[11px] tabular-nums">
                                  {hasDraft && (
                                    <Check
                                      className={`h-3.5 w-3.5 ${
                                        isSelected
                                          ? 'text-white dark:text-stone-950'
                                          : 'text-emerald-600 dark:text-emerald-400'
                                      }`}
                                    />
                                  )}
                                  <span className="opacity-75">
                                    {String(st.stepNumber).padStart(2, '0')}
                                  </span>
                                </span>
                              </button>
                            );
                          })}

                          {/* Special 4-point Elaboration Box inside ៤. បកស្រាយ */}
                          {paraNum === 4 && (
                            <div className="mt-1.5 rounded-lg bg-amber-100/85 dark:bg-amber-950/50 border border-amber-300/80 dark:border-amber-700/60 px-3 py-2 text-[11px] text-stone-800 dark:text-amber-100 space-y-1">
                              <div className="font-bold text-amber-950 dark:text-amber-300">
                                ៤. បកស្រាយ៖
                              </div>
                              <div>• បង្កើតគំនិតសំខាន់ទាក់ទងនឹងប្រធានបទ</div>
                              <div>• ក្នុងសង្គម ៖ លើកយកបញ្ហាសង្គមមកបកស្រាយ</div>
                              <div>• ក្នុងប្រវត្តិសាស្ត្រ ៖ លើកយកបញ្ហាកើតឡើងកន្លងមក</div>
                              <div>• ក្នុងអក្សរសិល្ប៍ ៖ យកសកម្មភាពតួអង្គតាមដំណើររឿង (៣ រឿងជានិច្ច)</div>
                              <div className="pt-1 border-t border-amber-300/70 dark:border-amber-700/50 font-semibold text-amber-900 dark:text-amber-200">
                                ឃ្លាភ្ជាប់សេចក្តីរួមមាន ៖ តួយ៉ាង, យ៉ាងណាមិញ, ម្យ៉ាងទៀត, លើសពីនេះទៅទៀត, ទន្ទឹមនឹងនេះ, ជាមួយគ្នានោះដែរ......។
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* RIGHT ZONE: Color-Highlighted How-To, Brainstorming Questions & Draft Pad */}
        <div className="lg:col-span-7 space-y-5">
          {/* Active Step Header & Prev/Next */}
          <div className="rounded-2xl border border-[#E3D7C4] dark:border-slate-700 bg-[#FAF5EC]/60 dark:bg-slate-900/50 p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="text-xs font-bold text-amber-800 dark:text-amber-300 tabular-nums">
                  {activeStep.partLabel} · {activeStep.paragraphNote}
                </div>
                <h4 className="mt-1 text-lg font-bold text-stone-900 dark:text-white">
                  ចំណុចទី {activeStep.stepNumber}៖ {activeStep.title}
                </h4>
                <p className="mt-1 text-xs sm:text-sm text-stone-700 dark:text-slate-300">
                  {activeStep.purpose}
                </p>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  disabled={activeIndex === 0}
                  onClick={() =>
                    setSelectedStepId(EXPOSITORY_STEPS[activeIndex - 1].id)
                  }
                  aria-label="ចំណុចមុន"
                  className="inline-flex items-center gap-1 rounded-xl border border-[#DFD2BE] dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-bold text-stone-700 dark:text-slate-200 hover:bg-amber-50 dark:hover:bg-slate-700 disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-default"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  មុន
                </button>
                <button
                  type="button"
                  disabled={activeIndex === EXPOSITORY_STEPS.length - 1}
                  onClick={() =>
                    setSelectedStepId(EXPOSITORY_STEPS[activeIndex + 1].id)
                  }
                  aria-label="ចំណុចបន្ទាប់"
                  className="inline-flex items-center gap-1 rounded-xl bg-amber-700 hover:bg-amber-800 dark:bg-amber-500 dark:text-stone-950 px-3 py-1.5 text-xs font-bold text-white disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-default"
                >
                  បន្ទាប់
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* 1. How To Write This Step + 2. Self-Brainstorming Questions */}
            <div className="mt-5 pt-4 border-t border-[#E3D7C4] dark:border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-[13px] leading-relaxed">
              <div className="space-y-2 rounded-xl bg-emerald-50/85 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 p-3.5">
                <div className="font-bold text-emerald-900 dark:text-emerald-300">
                  ក. របៀបធ្វើតាមជំហាន
                </div>
                <ol className="space-y-2 text-stone-800 dark:text-slate-200">
                  {activeStep.howToSteps.map((stepText, idx) => (
                    <li key={idx} className="flex gap-2">
                      <span className="font-mono font-bold text-emerald-700 dark:text-emerald-300 tabular-nums shrink-0">
                        {idx + 1}.
                      </span>
                      <span>{stepText}</span>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="space-y-2 rounded-xl bg-indigo-50/85 dark:bg-indigo-950/35 border border-indigo-200 dark:border-indigo-800/60 p-3.5">
                <div className="flex items-center gap-1.5 font-bold text-indigo-900 dark:text-indigo-300">
                  <Lightbulb className="h-3.5 w-3.5 shrink-0" />
                  ខ. សំណួរបំផុសគំនិតដោយខ្លួនឯង
                </div>
                <ul className="space-y-1.5 text-stone-800 dark:text-slate-200">
                  {activeStep.brainstormQuestions.map((qText, idx) => (
                    <li key={idx} className="flex gap-2">
                      <span className="font-bold text-indigo-700 dark:text-indigo-300 shrink-0">
                        ?
                      </span>
                      <span>{qText}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Extra Interactive 3-Evidence Brainstormer when on បកស្រាយប្រធាន */}
            {activeStep.id === 'body-elaborate' && (
              <div className="mt-4 pt-4 border-t border-[#E3D7C4] dark:border-slate-800 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-bold text-stone-900 dark:text-white">
                    វិធីរកអំណះអំណាងទាំង ៣ ប្រភព (សង្គម · ប្រវត្តិសាស្ត្រ · អក្សរសិល្ប៍)
                  </div>
                  <div className="flex items-center gap-1 rounded-xl bg-white dark:bg-slate-800 p-1 border border-[#DFD2BE] dark:border-slate-700">
                    {EXPOSITORY_EVIDENCE_PILLARS.map((pillar) => (
                      <button
                        key={pillar.id}
                        type="button"
                        onClick={() => setActiveEvidenceTab(pillar.id)}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          activeEvidenceTab === pillar.id
                            ? 'bg-indigo-700 text-white dark:bg-indigo-500'
                            : 'text-stone-600 dark:text-slate-300 hover:text-stone-950 dark:hover:text-white'
                        }`}
                      >
                        {pillar.id === 'society'
                          ? 'សង្គម'
                          : pillar.id === 'history'
                          ? 'ប្រវត្តិសាស្ត្រ'
                          : 'អក្សរសិល្ប៍'}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl bg-white dark:bg-slate-800/75 border border-[#DFD2BE] dark:border-slate-700 p-3.5 text-xs space-y-2">
                  <div className="font-bold text-indigo-700 dark:text-amber-300">
                    {activeEvidence.title}
                  </div>
                  <p className="text-stone-700 dark:text-slate-200 leading-relaxed">
                    {activeEvidence.howToBrainstorm}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div>
                      <div className="font-bold text-stone-900 dark:text-white mb-1">
                        សំណួរដឹកនាំការគិត៖
                      </div>
                      <ul className="space-y-1 text-stone-700 dark:text-slate-300">
                        {activeEvidence.guidingQuestions.map((q, i) => (
                          <li key={i}>• {q}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <div className="font-bold text-stone-900 dark:text-white mb-1">
                        ឧទាហរណ៍សម្រាប់ទាញប្រើ៖
                      </div>
                      <ul className="space-y-1 text-stone-700 dark:text-slate-300">
                        {activeEvidence.sampleExamples.map((ex, i) => (
                          <li key={i}>— {ex}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Sentence Templates + Concrete Examples */}
            <div className="mt-4 pt-4 border-t border-[#E3D7C4] dark:border-slate-800 space-y-3 text-xs sm:text-[13px]">
              <div className="rounded-xl bg-amber-50/80 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-800/50 p-3.5">
                <div className="font-bold text-amber-950 dark:text-amber-300 mb-1.5">
                  គ. គំរូឃ្លាភ្ជាប់ និងទម្រង់ប្រយោគសម្រាប់ចាប់ផ្តើម
                </div>
                <ul className="space-y-1 text-stone-800 dark:text-slate-200 font-medium">
                  {activeStep.sentenceTemplates.map((tpl, idx) => (
                    <li key={idx}>• {tpl}</li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl bg-white dark:bg-slate-800/75 border border-[#DFD2BE] dark:border-slate-700 p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-stone-900 dark:text-white">
                    ឃ. ឧទាហរណ៍ជាក់ស្តែង
                  </span>
                  <div className="flex items-center gap-1 rounded-lg bg-[#F5EFE4] dark:bg-slate-900 p-0.5">
                    <button
                      type="button"
                      onClick={() => setExampleMode('general')}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                        exampleMode === 'general'
                          ? 'bg-amber-700 text-white dark:bg-amber-500 dark:text-stone-950'
                          : 'text-stone-600 dark:text-slate-300'
                      }`}
                    >
                      ប្រធានទូទៅ
                    </button>
                    <button
                      type="button"
                      onClick={() => setExampleMode('literary')}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                        exampleMode === 'literary'
                          ? 'bg-amber-700 text-white dark:bg-amber-500 dark:text-stone-950'
                          : 'text-stone-600 dark:text-slate-300'
                      }`}
                    >
                      ប្រធានអក្សរសិល្ប៍
                    </button>
                  </div>
                </div>
                <p className="whitespace-pre-line text-stone-800 dark:text-slate-200 leading-relaxed">
                  {exampleMode === 'general'
                    ? activeStep.generalExample
                    : activeStep.literaryExample}
                </p>
                <p className="pt-2 border-t border-[#EFE6D6] dark:border-slate-700 text-xs font-semibold text-rose-700 dark:text-rose-300">
                  ចំណុចគួរប្រយ័ត្ន៖ {activeStep.pitfallTip}
                </p>
              </div>
            </div>
          </div>

          {/* Interactive Self-Brainstorming Mini-Builder */}
          <div className="rounded-2xl border border-[#E3D7C4] dark:border-slate-700 bg-[#FAF5EC]/75 dark:bg-slate-900/60 p-5 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-sm font-bold text-stone-900 dark:text-white">
                <PenLine className="h-4 w-4 text-amber-700 dark:text-amber-300" />
                ហាត់បំផុសគំនិតខ្លួនឯង (សម្រាប់ចំណុចទី {activeStep.stepNumber}៖{' '}
                {activeStep.title})
              </div>
              <button
                type="button"
                onClick={() => {
                  setStepDrafts({});
                }}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-stone-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-300 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                សម្អាតសេចក្តីព្រាង
              </button>
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {BRAINSTORM_SAMPLE_PROMPTS.map((sp) => (
                  <button
                    key={sp.id}
                    type="button"
                    onClick={() => setPracticePrompt(sp.prompt)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      practicePrompt === sp.prompt
                        ? 'bg-amber-700 border-amber-700 text-white dark:bg-amber-500 dark:text-stone-950'
                        : 'border-[#DFD2BE] dark:border-slate-700 bg-white dark:bg-slate-800 text-stone-700 dark:text-slate-200 hover:bg-amber-50 dark:hover:bg-slate-700'
                    }`}
                  >
                    {sp.typeLabel}៖ {sp.prompt}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={practicePrompt}
                onChange={(e) => setPracticePrompt(e.target.value)}
                placeholder="ឬវាយបញ្ចូលប្រធានបទផ្ទាល់ខ្លួនរបស់អ្នកនៅទីនេះ..."
                className="w-full rounded-xl border border-[#DFD2BE] dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-semibold text-stone-900 dark:text-white placeholder:text-stone-400 focus:border-amber-600 focus:outline-none"
              />
            </div>

            <textarea
              rows={3}
              value={stepDrafts[activeStep.id] ?? ''}
              onChange={(e) =>
                setStepDrafts((prev) => ({
                  ...prev,
                  [activeStep.id]: e.target.value,
                }))
              }
              placeholder={activeStep.scratchpadPrompt}
              className="w-full rounded-xl border border-[#DFD2BE] dark:border-slate-700 bg-white dark:bg-slate-900 p-3 text-xs sm:text-sm leading-relaxed text-stone-900 dark:text-white placeholder:text-stone-400 focus:border-amber-600 focus:outline-none"
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-[11px] font-medium text-stone-600 dark:text-slate-400">
                {savedToNotesMsg
                  ? 'បានរក្សាទុកគម្រោងទាំង ១០ ចំណុចទៅក្នុងកំណត់ត្រាសិក្សារួចរាល់!'
                  : 'រាល់ការព្រាងគំនិតរបស់អ្នកត្រូវបានរក្សាទុកដោយស្វ័យប្រវត្តិ'}
              </span>
              <button
                type="button"
                onClick={handleSaveBrainstormToNotes}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-700 hover:bg-indigo-800 dark:bg-indigo-500 px-4 py-2 text-xs font-bold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <BookmarkPlus className="h-3.5 w-3.5" />
                រក្សាទុកគម្រោងក្នុងកំណត់ត្រា
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
