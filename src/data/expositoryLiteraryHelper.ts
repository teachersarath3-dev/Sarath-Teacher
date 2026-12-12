import type { EssayCategory, EssayPrompt } from '../types';
import {
  LITERARY_CASE_STUDIES,
  type LiteraryCaseStudy,
} from './literaryProofsBank';

export interface DetectedLiteraryWork {
  title: string;
  authorAndYear: string;
  summary: string;
}

interface WorkMatcher {
  key: string;
  title: string;
  authorAndYear: string;
  pattern: RegExp;
}

const KNOWN_LITERARY_WORKS: WorkMatcher[] = [
  {
    key: 'kolab-pailin',
    title: 'រឿង «កុលាបប៉ៃលិន»',
    authorAndYear: 'លោក ញ៉ុក ថែម (១៩៤៣)',
    pattern: /កុលាបប៉ៃលិន|ចៅចិត្រ|ឃុននារី/,
  },
  {
    key: 'tum-teav',
    title: 'រឿង «ទុំទាវ»',
    authorAndYear: 'ព្រះភិក្ខុ សោម (១៩១៥)',
    pattern: /ទុំទាវ|នាងទាវ|អរជូន/,
  },
  {
    key: 'phka-srapon',
    title: 'រឿង «ផ្កាស្រពោន»',
    authorAndYear: 'លោក នូ ហាច (១៩៤៧–១៩៤៩)',
    pattern: /ផ្កាស្រពោន|វិធាវី|ប៊ុនធឿន|យាយនួន/,
  },
  {
    key: 'thonon-chey',
    title: 'រឿង «ធនញ្ជ័យ»',
    authorAndYear: 'អក្សរសិល្ប៍ប្រជាប្រិយខ្មែរ',
    pattern: /ធនញ្ជ័យ/,
  },
  {
    key: 'reamker',
    title: 'រឿង «រាមកេរ្តិ៍»',
    authorAndYear: 'វីរកថាអក្សរសិល្ប៍បុរាណខ្មែរ',
    pattern: /រាមកេរ្តិ៍|ព្រះរាម|នាងសីតា|ក្រុងរាពណ៍|ហនុមាន/,
  },
  {
    key: 'phum-tirachhan',
    title: 'រឿង «ភូមិតិរច្ឆាន»',
    authorAndYear: 'លោក ឌឿក អំ និង ឌឹក គាម (១៩៧១)',
    pattern: /ភូមិតិរច្ឆាន|បាដេស|តាពូ/,
  },
  {
    key: 'sophat',
    title: 'រឿង «សូផាត»',
    authorAndYear: 'លោក រីម គីន (១៩៣៨)',
    pattern: /សូផាត|ម៉ានយ៉ាន/,
  },
  {
    key: 'preah-athit-thmey',
    title: 'រឿង «ព្រះអាទិត្យថ្មីរះលើផែនដីចាស់»',
    authorAndYear: 'លោក សួន សុរិន្ទ (១៩៦១)',
    pattern: /ព្រះអាទិត្យថ្មី/,
  },
  {
    key: 'maha-vessantara',
    title: 'រឿង «មហាវេស្សន្តរជាតក»',
    authorAndYear: 'អក្សរសិល្ប៍ពុទ្ធនិយមខ្មែរ',
    pattern: /វេស្សន្តរ|តាជូជក|មទ្រី/,
  },
  {
    key: 'kuli-komnaen',
    title: 'រឿង «គូលីកំណែន»',
    authorAndYear: 'លោក អ៊ឹម ថុក (១៩៥៦)',
    pattern: /គូលីកំណែន|ពូហំ|នាងហេង/,
  },
  {
    key: 'thavke-chet-chao',
    title: 'រឿង «ថៅកែចិត្តចោរ»',
    authorAndYear: 'អ្នកនិពន្ធខ្មែរ (១៩៥៦)',
    pattern: /ថៅកែចិត្តចោរ|ពូកែ/,
  },
  {
    key: 'krom-ngoy',
    title: 'កំណាព្យ «ច្បាប់ល្បើកថ្មី» និង «ច្បាប់កេរកាលថ្មី»',
    authorAndYear: 'អ្នកព្រះភិរម្យ ភាសាអ៊ូ ហៅង៉ុយ (១៩២២)',
    pattern: /ក្រមង៉ុយ|ច្បាប់ល្បើកថ្មី|ច្បាប់កេរកាលថ្មី|ភិរម្យ ភាសាអ៊ូ/,
  },
  {
    key: 'mealea-doung-chet',
    title: 'រឿង «មាលាដួងចិត្ត»',
    authorAndYear: 'លោក នូ ហាច (១៩៧២)',
    pattern: /មាលាដួងចិត្ត|ទីឃាវុធ|ចន្ទមណី/,
  },
  {
    key: 'techo-yot',
    title: 'រឿង «តេជោយ៉ត»',
    authorAndYear: 'អក្សរសិល្ប៍ប្រវត្តិសាស្ត្រខ្មែរ',
    pattern: /តេជោយ៉ត|តេជោមាស|ជំទាវស្រែន្យ/,
  },
  {
    key: 'indradevi',
    title: 'សិលាចារឹកប្រាសាទវិមានអាកាស (ព្រះនាងឥន្ទ្រទេវី)',
    authorAndYear: 'អក្សរសិល្ប៍សិលាចារឹកសម័យអង្គរ',
    pattern: /ឥន្ទ្រទេវី|វិមានអាកាស/,
  },
  {
    key: 'angkor-road',
    title: 'អត្ថបទ «មាគ៌ាទៅកាន់អង្គរ»',
    authorAndYear: 'លោក នូ ហាច',
    pattern: /មាគ៌ាទៅកាន់អង្គរ/,
  },
  {
    key: 'environment-crisis',
    title: 'អត្ថបទ «វិបត្តិបរិស្ថាន» និង «គ្រោះធម្មជាតិខ្យល់កន្ត្រាក់»',
    authorAndYear: 'ឯកសារអក្សរសិល្ប៍អប់រំ MoEYS',
    pattern: /វិបត្តិបរិស្ថាន|ខ្យល់កន្ត្រាក់/,
  },
  {
    key: 'kralahom-kong',
    title: 'អត្ថបទ «វីរជនក្រឡាហោមគង់»',
    authorAndYear: 'ឯកសារអក្សរសិល្ប៍ប្រវត្តិសាស្ត្រខ្មែរ',
    pattern: /ក្រឡាហោមគង់/,
  },
  {
    key: 'progressive-community',
    title: 'អត្ថបទ «គុណវិបត្តិនៃការសេពគ្រឿងញៀន» និង «សហគមន៍ជឿនលឿន»',
    authorAndYear: 'ឯកសារអប់រំសហគមន៍ MoEYS',
    pattern: /សហគមន៍ជឿនលឿន|សេពគ្រឿងញៀន/,
  },
  {
    key: 'preah-janaka',
    title: 'រឿង «ព្រះបាទជនក»',
    authorAndYear: 'អក្សរសិល្ប៍ពុទ្ធនិយម (ទសជាតក)',
    pattern: /ព្រះបាទជនក|មហាជនក/,
  },
  {
    key: 'preah-temiya',
    title: 'រឿង «ព្រះតេមិយ»',
    authorAndYear: 'អក្សរសិល្ប៍ពុទ្ធនិយម (ទសជាតក)',
    pattern: /ព្រះតេមិយ|តេមិយ/,
  },
  {
    key: 'chbab-srey-pros',
    title: 'កំណាព្យ «ច្បាប់ស្រី-ច្បាប់ប្រុស»',
    authorAndYear: 'អក្សរសិល្ប៍បុរាណខ្មែរ',
    pattern: /ច្បាប់ស្រី|ច្បាប់ប្រុស/,
  },
  {
    key: 'kaki',
    title: 'រឿង «កាកី»',
    authorAndYear: 'ព្រះបាទអង្គឌួង (១៨១៥)',
    pattern: /នាងកាកី|រឿងកាកី|រឿង «កាកី»/,
  },
  {
    key: 'me-khum-pal',
    title: 'រឿង «មេឃុំប៉ាល់»',
    authorAndYear: 'អក្សរសិល្ប៍ទំនើបខ្មែរ',
    pattern: /មេឃុំប៉ាល់/,
  },
  {
    key: 'preah-vihear',
    title: 'មរតក «ប្រាសាទព្រះវិហារ» និងអត្ថបទ «ភ្លេងពិណពាទ្យ»',
    authorAndYear: 'ឯកសារវប្បធម៌ជាតិ — ក្រសួងអប់រំ យុវជន និងកីឡា',
    pattern: /ប្រាសាទព្រះវិហារ|ភ្លេងពិណពាទ្យ/,
  },
];

