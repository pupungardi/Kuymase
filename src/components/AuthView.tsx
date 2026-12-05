import React, { useEffect, useState } from 'react';
import { useBlog } from '../context/BlogContext';
import { UserProfile } from '../types';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Sparkles,
  X,
} from 'lucide-react';

type AuthMode = 'login' | 'register' | 'forgot';

interface FormErrors {
  email?: string;
  password?: string;
  repeatPassword?: string;
  terms?: string;
}

interface AdminLoginResponse {
  authenticated?: boolean;
  accountType?: string;
  profile?: Partial<UserProfile>;
}

interface AuthViewProps {
  initialMode?: 'login' | 'register';
}

// Web builds call the same-origin Express API. Native (Capacitor) and desktop
// (Electron) bundles set VITE_API_BASE_URL at build time so that server-verified
// admin sign-in can reach the deployed backend.
const API_BASE_URL = ((import.meta.env.VITE_API_BASE_URL as string | undefined) || '').replace(
  /\/+$/,
  ''
);

const AUTH_COPY = {
  id: {
    back: 'Kembali',
    brandTagline: 'Platform publikasi modern',
    loginTitle: 'Masuk ke akun Anda',
    registerTitle: 'Buat akun Anda',
    forgotTitle: 'Lupa kata sandi Anda?',
    emailLabel: 'Alamat email',
    emailPlaceholder: 'nama@perusahaan.com',
    required: '(wajib)',
    passwordLabel: 'Kata sandi',
    passwordPlaceholder: 'Masukkan kata sandi',
    newPasswordPlaceholder: 'Minimal 8 karakter',
    repeatPasswordLabel: 'Ulangi kata sandi',
    repeatPasswordPlaceholder: 'Masukkan ulang kata sandi',
    showPassword: 'Tampilkan kata sandi',
    hidePassword: 'Sembunyikan kata sandi',
    showRepeatPassword: 'Tampilkan ulangan kata sandi',
    hideRepeatPassword: 'Sembunyikan ulangan kata sandi',
    rememberMe: 'Ingat saya',
    forgot: 'Lupa kata sandi?',
    signIn: 'Masuk',
    signingIn: 'Sedang masuk...',
    noAccount: 'Belum punya akun?',
    signUp: 'Daftar',
    creatingAccount: 'Membuat akun...',
    createAccount: 'Buat akun',
    haveAccount: 'Sudah punya akun?',
    acceptTermsPrefix: 'Saya menyetujui',
    termsLink: 'Syarat dan Ketentuan',
    forgotDescription:
      'Tidak masalah. Masukkan alamat email yang terhubung dengan akun Anda dan kami akan mengirim tautan aman untuk mengatur ulang kata sandi.',
    resetPassword: 'Atur ulang kata sandi',
    sendingReset: 'Mengirim tautan...',
    rememberedPassword: 'Sudah ingat kata sandi Anda?',
    resetSent: 'Tautan reset terkirim',
    checkInbox: 'Periksa kotak masuk Anda',
    resetSentDescription: (email: string) =>
      `Jika akun dengan email ${email} terdaftar, Anda akan menerima tautan reset kata sandi dalam waktu singkat.`,
    backToSignIn: 'Kembali ke halaman masuk',
    continueGuest: 'Lanjutkan sebagai tamu',
    termsTitle: 'Syarat dan Ketentuan',
    termsParagraphOne:
      'Dengan membuat akun atau meminta reset kata sandi, Anda setuju untuk menjaga kerahasiaan kredensial dan tautan pemulihan Anda.',
    termsParagraphTwo:
      'Kami hanya mengumpulkan informasi akun yang diperlukan untuk mengautentikasi sesi Anda dan melindungi ruang kerja dari akses tidak sah.',
    close: 'Tutup',
    acceptContinue: 'Setujui dan lanjutkan',
    errorEmailRequired: 'Masukkan alamat email Anda.',
    errorEmailInvalid: 'Masukkan alamat email yang valid.',
    errorPasswordRequired: 'Masukkan kata sandi Anda.',
    errorPasswordMinSix: 'Kata sandi minimal 6 karakter.',
    errorPasswordMinEight: 'Kata sandi minimal 8 karakter.',
    errorRepeatRequired: 'Ulangi kata sandi Anda.',
    errorPasswordMismatch: 'Kata sandi tidak cocok.',
    errorTermsRequired: 'Setujui Syarat dan Ketentuan untuk melanjutkan.',
    errorLogin:
      'Tidak dapat memproses data masuk. Periksa kembali email dan kata sandi Anda.',
    errorAdminCredentials: 'Email atau kata sandi admin tidak valid.',
    loginSuccess: 'Berhasil masuk. Selamat datang kembali!',
    registerSuccess: 'Akun berhasil dibuat. Selamat bergabung!',
    localAccountNote:
      'Sesi disimpan lokal di perangkat ini. Kredensial admin diverifikasi oleh server; akun pembaca tetap lokal.',
  },
  en: {
    back: 'Back',
    brandTagline: 'Modern publishing platform',
    loginTitle: 'Sign in to your account',
    registerTitle: 'Create your account',
    forgotTitle: 'Forgot your password?',
    emailLabel: 'Email address',
    emailPlaceholder: 'name@company.com',
    required: '(required)',
    passwordLabel: 'Password',
    passwordPlaceholder: 'Enter your password',
    newPasswordPlaceholder: 'At least 8 characters',
    repeatPasswordLabel: 'Repeat password',
    repeatPasswordPlaceholder: 'Re-enter your password',
    showPassword: 'Show password',
    hidePassword: 'Hide password',
    showRepeatPassword: 'Show repeated password',
    hideRepeatPassword: 'Hide repeated password',
    rememberMe: 'Remember me',
    forgot: 'Forgot password?',
    signIn: 'Sign in',
    signingIn: 'Signing in...',
    noAccount: "Don't have an account?",
    signUp: 'Sign up',
    creatingAccount: 'Creating account...',
    createAccount: 'Create account',
    haveAccount: 'Already have an account?',
    acceptTermsPrefix: 'I accept the',
    termsLink: 'Terms and Conditions',
    forgotDescription:
      "No problem. Enter the email address linked to your account and we'll send you a secure link to reset it.",
    resetPassword: 'Reset password',
    sendingReset: 'Sending reset link...',
    rememberedPassword: 'Remembered your password?',
    resetSent: 'Reset link sent',
    checkInbox: 'Check your inbox',
    resetSentDescription: (email: string) =>
      `If an account exists for ${email}, you will receive a password reset link shortly.`,
    backToSignIn: 'Back to sign in',
    continueGuest: 'Continue as guest',
    termsTitle: 'Terms and Conditions',
    termsParagraphOne:
      'By creating an account or requesting a password reset, you agree to keep your credentials and recovery links confidential.',
    termsParagraphTwo:
      'We collect only the account information required to authenticate your session and protect your workspace against unauthorized access.',
    close: 'Close',
    acceptContinue: 'Accept and continue',
    errorEmailRequired: 'Please enter your email address.',
    errorEmailInvalid: 'Enter a valid email address.',
    errorPasswordRequired: 'Please enter your password.',
    errorPasswordMinSix: 'Password must be at least 6 characters.',
    errorPasswordMinEight: 'Password must be at least 8 characters.',
    errorRepeatRequired: 'Please repeat your password.',
    errorPasswordMismatch: 'Passwords do not match.',
    errorTermsRequired: 'Please accept the Terms and Conditions to continue.',
    errorLogin: 'Unable to process sign in. Please check your email and password.',
    errorAdminCredentials: 'Invalid admin email or password.',
    loginSuccess: 'Signed in successfully. Welcome back!',
    registerSuccess: 'Account created successfully. Welcome aboard!',
    localAccountNote:
      'Session data is stored locally on this device. Admin credentials are verified by the server; reader accounts remain local.',
  },
} as const;

