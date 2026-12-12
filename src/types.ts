export type SubjectId =
  | 'math'
  | 'khmer'
  | 'physics'
  | 'chemistry'
  | 'biology'
  | 'earth'
  | 'history'
  | 'geography'
  | 'civics'
  | 'english';

export interface SubjectInfo {
  id: SubjectId;
  nameKm: string;
  nameEn: string;
  description: string;
  examDurationMinutes: number;
  totalPoints: number;
  accentGradient: string;
  accentText: string;
  topics: string[];
}

export interface ExamQuestion {
  id: string;
  partLabel: string; // e.g., 'ផ្នែកទី ១៖ សំណួរពហុជ្រើសរើស' or 'ផ្នែកទី ២៖ លំហាត់គណនា'
  question: string;
  formulaHint?: string;
  options: string[];
  correctIndex: number;
  points: number;
  topic: string;
  /** Detailed step-by-step explanation in Khmer */
  explanationSteps: string[];
  /** Concise rule or takeaway for quick review */
  keyRule: string;
}

export type DifficultyTier = 'មូលដ្ឋាន' | 'ស្តង់ដារប្រឡង' | 'កម្រិតខ្ពស់';

export interface ExamPaper {
  id: string;
  subjectId: SubjectId;
  paperNumber: number; // 1..30
  title: string;
  focusTopic: string;
  difficulty: DifficultyTier;
  durationMinutes: number;
  totalPoints: number;
  questions: ExamQuestion[];
}

export type GradeLevel =
  | 'ថ្នាក់ទី៧'
  | 'ថ្នាក់ទី៨'
  | 'ថ្នាក់ទី៩'
  | 'ថ្នាក់ទី១០'
  | 'ថ្នាក់ទី១១'
  | 'ថ្នាក់ទី១២';

export type EssayType =
  | 'ពិពណ៌នា'
  | 'សរសេរសំបុត្រ'
  | 'អត្ថាធិប្បាយពន្យល់'
  | 'អត្ថាធិប្បាយពិភាក្សាសុទ្ធ'
  | 'អត្ថាធិប្បាយពិភាក្សាប្រៀបធៀប'
  | 'អត្ថាធិប្បាយប្រៀបធៀប';

export type EssayCategory =
  | 'ការសិក្សា និងចំណេះវិជ្ជា'
  | 'គុណធម៌ និងសីលធម៌'
  | 'គ្រួសារ និងមិត្តភាព'
  | 'ការងារ និងការព្យាយាម'
  | 'សង្គម វប្បធម៌ និងជាតិ'
  | 'បរិស្ថាន សុខភាព និងបច្ចេកវិទ្យា';

export interface EssayMainPoint {
  heading: string;
  detail: string;
  example: string;
}

export interface EssayDiscussionData {
  thesisPro: string;
  thesisProExamples: string[];
  antithesisCon: string;
  antithesisConExamples: string[];
  synthesis: string;
}

export interface EssayComparisonData {
  similarities: string[];
  differences: string[];
  judgment: string;
}

export interface EssayPrompt {
  id: number;
  gradeLevels: GradeLevel[];
  essayType: EssayType;
  subTypeLabel?: string;
  isMoeysCurriculum?: boolean;
  examRubricHint?: string;
  category: EssayCategory;
  prompt: string;
  source: string;
  keywords: { term: string; meaning: string }[];
  thesisMeaning: string;
  intro: {
    leadIn: string;
    introduceTopic: string;
    problemQuestion: string;
  };
  body: {
    transition: string;
    mainPoints: EssayMainPoint[];
    interimSummary: string;
  };
  discussionSections?: EssayDiscussionData;
  comparisonSections?: EssayComparisonData;
  conclusion: {
    evaluation: string;
    personalAction: string;
  };
  sampleEssay: string[];
}

export type KhmerNoteCategory = 'reading' | 'essay' | 'dictation' | 'khmer';

export type KhmerEducationTier = 'បឋមសិក្សា' | 'អនុវិទ្យាល័យ' | 'វិទ្យាល័យ';

export interface StudyTask {
  id: string;
  title: string;
  subjectId: SubjectId | KhmerNoteCategory;
  dayIndex: number; // 0 (Sun) .. 6 (Sat)
  completed: boolean;
  createdAt: string;
}

export interface StudyNote {
  id: string;
  title: string;
  subjectId: SubjectId | KhmerNoteCategory;
  content: string;
  updatedAt: string;
}

export interface ExamAttempt {
  examId: string;
  subjectId: SubjectId;
  paperNumber: number;
  score: number;
  totalPoints: number;
  percentage: number;
  answers: Record<string, number>;
  completedAt: string;
  timeSpentSeconds: number;
}
