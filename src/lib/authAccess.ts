import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';

export const BOOTSTRAP_ADMIN_EMAIL = 'teachersarath3@gmail.com';

export interface UserProfileRecord {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
  role: 'user' | 'admin';
  isPaid: boolean;
  active: boolean;
  planName: string;
  expiresAt: Timestamp | null;
  lastLoginAt: Timestamp | null;
  createdAt: Timestamp | null;
}

export interface AuthorizedUserRecord {
  emailKey: string;
  email: string;
  fullName: string;
  isPaid: boolean;
  active: boolean;
  planName: string;
  expiresAt: Timestamp | null;
  note: string;
  updatedBy: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface PublicAccessSettings {
  schoolTitle: string;
  teacherName: string;
  contactEmail: string;
  telegramHandle: string;
  phoneNumber: string;
  priceNote: string;
  paymentInstructions: string;
  updatedBy: string;
  updatedAt: Timestamp | null;
}

export type ProtectedLessonCategory =
  | 'សៀវភៅ'
  | 'តែងសេចក្តី'
  | 'សរសេរតាមអាន'
  | 'អក្សរសិល្ប៍'
  | 'វិញ្ញាសា';

export const PROTECTED_LESSON_CATEGORIES: ProtectedLessonCategory[] = [
  'សៀវភៅ',
  'តែងសេចក្តី',
  'សរសេរតាមអាន',
  'អក្សរសិល្ប៍',
  'វិញ្ញាសា',
];

export interface ProtectedLessonRecord {
  lessonId: string;
  title: string;
  category: ProtectedLessonCategory;
  gradeLabel: string;
  summary: string;
  content: string;
  isPublished: boolean;
  authorUid: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export type AccessDeniedReason =
  | 'unauthenticated'
  | 'unverified'
  | 'unpaid'
  | 'inactive'
  | 'expired';

export interface AccessVerificationResult {
  hasAccess: boolean;
  isAdmin: boolean;
  reason: 'active' | 'admin' | AccessDeniedReason;
  email: string;
  emailKey: string;
  userProfile: UserProfileRecord | null;
  authorizedRecord: AuthorizedUserRecord | null;
  expiresAt: Date | null;
  planName: string;
}

export const DEFAULT_ACCESS_SETTINGS: PublicAccessSettings = {
  schoolTitle: 'បណ្ណាល័យអក្សរសាស្ត្រខ្មែរ',
  teacherName: 'លោកគ្រូ សារ៉ាត់ (Teacher Sarath)',
  contactEmail: BOOTSTRAP_ADMIN_EMAIL,
  telegramHandle: '@teachersarath',
  phoneNumber: 'សូមទាក់ទងតាម Email ឬ Telegram',
  priceNote: 'កញ្ចប់សិក្សាពេញមួយឆ្នាំសិក្សា — បើកសិទ្ធិប្រើប្រាស់គ្រប់មេរៀន និងវិញ្ញាសាទាំងអស់',
  paymentInstructions:
    'ដើម្បីចូលអាន និងប្រើប្រាស់សៀវភៅ តែងសេចក្តី សរសេរតាមអាន និងវិញ្ញាសាទាំងអស់ សូមទាក់ទងគ្រូបង្រៀនដើម្បីបង់ថ្លៃសិក្សា រួចផ្ញើអាសយដ្ឋាន Gmail របស់អ្នកមកកាន់គ្រូ ដើម្បីបើកសិទ្ធិចូលប្រើប្រាស់ភ្លាមៗ។',
  updatedBy: BOOTSTRAP_ADMIN_EMAIL,
  updatedAt: null,
};

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export function normalizeEmailKey(email: string): string {
  return email
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '_')
    .slice(0, 160);
}

export function isValidEmailFormat(email: string): boolean {
  const trimmed = email.trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed) && trimmed.length <= 160;
}

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

export function subscribeAuthState(
  callback: (user: User | null) => void
): () => void {
  return onAuthStateChanged(auth, callback);
}

