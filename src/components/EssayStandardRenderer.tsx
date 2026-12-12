import { BookOpenCheck, FileText } from 'lucide-react';
import { useState } from 'react';
import {
  detectLiteraryWorksInText,
  getThreeLiteraryWorksForEssay,
} from '../data/expositoryLiteraryHelper';
import type { EssayPrompt, EssayType } from '../types';

function getSampleDocumentHeading(type: EssayType): string {
  if (type === 'ពិពណ៌នា') return 'សេចក្ដីពិពណ៌នា';
  if (type === 'សរសេរសំបុត្រ') return 'សំបុត្រគំរូ';
  return 'សេចក្ដីអធិប្បាយ';
}

function getKeywordOrdinals(idx: number): string {
  if (idx === 0) return 'ពាក្យទី១';
  if (idx === 1) return 'ឯពាក្យទី២';
  if (idx === 2) return 'ដោយឡែកពាក្យទី៣';
  return `ពាក្យទី${idx + 1}`;
}

interface SegmentedDiscussionProse {
  introParas: string[];
  keywordParas: string[];
  proParas: string[];
  conParas: string[];
  synthParas: string[];
  conclusionParas: string[];
}

interface SegmentedComparativeProse {
  introParas: string[];
  keywordParas: string[];
  similarityParas: string[];
  differenceParas: string[];
  summaryParas: string[];
  conclusionParas: string[];
}

interface SegmentedExpositoryProse {
  introLeadParas: string[];
  introQuestionParas: string[];
  keywordParas: string[];
  elaborationParas: string[];
  literaryParas: string[];
  summaryParas: string[];
  conclusionParas: string[];
}

function segmentDiscussionEssay(essay: EssayPrompt): SegmentedDiscussionProse {
  const paras = essay.sampleEssay;
  if (paras.length <= 3) {
    return {
      introParas: paras.slice(0, 1),
      keywordParas: [],
      proParas: paras.slice(1, 2),
      conParas: [],
      synthParas: [],
      conclusionParas: paras.slice(2),
    };
  }

  // 1. Find intro end (usually paragraph with '?' at index 1 or 0)
  let introEnd = 1;
  if (paras.length >= 4 && paras[1].includes('?')) {
    introEnd = 2;
  } else if (paras[0].includes('?') && paras.length >= 4) {
    introEnd = 1;
  }

  // 2. Find conclusion start (last 1-2 paragraphs)
  let conclusionStart = paras.length - 1;
  const endMarkers =
    /^(ឆ្លងតាមការពិភាក្សា|សរុបសេចក្តីមក|វាយតម្លៃជារួម|ឆ្លងតាមការបកស្រាយ|ជាទីបញ្ចប់|សរុបមក|ក្នុងនាមជា)/;
  for (let i = Math.max(introEnd + 1, paras.length - 3); i < paras.length; i++) {
    if (endMarkers.test(paras[i].trim())) {
      conclusionStart = i;
      break;
    }
  }
  // Ensure conclusion has at least last paragraph, and if second-to-last starts with វាយតម្លៃ/ឆ្លងតាម/សរុបសេចក្តីមក
  if (
    conclusionStart === paras.length - 1 &&
    paras.length >= 10 &&
    /^(វាយតម្លៃ|ឆ្លងតាម|សរុបសេចក្តីមក)/.test(paras[paras.length - 2].trim())
  ) {
    conclusionStart = paras.length - 2;
  }

  const bodySliceEnd = conclusionStart;

  // 3. Find counter-argument start inside [introEnd, bodySliceEnd)
  let counterIdx = -1;
  const counterRegex =
    /^(ផ្ទុយទៅវិញ|យ៉ាងណាមិញ|ប៉ុន្តែ|ម្ខាងទៀត|ម្យ៉ាងទៀត|ដោយឡែក|ទោះជាយ៉ាងណា.*មតិ|មតិផ្ទុយ|មតិទី\s*២|ងាកមកពិនិត្យមតិទី\s*២|កត្តាទី១.*មតិ|តើ.*ពិតមែន|យ៉ាងណាក្តី)/;
  for (let i = introEnd; i < bodySliceEnd; i++) {
    if (counterRegex.test(paras[i].trim())) {
      counterIdx = i;
      break;
    }
  }
  if (counterIdx === -1) {
    // Fallback split roughly in middle of body
    counterIdx = Math.min(
      bodySliceEnd - 1,
      introEnd + Math.max(1, Math.floor((bodySliceEnd - introEnd) / 2))
    );
  }

  // 4. Find synthesis start inside (counterIdx, bodySliceEnd)
  let synthIdx = -1;
  const synthRegex =
    /^(សំយោគ|ឈានដល់មតិរួម|រួមសេចក្តី|ឆ្លងតាមការ|ដូច្នេះ\s*(យើងអាចសំយោគ|មតិទាំងពីរ)?|ឈានដល់ការពិភាក្សាប្រៀបធៀប|មតិទាំងពីរខាងលើ|ជាការសំយោគ|សរុបការវិភាគ)/;
  for (let i = counterIdx + 1; i < bodySliceEnd; i++) {
    if (synthRegex.test(paras[i].trim())) {
      synthIdx = i;
      break;
    }
  }

  // 5. Check if paragraph(s) between introEnd and pro explain keywords/meaning/context
  let proStart = introEnd;
  if (
    proStart < counterIdx &&
    /^(ជាបឋម|ដំបូង\s*«|មុននឹង|ដើម្បីពិភាក្សា|ដើម្បីធ្វើការ|ក្នុងការសិក្សា)/.test(
      paras[proStart].trim()
    ) &&
    !/មតិស្រប|មតិទី\s*១|ម្ខាង/.test(paras[proStart].trim())
  ) {
    proStart++;
    if (
      proStart < counterIdx &&
      /^(ក្រឡេកទៅមើលសាវតា|ដូចនេះ|រួមន័យ|សរុបន័យ)/.test(paras[proStart].trim())
    ) {
      proStart++;
    }
  }

  // Handle special case like ID 642 where counterIdx is a 1-sentence question bridging into arguments
  const keywordParas = paras.slice(introEnd, proStart);
  const proParas = paras.slice(proStart, counterIdx);
  const conEnd = synthIdx !== -1 ? synthIdx : bodySliceEnd;
  const conParas = paras.slice(counterIdx, conEnd);
  const synthParas = synthIdx !== -1 ? paras.slice(synthIdx, bodySliceEnd) : [];
  const conclusionParas = paras.slice(conclusionStart);

  return {
    introParas: paras.slice(0, introEnd),
    keywordParas,
    proParas,
    conParas,
    synthParas,
    conclusionParas,
  };
}

function segmentComparativeEssay(essay: EssayPrompt): SegmentedComparativeProse {
  const paras = essay.sampleEssay;
  if (paras.length <= 3) {
    return {
      introParas: paras.slice(0, 1),
      keywordParas: [],
      similarityParas: paras.slice(1, 2),
      differenceParas: [],
      summaryParas: [],
      conclusionParas: paras.slice(2),
    };
  }

  let introEnd = 1;
  if (paras.length >= 4 && paras[1].includes('?')) {
    introEnd = 2;
  }

  let conclusionStart = paras.length - 1;
  if (
    paras.length >= 10 &&
    /^(វាយតម្លៃជារួម|ឆ្លងតាមការបកស្រាយ|សរុបសេចក្តីមក)/.test(
      paras[paras.length - 2].trim()
    )
  ) {
    conclusionStart = paras.length - 2;
  }

  let keywordEnd = introEnd;
  if (
    keywordEnd < conclusionStart &&
    /^(ជាបឋម|មុននឹង|ដើម្បីឱ្យមានភាពងាយស្រួល)/.test(paras[keywordEnd].trim()) &&
    !/លក្ខណៈដូចគ្នា|ចំណុចដូចគ្នា/.test(paras[keywordEnd].trim())
  ) {
    keywordEnd++;
  }

  let diffIdx = -1;
  const diffRegex =
    /^(ទោះជាយ៉ាងណា|ប៉ុន្តែ|ម្យ៉ាងវិញទៀត|បើប្រៀបធៀបលក្ខណៈខុសគ្នា|លក្ខណៈខុសគ្នា|ភាពខុសគ្នា|ដោយឡែក)/;
  for (let i = keywordEnd; i < conclusionStart; i++) {
    if (diffRegex.test(paras[i].trim())) {
      diffIdx = i;
      break;
    }
  }
  if (diffIdx === -1) {
    diffIdx = Math.min(
      conclusionStart - 1,
      keywordEnd + Math.max(1, Math.floor((conclusionStart - keywordEnd) / 2))
    );
  }

  let sumIdx = -1;
  const sumRegex =
    /^(សរុប|តាមការប្រៀបធៀប|ឈានដល់ការវាយតម្លៃ|ដូច្នេះ|រួមសេចក្តី)/;
  for (let i = diffIdx + 1; i < conclusionStart; i++) {
    if (sumRegex.test(paras[i].trim())) {
      sumIdx = i;
      break;
    }
  }

  return {
    introParas: paras.slice(0, introEnd),
    keywordParas: paras.slice(introEnd, keywordEnd),
    similarityParas: paras.slice(keywordEnd, diffIdx),
    differenceParas: paras.slice(diffIdx, sumIdx !== -1 ? sumIdx : conclusionStart),
    summaryParas: sumIdx !== -1 ? paras.slice(sumIdx, conclusionStart) : [],
    conclusionParas: paras.slice(conclusionStart),
  };
}

