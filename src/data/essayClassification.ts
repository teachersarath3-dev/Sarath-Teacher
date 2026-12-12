import type { EssayPrompt, EssayType } from '../types';

export type CanonicalEssayGroup =
  | 'អត្ថាធិប្បាយបែបពន្យល់'
  | 'អត្ថាធិប្បាយបែបពិភាក្សា'
  | 'អត្ថាធិប្បាយបែបប្រៀបធៀប'
  | 'ពិពណ៌នា'
  | 'សរសេរសំបុត្រ';

export type EssayTopicNature =
  | 'ពាក្យស្លោក'
  | 'សុភាសិត'
  | 'អក្សរសិល្ប៍'
  | 'ទស្សនៈ';

export type DiscussionSubMode = 'ពិភាក្សាសុទ្ធ' | 'ពិភាក្សាប្រៀបធៀប';

export const CANONICAL_ESSAY_GROUPS: CanonicalEssayGroup[] = [
  'អត្ថាធិប្បាយបែបពន្យល់',
  'អត្ថាធិប្បាយបែបពិភាក្សា',
  'អត្ថាធិប្បាយបែបប្រៀបធៀប',
  'ពិពណ៌នា',
  'សរសេរសំបុត្រ',
];

export const ANALYTICAL_ESSAY_GROUPS: CanonicalEssayGroup[] = [
  'អត្ថាធិប្បាយបែបពន្យល់',
  'អត្ថាធិប្បាយបែបពិភាក្សា',
  'អត្ថាធិប្បាយបែបប្រៀបធៀប',
];

export const ESSAY_TOPIC_NATURES: EssayTopicNature[] = [
  'ពាក្យស្លោក',
  'សុភាសិត',
  'អក្សរសិល្ប៍',
  'ទស្សនៈ',
];

export function isAnalyticalGroup(group: CanonicalEssayGroup): boolean {
  return (
    group === 'អត្ថាធិប្បាយបែបពន្យល់' ||
    group === 'អត្ថាធិប្បាយបែបពិភាក្សា' ||
    group === 'អត្ថាធិប្បាយបែបប្រៀបធៀប'
  );
}

export function getCanonicalEssayGroup(
  essayType: EssayType
): CanonicalEssayGroup {
  switch (essayType) {
    case 'អត្ថាធិប្បាយពន្យល់':
      return 'អត្ថាធិប្បាយបែបពន្យល់';
    case 'អត្ថាធិប្បាយពិភាក្សាសុទ្ធ':
    case 'អត្ថាធិប្បាយពិភាក្សាប្រៀបធៀប':
      return 'អត្ថាធិប្បាយបែបពិភាក្សា';
    case 'អត្ថាធិប្បាយប្រៀបធៀប':
      return 'អត្ថាធិប្បាយបែបប្រៀបធៀប';
    case 'ពិពណ៌នា':
      return 'ពិពណ៌នា';
    case 'សរសេរសំបុត្រ':
      return 'សរសេរសំបុត្រ';
  }
}

export function getCanonicalGroupLabel(
  group: CanonicalEssayGroup,
  numbered = true
): string {
  if (!numbered) return group;
  switch (group) {
    case 'អត្ថាធិប្បាយបែបពន្យល់':
      return '១- អត្ថាធិប្បាយបែបពន្យល់';
    case 'អត្ថាធិប្បាយបែបពិភាក្សា':
      return '២- អត្ថាធិប្បាយបែបពិភាក្សា';
    case 'អត្ថាធិប្បាយបែបប្រៀបធៀប':
      return '៣- អត្ថាធិប្បាយបែបប្រៀបធៀប';
    case 'ពិពណ៌នា':
      return 'ពិពណ៌នា';
    case 'សរសេរសំបុត្រ':
      return 'សរសេរសំបុត្រ';
  }
}

export function getCanonicalGroupSubtitle(group: CanonicalEssayGroup): string {
  switch (group) {
    case 'អត្ថាធិប្បាយបែបពន្យល់':
      return 'ពាក្យស្លោក · សុភាសិត · អក្សរសិល្ប៍ · ទស្សនៈ';
    case 'អត្ថាធិប្បាយបែបពិភាក្សា':
      return 'ពិភាក្សាសុទ្ធ · ពិភាក្សាប្រៀបធៀប (ពាក្យស្លោក · សុភាសិត · អក្សរសិល្ប៍ · ទស្សនៈ)';
    case 'អត្ថាធិប្បាយបែបប្រៀបធៀប':
      return 'តួអង្គ / ស្នាដៃអក្សរសិល្ប៍ · សុភាសិត / ទស្សនៈ';
    case 'ពិពណ៌នា':
      return 'សំណេរពិពណ៌នា (ថ្នាក់ទី៧–៨)';
    case 'សរសេរសំបុត្រ':
      return 'សំណេរទំនាក់ទំនង (ថ្នាក់ទី៧–៨)';
  }
}