const isAccountEmailValid = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

const deriveDisplayName = (email: string) => {
  const localPart = email.split('@')[0] || '';
  const cleaned = localPart.replace(/[._-]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!cleaned) return '';
  return cleaned
    .split(' ')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
    .slice(0, 50);
};

const deriveHandle = (email: string) => {
  const localPart = email.split('@')[0] || '';
  return localPart.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 20);
};

export const AuthView: React.FC<AuthViewProps> = ({ initialMode = 'login' }) => {
  const {
    currentLang,
    userProfile,
    openProfile,
    navigateToFeed,
    updateUserProfile,
    showToast,
  } = useBlog();

  const t = AUTH_COPY[currentLang];

  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [repeatPassword, setRepeatPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showRepeatPassword, setShowRepeatPassword] = useState(false);
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [resetSentTo, setResetSentTo] = useState<string | null>(null);

  useEffect(() => {
    setMode(initialMode);
    setErrors({});
    setResetSentTo(null);
  }, [initialMode]);

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setErrors({});
    setResetSentTo(null);
    setAcceptedTerms(false);
    setShowPassword(false);
    setShowRepeatPassword(false);
  };

  const handleBack = () => {
    const historyState =
      typeof window !== 'undefined' ? window.history.state : null;
    if (
      historyState &&
      (historyState.view === 'login' || historyState.view === 'register')
    ) {
      window.history.back();
      return;
    }
    openProfile();
  };

  const validateEmail = (value: string) => {
    const trimmed = value.trim();
    if (!trimmed) return t.errorEmailRequired;
    if (!isAccountEmailValid(trimmed)) return t.errorEmailInvalid;
    return undefined;
  };

  const applyIdentityToProfile = (kind: 'signed-in' | 'registered') => {
    const trimmedEmail = email.trim();
    const derivedName = deriveDisplayName(trimmedEmail);
    const derivedHandle = deriveHandle(trimmedEmail);
    const readerRole =
      currentLang === 'id' ? 'Pembaca / Regular Reader' : 'Reader / Regular User';

    const updates: Partial<UserProfile> = {
      email: trimmedEmail,
      name: userProfile.name || derivedName || 'Pengguna',
      handle: userProfile.handle || derivedHandle || undefined,
      role: userProfile.role || readerRole,
    };

    if (
      kind === 'registered' &&
      userProfile.accountType !== 'admin' &&
      userProfile.accountType !== 'writer'
    ) {
      updates.name = derivedName || userProfile.name || 'Pengguna';
      updates.handle = derivedHandle || userProfile.handle || undefined;
      updates.accountType = 'reader';
      updates.role = readerRole;
      updates.isVerified = false;
      updates.subscription = undefined;
    }

    updateUserProfile(updates);
    showToast(
      kind === 'registered' ? t.registerSuccess : t.loginSuccess,
      'success'
    );
    navigateToFeed();
  };

  const applyAdminIdentity = (adminProfile: Partial<UserProfile>) => {
    updateUserProfile({
      ...adminProfile,
      email: adminProfile.email || email.trim(),
      accountType: 'admin',
      role: adminProfile.role || 'Super Administrator',
      isVerified: true,
      subscription: undefined,
    });
    showToast(t.loginSuccess, 'success');
    navigateToFeed();
  };

  const handleLoginSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const nextErrors: FormErrors = {};

    const emailError = validateEmail(email);
    if (emailError) nextErrors.email = emailError;

    if (!password) {
      nextErrors.password = t.errorPasswordRequired;
    } else if (password.length < 6) {
      nextErrors.password = t.errorPasswordMinSix;
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 10000);

    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
        signal: controller.signal,
      });

      if (response.status === 401) {
        setErrors({ password: t.errorAdminCredentials });
        setIsSubmitting(false);
        return;
      }

      if (response.ok) {
        const data: AdminLoginResponse = await response
          .json()
          .catch(() => ({}));

        if (
          data.authenticated &&
          data.accountType === 'admin' &&
          data.profile
        ) {
          applyAdminIdentity(data.profile);
          setIsSubmitting(false);
          return;
        }
      }
    } catch {
      // The API is unavailable (for example on a static-only host). Keep the
      // existing local sign-in behaviour, which can never grant admin access.
    } finally {
      window.clearTimeout(timeoutId);
    }

    applyIdentityToProfile('signed-in');
    setIsSubmitting(false);
  };

  const handleRegisterSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const nextErrors: FormErrors = {};

    const emailError = validateEmail(email);
    if (emailError) nextErrors.email = emailError;

    if (!password) {
      nextErrors.password = t.errorPasswordRequired;
    } else if (password.length < 8) {
      nextErrors.password = t.errorPasswordMinEight;
    }

    if (!repeatPassword) {
      nextErrors.repeatPassword = t.errorRepeatRequired;
    } else if (repeatPassword !== password) {
      nextErrors.repeatPassword = t.errorPasswordMismatch;
    }

    if (!acceptedTerms) {
      nextErrors.terms = t.errorTermsRequired;
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);
    window.setTimeout(() => {
      setIsSubmitting(false);
      applyIdentityToProfile('registered');
    }, 300);
  };

  const handleForgotSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const nextErrors: FormErrors = {};

    const emailError = validateEmail(email);
    if (emailError) nextErrors.email = emailError;

    if (!acceptedTerms) {
      nextErrors.terms = t.errorTermsRequired;
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);
    window.setTimeout(() => {
      setIsSubmitting(false);
      setResetSentTo(email.trim());
    }, 280);
  };

  const inputBaseClass =
    'w-full h-11 rounded-xl border bg-white text-sm text-slate-900 placeholder:text-slate-400 transition-colors duration-150 focus:outline-none focus:ring-2';
  const inputNormalClass =
    'border-slate-300 hover:border-slate-400 focus:border-blue-700 focus:ring-blue-700/15';
  const inputErrorClass =
    'border-red-500 focus:border-red-600 focus:ring-red-600/15';

  const errorText = (message?: string) =>
    message ? (
      <p role="alert" className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-600">
        <AlertCircle aria-hidden="true" className="w-3.5 h-3.5 shrink-0" />
        <span>{message}</span>
      </p>
    ) : null;

  return (
    <main className="relative min-h-screen w-full bg-sparse-dots flex flex-col items-center justify-center px-4 py-10 sm:px-6">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_center,transparent_45%,rgba(246,247,249,0.92)_100%)]"
      />

      <div className="relative z-10 w-full max-w-[448px] flex flex-col items-center">
        {/* Back + brand */}
        <div className="w-full flex items-center justify-between mb-5">
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex items-center gap-1.5 min-h-[36px] px-1 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors cursor-pointer rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700/30"
          >
            <ArrowLeft aria-hidden="true" className="w-4 h-4" />
            <span>{t.back}</span>
          </button>

          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-blue-700 text-white flex items-center justify-center shadow-sm shadow-blue-700/20">
              <Sparkles aria-hidden="true" className="w-4 h-4" />
            </div>
            <div className="text-right">
              <p className="text-sm font-bold leading-tight text-slate-900">
                KuyMase<span className="text-blue-700">.com</span>
              </p>
              <p className="text-[10px] leading-tight text-slate-500">{t.brandTagline}</p>
            </div>
          </div>
        </div>

        <section
          aria-label={
            mode === 'login'
              ? t.loginTitle
              : mode === 'register'
                ? t.registerTitle
                : t.forgotTitle
          }
          className="w-full bg-white rounded-2xl shadow-[0_12px_32px_-8px_rgba(15,23,42,0.09)] p-6 sm:p-8"
        >
          {/* SIGN IN */}
          {mode === 'login' && (
            <form onSubmit={handleLoginSubmit} noValidate className="flex flex-col">
              <h1 className="text-[22px] leading-snug font-bold tracking-tight text-slate-900 mb-6">
                {t.loginTitle}
              </h1>

              <div className="mb-4">
                <label htmlFor="auth-login-email" className="block text-sm font-medium text-slate-800 mb-1.5">
                  {t.emailLabel}
                  <span className="text-red-600 ml-0.5" aria-hidden="true">
                    *
                  </span>
                  <span className="sr-only"> {t.required}</span>
                </label>
                <div className="relative">
                  <Mail
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400"
                  />
                  <input
                    id="auth-login-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(event) => {
                      setEmail(event.target.value);
                      if (errors.email) {
                        setErrors((prev) => ({ ...prev, email: undefined }));
                      }
                    }}
                    placeholder={t.emailPlaceholder}
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={errors.email ? 'auth-login-email-error' : undefined}
                    className={`${inputBaseClass} pl-10 pr-3.5 ${
                      errors.email ? inputErrorClass : inputNormalClass
                    }`}
                  />
                </div>
                {errors.email && (
                  <div id="auth-login-email-error">{errorText(errors.email)}</div>
                )}
              </div>

              <div className="mb-3.5">
                <label htmlFor="auth-login-password" className="block text-sm font-medium text-slate-800 mb-1.5">
                  {t.passwordLabel}
                  <span className="text-red-600 ml-0.5" aria-hidden="true">
                    *
                  </span>
                  <span className="sr-only"> {t.required}</span>
                </label>
                <div className="relative">
                  <Lock
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400"
                  />
                  <input
                    id="auth-login-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(event) => {
                      setPassword(event.target.value);
                      if (errors.password) {
                        setErrors((prev) => ({ ...prev, password: undefined }));
                      }
                    }}
                    placeholder={t.passwordPlaceholder}
                    aria-invalid={Boolean(errors.password)}
                    aria-describedby={errors.password ? 'auth-login-password-error' : undefined}
                    className={`${inputBaseClass} pl-10 pr-11 ${
                      errors.password ? inputErrorClass : inputNormalClass
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? t.hidePassword : t.showPassword}
                    className="absolute right-1 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700/30"
                  >
                    {showPassword ? (
                      <EyeOff aria-hidden="true" className="w-4 h-4" />
                    ) : (
                      <Eye aria-hidden="true" className="w-4 h-4" />
                    )}
                  </button>
                </div>
                {errors.password && (
                  <div id="auth-login-password-error">{errorText(errors.password)}</div>
                )}
              </div>

              <div className="flex items-center justify-between gap-3 mb-5">
                <label
                  htmlFor="auth-remember-me"
                  className="inline-flex items-center gap-2.5 min-h-[40px] cursor-pointer select-none group"
                >
                  <span className="relative inline-flex items-center justify-center w-4 h-4 shrink-0">
                    <input
                      id="auth-remember-me"
                      name="rememberMe"
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(event) => setRememberMe(event.target.checked)}
                      className="peer sr-only"
                    />
                    <span
                      aria-hidden="true"
                      className={`w-4 h-4 rounded-[4px] border flex items-center justify-center transition-colors duration-150 peer-focus-visible:ring-2 peer-focus-visible:ring-blue-700/30 peer-focus-visible:ring-offset-1 ${
                        rememberMe
                          ? 'bg-blue-700 border-blue-700 text-white'
                          : 'bg-white border-slate-300 group-hover:border-slate-400 text-transparent'
                      }`}
                    >
                      <Check className="w-3 h-3 stroke-[2.75]" />
                    </span>
                  </span>
                  <span className="text-sm text-slate-700 whitespace-nowrap">{t.rememberMe}</span>
                </label>

                <button
                  type="button"
                  onClick={() => switchMode('forgot')}
                  className="min-h-[40px] px-1 text-sm font-medium text-blue-700 hover:text-blue-800 hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700/30 transition-colors duration-150"
                >
                  {t.forgot}
                </button>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full h-11 rounded-xl bg-blue-700 hover:bg-blue-800 active:bg-blue-900 text-white text-sm font-semibold transition-colors duration-150 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2 whitespace-nowrap"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 aria-hidden="true" className="w-4 h-4 animate-spin" />
                    <span>{t.signingIn}</span>
                  </>
                ) : (
                  <span>{t.signIn}</span>
                )}
              </button>

              <p className="mt-6 text-center text-sm text-slate-600">
                {t.noAccount}{' '}
                <button
                  type="button"
                  onClick={() => switchMode('register')}
                  className="font-medium text-blue-700 hover:text-blue-800 hover:underline underline-offset-4 cursor-pointer rounded px-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700/30 transition-colors duration-150"
                >
                  {t.signUp}
                </button>
              </p>
            </form>
          )}

          {/* SIGN UP */}
          {mode === 'register' && (
            <form onSubmit={handleRegisterSubmit} noValidate className="flex flex-col">
              <h1 className="text-[22px] leading-snug font-bold tracking-tight text-slate-900 mb-6">
                {t.registerTitle}
              </h1>

              <div className="mb-4">
                <label htmlFor="auth-register-email" className="block text-sm font-medium text-slate-800 mb-1.5">
                  {t.emailLabel}
                  <span className="text-red-600 ml-0.5" aria-hidden="true">
                    *
                  </span>
                  <span className="sr-only"> {t.required}</span>
                </label>
                <div className="relative">
                  <Mail
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400"
                  />
                  <input
                    id="auth-register-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(event) => {
                      setEmail(event.target.value);
                      if (errors.email) {
                        setErrors((prev) => ({ ...prev, email: undefined }));
                      }
                    }}
                    placeholder={t.emailPlaceholder}
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={errors.email ? 'auth-register-email-error' : undefined}
                    className={`${inputBaseClass} pl-10 pr-3.5 ${
                      errors.email ? inputErrorClass : inputNormalClass
                    }`}
                  />
                </div>
                {errors.email && (
                  <div id="auth-register-email-error">{errorText(errors.email)}</div>
                )}
              </div>

              <div className="mb-4">
                <label htmlFor="auth-register-password" className="block text-sm font-medium text-slate-800 mb-1.5">
                  {t.passwordLabel}
                  <span className="text-red-600 ml-0.5" aria-hidden="true">
                    *
                  </span>
                  <span className="sr-only"> {t.required}</span>
                </label>
                <div className="relative">
                  <Lock
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400"
                  />
                  <input
                    id="auth-register-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    value={password}
                    onChange={(event) => {
                      setPassword(event.target.value);
                      if (errors.password || errors.repeatPassword) {
                        setErrors((prev) => ({
                          ...prev,
                          password: undefined,
                          repeatPassword: undefined,
                        }));
                      }
                    }}
                    placeholder={t.newPasswordPlaceholder}
                    aria-invalid={Boolean(errors.password)}
                    aria-describedby={errors.password ? 'auth-register-password-error' : undefined}
                    className={`${inputBaseClass} pl-10 pr-11 ${
                      errors.password ? inputErrorClass : inputNormalClass
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? t.hidePassword : t.showPassword}
                    className="absolute right-1 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700/30"
                  >
                    {showPassword ? (
                      <EyeOff aria-hidden="true" className="w-4 h-4" />
                    ) : (
                      <Eye aria-hidden="true" className="w-4 h-4" />
                    )}
                  </button>
                </div>
                {errors.password && (
                  <div id="auth-register-password-error">{errorText(errors.password)}</div>
                )}
              </div>

              <div className="mb-4">
                <label htmlFor="auth-register-repeat-password" className="block text-sm font-medium text-slate-800 mb-1.5">
                  {t.repeatPasswordLabel}
                  <span className="text-red-600 ml-0.5" aria-hidden="true">
                    *
                  </span>
                  <span className="sr-only"> {t.required}</span>
                </label>
                <div className="relative">
                  <Lock
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400"
                  />
                  <input
                    id="auth-register-repeat-password"
                    name="repeatPassword"
                    type={showRepeatPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    value={repeatPassword}
                    onChange={(event) => {
                      setRepeatPassword(event.target.value);
                      if (errors.repeatPassword) {
                        setErrors((prev) => ({ ...prev, repeatPassword: undefined }));
                      }
                    }}
                    placeholder={t.repeatPasswordPlaceholder}
                    aria-invalid={Boolean(errors.repeatPassword)}
                    aria-describedby={
                      errors.repeatPassword ? 'auth-register-repeat-password-error' : undefined
                    }
                    className={`${inputBaseClass} pl-10 pr-11 ${
                      errors.repeatPassword ? inputErrorClass : inputNormalClass
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowRepeatPassword((prev) => !prev)}
                    aria-label={showRepeatPassword ? t.hideRepeatPassword : t.showRepeatPassword}
                    className="absolute right-1 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700/30"
                  >
                    {showRepeatPassword ? (
                      <EyeOff aria-hidden="true" className="w-4 h-4" />
                    ) : (
                      <Eye aria-hidden="true" className="w-4 h-4" />
                    )}
                  </button>
                </div>
                {errors.repeatPassword && (
                  <div id="auth-register-repeat-password-error">
                    {errorText(errors.repeatPassword)}
                  </div>
                )}
              </div>

              <div className="mb-5">
                <div className="flex items-start gap-2.5 min-h-[40px] py-2">
                  <label
                    htmlFor="auth-register-accept-terms"
                    className="relative inline-flex items-center justify-center w-4 h-4 mt-0.5 shrink-0 cursor-pointer"
                  >
                    <input
                      id="auth-register-accept-terms"
                      name="acceptTerms"
                      type="checkbox"
                      checked={acceptedTerms}
                      onChange={(event) => {
                        setAcceptedTerms(event.target.checked);
                        if (errors.terms) {
                          setErrors((prev) => ({ ...prev, terms: undefined }));
                        }
                      }}
                      aria-invalid={Boolean(errors.terms)}
                      aria-describedby={errors.terms ? 'auth-register-terms-error' : undefined}
                      className="peer sr-only"
                    />
                    <span
                      aria-hidden="true"
                      className={`w-4 h-4 rounded-[4px] border flex items-center justify-center transition-colors duration-150 peer-focus-visible:ring-2 peer-focus-visible:ring-blue-700/30 peer-focus-visible:ring-offset-1 ${
                        acceptedTerms
                          ? 'bg-blue-700 border-blue-700 text-white'
                          : errors.terms
                            ? 'bg-white border-red-500 text-transparent'
                            : 'bg-white border-slate-300 hover:border-slate-400 text-transparent'
                      }`}
                    >
                      <Check className="w-3 h-3 stroke-[2.75]" />
                    </span>
                  </label>
                  <label
                    htmlFor="auth-register-accept-terms"
                    className="text-sm leading-snug text-slate-700 select-none cursor-pointer"
                  >
                    {t.acceptTermsPrefix}{' '}
                    <button
                      type="button"
                      onClick={(event) => {
                        event.preventDefault();
                        setShowTermsModal(true);
                      }}
                      className="font-medium text-blue-700 hover:text-blue-800 hover:underline underline-offset-4 cursor-pointer rounded px-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700/30 transition-colors duration-150"
                    >
                      {t.termsLink}
                    </button>
                    .
                  </label>
                </div>
                {errors.terms && (
                  <div id="auth-register-terms-error">{errorText(errors.terms)}</div>
                )}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full h-11 rounded-xl bg-blue-700 hover:bg-blue-800 active:bg-blue-900 text-white text-sm font-semibold transition-colors duration-150 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2 whitespace-nowrap"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 aria-hidden="true" className="w-4 h-4 animate-spin" />
                    <span>{t.creatingAccount}</span>
                  </>
                ) : (
                  <span>{t.createAccount}</span>
                )}
              </button>

              <p className="mt-6 text-center text-sm text-slate-600">
                {t.haveAccount}{' '}
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="font-medium text-blue-700 hover:text-blue-800 hover:underline underline-offset-4 cursor-pointer rounded px-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700/30 transition-colors duration-150"
                >
                  {t.signIn}
                </button>
              </p>
            </form>
          )}

          {/* FORGOT PASSWORD */}
          {mode === 'forgot' && (
            <div className="flex flex-col">
              {resetSentTo ? (
                <div className="flex flex-col">
                  <div className="flex items-center gap-2.5 text-emerald-700 mb-3">
                    <CheckCircle2 aria-hidden="true" className="w-5 h-5 shrink-0" />
                    <span className="text-sm font-semibold">{t.resetSent}</span>
                  </div>
                  <h1 className="text-[22px] leading-snug font-bold tracking-tight text-slate-900 mb-2">
                    {t.checkInbox}
                  </h1>
                  <p className="text-sm leading-relaxed text-slate-600 mb-6">
                    {t.resetSentDescription(resetSentTo)}
                  </p>
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className="w-full h-11 rounded-xl bg-blue-700 hover:bg-blue-800 active:bg-blue-900 text-white text-sm font-semibold transition-colors duration-150 flex items-center justify-center gap-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2 whitespace-nowrap"
                  >
                    <ArrowLeft aria-hidden="true" className="w-4 h-4" />
                    <span>{t.backToSignIn}</span>
                  </button>
                </div>
              ) : (
                <form onSubmit={handleForgotSubmit} noValidate className="flex flex-col">
                  <h1 className="text-[22px] leading-snug font-bold tracking-tight text-slate-900 mb-2">
                    {t.forgotTitle}
                  </h1>
                  <p className="text-sm leading-relaxed text-slate-600 mb-6 max-w-[38ch]">
                    {t.forgotDescription}
                  </p>

                  <div className="mb-4">
                    <label htmlFor="auth-forgot-email" className="block text-sm font-medium text-slate-800 mb-1.5">
                      {t.emailLabel}
                      <span className="text-red-600 ml-0.5" aria-hidden="true">
                        *
                      </span>
                      <span className="sr-only"> {t.required}</span>
                    </label>
                    <div className="relative">
                      <Mail
                        aria-hidden="true"
                        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400"
                      />
                      <input
                        id="auth-forgot-email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        required
                        value={email}
                        onChange={(event) => {
                          setEmail(event.target.value);
                          if (errors.email) {
                            setErrors((prev) => ({ ...prev, email: undefined }));
                          }
                        }}
                        placeholder={t.emailPlaceholder}
                        aria-invalid={Boolean(errors.email)}
                        aria-describedby={errors.email ? 'auth-forgot-email-error' : undefined}
                        className={`${inputBaseClass} pl-10 pr-3.5 ${
                          errors.email ? inputErrorClass : inputNormalClass
                        }`}
                      />
                    </div>
                    {errors.email && (
                      <div id="auth-forgot-email-error">{errorText(errors.email)}</div>
                    )}
                  </div>

                  <div className="mb-5">
                    <div className="flex items-start gap-2.5 min-h-[40px] py-2">
                      <label
                        htmlFor="auth-forgot-accept-terms"
                        className="relative inline-flex items-center justify-center w-4 h-4 mt-0.5 shrink-0 cursor-pointer"
                      >
                        <input
                          id="auth-forgot-accept-terms"
                          name="acceptTerms"
                          type="checkbox"
                          checked={acceptedTerms}
                          onChange={(event) => {
                            setAcceptedTerms(event.target.checked);
                            if (errors.terms) {
                              setErrors((prev) => ({ ...prev, terms: undefined }));
                            }
                          }}
                          aria-invalid={Boolean(errors.terms)}
                          aria-describedby={errors.terms ? 'auth-forgot-terms-error' : undefined}
                          className="peer sr-only"
                        />
                        <span
                          aria-hidden="true"
                          className={`w-4 h-4 rounded-[4px] border flex items-center justify-center transition-colors duration-150 peer-focus-visible:ring-2 peer-focus-visible:ring-blue-700/30 peer-focus-visible:ring-offset-1 ${
                            acceptedTerms
                              ? 'bg-blue-700 border-blue-700 text-white'
                              : errors.terms
                                ? 'bg-white border-red-500 text-transparent'
                                : 'bg-white border-slate-300 hover:border-slate-400 text-transparent'
                          }`}
                        >
                          <Check className="w-3 h-3 stroke-[2.75]" />
                        </span>
                      </label>
                      <label
                        htmlFor="auth-forgot-accept-terms"
                        className="text-sm leading-snug text-slate-700 select-none cursor-pointer"
                      >
                        {t.acceptTermsPrefix}{' '}
                        <button
                          type="button"
                          onClick={(event) => {
                            event.preventDefault();
                            setShowTermsModal(true);
                          }}
                          className="font-medium text-blue-700 hover:text-blue-800 hover:underline underline-offset-4 cursor-pointer rounded px-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700/30 transition-colors duration-150"
                        >
                          {t.termsLink}
                        </button>
                        .
                      </label>
                    </div>
                    {errors.terms && (
                      <div id="auth-forgot-terms-error">{errorText(errors.terms)}</div>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full h-11 rounded-xl bg-blue-700 hover:bg-blue-800 active:bg-blue-900 text-white text-sm font-semibold transition-colors duration-150 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2 whitespace-nowrap"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 aria-hidden="true" className="w-4 h-4 animate-spin" />
                        <span>{t.sendingReset}</span>
                      </>
                    ) : (
                      <span>{t.resetPassword}</span>
                    )}
                  </button>

                  <p className="mt-6 text-center text-sm text-slate-600">
                    {t.rememberedPassword}{' '}
                    <button
                      type="button"
                      onClick={() => switchMode('login')}
                      className="font-medium text-blue-700 hover:text-blue-800 hover:underline underline-offset-4 cursor-pointer rounded px-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700/30 transition-colors duration-150"
                    >
                      {t.signIn}
                    </button>
                  </p>
                </form>
              )}
            </div>
          )}
        </section>

        <p className="mt-5 max-w-[36ch] text-center text-[11px] leading-relaxed text-slate-500">
          {t.localAccountNote}
        </p>

        <button
          type="button"
          onClick={() => navigateToFeed()}
          className="mt-3 text-xs font-medium text-slate-500 hover:text-slate-800 underline-offset-4 hover:underline transition-colors cursor-pointer"
        >
          {t.continueGuest}
        </button>
      </div>

      {/* Terms and Conditions Dialog */}
      {showTermsModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="auth-terms-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 px-4 py-6"
          onClick={() => setShowTermsModal(false)}
        >
          <div
            className="w-full max-w-[448px] rounded-2xl bg-white shadow-[0_16px_40px_-10px_rgba(15,23,42,0.18)] p-6 sm:p-7"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 mb-4">
              <h2
                id="auth-terms-dialog-title"
                className="text-lg font-semibold text-slate-900"
              >
                {t.termsTitle}
              </h2>
              <button
                type="button"
                onClick={() => setShowTermsModal(false)}
                aria-label={t.close}
                className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700/30"
              >
                <X aria-hidden="true" className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 text-sm leading-relaxed text-slate-600 mb-6">
              <p>{t.termsParagraphOne}</p>
              <p>{t.termsParagraphTwo}</p>
            </div>
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowTermsModal(false)}
                className="h-10 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-sm font-medium text-slate-700 transition-colors cursor-pointer whitespace-nowrap"
              >
                {t.close}
              </button>
              <button
                type="button"
                onClick={() => {
                  setAcceptedTerms(true);
                  setErrors((prev) => ({ ...prev, terms: undefined }));
                  setShowTermsModal(false);
                }}
                className="h-10 px-4 rounded-xl bg-blue-700 hover:bg-blue-800 text-sm font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                {t.acceptContinue}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};

export default AuthView;