function segmentExpositoryEssay(essay: EssayPrompt): SegmentedExpositoryProse {
  const paras = essay.sampleEssay;
  if (paras.length <= 2) {
    return {
      introLeadParas: paras.slice(0, 1),
      introQuestionParas: essay.intro.problemQuestion
        ? [essay.intro.problemQuestion]
        : [],
      keywordParas: [],
      elaborationParas: paras.slice(1, -1),
      literaryParas: [],
      summaryParas: [],
      conclusionParas: paras.slice(-1),
    };
  }

  // 1. Separate I. សេចក្តីផ្តើម -> para 1 (លំនាំ + ចំណូល) & para 2 (ចំណោទបញ្ហា)
  const introLeadParas = [paras[0]];
  let introQuestionParas: string[] = [];
  let remainingStartIdx = 1;
  const remaining: string[] = [];

  if (paras[1] && paras[1].includes('?')) {
    const qIdx = paras[1].indexOf('?');
    const questionPart = paras[1].slice(0, qIdx + 1).trim();
    const afterQuestion = paras[1].slice(qIdx + 1).trim();
    if (afterQuestion.length > 25) {
      introQuestionParas = [questionPart];
      remaining.push(afterQuestion);
      remainingStartIdx = 2;
    } else {
      introQuestionParas = [paras[1]];
      remainingStartIdx = 2;
    }
  } else if (essay.intro.problemQuestion) {
    introQuestionParas = [essay.intro.problemQuestion];
  }

  for (let i = remainingStartIdx; i < paras.length; i++) {
    remaining.push(paras[i]);
  }

  if (remaining.length === 0) {
    return {
      introLeadParas,
      introQuestionParas,
      keywordParas: [],
      elaborationParas: [],
      literaryParas: [],
      summaryParas: [],
      conclusionParas: [
        `${essay.conclusion.evaluation} ${essay.conclusion.personalAction}`,
      ],
    };
  }

  // 2. Separate III. បញ្ចប់សេចក្តី (last 1 paragraph, or split if combined with សរុប)
  let conclusionStart = remaining.length - 1;
  let conclusionParas: string[] = [];
  const lastParaTrimmed = remaining[remaining.length - 1].trim();

  if (/^(សរុបមក|សរុបសេចក្តី)/.test(lastParaTrimmed)) {
    const splitMatch = lastParaTrimmed.match(/^(.*?។)\s*(ដូច្នេះ.*)$/);
    if (splitMatch) {
      remaining[remaining.length - 1] = splitMatch[1].trim();
      conclusionParas = [splitMatch[2].trim()];
      conclusionStart = remaining.length;
    } else {
      conclusionParas = [
        `${essay.conclusion.evaluation} ${essay.conclusion.personalAction}`,
      ];
      conclusionStart = remaining.length;
    }
  } else {
    conclusionParas = remaining.slice(conclusionStart);
  }

  // 3. Separate ១. ឃ្លាភ្ជាប់ · ២. ពន្យល់ពាក្យ · ៣. ពន្យល់ន័យ
  let keywordEnd = 0;
  if (
    keywordEnd < conclusionStart &&
    /^(ជាបឋម|ដំបូង|ដើម្បី|មុននឹង|«)/.test(remaining[keywordEnd].trim())
  ) {
    keywordEnd++;
    if (
      keywordEnd < conclusionStart &&
      /^(ខ្លឹមសាររួម|ន័យរួម|ជារួម|សរុបន័យ)/.test(remaining[keywordEnd].trim())
    ) {
      keywordEnd++;
    }
  }

  // 4. Separate ៥. សរុប
  let sumIdx = -1;
  for (
    let i = Math.max(keywordEnd + 1, conclusionStart - 2);
    i < conclusionStart;
    i++
  ) {
    if (
      /^(សរុបសេចក្តី|សរុបសេចក្ដី|សរុបមក|សរុបមតិ|រួមសេចក្តី)/.test(
        remaining[i].trim()
      )
    ) {
      sumIdx = i;
      break;
    }
  }

  const bodyEnd = sumIdx !== -1 ? sumIdx : conclusionStart;
  const midParas = remaining.slice(keywordEnd, bodyEnd);

  // 5. Split ៤. បកស្រាយ into general/social/historical vs ក្នុងអក្សរសិល្ប៍ (៣ រឿងជានិច្ច)
  const elaborationParas: string[] = [];
  const literaryParas: string[] = [];
  for (const p of midParas) {
    if (
      detectLiteraryWorksInText(p).length > 0 ||
      /(ក្នុងអក្សរសិល្ប៍|វណ្ណកម្មអក្សរសិល្ប៍|ប្រលោមលោក.*រឿង)/.test(p)
    ) {
      literaryParas.push(p);
    } else {
      elaborationParas.push(p);
    }
  }

  return {
    introLeadParas,
    introQuestionParas,
    keywordParas: remaining.slice(0, keywordEnd),
    elaborationParas,
    literaryParas,
    summaryParas: sumIdx !== -1 ? remaining.slice(sumIdx, conclusionStart) : [],
    conclusionParas,
  };
}

