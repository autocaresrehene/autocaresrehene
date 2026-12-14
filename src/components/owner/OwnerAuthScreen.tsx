import React, { useEffect, useState } from 'react';
import { ArrowLeft, KeyRound, Loader2, Lock, ShieldCheck } from 'lucide-react';
import type { TranslationBundle } from '../../i18n/translations';

export interface OwnerAuthSession {
  token: string;
  email: string;
  mustChangePassword: boolean;
  authMethod: 'password';
}

interface OwnerAuthScreenProps {
  t: TranslationBundle;
  session: OwnerAuthSession | null;
  onAuthenticated: (session: OwnerAuthSession) => void;
  onBackToBooking: () => void;
}

export const OwnerAuthScreen: React.FC<OwnerAuthScreenProps> = ({
  t,
  session,
  onAuthenticated,
  onBackToBooking,
}) => {
  const [statusLoading, setStatusLoading] = useState(true);
  const [hasOwners, setHasOwners] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/auth/status')
      .then((r) => r.json())
      .then((data) => {
        if (!active) return;
        setHasOwners(Boolean(data.hasOwners || data.envConfigured));
      })
      .catch(() => {
        if (active) setHasOwners(true);
      })
      .finally(() => {
        if (active) setStatusLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const endpoint = hasOwners ? '/api/auth/login' : '/api/auth/claim';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Authentication failed.');

      onAuthenticated({
        token: data.token,
        email: data.user.email,
        mustChangePassword: Boolean(data.user.mustChangePassword),
        authMethod: 'password',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) return;
    setError(null);
    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.token}`,
        },
        body: JSON.stringify({ newPassword }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update password.');

      onAuthenticated({
        token: data.token,
        email: data.user.email,
        mustChangePassword: false,
        authMethod: 'password',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Password change failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#F4F6FB] via-[#FBF9F6] to-[#FFF4EC] flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="flex items-center justify-between">
          <img
            src="/assets/aistudio/autocares_rehene_png_1483a4bb.png"
            alt="AUTOCARES REHENE"
            className="h-8 w-auto object-contain"
          />
          <button
            type="button"
            onClick={onBackToBooking}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-600 hover:text-[#FF5C00] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{t.dashboard.backToBooking}</span>
          </button>
        </div>

        <div className="bg-white border border-neutral-200/90 rounded-2xl p-6 sm:p-8 shadow-[0_20px_50px_-24px_rgba(15,23,42,0.18)]">
          {statusLoading ? (
            <div className="py-12 flex justify-center">
              <Loader2 className="w-6 h-6 text-[#FF5C00] animate-spin" />
            </div>
          ) : session && session.mustChangePassword ? (
            <form onSubmit={handleChangePassword} className="space-y-5">
              <div className="space-y-1.5">
                <div className="w-10 h-10 rounded-xl bg-[#FFF5EF] text-[#FF5C00] flex items-center justify-center mb-3">
                  <KeyRound className="w-5 h-5" />
                </div>
                <h1 className="text-xl font-bold text-[#0D0D0F]">{t.dashboard.changePwdTitle}</h1>
                <p className="text-sm text-neutral-600">{t.dashboard.changePwdSubtitle}</p>
              </div>

              <div>
                <label
                  htmlFor="new-owner-password"
                  className="block text-sm font-medium text-[#111317] mb-1.5"
                >
                  {t.dashboard.newPassword}
                </label>
                <input
                  id="new-owner-password"
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF5C00]/25 focus:border-[#FF5C00]"
                />
              </div>

              <div>
                <label
                  htmlFor="confirm-owner-password"
                  className="block text-sm font-medium text-[#111317] mb-1.5"
                >
                  {t.dashboard.confirmPassword}
                </label>
                <input
                  id="confirm-owner-password"
                  type="password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF5C00]/25 focus:border-[#FF5C00]"
                />
              </div>

              {error && (
                <div
                  role="alert"
                  className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 px-4 text-sm font-semibold text-white bg-gradient-to-r from-[#FF6B00] to-[#E04A00] rounded-xl hover:opacity-95 disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{t.dashboard.updatePwdBtn}</span>
              </button>
            </form>
          ) : (
            <div className="space-y-6">
              <div className="space-y-1.5">
                <div className="w-10 h-10 rounded-xl bg-[#0D0D0F] text-white flex items-center justify-center mb-3">
                  {hasOwners ? (
                    <Lock className="w-5 h-5 text-[#FF5C00]" />
                  ) : (
                    <ShieldCheck className="w-5 h-5 text-[#FF5C00]" />
                  )}
                </div>
                <h1 className="text-xl font-bold text-[#0D0D0F]">
                  {hasOwners ? t.dashboard.loginTitle : t.dashboard.claimTitle}
                </h1>
                <p className="text-sm text-neutral-600">
                  {hasOwners ? t.dashboard.loginSubtitle : t.dashboard.claimSubtitle}
                </p>
              </div>

              <form onSubmit={handlePasswordSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="owner-email"
                    className="block text-sm font-medium text-[#111317] mb-1.5"
                  >
                    {t.dashboard.emailLabel}
                  </label>
                  <input
                    id="owner-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Admin"
                    className="w-full px-3.5 py-2.5 text-sm border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF5C00]/25 focus:border-[#FF5C00]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="owner-password"
                    className="block text-sm font-medium text-[#111317] mb-1.5"
                  >
                    {t.dashboard.passwordLabel}
                  </label>
                  <input
                    id="owner-password"
                    type="password"
                    autoComplete={hasOwners ? 'current-password' : 'new-password'}
                    required
                    minLength={hasOwners ? 1 : 8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={hasOwners ? '••••••••' : 'Minimum 8 characters'}
                    className="w-full px-3.5 py-2.5 text-sm border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF5C00]/25 focus:border-[#FF5C00]"
                  />
                </div>

                {error && (
                  <div
                    role="alert"
                    className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700"
                  >
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 px-4 text-sm font-semibold text-white bg-[#0D0D0F] hover:bg-neutral-800 disabled:opacity-60 rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{hasOwners ? t.dashboard.signInBtn : t.dashboard.claimBtn}</span>
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
