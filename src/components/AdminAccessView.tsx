import {
  BookLock,
  CalendarPlus,
  Check,
  Edit3,
  FileText,
  Lock,
  Plus,
  RefreshCw,
  Save,
  Search,
  Settings,
  ShieldCheck,
  Trash2,
  Unlock,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Timestamp } from 'firebase/firestore';
import {
  deleteAuthorizedUser,
  deleteProtectedLesson,
  listAllProtectedLessonsAdmin,
  listAuthorizedUsers,
  listRegisteredUsers,
  normalizeEmailKey,
  PROTECTED_LESSON_CATEGORIES,
  toggleAuthorizedUserFlags,
  updatePublicAccessSettings,
  upsertAuthorizedUser,
  upsertProtectedLesson,
  type AuthorizedUserRecord,
  type ProtectedLessonCategory,
  type ProtectedLessonRecord,
  type PublicAccessSettings,
  type UserProfileRecord,
} from '../lib/authAccess';

interface AdminAccessViewProps {
  adminEmail: string;
  accessSettings: PublicAccessSettings;
  onAccessSettingsUpdated: (next: PublicAccessSettings) => void;
  onProtectedLessonsChanged: () => void;
}

type AdminSubTab = 'authorized' | 'users' | 'lessons' | 'settings';

