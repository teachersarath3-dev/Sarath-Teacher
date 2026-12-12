import {
  BookMarked,
  BarChart3,
  BookOpen,
  Eye,
  FileCheck2,
  FileText,
  GitFork,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  NotebookPen,
  PenLine,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Sun,
  Type,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import AdminAccessView from './components/AdminAccessView';
import AuthAccessGateView from './components/AuthAccessGateView';
import BrandLogo from './components/BrandLogo';
import CurriculumLiteratureView from './components/CurriculumLiteratureView';
import DashboardView from './components/DashboardView';
import DerivedWordsStudyView from './components/DerivedWordsStudyView';
import DictationExamsView from './components/DictationExamsView';
import EssaysStudioView from './components/EssaysStudioView';
import KhmerReadingLibrary from './components/KhmerReadingLibrary';
import {
  AnalyticsView,
  NotesView,
  ReviewView,
} from './components/NotesReviewAnalyticsViews';
import SubjectsExamsView from './components/SubjectsExamsView';
import SyntaxTreeLibraryView from './components/SyntaxTreeLibraryView';
import { CURRICULUM_LITERARY_WORKS } from './data/curriculumLiterature';
import { DERIVED_WORD_ENTRIES } from './data/derivedWordsLesson';
import { ALL_DICTATION_EXAMS } from './data/dictationExams';
import { getEssayClassificationLabel } from './data/essayClassification';
import { ALL_ESSAYS } from './data/essays100';
import { getAllExamPapersForSubject } from './data/examEngine';
import {
  GRAMMAR_SYNTAX_LESSONS,
  type GrammarLessonId,
} from './data/grammarLessonsSyntax';
import { ALL_GRADE_1_TO_12_LESSONS } from './data/khmerTextbooks1to12';
import { SYNTAX_TREE_COMPENDIUM } from './data/syntaxTreeCompendium';
import { KHMER_CATEGORY_OPTIONS } from './data/subjects';
import {
  fetchAllArticleReadCounts,
  getArticleStatId,
  hasReadArticleInSession,
  incrementArticleReadCount,
  markArticleReadInSession,
  readCachedArticleCounts,
  writeCachedArticleCounts,
  type ArticleStatType,
} from './lib/articleReads';
import {
  DEFAULT_ACCESS_SETTINGS,
  fetchPublicAccessSettings,
  listPublishedProtectedLessons,
  signInWithGoogle,
  signOutUser,
  subscribeAuthState,
  verifyUserAccess,
  type AccessVerificationResult,
  type ProtectedLessonRecord,
  type PublicAccessSettings,
} from './lib/authAccess';
import type {
  ExamAttempt,
  KhmerNoteCategory,
  StudyNote,
  StudyTask,
  SubjectId,
} from './types';

type NavTab =
  | 'dashboard'
  | 'textbooks'
  | 'literature'
  | 'essays'
  | 'dictation'
  | 'syntax'
  | 'morphology'
  | 'exams'
  | 'notes'
  | 'review'
  | 'analytics'
  | 'admin';

const NAV_ITEMS: Array<{
  id: NavTab;
  label: string;
  icon: typeof LayoutDashboard;
  accentText: string;
  activeBg: string;
}> = [
  {
    id: 'dashboard',
    label: 'ផ្ទាំងសង្ខេប',
    icon: LayoutDashboard,
    accentText: 'text-[#128ab6] dark:text-sky-300',
    activeBg:
      'bg-[#06394d] text-white shadow-xs dark:bg-[#128ab6] dark:text-white',
  },
  {
    id: 'textbooks',
    label: 'សៀវភៅ ទី១–១២',
    icon: BookOpen,
    accentText: 'text-[#128ab6] dark:text-sky-300',
    activeBg:
      'bg-[#128ab6]/14 text-[#06394d] ring-1 ring-[#128ab6]/35 dark:bg-[#128ab6]/25 dark:text-sky-200 dark:ring-[#128ab6]/40',
  },
  {
    id: 'literature',
    label: 'សិក្សាអត្ថបទអក្សរសិល្ប៍',
    icon: BookMarked,
    accentText: 'text-[#06394d] dark:text-sky-300',
    activeBg:
      'bg-[#128ab6]/14 text-[#06394d] ring-1 ring-[#128ab6]/35 dark:bg-[#128ab6]/25 dark:text-sky-200 dark:ring-[#128ab6]/40',
  },
  {
    id: 'essays',
    label: 'តែងសេចក្តី',
    icon: FileText,
    accentText: 'text-[#06394d] dark:text-cyan-300',
    activeBg:
      'bg-[#06394d]/12 text-[#06394d] ring-1 ring-[#06394d]/25 dark:bg-cyan-400/15 dark:text-cyan-200 dark:ring-cyan-400/30',
  },
  {
    id: 'dictation',
    label: 'សរសេរតាមអាន',
    icon: PenLine,
    accentText: 'text-[#f24570] dark:text-rose-300',
    activeBg:
      'bg-[#f24570]/12 text-[#9f1239] ring-1 ring-[#f24570]/30 dark:bg-[#f24570]/20 dark:text-rose-200 dark:ring-[#f24570]/35',
  },
  {
    id: 'syntax',
    label: 'មែកធាងល្បះ',
    icon: GitFork,
    accentText: 'text-[#128ab6] dark:text-sky-300',
    activeBg:
      'bg-[#128ab6]/14 text-[#06394d] ring-1 ring-[#128ab6]/35 dark:bg-[#128ab6]/25 dark:text-sky-200 dark:ring-[#128ab6]/40',
  },
  {
    id: 'morphology',
    label: 'ពាក្យក្លាយ (តម្រួត)',
    icon: Layers,
    accentText: 'text-[#128ab6] dark:text-sky-300',
    activeBg:
      'bg-[#128ab6]/14 text-[#06394d] ring-1 ring-[#128ab6]/35 dark:bg-[#128ab6]/25 dark:text-sky-200 dark:ring-[#128ab6]/40',
  },
  {
    id: 'exams',
    label: 'វិញ្ញាសាភាសាខ្មែរ',
    icon: FileCheck2,
    accentText: 'text-emerald-600 dark:text-emerald-300',
    activeBg:
      'bg-emerald-600/12 text-emerald-950 ring-1 ring-emerald-600/25 dark:bg-emerald-400/15 dark:text-emerald-200 dark:ring-emerald-400/30',
  },
  {
    id: 'notes',
    label: 'កំណត់ត្រាសិក្សា',
    icon: NotebookPen,
    accentText: 'text-[#128ab6] dark:text-sky-300',
    activeBg:
      'bg-[#128ab6]/12 text-[#06394d] ring-1 ring-[#128ab6]/25 dark:bg-sky-400/15 dark:text-sky-200 dark:ring-sky-400/30',
  },
  {
    id: 'review',
    label: 'រំលឹកចំណុចខ្វះខាត',
    icon: RefreshCw,
    accentText: 'text-[#f24570] dark:text-rose-300',
    activeBg:
      'bg-[#f24570]/12 text-[#9f1239] ring-1 ring-[#f24570]/25 dark:bg-rose-400/15 dark:text-rose-200 dark:ring-rose-400/30',
  },
  {
    id: 'analytics',
    label: 'ស្ថិតិវឌ្ឍនភាព',
    icon: BarChart3,
    accentText: 'text-[#707a90] dark:text-slate-300',
    activeBg:
      'bg-[#707a90]/14 text-[#06394d] ring-1 ring-[#707a90]/30 dark:bg-slate-500/20 dark:text-slate-100 dark:ring-slate-400/30',
  },
];

const ADMIN_NAV_ITEM: {
  id: NavTab;
  label: string;
  icon: typeof LayoutDashboard;
  accentText: string;
  activeBg: string;
} = {
  id: 'admin',
  label: 'គ្រប់គ្រងសិទ្ធិសិស្ស',
  icon: ShieldCheck,
  accentText: 'text-[#128ab6] dark:text-sky-300',
  activeBg:
    'bg-[#06394d] text-white shadow-xs dark:bg-[#128ab6] dark:text-white',
};

const TAB_TITLES: Record<NavTab, string> = {
  dashboard: 'ផ្ទាំងគ្រប់គ្រង · បណ្ណាល័យអក្សរសាស្ត្រខ្មែរ',
  textbooks: 'សៀវភៅភាសាខ្មែរ និងអំណានគ្រប់កម្រិតថ្នាក់ (ទី១–១២)',
  literature: 'សិក្សាអត្ថបទអក្សរសិល្ប៍ ស្របតាមកម្មវិធីសិក្សា',
  essays: 'តែងសេចក្តីគ្រប់ប្រភេទ និងក្បួនខ្នាត (ទី៧–១២)',
  dictation: 'វិញ្ញាសាសរសេរតាមអាន សម្រាំង និងចម្លើយពិស្តារ',
  syntax: 'កម្រងល្បះមែកធាង ៦៦ គំរូ · មេរៀនធ្នាក់ ឈ្នាប់ឃ្លា ល្បះក្រង',
  morphology: 'ពាក្យក្លាយ និងពាក្យកម្លាយព្យាង្គតម្រួត (ភាគ ០១–១០ · ២៩២ ពាក្យ)',
  exams: 'វិញ្ញាសាភាសាខ្មែរ វេយ្យាករណ៍ និងអក្សរសិល្ប៍ (៣០ វិញ្ញាសា)',
  notes: 'កំណត់ត្រាសិក្សា និងពាក្យគន្លឹះអក្សរសាស្ត្រខ្មែរ',
  review: 'រំលឹកចំណុចខ្វះខាត និងការពន្យល់លម្អិត',
  analytics: 'ស្ថិតិវឌ្ឍនភាពអក្សរសាស្ត្រខ្មែរ',
  admin: 'គ្រប់គ្រងសិទ្ធិសិស្ស និងមេរៀនការពារ (Admin)',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [initialExamPaperNumber, setInitialExamPaperNumber] = useState<number | null>(
    null
  );
  const [initialLessonId, setInitialLessonId] = useState<string | null>(null);
  const [initialEssayId, setInitialEssayId] = useState<number | null>(null);
  const [initialDictationId, setInitialDictationId] = useState<string | null>(null);
  const [initialSyntaxTreeId, setInitialSyntaxTreeId] = useState<string | null>(
    null
  );
  const [initialSyntaxMode, setInitialSyntaxMode] = useState<
    'trees' | 'lessons'
  >('trees');
  const [initialGrammarLessonId, setInitialGrammarLessonId] =
    useState<GrammarLessonId>('preposition');
  const [initialDerivedWordId, setInitialDerivedWordId] = useState<string | null>(
    null
  );
  const [initialLiteratureWorkId, setInitialLiteratureWorkId] = useState<
    string | null
  >(null);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  // Firebase Auth & Paid Access Control State
  const [authReady, setAuthReady] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [accessLoading, setAccessLoading] = useState(true);
  const [accessResult, setAccessResult] =
    useState<AccessVerificationResult | null>(null);
  const [accessSettings, setAccessSettings] = useState<PublicAccessSettings>(
    DEFAULT_ACCESS_SETTINGS
  );
  const [authError, setAuthError] = useState<string | null>(null);
  const [authActionPending, setAuthActionPending] = useState(false);
  const [protectedLessons, setProtectedLessons] = useState<
    ProtectedLessonRecord[]
  >([]);

  // Global Quick Find Modal
  const [globalSearchOpen, setGlobalSearchOpen] = useState(false);
  const [globalQuery, setGlobalQuery] = useState('');
  const globalInputRef = useRef<HTMLInputElement>(null);

  // Warm Paper Light Mode as readable default (with crisp Night Mode toggle)
  const [darkMode, setDarkMode] = useState<boolean>(() =>
    readStorage('khmer_lib_dark_mode', false)
  );
  const [textSize, setTextSize] = useState<'normal' | 'large'>(() =>
    readStorage('khmer_lib_text_size', 'normal')
  );

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    window.localStorage.setItem('khmer_lib_dark_mode', JSON.stringify(darkMode));
  }, [darkMode]);

  useEffect(() => {
    document.documentElement.setAttribute('data-text-size', textSize);
    window.localStorage.setItem('khmer_lib_text_size', JSON.stringify(textSize));
  }, [textSize]);

  // Keyboard shortcut Ctrl+K / Cmd+K for Global Quick Find
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setGlobalSearchOpen(true);
      } else if (e.key === 'Escape') {
        setGlobalSearchOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (globalSearchOpen) {
      window.setTimeout(() => globalInputRef.current?.focus(), 40);
    }
  }, [globalSearchOpen]);

  // Persistent Student Progress
  const [attempts, setAttempts] = useState<Record<string, ExamAttempt>>(() =>
    readStorage('g9_exam_attempts', {})
  );
  const [practicedEssayIds, setPracticedEssayIds] = useState<number[]>(() =>
    readStorage('g9_practiced_essays', [])
  );
  const [essayDrafts, setEssayDrafts] = useState<Record<number, string>>(() =>
    readStorage('g9_essay_drafts', {})
  );
  const [studySeconds, setStudySeconds] = useState<number>(() =>
    readStorage('g9_study_seconds', 0)
  );
  const [tasks, setTasks] = useState<StudyTask[]>(() =>
    readStorage('g9_study_tasks', [
      {
        id: 'seed-kh-1',
        title: 'អានសៀវភៅភាសាខ្មែរ និងមេរៀនអំណាន',
        subjectId: 'reading',
        dayIndex: new Date().getDay(),
        completed: false,
        createdAt: new Date().toISOString(),
      },
      {
        id: 'seed-kh-2',
        title: 'អានគម្រោងតែងសេចក្តីប្រធានទី ០១',
        subjectId: 'essay',
        dayIndex: (new Date().getDay() + 1) % 7,
        completed: false,
        createdAt: new Date().toISOString(),
      },
      {
        id: 'seed-kh-3',
        title: 'ហាត់សរសេរតាមអានវិញ្ញាសាទី ០១',
        subjectId: 'dictation',
        dayIndex: (new Date().getDay() + 2) % 7,
        completed: false,
        createdAt: new Date().toISOString(),
      },
    ])
  );
  const [notes, setNotes] = useState<StudyNote[]>(() =>
    readStorage('g9_study_notes', [])
  );
  const [completedDictationIds, setCompletedDictationIds] = useState<string[]>(() =>
    readStorage('g9_completed_dictations', [])
  );
  const [readLessonIds, setReadLessonIds] = useState<string[]>(() =>
    readStorage('khmer_read_lessons', [])
  );
  const [articleReadCounts, setArticleReadCounts] = useState<
    Record<string, number>
  >(() => readCachedArticleCounts());

  useEffect(() => {
    let active = true;
    fetchPublicAccessSettings()
      .then((settings) => {
        if (active) setAccessSettings(settings);
      })
      .catch(() => {
        // Fallback already populated
      });
    return () => {
      active = false;
    };
  }, []);

  const runAccessCheck = useCallback(async (user: User | null) => {
    if (!user) {
      setAccessResult(null);
      setProtectedLessons([]);
      setAccessLoading(false);
      setAuthReady(true);
      return;
    }
    setAccessLoading(true);
    setAuthError(null);
    try {
      const verified = await verifyUserAccess(user);
      setAccessResult(verified);
    } catch (err) {
      setAccessResult(null);
      setAuthError(
        err instanceof Error
          ? `មានបញ្ហាក្នុងការផ្ទៀងផ្ទាត់សិទ្ធិ៖ ${err.message}`
          : 'មានបញ្ហាក្នុងការផ្ទៀងផ្ទាត់សិទ្ធិ។ សូមព្យាយាមម្តងទៀត។'
      );
    } finally {
      setAccessLoading(false);
      setAuthReady(true);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = subscribeAuthState((user) => {
      setCurrentUser(user);
      void runAccessCheck(user);
    });
    return () => unsubscribe();
  }, [runAccessCheck]);

  const hasAccess = Boolean(
    authReady && !accessLoading && currentUser && accessResult?.hasAccess
  );
  const isAdmin = Boolean(hasAccess && accessResult?.isAdmin);

  useEffect(() => {
    if (!isAdmin && activeTab === 'admin') {
      setActiveTab('dashboard');
    }
  }, [isAdmin, activeTab]);

  const loadProtectedLessons = useCallback(async () => {
    if (!hasAccess) {
      setProtectedLessons([]);
      return;
    }
    try {
      const items = await listPublishedProtectedLessons();
      setProtectedLessons(items);
    } catch (error) {
      console.error('Failed to load protected lessons:', error);
    }
  }, [hasAccess]);

  useEffect(() => {
    if (!hasAccess) return;
    let active = true;
    fetchAllArticleReadCounts()
      .then((remoteCounts) => {
        if (!active) return;
        setArticleReadCounts((prev) => {
          const merged: Record<string, number> = { ...prev };
          for (const [k, v] of Object.entries(remoteCounts)) {
            merged[k] = Math.max(merged[k] ?? 0, v);
          }
          writeCachedArticleCounts(merged);
          return merged;
        });
      })
      .catch((error) => {
        console.error('Failed to load article read counts:', error);
      });
    void loadProtectedLessons();
    return () => {
      active = false;
    };
  }, [hasAccess, loadProtectedLessons]);

  const handleSignInGoogle = useCallback(async () => {
    setAuthError(null);
    setAuthActionPending(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'មិនអាចភ្ជាប់គណនី Google បានទេ។';
      if (!message.includes('popup-closed-by-user')) {
        setAuthError(
          'ការចូលគណនី Google មិនបានជោគជ័យទេ។ សូមពិនិត្យអ៊ីនធឺណិត ឬអនុញ្ញាតផ្ទាំង Popup រួចសាកល្បងម្តងទៀត។'
        );
      }
    } finally {
      setAuthActionPending(false);
    }
  }, []);

  const handleSwitchAccount = useCallback(async () => {
    setAuthError(null);
    setAuthActionPending(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      const message = err instanceof Error ? err.message : '';
      if (!message.includes('popup-closed-by-user')) {
        setAuthError('មិនអាចប្តូរគណនី Google បានទេ។ សូមសាកល្បងម្តងទៀត។');
      }
    } finally {
      setAuthActionPending(false);
    }
  }, []);

  const handleRecheckAccess = useCallback(async () => {
    if (!currentUser) return;
    setAuthActionPending(true);
    try {
      await runAccessCheck(currentUser);
    } finally {
      setAuthActionPending(false);
    }
  }, [currentUser, runAccessCheck]);

  const handleSignOut = useCallback(async () => {
    setAuthError(null);
    setAuthActionPending(true);
    try {
      await signOutUser();
      setActiveTab('dashboard');
    } finally {
      setAuthActionPending(false);
    }
  }, []);

  const recordArticleRead = useCallback(
    (type: ArticleStatType, rawId: string | number) => {
      if (!hasAccess) return;
      let statId: string;
      try {
        statId = getArticleStatId(type, rawId);
      } catch {
        return;
      }
      if (hasReadArticleInSession(statId)) {
        return;
      }
      markArticleReadInSession(statId);

      setArticleReadCounts((prev) => {
        const next = { ...prev, [statId]: (prev[statId] ?? 0) + 1 };
        writeCachedArticleCounts(next);
        return next;
      });

      incrementArticleReadCount(type, rawId)
        .then((serverCount) => {
          setArticleReadCounts((prev) => {
            const next = {
              ...prev,
              [statId]: Math.max(prev[statId] ?? 0, serverCount),
            };
            writeCachedArticleCounts(next);
            return next;
          });
        })
        .catch((error) => {
          console.error('Failed to increment article read count:', error);
        });
    },
    [hasAccess]
  );

  // Filter exam attempts exclusively to Khmer Language
  const khmerAttempts = useMemo(() => {
    const filtered: Record<string, ExamAttempt> = {};
    for (const [key, val] of Object.entries(attempts)) {
      if (val.subjectId === 'khmer') {
        filtered[key] = val;
      }
    }
    return filtered;
  }, [attempts]);

  const khmerExamPapers = useMemo(() => getAllExamPapersForSubject('khmer'), []);

  // Global Quick Search Results
  const globalResults = useMemo(() => {
    const q = globalQuery.trim().toLowerCase();
    const lessons = ALL_GRADE_1_TO_12_LESSONS.filter((l) =>
      !q
        ? true
        : l.title.toLowerCase().includes(q) ||
          l.gradeLabel.toLowerCase().includes(q) ||
          l.summary.toLowerCase().includes(q) ||
          l.authorOrSource.toLowerCase().includes(q)
    ).slice(0, q ? 6 : 3);

    const essays = ALL_ESSAYS.filter((e) =>
      !q
        ? true
        : e.prompt.toLowerCase().includes(q) ||
          e.essayType.toLowerCase().includes(q) ||
          getEssayClassificationLabel(e).toLowerCase().includes(q) ||
          e.source.toLowerCase().includes(q) ||
          String(e.id).includes(q)
    ).slice(0, q ? 6 : 3);

    const dictations = ALL_DICTATION_EXAMS.filter((d) =>
      !q
        ? true
        : d.title.toLowerCase().includes(q) ||
          d.source.toLowerCase().includes(q) ||
          String(d.paperNumber).includes(q)
    ).slice(0, q ? 4 : 2);

    const exams = khmerExamPapers
      .filter((ex) =>
        !q
          ? true
          : ex.focusTopic.toLowerCase().includes(q) ||
            ex.title.toLowerCase().includes(q) ||
            String(ex.paperNumber).includes(q)
      )
      .slice(0, q ? 4 : 2);

    const syntaxTrees = SYNTAX_TREE_COMPENDIUM.filter((st) =>
      !q
        ? true
        : st.sentence.toLowerCase().includes(q) ||
          st.subTopic.toLowerCase().includes(q) ||
          st.formula.toLowerCase().includes(q) ||
          st.pageRef.toLowerCase().includes(q)
    ).slice(0, q ? 4 : 2);

    const grammarLessons = GRAMMAR_SYNTAX_LESSONS.filter((gl) =>
      !q
        ? true
        : gl.title.toLowerCase().includes(q) ||
          gl.subtitle.toLowerCase().includes(q) ||
          gl.definition.toLowerCase().includes(q) ||
          gl.classifications.some(
            (c) =>
              c.title.toLowerCase().includes(q) ||
              c.markers.some((m) => m.toLowerCase().includes(q))
          )
    );

    const derivedWords = DERIVED_WORD_ENTRIES.filter((dw) =>
      !q
        ? true
        : dw.rootWord.toLowerCase().includes(q) ||
          dw.derivedCluster.toLowerCase().includes(q) ||
          dw.derivedSeparate.toLowerCase().includes(q) ||
          dw.meaning.toLowerCase().includes(q) ||
          dw.orderNo.includes(q)
    ).slice(0, q ? 5 : 2);

    const literatureWorks = CURRICULUM_LITERARY_WORKS.filter((w) =>
      !q
        ? true
        : w.title.toLowerCase().includes(q) ||
          w.author.toLowerCase().includes(q) ||
          w.movement.toLowerCase().includes(q) ||
          w.genre.toLowerCase().includes(q) ||
          w.mainCharacters.some((c) => c.name.toLowerCase().includes(q)) ||
          w.historicalContext.toLowerCase().includes(q)
    ).slice(0, q ? 5 : 2);

    return {
      lessons,
      literatureWorks,
      essays,
      dictations,
      exams,
      syntaxTrees,
      grammarLessons,
      derivedWords,
    };
  }, [globalQuery, khmerExamPapers]);

  useEffect(() => {
    window.localStorage.setItem('g9_exam_attempts', JSON.stringify(attempts));
  }, [attempts]);
  useEffect(() => {
    window.localStorage.setItem(
      'g9_practiced_essays',
      JSON.stringify(practicedEssayIds)
    );
  }, [practicedEssayIds]);
  useEffect(() => {
    window.localStorage.setItem('g9_essay_drafts', JSON.stringify(essayDrafts));
  }, [essayDrafts]);
  useEffect(() => {
    window.localStorage.setItem('g9_study_seconds', JSON.stringify(studySeconds));
  }, [studySeconds]);
  useEffect(() => {
    window.localStorage.setItem('g9_study_tasks', JSON.stringify(tasks));
  }, [tasks]);
  useEffect(() => {
    window.localStorage.setItem('g9_study_notes', JSON.stringify(notes));
  }, [notes]);
  useEffect(() => {
    window.localStorage.setItem(
      'g9_completed_dictations',
      JSON.stringify(completedDictationIds)
    );
  }, [completedDictationIds]);
  useEffect(() => {
    window.localStorage.setItem(
      'khmer_read_lessons',
      JSON.stringify(readLessonIds)
    );
  }, [readLessonIds]);

  // Add Task Modal state
  const [addTaskOpen, setAddTaskOpen] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskSubject, setNewTaskSubject] = useState<KhmerNoteCategory>('reading');
  const [newTaskDay, setNewTaskDay] = useState<number>(new Date().getDay());

  const openAddTaskModal = (defaultDay?: number) => {
    if (defaultDay !== undefined) setNewTaskDay(defaultDay);
    setAddTaskOpen(true);
  };

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    setTasks((prev) => [
      ...prev,
      {
        id: `task-${Date.now()}`,
        title: newTaskTitle.trim(),
        subjectId: newTaskSubject,
        dayIndex: newTaskDay,
        completed: false,
        createdAt: new Date().toISOString(),
      },
    ]);
    setNewTaskTitle('');
    setAddTaskOpen(false);
  };

  const handleSaveAttempt = (attempt: ExamAttempt) => {
    setAttempts((prev) => ({ ...prev, [attempt.examId]: attempt }));
    setStudySeconds((prev) => prev + attempt.timeSpentSeconds);
  };

  const handleAddStudySeconds = useCallback((secs: number) => {
    setStudySeconds((prev) => prev + secs);
  }, []);

  const handleSaveEssayDraft = (essayId: number, text: string) => {
    setEssayDrafts((prev) => ({ ...prev, [essayId]: text }));
  };

  const handleTogglePracticedEssay = (essayId: number) => {
    setPracticedEssayIds((prev) =>
      prev.includes(essayId)
        ? prev.filter((id) => id !== essayId)
        : [...prev, essayId]
    );
  };

  const handleMarkDictationCompleted = useCallback((paperId: string) => {
    setCompletedDictationIds((prev) =>
      prev.includes(paperId) ? prev : [...prev, paperId]
    );
  }, []);

  const handleToggleReadLesson = useCallback((lessonId: string) => {
    setReadLessonIds((prev) =>
      prev.includes(lessonId)
        ? prev.filter((id) => id !== lessonId)
        : [...prev, lessonId]
    );
  }, []);

  const handleAddNote = (
    subjectId: SubjectId | KhmerNoteCategory,
    title: string,
    content: string
  ) => {
    setNotes((prev) => [
      {
        id: `note-${Date.now()}`,
        subjectId,
        title,
        content,
        updatedAt: new Date().toISOString(),
      },
      ...prev,
    ]);
  };

  const streakDays =
    Object.keys(khmerAttempts).length +
      practicedEssayIds.length +
      completedDictationIds.length +
      readLessonIds.length >
    0
      ? 7
      : 1;

  const DAYS_SELECT = [
    'ថ្ងៃអាទិត្យ',
    'ថ្ងៃចន្ទ',
    'ថ្ងៃអង្គារ',
    'ថ្ងៃពុធ',
    'ថ្ងៃព្រហស្បតិ៍',
    'ថ្ងៃសុក្រ',
    'ថ្ងៃសៅរ៍',
  ];

  const openKhmerExams = (paperNumber?: number) => {
    setInitialExamPaperNumber(paperNumber ?? null);
    setActiveTab('exams');
  };

  const jumpToLesson = (lessonId: string) => {
    setInitialLessonId(lessonId);
    setActiveTab('textbooks');
    setGlobalSearchOpen(false);
  };

  const jumpToEssay = (essayId: number) => {
    setInitialEssayId(essayId);
    setActiveTab('essays');
    setGlobalSearchOpen(false);
  };

  const jumpToDictation = (paperId: string) => {
    setInitialDictationId(paperId);
    setActiveTab('dictation');
    setGlobalSearchOpen(false);
  };

  const jumpToExam = (paperNumber: number) => {
    openKhmerExams(paperNumber);
    setGlobalSearchOpen(false);
  };

  const jumpToSyntaxTree = (treeId: string) => {
    setInitialSyntaxMode('trees');
    setInitialSyntaxTreeId(treeId);
    setActiveTab('syntax');
    setGlobalSearchOpen(false);
  };

  const jumpToGrammarLesson = (lessonId: GrammarLessonId) => {
    setInitialSyntaxTreeId(null);
    setInitialSyntaxMode('lessons');
    setInitialGrammarLessonId(lessonId);
    setActiveTab('syntax');
    setGlobalSearchOpen(false);
  };

  const jumpToDerivedWord = (entryId: string) => {
    setInitialDerivedWordId(entryId);
    setActiveTab('morphology');
    setGlobalSearchOpen(false);
  };

  const jumpToLiterature = (workId: string) => {
    setInitialLiteratureWorkId(workId);
    setActiveTab('literature');
    setGlobalSearchOpen(false);
  };

  const visibleNavItems = useMemo(
    () => (isAdmin ? [...NAV_ITEMS, ADMIN_NAV_ITEM] : NAV_ITEMS),
    [isAdmin]
  );

  // Strict Access Gate: Unauthenticated or unpaid users see ONLY the Login / Paywall gate.
  if (!hasAccess) {
    return (
      <AuthAccessGateView
        loading={!authReady || accessLoading}
        user={currentUser}
        accessResult={accessResult}
        accessSettings={accessSettings}
        authError={authError}
        actionPending={authActionPending}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((d) => !d)}
        onSignInGoogle={() => void handleSignInGoogle()}
        onRecheckAccess={() => void handleRecheckAccess()}
        onSwitchAccount={() => void handleSwitchAccount()}
        onSignOut={() => void handleSignOut()}
      />
    );
  }

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#F2F6F9] text-[#06394d] dark:bg-[#0B131E] dark:text-slate-100 transition-colors duration-200">
      {/* Outer Clean Workspace Container */}
      <div className="min-h-screen flex items-stretch justify-center p-0 sm:p-3 lg:p-5">
        <div className="w-full max-w-[1440px] flex sm:rounded-[22px] overflow-hidden border-0 sm:border border-[#DCE5EE] dark:border-slate-800 bg-white dark:bg-[#101B28] shadow-[0_14px_45px_rgba(6,57,77,0.08)] dark:shadow-[0_24px_70px_rgba(0,0,0,0.45)]">
          {/* Mobile Sidebar Backdrop */}
          {mobileMenuOpen && (
            <div
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 z-30 bg-[#06394d]/50 backdrop-blur-xs lg:hidden"
            />
          )}

          {/* Left Crisp White / Slate Navigation Rail */}
          <aside
            className={`fixed inset-y-0 left-0 z-40 shrink-0 flex flex-col justify-between border-r border-[#E2EAF2] dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#0D1622] transition-all duration-200 lg:static lg:translate-x-0 ${
              sidebarCollapsed ? 'lg:w-[82px]' : 'w-[264px]'
            } ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}`}
          >
            <div>
              {/* Brand & Collapse Header */}
              <div
                className={`px-4 pt-5 pb-4 flex items-center justify-between gap-2 border-b border-[#E2EAF2] dark:border-slate-800 ${
                  sidebarCollapsed ? 'lg:justify-center lg:px-2' : ''
                }`}
              >
                {sidebarCollapsed ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setSidebarCollapsed(false)}
                      aria-label="ពង្រីកម៉ឺនុយ"
                      title="ពង្រីកម៉ឺនុយ"
                      className="hidden lg:flex items-center justify-center rounded-full p-0.5 hover:ring-2 hover:ring-[#128ab6]/40 transition-all cursor-pointer"
                    >
                      <BrandLogo size="md" />
                    </button>
                    <div className="flex lg:hidden items-center gap-2.5 min-w-0">
                      <BrandLogo size="md" />
                      <div className="min-w-0">
                        <div className="text-sm font-bold tracking-tight text-[#06394d] dark:text-white whitespace-nowrap truncate">
                          បណ្ណាល័យអក្សរសាស្ត្រខ្មែរ
                        </div>
                        <div className="text-[11px] font-medium text-[#128ab6] dark:text-sky-300 whitespace-nowrap truncate">
                          អក្សរសាស្ត្រ ថ្នាក់ទី១–១២
                        </div>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="flex items-center gap-2.5 min-w-0">
                    <BrandLogo size="md" />
                    <div className="min-w-0">
                      <div className="text-sm font-bold tracking-tight text-[#06394d] dark:text-white whitespace-nowrap truncate">
                        បណ្ណាល័យអក្សរសាស្ត្រខ្មែរ
                      </div>
                      <div className="text-[11px] font-medium text-[#128ab6] dark:text-sky-300 whitespace-nowrap truncate">
                        អក្សរសាស្ត្រ ថ្នាក់ទី១–១២
                      </div>
                    </div>
                  </div>
                )}

                {!sidebarCollapsed && (
                  <button
                    type="button"
                    onClick={() => setSidebarCollapsed(true)}
                    aria-label="បង្រួមម៉ឺនុយ"
                    title="បង្រួមម៉ឺនុយ"
                    className="hidden lg:flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#DCE5EE] dark:border-slate-700 bg-white dark:bg-slate-800 text-[#06394d] dark:text-slate-100 hover:bg-[#128ab6]/10 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                  >
                    <Menu className="h-4 w-4" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-xl p-1.5 text-[#707a90] dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 lg:hidden cursor-pointer"
                  aria-label="បិទម៉ឺនុយ"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Quick Find Sidebar Trigger */}
              {!sidebarCollapsed && (
                <div className="px-3 pt-4 pb-1">
                  <button
                    type="button"
                    onClick={() => {
                      setGlobalSearchOpen(true);
                      setMobileMenuOpen(false);
                    }}
                    className="w-full flex items-center justify-between gap-2 rounded-xl border border-[#DCE5EE] dark:border-slate-700 bg-white dark:bg-slate-800/80 px-3 py-2 text-xs text-[#707a90] dark:text-slate-300 hover:border-[#128ab6] dark:hover:border-sky-400 transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2 truncate">
                      <Search className="h-3.5 w-3.5 text-[#128ab6] dark:text-sky-300 shrink-0" />
                      <span className="truncate">ស្វែងរកមេរៀនរហ័ស...</span>
                    </span>
                    <kbd className="hidden sm:inline-block rounded bg-[#F2F6F9] dark:bg-slate-700 px-1.5 py-0.5 font-mono text-[10px] text-[#707a90] dark:text-slate-300">
                      ⌘K
                    </kbd>
                  </button>
                </div>
              )}

              {/* Navigation Links */}
              <nav className="px-3 space-y-1 mt-3">
                {visibleNavItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      title={item.label}
                      onClick={() => {
                        if (item.id === 'exams') {
                          setInitialExamPaperNumber(null);
                        }
                        if (item.id === 'dictation') {
                          setInitialDictationId(null);
                        }
                        if (item.id === 'textbooks') {
                          setInitialLessonId(null);
                        }
                        if (item.id === 'essays') {
                          setInitialEssayId(null);
                        }
                        if (item.id === 'syntax') {
                          setInitialSyntaxTreeId(null);
                          setInitialSyntaxMode('trees');
                        }
                        if (item.id === 'morphology') {
                          setInitialDerivedWordId(null);
                        }
                        setActiveTab(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center ${
                        sidebarCollapsed ? 'lg:justify-center lg:px-0' : 'px-3.5'
                      } gap-3 rounded-xl py-2.5 text-[13px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isActive
                          ? item.activeBg
                          : 'text-[#475569] dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800/70 hover:text-[#06394d] dark:hover:text-white'
                      }`}
                    >
                      <Icon
                        className={`h-4.5 w-4.5 shrink-0 ${
                          isActive ? '' : item.accentText
                        }`}
                      />
                      {!sidebarCollapsed && (
                        <span className="truncate">{item.label}</span>
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* Bottom Signed-in User & Logout Footer */}
            <div className="p-3.5 border-t border-[#E2EAF2] dark:border-slate-800 space-y-2.5">
              <div className="flex items-center gap-2.5">
                {currentUser?.photoURL ? (
                  <img
                    src={currentUser.photoURL}
                    alt={currentUser.displayName || 'User'}
                    referrerPolicy="no-referrer"
                    className="h-9 w-9 shrink-0 rounded-xl object-cover border border-[#DCE5EE] dark:border-slate-700"
                  />
                ) : (
                  <BrandLogo size="sm" />
                )}
                {!sidebarCollapsed && (
                  <div className="min-w-0 flex-1 text-xs">
                    <div className="font-bold text-[#06394d] dark:text-white truncate">
                      {currentUser?.displayName || accessResult?.email}
                    </div>
                    <div className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300 truncate">
                      {isAdmin ? 'Admin · គ្រប់គ្រងប្រព័ន្ធ' : accessResult?.planName || 'សិទ្ធិពេញលេញ'}
                    </div>
                  </div>
                )}
              </div>

              {!sidebarCollapsed && (
                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/25 px-3 py-2 text-xs font-bold text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-950/45 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>ចាកចេញពីគណនី</span>
                </button>
              )}
            </div>
          </aside>

          {/* Right Crisp Main Reading & Study Workspace */}
          <div className="flex-1 min-w-0 flex flex-col">
            {/* Top Clean Header */}
            <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-[#E2EAF2] dark:border-slate-800 bg-white/95 dark:bg-[#101B28]/95 backdrop-blur-md px-4 sm:px-7 py-3.5">
              <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(true)}
                  className="rounded-xl border border-[#DCE5EE] dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-[#06394d] dark:text-white lg:hidden cursor-pointer"
                  aria-label="បើកម៉ឺនុយ"
                >
                  <Menu className="h-5 w-5" />
                </button>
                <BrandLogo
                  size="sm"
                  className={sidebarCollapsed ? '' : 'lg:hidden'}
                />
                <div className="min-w-0">
                  <h1 className="text-base sm:text-lg font-bold tracking-tight text-[#06394d] dark:text-white truncate">
                    {TAB_TITLES[activeTab]}
                  </h1>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setGlobalSearchOpen(true)}
                  aria-label="ស្វែងរកមេរៀន និងប្រធាន"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE5EE] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800 px-3 py-2 text-xs font-semibold text-[#06394d] dark:text-slate-200 hover:border-[#128ab6] dark:hover:border-sky-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Search className="h-3.5 w-3.5 text-[#128ab6] dark:text-sky-300" />
                  <span className="hidden sm:inline">ស្វែងរករហ័ស</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setTextSize((s) => (s === 'normal' ? 'large' : 'normal'))
                  }
                  aria-label="ប្តូរទំហំអក្សរ"
                  title="ប្តូរទំហំអក្សរសម្រាប់ងាយអាន"
                  className={`inline-flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    textSize === 'large'
                      ? 'border-[#128ab6] bg-[#128ab6]/10 text-[#06394d] dark:bg-[#128ab6]/25 dark:text-sky-200 dark:border-sky-400/50'
                      : 'border-[#DCE5EE] dark:border-slate-700 bg-white dark:bg-slate-800 text-[#06394d] dark:text-slate-200 hover:bg-[#F2F6F9] dark:hover:bg-slate-700'
                  }`}
                >
                  <Type className="h-3.5 w-3.5" />
                  <span className="hidden md:inline">
                    {textSize === 'large' ? 'អក្សរធំ' : 'ទំហំអក្សរ'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => openAddTaskModal()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#06394d] hover:bg-[#094e69] text-white dark:bg-[#128ab6] dark:hover:bg-[#169ece] px-3.5 sm:px-4 py-2 text-xs font-bold shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">បន្ថែមកិច្ចការ</span>
                  <span className="sm:hidden">កិច្ចការ</span>
                </button>

                <button
                  type="button"
                  onClick={() => setDarkMode((d) => !d)}
                  aria-label="ប្តូរពន្លឺ / ងងឹត"
                  title="ប្តូរផ្ទៃអានពន្លឺថ្ងៃ / ពេលយប់"
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#DCE5EE] dark:border-slate-700 bg-white dark:bg-slate-800 text-[#06394d] dark:text-sky-300 hover:bg-[#F2F6F9] dark:hover:bg-slate-700 transition-colors cursor-pointer"
                >
                  {darkMode ? (
                    <Sun className="h-4 w-4" />
                  ) : (
                    <Moon className="h-4 w-4" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  aria-label="ចាកចេញពីគណនី"
                  title={`ចាកចេញ (${accessResult?.email ?? ''})`}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/80 dark:bg-rose-950/30 px-2.5 sm:px-3 py-2 text-xs font-bold text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-950/50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden xl:inline">ចាកចេញ</span>
                </button>
              </div>
            </header>

            {/* Active View Viewport */}
            <main className="flex-1 p-4 sm:p-6 lg:p-7 bg-[#F4F8FB] dark:bg-[#0B131E]/60">
              {activeTab === 'dashboard' && (
                <DashboardView
                  attempts={khmerAttempts}
                  practicedEssayIds={practicedEssayIds}
                  completedDictationIds={completedDictationIds}
                  readLessonIds={readLessonIds}
                  studySeconds={studySeconds}
                  onAddStudySeconds={handleAddStudySeconds}
                  tasks={tasks}
                  onToggleTask={(id) =>
                    setTasks((prev) =>
                      prev.map((t) =>
                        t.id === id ? { ...t, completed: !t.completed } : t
                      )
                    )
                  }
                  onDeleteTask={(id) =>
                    setTasks((prev) => prev.filter((t) => t.id !== id))
                  }
                  onOpenAddTask={openAddTaskModal}
                  streakDays={streakDays}
                  onNavigateTextbooks={() => {
                    setInitialLessonId(null);
                    setActiveTab('textbooks');
                  }}
                  onNavigateEssays={() => {
                    setInitialEssayId(null);
                    setActiveTab('essays');
                  }}
                  onNavigateDictation={() => {
                    setInitialDictationId(null);
                    setActiveTab('dictation');
                  }}
                  onNavigateExams={() => openKhmerExams()}
                  onNavigateSyntax={() => {
                    setInitialSyntaxTreeId(null);
                    setInitialSyntaxMode('trees');
                    setActiveTab('syntax');
                  }}
                  onNavigateMorphology={() => {
                    setInitialDerivedWordId(null);
                    setActiveTab('morphology');
                  }}
                  onNavigateLiterature={() => {
                    setInitialLiteratureWorkId(null);
                    setActiveTab('literature');
                  }}
                  onNavigateAnalytics={() => setActiveTab('analytics')}
                  onQuickAddNote={handleAddNote}
                  onNavigateNotes={() => setActiveTab('notes')}
                  onOpenGlobalSearch={() => setGlobalSearchOpen(true)}
                />
              )}

              {activeTab === 'literature' && (
                <CurriculumLiteratureView
                  initialWorkId={initialLiteratureWorkId}
                  onOpenEssay={(essayId) => jumpToEssay(essayId)}
                  onSaveNote={handleAddNote}
                />
              )}

              {activeTab === 'textbooks' && (
                <KhmerReadingLibrary
                  readLessonIds={readLessonIds}
                  onToggleReadLesson={handleToggleReadLesson}
                  onSavePassageToNotes={(title, content) =>
                    handleAddNote('reading', title, content)
                  }
                  onPracticeRelatedPaper={(paperNum) => openKhmerExams(paperNum)}
                  onNavigateEssays={() => {
                    setInitialEssayId(null);
                    setActiveTab('essays');
                  }}
                  onNavigateDictation={(paperId) => {
                    setInitialDictationId(paperId ?? null);
                    setActiveTab('dictation');
                  }}
                  initialLessonId={initialLessonId}
                  articleReadCounts={articleReadCounts}
                  onRecordLessonRead={(lessonId) =>
                    recordArticleRead('lesson', lessonId)
                  }
                  protectedLessons={protectedLessons}
                />
              )}

              {activeTab === 'essays' && (
                <EssaysStudioView
                  practicedEssayIds={practicedEssayIds}
                  essayDrafts={essayDrafts}
                  onSaveEssayDraft={handleSaveEssayDraft}
                  onTogglePracticedEssay={handleTogglePracticedEssay}
                  onSaveNote={handleAddNote}
                  initialEssayId={initialEssayId}
                  articleReadCounts={articleReadCounts}
                  onRecordEssayRead={(essayId) =>
                    recordArticleRead('essay', essayId)
                  }
                />
              )}

              {activeTab === 'dictation' && (
                <DictationExamsView
                  key={initialDictationId ?? 'dictation-list'}
                  completedDictationIds={completedDictationIds}
                  onMarkDictationCompleted={handleMarkDictationCompleted}
                  onSaveNoteFromQuestion={handleAddNote}
                  initialPaperId={initialDictationId}
                  articleReadCounts={articleReadCounts}
                  onRecordDictationRead={(paperId) =>
                    recordArticleRead('dictation', paperId)
                  }
                />
              )}

              {activeTab === 'syntax' && (
                <SyntaxTreeLibraryView
                  initialTreeId={initialSyntaxTreeId}
                  initialMode={initialSyntaxMode}
                  initialGrammarLessonId={initialGrammarLessonId}
                  onSaveNote={handleAddNote}
                />
              )}

              {activeTab === 'morphology' && (
                <DerivedWordsStudyView
                  initialEntryId={initialDerivedWordId}
                  onSaveNote={handleAddNote}
                />
              )}

              {activeTab === 'exams' && (
                <SubjectsExamsView
                  key={initialExamPaperNumber ?? 'khmer-list'}
                  attempts={khmerAttempts}
                  onSaveAttempt={handleSaveAttempt}
                  onSaveNoteFromQuestion={handleAddNote}
                  initialPaperNumber={initialExamPaperNumber}
                />
              )}

              {activeTab === 'notes' && (
                <NotesView
                  notes={notes}
                  onAddNote={handleAddNote}
                  onDeleteNote={(id) =>
                    setNotes((prev) => prev.filter((n) => n.id !== id))
                  }
                />
              )}

              {activeTab === 'review' && (
                <ReviewView
                  attempts={khmerAttempts}
                  onNavigateToExams={() => openKhmerExams()}
                />
              )}

              {activeTab === 'analytics' && (
                <AnalyticsView
                  attempts={khmerAttempts}
                  practicedEssayIds={practicedEssayIds}
                  completedDictationIds={completedDictationIds}
                  readLessonIds={readLessonIds}
                  studySeconds={studySeconds}
                  articleReadCounts={articleReadCounts}
                />
              )}

              {activeTab === 'admin' && isAdmin && (
                <AdminAccessView
                  adminEmail={accessResult?.email ?? ''}
                  accessSettings={accessSettings}
                  onAccessSettingsUpdated={(next) => setAccessSettings(next)}
                  onProtectedLessonsChanged={() => void loadProtectedLessons()}
                />
              )}
            </main>
          </div>
        </div>
      </div>

      {/* Global Quick Search Modal */}
      {globalSearchOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="ស្វែងរករហ័សទូទាំងបណ្ណាល័យ"
          onClick={() => setGlobalSearchOpen(false)}
          className="fixed inset-0 z-50 flex items-start justify-center bg-stone-950/60 backdrop-blur-xs p-4 pt-12 sm:pt-20"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl rounded-2xl border border-[#DCE5EE] dark:border-slate-700 bg-white dark:bg-[#132030] shadow-2xl overflow-hidden"
          >
            {/* Search Input Header */}
            <div className="flex items-center gap-3 border-b border-[#E2EAF2] dark:border-slate-800 px-4 py-3.5 bg-[#F8FAFC] dark:bg-[#0D1622]">
              <Search className="h-5 w-5 text-[#128ab6] dark:text-sky-300 shrink-0" />
              <input
                ref={globalInputRef}
                type="text"
                value={globalQuery}
                onChange={(e) => setGlobalQuery(e.target.value)}
                placeholder="វាយឈ្មោះមេរៀន ប្រធានតែងសេចក្តី សរសេរតាមអាន ឬលេខវិញ្ញាសា..."
                className="w-full bg-transparent text-sm font-medium text-[#06394d] dark:text-white placeholder:text-[#707a90] dark:placeholder:text-slate-400 focus:outline-none"
              />
              {globalQuery && (
                <button
                  type="button"
                  onClick={() => setGlobalQuery('')}
                  className="text-xs font-semibold text-stone-500 hover:text-stone-800 dark:text-slate-400 dark:hover:text-white cursor-pointer"
                >
                  សម្អាត
                </button>
              )}
              <button
                type="button"
                onClick={() => setGlobalSearchOpen(false)}
                aria-label="បិទ"
                className="rounded-lg p-1 text-stone-500 hover:bg-stone-200/70 dark:text-slate-400 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Categorized Search Results */}
            <div className="max-h-[65vh] overflow-y-auto p-4 space-y-5">
              {/* Textbooks */}
              {globalResults.lessons.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-bold text-rose-700 dark:text-rose-300">
                    សៀវភៅភាសាខ្មែរ (ទី១–១២)
                  </div>
                  <div className="space-y-1.5">
                    {globalResults.lessons.map((lesson) => {
                      const reads =
                        articleReadCounts[`lesson_${lesson.id}`] ?? 0;
                      return (
                        <button
                          key={lesson.id}
                          type="button"
                          onClick={() => jumpToLesson(lesson.id)}
                          className="w-full flex items-center justify-between gap-3 rounded-xl border border-rose-200/80 dark:border-rose-900/50 bg-rose-50/55 dark:bg-rose-950/25 px-3.5 py-2.5 text-left hover:bg-rose-100/70 dark:hover:bg-rose-950/45 transition-colors cursor-pointer"
                        >
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-stone-900 dark:text-white truncate">
                              {lesson.title}
                            </div>
                            <div className="text-xs text-stone-600 dark:text-slate-300 truncate">
                              {lesson.gradeLabel} · {lesson.tier}
                            </div>
                          </div>
                          <div className="flex items-center gap-3 shrink-0">
                            <span className="inline-flex items-center gap-1 text-[11px] font-mono text-stone-500 dark:text-slate-400 tabular-nums">
                              <Eye className="h-3 w-3" />
                              {reads}
                            </span>
                            <span className="text-xs font-semibold text-rose-700 dark:text-rose-300">
                              បើកអាន
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Essays */}
              {globalResults.essays.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-bold text-indigo-700 dark:text-indigo-300">
                    ប្រធានតែងសេចក្តី (ទី៧–១២)
                  </div>
                  <div className="space-y-1.5">
                    {globalResults.essays.map((essay) => {
                      const reads =
                        articleReadCounts[`essay_${essay.id}`] ?? 0;
                      return (
                        <button
                          key={essay.id}
                          type="button"
                          onClick={() => jumpToEssay(essay.id)}
                          className="w-full flex items-center justify-between gap-3 rounded-xl border border-indigo-200/80 dark:border-indigo-900/50 bg-indigo-50/55 dark:bg-indigo-950/25 px-3.5 py-2.5 text-left hover:bg-indigo-100/70 dark:hover:bg-indigo-950/45 transition-colors cursor-pointer"
                        >
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-stone-900 dark:text-white truncate">
                              ទី {String(essay.id).padStart(3, '0')} · {essay.prompt}
                            </div>
                            <div className="text-xs text-stone-600 dark:text-slate-300 truncate">
                              {getEssayClassificationLabel(essay)} · {essay.gradeLevels.join(', ')}
                            </div>
                          </div>
                          <div className="flex items-center gap-3 shrink-0">
                            <span className="inline-flex items-center gap-1 text-[11px] font-mono text-stone-500 dark:text-slate-400 tabular-nums">
                              <Eye className="h-3 w-3" />
                              {reads}
                            </span>
                            <span className="text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                              បើកប្រធាន
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Dictation */}
              {globalResults.dictations.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-bold text-amber-800 dark:text-amber-300">
                    វិញ្ញាសាសរសេរតាមអាន
                  </div>
                  <div className="space-y-1.5">
                    {globalResults.dictations.map((dict) => {
                      const reads =
                        articleReadCounts[`dictation_${dict.id}`] ?? 0;
                      return (
                        <button
                          key={dict.id}
                          type="button"
                          onClick={() => jumpToDictation(dict.id)}
                          className="w-full flex items-center justify-between gap-3 rounded-xl border border-amber-200/80 dark:border-amber-900/50 bg-amber-50/60 dark:bg-amber-950/25 px-3.5 py-2.5 text-left hover:bg-amber-100/70 dark:hover:bg-amber-950/45 transition-colors cursor-pointer"
                        >
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-stone-900 dark:text-white truncate">
                              {dict.title}
                            </div>
                            <div className="text-xs text-stone-600 dark:text-slate-300 truncate">
                              វិញ្ញាសាទី {String(dict.paperNumber).padStart(2, '0')} ·{' '}
                              {dict.difficulty}
                            </div>
                          </div>
                          <div className="flex items-center gap-3 shrink-0">
                            <span className="inline-flex items-center gap-1 text-[11px] font-mono text-stone-500 dark:text-slate-400 tabular-nums">
                              <Eye className="h-3 w-3" />
                              {reads}
                            </span>
                            <span className="text-xs font-semibold text-amber-800 dark:text-amber-300">
                              បើកវិញ្ញាសា
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Exams */}
              {globalResults.exams.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
                    វិញ្ញាសាភាសាខ្មែរ
                  </div>
                  <div className="space-y-1.5">
                    {globalResults.exams.map((ex) => (
                      <button
                        key={ex.id}
                        type="button"
                        onClick={() => jumpToExam(ex.paperNumber)}
                        className="w-full flex items-center justify-between gap-3 rounded-xl border border-emerald-200/80 dark:border-emerald-900/50 bg-emerald-50/55 dark:bg-emerald-950/25 px-3.5 py-2.5 text-left hover:bg-emerald-100/70 dark:hover:bg-emerald-950/45 transition-colors cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-stone-900 dark:text-white truncate">
                            វិញ្ញាសាទី {String(ex.paperNumber).padStart(2, '0')} ·{' '}
                            {ex.focusTopic}
                          </div>
                          <div className="text-xs text-stone-600 dark:text-slate-300 truncate">
                            {ex.difficulty} · {ex.totalPoints} ពិន្ទុ
                          </div>
                        </div>
                        <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300 shrink-0">
                          ធ្វើតេស្ត
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Syntax Trees */}
              {globalResults.syntaxTrees.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-bold text-[#128ab6] dark:text-sky-300">
                    កម្រងល្បះមែកធាង និងចង្កោម
                  </div>
                  <div className="space-y-1.5">
                    {globalResults.syntaxTrees.map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => jumpToSyntaxTree(st.id)}
                        className="w-full flex items-center justify-between gap-3 rounded-xl border border-sky-200/80 dark:border-sky-900/50 bg-sky-50/55 dark:bg-sky-950/25 px-3.5 py-2.5 text-left hover:bg-sky-100/70 dark:hover:bg-sky-950/45 transition-colors cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-stone-900 dark:text-white truncate">
                            {st.sentence}
                          </div>
                          <div className="text-xs text-stone-600 dark:text-slate-300 truncate">
                            {st.subTopic} · {st.pageRef}
                          </div>
                        </div>
                        <span className="text-xs font-semibold text-[#128ab6] dark:text-sky-300 shrink-0">
                          មើលមែកធាង
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Grammar Syntax Lessons */}
              {globalResults.grammarLessons.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-bold text-[#06394d] dark:text-cyan-300">
                    មេរៀនវេយ្យាករណ៍៖ ធ្នាក់ · ឈ្នាប់ឃ្លា · ល្បះក្រង
                  </div>
                  <div className="space-y-1.5">
                    {globalResults.grammarLessons.map((gl) => (
                      <button
                        key={gl.id}
                        type="button"
                        onClick={() => jumpToGrammarLesson(gl.id)}
                        className="w-full flex items-center justify-between gap-3 rounded-xl border border-cyan-200/80 dark:border-cyan-900/50 bg-cyan-50/55 dark:bg-cyan-950/25 px-3.5 py-2.5 text-left hover:bg-cyan-100/70 dark:hover:bg-cyan-950/45 transition-colors cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-stone-900 dark:text-white truncate">
                            {gl.title}
                          </div>
                          <div className="text-xs text-stone-600 dark:text-slate-300 truncate">
                            {gl.symbolTag} · {gl.linkedTreeIds.length} គំរូមែកធាង
                          </div>
                        </div>
                        <span className="text-xs font-semibold text-[#06394d] dark:text-cyan-300 shrink-0">
                          បើកមេរៀន
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Derived Words (Morphology) */}
              {globalResults.derivedWords.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-bold text-[#128ab6] dark:text-sky-300">
                    ពាក្យក្លាយ · ពាក្យកម្លាយព្យាង្គតម្រួត
                  </div>
                  <div className="space-y-1.5">
                    {globalResults.derivedWords.map((dw) => (
                      <button
                        key={dw.id}
                        type="button"
                        onClick={() => jumpToDerivedWord(dw.id)}
                        className="w-full flex items-center justify-between gap-3 rounded-xl border border-sky-200/80 dark:border-sky-900/50 bg-sky-50/55 dark:bg-sky-950/25 px-3.5 py-2.5 text-left hover:bg-sky-100/70 dark:hover:bg-sky-950/45 transition-colors cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-stone-900 dark:text-white truncate">
                            {dw.rootWord} → {dw.derivedCluster}
                          </div>
                          <div className="text-xs text-stone-600 dark:text-slate-300 truncate">
                            ល.រ {dw.orderNo} · {dw.infixNotation} · {dw.meaning}
                          </div>
                        </div>
                        <span className="text-xs font-semibold text-[#128ab6] dark:text-sky-300 shrink-0">
                          វិភាគពាក្យ
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Curriculum Literature Works */}
              {globalResults.literatureWorks.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-bold text-[#06394d] dark:text-sky-300">
                    សិក្សាអត្ថបទអក្សរសិល្ប៍ (កម្មវិធីសិក្សា)
                  </div>
                  <div className="space-y-1.5">
                    {globalResults.literatureWorks.map((w) => (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => jumpToLiterature(w.id)}
                        className="w-full flex items-center justify-between gap-3 rounded-xl border border-sky-200/80 dark:border-sky-900/50 bg-sky-50/55 dark:bg-sky-950/25 px-3.5 py-2.5 text-left hover:bg-sky-100/70 dark:hover:bg-sky-950/45 transition-colors cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-stone-900 dark:text-white truncate">
                            {w.title}
                          </div>
                          <div className="text-xs text-stone-600 dark:text-slate-300 truncate">
                            {w.gradeLevels.join(', ')} · ចលនា{w.movement} · {w.author}
                          </div>
                        </div>
                        <span className="text-xs font-semibold text-[#128ab6] dark:text-sky-300 shrink-0">
                          សិក្សារឿង
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {globalResults.lessons.length === 0 &&
                globalResults.literatureWorks.length === 0 &&
                globalResults.essays.length === 0 &&
                globalResults.dictations.length === 0 &&
                globalResults.exams.length === 0 &&
                globalResults.syntaxTrees.length === 0 &&
                globalResults.grammarLessons.length === 0 &&
                globalResults.derivedWords.length === 0 && (
                  <p className="py-8 text-center text-sm text-stone-500 dark:text-slate-400">
                    មិនមានលទ្ធផលត្រូវនឹង «{globalQuery}» ទេ — សូមសាកល្បងពាក្យគន្លឹះផ្សេងទៀត។
                  </p>
                )}
            </div>
          </div>
        </div>
      )}

      {/* Add Task Modal */}
      {addTaskOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#06394d]/55 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#132030] p-6 border border-[#DCE5EE] dark:border-slate-700 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#06394d] dark:text-white">
                បន្ថែមផែនការសិក្សាភាសាខ្មែរថ្មី
              </h2>
              <button
                type="button"
                onClick={() => setAddTaskOpen(false)}
                className="rounded-lg p-1 text-[#707a90] hover:text-[#06394d] dark:hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateTask} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#06394d] dark:text-slate-300 mb-1.5">
                  ឈ្មោះកិច្ចការសិក្សា
                </label>
                <input
                  type="text"
                  required
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  placeholder="ឧ. អានមេរៀនថ្នាក់ទី៧ ឬហាត់សរសេរតាមអាន..."
                  className="w-full rounded-xl border border-[#DCE5EE] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800 px-3.5 py-2.5 text-sm text-[#06394d] dark:text-white focus:border-[#128ab6] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#06394d] dark:text-slate-300 mb-1.5">
                    ផ្នែកសិក្សា
                  </label>
                  <select
                    value={newTaskSubject}
                    onChange={(e) =>
                      setNewTaskSubject(e.target.value as KhmerNoteCategory)
                    }
                    className="w-full rounded-xl border border-[#DCE5EE] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800 px-3 py-2.5 text-xs text-[#06394d] dark:text-white"
                  >
                    {KHMER_CATEGORY_OPTIONS.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#06394d] dark:text-slate-300 mb-1.5">
                    ថ្ងៃក្នុងសប្តាហ៍
                  </label>
                  <select
                    value={newTaskDay}
                    onChange={(e) => setNewTaskDay(Number(e.target.value))}
                    className="w-full rounded-xl border border-[#DCE5EE] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800 px-3 py-2.5 text-xs text-[#06394d] dark:text-white"
                  >
                    {DAYS_SELECT.map((d, i) => (
                      <option key={d} value={i}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAddTaskOpen(false)}
                  className="rounded-xl border border-[#DCE5EE] dark:border-slate-700 px-4 py-2 text-xs font-semibold text-[#707a90] dark:text-slate-200 hover:bg-[#F2F6F9] dark:hover:bg-slate-800 cursor-pointer"
                >
                  បោះបង់
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#06394d] text-white dark:bg-[#128ab6] px-5 py-2 text-xs font-bold hover:bg-[#094e69] dark:hover:bg-[#169ece] cursor-pointer"
                >
                  រក្សាទុកកិច្ចការ
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
