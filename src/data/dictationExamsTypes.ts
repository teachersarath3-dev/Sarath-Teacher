import type { DifficultyTier } from '../types';

export interface SpellingCorrection {
  wrong: string;
  correct: string;
  rule: string;
}

export interface DictationMcq {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  points: number;
  explanation: string;
}

export interface DictationVocab {
  term: string;
  partOfSpeech: string;
  points: number;
  definition: string;
  exampleSentence: string;
}

export interface SyntaxTreeNode {
  label: string;
  word?: string;
  fronted?: boolean;
  children?: SyntaxTreeNode[];
}

export interface DictationGrammarQuestion {
  number: number;
  points: number;
  exerciseType?: string;
  question: string;
  shortSummary: string;
  detailedAnswer: string[];
  memoryTip: string;
  diagramSentence?: string;
  syntaxTree?: SyntaxTreeNode;
  addedByRole?: 'teacher' | 'student';
  addedByName?: string;
  createdAt?: string;
}

export interface DictationExamPaper {
  id: string;
  paperNumber: number;
  title: string;
  source: string;
  difficulty: DifficultyTier;
  durationMinutes: number;
  totalPoints: number;
  isOfficialSample?: boolean;
  isCustom?: boolean;
  addedByRole?: 'teacher' | 'student';
  addedByName?: string;
  createdAt?: string;
  referenceImages?: string[];
  passageWithErrors: string;
  correctedPassage: string;
  spellingCorrections: SpellingCorrection[];
  comprehensionMcqs: DictationMcq[];
  vocabularyItems: DictationVocab[];
  grammarQuestions: DictationGrammarQuestion[];
}
