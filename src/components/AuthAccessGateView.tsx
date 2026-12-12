import {
  AlertCircle,
  BookLock,
  CheckCircle2,
  Clock,
  LogIn,
  LogOut,
  Mail,
  MessageCircle,
  Moon,
  Phone,
  RefreshCw,
  ShieldAlert,
  Sun,
  UserCheck,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import BrandLogo from './BrandLogo';
import type {
  AccessVerificationResult,
  PublicAccessSettings,
} from '../lib/authAccess';

interface AuthAccessGateViewProps {
  loading: boolean;
  user: User | null;
  accessResult: AccessVerificationResult | null;
  accessSettings: PublicAccessSettings;
  authError: string | null;
  actionPending: boolean;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onSignInGoogle: () => void;
  onRecheckAccess: () => void;
  onSwitchAccount: () => void;
  onSignOut: () => void;
}

function getDeniedStatusCopy(
  reason: AccessVerificationResult['reason'],
  expiresAt: Date | null
): {
  title: string;
  description: string;
  tone: 'amber' | 'rose';
} {
  if (reason === 'expired') {
    const expStr = expiresAt
      ? expiresAt.toLocaleDateString('km-KH', {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
        })
      : '';
    return {
      title: 'គណនីរបស់អ្នកបានផុតកំណត់ការប្រើប្រាស់',
      description: expStr
        ? `សិទ្ធិប្រើប្រាស់របស់អ្នកបានផុតកំណត់នៅថ្ងៃទី ${expStr}។ សូមទាក់ទងគ្រូបង្រៀនដើម្បីបន្តសុពលភាព។`
        : 'សិទ្ធិប្រើប្រាស់របស់អ្នកបានផុតកំណត់ហើយ។ សូមទាក់ទងគ្រូបង្រៀនដើម្បីបន្តសុពលភាព។',
      tone: 'rose',
    };
  }
  if (reason === 'inactive') {
    return {
      title: 'គណនីរបស់អ្នកត្រូវបានផ្អាកការប្រើប្រាស់បណ្តោះអាសន្ន',
      description:
        'សិទ្ធិប្រើប្រាស់សម្រាប់គណនី Gmail នេះត្រូវបានផ្អាក។ សូមទាក់ទងគ្រូបង្រៀនដើម្បីពិនិត្យ និងបើកសិទ្ធិឡើងវិញ។',
      tone: 'rose',
    };
  }
  if (reason === 'unverified') {
    return {
      title: 'គណនី Google មិនទាន់បានផ្ទៀងផ្ទាត់អ៊ីមែល',
      description:
        'សូមប្រើគណនី Google (Gmail) ដែលបានផ្ទៀងផ្ទាត់អ៊ីមែលត្រឹមត្រូវ ដើម្បីចូលប្រើប្រាស់ប្រព័ន្ធសិក្សា។',
      tone: 'rose',
    };
  }
  return {
    title: 'គណនីរបស់អ្នកមិនទាន់បានបើកសិទ្ធិ (សម្រាប់សិស្សបង់ប្រាក់)',
    description:
      'មាតិកាសិក្សាទាំងអស់ រួមមានសៀវភៅ តែងសេចក្តី សរសេរតាមអាន និងវិញ្ញាសា ត្រូវបានរក្សាទុកសម្រាប់តែសិស្សដែលបានបង់ថ្លៃសិក្សា និងបើកសិទ្ធិរួចប៉ុណ្ណោះ។',
    tone: 'amber',
  };
}

export default function AuthAccessGateView({
  loading,
  user,
  accessResult,
  accessSettings,
  authError,
  actionPending,
  darkMode,
  onToggleDarkMode,
  onSignInGoogle,
  onRecheckAccess,
  onSwitchAccount,
  onSignOut,
}: AuthAccessGateViewProps) {
  const deniedInfo =
    user && accessResult && !accessResult.hasAccess
      ? getDeniedStatusCopy(accessResult.reason, accessResult.expiresAt)
      : null;

  return (
    <div className="min-h-screen bg-[#F2F6F9] text-[#06394d] dark:bg-[#0B131E] dark:text-slate-100 flex flex-col justify-between p-4 sm:p-6 lg:p-8 transition-colors duration-200">
      {/* Top Minimal Brand + Theme Switch */}
      <header className="mx-auto w-full max-w-4xl flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <BrandLogo size="md" />
          <div className="min-w-0">
            <div className="text-sm sm:text-base font-bold text-[#06394d] dark:text-white truncate">
              {accessSettings.schoolTitle}
            </div>
            <div className="text-xs text-[#128ab6] dark:text-sky-300 truncate">
              ប្រព័ន្ធការពារសិទ្ធិសិស្ស និងការសិក្សាអនឡាញ
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleDarkMode}
          aria-label="ប្តូរពន្លឺ / ងងឹត"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#DCE5EE] dark:border-slate-700 bg-white dark:bg-slate-800 text-[#06394d] dark:text-sky-300 hover:bg-[#F8FAFC] dark:hover:bg-slate-700 transition-colors cursor-pointer"
        >
          {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
      </header>

      {/* Main Centered Editorial Card */}
      <main className="mx-auto w-full max-w-4xl my-6 sm:my-10">
        {loading ? (
          <div className="rounded-[24px] border border-[#DCE5EE] dark:border-slate-800 bg-white dark:bg-[#101B28] p-8 sm:p-12 text-center shadow-[0_14px_45px_rgba(6,57,77,0.08)] space-y-4">
            <div className="relative mx-auto w-fit">
              <BrandLogo size="xl" />
              <div className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full bg-white dark:bg-slate-900 border border-[#DCE5EE] dark:border-slate-700 text-[#128ab6] dark:text-sky-300 shadow-xs">
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
              </div>
            </div>
            <h1 className="text-lg sm:text-xl font-bold text-[#06394d] dark:text-white">
              កំពុងផ្ទៀងផ្ទាត់គណនី និងសិទ្ធិប្រើប្រាស់...
            </h1>
            <p className="text-sm text-[#707a90] dark:text-slate-300">
              សូមរង់ចាំបន្តិច ប្រព័ន្ធកំពុងពិនិត្យស្ថានភាពគណនី Google របស់អ្នក។
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Left Column: Auth Action / Denied Status */}
            <section className="lg:col-span-7 rounded-[24px] border border-[#DCE5EE] dark:border-slate-800 bg-white dark:bg-[#101B28] p-6 sm:p-8 shadow-[0_14px_45px_rgba(6,57,77,0.08)] flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-3">
                  <BrandLogo size="lg" />
                  <div className="inline-flex items-center gap-2 rounded-xl bg-[#128ab6]/10 dark:bg-sky-500/15 px-3 py-1.5 text-xs font-bold text-[#06394d] dark:text-sky-300">
                    <BookLock className="h-4 w-4" />
                    <span>តម្រូវឱ្យមានគណនីបង់ប្រាក់ (Paid Access)</span>
                  </div>
                </div>

                {!user ? (
                  <>
                    <h1 className="text-2xl sm:text-[26px] font-bold leading-snug text-[#06394d] dark:text-white">
                      សូមចូលគណនី Google (Gmail) ដើម្បីចូលសិក្សា
                    </h1>
                    <p className="text-sm sm:text-[15px] leading-relaxed text-[#475569] dark:text-slate-300">
                      បណ្ណាល័យអក្សរសាស្ត្រខ្មែរ រួមមានសៀវភៅភាសាខ្មែរ ទី១–១២ សិក្សាអត្ថបទអក្សរសិល្ប៍ តែងសេចក្តី សរសេរតាមអាន មែកធាងល្បះ និងវិញ្ញាសា ត្រូវបានបើកជូនតែសិស្សដែលបានចុះឈ្មោះបង់ប្រាក់ប៉ុណ្ណោះ។
                    </p>
                  </>
                ) : (
                  <>
                    {/* Signed-in User Strip */}
                    <div className="flex items-center gap-3.5 rounded-2xl border border-[#DCE5EE] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900/70 p-3.5">
                      {user.photoURL ? (
                        <img
                          src={user.photoURL}
                          alt={user.displayName || 'រូបភាពគណនី'}
                          referrerPolicy="no-referrer"
                          className="h-11 w-11 rounded-xl object-cover border border-[#DCE5EE] dark:border-slate-700 shrink-0"
                        />
                      ) : (
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#06394d] text-white font-bold text-sm">
                          {(user.email?.[0] || 'U').toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-bold text-[#06394d] dark:text-white truncate">
                          {user.displayName || 'អ្នកប្រើប្រាស់ Google'}
                        </div>
                        <div className="text-xs font-mono text-[#707a90] dark:text-slate-400 truncate">
                          {user.email}
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 dark:text-emerald-300 whitespace-nowrap shrink-0">
                        <UserCheck className="h-3.5 w-3.5" />
                        បានភ្ជាប់
                      </span>
                    </div>

                    {deniedInfo && (
                      <div
                        className={`rounded-2xl border p-4 sm:p-5 space-y-2 ${
                          deniedInfo.tone === 'rose'
                            ? 'border-rose-200 dark:border-rose-800/70 bg-rose-50/80 dark:bg-rose-950/30'
                            : 'border-amber-200 dark:border-amber-800/70 bg-amber-50/85 dark:bg-amber-950/25'
                        }`}
                      >
                        <div
                          className={`flex items-start gap-2.5 text-sm sm:text-base font-bold ${
                            deniedInfo.tone === 'rose'
                              ? 'text-rose-900 dark:text-rose-200'
                              : 'text-amber-950 dark:text-amber-200'
                          }`}
                        >
                          {deniedInfo.tone === 'rose' ? (
                            <ShieldAlert className="h-5 w-5 shrink-0 mt-0.5 text-rose-600 dark:text-rose-300" />
                          ) : (
                            <Clock className="h-5 w-5 shrink-0 mt-0.5 text-amber-700 dark:text-amber-300" />
                          )}
                          <span>{deniedInfo.title}</span>
                        </div>
                        <p className="text-xs sm:text-sm leading-relaxed text-stone-800 dark:text-slate-200">
                          {deniedInfo.description}
                        </p>
                      </div>
                    )}
                  </>
                )}

                {authError && (
                  <div className="rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/35 px-4 py-3 flex items-start gap-2.5 text-xs sm:text-sm text-rose-800 dark:text-rose-200">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{authError}</span>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="pt-2 space-y-3">
                {!user ? (
                  <button
                    type="button"
                    disabled={actionPending}
                    onClick={onSignInGoogle}
                    className="w-full inline-flex items-center justify-center gap-2.5 rounded-xl bg-[#06394d] hover:bg-[#094e69] disabled:opacity-60 text-white dark:bg-[#128ab6] dark:hover:bg-[#169ece] px-5 py-3.5 text-sm font-bold shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <LogIn className="h-4.5 w-4.5" />
                    <span>
                      {actionPending
                        ? 'កំពុងភ្ជាប់គណនី Google...'
                        : 'ចូលប្រើដោយគណនី Google (Gmail)'}
                    </span>
                  </button>
                ) : (
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      disabled={actionPending}
                      onClick={onRecheckAccess}
                      className="flex-1 min-w-[180px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#06394d] hover:bg-[#094e69] disabled:opacity-60 text-white dark:bg-[#128ab6] dark:hover:bg-[#169ece] px-4 py-3 text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <RefreshCw
                        className={`h-4 w-4 ${actionPending ? 'animate-spin' : ''}`}
                      />
                      <span>ផ្ទៀងផ្ទាត់សិទ្ធិម្តងទៀត</span>
                    </button>

                    <button
                      type="button"
                      disabled={actionPending}
                      onClick={onSwitchAccount}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#DCE5EE] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800 hover:bg-[#EDF3F8] dark:hover:bg-slate-700 px-4 py-3 text-xs sm:text-sm font-bold text-[#06394d] dark:text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <LogIn className="h-4 w-4" />
                      <span>ប្តូរគណនី Gmail</span>
                    </button>

                    <button
                      type="button"
                      disabled={actionPending}
                      onClick={onSignOut}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-200 dark:border-rose-800/70 bg-rose-50/70 dark:bg-rose-950/30 hover:bg-rose-100 dark:hover:bg-rose-950/50 px-4 py-3 text-xs sm:text-sm font-bold text-rose-700 dark:text-rose-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>ចាកចេញ</span>
                    </button>
                  </div>
                )}

                <div className="flex items-center gap-2 text-xs text-[#707a90] dark:text-slate-400">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>
                    នៅពេលគ្រូបើកសិទ្ធិលើអាសយដ្ឋាន Gmail របស់អ្នករួច អ្នកអាចចុច «ផ្ទៀងផ្ទាត់សិទ្ធិម្តងទៀត» ដើម្បីចូលរៀនភ្លាមៗ។
                  </span>
                </div>
              </div>
            </section>

            {/* Right Column: Warm Notebook Payment & Teacher Contact Instructions */}
            <aside className="lg:col-span-5 rounded-[24px] border border-[#DFD2BE] dark:border-slate-700 bg-[#FFFCF5] dark:bg-[#131C2B] p-6 sm:p-7 shadow-[0_14px_45px_rgba(6,57,77,0.06)] flex flex-col justify-between space-y-5">
              <div className="space-y-4">
                <div>
                  <div className="text-xs font-bold text-amber-800 dark:text-amber-300">
                    ព័ត៌មានចុះឈ្មោះ និងបង់ប្រាក់សិក្សា
                  </div>
                  <h2 className="mt-1 text-lg font-bold text-stone-900 dark:text-white">
                    របៀបស្នើសុំបើកសិទ្ធិចូលប្រើប្រាស់
                  </h2>
                </div>

                <div className="khmer-notebook-paper rounded-xl border border-[#EFE6D6] dark:border-slate-700/80 bg-white/70 dark:bg-slate-900/50 p-4 text-xs sm:text-sm text-stone-800 dark:text-slate-200 whitespace-pre-line">
                  {accessSettings.paymentInstructions}
                </div>

                <div className="rounded-xl border border-amber-200 dark:border-amber-800/60 bg-amber-50/80 dark:bg-amber-950/25 p-3.5 text-xs font-semibold text-amber-950 dark:text-amber-200">
                  {accessSettings.priceNote}
                </div>
              </div>

              <div className="space-y-2.5 pt-3 border-t border-[#EFE6D6] dark:border-slate-800 text-xs sm:text-[13px]">
                <div className="font-bold text-stone-900 dark:text-white">
                  ទំនាក់ទំនងគ្រូបង្រៀន៖ {accessSettings.teacherName}
                </div>

                <div className="flex items-center gap-2 text-stone-700 dark:text-slate-300">
                  <Mail className="h-4 w-4 text-[#128ab6] dark:text-sky-300 shrink-0" />
                  <span className="font-mono break-all">
                    {accessSettings.contactEmail}
                  </span>
                </div>

                {accessSettings.telegramHandle && (
                  <div className="flex items-center gap-2 text-stone-700 dark:text-slate-300">
                    <MessageCircle className="h-4 w-4 text-[#128ab6] dark:text-sky-300 shrink-0" />
                    <span>Telegram: {accessSettings.telegramHandle}</span>
                  </div>
                )}

                {accessSettings.phoneNumber && (
                  <div className="flex items-center gap-2 text-stone-700 dark:text-slate-300">
                    <Phone className="h-4 w-4 text-[#128ab6] dark:text-sky-300 shrink-0" />
                    <span>{accessSettings.phoneNumber}</span>
                  </div>
                )}
              </div>
            </aside>
          </div>
        )}
      </main>

      <footer className="mx-auto w-full max-w-4xl text-center text-xs text-[#707a90] dark:text-slate-400">
        {accessSettings.schoolTitle} · ការពារទិន្នន័យសិក្សាដោយ Firebase Authentication និង Firestore Security Rules
      </footer>
    </div>
  );
}
