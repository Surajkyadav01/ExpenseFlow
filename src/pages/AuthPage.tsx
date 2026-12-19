import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  User,
  Wallet,
} from 'lucide-react';
import React, { useState } from 'react';
import { ThemeToggle } from '../components/ThemeToggle';
import { useAuth } from '../context/AuthContext';
import {
  MAX_NAME_LENGTH,
  MIN_SIGNUP_PASSWORD_LENGTH,
  isValidEmail,
} from '../utils/security';

interface AuthPageProps {
  recoveryMode?: boolean;
}

export function AuthPage({ recoveryMode = false }: AuthPageProps) {
  const { signIn, signUp, resetPasswordForEmail, updatePassword } = useAuth();
  const [mode, setMode] = useState<'login' | 'signup' | 'forgot'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const switchMode = (next: 'login' | 'signup' | 'forgot') => {
    setMode(next);
    setErrorMsg(null);
    setSuccessMsg(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (recoveryMode) {
      if (password.length < MIN_SIGNUP_PASSWORD_LENGTH) {
        setErrorMsg(`New password must be at least ${MIN_SIGNUP_PASSWORD_LENGTH} characters.`);
        return;
      }
      if (password !== confirmPassword) {
        setErrorMsg('Passwords do not match.');
        return;
      }
      setSubmitting(true);
      try {
        const res = await updatePassword(password);
        if (res.error) {
          setErrorMsg(res.error);
        }
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (mode === 'forgot') {
      if (!isValidEmail(email)) {
        setErrorMsg('Please enter your registered email address.');
        return;
      }
      setSubmitting(true);
      try {
        const res = await resetPasswordForEmail(email);
        if (res.error) {
          setErrorMsg(res.error);
        } else {
          setSuccessMsg(
            'If an account exists for that email, a password reset link has been sent. Please check your inbox.'
          );
        }
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (mode === 'signup') {
      const trimmedName = fullName.trim();
      if (trimmedName.length < 2 || trimmedName.length > MAX_NAME_LENGTH) {
        setErrorMsg(`Please enter your full name (2 to ${MAX_NAME_LENGTH} characters).`);
        return;
      }
    }
    if (!isValidEmail(email)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (mode === 'signup' && password.length < MIN_SIGNUP_PASSWORD_LENGTH) {
      setErrorMsg(`Password must be at least ${MIN_SIGNUP_PASSWORD_LENGTH} characters.`);
      return;
    }
    if (mode === 'login' && !password) {
      setErrorMsg('Please enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        const res = await signIn(email, password);
        if (res.error) {
          setErrorMsg(res.error);
        }
      } else {
        const res = await signUp(fullName, email, password);
        if (res.error) {
          setErrorMsg(res.error);
        } else if (res.needsEmailConfirmation) {
          setSuccessMsg(
            'Account created! Please check your email inbox to confirm your address before signing in.'
          );
          setMode('login');
          setPassword('');
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    'w-full h-11 pl-10 pr-4 rounded-xl bg-neutral-50 dark:bg-[#1B211E] border border-neutral-200 dark:border-[#232A26] text-sm text-neutral-900 dark:text-[#F8FAFC] placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 transition-colors';

  const heading = recoveryMode
    ? 'Set a new password'
    : mode === 'forgot'
    ? 'Reset your password'
    : mode === 'login'
    ? 'Welcome back'
    : 'Create your account';

  const subtitle = recoveryMode
    ? 'Choose a strong password for your ExpenseFlow account.'
    : mode === 'forgot'
    ? 'Enter your email address and we will send you a password reset link.'
    : mode === 'login'
    ? 'Sign in to access your income, expenses, and monthly budgets.'
    : 'Start tracking your personal finances securely across devices.';

  return (
    <div className="min-h-screen bg-[#F5F7F6] dark:bg-[#090B0A] text-neutral-900 dark:text-[#F8FAFC] flex flex-col justify-between p-4 sm:p-6 transition-colors">
      {/* Top Bar */}
      <div className="w-full flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-emerald-500 flex items-center justify-center text-white shrink-0">
            <Wallet size={19} strokeWidth={2.2} />
          </div>
          <span className="font-display text-lg font-bold tracking-tight text-neutral-900 dark:text-[#F8FAFC]">
            Expense<span className="text-emerald-500">Flow</span>
          </span>
        </div>

        <ThemeToggle variant="icon" />
      </div>

      {/* Auth Card */}
      <div className="w-full max-w-md mx-auto my-8">
        <div className="rounded-2xl bg-white dark:bg-[#141816] border border-neutral-200 dark:border-[#232A26] p-6 sm:p-8 shadow-sm">
          <div className="mb-6">
            {mode === 'forgot' && !recoveryMode && (
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="mb-3 inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white cursor-pointer"
              >
                <ArrowLeft size={14} />
                <span>Back to Sign In</span>
              </button>
            )}
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-neutral-900 dark:text-[#F8FAFC]">
              {heading}
            </h1>
            <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 mt-1">
              {subtitle}
            </p>
          </div>

          {/* Mode Tabs (Sign In / Sign Up) */}
          {!recoveryMode && mode !== 'forgot' && (
            <div
              className="grid grid-cols-2 p-1 rounded-xl bg-neutral-100 dark:bg-[#1B211E] border border-neutral-200 dark:border-[#232A26] mb-5"
              role="tablist"
              aria-label="Authentication mode"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'login'}
                onClick={() => switchMode('login')}
                className={`min-h-[38px] rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                  mode === 'login'
                    ? 'bg-white dark:bg-[#232A26] text-neutral-900 dark:text-[#F8FAFC] shadow-sm'
                    : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'signup'}
                onClick={() => switchMode('signup')}
                className={`min-h-[38px] rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                  mode === 'signup'
                    ? 'bg-white dark:bg-[#232A26] text-neutral-900 dark:text-[#F8FAFC] shadow-sm'
                    : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
                }`}
              >
                Sign Up
              </button>
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/25 text-xs sm:text-sm text-red-600 dark:text-red-400 flex items-start gap-2.5"
            >
              <AlertCircle size={17} className="shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div
              role="status"
              className="mb-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-xs sm:text-sm text-emerald-700 dark:text-emerald-400 flex items-start gap-2.5"
            >
              <CheckCircle2 size={17} className="shrink-0 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {recoveryMode ? (
              <>
                <div>
                  <label
                    htmlFor="recovery-password"
                    className="block text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1.5"
                  >
                    New Password
                  </label>
                  <div className="relative">
                    <Lock
                      size={16}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="recovery-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder={`At least ${MIN_SIGNUP_PASSWORD_LENGTH} characters`}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className={`${inputClass} pr-11`}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-lg text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 cursor-pointer"
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="recovery-confirm"
                    className="block text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1.5"
                  >
                    Confirm New Password
                  </label>
                  <div className="relative">
                    <Lock
                      size={16}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="recovery-confirm"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="Re-enter new password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className={inputClass}
                      required
                    />
                  </div>
                </div>
              </>
            ) : (
              <>
                {mode === 'signup' && (
                  <div>
                    <label
                      htmlFor="auth-fullname"
                      className="block text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1.5"
                    >
                      Full Name
                    </label>
                    <div className="relative">
                      <User
                        size={16}
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        id="auth-fullname"
                        type="text"
                        autoComplete="name"
                        placeholder="Aarav Kapoor"
                        maxLength={MAX_NAME_LENGTH}
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className={inputClass}
                        required
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="auth-email"
                    className="block text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1.5"
                  >
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail
                      size={16}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="auth-email"
                      type="email"
                      autoComplete="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className={inputClass}
                      required
                    />
                  </div>
                </div>

                {mode !== 'forgot' && (
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <label
                        htmlFor="auth-password"
                        className="block text-xs font-medium text-neutral-500 dark:text-neutral-400"
                      >
                        Password
                      </label>
                      {mode === 'login' && (
                        <button
                          type="button"
                          onClick={() => switchMode('forgot')}
                          className="text-xs font-semibold text-emerald-600 dark:text-[#22C55E] hover:underline cursor-pointer"
                        >
                          Forgot password?
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <Lock
                        size={16}
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        id="auth-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                        placeholder={
                          mode === 'signup'
                            ? `At least ${MIN_SIGNUP_PASSWORD_LENGTH} characters`
                            : 'Enter your password'
                        }
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className={`${inputClass} pr-11`}
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-lg text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 cursor-pointer"
                      >
                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[44px] mt-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {submitting && <Loader2 size={16} className="animate-spin" />}
              <span>
                {submitting
                  ? recoveryMode
                    ? 'Updating password...'
                    : mode === 'forgot'
                    ? 'Sending reset link...'
                    : mode === 'login'
                    ? 'Signing in...'
                    : 'Creating account...'
                  : recoveryMode
                  ? 'Update Password'
                  : mode === 'forgot'
                  ? 'Send Reset Link'
                  : mode === 'login'
                  ? 'Sign In'
                  : 'Create Account'}
              </span>
            </button>
          </form>
        </div>
      </div>

      {/* Footer */}
      <p className="text-center text-xs text-neutral-500 dark:text-neutral-400">
        ExpenseFlow · Personal Finance Tracker
      </p>
    </div>
  );
}