const FALLBACK_CATEGORY_ORDER: EssayCategory[] = [
  'ការសិក្សា និងចំណេះវិជ្ជា',
  'គុណធម៌ និងសីលធម៌',
  'ការងារ និងការព្យាយាម',
  'សង្គម វប្បធម៌ និងជាតិ',
  'គ្រួសារ និងមិត្តភាព',
  'បរិស្ថាន សុខភាព និងបច្ចេកវិទ្យា',
];

function matchWorkKeyForCaseStudy(cs: LiteraryCaseStudy): string {
  const combined = `${cs.workTitle} ${cs.authorAndYear} ${cs.narrativeAnalysis}`;
  const found = KNOWN_LITERARY_WORKS.find((w) => w.pattern.test(combined));
  return found ? found.key : cs.workTitle;
}

function getCandidateCaseStudies(category: EssayCategory): LiteraryCaseStudy[] {
  const seenTitles = new Set<string>();
  const result: LiteraryCaseStudy[] = [];
  const categories = [
    category,
    ...FALLBACK_CATEGORY_ORDER.filter((c) => c !== category),
  ];
  for (const cat of categories) {
    for (const item of LITERARY_CASE_STUDIES[cat] ?? []) {
      const key = matchWorkKeyForCaseStudy(item);
      if (!seenTitles.has(key)) {
        seenTitles.add(key);
        result.push(item);
      }
    }
  }
  return result;
}