function formatDateInput(ts: Timestamp | null): string {
  if (!ts) return '';
  const d = ts.toDate();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function addDaysDateInput(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatKhmerDate(ts: Timestamp | null): string {
  if (!ts) return 'គ្មានកំណត់';
  return ts.toDate().toLocaleDateString('km-KH', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export default function AdminAccessView({
  adminEmail,
  accessSettings,
  onAccessSettingsUpdated,
  onProtectedLessonsChanged,
}: AdminAccessViewProps) {
  const [subTab, setSubTab] = useState<AdminSubTab>('authorized');
  const [loading, setLoading] = useState(true);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const [authorizedList, setAuthorizedList] = useState<AuthorizedUserRecord[]>(
    []
  );
  const [registeredUsers, setRegisteredUsers] = useState<UserProfileRecord[]>(
    []
  );
  const [protectedLessons, setProtectedLessons] = useState<
    ProtectedLessonRecord[]
  >([]);

  const [searchTerm, setSearchTerm] = useState('');
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);
  const [confirmDeleteLessonId, setConfirmDeleteLessonId] = useState<
    string | null
  >(null);

  // Form state for adding/updating an authorized student
  const [studentEmail, setStudentEmail] = useState('');
  const [studentFullName, setStudentFullName] = useState('');
  const [studentPlanName, setStudentPlanName] = useState(
    'កញ្ចប់សិក្សាពេញលេញ ១ ឆ្នាំ'
  );
  const [studentExpiresDate, setStudentExpiresDate] = useState('');
  const [studentIsPaid, setStudentIsPaid] = useState(true);
  const [studentActive, setStudentActive] = useState(true);
  const [studentNote, setStudentNote] = useState('');
  const [savingStudent, setSavingStudent] = useState(false);

  // Form state for Protected Lesson
  const [editingLessonId, setEditingLessonId] = useState<string | undefined>(
    undefined
  );
  const [lessonTitle, setLessonTitle] = useState('');
  const [lessonCategory, setLessonCategory] =
    useState<ProtectedLessonCategory>('សៀវភៅ');
  const [lessonGrade, setLessonGrade] = useState('ថ្នាក់ទី ១២');
  const [lessonSummary, setLessonSummary] = useState('');
  const [lessonContent, setLessonContent] = useState('');
  const [lessonPublished, setLessonPublished] = useState(true);
  const [savingLesson, setSavingLesson] = useState(false);

  // Form state for Public Access Settings
  const [settingsForm, setSettingsForm] = useState({
    schoolTitle: accessSettings.schoolTitle,
    teacherName: accessSettings.teacherName,
    contactEmail: accessSettings.contactEmail,
    telegramHandle: accessSettings.telegramHandle,
    phoneNumber: accessSettings.phoneNumber,
    priceNote: accessSettings.priceNote,
    paymentInstructions: accessSettings.paymentInstructions,
  });
  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    setSettingsForm({
      schoolTitle: accessSettings.schoolTitle,
      teacherName: accessSettings.teacherName,
      contactEmail: accessSettings.contactEmail,
      telegramHandle: accessSettings.telegramHandle,
      phoneNumber: accessSettings.phoneNumber,
      priceNote: accessSettings.priceNote,
      paymentInstructions: accessSettings.paymentInstructions,
    });
  }, [accessSettings]);

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    try {
      const [authUsers, users, lessons] = await Promise.all([
        listAuthorizedUsers(),
        listRegisteredUsers(),
        listAllProtectedLessonsAdmin(),
      ]);
      setAuthorizedList(authUsers);
      setRegisteredUsers(users);
      setProtectedLessons(lessons);
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text:
          err instanceof Error
            ? `មិនអាចទាញទិន្នន័យគ្រប់គ្រងបានទេ៖ ${err.message}`
            : 'មិនអាចទាញទិន្នន័យគ្រប់គ្រងបានទេ។',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAdminData();
  }, [loadAdminData]);

  const authorizedEmailKeySet = useMemo(() => {
    const map = new Map<string, AuthorizedUserRecord>();
    for (const r of authorizedList) {
      map.set(r.emailKey, r);
    }
    return map;
  }, [authorizedList]);

  const activePaidCount = useMemo(() => {
    const now = Date.now();
    return authorizedList.filter(
      (r) =>
        r.isPaid &&
        r.active &&
        (!r.expiresAt || r.expiresAt.toMillis() > now)
    ).length;
  }, [authorizedList]);

  const pendingUsersCount = useMemo(() => {
    const now = Date.now();
    return registeredUsers.filter((u) => {
      if (u.role === 'admin') return false;
      const authRec = authorizedEmailKeySet.get(normalizeEmailKey(u.email));
      const entitledByAuth =
        authRec &&
        authRec.isPaid &&
        authRec.active &&
        (!authRec.expiresAt || authRec.expiresAt.toMillis() > now);
      const entitledByProfile =
        u.isPaid &&
        u.active &&
        (!u.expiresAt || u.expiresAt.toMillis() > now);
      return !entitledByAuth && !entitledByProfile;
    }).length;
  }, [registeredUsers, authorizedEmailKeySet]);

  const filteredAuthorized = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return authorizedList;
    return authorizedList.filter(
      (r) =>
        r.email.toLowerCase().includes(q) ||
        r.fullName.toLowerCase().includes(q) ||
        r.planName.toLowerCase().includes(q) ||
        r.note.toLowerCase().includes(q)
    );
  }, [authorizedList, searchTerm]);

  const filteredRegisteredUsers = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return registeredUsers;
    return registeredUsers.filter(
      (u) =>
        u.email.toLowerCase().includes(q) ||
        u.displayName.toLowerCase().includes(q)
    );
  }, [registeredUsers, searchTerm]);

  const handleSaveStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMessage(null);
    setSavingStudent(true);
    try {
      const saved = await upsertAuthorizedUser(
        {
          email: studentEmail,
          fullName: studentFullName,
          isPaid: studentIsPaid,
          active: studentActive,
          planName: studentPlanName,
          expiresAtDate: studentExpiresDate,
          note: studentNote,
        },
        adminEmail
      );
      setAuthorizedList((prev) => {
        const rest = prev.filter((item) => item.emailKey !== saved.emailKey);
        return [saved, ...rest];
      });
      setStudentEmail('');
      setStudentFullName('');
      setStudentNote('');
      setStudentExpiresDate('');
      setStatusMessage({
        type: 'success',
        text: `បានរក្សាទុកសិទ្ធិសម្រាប់ ${saved.email} ដោយជោគជ័យ។`,
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'មិនអាចរក្សាទុកសិទ្ធិសិស្សបានទេ។',
      });
    } finally {
      setSavingStudent(false);
    }
  };

  const handlePopulateStudentEdit = (rec: AuthorizedUserRecord) => {
    setSubTab('authorized');
    setStudentEmail(rec.email);
    setStudentFullName(rec.fullName);
    setStudentPlanName(rec.planName);
    setStudentExpiresDate(formatDateInput(rec.expiresAt));
    setStudentIsPaid(rec.isPaid);
    setStudentActive(rec.active);
    setStudentNote(rec.note);
  };

  const handleQuickApproveRegisteredUser = async (u: UserProfileRecord) => {
    setStatusMessage(null);
    try {
      const saved = await upsertAuthorizedUser(
        {
          email: u.email,
          fullName: u.displayName || u.email.split('@')[0] || 'សិស្ស',
          isPaid: true,
          active: true,
          planName: 'កញ្ចប់សិក្សាពេញលេញ ១ ឆ្នាំ',
          expiresAtDate: addDaysDateInput(365),
          note: 'បានអនុញ្ញាតពីបញ្ជីគណនីចូលប្រើ',
        },
        adminEmail
      );
      setAuthorizedList((prev) => {
        const rest = prev.filter((item) => item.emailKey !== saved.emailKey);
        return [saved, ...rest];
      });
      setStatusMessage({
        type: 'success',
        text: `បានបើកសិទ្ធិបង់ប្រាក់ជូន ${saved.email} រួចរាល់។`,
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text:
          err instanceof Error ? err.message : 'មិនអាចបើកសិទ្ធិបានទេ។',
      });
    }
  };

  const handleToggleStudentActive = async (rec: AuthorizedUserRecord) => {
    setStatusMessage(null);
    try {
      const updated = await toggleAuthorizedUserFlags(
        rec,
        { active: !rec.active, isPaid: !rec.active ? true : rec.isPaid },
        adminEmail
      );
      setAuthorizedList((prev) =>
        prev.map((item) =>
          item.emailKey === updated.emailKey ? updated : item
        )
      );
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'មិនអាចកែប្រែស្ថានភាពបានទេ។',
      });
    }
  };

  const handleExtend30Days = async (rec: AuthorizedUserRecord) => {
    setStatusMessage(null);
    const baseMs =
      rec.expiresAt && rec.expiresAt.toMillis() > Date.now()
        ? rec.expiresAt.toMillis()
        : Date.now();
    const nextExpiry = Timestamp.fromMillis(
      baseMs + 30 * 24 * 60 * 60 * 1000
    );
    try {
      const updated = await toggleAuthorizedUserFlags(
        rec,
        { expiresAt: nextExpiry, active: true, isPaid: true },
        adminEmail
      );
      setAuthorizedList((prev) =>
        prev.map((item) =>
          item.emailKey === updated.emailKey ? updated : item
        )
      );
      setStatusMessage({
        type: 'success',
        text: `បានពន្យារសុពលភាព ៣០ ថ្ងៃជូន ${updated.email} រួចរាល់។`,
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text:
          err instanceof Error ? err.message : 'មិនអាចពន្យារសុពលភាពបានទេ។',
      });
    }
  };

  const handleDeleteAuthorized = async (emailKey: string) => {
    setStatusMessage(null);
    try {
      await deleteAuthorizedUser(emailKey);
      setAuthorizedList((prev) =>
        prev.filter((item) => item.emailKey !== emailKey)
      );
      setConfirmDeleteKey(null);
      setStatusMessage({
        type: 'success',
        text: 'បានលុបគណនីចេញពីបញ្ជីសិទ្ធិរួចរាល់។',
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text:
          err instanceof Error ? err.message : 'មិនអាចលុបគណនីបានទេ។',
      });
    }
  };

  const handleSaveProtectedLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMessage(null);
    setSavingLesson(true);
    try {
      const saved = await upsertProtectedLesson({
        lessonId: editingLessonId,
        title: lessonTitle,
        category: lessonCategory,
        gradeLabel: lessonGrade,
        summary: lessonSummary,
        content: lessonContent,
        isPublished: lessonPublished,
      });
      setProtectedLessons((prev) => {
        const rest = prev.filter((l) => l.lessonId !== saved.lessonId);
        return [saved, ...rest];
      });
      setEditingLessonId(undefined);
      setLessonTitle('');
      setLessonSummary('');
      setLessonContent('');
      setLessonPublished(true);
      onProtectedLessonsChanged();
      setStatusMessage({
        type: 'success',
        text: `បានរក្សាទុកមេរៀនការពារ «${saved.title}» ទៅក្នុង Firestore រួចរាល់។`,
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'មិនអាចរក្សាទុកមេរៀនការពារបានទេ។',
      });
    } finally {
      setSavingLesson(false);
    }
  };

  const handleEditLesson = (lesson: ProtectedLessonRecord) => {
    setEditingLessonId(lesson.lessonId);
    setLessonTitle(lesson.title);
    setLessonCategory(lesson.category);
    setLessonGrade(lesson.gradeLabel);
    setLessonSummary(lesson.summary);
    setLessonContent(lesson.content);
    setLessonPublished(lesson.isPublished);
  };

  const handleDeleteLesson = async (lessonId: string) => {
    setStatusMessage(null);
    try {
      await deleteProtectedLesson(lessonId);
      setProtectedLessons((prev) =>
        prev.filter((l) => l.lessonId !== lessonId)
      );
      setConfirmDeleteLessonId(null);
      onProtectedLessonsChanged();
      setStatusMessage({
        type: 'success',
        text: 'បានលុបមេរៀនការពារចេញពីមូលដ្ឋានទិន្នន័យរួចរាល់។',
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text:
          err instanceof Error ? err.message : 'មិនអាចលុបមេរៀនការពារបានទេ។',
      });
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMessage(null);
    setSavingSettings(true);
    try {
      await updatePublicAccessSettings(settingsForm, adminEmail);
      onAccessSettingsUpdated({
        ...settingsForm,
        updatedBy: adminEmail,
        updatedAt: null,
      });
      setStatusMessage({
        type: 'success',
        text: 'បានរក្សាទុកព័ត៌មានទំនាក់ទំនង និងការបង់ប្រាក់លើផ្ទាំងចាក់សោរួចរាល់។',
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'មិនអាចរក្សាទុកការកំណត់បានទេ។',
      });
    } finally {
      setSavingSettings(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Admin Header */}
      <section className="rounded-[22px] border border-[#DCE5EE] dark:border-slate-800 bg-white dark:bg-[#131C2B] p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-[#128ab6] dark:text-sky-300">
              <ShieldCheck className="h-4 w-4" />
              <span>ផ្ទាំងគ្រប់គ្រងសិទ្ធិ និងមាតិកាការពារ (Admin Only)</span>
            </div>
            <h2 className="text-xl font-bold text-[#06394d] dark:text-white">
              គ្រប់គ្រងសិទ្ធិសិស្សដែលបានបង់ប្រាក់ (Gmail Access Control)
            </h2>
            <p className="text-xs sm:text-sm text-[#707a90] dark:text-slate-300">
              បន្ថែម ឬកែប្រែអាសយដ្ឋាន Gmail របស់សិស្ស ពិនិត្យកាលបរិច្ឆេទផុតកំណត់ និងគ្រប់គ្រងមេរៀនការពារក្នុង Firestore។
            </p>
          </div>

          <button
            type="button"
            onClick={() => void loadAdminData()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE5EE] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800 px-3.5 py-2 text-xs font-bold text-[#06394d] dark:text-slate-100 hover:bg-[#EDF3F8] dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>ផ្ទុកទិន្នន័យឡើងវិញ</span>
          </button>
        </div>

        {/* KPI Summary Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div className="rounded-xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/75 dark:bg-emerald-950/25 p-4">
            <div className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
              សិស្សមានសិទ្ធិសកម្ម
            </div>
            <div className="mt-1 font-mono text-2xl font-bold text-emerald-950 dark:text-white tabular-nums">
              {activePaidCount} នាក់
            </div>
          </div>

          <div className="rounded-xl border border-amber-200 dark:border-amber-800/60 bg-amber-50/80 dark:bg-amber-950/25 p-4">
            <div className="text-xs font-bold text-amber-900 dark:text-amber-300">
              គណនីរង់ចាំបើកសិទ្ធិ
            </div>
            <div className="mt-1 font-mono text-2xl font-bold text-amber-950 dark:text-white tabular-nums">
              {pendingUsersCount} គណនី
            </div>
          </div>

          <div className="rounded-xl border border-sky-200 dark:border-sky-800/60 bg-sky-50/75 dark:bg-sky-950/25 p-4">
            <div className="text-xs font-bold text-[#06394d] dark:text-sky-300">
              មេរៀនការពារក្នុង Firestore
            </div>
            <div className="mt-1 font-mono text-2xl font-bold text-[#06394d] dark:text-white tabular-nums">
              {protectedLessons.length} មេរៀន
            </div>
          </div>
        </div>

        {/* Sub-tab Switcher */}
        <div className="flex flex-wrap gap-2 border-t border-[#E2EAF2] dark:border-slate-800 pt-4">
          <button
            type="button"
            onClick={() => setSubTab('authorized')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'authorized'
                ? 'bg-[#06394d] text-white dark:bg-[#128ab6]'
                : 'bg-[#F8FAFC] dark:bg-slate-800 text-[#475569] dark:text-slate-300 border border-[#DCE5EE] dark:border-slate-700'
            }`}
          >
            <UserCheck className="h-4 w-4" />
            <span>បញ្ជីសិទ្ធិ Gmail ({authorizedList.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('users')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'users'
                ? 'bg-[#06394d] text-white dark:bg-[#128ab6]'
                : 'bg-[#F8FAFC] dark:bg-slate-800 text-[#475569] dark:text-slate-300 border border-[#DCE5EE] dark:border-slate-700'
            }`}
          >
            <Users className="h-4 w-4" />
            <span>គណនីបានចូលប្រើ ({registeredUsers.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('lessons')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'lessons'
                ? 'bg-[#06394d] text-white dark:bg-[#128ab6]'
                : 'bg-[#F8FAFC] dark:bg-slate-800 text-[#475569] dark:text-slate-300 border border-[#DCE5EE] dark:border-slate-700'
            }`}
          >
            <BookLock className="h-4 w-4" />
            <span>មេរៀនការពារ ({protectedLessons.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('settings')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'settings'
                ? 'bg-[#06394d] text-white dark:bg-[#128ab6]'
                : 'bg-[#F8FAFC] dark:bg-slate-800 text-[#475569] dark:text-slate-300 border border-[#DCE5EE] dark:border-slate-700'
            }`}
          >
            <Settings className="h-4 w-4" />
            <span>កំណត់ព័ត៌មានបង់ប្រាក់</span>
          </button>
        </div>

        {statusMessage && (
          <div
            className={`rounded-xl border px-4 py-3 text-xs sm:text-sm font-semibold ${
              statusMessage.type === 'success'
                ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200'
                : 'border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 text-rose-900 dark:text-rose-200'
            }`}
          >
            {statusMessage.text}
          </div>
        )}
      </section>

      {/* TAB 1: AUTHORIZED PAID USERS */}
      {subTab === 'authorized' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Add/Edit Student Form */}
          <form
            onSubmit={handleSaveStudent}
            className="lg:col-span-5 rounded-[22px] border border-[#DCE5EE] dark:border-slate-800 bg-white dark:bg-[#131C2B] p-5 sm:p-6 shadow-xs space-y-4"
          >
            <h3 className="flex items-center gap-2 text-base font-bold text-[#06394d] dark:text-white">
              <UserPlus className="h-4.5 w-4.5 text-[#128ab6]" />
              <span>បន្ថែម ឬកែប្រែសិទ្ធិ Gmail សិស្ស</span>
            </h3>

            <div>
              <label className="block text-xs font-bold text-[#475569] dark:text-slate-300 mb-1.5">
                អាសយដ្ឋាន Gmail របស់សិស្ស *
              </label>
              <input
                type="email"
                required
                value={studentEmail}
                onChange={(e) => setStudentEmail(e.target.value)}
                placeholder="student@gmail.com"
                className="w-full rounded-xl border border-[#DCE5EE] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900 px-3.5 py-2.5 text-sm font-mono text-[#06394d] dark:text-white focus:border-[#128ab6] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#475569] dark:text-slate-300 mb-1.5">
                ឈ្មោះសិស្ស
              </label>
              <input
                type="text"
                value={studentFullName}
                onChange={(e) => setStudentFullName(e.target.value)}
                placeholder="ឧ. សុខ ចាន់ណា (ថ្នាក់ទី១២)"
                className="w-full rounded-xl border border-[#DCE5EE] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900 px-3.5 py-2.5 text-sm text-[#06394d] dark:text-white focus:border-[#128ab6] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#475569] dark:text-slate-300 mb-1.5">
                  ឈ្មោះកញ្ចប់សិក្សា
                </label>
                <input
                  type="text"
                  value={studentPlanName}
                  onChange={(e) => setStudentPlanName(e.target.value)}
                  className="w-full rounded-xl border border-[#DCE5EE] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900 px-3 py-2 text-xs sm:text-sm text-[#06394d] dark:text-white focus:border-[#128ab6] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#475569] dark:text-slate-300 mb-1.5">
                  ថ្ងៃផុតកំណត់ (ទទេ = គ្មានកំណត់)
                </label>
                <input
                  type="date"
                  value={studentExpiresDate}
                  onChange={(e) => setStudentExpiresDate(e.target.value)}
                  className="w-full rounded-xl border border-[#DCE5EE] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900 px-3 py-2 text-xs sm:text-sm font-mono text-[#06394d] dark:text-white focus:border-[#128ab6] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setStudentExpiresDate('')}
                className="rounded-lg border border-[#DCE5EE] dark:border-slate-700 px-2.5 py-1 text-[11px] font-semibold text-[#475569] dark:text-slate-300 hover:bg-[#F2F6F9] dark:hover:bg-slate-800 cursor-pointer"
              >
                គ្មានកំណត់
              </button>
              <button
                type="button"
                onClick={() => setStudentExpiresDate(addDaysDateInput(30))}
                className="rounded-lg border border-[#DCE5EE] dark:border-slate-700 px-2.5 py-1 text-[11px] font-semibold text-[#475569] dark:text-slate-300 hover:bg-[#F2F6F9] dark:hover:bg-slate-800 cursor-pointer"
              >
                +៣០ ថ្ងៃ
              </button>
              <button
                type="button"
                onClick={() => setStudentExpiresDate(addDaysDateInput(90))}
                className="rounded-lg border border-[#DCE5EE] dark:border-slate-700 px-2.5 py-1 text-[11px] font-semibold text-[#475569] dark:text-slate-300 hover:bg-[#F2F6F9] dark:hover:bg-slate-800 cursor-pointer"
              >
                +៩០ ថ្ងៃ
              </button>
              <button
                type="button"
                onClick={() => setStudentExpiresDate(addDaysDateInput(365))}
                className="rounded-lg border border-[#DCE5EE] dark:border-slate-700 px-2.5 py-1 text-[11px] font-semibold text-[#475569] dark:text-slate-300 hover:bg-[#F2F6F9] dark:hover:bg-slate-800 cursor-pointer"
              >
                +១ ឆ្នាំ
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-5 pt-1">
              <label className="inline-flex items-center gap-2 text-xs font-bold text-[#06394d] dark:text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={studentIsPaid}
                  onChange={(e) => setStudentIsPaid(e.target.checked)}
                  className="h-4 w-4 rounded accent-[#128ab6]"
                />
                <span>បានបង់ប្រាក់រួច (isPaid)</span>
              </label>

              <label className="inline-flex items-center gap-2 text-xs font-bold text-[#06394d] dark:text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={studentActive}
                  onChange={(e) => setStudentActive(e.target.checked)}
                  className="h-4 w-4 rounded accent-emerald-600"
                />
                <span>សកម្ម (active)</span>
              </label>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#475569] dark:text-slate-300 mb-1.5">
                កំណត់ចំណាំ (ឧ. ABA / វិក្កយបត្រ)
              </label>
              <input
                type="text"
                value={studentNote}
                onChange={(e) => setStudentNote(e.target.value)}
                placeholder="ឧ. បង់តាម ABA ថ្ងៃនេះ"
                className="w-full rounded-xl border border-[#DCE5EE] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900 px-3.5 py-2 text-xs sm:text-sm text-[#06394d] dark:text-white focus:border-[#128ab6] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={savingStudent}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#06394d] hover:bg-[#094e69] disabled:opacity-60 text-white dark:bg-[#128ab6] dark:hover:bg-[#169ece] px-4 py-3 text-xs sm:text-sm font-bold transition-colors cursor-pointer"
            >
              <Save className="h-4 w-4" />
              <span>
                {savingStudent
                  ? 'កំពុងរក្សាទុក...'
                  : 'រក្សាទុក និងបើកសិទ្ធិសិស្ស'}
              </span>
            </button>
          </form>

          {/* Authorized List */}
          <div className="lg:col-span-7 rounded-[22px] border border-[#DCE5EE] dark:border-slate-800 bg-white dark:bg-[#131C2B] p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-base font-bold text-[#06394d] dark:text-white">
                បញ្ជី Gmail ដែលបានកំណត់សិទ្ធិ ({filteredAuthorized.length})
              </h3>
              <div className="relative w-full sm:w-64">
                <Search className="h-4 w-4 text-[#707a90] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="ស្វែងរក Gmail ឬឈ្មោះ..."
                  className="w-full rounded-xl border border-[#DCE5EE] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900 pl-9 pr-3 py-2 text-xs text-[#06394d] dark:text-white focus:border-[#128ab6] focus:outline-none"
                />
              </div>
            </div>

            {filteredAuthorized.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#DCE5EE] dark:border-slate-700 p-8 text-center text-sm text-[#707a90] dark:text-slate-400">
                មិនទាន់មានគណនីសិស្សក្នុងបញ្ជីទេ — សូមបន្ថែម Gmail នៅទម្រង់ខាងឆ្វេង។
              </div>
            ) : (
              <div className="space-y-3">
                {filteredAuthorized.map((rec) => {
                  const isExpired =
                    rec.expiresAt !== null &&
                    rec.expiresAt.toMillis() <= Date.now();
                  const isEntitled = rec.isPaid && rec.active && !isExpired;
                  return (
                    <article
                      key={rec.emailKey}
                      className="rounded-xl border border-[#E2EAF2] dark:border-slate-700/80 bg-[#F8FAFC]/80 dark:bg-slate-900/60 p-4 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-sm font-bold text-[#06394d] dark:text-white break-all">
                              {rec.email}
                            </span>
                            <span
                              className={`text-[11px] font-bold ${
                                isEntitled
                                  ? 'text-emerald-700 dark:text-emerald-300'
                                  : 'text-rose-700 dark:text-rose-300'
                              }`}
                            >
                              {isEntitled
                                ? '• សកម្ម (បង់ប្រាក់រួច)'
                                : isExpired
                                ? '• ផុតកំណត់'
                                : !rec.active
                                ? '• បានផ្អាក'
                                : '• មិនទាន់បង់ប្រាក់'}
                            </span>
                          </div>
                          <div className="mt-0.5 text-xs text-[#475569] dark:text-slate-300">
                            {rec.fullName || 'មិនទាន់ដាក់ឈ្មោះ'} · {rec.planName} · ផុតកំណត់៖{' '}
                            <span className="font-semibold">
                              {formatKhmerDate(rec.expiresAt)}
                            </span>
                          </div>
                          {rec.note && (
                            <div className="mt-1 text-xs text-[#707a90] dark:text-slate-400">
                              កំណត់ចំណាំ៖ {rec.note}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => void handleToggleStudentActive(rec)}
                          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition-colors cursor-pointer ${
                            rec.active
                              ? 'border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 text-amber-900 dark:text-amber-300'
                              : 'bg-emerald-600 text-white hover:bg-emerald-700'
                          }`}
                        >
                          {rec.active ? (
                            <>
                              <Lock className="h-3 w-3" />
                              ផ្អាកសិទ្ធិ
                            </>
                          ) : (
                            <>
                              <Unlock className="h-3 w-3" />
                              បើកសិទ្ធិ
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => void handleExtend30Days(rec)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#DCE5EE] dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-[11px] font-bold text-[#06394d] dark:text-slate-200 hover:bg-[#EDF3F8] dark:hover:bg-slate-700 cursor-pointer"
                        >
                          <CalendarPlus className="h-3 w-3 text-[#128ab6]" />
                          ពន្យារ +៣០ ថ្ងៃ
                        </button>

                        <button
                          type="button"
                          onClick={() => handlePopulateStudentEdit(rec)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#DCE5EE] dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-[11px] font-bold text-[#06394d] dark:text-slate-200 hover:bg-[#EDF3F8] dark:hover:bg-slate-700 cursor-pointer"
                        >
                          <Edit3 className="h-3 w-3" />
                          កែសម្រួល
                        </button>

                        {confirmDeleteKey === rec.emailKey ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                void handleDeleteAuthorized(rec.emailKey)
                              }
                              className="rounded-lg bg-rose-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-rose-700 cursor-pointer"
                            >
                              បញ្ជាក់លុប
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteKey(null)}
                              className="rounded-lg border border-[#DCE5EE] dark:border-slate-700 px-2 py-1.5 text-[11px] font-semibold text-stone-600 dark:text-slate-300 cursor-pointer"
                            >
                              ទេ
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteKey(rec.emailKey)}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 dark:border-rose-800/70 bg-rose-50/70 dark:bg-rose-950/30 px-2.5 py-1.5 text-[11px] font-bold text-rose-700 dark:text-rose-300 hover:bg-rose-100 cursor-pointer"
                          >
                            <Trash2 className="h-3 w-3" />
                            លុប
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: REGISTERED USERS */}
      {subTab === 'users' && (
        <section className="rounded-[22px] border border-[#DCE5EE] dark:border-slate-800 bg-white dark:bg-[#131C2B] p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-[#06394d] dark:text-white">
                គណនី Google ដែលបានចូលប្រើប្រព័ន្ធ ({filteredRegisteredUsers.length})
              </h3>
              <p className="text-xs text-[#707a90] dark:text-slate-400">
                អ្នកអាចចុច «អនុញ្ញាតសិទ្ធិ» ដោយផ្ទាល់លើគណនីសិស្សដែលបាន Login ចូលមករង់ចាំ។
              </p>
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="h-4 w-4 text-[#707a90] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="ស្វែងរកឈ្មោះ ឬ Gmail..."
                className="w-full rounded-xl border border-[#DCE5EE] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900 pl-9 pr-3 py-2 text-xs text-[#06394d] dark:text-white focus:border-[#128ab6] focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-3">
            {filteredRegisteredUsers.map((u) => {
              const authRec = authorizedEmailKeySet.get(
                normalizeEmailKey(u.email)
              );
              const now = Date.now();
              const isEntitled =
                u.role === 'admin' ||
                Boolean(
                  authRec &&
                    authRec.isPaid &&
                    authRec.active &&
                    (!authRec.expiresAt || authRec.expiresAt.toMillis() > now)
                );

              return (
                <div
                  key={u.uid}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2EAF2] dark:border-slate-700/80 bg-[#F8FAFC]/80 dark:bg-slate-900/60 p-4"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {u.photoURL ? (
                      <img
                        src={u.photoURL}
                        alt={u.displayName}
                        referrerPolicy="no-referrer"
                        className="h-10 w-10 rounded-xl object-cover shrink-0"
                      />
                    ) : (
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#06394d] text-white text-xs font-bold">
                        {(u.email[0] || 'U').toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#06394d] dark:text-white truncate">
                        {u.displayName || 'សិស្ស'}
                        {u.role === 'admin' && (
                          <span className="ml-2 text-xs font-bold text-[#128ab6] dark:text-sky-300">
                            (Admin)
                          </span>
                        )}
                      </div>
                      <div className="text-xs font-mono text-[#707a90] dark:text-slate-400 truncate">
                        {u.email}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {isEntitled ? (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                        <Check className="h-4 w-4" />
                        មានសិទ្ធិរួចរាល់
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => void handleQuickApproveRegisteredUser(u)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white transition-colors cursor-pointer"
                      >
                        <UserPlus className="h-3.5 w-3.5" />
                        <span>អនុញ្ញាតសិទ្ធិ (១ ឆ្នាំ)</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* TAB 3: PROTECTED LESSONS IN FIRESTORE */}
      {subTab === 'lessons' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleSaveProtectedLesson}
            className="lg:col-span-6 rounded-[22px] border border-[#DCE5EE] dark:border-slate-800 bg-white dark:bg-[#131C2B] p-5 sm:p-6 shadow-xs space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 text-base font-bold text-[#06394d] dark:text-white">
                <Plus className="h-4.5 w-4.5 text-[#128ab6]" />
                <span>
                  {editingLessonId
                    ? 'កែសម្រួលមេរៀនការពារ'
                    : 'បង្កើតមេរៀនការពារថ្មីក្នុង Firestore'}
                </span>
              </h3>
              {editingLessonId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingLessonId(undefined);
                    setLessonTitle('');
                    setLessonSummary('');
                    setLessonContent('');
                  }}
                  className="text-xs font-bold text-[#128ab6] hover:underline cursor-pointer"
                >
                  បង្កើតថ្មីវិញ
                </button>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-[#475569] dark:text-slate-300 mb-1.5">
                ចំណងជើងមេរៀន *
              </label>
              <input
                type="text"
                required
                value={lessonTitle}
                onChange={(e) => setLessonTitle(e.target.value)}
                placeholder="ឧ. វិធីសាស្ត្រតែងសេចក្តីប្រធានពិភាក្សាសម្រាប់ប្រឡងបាក់ឌុប"
                className="w-full rounded-xl border border-[#DCE5EE] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900 px-3.5 py-2.5 text-sm text-[#06394d] dark:text-white focus:border-[#128ab6] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#475569] dark:text-slate-300 mb-1.5">
                  ប្រភេទមេរៀន
                </label>
                <select
                  value={lessonCategory}
                  onChange={(e) =>
                    setLessonCategory(e.target.value as ProtectedLessonCategory)
                  }
                  className="w-full rounded-xl border border-[#DCE5EE] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900 px-3 py-2 text-xs sm:text-sm text-[#06394d] dark:text-white"
                >
                  {PROTECTED_LESSON_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#475569] dark:text-slate-300 mb-1.5">
                  កម្រិតថ្នាក់ *
                </label>
                <input
                  type="text"
                  required
                  value={lessonGrade}
                  onChange={(e) => setLessonGrade(e.target.value)}
                  placeholder="ឧ. ថ្នាក់ទី ១២"
                  className="w-full rounded-xl border border-[#DCE5EE] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900 px-3 py-2 text-xs sm:text-sm text-[#06394d] dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#475569] dark:text-slate-300 mb-1.5">
                សេចក្តីសង្ខេបខ្លី
              </label>
              <input
                type="text"
                value={lessonSummary}
                onChange={(e) => setLessonSummary(e.target.value)}
                placeholder="គោលបំណង និងចំណុចសំខាន់នៃឯកសារនេះ..."
                className="w-full rounded-xl border border-[#DCE5EE] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900 px-3.5 py-2 text-xs sm:text-sm text-[#06394d] dark:text-white focus:border-[#128ab6] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#475569] dark:text-slate-300 mb-1.5">
                ខ្លឹមសារអត្ថបទពេញលេញ (ទម្រង់សៀវភៅបន្ទាត់) *
              </label>
              <textarea
                rows={7}
                required
                value={lessonContent}
                onChange={(e) => setLessonContent(e.target.value)}
                placeholder="សរសេរខ្លឹមសារមេរៀន គំរូតែងសេចក្តី ឬអត្ថបទសរសេរតាមអានសម្រាប់សិស្សមានសិទ្ធិ..."
                className="khmer-notebook-textarea w-full rounded-xl border border-[#DFD2BE] dark:border-slate-700 bg-[#FFFCF5] dark:bg-slate-900 px-4 py-3 text-sm text-stone-900 dark:text-white focus:border-[#128ab6] focus:outline-none"
              />
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-bold text-[#06394d] dark:text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={lessonPublished}
                onChange={(e) => setLessonPublished(e.target.checked)}
                className="h-4 w-4 rounded accent-[#128ab6]"
              />
              <span>ផ្សាយជូនសិស្សដែលបានបង់ប្រាក់អាន (isPublished)</span>
            </label>

            <button
              type="submit"
              disabled={savingLesson}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#06394d] hover:bg-[#094e69] disabled:opacity-60 text-white dark:bg-[#128ab6] dark:hover:bg-[#169ece] px-4 py-3 text-xs sm:text-sm font-bold transition-colors cursor-pointer"
            >
              <Save className="h-4 w-4" />
              <span>
                {savingLesson
                  ? 'កំពុងរក្សាទុក...'
                  : 'រក្សាទុកមេរៀនទៅ Firestore'}
              </span>
            </button>
          </form>

          <div className="lg:col-span-6 rounded-[22px] border border-[#DCE5EE] dark:border-slate-800 bg-white dark:bg-[#131C2B] p-5 sm:p-6 shadow-xs space-y-4">
            <h3 className="flex items-center gap-2 text-base font-bold text-[#06394d] dark:text-white">
              <FileText className="h-4.5 w-4.5 text-[#128ab6]" />
              <span>មេរៀនការពារក្នុងមូលដ្ឋានទិន្នន័យ ({protectedLessons.length})</span>
            </h3>

            {protectedLessons.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#DCE5EE] dark:border-slate-700 p-8 text-center text-sm text-[#707a90] dark:text-slate-400">
                មិនទាន់មានមេរៀនការពារបន្ថែមក្នុង Firestore ទេ។ មេរៀនដែលបន្ថែមនៅទីនេះអាចអានបានតែសិស្សដែលបានបង់ប្រាក់ប៉ុណ្ណោះ។
              </div>
            ) : (
              <div className="space-y-3">
                {protectedLessons.map((lesson) => (
                  <article
                    key={lesson.lessonId}
                    className="rounded-xl border border-[#E2EAF2] dark:border-slate-700/80 bg-[#FFFCF5] dark:bg-slate-900/60 p-4 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-[11px] font-bold text-[#128ab6] dark:text-sky-300">
                          {lesson.category} · {lesson.gradeLabel} ·{' '}
                          <span
                            className={
                              lesson.isPublished
                                ? 'text-emerald-700 dark:text-emerald-300'
                                : 'text-amber-700 dark:text-amber-300'
                            }
                          >
                            {lesson.isPublished ? 'កំពុងផ្សាយ' : 'ព្រាងទុក'}
                          </span>
                        </div>
                        <h4 className="mt-0.5 text-sm font-bold text-stone-900 dark:text-white">
                          {lesson.title}
                        </h4>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleEditLesson(lesson)}
                          className="rounded-lg border border-[#DCE5EE] dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1 text-[11px] font-bold text-[#06394d] dark:text-slate-200 cursor-pointer"
                        >
                          កែ
                        </button>
                        {confirmDeleteLessonId === lesson.lessonId ? (
                          <button
                            type="button"
                            onClick={() =>
                              void handleDeleteLesson(lesson.lessonId)
                            }
                            className="rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white cursor-pointer"
                          >
                            បញ្ជាក់លុប
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmDeleteLessonId(lesson.lessonId)
                            }
                            className="rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 px-2.5 py-1 text-[11px] font-bold text-rose-700 dark:text-rose-300 cursor-pointer"
                          >
                            លុប
                          </button>
                        )}
                      </div>
                    </div>

                    {lesson.summary && (
                      <p className="text-xs text-stone-600 dark:text-slate-300">
                        {lesson.summary}
                      </p>
                    )}

                    <div className="khmer-notebook-paper whitespace-pre-line rounded-lg border border-[#EFE6D6] dark:border-slate-800 bg-white/80 dark:bg-slate-950/50 p-3 text-xs sm:text-sm text-stone-800 dark:text-slate-200 max-h-48 overflow-y-auto">
                      {lesson.content}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: PAYWALL CONTACT & PAYMENT SETTINGS */}
      {subTab === 'settings' && (
        <form
          onSubmit={handleSaveSettings}
          className="rounded-[22px] border border-[#DCE5EE] dark:border-slate-800 bg-white dark:bg-[#131C2B] p-5 sm:p-6 shadow-xs space-y-4 max-w-3xl"
        >
          <div>
            <h3 className="text-base font-bold text-[#06394d] dark:text-white">
              កែសម្រួលព័ត៌មានទំនាក់ទំនង និងការបង់ប្រាក់លើផ្ទាំងចាក់សោ
            </h3>
            <p className="text-xs text-[#707a90] dark:text-slate-400">
              ព័ត៌មាននេះនឹងបង្ហាញជូនអ្នកប្រើប្រាស់ដែលមិនទាន់បានបើកសិទ្ធិ នៅពេលពួកគេបើកកម្មវិធី។
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#475569] dark:text-slate-300 mb-1.5">
                ឈ្មោះបណ្ណាល័យ / សាលា
              </label>
              <input
                type="text"
                value={settingsForm.schoolTitle}
                onChange={(e) =>
                  setSettingsForm((s) => ({ ...s, schoolTitle: e.target.value }))
                }
                className="w-full rounded-xl border border-[#DCE5EE] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900 px-3.5 py-2.5 text-sm text-[#06394d] dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#475569] dark:text-slate-300 mb-1.5">
                ឈ្មោះគ្រូទទួលបន្ទុក
              </label>
              <input
                type="text"
                value={settingsForm.teacherName}
                onChange={(e) =>
                  setSettingsForm((s) => ({ ...s, teacherName: e.target.value }))
                }
                className="w-full rounded-xl border border-[#DCE5EE] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900 px-3.5 py-2.5 text-sm text-[#06394d] dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#475569] dark:text-slate-300 mb-1.5">
                អ៊ីមែលទំនាក់ទំនង
              </label>
              <input
                type="email"
                value={settingsForm.contactEmail}
                onChange={(e) =>
                  setSettingsForm((s) => ({
                    ...s,
                    contactEmail: e.target.value,
                  }))
                }
                className="w-full rounded-xl border border-[#DCE5EE] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900 px-3.5 py-2.5 text-sm font-mono text-[#06394d] dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#475569] dark:text-slate-300 mb-1.5">
                Telegram
              </label>
              <input
                type="text"
                value={settingsForm.telegramHandle}
                onChange={(e) =>
                  setSettingsForm((s) => ({
                    ...s,
                    telegramHandle: e.target.value,
                  }))
                }
                className="w-full rounded-xl border border-[#DCE5EE] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900 px-3.5 py-2.5 text-sm text-[#06394d] dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#475569] dark:text-slate-300 mb-1.5">
                លេខទូរស័ព្ទ
              </label>
              <input
                type="text"
                value={settingsForm.phoneNumber}
                onChange={(e) =>
                  setSettingsForm((s) => ({ ...s, phoneNumber: e.target.value }))
                }
                className="w-full rounded-xl border border-[#DCE5EE] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900 px-3.5 py-2.5 text-sm text-[#06394d] dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#475569] dark:text-slate-300 mb-1.5">
                ព័ត៌មានតម្លៃសិក្សា
              </label>
              <input
                type="text"
                value={settingsForm.priceNote}
                onChange={(e) =>
                  setSettingsForm((s) => ({ ...s, priceNote: e.target.value }))
                }
                className="w-full rounded-xl border border-[#DCE5EE] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900 px-3.5 py-2.5 text-sm text-[#06394d] dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#475569] dark:text-slate-300 mb-1.5">
              សេចក្តីណែនាំអំពីការបង់ប្រាក់ និងបើកសិទ្ធិ
            </label>
            <textarea
              rows={5}
              value={settingsForm.paymentInstructions}
              onChange={(e) =>
                setSettingsForm((s) => ({
                  ...s,
                  paymentInstructions: e.target.value,
                }))
              }
              className="khmer-notebook-textarea w-full rounded-xl border border-[#DFD2BE] dark:border-slate-700 bg-[#FFFCF5] dark:bg-slate-900 px-4 py-3 text-sm text-stone-900 dark:text-white"
            />
          </div>

          <button
            type="submit"
            disabled={savingSettings}
            className="inline-flex items-center gap-2 rounded-xl bg-[#06394d] hover:bg-[#094e69] disabled:opacity-60 text-white dark:bg-[#128ab6] dark:hover:bg-[#169ece] px-5 py-3 text-xs sm:text-sm font-bold transition-colors cursor-pointer"
          >
            <Save className="h-4 w-4" />
            <span>
              {savingSettings ? 'កំពុងរក្សាទុក...' : 'រក្សាទុកការកំណត់'}
            </span>
          </button>
        </form>
      )}
    </div>
  );
}