const SLOGAN_REGEX =
  /ពាក្យស្លោក|សាមគ្គីរស់ បែកបាក់ស្លាប់|អក្សរសាស្ត្ររលត់ ជាតិរលាយ|វប្បធម៌រលត់ ជាតិរលាយ|យុវជនជាទំពាំងស្នងឫស្សី|អនាម័យនាំមកនូវសុខភាព|ទីក្រុង និងសាលារៀនស្អាត|កាត់បន្ថយការប្រើប្រាស់ប្លាស្ទិក|ទឹកគឺជាប្រភពនៃជីវិត|ព្រៃឈើគឺជាសួតនៃភពផែនដី|រៀនហើយរៀនទៀត រៀនមិនចេះចប់|វិជ្ជាជាទ្រព្យដ៏ប្រសើរ ចោរលួចមិនបាន|ចំណេះជាអាហារ បញ្ញាជាអាវុធ|មានសន្តិភាព មានការអភិវឌ្ឍ|សន្តិភាពជាគ្រឹះដ៏ចាំបាច់|សិល្បៈ និងកីឡាជាភាសាសន្តិភាពរួម|គោរពច្បាប់ចរាចរណ៍|សាលារៀនជាថ្នាលបណ្តុះបណ្តាលពលរដ្ឋល្អ|គ្រូបង្រៀនគឺជាវិស្វករនៃព្រលឹងមនុស្ស|អំពើពុករលួយជាដំបៅមហារីក|ថាមពលស្អាត គឺជាអនាគត/;

const PROVERB_REGEX =
  /សុភាសិត|ពាក្យចាស់|ពាក្យបុរាណ|ពាក្យទូន្មាន|ពំនោលបុរាណ|គតិបណ្ឌិតខ្មែរ|បុរាណពោលថា/;

const LITERATURE_REGEX =
  /រឿង|តួអង្គ|អក្សរសិល្ប៍|ស្នាដៃ|ចលនាខេមរនិយម|ពុទ្ធនិយម|ព្រាហ្មណ៍និយម|ប្រជាប្រិយ|ទុំទាវ|នាងទាវ|ផ្កាស្រពោន|កុលាបប៉ៃលិន|គូលីកំណែន|ភូមិតិរច្ឆាន|ថៅកែចិត្តចោរ|ព្រះវេស្សន្តរ|រាមកេរ្តិ៍|ព្រះរាម|នាងសីតា|ព្រះបាទជនក|ព្រះតេមិយ|ព្រះអាទិត្យថ្មី|មាលាដួងចិត្ត|សូផាត|ចៅចិត្រ|ឃុននារី|ប៊ុនធឿន|វិធាវី|នាងហេង|ពូហំ|ម៉ឹង|មេឃុំប៉ាល់|ភិក្ខុសោម|ញ៉ុក ថែម|នូ ហាច|អ៊ឹម ថុក/;

export function getEssayTopicNature(essay: EssayPrompt): EssayTopicNature {
  const combined = `${essay.prompt} ${essay.subTypeLabel ?? ''}`.toLowerCase();

  if (PROVERB_REGEX.test(combined)) {
    return 'សុភាសិត';
  }
  if (SLOGAN_REGEX.test(combined)) {
    return 'ពាក្យស្លោក';
  }
  if (LITERATURE_REGEX.test(combined)) {
    return 'អក្សរសិល្ប៍';
  }
  return 'ទស្សនៈ';
}

export function getDiscussionSubMode(
  essay: EssayPrompt
): DiscussionSubMode | null {
  if (essay.essayType === 'អត្ថាធិប្បាយពិភាក្សាសុទ្ធ') return 'ពិភាក្សាសុទ្ធ';
  if (essay.essayType === 'អត្ថាធិប្បាយពិភាក្សាប្រៀបធៀប') {
    return 'ពិភាក្សាប្រៀបធៀប';
  }
  return null;
}

export function getEssayClassificationLabel(essay: EssayPrompt): string {
  const group = getCanonicalEssayGroup(essay.essayType);
  const groupLabel = getCanonicalGroupLabel(group, true);

  if (!isAnalyticalGroup(group)) {
    return groupLabel;
  }

  const nature = getEssayTopicNature(essay);
  const discussionMode = getDiscussionSubMode(essay);

  if (discussionMode) {
    return `${groupLabel} · ${discussionMode} · ${nature}`;
  }
  return `${groupLabel} · ${nature}`;
}