export function isRecordEntitled(
  record: { isPaid?: boolean; active?: boolean; expiresAt?: Timestamp | null } | null | undefined,
  nowMs = Date.now()
): { valid: boolean; reason: 'active' | 'unpaid' | 'inactive' | 'expired' } {
  if (!record) {
    return { valid: false, reason: 'unpaid' };
  }
  if (record.isPaid !== true) {
    return { valid: false, reason: 'unpaid' };
  }
  if (record.active !== true) {
    return { valid: false, reason: 'inactive' };
  }
  if (record.expiresAt && record.expiresAt.toMillis() <= nowMs) {
    return { valid: false, reason: 'expired' };
  }
  return { valid: true, reason: 'active' };
}

async function checkIsAdminUser(user: User): Promise<boolean> {
  if (!user.emailVerified || !user.email) return false;
  if (user.email.trim().toLowerCase() === BOOTSTRAP_ADMIN_EMAIL) {
    return true;
  }
  const adminPath = `admins/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function syncUserProfileOnSignIn(
  user: User,
  isAdminUser: boolean
): Promise<UserProfileRecord | null> {
  if (!user.emailVerified || !user.email) return null;
  const emailLower = user.email.trim().toLowerCase();
  const displayName = (user.displayName ?? emailLower.split('@')[0] ?? 'សិស្ស').slice(0, 120);
  const photoURL = (user.photoURL ?? '').slice(0, 500);
  const userRef = doc(db, 'users', user.uid);
  const path = `users/${user.uid}`;

  try {
    const existingSnap = await getDoc(userRef);
    if (!existingSnap.exists()) {
      const payload = isAdminUser
        ? {
            uid: user.uid,
            email: emailLower,
            displayName,
            photoURL,
            role: 'admin' as const,
            isPaid: true,
            active: true,
            planName: 'គ្រប់គ្រងប្រព័ន្ធ (Admin)',
            expiresAt: null,
            lastLoginAt: serverTimestamp(),
            createdAt: serverTimestamp(),
          }
        : {
            uid: user.uid,
            email: emailLower,
            displayName,
            photoURL,
            role: 'user' as const,
            isPaid: false,
            active: false,
            planName: 'មិនទាន់បើកសិទ្ធិ',
            expiresAt: null,
            lastLoginAt: serverTimestamp(),
            createdAt: serverTimestamp(),
          };
      await setDoc(userRef, payload);
      const freshSnap = await getDoc(userRef);
      return freshSnap.exists() ? (freshSnap.data() as UserProfileRecord) : null;
    }

    const existing = existingSnap.data() as UserProfileRecord;
    if (
      existing.displayName !== displayName ||
      existing.photoURL !== photoURL
    ) {
      await updateDoc(userRef, {
        displayName,
        photoURL,
        lastLoginAt: serverTimestamp(),
      });
    } else {
      await updateDoc(userRef, {
        displayName: existing.displayName,
        photoURL: existing.photoURL,
        lastLoginAt: serverTimestamp(),
      });
    }
    const updatedSnap = await getDoc(userRef);
    return updatedSnap.exists()
      ? (updatedSnap.data() as UserProfileRecord)
      : existing;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function verifyUserAccess(
  user: User | null
): Promise<AccessVerificationResult> {
  if (!user) {
    return {
      hasAccess: false,
      isAdmin: false,
      reason: 'unauthenticated',
      email: '',
      emailKey: '',
      userProfile: null,
      authorizedRecord: null,
      expiresAt: null,
      planName: '',
    };
  }

  const email = (user.email ?? '').trim().toLowerCase();
  const emailKey = email ? normalizeEmailKey(email) : '';

  if (!user.emailVerified || !email || !emailKey) {
    return {
      hasAccess: false,
      isAdmin: false,
      reason: 'unverified',
      email,
      emailKey,
      userProfile: null,
      authorizedRecord: null,
      expiresAt: null,
      planName: '',
    };
  }

  const isAdmin = await checkIsAdminUser(user);
  const userProfile = await syncUserProfileOnSignIn(user, isAdmin);

  let authorizedRecord: AuthorizedUserRecord | null = null;
  if (emailKey.length >= 3) {
    const authPath = `authorized_users/${emailKey}`;
    try {
      const authSnap = await getDoc(doc(db, 'authorized_users', emailKey));
      if (authSnap.exists()) {
        authorizedRecord = authSnap.data() as AuthorizedUserRecord;
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, authPath);
    }
  }

  if (isAdmin) {
    return {
      hasAccess: true,
      isAdmin: true,
      reason: 'admin',
      email,
      emailKey,
      userProfile,
      authorizedRecord,
      expiresAt: null,
      planName: 'គ្រប់គ្រងប្រព័ន្ធ (Admin)',
    };
  }

  const authCheck = isRecordEntitled(authorizedRecord);
  if (authCheck.valid) {
    return {
      hasAccess: true,
      isAdmin: false,
      reason: 'active',
      email,
      emailKey,
      userProfile,
      authorizedRecord,
      expiresAt: authorizedRecord?.expiresAt
        ? authorizedRecord.expiresAt.toDate()
        : null,
      planName: authorizedRecord?.planName || 'សិស្សមានសិទ្ធិពេញលេញ',
    };
  }

  const profileCheck = isRecordEntitled(userProfile);
  if (profileCheck.valid) {
    return {
      hasAccess: true,
      isAdmin: false,
      reason: 'active',
      email,
      emailKey,
      userProfile,
      authorizedRecord,
      expiresAt: userProfile?.expiresAt ? userProfile.expiresAt.toDate() : null,
      planName: userProfile?.planName || 'សិស្សមានសិទ្ធិពេញលេញ',
    };
  }

  const resolvedReason =
    authorizedRecord
      ? authCheck.reason
      : userProfile?.isPaid || userProfile?.active
      ? profileCheck.reason
      : 'unpaid';

  return {
    hasAccess: false,
    isAdmin: false,
    reason: resolvedReason === 'active' ? 'unpaid' : resolvedReason,
    email,
    emailKey,
    userProfile,
    authorizedRecord,
    expiresAt:
      authorizedRecord?.expiresAt?.toDate() ??
      userProfile?.expiresAt?.toDate() ??
      null,
    planName:
      authorizedRecord?.planName ||
      userProfile?.planName ||
      'មិនទាន់បើកសិទ្ធិ',
  };
}

export async function fetchPublicAccessSettings(): Promise<PublicAccessSettings> {
  try {
    const snap = await getDoc(doc(db, 'settings', 'accessInfo'));
    if (!snap.exists()) {
      return DEFAULT_ACCESS_SETTINGS;
    }
    const data = snap.data() as Partial<PublicAccessSettings>;
    return {
      schoolTitle: data.schoolTitle || DEFAULT_ACCESS_SETTINGS.schoolTitle,
      teacherName: data.teacherName || DEFAULT_ACCESS_SETTINGS.teacherName,
      contactEmail: data.contactEmail || DEFAULT_ACCESS_SETTINGS.contactEmail,
      telegramHandle:
        data.telegramHandle || DEFAULT_ACCESS_SETTINGS.telegramHandle,
      phoneNumber: data.phoneNumber || DEFAULT_ACCESS_SETTINGS.phoneNumber,
      priceNote: data.priceNote || DEFAULT_ACCESS_SETTINGS.priceNote,
      paymentInstructions:
        data.paymentInstructions || DEFAULT_ACCESS_SETTINGS.paymentInstructions,
      updatedBy: data.updatedBy || DEFAULT_ACCESS_SETTINGS.updatedBy,
      updatedAt: data.updatedAt ?? null,
    };
  } catch {
    return DEFAULT_ACCESS_SETTINGS;
  }
}

export async function updatePublicAccessSettings(
  settings: Omit<PublicAccessSettings, 'updatedAt' | 'updatedBy'>,
  adminEmail: string
): Promise<void> {
  const path = 'settings/accessInfo';
  const ref = doc(db, 'settings', 'accessInfo');
  const payload = {
    schoolTitle: settings.schoolTitle.trim().slice(0, 140),
    teacherName: settings.teacherName.trim().slice(0, 120),
    contactEmail: settings.contactEmail.trim().slice(0, 160),
    telegramHandle: settings.telegramHandle.trim().slice(0, 100),
    phoneNumber: settings.phoneNumber.trim().slice(0, 60),
    priceNote: settings.priceNote.trim().slice(0, 200),
    paymentInstructions: settings.paymentInstructions.trim().slice(0, 1500),
    updatedBy: adminEmail.trim().toLowerCase().slice(0, 160),
    updatedAt: serverTimestamp(),
  };

  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ================================
// ADMIN REGISTRY MANAGEMENT
// ================================
export async function listAuthorizedUsers(): Promise<AuthorizedUserRecord[]> {
  try {
    const q = query(collection(db, 'authorized_users'), limit(300));
    const snap = await getDocs(q);
    const items: AuthorizedUserRecord[] = [];
    snap.forEach((d) => {
      items.push(d.data() as AuthorizedUserRecord);
    });
    return items.sort((a, b) => {
      const aMs = a.updatedAt?.toMillis() ?? 0;
      const bMs = b.updatedAt?.toMillis() ?? 0;
      return bMs - aMs;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'authorized_users');
  }
}

export interface UpsertAuthorizedUserInput {
  email: string;
  fullName: string;
  isPaid: boolean;
  active: boolean;
  planName: string;
  expiresAtDate: string; // YYYY-MM-DD or empty string for no expiry
  note: string;
}

export async function upsertAuthorizedUser(
  input: UpsertAuthorizedUserInput,
  adminEmail: string
): Promise<AuthorizedUserRecord> {
  const emailLower = input.email.trim().toLowerCase().slice(0, 160);
  if (!isValidEmailFormat(emailLower)) {
    throw new Error('អាសយដ្ឋាន Gmail មិនត្រឹមត្រូវទេ។');
  }
  const emailKey = normalizeEmailKey(emailLower);
  if (emailKey.length < 3 || !/^[a-z0-9_-]+$/.test(emailKey)) {
    throw new Error('មិនអាចបង្កើតលេខសម្គាល់ Gmail នេះបានទេ។');
  }

  let expiresAt: Timestamp | null = null;
  if (input.expiresAtDate.trim()) {
    const parsed = new Date(`${input.expiresAtDate.trim()}T23:59:59`);
    if (!Number.isNaN(parsed.getTime())) {
      expiresAt = Timestamp.fromDate(parsed);
    }
  }

  const ref = doc(db, 'authorized_users', emailKey);
  const path = `authorized_users/${emailKey}`;

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        emailKey,
        email: emailLower,
        fullName: input.fullName.trim().slice(0, 120),
        isPaid: input.isPaid,
        active: input.active,
        planName: (input.planName.trim() || 'កញ្ចប់សិក្សាពេញលេញ').slice(0, 80),
        expiresAt,
        note: input.note.trim().slice(0, 500),
        updatedBy: adminEmail.trim().toLowerCase().slice(0, 160),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        fullName: input.fullName.trim().slice(0, 120),
        isPaid: input.isPaid,
        active: input.active,
        planName: (input.planName.trim() || 'កញ្ចប់សិក្សាពេញលេញ').slice(0, 80),
        expiresAt,
        note: input.note.trim().slice(0, 500),
        updatedBy: adminEmail.trim().toLowerCase().slice(0, 160),
        updatedAt: serverTimestamp(),
      });
    }
    const fresh = await getDoc(ref);
    return fresh.data() as AuthorizedUserRecord;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function toggleAuthorizedUserFlags(
  record: AuthorizedUserRecord,
  patch: { isPaid?: boolean; active?: boolean; expiresAt?: Timestamp | null },
  adminEmail: string
): Promise<AuthorizedUserRecord> {
  const path = `authorized_users/${record.emailKey}`;
  const ref = doc(db, 'authorized_users', record.emailKey);
  try {
    await updateDoc(ref, {
      fullName: record.fullName,
      isPaid: patch.isPaid ?? record.isPaid,
      active: patch.active ?? record.active,
      planName: record.planName,
      expiresAt:
        patch.expiresAt !== undefined ? patch.expiresAt : record.expiresAt,
      note: record.note,
      updatedBy: adminEmail.trim().toLowerCase().slice(0, 160),
      updatedAt: serverTimestamp(),
    });
    const fresh = await getDoc(ref);
    return fresh.data() as AuthorizedUserRecord;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteAuthorizedUser(emailKey: string): Promise<void> {
  const path = `authorized_users/${emailKey}`;
  try {
    await deleteDoc(doc(db, 'authorized_users', emailKey));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function listRegisteredUsers(): Promise<UserProfileRecord[]> {
  try {
    const q = query(collection(db, 'users'), limit(200));
    const snap = await getDocs(q);
    const items: UserProfileRecord[] = [];
    snap.forEach((d) => {
      items.push(d.data() as UserProfileRecord);
    });
    return items.sort((a, b) => {
      const aMs = a.lastLoginAt?.toMillis() ?? 0;
      const bMs = b.lastLoginAt?.toMillis() ?? 0;
      return bMs - aMs;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users');
  }
}

// ================================
// PROTECTED DATABASE LESSONS
// ================================
export async function listPublishedProtectedLessons(): Promise<
  ProtectedLessonRecord[]
> {
  try {
    const q = query(
      collection(db, 'protectedLessons'),
      where('isPublished', '==', true),
      limit(100)
    );
    const snap = await getDocs(q);
    const items: ProtectedLessonRecord[] = [];
    snap.forEach((d) => {
      items.push(d.data() as ProtectedLessonRecord);
    });
    return items.sort((a, b) => {
      const aMs = a.updatedAt?.toMillis() ?? 0;
      const bMs = b.updatedAt?.toMillis() ?? 0;
      return bMs - aMs;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'protectedLessons');
  }
}

export async function listAllProtectedLessonsAdmin(): Promise<
  ProtectedLessonRecord[]
> {
  try {
    const q = query(collection(db, 'protectedLessons'), limit(200));
    const snap = await getDocs(q);
    const items: ProtectedLessonRecord[] = [];
    snap.forEach((d) => {
      items.push(d.data() as ProtectedLessonRecord);
    });
    return items.sort((a, b) => {
      const aMs = a.updatedAt?.toMillis() ?? 0;
      const bMs = b.updatedAt?.toMillis() ?? 0;
      return bMs - aMs;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'protectedLessons');
  }
}

export async function upsertProtectedLesson(input: {
  lessonId?: string;
  title: string;
  category: ProtectedLessonCategory;
  gradeLabel: string;
  summary: string;
  content: string;
  isPublished: boolean;
}): Promise<ProtectedLessonRecord> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('សូមចូលគណនី Admin ជាមុនសិន។');
  }
  const lessonId =
    input.lessonId && /^[a-zA-Z0-9_-]{2,120}$/.test(input.lessonId)
      ? input.lessonId
      : `pl_${Date.now()}`;
  const ref = doc(db, 'protectedLessons', lessonId);
  const path = `protectedLessons/${lessonId}`;

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        lessonId,
        title: input.title.trim().slice(0, 200),
        category: input.category,
        gradeLabel: input.gradeLabel.trim().slice(0, 60),
        summary: input.summary.trim().slice(0, 600),
        content: input.content.trim().slice(0, 20000),
        isPublished: input.isPublished,
        authorUid: currentUser.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        title: input.title.trim().slice(0, 200),
        category: input.category,
        gradeLabel: input.gradeLabel.trim().slice(0, 60),
        summary: input.summary.trim().slice(0, 600),
        content: input.content.trim().slice(0, 20000),
        isPublished: input.isPublished,
        updatedAt: serverTimestamp(),
      });
    }
    const fresh = await getDoc(ref);
    return fresh.data() as ProtectedLessonRecord;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteProtectedLesson(lessonId: string): Promise<void> {
  const path = `protectedLessons/${lessonId}`;
  try {
    await deleteDoc(doc(db, 'protectedLessons', lessonId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
