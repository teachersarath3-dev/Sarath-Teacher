import { Plus, Trash2, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import type {
  DictationExamPaper,
  DictationGrammarQuestion,
  SpellingCorrection,
} from '../data/dictationExamsTypes';
import {
  buildSyntaxTreeFromTokens,
  DICTATION_EXERCISE_TYPES,
  type TreeTokenInput,
} from '../lib/customDictations';
import type { DifficultyTier } from '../types';
import KhmerSyntaxTreeDiagram from './KhmerSyntaxTreeDiagram';

const POS_OPTIONS = ['ន', 'កិ', 'គ', 'គកិ', 'សព្វ', 'ធ', 'ឈ.ច'] as const;

interface ExtraExerciseBuilderPanelProps {
  nextQuestionNumber: number;
  onAddExercise: (question: DictationGrammarQuestion) => void;
  onClose: () => void;
}

export function ExtraExerciseBuilderPanel({
  nextQuestionNumber,
  onAddExercise,
  onClose,
}: ExtraExerciseBuilderPanelProps) {
  const [role, setRole] = useState<'teacher' | 'student'>('teacher');
  const [authorName, setAuthorName] = useState('');
  const [exerciseType, setExerciseType] = useState<string>(
    DICTATION_EXERCISE_TYPES[0]
  );
  const [points, setPoints] = useState(3);
  const [question, setQuestion] = useState('');
  const [shortSummary, setShortSummary] = useState('');
  const [detailedText, setDetailedText] = useState('');
  const [memoryTip, setMemoryTip] = useState('');

  // Optional Syntax Tree / Box Builder
  const [includeTree, setIncludeTree] = useState(false);
  const [subjectTokens, setSubjectTokens] = useState<TreeTokenInput[]>([
    { label: 'ន', word: 'សិស្ស' },
    { label: 'គ', word: 'ល្អ' },
  ]);
  const [verbTokens, setVerbTokens] = useState<TreeTokenInput[]>([
    { label: 'កិ', word: 'អាន' },
  ]);
  const [objectTokens, setObjectTokens] = useState<TreeTokenInput[]>([
    { label: 'ន', word: 'សៀវភៅ' },
  ]);
  const [prepWord, setPrepWord] = useState('ក្នុង');
  const [prepObjectTokens, setPrepObjectTokens] = useState<TreeTokenInput[]>([
    { label: 'ន', word: 'បណ្ណាល័យ។' },
  ]);
  const [errorMsg, setErrorMsg] = useState('');

  const previewDiagram = useMemo(() => {
    if (!includeTree) return null;
    return buildSyntaxTreeFromTokens({
      subjectTokens,
      verbTokens,
      objectTokens,
      prepToken: prepWord.trim() ? { label: 'ធ', word: prepWord.trim() } : null,
      prepObjectTokens,
    });
  }, [
    includeTree,
    subjectTokens,
    verbTokens,
    objectTokens,
    prepWord,
    prepObjectTokens,
  ]);

  const handleExerciseTypeChange = (nextType: string) => {
    setExerciseType(nextType);
    if (nextType === 'តាងល្បះជាមែកធាង ឬជាប្រអប់') {
      setIncludeTree(true);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim()) {
      setErrorMsg('សូមបញ្ចូលខ្លឹមសារសំណួរ ឬលំហាត់ជាមុនសិន។');
      return;
    }

    const detailedAnswer = detailedText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    const newQuestion: DictationGrammarQuestion = {
      number: nextQuestionNumber,
      points: Math.max(1, Math.min(10, points)),
      exerciseType,
      question: question.trim(),
      shortSummary:
        shortSummary.trim() ||
        detailedAnswer[0] ||
        'សូមផ្ទៀងផ្ទាត់ជាមួយចម្លើយពិស្តារខាងក្រោម។',
      detailedAnswer:
        detailedAnswer.length > 0
          ? detailedAnswer
          : [shortSummary.trim() || 'លំហាត់បន្ថែមសម្រាប់អនុវត្តក្នុងថ្នាក់។'],
      memoryTip:
        memoryTip.trim() ||
        'សូមសង្កេតរចនាសម្ព័ន្ធពាក្យ និងការប្រើវណ្ណយុត្តឱ្យបានត្រឹមត្រូវ។',
      addedByRole: role,
      addedByName: authorName.trim() || undefined,
      createdAt: new Date().toISOString(),
      ...(previewDiagram
        ? {
            diagramSentence: previewDiagram.sentence,
            syntaxTree: previewDiagram.tree,
          }
        : {}),
    };

    onAddExercise(newQuestion);
  };

  const renderTokenList = (
    title: string,
    tokens: TreeTokenInput[],
    setTokens: React.Dispatch<React.SetStateAction<TreeTokenInput[]>>,
    defaultLabel: string
  ) => (
    <div className="space-y-2 rounded-xl border border-[#DCE5EE] dark:border-slate-700 bg-white dark:bg-slate-900 p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-[#06394d] dark:text-sky-200">
          {title}
        </span>
        <button
          type="button"
          onClick={() =>
            setTokens((prev) => [...prev, { label: defaultLabel, word: '' }])
          }
          className="inline-flex items-center gap-1 text-[11px] font-bold text-[#128ab6] dark:text-sky-300 hover:underline cursor-pointer"
        >
          <Plus className="h-3 w-3" />
          ថែមពាក្យ
        </button>
      </div>
      <div className="space-y-1.5">
        {tokens.map((tok, idx) => (
          <div key={idx} className="flex items-center gap-2">
            <select
              value={tok.label}
              onChange={(e) =>
                setTokens((prev) =>
                  prev.map((item, i) =>
                    i === idx ? { ...item, label: e.target.value } : item
                  )
                )
              }
              className="w-20 rounded-lg border border-[#DCE5EE] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800 px-2 py-1.5 text-xs font-bold text-[#06394d] dark:text-white"
            >
              {POS_OPTIONS.map((pos) => (
                <option key={pos} value={pos}>
                  {pos}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={tok.word}
              onChange={(e) =>
                setTokens((prev) =>
                  prev.map((item, i) =>
                    i === idx ? { ...item, word: e.target.value } : item
                  )
                )
              }
              placeholder="បញ្ចូលពាក្យ..."
              className="flex-1 min-w-0 rounded-lg border border-[#DCE5EE] dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs text-stone-900 dark:text-white focus:border-[#128ab6] focus:outline-none"
            />
            {tokens.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  setTokens((prev) => prev.filter((_, i) => i !== idx))
                }
                aria-label="លុបពាក្យ"
                className="rounded-lg p-1.5 text-stone-400 hover:text-rose-600 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-[#128ab6]/35 dark:border-sky-700/50 bg-[#F5F9FC] dark:bg-slate-900/80 p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DCE5EE] dark:border-slate-800 pb-3">
        <div>
          <h4 className="text-sm font-bold text-[#06394d] dark:text-white">
            បន្ថែមលំហាត់ ឬសំណួរថ្មី (លេខរៀងទី {nextQuestionNumber})
          </h4>
          <p className="text-xs text-[#707a90] dark:text-slate-400">
            គ្រូ និងសិស្សអាចសរសេរបន្ថែមសំណួរ វេយ្យាករណ៍ ឬតាងល្បះជាមែកធាង និងប្រអប់
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1.5 text-stone-500 hover:bg-white dark:hover:bg-slate-800 cursor-pointer"
          aria-label="បិទផ្ទាំងបន្ថែមលំហាត់"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {errorMsg && (
        <p className="rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 px-3 py-2 text-xs font-semibold text-rose-700 dark:text-rose-300">
          {errorMsg}
        </p>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <div>
          <label className="block text-xs font-bold text-stone-700 dark:text-slate-300 mb-1">
            អ្នកបន្ថែម
          </label>
          <div className="flex rounded-lg bg-white dark:bg-slate-950 p-1 border border-[#DCE5EE] dark:border-slate-700">
            <button
              type="button"
              onClick={() => setRole('teacher')}
              className={`flex-1 rounded-md py-1 text-xs font-bold transition-colors cursor-pointer ${
                role === 'teacher'
                  ? 'bg-[#06394d] text-white'
                  : 'text-stone-600 dark:text-slate-300'
              }`}
            >
              គ្រូ
            </button>
            <button
              type="button"
              onClick={() => setRole('student')}
              className={`flex-1 rounded-md py-1 text-xs font-bold transition-colors cursor-pointer ${
                role === 'student'
                  ? 'bg-[#128ab6] text-white'
                  : 'text-stone-600 dark:text-slate-300'
              }`}
            >
              សិស្ស
            </button>
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-stone-700 dark:text-slate-300 mb-1">
            ឈ្មោះ (បើមាន)
          </label>
          <input
            type="text"
            value={authorName}
            onChange={(e) => setAuthorName(e.target.value)}
            placeholder={role === 'teacher' ? 'អ្នកគ្រូ / លោកគ្រូ...' : 'ឈ្មោះសិស្ស...'}
            className="w-full rounded-lg border border-[#DCE5EE] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs text-stone-900 dark:text-white focus:border-[#128ab6] focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-stone-700 dark:text-slate-300 mb-1">
            ប្រភេទលំហាត់សិក្សា
          </label>
          <select
            value={exerciseType}
            onChange={(e) => handleExerciseTypeChange(e.target.value)}
            className="w-full rounded-lg border border-[#DCE5EE] dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs font-semibold text-stone-900 dark:text-white focus:border-[#128ab6] focus:outline-none"
          >
            {DICTATION_EXERCISE_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-bold text-stone-700 dark:text-slate-300 mb-1">
            ពិន្ទុលំហាត់
          </label>
          <input
            type="number"
            min={1}
            max={10}
            value={points}
            onChange={(e) => setPoints(Number(e.target.value) || 3)}
            className="w-full rounded-lg border border-[#DCE5EE] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs font-mono font-bold text-stone-900 dark:text-white focus:border-[#128ab6] focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-bold text-stone-700 dark:text-slate-300 mb-1">
          សំណួរ ឬលំហាត់ *
        </label>
        <textarea
          rows={2}
          value={question}
          onChange={(e) => {
            setQuestion(e.target.value);
            setErrorMsg('');
          }}
          placeholder="ឧ. ចូររកវេវចនសព្ទ និងបដិសព្ទនៃពាក្យ... ឬ ចូរតាងល្បះខាងក្រោមជាមែកធាង..."
          className="w-full rounded-xl border border-[#DCE5EE] dark:border-slate-700 bg-white dark:bg-slate-950 p-3 text-xs sm:text-sm text-stone-900 dark:text-white focus:border-[#128ab6] focus:outline-none"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-bold text-stone-700 dark:text-slate-300 mb-1">
            ចម្លើយសង្ខេប
          </label>
          <input
            type="text"
            value={shortSummary}
            onChange={(e) => setShortSummary(e.target.value)}
            placeholder="សរសេរចម្លើយខ្លីៗសម្រាប់ផ្ទៀងផ្ទាត់..."
            className="w-full rounded-xl border border-[#DCE5EE] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-stone-900 dark:text-white focus:border-[#128ab6] focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-stone-700 dark:text-slate-300 mb-1">
            គន្លឹះចងចាំ
          </label>
          <input
            type="text"
            value={memoryTip}
            onChange={(e) => setMemoryTip(e.target.value)}
            placeholder="គន្លឹះចងចាំក្បួន ឬចំណុចសំខាន់..."
            className="w-full rounded-xl border border-[#DCE5EE] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-stone-900 dark:text-white focus:border-[#128ab6] focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-bold text-stone-700 dark:text-slate-300 mb-1">
          ចម្លើយពិស្តារ (មួយបន្ទាត់មួយចំណុច)
        </label>
        <textarea
          rows={3}
          value={detailedText}
          onChange={(e) => setDetailedText(e.target.value)}
          placeholder="• ចំណុចទី ១...&#10;• ចំណុចទី ២..."
          className="w-full rounded-xl border border-[#DCE5EE] dark:border-slate-700 bg-white dark:bg-slate-950 p-3 text-xs text-stone-900 dark:text-white focus:border-[#128ab6] focus:outline-none"
        />
      </div>

      {/* Interactive Syntax Tree / Box Builder */}
      <div className="rounded-xl border border-[#DCE5EE] dark:border-slate-700 bg-white/80 dark:bg-slate-950/60 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="inline-flex items-center gap-2 text-xs font-bold text-[#06394d] dark:text-sky-200 cursor-pointer">
            <input
              type="checkbox"
              checked={includeTree}
              onChange={(e) => setIncludeTree(e.target.checked)}
              className="h-4 w-4 accent-[#128ab6]"
            />
            ភ្ជាប់ដ្យាក្រាមតាងល្បះ (មែកធាង និងប្រអប់)
          </label>
          {includeTree && (
            <span className="text-[11px] font-medium text-[#707a90] dark:text-slate-400">
              បំពេញពាក្យនិងថ្នាក់ពាក្យខាងក្រោមដើម្បីបង្កើតមែកធាងស្វ័យប្រវត្តិ
            </span>
          )}
        </div>

        {includeTree && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {renderTokenList(
                'កន (ប្រធាន)',
                subjectTokens,
                setSubjectTokens,
                'ន'
              )}
              {renderTokenList(
                'កិរិយាស្នូលក្នុង កកិ',
                verbTokens,
                setVerbTokens,
                'កិ'
              )}
              {renderTokenList(
                'កន កម្មបទក្នុង កកិ (បើមាន)',
                objectTokens,
                setObjectTokens,
                'ន'
              )}
              <div className="space-y-2 rounded-xl border border-[#DCE5EE] dark:border-slate-700 bg-white dark:bg-slate-900 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#06394d] dark:text-sky-200">
                    កមធ (ធ្នាក់ + នាម បើមាន)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setPrepObjectTokens((prev) => [
                        ...prev,
                        { label: 'ន', word: '' },
                      ])
                    }
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-[#128ab6] dark:text-sky-300 hover:underline cursor-pointer"
                  >
                    <Plus className="h-3 w-3" />
                    ថែមពាក្យ
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-20 rounded-lg bg-[#F8FAFC] dark:bg-slate-800 border border-[#DCE5EE] dark:border-slate-700 px-2 py-1.5 text-center text-xs font-bold text-[#06394d] dark:text-white">
                    ធ (ធ្នាក់)
                  </span>
                  <input
                    type="text"
                    value={prepWord}
                    onChange={(e) => setPrepWord(e.target.value)}
                    placeholder="ឧ. ក្នុង / នៅ / ដោយ..."
                    className="flex-1 min-w-0 rounded-lg border border-[#DCE5EE] dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs text-stone-900 dark:text-white focus:border-[#128ab6] focus:outline-none"
                  />
                </div>
                {prepObjectTokens.map((tok, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <select
                      value={tok.label}
                      onChange={(e) =>
                        setPrepObjectTokens((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, label: e.target.value } : item
                          )
                        )
                      }
                      className="w-20 rounded-lg border border-[#DCE5EE] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800 px-2 py-1.5 text-xs font-bold text-[#06394d] dark:text-white"
                    >
                      {POS_OPTIONS.map((pos) => (
                        <option key={pos} value={pos}>
                          {pos}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={tok.word}
                      onChange={(e) =>
                        setPrepObjectTokens((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, word: e.target.value } : item
                          )
                        )
                      }
                      placeholder="បំពេញនាមក្រោយធ្នាក់..."
                      className="flex-1 min-w-0 rounded-lg border border-[#DCE5EE] dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs text-stone-900 dark:text-white focus:border-[#128ab6] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setPrepObjectTokens((prev) =>
                          prev.filter((_, i) => i !== idx)
                        )
                      }
                      aria-label="លុបពាក្យ"
                      className="rounded-lg p-1.5 text-stone-400 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {previewDiagram && (
              <div>
                <p className="text-xs font-bold text-[#128ab6] dark:text-sky-300 mb-1">
                  មើលជាមុន (Preview)៖
                </p>
                <KhmerSyntaxTreeDiagram
                  sentence={previewDiagram.sentence}
                  tree={previewDiagram.tree}
                />
              </div>
            )}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
        <button
          type="button"
          onClick={onClose}
          className="rounded-xl border border-[#DCE5EE] dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-xs font-bold text-stone-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
        >
          បោះបង់
        </button>
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#06394d] dark:bg-[#128ab6] px-5 py-2 text-xs font-bold text-white hover:opacity-95 cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          រក្សាទុកលំហាត់ថ្មី
        </button>
      </div>
    </form>
  );
}

interface DictationPaperCreatorModalProps {
  nextPaperNumber: number;
  onCreatePaper: (paper: DictationExamPaper) => void;
  onClose: () => void;
}

export function DictationPaperCreatorModal({
  nextPaperNumber,
  onCreatePaper,
  onClose,
}: DictationPaperCreatorModalProps) {
  const [role, setRole] = useState<'teacher' | 'student'>('teacher');
  const [authorName, setAuthorName] = useState('');
  const [title, setTitle] = useState('');
  const [source, setSource] = useState('');
  const [difficulty, setDifficulty] =
    useState<DifficultyTier>('ស្តង់ដារប្រឡង');
  const [correctedPassage, setCorrectedPassage] = useState('');
  const [passageWithErrors, setPassageWithErrors] = useState('');
  const [corrections, setCorrections] = useState<SpellingCorrection[]>([
    { wrong: '', correct: '', rule: '' },
    { wrong: '', correct: '', rule: '' },
    { wrong: '', correct: '', rule: '' },
  ]);
  const [vocabTerm, setVocabTerm] = useState('');
  const [vocabPos, setVocabPos] = useState('នាម');
  const [vocabDef, setVocabDef] = useState('');
  const [starterExerciseType, setStarterExerciseType] = useState<string>(
    DICTATION_EXERCISE_TYPES[0]
  );
  const [starterQuestion, setStarterQuestion] = useState('');
  const [starterSummary, setStarterSummary] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleCopyFromCorrected = () => {
    if (!correctedPassage.trim()) return;
    setPassageWithErrors(correctedPassage);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !correctedPassage.trim()) {
      setErrorMsg('សូមបញ្ចូលចំណងជើង និងខ្លឹមសារអត្ថបទត្រឹមត្រូវជាមុនសិន។');
      return;
    }

    const cleanCorrections = corrections.filter(
      (c) => c.wrong.trim() && c.correct.trim()
    );
    const id = `custom-dictation-${Date.now()}`;
    const cleanTitle = title.trim().startsWith('វិញ្ញាសា')
      ? title.trim()
      : `វិញ្ញាសាទី ${nextPaperNumber}៖ ${title.trim()}`;

    const newPaper: DictationExamPaper = {
      id,
      paperNumber: nextPaperNumber,
      title: cleanTitle,
      source:
        source.trim() ||
        `បន្ថែមដោយ${role === 'teacher' ? 'គ្រូបង្រៀន' : 'សិស្ស'}${
          authorName.trim() ? ` (${authorName.trim()})` : ''
        }`,
      difficulty,
      durationMinutes: 60,
      totalPoints: 40,
      isCustom: true,
      addedByRole: role,
      addedByName: authorName.trim() || undefined,
      createdAt: new Date().toISOString(),
      passageWithErrors: (passageWithErrors.trim() || correctedPassage.trim()),
      correctedPassage: correctedPassage.trim(),
      spellingCorrections:
        cleanCorrections.length > 0
          ? cleanCorrections.map((c) => ({
              wrong: c.wrong.trim(),
              correct: c.correct.trim(),
              rule:
                c.rule.trim() || 'សូមផ្ទៀងផ្ទាត់អក្ខរាវិរុទ្ធតាមវចនានុក្រមខ្មែរ។',
            }))
          : [
              {
                wrong: '—',
                correct: 'អត្ថបទសម្រាប់ហាត់សរសេរតាមអាន',
                rule: 'អ្នកអាចកែសម្រួលឬបន្ថែមពាក្យខុសចំនួន ១០ ក្នុងអត្ថបទបានតាមតម្រូវការ។',
              },
            ],
      comprehensionMcqs: [
        {
          id: `${id}-q1`,
          question: `តើអត្ថបទ «${title.trim()}» ផ្ដោតលើប្រធានបទសំខាន់អ្វី?`,
          options: [
            'ការអប់រំ ការសិក្សា និងគុណតម្លៃសង្គមតាមខ្លឹមសារអត្ថបទ',
            'ពាណិជ្ជកម្មអន្តរជាតិក្រៅប្រធានបទ',
            'ប្រវត្តិសាស្ត្រតំបន់ផ្សេងមិនពាក់ព័ន្ធ',
            'គ្មានចំណុចណាត្រឹមត្រូវ',
          ],
          correctIndex: 0,
          points: 4,
          explanation: 'សូមអានខ្លឹមសារអត្ថបទខាងលើដើម្បីទាញយកគំនិតសំខាន់។',
        },
      ],
      vocabularyItems: vocabTerm.trim()
        ? [
            {
              term: vocabTerm.trim(),
              partOfSpeech: vocabPos.trim() || 'នាម',
              points: 6,
              definition:
                vocabDef.trim() || 'សូមសិក្សានិយមន័យពាក្យនេះក្នុងអត្ថបទ។',
              exampleSentence: `ឧទាហរណ៍ប្រើប្រាស់ពាក្យ «${vocabTerm.trim()}» ក្នុងល្បះ។`,
            },
          ]
        : [],
      grammarQuestions: starterQuestion.trim()
        ? [
            {
              number: 1,
              points: 4,
              exerciseType: starterExerciseType,
              question: starterQuestion.trim(),
              shortSummary:
                starterSummary.trim() || 'សូមបំពេញចម្លើយតាមការណែនាំរបស់គ្រូ។',
              detailedAnswer: [
                starterSummary.trim() ||
                  'សំណួរវេយ្យាករណ៍បន្ថែមដោយគ្រូឬសិស្ស។',
              ],
              memoryTip:
                'អ្នកអាចចុច «+ បន្ថែមលំហាត់ ឬសំណួរថ្មី» ខាងក្រោមដើម្បីថែមលំហាត់ និងមែកធាងបន្ថែម។',
              addedByRole: role,
              addedByName: authorName.trim() || undefined,
            },
          ]
        : [],
    };

    onCreatePaper(newPaper);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#06394d]/60 backdrop-blur-xs p-3 sm:p-5">
      <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-[22px] bg-white dark:bg-[#101B28] border border-[#DCE5EE] dark:border-slate-700 shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 bg-white dark:bg-[#101B28] border-b border-[#E2EAF2] dark:border-slate-800 px-5 py-4">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-[#06394d] dark:text-white">
              បន្ថែមអត្ថបទសរសេរតាមអានថ្មី (វិញ្ញាសាទី {nextPaperNumber})
            </h3>
            <p className="text-xs text-[#707a90] dark:text-slate-400">
              សម្រាប់លោកគ្រូ អ្នកគ្រូ ឬសិស្សានុសិស្សបន្ថែមអត្ថបទហ្វឹកហាត់ថ្មីចូលបណ្ណាល័យ
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="បិទផ្ទាំងបង្កើតអត្ថបទ"
            className="rounded-xl p-2 text-stone-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {errorMsg && (
            <p className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:text-rose-300">
              {errorMsg}
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-stone-700 dark:text-slate-300 mb-1">
                អ្នកបន្ថែម
              </label>
              <div className="flex rounded-xl bg-[#F5F9FC] dark:bg-slate-900 p-1 border border-[#DCE5EE] dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setRole('teacher')}
                  className={`flex-1 rounded-lg py-1.5 text-xs font-bold cursor-pointer ${
                    role === 'teacher'
                      ? 'bg-[#06394d] text-white'
                      : 'text-stone-600 dark:text-slate-300'
                  }`}
                >
                  គ្រូបង្រៀន
                </button>
                <button
                  type="button"
                  onClick={() => setRole('student')}
                  className={`flex-1 rounded-lg py-1.5 text-xs font-bold cursor-pointer ${
                    role === 'student'
                      ? 'bg-[#128ab6] text-white'
                      : 'text-stone-600 dark:text-slate-300'
                  }`}
                >
                  សិស្ស
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 dark:text-slate-300 mb-1">
                ឈ្មោះអ្នកបង្កើត (បើមាន)
              </label>
              <input
                type="text"
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="ឧ. អ្នកគ្រូ សុខា / សិស្ស ដារ៉ា"
                className="w-full rounded-xl border border-[#DCE5EE] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-stone-900 dark:text-white focus:border-[#128ab6] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 dark:text-slate-300 mb-1">
                កម្រិតលំបាក
              </label>
              <select
                value={difficulty}
                onChange={(e) =>
                  setDifficulty(e.target.value as DifficultyTier)
                }
                className="w-full rounded-xl border border-[#DCE5EE] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-bold text-stone-900 dark:text-white focus:border-[#128ab6] focus:outline-none"
              >
                <option value="មូលដ្ឋាន">មូលដ្ឋាន</option>
                <option value="ស្តង់ដារប្រឡង">ស្តង់ដារប្រឡង</option>
                <option value="កម្រិតខ្ពស់">កម្រិតខ្ពស់</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-stone-700 dark:text-slate-300 mb-1">
                ចំណងជើងអត្ថបទ *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setErrorMsg('');
                }}
                placeholder="ឧ. កាតព្វកិច្ចពលរដ្ឋល្អ"
                className="w-full rounded-xl border border-[#DCE5EE] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs sm:text-sm text-stone-900 dark:text-white focus:border-[#128ab6] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-stone-700 dark:text-slate-300 mb-1">
                ប្រភពអត្ថបទ / ថ្នាក់
              </label>
              <input
                type="text"
                value={source}
                onChange={(e) => setSource(e.target.value)}
                placeholder="ឧ. ថ្នាក់ទី៩ ក · វិញ្ញាសាប្រចាំខែ"
                className="w-full rounded-xl border border-[#DCE5EE] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs sm:text-sm text-stone-900 dark:text-white focus:border-[#128ab6] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 dark:text-slate-300 mb-1">
              អត្ថបទកែត្រឹមត្រូវ ១០០% *
            </label>
            <textarea
              rows={4}
              value={correctedPassage}
              onChange={(e) => {
                setCorrectedPassage(e.target.value);
                setErrorMsg('');
              }}
              placeholder="សរសេរ ឬបិទភ្ជាប់អត្ថបទសរសេរតាមអានដែលត្រឹមត្រូវ..."
              className="w-full rounded-xl border border-[#DCE5EE] dark:border-slate-700 bg-white dark:bg-slate-900 p-3 text-xs sm:text-sm leading-relaxed text-stone-900 dark:text-white focus:border-[#128ab6] focus:outline-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-1">
              <label className="text-xs font-bold text-stone-700 dark:text-slate-300">
                អត្ថបទមានពាក្យខុស (សម្រាប់សិស្សហាត់កែ)
              </label>
              <button
                type="button"
                onClick={handleCopyFromCorrected}
                className="text-[11px] font-bold text-[#128ab6] dark:text-sky-300 hover:underline cursor-pointer"
              >
                ចម្លងពីអត្ថបទត្រឹមត្រូវ ដើម្បីកែពាក្យខុស
              </button>
            </div>
            <textarea
              rows={4}
              value={passageWithErrors}
              onChange={(e) => setPassageWithErrors(e.target.value)}
              placeholder="បើទុកទទេ ប្រព័ន្ធនឹងប្រើអត្ថបទខាងលើដោយស្វ័យប្រវត្តិ..."
              className="w-full rounded-xl border border-[#DCE5EE] dark:border-slate-700 bg-white dark:bg-slate-900 p-3 text-xs sm:text-sm leading-relaxed text-stone-900 dark:text-white focus:border-[#128ab6] focus:outline-none"
            />
          </div>

          {/* Spelling corrections */}
          <div className="rounded-xl border border-[#DCE5EE] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900/60 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#06394d] dark:text-sky-200">
                បញ្ជីកែពាក្យខុស (បន្ថែមតាមតម្រូវការ)
              </span>
              <button
                type="button"
                onClick={() =>
                  setCorrections((prev) => [
                    ...prev,
                    { wrong: '', correct: '', rule: '' },
                  ])
                }
                className="inline-flex items-center gap-1 text-xs font-bold text-[#128ab6] dark:text-sky-300 hover:underline cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                ថែមជួរ
              </button>
            </div>
            <div className="space-y-2">
              {corrections.map((row, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
                >
                  <input
                    type="text"
                    value={row.wrong}
                    onChange={(e) =>
                      setCorrections((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, wrong: e.target.value } : item
                        )
                      )
                    }
                    placeholder="ពាក្យខុស..."
                    className="sm:col-span-3 rounded-lg border border-rose-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs text-rose-700 dark:text-rose-300"
                  />
                  <input
                    type="text"
                    value={row.correct}
                    onChange={(e) =>
                      setCorrections((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, correct: e.target.value } : item
                        )
                      )
                    }
                    placeholder="ពាក្យត្រូវ..."
                    className="sm:col-span-3 rounded-lg border border-emerald-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs text-emerald-700 dark:text-emerald-300"
                  />
                  <input
                    type="text"
                    value={row.rule}
                    onChange={(e) =>
                      setCorrections((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, rule: e.target.value } : item
                        )
                      )
                    }
                    placeholder="ក្បួនពន្យល់ខ្លី..."
                    className="sm:col-span-5 rounded-lg border border-[#DCE5EE] dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs text-stone-800 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setCorrections((prev) => prev.filter((_, i) => i !== idx))
                    }
                    aria-label="លុបជួរ"
                    className="sm:col-span-1 flex justify-center text-stone-400 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Optional Starter Vocab + Grammar Question */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="rounded-xl border border-[#DCE5EE] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900/60 p-3.5 space-y-2">
              <span className="text-xs font-bold text-[#06394d] dark:text-sky-200">
                ពន្យល់ពាក្យគំរូ (បើចង់ដាក់)
              </span>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={vocabTerm}
                  onChange={(e) => setVocabTerm(e.target.value)}
                  placeholder="ពាក្យ..."
                  className="flex-1 rounded-lg border border-[#DCE5EE] dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs"
                />
                <input
                  type="text"
                  value={vocabPos}
                  onChange={(e) => setVocabPos(e.target.value)}
                  placeholder="ថ្នាក់ពាក្យ"
                  className="w-24 rounded-lg border border-[#DCE5EE] dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs"
                />
              </div>
              <input
                type="text"
                value={vocabDef}
                onChange={(e) => setVocabDef(e.target.value)}
                placeholder="និយមន័យ..."
                className="w-full rounded-lg border border-[#DCE5EE] dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs"
              />
            </div>

            <div className="rounded-xl border border-[#DCE5EE] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900/60 p-3.5 space-y-2">
              <span className="text-xs font-bold text-[#06394d] dark:text-sky-200">
                សំណួរវេយ្យាករណ៍ដំបូង (អាចថែមក្រោយទៀតបាន)
              </span>
              <select
                value={starterExerciseType}
                onChange={(e) => setStarterExerciseType(e.target.value)}
                className="w-full rounded-lg border border-[#DCE5EE] dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs"
              >
                {DICTATION_EXERCISE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={starterQuestion}
                onChange={(e) => setStarterQuestion(e.target.value)}
                placeholder="សំណួរវេយ្យាករណ៍..."
                className="w-full rounded-lg border border-[#DCE5EE] dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs"
              />
              <input
                type="text"
                value={starterSummary}
                onChange={(e) => setStarterSummary(e.target.value)}
                placeholder="ចម្លើយសង្ខេប..."
                className="w-full rounded-lg border border-[#DCE5EE] dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E2EAF2] dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#DCE5EE] dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-xs font-bold text-stone-700 dark:text-slate-200 hover:bg-slate-100 cursor-pointer"
            >
              បោះបង់
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#06394d] dark:bg-[#128ab6] px-5 py-2 text-xs font-bold text-white hover:opacity-95 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              បន្ថែមអត្ថបទចូលបណ្ណាល័យ
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