export function ColorCodedOutline({ activeEssay }: { activeEssay: EssayPrompt }) {
  const isDiscussion =
    activeEssay.essayType === 'អត្ថាធិប្បាយពិភាក្សាសុទ្ធ' ||
    activeEssay.essayType === 'អត្ថាធិប្បាយពិភាក្សាប្រៀបធៀប' ||
    Boolean(activeEssay.discussionSections);

  const isComparativeOnly =
    activeEssay.essayType === 'អត្ថាធិប្បាយប្រៀបធៀប' ||
    (!isDiscussion && Boolean(activeEssay.comparisonSections));

  // 1. STANDARD DISCUSSION OUTLINE (Matching 2-sheet template: តែងសេចក្តីប្រធានបែបពិភាក្សា)
  if (isDiscussion) {
    const proPoints = activeEssay.body.mainPoints.filter((pt) =>
      /មតិទី\s*១|មតិស្រប|ស្រប/.test(pt.heading)
    );
    const conPoints = activeEssay.body.mainPoints.filter((pt) =>
      /មតិទី\s*២|មតិផ្ទុយ|ផ្ទុយ/.test(pt.heading)
    );

    return (
      <div className="khmer-article-font space-y-6 text-xs sm:text-[14px] leading-relaxed text-stone-800 dark:text-slate-200">
        {/* Banner */}
        <div className="rounded-xl bg-[#FAF5EC] dark:bg-slate-900/70 border border-[#E3D7C4] dark:border-slate-700 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-bold text-rose-700 dark:text-amber-300">
            គម្រោងស្តង់ដារ៖ តែងសេចក្តីប្រធានបែបពិភាក្សា
          </span>
          <span className="text-stone-600 dark:text-slate-300 font-medium">
            I. សេចក្តីផ្តើម · II. តួសេចក្តី (១. មតិស្រប · ២. មតិផ្ទុយ · ៣. សំយោគមតិ) · III. សេចក្តីបញ្ចប់
          </span>
        </div>

        {/* I. សេចក្តីផ្តើម */}
        <div className="space-y-2.5">
          <h4 className="text-base font-bold text-rose-700 dark:text-rose-300">
            I. សេចក្តីផ្តើម
          </h4>
          <div className="rounded-2xl bg-sky-50/80 dark:bg-sky-950/25 p-4 sm:p-5 space-y-3 border border-sky-200 dark:border-sky-800/60">
            <div>
              <span className="font-bold text-sky-900 dark:text-sky-300">
                ❖ លំនាំបញ្ហា{' '}
              </span>
              <span className="text-[11px] text-stone-500 dark:text-slate-400">
                (លើកលំនាំទូទៅដែលទាក់ទងនឹងប្រធាន)៖{' '}
              </span>
              <p className="mt-1">{activeEssay.intro.leadIn}</p>
            </div>
            <div>
              <span className="font-bold text-sky-900 dark:text-sky-300">
                ❖ ចំណូលបញ្ហា{' '}
              </span>
              <span className="text-[11px] text-stone-500 dark:text-slate-400">
                (លើកពីមូលហេតុដែលធ្វើឱ្យមានបញ្ហានេះកើតឡើង)៖{' '}
              </span>
              <p className="mt-1">{activeEssay.intro.introduceTopic}</p>
            </div>
            <div>
              <span className="font-bold text-rose-700 dark:text-rose-300">
                ❖ ចំណោទបញ្ហា{' '}
              </span>
              <span className="text-[11px] text-stone-500 dark:text-slate-400">
                (តើ....ត្រឹមត្រូវឬទេ? / តើ.....សមស្របឬទេ? / តើមតិមួយណាត្រឹមត្រូវជាង?)៖{' '}
              </span>
              <p className="mt-1 font-medium">{activeEssay.intro.problemQuestion}</p>
            </div>
          </div>
        </div>

        {/* II. តួសេចក្តី */}
        <div className="space-y-3">
          <h4 className="text-base font-bold text-rose-700 dark:text-rose-300">
            II. តួសេចក្តី
          </h4>
          <div className="rounded-2xl bg-indigo-50/55 dark:bg-indigo-950/20 p-4 sm:p-5 space-y-4 border border-indigo-200/90 dark:border-indigo-800/60">
            {/* ឃ្លាភ្ជាប់សេចក្តី */}
            <div className="rounded-xl bg-amber-50/90 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 p-3.5 space-y-1">
              <div className="font-bold text-amber-900 dark:text-amber-300">
                ❖ ឃ្លាភ្ជាប់សេចក្តី
              </div>
              <p className="text-stone-900 dark:text-slate-100">
                {activeEssay.body.transition}
              </p>
              <p className="text-[11px] text-stone-600 dark:text-slate-400">
                គំរូ៖ «ដើម្បីពិភាក្សាឱ្យបានស៊ីជម្រៅនូវ......យើងគួរយល់ន័យនៃពាក្យគន្លឹះមួយចំនួនសិន។» ឬ «មុននឹងធ្វើការពិចារណាឱ្យគ្រប់ជ្រុងជ្រោយ ជាបឋមយើងគួរយល់ថា "..."។»
              </p>
            </div>

            {/* ពន្យល់ពាក្យគន្លឹះ (ដូចប្រធានពន្យល់) */}
            {activeEssay.keywords.length > 0 && (
              <div className="rounded-xl bg-white dark:bg-slate-900/70 border border-indigo-200/70 dark:border-slate-700 p-3.5 space-y-2">
                <div className="font-bold text-indigo-800 dark:text-indigo-300">
                  ❖ ពន្យល់ពាក្យគន្លឹះ (ដូចប្រធានពន្យល់)៖
                </div>
                <ul className="space-y-1.5 pl-2">
                  {activeEssay.keywords.map((kw, i) => (
                    <li key={i}>
                      – {getKeywordOrdinals(i)}{' '}
                      <span className="font-bold text-indigo-700 dark:text-amber-300">
                        «{kw.term}»
                      </span>{' '}
                      មានន័យថា {kw.meaning}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* ពន្យល់ន័យប្រធាន */}
            <div className="rounded-xl bg-violet-50/85 dark:bg-violet-950/30 border border-violet-200 dark:border-violet-800/50 p-3.5 space-y-1">
              <div className="font-bold text-violet-900 dark:text-violet-300">
                ❖ ពន្យល់ន័យប្រធាន{' '}
                <span className="text-[11px] font-normal text-stone-600 dark:text-slate-400">
                  (តើប្រធានចង់និយាយយ៉ាងណា? ពន្យល់ខ្លី តែក្ដោបអត្ថន័យឱ្យគ្រប់គ្រាន់)៖
                </span>
              </div>
              <p>{activeEssay.thesisMeaning}</p>
            </div>

            {/* ឃ្លាភ្ជាប់សេចក្តីចូលមតិស្រប */}
            <div className="rounded-xl bg-white/90 dark:bg-slate-900/60 border border-dashed border-emerald-300 dark:border-emerald-700 px-3.5 py-2.5 text-xs">
              <strong className="text-emerald-800 dark:text-emerald-300">
                ❖ ឃ្លាភ្ជាប់សេចក្តី៖{' '}
              </strong>
              ផ្អែកលើន័យនៃពាក្យគន្លឹះ និងន័យសេចក្តីរបស់ប្រធានខាងលើ មតិមួយចំនួនពិសេសអ្នកគាំទ្រទស្សនៈទី១យល់ថា៖
            </div>

            {/* ១. មតិស្រប */}
            <div className="rounded-xl bg-emerald-50/85 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 p-4 space-y-2.5">
              <div className="font-bold text-sm text-emerald-900 dark:text-emerald-300">
                ១. មតិស្រប
              </div>
              <div>
                <div className="font-bold text-emerald-800 dark:text-emerald-200">
                  • បកស្រាយ + អះអាង{' '}
                  <span className="text-[11px] font-normal text-stone-600 dark:text-slate-400">
                    (ពន្យល់ និងរកអំណះអំណាងការពារឱ្យបានរឹងមាំ ពីចំណុចពុំសូវសំខាន់ទៅសំខាន់)៖
                  </span>
                </div>
                {activeEssay.discussionSections && (
                  <p className="mt-1">{activeEssay.discussionSections.thesisPro}</p>
                )}
                {proPoints.length > 0 && (
                  <div className="mt-2 space-y-1.5">
                    {proPoints.map((pt, idx) => (
                      <div
                        key={idx}
                        className="rounded-lg bg-white/80 dark:bg-slate-900/50 p-2.5 border border-emerald-200/70 dark:border-emerald-800/40"
                      >
                        <div className="font-bold text-emerald-900 dark:text-emerald-200">
                          {pt.heading}
                        </div>
                        <p className="text-xs mt-0.5">{pt.detail}</p>
                        <p className="text-xs mt-1 text-stone-600 dark:text-slate-300">
                          <strong>ឧទាហរណ៍៖ </strong>
                          {pt.example}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
                {activeEssay.discussionSections &&
                  activeEssay.discussionSections.thesisProExamples.length > 0 && (
                    <ul className="mt-2 pl-4 text-xs text-stone-700 dark:text-slate-300 space-y-1">
                      {activeEssay.discussionSections.thesisProExamples.map((ex, i) => (
                        <li key={i}>• {ex}</li>
                      ))}
                    </ul>
                  )}
              </div>
              <div className="pt-2 border-t border-emerald-200/80 dark:border-emerald-800/50 text-xs">
                <strong className="text-emerald-900 dark:text-emerald-300">
                  • សរុបមតិស្រប{' '}
                </strong>
                <span className="text-stone-600 dark:text-slate-400">
                  (សរុបតែខ្លឹមសារសំខាន់ៗ ដោយពុំចាំបាច់បកស្រាយទៀតទេ)។
                </span>
              </div>
              <div className="rounded-lg bg-white/85 dark:bg-slate-900/60 border border-dashed border-rose-300 dark:border-rose-700 px-3 py-2 text-xs">
                <strong className="text-rose-700 dark:text-rose-300">
                  ❖ ឃ្លាភ្ជាប់សេចក្តីចូលមតិផ្ទុយ៖{' '}
                </strong>
                «តែទោះជាមតិខាងលើមានអំណះអំណាងល្មមការពារមតិបានយ៉ាងណាក៏ដោយ ក៏មតិមួយចំនួនទៀតយល់ផ្ទុយទៅវិញថា...» ឬ «ផ្ទុយទៅវិញ អ្នកមិនយល់ស្របគិតថា...»
              </div>
            </div>

            {/* ២. មតិផ្ទុយ */}
            <div className="rounded-xl bg-rose-50/85 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/60 p-4 space-y-2.5">
              <div className="font-bold text-sm text-rose-900 dark:text-rose-300">
                ២. មតិផ្ទុយ
              </div>
              <div>
                <div className="font-bold text-rose-800 dark:text-rose-200">
                  • បកស្រាយ + អះអាង{' '}
                  <span className="text-[11px] font-normal text-stone-600 dark:text-slate-400">
                    (ពន្យល់ និងរកអំណះអំណាងការពារមតិផ្ទុយឱ្យបានរឹងមាំ ពីចំណុចមិនសូវសំខាន់ឱ្យទៅសំខាន់)៖
                  </span>
                </div>
                {activeEssay.discussionSections && (
                  <p className="mt-1">{activeEssay.discussionSections.antithesisCon}</p>
                )}
                {conPoints.length > 0 && (
                  <div className="mt-2 space-y-1.5">
                    {conPoints.map((pt, idx) => (
                      <div
                        key={idx}
                        className="rounded-lg bg-white/80 dark:bg-slate-900/50 p-2.5 border border-rose-200/70 dark:border-rose-800/40"
                      >
                        <div className="font-bold text-rose-900 dark:text-rose-200">
                          {pt.heading}
                        </div>
                        <p className="text-xs mt-0.5">{pt.detail}</p>
                        <p className="text-xs mt-1 text-stone-600 dark:text-slate-300">
                          <strong>ឧទាហរណ៍៖ </strong>
                          {pt.example}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
                {activeEssay.discussionSections &&
                  activeEssay.discussionSections.antithesisConExamples.length > 0 && (
                    <ul className="mt-2 pl-4 text-xs text-stone-700 dark:text-slate-300 space-y-1">
                      {activeEssay.discussionSections.antithesisConExamples.map((ex, i) => (
                        <li key={i}>• {ex}</li>
                      ))}
                    </ul>
                  )}
              </div>
              <div className="pt-2 border-t border-rose-200/80 dark:border-rose-800/50 text-xs">
                <strong className="text-rose-900 dark:text-rose-300">
                  • សរុបមតិផ្ទុយ{' '}
                </strong>
                <span className="text-stone-600 dark:text-slate-400">
                  (សរុបតែខ្លឹមសារណាដែលសំខាន់ៗ ដោយពុំចាំបាច់បកស្រាយទៀតទេ)។
                </span>
              </div>
              <div className="rounded-lg bg-white/85 dark:bg-slate-900/60 border border-dashed border-indigo-300 dark:border-indigo-700 px-3 py-2 text-xs">
                <strong className="text-indigo-800 dark:text-indigo-300">
                  ❖ ឃ្លាភ្ជាប់សេចក្តីចូលសំយោគ៖{' '}
                </strong>
                «មតិទាំងពីរខាងលើសុទ្ធតែមានអំណះអំណាងរៀងៗខ្លួន។ ដូចនេះ តើយើងយល់យ៉ាងណាវិញ?»
              </div>
            </div>

            {/* ៣. សំយោគមតិ (ក · ខ · គ) */}
            <div className="rounded-xl bg-indigo-100/75 dark:bg-indigo-950/45 border border-indigo-300 dark:border-indigo-700/60 p-4 space-y-3">
              <div className="font-bold text-sm text-indigo-950 dark:text-indigo-200">
                ៣. សំយោគមតិ
              </div>
              <div className="space-y-2 text-xs sm:text-[13px]">
                <div className="rounded-lg bg-white/85 dark:bg-slate-900/65 p-3 border border-indigo-200/70 dark:border-slate-700">
                  <strong className="text-emerald-800 dark:text-emerald-300">
                    ក. វាយតម្លៃមតិស្រប{' '}
                  </strong>
                  <span className="text-stone-500 dark:text-slate-400">
                    (បើឯកភាពតាមមតិស្រប តើសមស្របទេ? ព្រោះអ្វី? ហើយវាផ្តល់ផលល្អ និងផលអាក្រក់បែបណាខ្លះ?)៖
                  </span>
                  <p className="mt-1">
                    {activeEssay.discussionSections?.thesisPro ??
                      'មតិស្របមានផ្នែកត្រឹមត្រូវ និងផ្តល់គុណសម្បត្តិក្នុងជ្រុងជាក់លាក់ ប៉ុន្តែនៅមានចន្លោះខ្វះខាតបើប្រកាន់យកទាំងស្រុងដោយខ្វះតុល្យភាព។'}
                  </p>
                </div>
                <div className="rounded-lg bg-white/85 dark:bg-slate-900/65 p-3 border border-indigo-200/70 dark:border-slate-700">
                  <strong className="text-rose-800 dark:text-rose-300">
                    ខ. វាយតម្លៃមតិផ្ទុយ{' '}
                  </strong>
                  <span className="text-stone-500 dark:text-slate-400">
                    (បើឯកភាពតាមមតិផ្ទុយ តើសមស្របបែបណា? ព្រោះអ្វី? ហើយវាផ្តល់ផលល្អ និងផលអាក្រក់បែបណាខ្លះ?)៖
                  </span>
                  <p className="mt-1">
                    {activeEssay.discussionSections?.antithesisCon ??
                      'មតិផ្ទុយជួយបំពេញជ្រុងខ្វះខាតនៃមតិទី១ ប៉ុន្តែបើជ្រុលនិយមពេកក៏បង្កផលប៉ះពាល់ដូចគ្នា។'}
                  </p>
                </div>
                <div className="rounded-lg bg-white/95 dark:bg-slate-900/80 p-3 border border-indigo-300 dark:border-indigo-700">
                  <strong className="text-indigo-900 dark:text-indigo-300">
                    គ. យើងយល់យ៉ាងណា?{' '}
                  </strong>
                  <span className="text-stone-500 dark:text-slate-400">
                    (មតិយើងផ្ទាល់ ក្រោយវិភាគលើ មតិស្រប និង មតិផ្ទុយ)៖
                  </span>
                  <p className="mt-1 font-medium">
                    {activeEssay.discussionSections?.synthesis ??
                      activeEssay.body.interimSummary}
                  </p>
                </div>
              </div>

              {activeEssay.comparisonSections && (
                <div className="pt-2 border-t border-indigo-300/70 dark:border-indigo-700/50 space-y-2.5">
                  <div className="font-bold text-xs text-indigo-950 dark:text-indigo-200">
                    តារាងប្រៀបធៀបបន្ថែម (សម្រាប់ប្រធានពិភាក្សាប្រៀបធៀប)៖
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    <div className="rounded-lg bg-emerald-50/90 dark:bg-emerald-950/35 p-3 border border-emerald-200 dark:border-emerald-800/60">
                      <div className="font-bold text-emerald-800 dark:text-emerald-300 mb-1">
                        លក្ខណៈដូចគ្នា
                      </div>
                      <ul className="space-y-1">
                        {activeEssay.comparisonSections.similarities.map((s, i) => (
                          <li key={i}>• {s}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="rounded-lg bg-amber-50/90 dark:bg-amber-950/35 p-3 border border-amber-200 dark:border-amber-800/60">
                      <div className="font-bold text-amber-900 dark:text-amber-300 mb-1">
                        លក្ខណៈខុសគ្នា
                      </div>
                      <ul className="space-y-1">
                        {activeEssay.comparisonSections.differences.map((d, i) => (
                          <li key={i}>• {d}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* III. សេចក្តីបញ្ចប់ */}
        <div className="space-y-2.5">
          <h4 className="text-base font-bold text-rose-700 dark:text-rose-300">
            III. សេចក្តីបញ្ចប់
          </h4>
          <div className="rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/25 p-4 sm:p-5 space-y-2.5 border border-emerald-200 dark:border-emerald-800/60">
            <p className="text-xs text-stone-700 dark:text-slate-300">
              <strong className="text-emerald-900 dark:text-emerald-300">
                ❖ ឃ្លាភ្ជាប់សេចក្តី៖{' '}
              </strong>
              «ឆ្លងតាមការពិភាក្សារកហេតុផលរួចមក យើងអាចវាយតម្លៃជាចុងក្រោយថា...»
            </p>
            <p>
              <strong className="text-emerald-900 dark:text-emerald-300">
                ❖ វាយតម្លៃប្រធាន{' '}
              </strong>
              <span className="text-[11px] text-stone-500 dark:text-slate-400">
                (តើប្រធានខាងលើត្រឹមត្រូវ សមស្របដែរឬទេ? កម្រិតណា? ព្រោះអ្វី? / តើមតិផ្ទុយគ្នាខាងលើមួយណាប្រសើរជាង? ព្រោះអ្វី?)៖{' '}
              </span>
              {activeEssay.conclusion.evaluation}
            </p>
            <p>
              <strong className="text-emerald-900 dark:text-emerald-300">
                ❖ សំណូមពរ{' '}
              </strong>
              <span className="text-[11px] text-stone-500 dark:text-slate-400">
                (គួរអនុវត្តន៍តាម ឬចៀសវាងបែបណា? កម្រិតណា?)៖{' '}
              </span>
              {activeEssay.conclusion.personalAction}
            </p>
          </div>
        </div>
      </div>
    );
  }

  // 2. STANDARD COMPARATIVE OUTLINE (Matching Image 3: គំរូគម្រោងតែងសេចក្តីបែបប្រៀបធៀប ១០.០០ ពិន្ទុ)
  if (isComparativeOnly) {
    const simPoints = activeEssay.comparisonSections?.similarities ?? [];
    const diffPoints = activeEssay.comparisonSections?.differences ?? [];

    return (
      <div className="khmer-article-font space-y-6 text-xs sm:text-[14px] leading-relaxed text-stone-800 dark:text-slate-200">
        <div className="rounded-xl bg-[#FAF5EC] dark:bg-slate-900/70 border border-[#E3D7C4] dark:border-slate-700 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-bold text-indigo-800 dark:text-amber-300">
            គំរូគម្រោងតែងសេចក្តីបែបប្រៀបធៀប (អត្រាកំណែ ១០.០០ ពិន្ទុ)
          </span>
          <span className="font-mono font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
            ក. ១.០០ · ខ. ៧.០០ · គ. ១.០០ · រចនាបថ ១.០០
          </span>
        </div>

        {/* ក. ផ្តើមសេចក្តី (ពិន្ទុ ១.០០) */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-base font-bold text-sky-800 dark:text-sky-300">
              ក. ផ្តើមសេចក្តី
            </h4>
            <span className="font-mono text-xs font-bold text-sky-700 dark:text-sky-300 tabular-nums">
              ពិន្ទុ ១.០០
            </span>
          </div>
          <div className="rounded-2xl bg-sky-50/80 dark:bg-sky-950/25 p-4 sm:p-5 space-y-2.5 border border-sky-200 dark:border-sky-800/60">
            <p>
              <strong className="text-sky-900 dark:text-sky-300">
                – លំនាំបញ្ហា (ពិន្ទុ ០.២៥)៖{' '}
              </strong>
              {activeEssay.intro.leadIn}
            </p>
            <p>
              <strong className="text-sky-900 dark:text-sky-300">
                – ចំណូលបញ្ហា (ពិន្ទុ ០.២៥)៖{' '}
              </strong>
              {activeEssay.intro.introduceTopic}
            </p>
            <p>
              <strong className="text-rose-700 dark:text-rose-300">
                – ចំណោទបញ្ហា (ពិន្ទុ ០.៥០)៖{' '}
              </strong>
              {activeEssay.intro.problemQuestion}
            </p>
          </div>
        </div>

        {/* ខ. តួសេចក្តី (ពិន្ទុ ៧.០០) */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-base font-bold text-indigo-800 dark:text-indigo-300">
              ខ. តួសេចក្តី
            </h4>
            <span className="font-mono text-xs font-bold text-indigo-700 dark:text-indigo-300 tabular-nums">
              ពិន្ទុ ៧.០០
            </span>
          </div>
          <div className="rounded-2xl bg-indigo-50/55 dark:bg-indigo-950/20 p-4 sm:p-5 space-y-4 border border-indigo-200/90 dark:border-indigo-800/60">
            <div className="rounded-xl bg-amber-50/90 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 p-3.5">
              <strong className="text-amber-900 dark:text-amber-300">
                – ឃ្លាភ្ជាប់សេចក្តី (ពិន្ទុ ០.២៥)៖{' '}
              </strong>
              {activeEssay.body.transition}
            </div>

            <div className="rounded-xl bg-white dark:bg-slate-900/70 border border-indigo-200/70 dark:border-slate-700 p-3.5 space-y-1.5">
              <strong className="text-indigo-800 dark:text-indigo-300">
                – ពន្យល់ពាក្យគន្លឹះ (ពិន្ទុ ០.២៥)៖
              </strong>
              {activeEssay.keywords.length > 0 ? (
                <ul className="space-y-1 pl-2">
                  {activeEssay.keywords.map((kw, i) => (
                    <li key={i}>
                      • <span className="font-bold">«{kw.term}»</span>៖ {kw.meaning}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-stone-600 dark:text-slate-300">
                  (ចំណាំ៖ ប្រៀបធៀបតួអង្គមិនបាច់ពន្យល់ពាក្យទេ តែបើប្រៀបធៀបបញ្ហា/ទស្សនៈពន្យល់ពាក្យជាការចាំបាច់)
                </p>
              )}
            </div>

            <div className="rounded-xl bg-violet-50/85 dark:bg-violet-950/30 border border-violet-200 dark:border-violet-800/50 p-3.5">
              <strong className="text-violet-900 dark:text-violet-300">
                – ពន្យល់ន័យប្រធាន (ពិន្ទុ ០.៥០)៖{' '}
              </strong>
              {activeEssay.thesisMeaning}
            </div>

            {/* បំណកស្រាយប្រធាន (ពិន្ទុ ៥.០០) */}
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 font-bold text-stone-900 dark:text-white">
                <span>– បំណកស្រាយប្រធាន</span>
                <span className="font-mono text-xs text-indigo-700 dark:text-amber-300 tabular-nums">
                  ពិន្ទុ ៥.០០
                </span>
              </div>

              {/* + លក្ខណៈដូចគ្នា (ពិន្ទុ ២.០០) */}
              <div className="rounded-xl bg-emerald-50/85 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2 font-bold text-emerald-800 dark:text-emerald-300">
                  <span>+ លក្ខណៈដូចគ្នា</span>
                  <span className="font-mono text-xs tabular-nums">ពិន្ទុ ២.០០</span>
                </div>
                <ul className="space-y-2 text-xs sm:text-[13px]">
                  {[0, 1, 2].map((idx) => {
                    const simText =
                      simPoints[idx] ??
                      activeEssay.body.mainPoints[idx]?.detail ??
                      '';
                    const exText = activeEssay.body.mainPoints[idx]?.example;
                    if (!simText) return null;
                    const pts = idx === 2 ? '១.០០' : '០.៥០';
                    return (
                      <li
                        key={idx}
                        className="rounded-lg bg-white/85 dark:bg-slate-900/60 p-2.5 border border-emerald-200/70 dark:border-emerald-800/40"
                      >
                        <div className="flex items-center justify-between gap-2 font-bold text-emerald-900 dark:text-emerald-200">
                          <span>• គំនិតសំខាន់ទី{idx + 1}</span>
                          <span className="font-mono text-[11px] tabular-nums">
                            (ពិន្ទុ {pts})
                          </span>
                        </div>
                        <p className="mt-0.5">{simText}</p>
                        {exText && idx === 0 && (
                          <p className="mt-1 text-xs text-stone-600 dark:text-slate-300">
                            <strong>ឧទាហរណ៍៖ </strong>
                            {exText}
                          </p>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>

              {/* + លក្ខណៈខុសគ្នា (ពិន្ទុ ២.០០) */}
              <div className="rounded-xl bg-amber-50/85 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2 font-bold text-amber-900 dark:text-amber-300">
                  <span>+ លក្ខណៈខុសគ្នា</span>
                  <span className="font-mono text-xs tabular-nums">ពិន្ទុ ២.០០</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="rounded-lg bg-white/90 dark:bg-slate-900/65 p-3 border border-amber-200/80 dark:border-slate-700 space-y-1.5">
                    <div className="flex items-center justify-between font-bold text-amber-950 dark:text-amber-200">
                      <span>មតិទី១ / កម្មវត្ថុទី១</span>
                      <span className="font-mono text-[11px] tabular-nums">
                        ពិន្ទុ ១.៥០
                      </span>
                    </div>
                    <ul className="space-y-1.5">
                      {(diffPoints.length > 0
                        ? diffPoints
                        : activeEssay.body.mainPoints.slice(1).map((m) => m.detail)
                      )
                        .slice(0, 3)
                        .map((d, i) => (
                          <li key={i}>
                            • <strong>គំនិតសំខាន់ទី{i + 1}</strong> (០.៥០)៖ {d}
                          </li>
                        ))}
                    </ul>
                  </div>

                  <div className="rounded-lg bg-white/90 dark:bg-slate-900/65 p-3 border border-amber-200/80 dark:border-slate-700 space-y-1.5">
                    <div className="flex items-center justify-between font-bold text-amber-950 dark:text-amber-200">
                      <span>មតិទី២ / កម្មវត្ថុទី២</span>
                      <span className="font-mono text-[11px] tabular-nums">
                        ពិន្ទុ ១.៥០
                      </span>
                    </div>
                    <ul className="space-y-1.5">
                      {activeEssay.body.mainPoints.slice(0, 3).map((pt, i) => (
                        <li key={i}>
                          • <strong>គំនិតសំខាន់ទី{i + 1}</strong> (០.៥០)៖ {pt.heading} — <em>ឧទាហរណ៍៖</em>{' '}
                          {pt.example}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              {/* - សរុបមតិ (ពិន្ទុ ១.០០) */}
              <div className="rounded-xl bg-amber-100/75 dark:bg-amber-950/35 border border-amber-300/80 dark:border-amber-700/60 p-3.5 space-y-1">
                <div className="flex items-center justify-between gap-2 font-bold text-amber-950 dark:text-amber-300">
                  <span>– សរុបមតិ (សរុបអ្វីដែលបានបកស្រាយរួច)</span>
                  <span className="font-mono text-xs tabular-nums">ពិន្ទុ ១.០០</span>
                </div>
                <p>
                  {activeEssay.comparisonSections?.judgment ??
                    activeEssay.body.interimSummary}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* គ. បញ្ចប់សេចក្តី (ពិន្ទុ ១.០០) + រចនាបថ (ពិន្ទុ ១.០០) */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-base font-bold text-emerald-800 dark:text-emerald-300">
              គ. បញ្ចប់សេចក្តី
            </h4>
            <span className="font-mono text-xs font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
              ពិន្ទុ ១.០០
            </span>
          </div>
          <div className="rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/25 p-4 sm:p-5 space-y-2.5 border border-emerald-200 dark:border-emerald-800/60">
            <p>
              <strong className="text-emerald-900 dark:text-emerald-300">
                – វាយតម្លៃប្រធាន (ពិន្ទុ ០.៥០)៖{' '}
              </strong>
              {activeEssay.conclusion.evaluation}
            </p>
            <p>
              <strong className="text-emerald-900 dark:text-emerald-300">
                – មតិផ្ទាល់ខ្លួន / ប្ដេជ្ញាចិត្ត (ពិន្ទុ ០.៥០)៖{' '}
              </strong>
              {activeEssay.conclusion.personalAction}
            </p>
            <div className="pt-2 border-t border-emerald-200/80 dark:border-emerald-800/50 text-xs flex items-center justify-between gap-2">
              <span>
                <strong className="text-emerald-900 dark:text-emerald-300">
                  + រចនាបថ៖{' '}
                </strong>
                សរសេរត្រឹមត្រូវ ច្បាស់លាស់ អក្ខរាវិរុទ្ធត្រូវ ចុះបន្ទាត់តាមកថាខណ្ឌត្រឹមត្រូវ
              </span>
              <span className="font-mono font-bold text-emerald-700 dark:text-emerald-300 shrink-0 tabular-nums">
                ពិន្ទុ ១.០០
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 3. STANDARD EXPOSITORY OUTLINE (វិធីសាស្រ្តតែងសេចក្តីប្រធានពន្យល់ទូទៅ · ចុះបន្ទាត់ ០៦ ឬ ០៧ ដង)
  if (activeEssay.essayType === 'អត្ថាធិប្បាយពន្យល់') {
    const threeWorks = getThreeLiteraryWorksForEssay(activeEssay);
    return (
      <div className="khmer-article-font space-y-6 text-xs sm:text-[14px] leading-relaxed text-stone-800 dark:text-slate-200">
        {/* Banner */}
        <div className="rounded-xl bg-[#FAF5EC] dark:bg-slate-900/70 border border-[#E3D7C4] dark:border-slate-700 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-bold text-rose-700 dark:text-amber-300">
            វិធីសាស្រ្តតែងសេចក្តីប្រធានពន្យល់ទូទៅ ( ចុះបន្ទាត់ ០៦ ឬ ០៧ ដង )
          </span>
          <span className="text-stone-600 dark:text-slate-300 font-medium">
            I. សេចក្តីផ្តើម · II. តួសេចក្តី (១–៥ + អក្សរសិល្ប៍ ៣ រឿង) · III. បញ្ចប់សេចក្តី
          </span>
        </div>

        {/* I. សេចក្តីផ្តើម (ចុះបន្ទាត់ ០២ ដង) */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-base font-bold text-rose-700 dark:text-rose-300">
              I. សេចក្តីផ្តើម (ចុះបន្ទាត់ ០២ ដង)
            </h4>
            <span className="font-mono text-xs font-bold text-sky-700 dark:text-sky-300">
              ១{"{"} + ១{"{"} កថាខណ្ឌ
            </span>
          </div>

          <div className="space-y-3">
            <div className="rounded-2xl bg-sky-50/80 dark:bg-sky-950/25 p-4 sm:p-5 space-y-2.5 border border-sky-200 dark:border-sky-800/60">
              <div className="text-[11px] font-bold text-sky-700 dark:text-sky-300">
                ចុះបន្ទាត់ទី ១ (១{"{"})
              </div>
              <p>
                <strong className="text-sky-900 dark:text-sky-300">
                  – លំនាំបញ្ហា ៖{' '}
                </strong>
                <span className="text-[11px] text-stone-500 dark:text-slate-400">
                  (និយាយទាក់ទងទៅនឹងបញ្ហារបស់ប្រធាន) —{' '}
                </span>
                {activeEssay.intro.leadIn}
              </p>
              <p>
                <strong className="text-sky-900 dark:text-sky-300">
                  – ចំណូលបញ្ហា ៖{' '}
                </strong>
                <span className="text-[11px] text-stone-500 dark:text-slate-400">
                  (លើកប្រធានបទមកដាក់ទាំងស្រុង) —{' '}
                </span>
                {activeEssay.intro.introduceTopic}
              </p>
            </div>

            <div className="rounded-2xl bg-sky-50/80 dark:bg-sky-950/25 p-4 sm:p-5 space-y-1.5 border border-sky-200 dark:border-sky-800/60">
              <div className="text-[11px] font-bold text-sky-700 dark:text-sky-300">
                ចុះបន្ទាត់ទី ២ (១{"{"})
              </div>
              <p>
                <strong className="text-rose-700 dark:text-rose-300">
                  – ចំណោទបញ្ហា ៖{' '}
                </strong>
                <span className="text-[11px] text-stone-500 dark:text-slate-400">
                  (ចោទសួរទៅតាមលក្ខណៈប្រធានពន្យល់) —{' '}
                </span>
                {activeEssay.intro.problemQuestion}
              </p>
            </div>
          </div>
        </div>

        {/* II. តួសេចក្តី (ចុះបន្ទាត់ ០៣ ឬ ០៤ ដងករណីចុះអក្សរសិល្ប៍) */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-base font-bold text-rose-700 dark:text-rose-300">
              II. តួសេចក្តី (ចុះបន្ទាត់ ០៣ ឬ ០៤ ដងករណីចុះអក្សរសិល្ប៍)
            </h4>
            <span className="font-mono text-xs font-bold text-indigo-700 dark:text-indigo-300">
              ១{"{"} + ១{"{"}/២{"{"} + ១{"{"} កថាខណ្ឌ
            </span>
          </div>

          <div className="rounded-2xl bg-indigo-50/55 dark:bg-indigo-950/20 p-4 sm:p-5 space-y-4 border border-indigo-200/90 dark:border-indigo-800/60">
            {/* ចុះបន្ទាត់ទី ៣៖ ១. ឃ្លាភ្ជាប់ · ២. ពន្យល់ពាក្យ · ៣. ពន្យល់ន័យ */}
            <div className="rounded-xl bg-amber-50/85 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-800/50 p-4 space-y-3">
              <div className="text-[11px] font-bold text-amber-800 dark:text-amber-300">
                ចុះបន្ទាត់ទី ៣ (១{"{"}) — ១. ឃ្លាភ្ជាប់ · ២. ពន្យល់ពាក្យ · ៣. ពន្យល់ន័យ
              </div>

              <div>
                <strong className="text-amber-900 dark:text-amber-300">
                  ១. ឃ្លាភ្ជាប់ ៖{' '}
                </strong>
                <span className="text-[11px] text-stone-500 dark:text-slate-400">
                  (ដើម្បីជាជំនួយ/ ជាស្ពាន/ ជាប្រទីប......ដល់ការដោះស្រាយគប្បីស្វែងយល់នូវពាក្យនោះជាមុនសិន) —{' '}
                </span>
                <span>{activeEssay.body.transition}</span>
              </div>

              {activeEssay.keywords.length > 0 && (
                <div>
                  <strong className="text-indigo-800 dark:text-indigo-300">
                    ២. ពន្យល់ពាក្យ ៖{' '}
                  </strong>
                  <span className="text-[11px] text-stone-500 dark:text-slate-400">
                    (ពាក្យគន្លឹះរបស់ប្រធាន — រកហេតុនិងផល)
                  </span>
                  <ul className="mt-1.5 space-y-1 pl-2">
                    {activeEssay.keywords.map((kw, i) => (
                      <li key={i}>
                        –{' '}
                        <span className="font-bold text-indigo-700 dark:text-amber-300">
                          {getKeywordOrdinals(i)} «{kw.term}»
                        </span>
                        ៖ {kw.meaning}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div>
                <strong className="text-violet-900 dark:text-violet-300">
                  ៣. ពន្យល់ន័យ ៖{' '}
                </strong>
                <span className="text-[11px] text-stone-500 dark:text-slate-400">
                  (ពន្យល់ខ្លឹមសាររួមរបស់ប្រធាន) —{' '}
                </span>
                <span>{activeEssay.thesisMeaning}</span>
              </div>
            </div>

            {/* ចុះបន្ទាត់ទី ៤–៥៖ ៤. បកស្រាយ */}
            <div className="rounded-xl bg-white dark:bg-slate-900/75 border border-indigo-200/80 dark:border-slate-700 p-4 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <strong className="text-sm sm:text-base text-indigo-900 dark:text-indigo-300">
                  ៤. បកស្រាយ ៖ (ចុះបន្ទាត់ ១{"{"} ឬ ២{"{"} ករណីចុះអក្សរសិល្ប៍)
                </strong>
                <span className="text-[11px] font-bold text-amber-800 dark:text-amber-300">
                  គំនិតសំខាន់ · សង្គម · ប្រវត្តិសាស្រ្ត · អក្សរសិល្ប៍ (៣ រឿងជានិច្ច)
                </span>
              </div>

              <div className="space-y-3">
                {/* 4.1 & 4.2 & 4.3 គំនិតសំខាន់ + សង្គម + ប្រវត្តិសាស្រ្ត */}
                <div className="space-y-2.5">
                  <div className="text-xs font-bold text-stone-800 dark:text-slate-200">
                    • បង្កើតគំនិតសំខាន់ទាក់ទងនឹងប្រធានបទ · • ក្នុងសង្គម · • ក្នុងប្រវត្តិសាស្រ្ត ៖
                  </div>
                  {activeEssay.body.mainPoints.map((pt, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl bg-[#FAF5EC]/65 dark:bg-slate-800/65 border border-[#E3D7C4] dark:border-slate-700 p-3 space-y-1"
                    >
                      <div className="font-bold text-indigo-800 dark:text-indigo-300">
                        – {pt.heading}
                      </div>
                      <p className="text-stone-800 dark:text-slate-200">{pt.detail}</p>
                      <p className="text-xs text-stone-600 dark:text-amber-100">
                        <strong className="text-amber-900 dark:text-amber-300">
                          ឧទាហរណ៍ (សង្គម / ប្រវត្តិសាស្ត្រ / អក្សរសិល្ប៍)៖{' '}
                        </strong>
                        {pt.example}
                      </p>
                    </div>
                  ))}
                </div>

                {/* 4.4 ក្នុងអក្សរសិល្ប៍ (៣ រឿងជានិច្ច) */}
                <div className="rounded-xl bg-amber-50/85 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 p-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <strong className="text-amber-950 dark:text-amber-300">
                      • ក្នុងអក្សរសិល្ប៍ ៖ យកសកម្មភាពតួអង្គតាមដំណើររឿង
                    </strong>
                    <span className="font-mono text-[11px] font-bold text-amber-800 dark:text-amber-200">
                      ឧទាហរណ៍ ៣ រឿងជានិច្ច
                    </span>
                  </div>
                  <div className="space-y-2">
                    {threeWorks.map((wk, wIdx) => (
                      <div
                        key={wIdx}
                        className="rounded-lg bg-white/90 dark:bg-slate-900/70 border border-amber-200/80 dark:border-slate-700 p-2.5 text-xs space-y-1"
                      >
                        <div className="font-bold text-amber-900 dark:text-amber-300">
                          រឿងទី {wIdx + 1}៖ {wk.title}{' '}
                          <span className="font-normal text-stone-500 dark:text-slate-400">
                            ({wk.authorAndYear})
                          </span>
                        </div>
                        <p className="text-stone-700 dark:text-slate-200 leading-relaxed">
                          {wk.summary}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* ចុះបន្ទាត់ទី ៦៖ ៥. សរុប */}
            <div className="rounded-xl bg-amber-100/75 dark:bg-amber-950/35 border border-amber-300/80 dark:border-amber-700/60 p-3.5 space-y-1">
              <div className="text-[11px] font-bold text-amber-900 dark:text-amber-300">
                ចុះបន្ទាត់បន្ទាប់ (១{"{"})
              </div>
              <p>
                <strong className="text-amber-950 dark:text-amber-300">
                  ៥. សរុប ៖{' '}
                </strong>
                <span className="text-[11px] text-stone-600 dark:text-slate-300">
                  (បូកសរុបឡើងវិញបន្ទាប់ពីបកស្រាយខាងលើ) —{' '}
                </span>
                {activeEssay.body.interimSummary}
              </p>
            </div>
          </div>
        </div>

        {/* III. បញ្ចប់សេចក្តី (ចុះបន្ទាត់ ០១ ដង) */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-base font-bold text-rose-700 dark:text-rose-300">
              III. បញ្ចប់សេចក្តី (ចុះបន្ទាត់ ០១ ដង)
            </h4>
            <span className="font-mono text-xs font-bold text-emerald-700 dark:text-emerald-300">
              ១{"{"} កថាខណ្ឌ
            </span>
          </div>
          <div className="rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/25 p-4 sm:p-5 space-y-2.5 border border-emerald-200 dark:border-emerald-800/60">
            <p>
              <strong className="text-emerald-900 dark:text-emerald-300">
                ១. វាយតម្លៃប្រធាន ៖{' '}
              </strong>
              <span className="text-[11px] text-stone-500 dark:text-slate-400">
                (គំនិតអប់រំ + បទពិសោធន៍ + ឧត្តមគតិ..........) —{' '}
              </span>
              {activeEssay.conclusion.evaluation}
            </p>
            <p>
              <strong className="text-emerald-900 dark:text-emerald-300">
                ២. មតិផ្ទាល់ខ្លួន ៖{' '}
              </strong>
              <span className="text-[11px] text-stone-500 dark:text-slate-400">
                (សម្របតាមប្រធានបទ) —{' '}
              </span>
              {activeEssay.conclusion.personalAction}
            </p>
          </div>
        </div>

        {/* ឃ្លាភ្ជាប់សេចក្តី footer */}
        <div className="rounded-xl bg-[#FAF5EC] dark:bg-slate-900/70 border border-[#E3D7C4] dark:border-slate-700 px-4 py-2.5 text-xs text-stone-700 dark:text-slate-300">
          <strong className="text-stone-900 dark:text-white">
            – ឃ្លាភ្ជាប់សេចក្តីរួមមាន ៖{' '}
          </strong>
          តួយ៉ាង , យ៉ាងណាមិញ , ម្យ៉ាងទៀត , លើសពីនេះទៅទៀត , ទន្ទឹមនឹងនេះ , ជាមួយគ្នានោះដែរ......។
        </div>
      </div>
    );
  }

  // 4. DESCRIPTIVE / LETTER OUTLINE
  return (
    <div className="khmer-article-font space-y-6 text-xs sm:text-[14px] leading-relaxed text-stone-800 dark:text-slate-200">
      {/* Part 1: Intro */}
      <div className="space-y-2.5">
        <h4 className="text-base font-bold text-sky-800 dark:text-sky-300">
          {activeEssay.essayType === 'សរសេរសំបុត្រ'
            ? '១. ក្បាលសំបុត្រ និងផ្តើមសេចក្តី'
            : 'I. សេចក្តីផ្តើម'}
        </h4>
        <div className="rounded-2xl bg-sky-50/80 dark:bg-sky-950/25 p-4 sm:p-5 space-y-2.5 border border-sky-200 dark:border-sky-800/60">
          <p>
            <strong className="text-sky-900 dark:text-sky-300">
              {activeEssay.essayType === 'សរសេរសំបុត្រ'
                ? 'ក. កាលបរិច្ឆេទ និងពាក្យគោរព៖ '
                : 'ក. ពេលវេលា និងទីកន្លែង៖ '}
            </strong>
            {activeEssay.intro.leadIn}
          </p>
          <p>
            <strong className="text-sky-900 dark:text-sky-300">
              {activeEssay.essayType === 'សរសេរសំបុត្រ'
                ? 'ខ. សួរសុខទុក្ខ៖ '
                : 'ខ. ចំណូលបញ្ហា៖ '}
            </strong>
            {activeEssay.intro.introduceTopic}
          </p>
          <p>
            <strong className="text-rose-700 dark:text-rose-300">
              {activeEssay.essayType === 'សរសេរសំបុត្រ'
                ? 'គ. គោលបំណង៖ '
                : 'គ. ទិសដៅពិពណ៌នា៖ '}
            </strong>
            {activeEssay.intro.problemQuestion}
          </p>
        </div>
      </div>

      {/* Part 2: Body */}
      <div className="space-y-3">
        <h4 className="text-base font-bold text-indigo-800 dark:text-indigo-300">
          {activeEssay.essayType === 'សរសេរសំបុត្រ' ? '២. តួសំបុត្រ' : 'II. តួសេចក្តី'}
        </h4>
        <div className="rounded-2xl bg-indigo-50/55 dark:bg-indigo-950/20 p-4 sm:p-5 space-y-4 border border-indigo-200/90 dark:border-indigo-800/60">
          <div className="rounded-xl bg-amber-50/90 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 p-3.5">
            <strong className="text-amber-900 dark:text-amber-300">ឃ្លាភ្ជាប់សេចក្តី៖ </strong>
            <span className="text-stone-900 dark:text-slate-100">
              {activeEssay.body.transition}
            </span>
          </div>

          {activeEssay.keywords.length > 0 && (
            <div className="rounded-xl bg-white dark:bg-slate-900/70 border border-indigo-200/70 dark:border-slate-700 p-3.5">
              <strong className="text-indigo-800 dark:text-indigo-300">
                ក. ពន្យល់ពាក្យគន្លឹះ៖
              </strong>
              <ul className="mt-2 space-y-1.5 pl-2">
                {activeEssay.keywords.map((kw, i) => (
                  <li key={i}>
                    •{' '}
                    <span className="font-bold text-indigo-700 dark:text-amber-300">
                      «{kw.term}»
                    </span>
                    ៖ {kw.meaning}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="rounded-xl bg-violet-50/85 dark:bg-violet-950/30 border border-violet-200 dark:border-violet-800/50 p-3.5">
            <strong className="text-violet-900 dark:text-violet-300">
              ខ. ខ្លឹមសាររួមប្រធាន៖{' '}
            </strong>
            {activeEssay.thesisMeaning}
          </div>

          <div>
            <strong className="text-stone-900 dark:text-white">
              គ. បកស្រាយ និងស្រាយបញ្ជាក់៖
            </strong>
            <div className="mt-2.5 space-y-3">
              {activeEssay.body.mainPoints.map((pt, idx) => (
                <div
                  key={idx}
                  className="rounded-xl bg-white dark:bg-slate-900/75 border border-[#E3D7C4] dark:border-slate-700 p-3.5 space-y-1.5"
                >
                  <div className="font-bold text-indigo-800 dark:text-indigo-300">
                    ចំណុចទី {idx + 1}៖ {pt.heading}
                  </div>
                  <p className="text-stone-800 dark:text-slate-200">{pt.detail}</p>
                  <p className="rounded-lg bg-amber-50/90 dark:bg-amber-950/30 px-3 py-1.5 text-xs text-stone-700 dark:text-amber-100">
                    <strong className="text-amber-900 dark:text-amber-300">
                      ឧទាហរណ៍៖{' '}
                    </strong>
                    {pt.example}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl bg-amber-100/75 dark:bg-amber-950/35 border border-amber-300/80 dark:border-amber-700/60 p-3.5">
            <strong className="text-amber-950 dark:text-amber-300">សរុបមតិ៖ </strong>
            {activeEssay.body.interimSummary}
          </div>
        </div>
      </div>

      {/* Part 3: Conclusion */}
      <div className="space-y-2.5">
        <h4 className="text-base font-bold text-emerald-800 dark:text-emerald-300">
          {activeEssay.essayType === 'សរសេរសំបុត្រ' ? '៣. បញ្ចប់សំបុត្រ' : 'III. សេចក្តីបញ្ចប់'}
        </h4>
        <div className="rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/25 p-4 sm:p-5 space-y-2.5 border border-emerald-200 dark:border-emerald-800/60">
          <p>
            <strong className="text-emerald-900 dark:text-emerald-300">
              {activeEssay.essayType === 'សរសេរសំបុត្រ'
                ? 'ក. ពាក្យជូនពរ៖ '
                : '❖ វាយតម្លៃប្រធាន៖ '}
            </strong>
            {activeEssay.conclusion.evaluation}
          </p>
          <p>
            <strong className="text-emerald-900 dark:text-emerald-300">
              {activeEssay.essayType === 'សរសេរសំបុត្រ'
                ? 'ខ. គោរពលា និងហត្ថលេខា៖ '
                : '❖ មតិផ្ទាល់ខ្លួន និងសំណូមពរ៖ '}
            </strong>
            {activeEssay.conclusion.personalAction}
          </p>
        </div>
      </div>
    </div>
  );
}

export function StructuredSampleEssay({
  activeEssay,
  showPromptHeader = true,
}: {
  activeEssay: EssayPrompt;
  showPromptHeader?: boolean;
}) {
  const [viewMode, setViewMode] = useState<'structured' | 'continuous'>('structured');

  const isDiscussion =
    activeEssay.essayType === 'អត្ថាធិប្បាយពិភាក្សាសុទ្ធ' ||
    activeEssay.essayType === 'អត្ថាធិប្បាយពិភាក្សាប្រៀបធៀប' ||
    Boolean(activeEssay.discussionSections);

  const isComparativeOnly =
    activeEssay.essayType === 'អត្ថាធិប្បាយប្រៀបធៀប' ||
    (!isDiscussion && Boolean(activeEssay.comparisonSections));

  const isLetterOrDesc =
    activeEssay.essayType === 'សរសេរសំបុត្រ' || activeEssay.essayType === 'ពិពណ៌នា';

  return (
    <div className="rounded-2xl bg-[#FFFCF5] dark:bg-slate-900/65 p-5 sm:p-8 border border-[#E6DBC8] dark:border-slate-700 space-y-5">
      {showPromptHeader && (
        <div className="pb-4 border-b border-[#EFE6D6] dark:border-slate-800">
          <p className="text-sm sm:text-[15px] font-bold leading-relaxed text-stone-900 dark:text-white">
            <span className="font-bold text-rose-700 dark:text-amber-300">
              ប្រធាន៖{' '}
            </span>
            {activeEssay.prompt}
          </p>
        </div>
      )}

      {/* Title + View Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h4 className="text-lg font-bold tracking-wide text-rose-700 dark:text-amber-300">
          {getSampleDocumentHeading(activeEssay.essayType)}
        </h4>

        <div className="flex items-center gap-1 rounded-xl bg-[#F5EFE4] dark:bg-slate-800 p-1 border border-[#E3D7C4] dark:border-slate-700">
          <button
            type="button"
            onClick={() => setViewMode('structured')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              viewMode === 'structured'
                ? 'bg-[#06394d] text-white dark:bg-[#128ab6] shadow-xs'
                : 'text-stone-700 dark:text-slate-300 hover:text-stone-950 dark:hover:text-white'
            }`}
          >
            <BookOpenCheck className="h-3.5 w-3.5" />
            រៀបចំតាមក្បួនខ្នាតស្តង់ដារ
          </button>
          <button
            type="button"
            onClick={() => setViewMode('continuous')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              viewMode === 'continuous'
                ? 'bg-amber-700 text-white dark:bg-amber-500 dark:text-stone-950 shadow-xs'
                : 'text-stone-700 dark:text-slate-300 hover:text-stone-950 dark:hover:text-white'
            }`}
          >
            <FileText className="h-3.5 w-3.5" />
            កថាខណ្ឌជាប់គ្នា
          </button>
        </div>
      </div>

      {/* MODE A: Continuous Exam Paper View */}
      {viewMode === 'continuous' && (
        <div className="khmer-notebook-paper rounded-2xl bg-[#FFFCF5] dark:bg-slate-900/65 border border-[#EFE6D6] dark:border-slate-800 p-5 sm:p-6">
          {activeEssay.sampleEssay.map((para, idx) => (
            <p
              key={idx}
              className="khmer-reading-prose text-stone-900 dark:text-slate-100 indent-8 text-justify"
            >
              {para}
            </p>
          ))}
        </div>
      )}

      {/* MODE B: Standard Organized Essay Explanation */}
      {viewMode === 'structured' && isDiscussion && (() => {
        const seg = segmentDiscussionEssay(activeEssay);
        return (
          <div className="space-y-6">
            {/* I. សេចក្តីផ្តើម */}
            <section className="rounded-2xl border border-sky-200 dark:border-sky-800/60 bg-sky-50/45 dark:bg-sky-950/15 p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-sky-200/80 dark:border-sky-800/50">
                <h5 className="text-base font-bold text-rose-700 dark:text-rose-300">
                  I. សេចក្តីផ្តើម
                </h5>
                <span className="text-[11px] font-semibold text-sky-800 dark:text-sky-300">
                  លំនាំបញ្ហា · ចំណូលបញ្ហា · ចំណោទបញ្ហា
                </span>
              </div>
              <div className="khmer-notebook-paper">
                {seg.introParas.map((p, i) => (
                  <p
                    key={i}
                    className="khmer-reading-prose text-stone-900 dark:text-slate-100 indent-8 text-justify"
                  >
                    {p}
                  </p>
                ))}
              </div>
            </section>

            {/* II. តួសេចក្តី */}
            <section className="rounded-2xl border border-indigo-200 dark:border-indigo-800/60 bg-white/75 dark:bg-slate-900/50 p-4 sm:p-5 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-indigo-200/80 dark:border-indigo-800/50">
                <h5 className="text-base font-bold text-rose-700 dark:text-rose-300">
                  II. តួសេចក្តី
                </h5>
                <span className="text-[11px] font-semibold text-indigo-800 dark:text-indigo-300">
                  ពន្យល់ពាក្យ-ន័យ · ១. មតិស្រប · ២. មតិផ្ទុយ · ៣. សំយោគមតិ
                </span>
              </div>

              {/* ឃ្លាភ្ជាប់ + ពន្យល់ពាក្យគន្លឹះ + ពន្យល់ន័យប្រធាន */}
              <div className="rounded-xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/90 dark:border-amber-800/50 p-4 space-y-3">
                <div className="text-xs sm:text-sm font-bold text-amber-900 dark:text-amber-300">
                  ❖ ឃ្លាភ្ជាប់សេចក្តី · ពន្យល់ពាក្យគន្លឹះ (ដូចប្រធានពន្យល់) · ពន្យល់ន័យប្រធាន
                </div>
                {seg.keywordParas.length > 0 ? (
                  <div className="khmer-notebook-paper">
                    {seg.keywordParas.map((p, i) => (
                      <p
                        key={i}
                        className="khmer-reading-prose text-stone-900 dark:text-slate-100 indent-8 text-justify"
                      >
                        {p}
                      </p>
                    ))}
                  </div>
                ) : (
                  <div className="khmer-notebook-paper khmer-reading-prose text-stone-900 dark:text-slate-100">
                    <p className="indent-8 text-justify">
                      {activeEssay.body.transition}
                      {activeEssay.keywords.length > 0 && (
                        <>
                          {' '}
                          {activeEssay.keywords
                            .map(
                              (kw, i) =>
                                `${getKeywordOrdinals(i)} «${kw.term}» មានន័យថា ${kw.meaning}`
                            )
                            .join(' ')}
                        </>
                      )}{' '}
                      រួមន័យប្រធានខាងលើចង់និយាយថា {activeEssay.thesisMeaning}
                    </p>
                  </div>
                )}
              </div>

              {/* ១. មតិស្រប */}
              <div className="rounded-xl bg-emerald-50/55 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/60 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h6 className="text-sm sm:text-base font-bold text-emerald-900 dark:text-emerald-300">
                    ១. មតិស្រប (បកស្រាយ + អះអាង → សរុបមតិស្រប)
                  </h6>
                  <span className="text-[11px] font-medium text-emerald-800 dark:text-emerald-300">
                    ពីចំណុចពុំសូវសំខាន់ទៅសំខាន់
                  </span>
                </div>
                <div className="khmer-notebook-paper">
                  {seg.proParas.map((p, i) => (
                    <p
                      key={i}
                      className="khmer-reading-prose text-stone-900 dark:text-slate-100 indent-8 text-justify"
                    >
                      {p}
                    </p>
                  ))}
                </div>
                {activeEssay.discussionSections &&
                  !seg.proParas.some((p) =>
                    /សរុបមតិស្រប|សរុបមតិទី\s*១/.test(p)
                  ) && (
                    <p className="pt-2 border-t border-emerald-200/80 dark:border-emerald-800/50 text-xs sm:text-sm text-emerald-950 dark:text-emerald-200">
                      <strong>• សរុបមតិស្រប៖ </strong>
                      {activeEssay.discussionSections.thesisPro}
                    </p>
                  )}
              </div>

              {/* ២. មតិផ្ទុយ */}
              <div className="rounded-xl bg-rose-50/55 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-800/60 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h6 className="text-sm sm:text-base font-bold text-rose-900 dark:text-rose-300">
                    ២. មតិផ្ទុយ (ឃ្លាភ្ជាប់ → បកស្រាយ + អះអាង → សរុបមតិផ្ទុយ)
                  </h6>
                  <span className="text-[11px] font-medium text-rose-800 dark:text-rose-300">
                    ពីចំណុចមិនសូវសំខាន់ទៅសំខាន់
                  </span>
                </div>
                {seg.conParas.length > 0 ? (
                  <div className="khmer-notebook-paper">
                    {seg.conParas.map((p, i) => (
                      <p
                        key={i}
                        className="khmer-reading-prose text-stone-900 dark:text-slate-100 indent-8 text-justify"
                      >
                        {p}
                      </p>
                    ))}
                  </div>
                ) : (
                  activeEssay.discussionSections && (
                    <p className="khmer-reading-prose khmer-notebook-paper text-stone-900 dark:text-slate-100 indent-8 text-justify">
                      ផ្ទុយទៅវិញ {activeEssay.discussionSections.antithesisCon}
                    </p>
                  )
                )}
              </div>

              {/* ៣. សំយោគមតិ */}
              <div className="rounded-xl bg-indigo-50/75 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-700/60 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h6 className="text-sm sm:text-base font-bold text-indigo-950 dark:text-indigo-200">
                    ៣. សំយោគមតិ (ក. វាយតម្លៃមតិស្រប · ខ. វាយតម្លៃមតិផ្ទុយ · គ. យើងយល់យ៉ាងណា?)
                  </h6>
                </div>
                {seg.synthParas.length > 0 && (
                  <div className="khmer-notebook-paper">
                    {seg.synthParas.map((p, i) => (
                      <p
                        key={i}
                        className="khmer-reading-prose text-stone-900 dark:text-slate-100 indent-8 text-justify"
                      >
                        {p}
                      </p>
                    ))}
                  </div>
                )}
                {activeEssay.discussionSections && (
                  <div className="grid grid-cols-1 gap-2 pt-2 border-t border-indigo-200/80 dark:border-indigo-700/50 text-xs sm:text-[13px] leading-relaxed">
                    <div>
                      <strong className="text-emerald-800 dark:text-emerald-300">
                        ក. វាយតម្លៃមតិស្រប៖{' '}
                      </strong>
                      <span>{activeEssay.discussionSections.thesisPro}</span>
                    </div>
                    <div>
                      <strong className="text-rose-800 dark:text-rose-300">
                        ខ. វាយតម្លៃមតិផ្ទុយ៖{' '}
                      </strong>
                      <span>{activeEssay.discussionSections.antithesisCon}</span>
                    </div>
                    <div>
                      <strong className="text-indigo-900 dark:text-indigo-300">
                        គ. យើងយល់យ៉ាងណា?{' '}
                      </strong>
                      <span className="font-medium">
                        {activeEssay.discussionSections.synthesis}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </section>

            {/* III. សេចក្តីបញ្ចប់ */}
            <section className="rounded-2xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/45 dark:bg-emerald-950/15 p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-emerald-200/80 dark:border-emerald-800/50">
                <h5 className="text-base font-bold text-rose-700 dark:text-rose-300">
                  III. សេចក្តីបញ្ចប់
                </h5>
                <span className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
                  ឃ្លាភ្ជាប់ · វាយតម្លៃប្រធាន · សំណូមពរ
                </span>
              </div>
              <div className="khmer-notebook-paper">
                {seg.conclusionParas.map((p, i) => (
                  <p
                    key={i}
                    className="khmer-reading-prose text-stone-900 dark:text-slate-100 indent-8 text-justify"
                  >
                    {p}
                  </p>
                ))}
              </div>
            </section>
          </div>
        );
      })()}

      {viewMode === 'structured' && isComparativeOnly && (() => {
        const seg = segmentComparativeEssay(activeEssay);
        return (
          <div className="space-y-6">
            {/* ក. ផ្តើមសេចក្តី (១.០០) */}
            <section className="rounded-2xl border border-sky-200 dark:border-sky-800/60 bg-sky-50/45 dark:bg-sky-950/15 p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-sky-200/80 dark:border-sky-800/50">
                <h5 className="text-base font-bold text-sky-900 dark:text-sky-300">
                  ក. ផ្តើមសេចក្តី (លំនាំ ០.២៥ · ចំណូល ០.២៥ · ចំណោទ ០.៥០)
                </h5>
                <span className="font-mono text-xs font-bold text-sky-800 dark:text-sky-300 tabular-nums">
                  ១.០០ ពិន្ទុ
                </span>
              </div>
              <div className="khmer-notebook-paper">
                {seg.introParas.map((p, i) => (
                  <p
                    key={i}
                    className="khmer-reading-prose text-stone-900 dark:text-slate-100 indent-8 text-justify"
                  >
                    {p}
                  </p>
                ))}
              </div>
            </section>

            {/* ខ. តួសេចក្តី (៧.០០) */}
            <section className="rounded-2xl border border-indigo-200 dark:border-indigo-800/60 bg-white/75 dark:bg-slate-900/50 p-4 sm:p-5 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-indigo-200/80 dark:border-indigo-800/50">
                <h5 className="text-base font-bold text-indigo-900 dark:text-indigo-300">
                  ខ. តួសេចក្តី (បំណកស្រាយប្រៀបធៀប)
                </h5>
                <span className="font-mono text-xs font-bold text-indigo-800 dark:text-indigo-300 tabular-nums">
                  ៧.០០ ពិន្ទុ
                </span>
              </div>

              {/* ឃ្លាភ្ជាប់ + ពាក្យគន្លឹះ + ន័យប្រធាន */}
              <div className="rounded-xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/90 dark:border-amber-800/50 p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-amber-900 dark:text-amber-300">
                  <span>– ឃ្លាភ្ជាប់សេចក្តី (០.២៥) · ពន្យល់ពាក្យគន្លឹះ (០.២៥) · ពន្យល់ន័យប្រធាន (០.៥០)</span>
                  <span className="font-mono tabular-nums">១.០០ ពិន្ទុ</span>
                </div>
                {seg.keywordParas.length > 0 ? (
                  <div className="khmer-notebook-paper">
                    {seg.keywordParas.map((p, i) => (
                      <p
                        key={i}
                        className="khmer-reading-prose text-stone-900 dark:text-slate-100 indent-8 text-justify"
                      >
                        {p}
                      </p>
                    ))}
                  </div>
                ) : (
                  <p className="khmer-reading-prose khmer-notebook-paper text-stone-900 dark:text-slate-100 indent-8 text-justify">
                    {activeEssay.body.transition} {activeEssay.thesisMeaning}
                  </p>
                )}
              </div>

              {/* + លក្ខណៈដូចគ្នា (២.០០) */}
              <div className="rounded-xl bg-emerald-50/55 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/60 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h6 className="text-sm sm:text-base font-bold text-emerald-900 dark:text-emerald-300">
                    + លក្ខណៈដូចគ្នា (គំនិតសំខាន់ទី១ · ទី២ · ទី៣ + ឧទាហរណ៍)
                  </h6>
                  <span className="font-mono text-xs font-bold text-emerald-800 dark:text-emerald-300 tabular-nums">
                    ២.០០ ពិន្ទុ
                  </span>
                </div>
                <div className="khmer-notebook-paper">
                  {seg.similarityParas.map((p, i) => (
                    <p
                      key={i}
                      className="khmer-reading-prose text-stone-900 dark:text-slate-100 indent-8 text-justify"
                    >
                      {p}
                    </p>
                  ))}
                </div>
              </div>

              {/* + លក្ខណៈខុសគ្នា (២.០០) */}
              <div className="rounded-xl bg-amber-50/55 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/60 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h6 className="text-sm sm:text-base font-bold text-amber-950 dark:text-amber-300">
                    + លក្ខណៈខុសគ្នា (មតិទី១ · មតិទី២ — គំនិតសំខាន់ + ឧទាហរណ៍)
                  </h6>
                  <span className="font-mono text-xs font-bold text-amber-900 dark:text-amber-300 tabular-nums">
                    ២.០០ ពិន្ទុ
                  </span>
                </div>
                <div className="khmer-notebook-paper">
                  {seg.differenceParas.map((p, i) => (
                    <p
                      key={i}
                      className="khmer-reading-prose text-stone-900 dark:text-slate-100 indent-8 text-justify"
                    >
                      {p}
                    </p>
                  ))}
                </div>
              </div>

              {/* - សរុបមតិ (១.០០) */}
              <div className="rounded-xl bg-indigo-50/75 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-700/60 p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h6 className="text-sm sm:text-base font-bold text-indigo-950 dark:text-indigo-200">
                    – សរុបមតិ (សរុបអ្វីដែលបានបកស្រាយរួច)
                  </h6>
                  <span className="font-mono text-xs font-bold text-indigo-800 dark:text-indigo-300 tabular-nums">
                    ១.០០ ពិន្ទុ
                  </span>
                </div>
                {seg.summaryParas.length > 0 ? (
                  <div className="khmer-notebook-paper">
                    {seg.summaryParas.map((p, i) => (
                      <p
                        key={i}
                        className="khmer-reading-prose text-stone-900 dark:text-slate-100 indent-8 text-justify"
                      >
                        {p}
                      </p>
                    ))}
                  </div>
                ) : (
                  <p className="khmer-reading-prose khmer-notebook-paper text-stone-900 dark:text-slate-100 indent-8 text-justify">
                    {activeEssay.comparisonSections?.judgment ??
                      activeEssay.body.interimSummary}
                  </p>
                )}
              </div>
            </section>

            {/* គ. បញ្ចប់សេចក្តី (១.០០) + រចនាបថ (១.០០) */}
            <section className="rounded-2xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/45 dark:bg-emerald-950/15 p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-emerald-200/80 dark:border-emerald-800/50">
                <h5 className="text-base font-bold text-emerald-900 dark:text-emerald-300">
                  គ. បញ្ចប់សេចក្តី (វាយតម្លៃប្រធាន ០.៥០ · មតិផ្ទាល់ខ្លួន ០.៥០) + រចនាបថ (១.០០)
                </h5>
                <span className="font-mono text-xs font-bold text-emerald-800 dark:text-emerald-300 tabular-nums">
                  ១.០០ + ១.០០ ពិន្ទុ
                </span>
              </div>
              <div className="khmer-notebook-paper">
                {seg.conclusionParas.map((p, i) => (
                  <p
                    key={i}
                    className="khmer-reading-prose text-stone-900 dark:text-slate-100 indent-8 text-justify"
                  >
                    {p}
                  </p>
                ))}
              </div>
            </section>
          </div>
        );
      })()}

      {viewMode === 'structured' && !isDiscussion && !isComparativeOnly && (() => {
        if (isLetterOrDesc) {
          return (
            <div className="khmer-notebook-paper rounded-2xl bg-[#FFFCF5] dark:bg-slate-900/65 border border-[#EFE6D6] dark:border-slate-800 p-5 sm:p-6">
              {activeEssay.sampleEssay.map((p, i) => (
                <p
                  key={i}
                  className="khmer-reading-prose text-stone-900 dark:text-slate-100 indent-8 text-justify"
                >
                  {p}
                </p>
              ))}
            </div>
          );
        }
        const seg = segmentExpositoryEssay(activeEssay);
        const detectedWorks = detectLiteraryWorksInText(
          activeEssay.sampleEssay.join(' ')
        );
        const displayWorks =
          detectedWorks.length >= 3
            ? detectedWorks.map((w) => ({
                title: w.title,
                authorAndYear: w.authorAndYear,
              }))
            : getThreeLiteraryWorksForEssay(activeEssay).map((w) => ({
                title: w.title,
                authorAndYear: w.authorAndYear,
              }));

        return (
          <div className="space-y-6">
            {/* Top Standard Banner */}
            <div className="rounded-xl bg-[#FAF5EC] dark:bg-slate-900/70 border border-[#E3D7C4] dark:border-slate-700 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-rose-700 dark:text-amber-300">
                វិធីសាស្រ្តតែងសេចក្តីប្រធានពន្យល់ទូទៅ ( ចុះបន្ទាត់ ០៦ ឬ ០៧ ដង )
              </span>
              <span className="font-mono font-bold text-amber-800 dark:text-amber-300 tabular-nums">
                ឧទាហរណ៍អក្សរសិល្ប៍ {displayWorks.length} រឿងជានិច្ច
              </span>
            </div>

            {/* I. សេចក្តីផ្តើម (ចុះបន្ទាត់ ០២ ដង) */}
            <section className="rounded-2xl border border-sky-200 dark:border-sky-800/60 bg-sky-50/45 dark:bg-sky-950/15 p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-sky-200/80 dark:border-sky-800/50">
                <h5 className="text-base font-bold text-sky-900 dark:text-sky-300">
                  I. សេចក្តីផ្តើម (ចុះបន្ទាត់ ០២ ដង)
                </h5>
                <span className="text-xs font-semibold text-sky-800 dark:text-sky-300">
                  លំនាំបញ្ហា · ចំណូលបញ្ហា · ចំណោទបញ្ហា
                </span>
              </div>

              <div className="space-y-3">
                <div className="space-y-1.5">
                  <div className="text-[11px] font-bold text-sky-700 dark:text-sky-300">
                    – លំនាំបញ្ហា + ចំណូលបញ្ហា (ចុះបន្ទាត់ទី ១)
                  </div>
                  <div className="khmer-notebook-paper">
                    {seg.introLeadParas.map((p, i) => (
                      <p
                        key={i}
                        className="khmer-reading-prose text-stone-900 dark:text-slate-100 indent-8 text-justify"
                      >
                        {p}
                      </p>
                    ))}
                  </div>
                </div>

                {seg.introQuestionParas.length > 0 && (
                  <div className="space-y-1.5 pt-2 border-t border-sky-200/60 dark:border-sky-800/40">
                    <div className="text-[11px] font-bold text-rose-700 dark:text-rose-300">
                      – ចំណោទបញ្ហា (ចុះបន្ទាត់ទី ២)
                    </div>
                    <div className="khmer-notebook-paper">
                      {seg.introQuestionParas.map((p, i) => (
                        <p
                          key={i}
                          className="khmer-reading-prose text-stone-900 dark:text-slate-100 indent-8 text-justify"
                        >
                          {p}
                        </p>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </section>

            {/* II. តួសេចក្តី (ចុះបន្ទាត់ ០៣ ឬ ០៤ ដងករណីចុះអក្សរសិល្ប៍) */}
            <section className="rounded-2xl border border-indigo-200 dark:border-indigo-800/60 bg-white/75 dark:bg-slate-900/50 p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-indigo-200/80 dark:border-indigo-800/50">
                <h5 className="text-base font-bold text-indigo-900 dark:text-indigo-300">
                  II. តួសេចក្តី (ចុះបន្ទាត់ ០៣ ឬ ០៤ ដងករណីចុះអក្សរសិល្ប៍)
                </h5>
                <span className="text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                  ១. ឃ្លាភ្ជាប់ · ២. ពន្យល់ពាក្យ · ៣. ពន្យល់ន័យ · ៤. បកស្រាយ · ៥. សរុប
                </span>
              </div>

              {/* ១. ឃ្លាភ្ជាប់ · ២. ពន្យល់ពាក្យ · ៣. ពន្យល់ន័យ */}
              <div className="rounded-xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/90 dark:border-amber-800/50 p-4 space-y-2">
                <div className="text-xs font-bold text-amber-900 dark:text-amber-300">
                  ១. ឃ្លាភ្ជាប់ · ២. ពន្យល់ពាក្យ (រកហេតុនិងផល) · ៣. ពន្យល់ន័យ
                </div>
                {seg.keywordParas.length > 0 ? (
                  <div className="khmer-notebook-paper">
                    {seg.keywordParas.map((p, i) => (
                      <p
                        key={i}
                        className="khmer-reading-prose text-stone-900 dark:text-slate-100 indent-8 text-justify"
                      >
                        {p}
                      </p>
                    ))}
                  </div>
                ) : (
                  <p className="khmer-reading-prose khmer-notebook-paper text-stone-900 dark:text-slate-100 indent-8 text-justify">
                    {activeEssay.body.transition} {activeEssay.thesisMeaning}
                  </p>
                )}
              </div>

              {/* ៤. បកស្រាយ៖ គំនិតសំខាន់ · ក្នុងសង្គម · ក្នុងប្រវត្តិសាស្ត្រ */}
              {seg.elaborationParas.length > 0 && (
                <div className="space-y-3">
                  <div className="text-xs font-bold text-indigo-900 dark:text-indigo-300">
                    ៤. បកស្រាយ (បង្កើតគំនិតសំខាន់ · ក្នុងសង្គម · ក្នុងប្រវត្តិសាស្ត្រ)
                  </div>
                  <div className="khmer-notebook-paper">
                    {seg.elaborationParas.map((p, i) => (
                      <p
                        key={i}
                        className="khmer-reading-prose text-stone-900 dark:text-slate-100 indent-8 text-justify"
                      >
                        {p}
                      </p>
                    ))}
                  </div>
                </div>
              )}

              {/* • ក្នុងអក្សរសិល្ប៍ (៣ រឿងជានិច្ច) */}
              <div className="rounded-xl bg-amber-50/80 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-800/60 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-bold text-amber-950 dark:text-amber-300">
                    • ក្នុងអក្សរសិល្ប៍ ៖ យកសកម្មភាពតួអង្គតាមដំណើររឿង (៣ រឿងជានិច្ច)
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {displayWorks.map((wk, wIdx) => (
                    <span
                      key={wIdx}
                      className="rounded-lg bg-white dark:bg-slate-900/75 border border-amber-200 dark:border-amber-800/50 px-2.5 py-1 text-[11px] font-bold text-amber-900 dark:text-amber-200"
                    >
                      {wIdx + 1}. {wk.title}
                    </span>
                  ))}
                </div>

                {seg.literaryParas.length > 0 && (
                  <div className="khmer-notebook-paper pt-1">
                    {seg.literaryParas.map((p, i) => (
                      <p
                        key={i}
                        className="khmer-reading-prose text-stone-900 dark:text-slate-100 indent-8 text-justify"
                      >
                        {p}
                      </p>
                    ))}
                  </div>
                )}
              </div>

              {/* ៥. សរុប */}
              {seg.summaryParas.length > 0 && (
                <div className="rounded-xl bg-indigo-50/75 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-700/60 p-4 space-y-2">
                  <div className="text-xs font-bold text-indigo-900 dark:text-indigo-300">
                    ៥. សរុប (បូកសរុបឡើងវិញបន្ទាប់ពីបកស្រាយខាងលើ)
                  </div>
                  <div className="khmer-notebook-paper">
                    {seg.summaryParas.map((p, i) => (
                      <p
                        key={i}
                        className="khmer-reading-prose text-stone-900 dark:text-slate-100 indent-8 text-justify"
                      >
                        {p}
                      </p>
                    ))}
                  </div>
                </div>
              )}
            </section>

            {/* III. បញ្ចប់សេចក្តី (ចុះបន្ទាត់ ០១ ដង) */}
            <section className="rounded-2xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/45 dark:bg-emerald-950/15 p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-emerald-200/80 dark:border-emerald-800/50">
                <h5 className="text-base font-bold text-emerald-900 dark:text-emerald-300">
                  III. បញ្ចប់សេចក្តី (ចុះបន្ទាត់ ០១ ដង)
                </h5>
                <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                  ១. វាយតម្លៃប្រធាន (គំនិតអប់រំ + បទពិសោធន៍ + ឧត្តមគតិ) · ២. មតិផ្ទាល់ខ្លួន
                </span>
              </div>
              <div className="khmer-notebook-paper">
                {seg.conclusionParas.map((p, i) => (
                  <p
                    key={i}
                    className="khmer-reading-prose text-stone-900 dark:text-slate-100 indent-8 text-justify"
                  >
                    {p}
                  </p>
                ))}
              </div>
            </section>

            {/* ឃ្លាភ្ជាប់សេចក្តី footer */}
            <div className="rounded-xl bg-[#FAF5EC] dark:bg-slate-900/70 border border-[#E3D7C4] dark:border-slate-700 px-4 py-2.5 text-xs text-stone-700 dark:text-slate-300">
              <strong className="text-stone-900 dark:text-white">
                – ឃ្លាភ្ជាប់សេចក្តីរួមមាន ៖{' '}
              </strong>
              តួយ៉ាង , យ៉ាងណាមិញ , ម្យ៉ាងទៀត , លើសពីនេះទៅទៀត , ទន្ទឹមនឹងនេះ , ជាមួយគ្នានោះដែរ......។
            </div>
          </div>
        );
      })()}

      {/* Footer Metadata */}
      <div className="pt-3 border-t border-[#EFE6D6] dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500 dark:text-slate-400">
        <span>ប្រភព៖ {activeEssay.source}</span>
        <span className="tabular-nums font-mono">
          {activeEssay.sampleEssay.length} កថាខណ្ឌ ·{' '}
          {activeEssay.sampleEssay.join('').length.toLocaleString()} តួអក្សរ
          {activeEssay.sampleEssay.join('').length >= 5500
            ? ' · កម្រិត ៣–៤ ទំព័រក្រដាសប្រឡងបាក់ឌុប'
            : ` · ~${Math.max(1, Math.round(activeEssay.sampleEssay.join('').length / 1800))} ទំព័រក្រដាសប្រឡង`}
        </span>
      </div>
    </div>
  );
}
