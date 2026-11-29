import React, { useState, useEffect } from 'react';
import { X, Building2, CheckCircle2, AlertCircle, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import type { University, UserRole } from '../types.ts';

interface AccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  universities: University[];
  initialMode?: 'login' | 'register';
  initialAccountType?: 'student' | 'landlord';
  onAuthSuccess?: (role: UserRole) => void;
}

export const AccountModal: React.FC<AccountModalProps> = ({
  isOpen,
  onClose,
  universities,
  initialMode = 'login',
  initialAccountType = 'landlord',
  onAuthSuccess
}) => {
  const {
    currentUser,
    isFirebaseAuthenticated,
    signInWithGoogle,
    login,
    register,
    logout
  } = useAuth();

  const [accountType, setAccountType] = useState<'student' | 'landlord'>(initialAccountType);
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [university, setUniversity] = useState(universities[0]?.name || 'Strathmore University');
  const [password, setPassword] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setAccountType(initialAccountType);
      setErrorMsg('');
      setSuccessMsg('');
    }
  }, [isOpen, initialMode, initialAccountType]);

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
      }, 350);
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
      if (mode === 'login') {
        await login(email.trim());
        setSuccessMsg('Signed in to CampusStay.');
        setTimeout(() => {
          onClose();
          if (onAuthSuccess) onAuthSuccess(accountType);
        }, 350);
      } else {
        await register({
          email: email.trim(),
          fullName: fullName.trim(),
          role: accountType,
          phoneNumber: phoneNumber.trim() || undefined,
          university: accountType === 'student' ? university : undefined
        });
        setSuccessMsg('CampusStay account created and signed in.');
        setTimeout(() => {
          onClose();
          if (onAuthSuccess) onAuthSuccess(accountType);
        }, 350);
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
              CampusStay Landlord Portal
            </p>
            <h2
              id="campus-stay-auth-title"
              className="text-lg font-semibold font-display text-[#F4EFE6]"
            >
              {mode === 'login' ? 'Sign In to List Properties' : 'Create Landlord Account to List Property'}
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
          {isFirebaseAuthenticated && (
            <div className="p-3.5 rounded-xl bg-[#1A1C18] border border-[#F4EFE6]/14 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#F4EFE6] truncate">{currentUser.fullName}</p>
                <p className="text-[11px] text-[#4ADE80] font-medium truncate">
                  Signed in with Google · {currentUser.email}
                </p>
              </div>
              <button
                type="button"
                onClick={() => logout()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#F4EFE6]/18 bg-[#242722] hover:bg-[#2E322B] text-xs font-semibold text-[#F4EFE6] cursor-pointer shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          )}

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
              or email
            </span>
            <span className="h-px w-full bg-[#F4EFE6]/12" aria-hidden="true" />
          </div>

          <div className="p-3 rounded-xl bg-[#1A1C18] border border-[#F4EFE6]/14 flex items-center gap-2.5 text-xs">
            <Building2 className="w-4 h-4 text-[#C9894B] shrink-0" />
            <span className="text-[#B8B1A5]">
              Landlord accounts are required only to publish properties, confirm 30-day vacancies, and verify KYC ownership.
            </span>
          </div>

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
                  accountType === 'student'
                    ? 'brian.omondi@students.strathmore.edu'
                    : 'mwangi.properties@gmail.com'
                }
                className="w-full px-3 py-2 text-sm bg-[#1A1C18] border border-[#F4EFE6]/18 rounded-lg text-[#F4EFE6] placeholder-[#B8B1A5]/60 focus:outline-none focus:border-[#C9894B]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#F4EFE6] mb-1">
                Password
              </label>
              <input
                type="password"
                minLength={6}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full px-3 py-2 text-sm bg-[#1A1C18] border border-[#F4EFE6]/18 rounded-lg text-[#F4EFE6] placeholder-[#B8B1A5]/60 focus:outline-none focus:border-[#C9894B]"
              />
            </div>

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
                ? 'Connecting...'
                : mode === 'login'
                ? 'Sign In to CampusStay'
                : `Create ${accountType === 'landlord' ? 'Landlord' : 'Student'} Account`}
            </button>
          </form>

          <div className="text-center">
            <button
              type="button"
              onClick={() => {
                setMode((m) => (m === 'login' ? 'register' : 'login'));
                setErrorMsg('');
                setSuccessMsg('');
              }}
              className="text-xs font-medium text-[#B8B1A5] hover:text-[#C9894B] underline underline-offset-4 cursor-pointer"
            >
              {mode === 'login'
                ? 'Register a new landlord account to list properties'
                : 'Already have a landlord account? Sign in'}
            </button>
          </div>

          <div className="pt-4 border-t border-[#F4EFE6]/12 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-[#B8B1A5]">
            <span>Need landlord onboarding or KYC help?</span>
            <div className="flex flex-wrap items-center gap-2.5 font-mono text-[#F4EFE6]">
              <a
                href="mailto:jacksonkipchumba001@gmail.com?subject=CampusStay%20Landlord%20Onboarding"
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
