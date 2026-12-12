import type {
  DictationExamPaper,
  DictationGrammarQuestion,
  SyntaxTreeNode,
} from '../data/dictationExamsTypes';

export const DICTATION_EXERCISE_TYPES = [
  'វេវចនសព្ទ (ពាក្យន័យដូច)',
  'សទិសសព្ទ (ពាក្យសូរដូច)',
  'បដិសព្ទ (ពាក្យផ្ទុយ)',
  'ពាក្យបន្ថែមដើម និងបន្ថែមចុង',
  'តែងល្បះតាមទម្រង់ល្បះទោល',
  'ការស្រង់ពាក្យបាលី-សំស្ក្រឹត',
  'តាងល្បះជាមែកធាង ឬជាប្រអប់',
  'វេយ្យាករណ៍ និងការប្រើប្រាស់វណ្ណយុត្ត',
  'អក្សរសិល្ប៍ និងខ្លឹមសារ',
] as const;

export interface DictationWritingDraft {
  scratchpad: string;
  teacherStudentNote: string;
  vocabDrafts: Record<string, string>;
  grammarDrafts: Record<number, string>;
}

const CUSTOM_PAPERS_KEY = 'khmer_custom_dictation_papers_v1';
const CUSTOM_EXERCISES_KEY = 'khmer_custom_dictation_exercises_v1';
const WRITING_DRAFTS_KEY = 'khmer_dictation_writing_drafts_v1';

export function loadCustomDictationPapers(): DictationExamPaper[] {
  try {
    const raw = window.localStorage.getItem(CUSTOM_PAPERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as DictationExamPaper[]) : [];
  } catch {
    return [];
  }
}

export function saveCustomDictationPapers(papers: DictationExamPaper[]): void {
  try {
    window.localStorage.setItem(CUSTOM_PAPERS_KEY, JSON.stringify(papers));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadCustomExercisesByPaper(): Record<
  string,
  DictationGrammarQuestion[]
> {
  try {
    const raw = window.localStorage.getItem(CUSTOM_EXERCISES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object'
      ? (parsed as Record<string, DictationGrammarQuestion[]>)
      : {};
  } catch {
    return {};
  }
}

export function saveCustomExercisesByPaper(
  map: Record<string, DictationGrammarQuestion[]>
): void {
  try {
    window.localStorage.setItem(CUSTOM_EXERCISES_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadDictationWritingDrafts(): Record<
  string,
  DictationWritingDraft
> {
  try {
    const raw = window.localStorage.getItem(WRITING_DRAFTS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object'
      ? (parsed as Record<string, DictationWritingDraft>)
      : {};
  } catch {
    return {};
  }
}

export function saveDictationWritingDrafts(
  drafts: Record<string, DictationWritingDraft>
): void {
  try {
    window.localStorage.setItem(WRITING_DRAFTS_KEY, JSON.stringify(drafts));
  } catch {
    // Ignore storage quota errors
  }
}

export interface TreeTokenInput {
  label: string;
  word: string;
}

export function buildSyntaxTreeFromTokens(params: {
  subjectTokens: TreeTokenInput[];
  verbTokens: TreeTokenInput[];
  objectTokens: TreeTokenInput[];
  prepToken: TreeTokenInput | null;
  prepObjectTokens: TreeTokenInput[];
}): { sentence: string; tree: SyntaxTreeNode } | null {
  const cleanSubj = params.subjectTokens.filter((t) => t.word.trim());
  const cleanVerb = params.verbTokens.filter((t) => t.word.trim());
  const cleanObj = params.objectTokens.filter((t) => t.word.trim());
  const cleanPrepObj = params.prepObjectTokens.filter((t) => t.word.trim());
  const hasPrep =
    Boolean(params.prepToken?.word.trim()) && cleanPrepObj.length > 0;

  if (cleanSubj.length === 0 || cleanVerb.length === 0) {
    return null;
  }

  const subjNode: SyntaxTreeNode = {
    label: 'កន',
    children: cleanSubj.map((t) => ({
      label: t.label || 'ន',
      word: t.word.trim(),
    })),
  };

  const predicateChildren: SyntaxTreeNode[] = cleanVerb.map((t) => ({
    label: t.label || 'កិ',
    word: t.word.trim(),
  }));

  if (cleanObj.length > 0) {
    predicateChildren.push({
      label: 'កន',
      children: cleanObj.map((t) => ({
        label: t.label || 'ន',
        word: t.word.trim(),
      })),
    });
  }

  if (hasPrep && params.prepToken) {
    const prepChildren: SyntaxTreeNode[] = [
      { label: params.prepToken.label || 'ធ', word: params.prepToken.word.trim() },
      ...(cleanPrepObj.length === 1
        ? [
            {
              label: cleanPrepObj[0].label || 'ន',
              word: cleanPrepObj[0].word.trim(),
            },
          ]
        : [
            {
              label: 'កន',
              children: cleanPrepObj.map((t) => ({
                label: t.label || 'ន',
                word: t.word.trim(),
              })),
            },
          ]),
    ];
    predicateChildren.push({
      label: 'កមធ',
      children: prepChildren,
    });
  }

  const allWords = [
    ...cleanSubj.map((t) => t.word.trim()),
    ...cleanVerb.map((t) => t.word.trim()),
    ...cleanObj.map((t) => t.word.trim()),
    ...(hasPrep && params.prepToken
      ? [
          params.prepToken.word.trim(),
          ...cleanPrepObj.map((t) => t.word.trim()),
        ]
      : []),
  ];

  return {
    sentence: allWords.join(' '),
    tree: {
      label: 'ល',
      children: [
        subjNode,
        {
          label: 'កកិ',
          children: predicateChildren,
        },
      ],
    },
  };
}
