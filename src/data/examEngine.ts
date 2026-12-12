import type { DifficultyTier, ExamPaper, ExamQuestion, SubjectId } from '../types';
import { CURATED_BANKS } from './bankExtended';
import type { CuratedQuestionTemplate } from './bankKhmerBioEarth';
import {
  generateChemistryPaper,
  generateMathPaper,
  generatePhysicsPaper,
} from './stemGenerators';
import { SUBJECT_MAP } from './subjects';

function createRng(seed: number) {
  let a = seed >>> 0;
  return function next(): number {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function difficultyForPaper(n: number): DifficultyTier {
  if (n <= 10) return 'មូលដ្ឋាន';
  if (n <= 22) return 'ស្តង់ដារប្រឡង';
  return 'កម្រិតខ្ពស់';
}

function shuffleCuratedOptions(
  tmpl: CuratedQuestionTemplate,
  rng: () => number
): { options: string[]; correctIndex: number } {
  const correctText = tmpl.options[tmpl.correctIndex];
  const opts = [...tmpl.options];
  for (let i = opts.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [opts[i], opts[j]] = [opts[j], opts[i]];
  }
  return {
    options: opts,
    correctIndex: opts.indexOf(correctText),
  };
}

/** Dynamic extra problems for Biology, English, Khmer so all 30 papers have unique exercises */
function getDynamicBonusQuestion(
  subjectId: Exclude<SubjectId, 'math' | 'physics' | 'chemistry'>,
  paperNumber: number,
  rng: () => number
): CuratedQuestionTemplate | null {
  if (subjectId === 'biology') {
    const bases = ['A', 'T', 'G', 'C'];
    const comp: Record<string, string> = { A: 'T', T: 'A', G: 'C', C: 'G' };
    const seq: string[] = [];
    for (let i = 0; i < 6; i++) {
      seq.push(bases[(paperNumber + i * 3 + Math.floor(rng() * 4)) % 4]);
    }
    const strand1 = seq.join('-');
    const strand2 = seq.map((b) => comp[b]).join('-');
    const candidates = [
      seq.map((b) => (b === 'A' ? 'U' : comp[b])).join('-'),
      seq.map((b) => (b === 'T' ? 'U' : comp[b])).join('-'),
      [...seq].reverse().join('-'),
      seq.map((b) => (b === 'G' ? 'T' : b === 'T' ? 'G' : comp[b])).join('-'),
      seq.map((b) => (b === 'A' ? 'C' : b === 'C' ? 'A' : comp[b])).join('-'),
      seq.join('-'),
    ];
    const distractors: string[] = [];
    for (const c of candidates) {
      if (c !== strand2 && !distractors.includes(c)) {
        distractors.push(c);
      }
      if (distractors.length === 3) break;
    }
    while (distractors.length < 3) {
      const alt = seq
        .map((b, i) => (i === distractors.length ? (comp[b] === 'A' ? 'C' : 'A') : comp[b]))
        .join('-');
      if (alt !== strand2 && !distractors.includes(alt)) {
        distractors.push(alt);
      } else {
        distractors.push(`${strand2}-${distractors.length + 1}`);
      }
    }
    return {
      partLabel: 'ផ្នែកទី ១៖ ម៉ូលេគុលតំណពូជ',
      question: `អង្កត់ម៉ូលេគុល ADN មួយមានច្រវាក់ម្ខាងគឺ -${strand1}- ។ ចូរកំណត់លំដាប់បាសអាសូតនៃច្រវាក់បំពេញម្ខាងទៀត ។`,
      options: [`-${strand2}-`, `-${distractors[0]}-`, `-${distractors[1]}-`, `-${distractors[2]}-`],
      correctIndex: 0,
      topic: 'រចនាសម្ព័ន្ធ ADN',
      explanationSteps: [
        'ក្នុងម៉ូលេគុល ADN បាសអាសូតភ្ជាប់គ្នាតាមគោលការណ៍បំពេញ៖ A ↔ T និង G ↔ C ។',
        `ផ្ទៀងផ្ទាត់តួអក្សរនីមួយៗ៖ ${seq.map((b) => `${b}→${comp[b]}`).join(', ')} ។`,
        `ដូច្នេះច្រវាក់បំពេញគឺ -${strand2}- ។`,
      ],
      keyRule: 'ADN មិនមានបាស U (Uracil) ទេ គឺមានតែ A-T និង C-G ប៉ុណ្ណោះ។',
    };
  }

  if (subjectId === 'english') {
    const items = [
      { name: 'Sophea', verb: 'study', obj: 'Khmer literature', time: 'every evening', tense: 'studies', wrongs: ['studying', 'studied', 'has study'] },
      { name: 'The Grade 9 students', verb: 'prepare', obj: 'for the national exam', time: 'right now', tense: 'are preparing', wrongs: ['prepares', 'prepared', 'will prepared'] },
      { name: 'Dara and Bopha', verb: 'visit', obj: 'Angkor Wat', time: 'last month', tense: 'visited', wrongs: ['visit', 'are visiting', 'will visit'] },
      { name: 'My teacher', verb: 'teach', obj: 'Mathematics', time: 'for ten years', tense: 'has taught', wrongs: ['teach', 'is teaching', 'teaches'] },
    ];
    const pick = items[paperNumber % items.length];
    return {
      partLabel: 'Part 1: Grammar & Tenses',
      question: `Choose the correct verb form: "${pick.name} _____ ${pick.obj} ${pick.time}."`,
      options: [pick.tense, pick.wrongs[0], pick.wrongs[1], pick.wrongs[2]],
      correctIndex: 0,
      topic: 'Verb Tenses',
      explanationSteps: [
        `កន្សោមពេលវេលា «${pick.time}» កំណត់កាលនៃកិរិយាសព្ទក្នុងប្រយោគ ។`,
        `ដូច្នេះទម្រង់ត្រឹមត្រូវស្របតាមប្រធាន «${pick.name}» គឺ «${pick.tense}» ។`,
      ],
      keyRule: 'សង្កេតពាក្យសម្គាល់ពេលវេលា (every day → V₁, right now → is/are + V-ing, last... → V₂, for/since → have/has + V₃)។',
    };
  }

  return null;
}

export function getExamPaper(subjectId: SubjectId, paperNumber: number): ExamPaper {
  const clamped = Math.max(1, Math.min(30, paperNumber));
  if (subjectId === 'math') return generateMathPaper(clamped);
  if (subjectId === 'physics') return generatePhysicsPaper(clamped);
  if (subjectId === 'chemistry') return generateChemistryPaper(clamped);

  const info = SUBJECT_MAP[subjectId];
  const bank = CURATED_BANKS[subjectId];
  const rng = createRng(subjectId.charCodeAt(0) * 10000 + clamped * 4099);

  // Pick 8 distinct questions deterministically shuffled for this paper
  const indices = bank.map((_, idx) => idx);
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }

  const focusTopic = info.topics[(clamped - 1) % info.topics.length];

  const bonus = getDynamicBonusQuestion(subjectId, clamped, rng);
  const targetCount = subjectId === 'khmer' ? 10 : 8;
  const selectedTemplates: CuratedQuestionTemplate[] = [];
  if (bonus) {
    selectedTemplates.push(bonus);
  }

  if (subjectId === 'khmer') {
    const topicKeywordMap: Record<string, string> = {
      'ជីវប្រវត្តិអ្នកព្រះភិរម្យ ភាសាអ៊ូ ហៅង៉ុយ': 'ក្រមង៉ុយ',
      'ពុទ្ធប្រវត្តិសង្ខេប និងវប្បធម៌ទូទៅ': 'ពុទ្ធប្រវត្តិ',
      'ព្រះនាងឥន្ទ្រទេវី (វីរស្ត្រីអក្សរសាស្ត្រ)': 'ឥន្ទ្រទេវី',
      'ប្រាសាទព្រះវិហារ (មរតកបេតិកភណ្ឌជាតិ)': 'ព្រះវិហារ',
      'អំណានអត្ថបទស្តង់ដារក្រសួងអប់រំ': 'អំណាន៖',
    };
    const kw = topicKeywordMap[focusTopic];
    if (kw) {
      for (const idx of indices) {
        if (selectedTemplates.length >= targetCount) break;
        if (bank[idx].topic.includes(kw)) {
          selectedTemplates.push(bank[idx]);
        }
      }
    }
  }

  for (const idx of indices) {
    if (selectedTemplates.length >= targetCount) break;
    if (!selectedTemplates.includes(bank[idx])) {
      selectedTemplates.push(bank[idx]);
    }
  }

  const totalPoints = info.totalPoints; // 100 for khmer, 50 for others
  const basePts = Math.floor(totalPoints / selectedTemplates.length);
  const remainder = totalPoints - basePts * selectedTemplates.length;

  const questions: ExamQuestion[] = selectedTemplates.map((tmpl, i) => {
    const shuffled = shuffleCuratedOptions(tmpl, rng);
    const pts = basePts + (i < remainder ? 1 : 0);
    return {
      id: `${subjectId}-${clamped}-q${i + 1}`,
      partLabel: tmpl.partLabel,
      question: tmpl.question,
      options: shuffled.options,
      correctIndex: shuffled.correctIndex,
      points: pts,
      topic: tmpl.topic,
      explanationSteps: tmpl.explanationSteps,
      keyRule: tmpl.keyRule,
    };
  });

  return {
    id: `${subjectId}-${clamped}`,
    subjectId,
    paperNumber: clamped,
    title: `វិញ្ញាសាទី ${String(clamped).padStart(2, '0')} — ${info.nameKm}ថ្នាក់ទី៩`,
    focusTopic,
    difficulty: difficultyForPaper(clamped),
    durationMinutes: info.examDurationMinutes,
    totalPoints,
    questions,
  };
}

export function getAllExamPapersForSubject(subjectId: SubjectId): ExamPaper[] {
  return Array.from({ length: 30 }, (_, i) => getExamPaper(subjectId, i + 1));
}
