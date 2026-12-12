import {
  DICTATION_ENRICHMENTS_PART1,
  type DictationGrammarEnrichment,
} from './dictationEnrichmentsPart1';
import { DICTATION_ENRICHMENTS_PART2 } from './dictationEnrichmentsPart2';
import { DICTATION_EXAMS_PART1 } from './dictationExamsPart1';
import { DICTATION_EXAMS_PART2 } from './dictationExamsPart2';
import { DICTATION_EXAMS_PART3 } from './dictationExamsPart3';
import { DICTATION_EXAMS_PART4 } from './dictationExamsPart4';
import { DICTATION_EXAMS_PART5 } from './dictationExamsPart5';
import { DICTATION_EXAMS_PART6 } from './dictationExamsPart6';
import { DICTATION_EXAMS_PART7 } from './dictationExamsPart7';
import { DICTATION_EXAMS_PART8 } from './dictationExamsPart8';
import { DICTATION_EXAMS_PART9 } from './dictationExamsPart9';
import { DICTATION_EXAMS_PART10 } from './dictationExamsPart10';
import { DICTATION_EXAMS_PART11 } from './dictationExamsPart11';
import { DICTATION_EXAMS_PART12 } from './dictationExamsPart12';
import type { DictationExamPaper } from './dictationExamsTypes';

export type {
  DictationExamPaper,
  DictationGrammarQuestion,
  DictationMcq,
  DictationVocab,
  SpellingCorrection,
  SyntaxTreeNode,
} from './dictationExamsTypes';

const ALL_ENRICHMENTS: Record<string, DictationGrammarEnrichment> = {
  ...DICTATION_ENRICHMENTS_PART1,
  ...DICTATION_ENRICHMENTS_PART2,
};

const RAW_DICTATION_EXAMS: DictationExamPaper[] = [
  ...DICTATION_EXAMS_PART1,
  ...DICTATION_EXAMS_PART2,
  ...DICTATION_EXAMS_PART3,
  ...DICTATION_EXAMS_PART4,
  ...DICTATION_EXAMS_PART5,
  ...DICTATION_EXAMS_PART6,
  ...DICTATION_EXAMS_PART7,
  ...DICTATION_EXAMS_PART8,
  ...DICTATION_EXAMS_PART9,
  ...DICTATION_EXAMS_PART10,
  ...DICTATION_EXAMS_PART11,
  ...DICTATION_EXAMS_PART12,
];

export const ALL_DICTATION_EXAMS: DictationExamPaper[] = RAW_DICTATION_EXAMS.map(
  (paper) => {
    const enrichment = ALL_ENRICHMENTS[paper.id];
    if (!enrichment) return paper;

    const updatedBase = paper.grammarQuestions.map((g) => ({
      ...g,
      exerciseType:
        enrichment.exerciseTypesByNumber[g.number] ?? g.exerciseType,
      points: enrichment.pointOverridesByNumber?.[g.number] ?? g.points,
    }));

    return {
      ...paper,
      grammarQuestions: [...updatedBase, ...enrichment.extraQuestions],
    };
  }
);
