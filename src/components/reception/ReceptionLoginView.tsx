import React, { useState } from 'react';
import { ArrowLeft, Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react';
import {
  loginReception,
  ReceptionStaffMember,
  setReceptionToken,
  setupReceptionAdmin,
} from '../../services/api';

interface ReceptionLoginViewProps {
  setupRequired: boolean;
  envConfigured: boolean;
  onAuthenticated: (staff: ReceptionStaffMember, token: string) => void;
  onExitToSite: () => void;
}

export const ReceptionLoginView: React.FC<ReceptionLoginViewProps> = ({
  setupRequired,
  envConfigured,
  onAuthenticated,
  onExitToSite,
}) => {
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('Reception Manager');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await loginReception({
        username: username.trim() || undefined,
        password,
      });
      setReceptionToken(res.token);
      setPassword('');
      onAuthenticated(res.staff, res.token);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setBusy(false);
    }
  };

  const handleSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      const res = await setupReceptionAdmin({
        displayName: displayName.trim() || 'Reception Manager',
        username: username.trim().toLowerCase() || 'manager',
        password,
      });
      setReceptionToken(res.token);
      setPassword('');
      setConfirmPassword('');
      onAuthenticated(res.staff, res.token);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to initialize portal.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#161311] text-[#F5F1EA] flex flex-col justify-between p-6">
      <div className="max-w-7xl w-full mx-auto flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="w-9 h-9 rounded-full border border-[#DFBF86]/60 text-[#DFBF86] flex items-center justify-center font-serif text-lg">
            H
          </span>
          <div>
            <p className="font-serif text-xl tracking-[0.02em] leading-none">
              Haven Hotel Reception
            </p>
            <p className="text-[10px] uppercase tracking-[0.18em] text-[#A99E90] mt-1">
              Staff Management Portal
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onExitToSite}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-white/15 text-xs text-[#D4CCC0] hover:text-white hover:border-[#C8A56A] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.6} />
          Public Site
        </button>
      </div>

      <div className="w-full max-w-md mx-auto my-12">
        <div className="rounded-3xl bg-[#FCFBF8] text-[#1D1916] shadow-2xl border border-[#DED7CA] p-8 sm:p-10">
          <div className="flex items-center justify-center w-12 h-12 rounded-2xl bg-[#EFEBE3] text-[#947139] mb-6">
            {setupRequired ? (
              <ShieldCheck className="w-5 h-5" strokeWidth={1.6} />
            ) : (
              <Lock className="w-5 h-5" strokeWidth={1.6} />
            )}
          </div>

          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#947139]">
            {setupRequired ? 'First-Run Security Setup' : 'Authorized Personnel Only'}
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl text-[#1D1916] mt-2 leading-tight">
            {setupRequired ? 'Initialize Reception Access' : 'Haven Hotel Reception'}
          </h1>
          <p className="text-xs text-[#6B6156] mt-2 leading-relaxed">
            {setupRequired
              ? 'No server password is configured yet. Set the initial manager password below—it will be hashed and locked on the server immediately.'
              : envConfigured
                ? 'Enter your authorized reception credentials to access reservations, check-ins, and room inventory.'
                : 'Sign in with your reception password or staff username to manage bookings and front-desk operations.'}
          </p>

          {setupRequired ? (
            <form onSubmit={handleSetup} className="mt-7 space-y-4">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-[#6B6156] mb-1.5">
                  Manager Name
                </label>
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-white border border-[#CFC7BA] text-sm text-[#1D1916]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-[#6B6156] mb-1.5">
                  Username
                </label>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="manager"
                  className="w-full px-4 py-3 rounded-xl bg-white border border-[#CFC7BA] text-sm text-[#1D1916]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-[#6B6156] mb-1.5">
                  Initial Access Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter initial reception password"
                    className="w-full px-4 py-3 pr-11 rounded-xl bg-white border border-[#CFC7BA] text-sm text-[#1D1916]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B6156] hover:text-[#1D1916] cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" strokeWidth={1.6} />
                    ) : (
                      <Eye className="w-4 h-4" strokeWidth={1.6} />
                    )}
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-[#6B6156] mb-1.5">
                  Confirm Password
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="w-full px-4 py-3 rounded-xl bg-white border border-[#CFC7BA] text-sm text-[#1D1916]"
                />
              </div>

              {error && (
                <div role="alert" className="px-4 py-2.5 rounded-xl bg-[#F9F0F0] border border-[#E6CECE] text-xs text-[#8B3A3A]">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full py-3.5 rounded-full bg-[#1D1916] text-[#FCFBF8] text-xs font-semibold tracking-[0.06em] hover:bg-[#2E2823] transition-colors cursor-pointer disabled:opacity-60"
              >
                {busy ? 'Securing Portal...' : 'Set Password & Open Portal'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleLogin} className="mt-7 space-y-4">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-[#6B6156] mb-1.5">
                  Staff Username (Optional)
                </label>
                <input
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Leave blank for desk password login"
                  className="w-full px-4 py-3 rounded-xl bg-white border border-[#CFC7BA] text-sm text-[#1D1916]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-[#6B6156] mb-1.5">
                  Access Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter reception password"
                    className="w-full px-4 py-3 pr-11 rounded-xl bg-white border border-[#CFC7BA] text-sm text-[#1D1916]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B6156] hover:text-[#1D1916] cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" strokeWidth={1.6} />
                    ) : (
                      <Eye className="w-4 h-4" strokeWidth={1.6} />
                    )}
                  </button>
                </div>
              </div>

              {error && (
                <div role="alert" className="px-4 py-2.5 rounded-xl bg-[#F9F0F0] border border-[#E6CECE] text-xs text-[#8B3A3A]">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full py-3.5 rounded-full bg-[#1D1916] text-[#FCFBF8] text-xs font-semibold tracking-[0.06em] hover:bg-[#2E2823] transition-colors cursor-pointer disabled:opacity-60"
              >
                {busy ? 'Verifying Access...' : 'Sign In to Reception'}
              </button>
            </form>
          )}
        </div>
      </div>

      <p className="text-center text-[11px] text-[#8A7E71]">
        Haven Hotel · Geja Sefer, Lideta, Addis Ababa · Encrypted server-side session
      </p>
    </div>
  );
};
