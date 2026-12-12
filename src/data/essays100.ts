import type { EssayPrompt } from '../types';
import { buildExpositoryEssayPrompt } from './essay101AndLiterary';
import { ALL_SPECS_1_TO_50 } from './essaysCatalogPart1';
import { ALL_SPECS_51_TO_100 } from './essaysCatalogPart2';
import { MOEYS_ESSAYS_7_TO_8 } from './moeysEssays7to8';
import { MOEYS_ESSAYS_9_PART1 } from './moeysEssays9Part1';
import { MOEYS_ESSAYS_9_PART2 } from './moeysEssays9Part2';
import { MOEYS_ESSAYS_10_TO_11 } from './moeysEssays10to11';
import { MOEYS_ESSAYS_12 } from './moeysEssays12';
import { MOEYS_ESSAYS_EXTRA } from './moeysEssaysExtra';
import { NGS_ESSAYS_PART1 } from './ngsEssaysPart1';
import { NGS_ESSAYS_PART2 } from './ngsEssaysPart2';
import { NGS_ESSAYS_PART3 } from './ngsEssaysPart3';
import { NGS_ESSAYS_PART4 } from './ngsEssaysPart4';
import { NGS_ESSAYS_PART5 } from './ngsEssaysPart5';
import { NGS_ESSAYS_PART6 } from './ngsEssaysPart6';
import { NGS_ESSAYS_PART7 } from './ngsEssaysPart7';
import { NGS_ESSAYS_PART8 } from './ngsEssaysPart8';
import { NGS_ESSAYS_PART9 } from './ngsEssaysPart9';
import { NGS_ESSAYS_PART10 } from './ngsEssaysPart10';
import { NGS_ESSAYS_PART11 } from './ngsEssaysPart11';
import { NGS_ESSAYS_PART12 } from './ngsEssaysPart12';
import { CURATED_ESSAYS_2026 } from './curatedEssays2026';
import { BACII_DISCUSSION_COMPARE_ESSAYS } from './baciiDiscussionCompareEssays';
import { enrichExpositoryEssayWithThreeWorks } from './expositoryLiteraryHelper';

export const ESSAYS_100: EssayPrompt[] = [
  ...ALL_SPECS_1_TO_50,
  ...ALL_SPECS_51_TO_100,
].map(buildExpositoryEssayPrompt);

const RAW_ALL_ESSAYS: EssayPrompt[] = [
  ...ESSAYS_100,
  ...MOEYS_ESSAYS_7_TO_8,
  ...MOEYS_ESSAYS_9_PART1,
  ...MOEYS_ESSAYS_9_PART2,
  ...MOEYS_ESSAYS_10_TO_11,
  ...MOEYS_ESSAYS_12,
  ...MOEYS_ESSAYS_EXTRA,
  ...NGS_ESSAYS_PART1,
  ...NGS_ESSAYS_PART2,
  ...NGS_ESSAYS_PART3,
  ...NGS_ESSAYS_PART4,
  ...NGS_ESSAYS_PART5,
  ...NGS_ESSAYS_PART6,
  ...NGS_ESSAYS_PART7,
  ...NGS_ESSAYS_PART8,
  ...NGS_ESSAYS_PART9,
  ...NGS_ESSAYS_PART10,
  ...NGS_ESSAYS_PART11,
  ...NGS_ESSAYS_PART12,
  ...CURATED_ESSAYS_2026,
  ...BACII_DISCUSSION_COMPARE_ESSAYS,
];

export const ALL_ESSAYS: EssayPrompt[] = RAW_ALL_ESSAYS.map(
  enrichExpositoryEssayWithThreeWorks
);