export function detectLiteraryWorksInText(text: string): WorkMatcher[] {
  return KNOWN_LITERARY_WORKS.filter((w) => w.pattern.test(text));
}

export function getThreeLiteraryWorksForEssay(
  essay: EssayPrompt
): DetectedLiteraryWork[] {
  const fullText = [
    ...essay.sampleEssay,
    ...essay.body.mainPoints.map((m) => `${m.heading} ${m.detail} ${m.example}`),
  ].join(' ');

  const detected = detectLiteraryWorksInText(fullText);
  const usedKeys = new Set(detected.map((d) => d.key));

  const results: DetectedLiteraryWork[] = detected.slice(0, 3).map((d) => {
    const allStudies = Object.values(LITERARY_CASE_STUDIES).flat();
    const matchedStudy = allStudies.find((s) => d.pattern.test(s.workTitle));
    return {
      title: d.title,
      authorAndYear: matchedStudy?.authorAndYear ?? d.authorAndYear,
      summary: matchedStudy
        ? `${matchedStudy.narrativeAnalysis} ${matchedStudy.thematicTie}`
        : `តួអង្គ និងសាច់រឿងក្នុង ${d.title} បានឆ្លុះបញ្ចាំងពីតម្លៃអប់រំ សីលធម៌ និងបញ្ហាសង្គមស្របតាមខ្លឹមសារនៃប្រធានបទនេះ។`,
    };
  });

  if (results.length < 3) {
    const candidates = getCandidateCaseStudies(essay.category);
    let idx = 0;
    while (results.length < 3 && idx < candidates.length) {
      const candidate = candidates[(essay.id + idx) % candidates.length];
      const key = matchWorkKeyForCaseStudy(candidate);
      if (!usedKeys.has(key)) {
        usedKeys.add(key);
        results.push({
          title: candidate.workTitle,
          authorAndYear: candidate.authorAndYear,
          summary: `${candidate.narrativeAnalysis} ${candidate.thematicTie}`,
        });
      }
      idx++;
    }
  }

  return results;
}

const CONNECTORS = [
  'តួយ៉ាង',
  'យ៉ាងណាមិញ',
  'ម្យ៉ាងទៀត',
  'លើសពីនេះទៅទៀត',
  'ទន្ទឹមនឹងនេះ',
  'ជាមួយគ្នានោះដែរ',
];

export function enrichExpositoryEssayWithThreeWorks(
  essay: EssayPrompt
): EssayPrompt {
  if (essay.essayType !== 'អត្ថាធិប្បាយពន្យល់') {
    return essay;
  }

  const sampleText = essay.sampleEssay.join(' ');
  const detectedInSample = detectLiteraryWorksInText(sampleText);

  if (detectedInSample.length >= 3) {
    return essay;
  }

  const needed = 3 - detectedInSample.length;
  const usedKeys = new Set(detectedInSample.map((d) => d.key));
  const candidates = getCandidateCaseStudies(essay.category);
  const additions: LiteraryCaseStudy[] = [];

  for (let i = 0; i < candidates.length && additions.length < needed; i++) {
    const candidate = candidates[(essay.id + i) % candidates.length];
    const key = matchWorkKeyForCaseStudy(candidate);
    if (!usedKeys.has(key)) {
      usedKeys.add(key);
      additions.push(candidate);
    }
  }

  if (additions.length === 0) {
    return essay;
  }

  const additionParagraph = additions
    .map((cs, i) => {
      const conn = CONNECTORS[(essay.id + i) % CONNECTORS.length];
      return `${conn} នៅក្នុងអក្សរសិល្ប៍ខ្មែរ ${cs.workTitle} (${cs.authorAndYear}) ក៏បានបង្ហាញភស្តុតាងយ៉ាងច្បាស់តាមរយៈសកម្មភាពតួអង្គផងដែរ។ ${cs.narrativeAnalysis} ${cs.thematicTie}`;
    })
    .join(' ');

  // Insert right before សរុប / បញ្ចប់សេចក្តី
  const paras = [...essay.sampleEssay];
  let insertAt = paras.length - 1;
  for (let i = Math.max(1, paras.length - 3); i < paras.length; i++) {
    if (
      /^(សរុបសេចក្តី|សរុបសេចក្ដី|សរុបមក|រួមសេចក្តី|ឆ្លងតាម|វាយតម្លៃជារួម)/.test(
        paras[i].trim()
      )
    ) {
      insertAt = i;
      break;
    }
  }
  if (insertAt < 1) {
    insertAt = Math.max(1, paras.length - 1);
  }

  paras.splice(insertAt, 0, additionParagraph);

  return {
    ...essay,
    sampleEssay: paras,
  };
}
