import React, { useState, useEffect } from 'react';
import { X, Building2, GraduationCap, ShieldCheck, CheckCircle2, AlertCircle, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { campusStayApi, setAuthToken } from '../api/client.ts';
import type { University, UserRole } from '../types.ts';

type AccountModalMode = 'login' | 'register' | 'admin_claim' | 'forgot_password' | 'reset_password';

interface AccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  universities: University[];
  initialMode?: 'login' | 'register' | 'reset_password';
  initialAccountType?: 'student' | 'landlord';
  initialResetToken?: string | null;
  onAuthSuccess?: (role: UserRole) => void;
}

export const AccountModal: React.FC<AccountModalProps> = ({
  isOpen,
  onClose,
  universities,
  initialMode = 'login',
  initialAccountType = 'student',
  initialResetToken = null,
  onAuthSuccess
}) => {
  const {
    currentUser,
    isFirebaseAuthenticated,
    setCurrentUser,
    signInWithGoogle,
    login,
    register,
    claimAdmin,
    logout
  } = useAuth();

  const [accountType, setAccountType] = useState<'student' | 'landlord'>(initialAccountType);
  const [mode, setMode] = useState<AccountModalMode>(initialMode);
  const [adminRequiresClaim, setAdminRequiresClaim] = useState(false);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [university, setUniversity] = useState(universities[0]?.name || 'Strathmore University');
  const [password, setPassword] = useState('');
  const [resetToken, setResetToken] = useState(initialResetToken || '');

  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setAccountType(initialAccountType);
      setResetToken(initialResetToken || '');
      setPassword('');
      setErrorMsg('');
      setSuccessMsg('');
      campusStayApi
        .getAdminSetupStatus()
        .then((res) => setAdminRequiresClaim(Boolean(res?.requiresClaim)))
        .catch(() => setAdminRequiresClaim(false));
    }
  }, [isOpen, initialMode, initialAccountType, initialResetToken]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleGoogleSignIn = async () => {
    setErrorMsg('');
    setSuccessMsg('');
    setGoogleSubmitting(true);
    try {
      const user = await signInWithGoogle();
      setSuccessMsg(`Signed in via Google as ${user.fullName}.`);
      setTimeout(() => {
        onClose();
        if (onAuthSuccess) onAuthSuccess(user.role);
      }, 300);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Google Sign-In did not complete. You can also sign in with email below.');
    } finally {
      setGoogleSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setSubmitting(true);

    try {
      if (mode === 'forgot_password') {
        const res = await campusStayApi.forgotPassword(email.trim());
        setSuccessMsg(
          res?.message ||
            'If an eligible account exists for that email, a password reset link has been sent.'
        );
      } else if (mode === 'reset_password') {
        const res = await campusStayApi.resetPassword(resetToken.trim(), password);
        setAuthToken(res.token);
        setCurrentUser(res.user);
        setSuccessMsg('Password updated and signed in.');
        setTimeout(() => {
          onClose();
          if (onAuthSuccess) onAuthSuccess(res.user.role);
        }, 300);
      } else if (mode === 'admin_claim') {
        const signedIn = await claimAdmin(email.trim(), password);
        setSuccessMsg('Administrator password configured and signed in.');
        setAdminRequiresClaim(false);
        setTimeout(() => {
          onClose();
          if (onAuthSuccess) onAuthSuccess(signedIn.role);
        }, 300);
      } else if (mode === 'login') {
        const signedIn = await login(email.trim(), password);
        setSuccessMsg(`Signed in as ${signedIn.fullName}.`);
        setTimeout(() => {
          onClose();
          if (onAuthSuccess) onAuthSuccess(signedIn.role);
        }, 300);
      } else {
        const created = await register({
          email: email.trim(),
          fullName: fullName.trim(),
          password,
          role: accountType,
          phoneNumber: phoneNumber.trim() || undefined,
          university: accountType === 'student' ? university : undefined
        });
        setSuccessMsg('CampusStay account created and signed in.');
        setTimeout(() => {
          onClose();
          if (onAuthSuccess) onAuthSuccess(created.role);
        }, 300);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Authentication failed. Check your details and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0E100D]/75 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="campus-stay-auth-title"
    >
      <div className="animate-ops-enter w-full max-w-lg bg-[#242722] border border-[#F4EFE6]/18 rounded-2xl shadow-2xl overflow-hidden text-[#F4EFE6] max-h-[90vh] overflow-y-auto">
        <div className="px-6 py-4 border-b border-[#F4EFE6]/12 flex items-center justify-between bg-[#1A1C18]">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-[0.16em] font-semibold text-[#C9894B]">
              {mode === 'admin_claim'
                ? 'First-Run Administrator Setup'
                : mode === 'forgot_password' || mode === 'reset_password'
                ? 'Account Recovery'
                : 'CampusStay Account Portal'}
            </p>
            <h2
              id="campus-stay-auth-title"
              className="text-lg font-semibold font-display text-[#F4EFE6]"
            >
              {mode === 'admin_claim'
                ? 'Set Initial Administrator Password'
                : mode === 'forgot_password'
                ? 'Reset Your Password'
                : mode === 'reset_password'
                ? 'Choose a New Password'
                : mode === 'login'
                ? 'Sign In to CampusStay'
                : `Create ${accountType === 'landlord' ? 'Landlord' : 'Student'} Account`}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#B8B1A5] hover:text-[#F4EFE6] hover:bg-[#2E322B] transition-colors cursor-pointer"
            aria-label="Close account modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {currentUser && (
            <div className="p-3.5 rounded-xl bg-[#1A1C18] border border-[#F4EFE6]/14 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#F4EFE6] truncate">
                  {currentUser.fullName}{' '}
                  <span className="font-mono uppercase text-[10px] text-[#C9894B]">
                    ({currentUser.role})
                  </span>
                </p>
                <p className="text-[11px] text-[#4ADE80] font-medium truncate">
                  {isFirebaseAuthenticated ? 'Signed in with Google · ' : 'Signed in · '}
                  {currentUser.email}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void logout()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#F4EFE6]/18 bg-[#242722] hover:bg-[#2E322B] text-xs font-semibold text-[#F4EFE6] cursor-pointer shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          )}

          {mode !== 'admin_claim' && mode !== 'forgot_password' && mode !== 'reset_password' && (
            <>
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={googleSubmitting}
                className="w-full py-2.5 px-4 rounded-xl border border-[#F4EFE6]/20 bg-[#1A1C18] hover:bg-[#2E322B] text-[#F4EFE6] font-semibold text-sm flex items-center justify-center gap-2.5 transition-colors cursor-pointer disabled:opacity-50"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                  />
                </svg>
                <span>{googleSubmitting ? 'Signing in with Google...' : 'Continue with Google'}</span>
              </button>

              <div className="relative flex items-center justify-center">
                <span className="h-px w-full bg-[#F4EFE6]/12" aria-hidden="true" />
                <span className="px-3 bg-[#242722] text-[11px] font-mono uppercase tracking-wider text-[#B8B1A5] shrink-0">
                  or email & password
                </span>
                <span className="h-px w-full bg-[#F4EFE6]/12" aria-hidden="true" />
              </div>
            </>
          )}

          {mode === 'register' && (
            <div className="grid grid-cols-2 gap-2.5 p-1 rounded-xl bg-[#1A1C18] border border-[#F4EFE6]/14">
              <button
                type="button"
                onClick={() => setAccountType('student')}
                className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  accountType === 'student'
                    ? 'bg-[#F4EFE6] text-[#1A1C18]'
                    : 'text-[#B8B1A5] hover:text-[#F4EFE6]'
                }`}
              >
                <GraduationCap className="w-3.5 h-3.5" />
                <span>Student</span>
              </button>
              <button
                type="button"
                onClick={() => setAccountType('landlord')}
                className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  accountType === 'landlord'
                    ? 'bg-[#C9894B] text-[#1A1C18]'
                    : 'text-[#B8B1A5] hover:text-[#F4EFE6]'
                }`}
              >
                <Building2 className="w-3.5 h-3.5" />
                <span>Landlord</span>
              </button>
            </div>
          )}

          {mode === 'admin_claim' && (
            <div className="p-3 rounded-xl bg-[#1A1C18] border border-[#C9894B]/35 flex items-start gap-2.5 text-xs">
              <ShieldCheck className="w-4 h-4 text-[#C9894B] shrink-0 mt-0.5" />
              <span className="text-[#B8B1A5]">
                Enter the designated CampusStay administrator email and choose a strong password (minimum 8 characters) to lock initial moderation setup.
              </span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === 'register' && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-[#F4EFE6] mb-1">
                    Full name
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Amina Hassan"
                    className="w-full px-3 py-2 text-sm bg-[#1A1C18] border border-[#F4EFE6]/18 rounded-lg text-[#F4EFE6] placeholder-[#B8B1A5]/60 focus:outline-none focus:border-[#C9894B]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#F4EFE6] mb-1">
                      Phone number
                    </label>
                    <input
                      type="tel"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      placeholder="+254 712 345 678"
                      className="w-full px-3 py-2 text-sm bg-[#1A1C18] border border-[#F4EFE6]/18 rounded-lg text-[#F4EFE6] placeholder-[#B8B1A5]/60 focus:outline-none focus:border-[#C9894B]"
                    />
                  </div>
                  {accountType === 'student' && (
                    <div>
                      <label className="block text-xs font-semibold text-[#F4EFE6] mb-1">
                        University
                      </label>
                      <select
                        value={university}
                        onChange={(e) => setUniversity(e.target.value)}
                        className="w-full px-3 py-2 text-sm bg-[#1A1C18] border border-[#F4EFE6]/18 rounded-lg text-[#F4EFE6] focus:outline-none focus:border-[#C9894B]"
                      >
                        {universities.map((u) => (
                          <option key={u.id} value={u.name}>
                            {u.shortName} · {u.county}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              </>
            )}

            {mode === 'forgot_password' && (
              <p className="text-xs text-[#B8B1A5] leading-relaxed">
                Enter your registered student or landlord email address. If your account is eligible, we&apos;ll send a single-use reset link valid for 30 minutes.
              </p>
            )}

            {mode !== 'reset_password' && (
              <div>
                <label className="block text-xs font-semibold text-[#F4EFE6] mb-1">
                  Email address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={
                    mode === 'admin_claim'
                      ? 'Designated admin email'
                      : accountType === 'student'
                      ? 'student@university.ac.ke'
                      : 'landlord@example.co.ke'
                  }
                  className="w-full px-3 py-2 text-sm bg-[#1A1C18] border border-[#F4EFE6]/18 rounded-lg text-[#F4EFE6] placeholder-[#B8B1A5]/60 focus:outline-none focus:border-[#C9894B]"
                />
              </div>
            )}

            {mode === 'reset_password' && (
              <div>
                <label className="block text-xs font-semibold text-[#F4EFE6] mb-1">
                  Reset code
                </label>
                <input
                  type="text"
                  required
                  value={resetToken}
                  onChange={(e) => setResetToken(e.target.value)}
                  placeholder="Paste the reset code from your email"
                  className="w-full px-3 py-2 text-sm font-mono bg-[#1A1C18] border border-[#F4EFE6]/18 rounded-lg text-[#F4EFE6] placeholder-[#B8B1A5]/60 focus:outline-none focus:border-[#C9894B]"
                />
              </div>
            )}

            {mode !== 'forgot_password' && (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-[#F4EFE6]">
                    {mode === 'reset_password' ? 'New password' : 'Password'}
                  </label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => {
                        setMode('forgot_password');
                        setPassword('');
                        setErrorMsg('');
                        setSuccessMsg('');
                      }}
                      className="text-[11px] font-medium text-[#C9894B] hover:underline cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <input
                  type="password"
                  minLength={mode === 'admin_claim' ? 8 : 6}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'admin_claim' ? 'Minimum 8 characters' : 'Minimum 6 characters'}
                  className="w-full px-3 py-2 text-sm bg-[#1A1C18] border border-[#F4EFE6]/18 rounded-lg text-[#F4EFE6] placeholder-[#B8B1A5]/60 focus:outline-none focus:border-[#C9894B]"
                />
              </div>
            )}

            {errorMsg && (
              <div className="p-3 rounded-lg bg-rose-950/60 border border-rose-400/40 text-xs text-rose-200 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-300" />
                <span>{errorMsg}</span>
              </div>
            )}

            {successMsg && (
              <div className="p-3 rounded-lg bg-emerald-950/60 border border-[#4ADE80]/40 text-xs text-[#4ADE80] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-xl bg-[#F4EFE6] hover:bg-[#C9894B] text-[#1A1C18] font-bold text-sm transition-colors disabled:opacity-50 cursor-pointer"
            >
              {submitting
                ? 'Please wait...'
                : mode === 'forgot_password'
                ? 'Send Reset Link'
                : mode === 'reset_password'
                ? 'Update Password & Sign In'
                : mode === 'admin_claim'
                ? 'Claim Administrator Setup'
                : mode === 'login'
                ? 'Sign In to CampusStay'
                : `Create ${accountType === 'landlord' ? 'Landlord' : 'Student'} Account`}
            </button>
          </form>

          <div className="flex flex-col items-center gap-2 text-center">
            <button
              type="button"
              onClick={() => {
                setMode((m) =>
                  m === 'register' || m === 'forgot_password' || m === 'reset_password'
                    ? 'login'
                    : 'register'
                );
                setErrorMsg('');
                setSuccessMsg('');
              }}
              className="text-xs font-medium text-[#B8B1A5] hover:text-[#C9894B] underline underline-offset-4 cursor-pointer"
            >
              {mode === 'register' || mode === 'forgot_password' || mode === 'reset_password'
                ? 'Back to sign in'
                : 'Need an account? Register as Student or Landlord'}
            </button>

            {adminRequiresClaim && mode !== 'admin_claim' && (
              <button
                type="button"
                onClick={() => {
                  setMode('admin_claim');
                  setPassword('');
                  setErrorMsg('');
                  setSuccessMsg('');
                }}
                className="text-[11px] font-mono text-[#C9894B] hover:underline cursor-pointer"
              >
                First-time Administrator Setup
              </button>
            )}
          </div>

          <div className="pt-4 border-t border-[#F4EFE6]/12 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-[#B8B1A5]">
            <span>Need onboarding or KYC help?</span>
            <div className="flex flex-wrap items-center gap-2.5 font-mono text-[#F4EFE6]">
              <a
                href="mailto:jacksonkipchumba001@gmail.com?subject=CampusStay%20Support"
                className="text-[#C9894B] hover:underline"
              >
                jacksonkipchumba001@gmail.com
              </a>
              <span aria-hidden="true">·</span>
              <a href="tel:+254706181466" className="hover:text-[#C9894B] transition-colors">
                +254706181466
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

