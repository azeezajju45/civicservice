import React, { useState } from 'react';
import { RAICHUR_WARDS, getWardById } from '../data/raichurCatalog';
import { CitizenUser, ComplaintRecord, Language } from '../types/civic';
import { extractLast10Digits } from '../utils/workflowEngine';
import { StatusBadge } from './StatusBadges';
import {
  AlertTriangle,
  CheckCircle2,
  KeyRound,
  LogIn,
  LogOut,
  MessageSquare,
  Phone,
  PlusCircle,
  User,
  UserPlus,
} from 'lucide-react';

interface CitizenAuthPanelProps {
  lang: Language;
  loggedInCitizen: CitizenUser | null;
  seedCitizens: CitizenUser[];
  complaints: ComplaintRecord[];
  onLogin: (params: { identifier: string; password: string }) => Promise<CitizenUser>;
  onRegister: (params: {
    fullName: string;
    phone: string;
    wardId: string;
    email?: string;
    defaultSmsConsent: boolean;
    defaultWhatsappConsent: boolean;
    password: string;
  }) => Promise<CitizenUser>;
  onLogout: () => void;
  onStartReport: () => void;
  onOpenComplaint: (trackingNumber: string, phone: string) => void;
}

export const CitizenAuthPanel: React.FC<CitizenAuthPanelProps> = ({
  lang,
  loggedInCitizen,
  seedCitizens,
  complaints,
  onLogin,
  onRegister,
  onLogout,
  onStartReport,
  onOpenComplaint,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Login fields
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Register fields
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [wardId, setWardId] = useState(RAICHUR_WARDS[2].id);
  const [email, setEmail] = useState('');
  const [smsConsent, setSmsConsent] = useState(true);
  const [waConsent, setWaConsent] = useState(true);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setBusy(true);
    try {
      await onLogin({ identifier: loginIdentifier, password: loginPassword });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Login failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (password !== confirmPassword) {
      setErrorMsg(
        lang === 'kn' ? 'ಪಾಸ್‌ವರ್ಡ್‌ಗಳು ಹೊಂದಿಕೆಯಾಗುತ್ತಿಲ್ಲ.' : 'Passwords do not match.'
      );
      return;
    }
    setBusy(true);
    try {
      await onRegister({
        fullName,
        phone,
        wardId,
        email,
        defaultSmsConsent: smsConsent,
        defaultWhatsappConsent: waConsent,
        password,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setBusy(false);
    }
  };

  if (loggedInCitizen) {
    const myPhone10 = extractLast10Digits(loggedInCitizen.phone);
    const myReports = complaints.filter(
      (c) =>
        c.citizen.citizenUserId === loggedInCitizen.id ||
        extractLast10Digits(c.citizen.phone) === myPhone10
    );
    const homeWard = getWardById(loggedInCitizen.wardId);

    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <section className="rounded-2xl border border-white/75 bg-white/65 p-5 shadow-sm backdrop-blur-[2px] sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#efe7d6] pb-4">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#0f5132] text-white">
                <User className="h-6 w-6" />
              </div>
              <div>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-900">
                  <CheckCircle2 className="h-3 w-3" />
                  {lang === 'kn' ? 'ನಾಗರಿಕ ಖಾತೆ ಲಾಗಿನ್ ಆಗಿದೆ' : 'Signed In Citizen Account'}
                </span>
                <h2 className="mt-1 text-xl font-extrabold text-[#17211d]">
                  {loggedInCitizen.fullName}
                </h2>
                <p className="text-xs text-[#4b5a53]">
                  <span className="font-mono font-semibold text-[#0f5132]">
                    {loggedInCitizen.phone}
                  </span>{' '}
                  · {lang === 'kn' ? homeWard.nameKn : homeWard.nameEn}
                  {loggedInCitizen.email ? ` · ${loggedInCitizen.email}` : ''}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onStartReport}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#c6922c] px-4 py-2 text-xs font-extrabold text-[#17211d] hover:bg-[#d8a43b]"
              >
                <PlusCircle className="h-4 w-4" />
                <span>{lang === 'kn' ? 'ಹೊಸ ದೂರು ಸಲ್ಲಿಸಿ' : 'Report an Issue'}</span>
              </button>
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#cfc3aa] bg-white px-4 py-2 text-xs font-bold text-[#7f1d1d] hover:bg-red-50"
              >
                <LogOut className="h-4 w-4" />
                <span>{lang === 'kn' ? 'ಲಾಗ್ ಔಟ್' : 'Sign Out'}</span>
              </button>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-3 text-xs text-[#4b5a53]">
            <span className="rounded-lg bg-white/65 px-3 py-1.5 border border-[#e2d8c5]">
              SMS Default: <strong>{loggedInCitizen.defaultSmsConsent ? 'Opted In' : 'Off'}</strong>
            </span>
            <span className="rounded-lg bg-white/65 px-3 py-1.5 border border-[#e2d8c5]">
              WhatsApp Default:{' '}
              <strong>{loggedInCitizen.defaultWhatsappConsent ? 'Opted In' : 'Off'}</strong>
            </span>
          </div>
        </section>

        <section className="rounded-2xl border border-white/75 bg-white/65 p-5 shadow-sm backdrop-blur-[2px] sm:p-6">
          <h3 className="text-base font-extrabold text-[#0f5132]">
            {lang === 'kn' ? 'ನನ್ನ ಸಲ್ಲಿಸಿದ ದೂರುಗಳು' : 'My Submitted Civic Reports'} ({myReports.length})
          </h3>
          {myReports.length === 0 ? (
            <p className="mt-3 text-xs text-[#5e6d65]">
              {lang === 'kn'
                ? 'ನಿಮ್ಮ ಖಾತೆಯಿಂದ ಇನ್ನೂ ಯಾವುದೇ ದೂರು ಸಲ್ಲಿಸಲಾಗಿಲ್ಲ.'
                : 'No civic reports linked to this mobile number yet.'}
            </p>
          ) : (
            <div className="mt-3 space-y-2.5">
              {myReports.map((cmp) => (
                <div
                  key={cmp.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#e2d8c5] bg-white/60 p-3.5 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-extrabold text-[#0f5132]">
                        {cmp.trackingNumber}
                      </span>
                      <StatusBadge status={cmp.status} lang={lang} />
                    </div>
                    <p className="mt-1 font-bold text-[#17211d]">{cmp.title}</p>
                    <p className="text-[#4b5a53]">
                      {cmp.wardName} · {cmp.nearbyLandmark}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenComplaint(cmp.trackingNumber, cmp.citizen.phone)}
                    className="rounded-lg bg-[#0f5132] px-3.5 py-2 font-bold text-white hover:bg-[#0a3822]"
                  >
                    {lang === 'kn' ? 'ವಿವರ / ದೃಢೀಕರಣ ತೆರೆಯಿರಿ' : 'Track & Feedback →'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="rounded-2xl border border-white/75 bg-white/65 p-5 shadow-sm backdrop-blur-[2px] sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#efe7d6] pb-4">
          <div>
            <h2 className="text-xl font-extrabold text-[#0f5132]">
              {lang === 'kn'
                ? 'ನಾಗರಿಕ ಖಾತೆ — ಲಾಗಿನ್ ಮತ್ತು ನೋಂದಣಿ'
                : 'Citizen Portal — Sign In or Register'}
            </h2>
            <p className="mt-0.5 text-xs text-[#4b5a53]">
              {lang === 'kn'
                ? 'ನಿಮ್ಮ ದೂರುಗಳನ್ನು ಒಂದೇ ಕಡೆ ಟ್ರ್ಯಾಕ್ ಮಾಡಲು ಮತ್ತು ವಿವರಗಳನ್ನು ಸ್ವಯಂ-ತುಂಬಲು ಖಾತೆ ತೆರೆಯಿರಿ.'
                : 'Register or sign in to auto-fill contact details on new reports and access all your submissions.'}
            </p>
          </div>
          <div className="inline-flex rounded-xl border border-[#cfc3aa] bg-white/60 p-1">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setErrorMsg(null);
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold ${
                mode === 'login' ? 'bg-[#0f5132] text-white' : 'text-[#4b5a53]'
              }`}
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>{lang === 'kn' ? 'ಲಾಗಿನ್' : 'Sign In'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setErrorMsg(null);
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold ${
                mode === 'register' ? 'bg-[#0f5132] text-white' : 'text-[#4b5a53]'
              }`}
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>{lang === 'kn' ? 'ನೋಂದಣಿ' : 'Register'}</span>
            </button>
          </div>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="mt-4 flex items-center gap-2 rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-900"
          >
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {mode === 'login' ? (
          <form onSubmit={handleLoginSubmit} className="mt-4 space-y-4">
            <div>
              <label htmlFor="cit-login-id" className="block text-xs font-bold text-[#17211d]">
                {lang === 'kn' ? 'ಮೊಬೈಲ್ ಸಂಖ್ಯೆ ಅಥವಾ ಇಮೇಲ್' : 'Registered Mobile Number or Email'}
              </label>
              <input
                id="cit-login-id"
                type="text"
                required
                value={loginIdentifier}
                onChange={(e) => setLoginIdentifier(e.target.value)}
                placeholder="98450 11223"
                className="mt-1 w-full rounded-xl border border-[#cfc3aa] px-3.5 py-2.5 text-sm focus:border-[#0f5132] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="cit-login-pw" className="block text-xs font-bold text-[#17211d]">
                {lang === 'kn' ? 'ಪಾಸ್‌ವರ್ಡ್' : 'Password'}
              </label>
              <input
                id="cit-login-pw"
                type="password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="••••••••"
                className="mt-1 w-full rounded-xl border border-[#cfc3aa] px-3.5 py-2.5 text-sm focus:border-[#0f5132] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0f5132] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#0a3822] disabled:opacity-60"
            >
              <KeyRound className="h-4 w-4" />
              <span>{busy ? 'Signing in...' : lang === 'kn' ? 'ಲಾಗಿನ್ ಆಗಿ' : 'Sign In as Citizen'}</span>
            </button>

            {/* Demo Citizen Quick Sign-In Helper */}
            <details className="rounded-xl border border-[#e2d8c5] bg-white/60 p-3 text-xs">
              <summary className="cursor-pointer font-bold text-[#5c3d04]">
                {lang === 'kn'
                  ? 'ಡೆಮೋ ಪರೀಕ್ಷೆ: ಮಾದರಿ ನಾಗರಿಕ ಖಾತೆಗಳು (ಪಾಸ್‌ವರ್ಡ್: Citizen@123)'
                  : 'Demo helper: Sign in with a sample citizen account'}
              </summary>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {seedCitizens.slice(0, 3).map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={async () => {
                      setErrorMsg(null);
                      try {
                        await onLogin({ identifier: u.phone, password: 'Citizen@123' });
                      } catch (err) {
                        setErrorMsg(err instanceof Error ? err.message : 'Demo login failed');
                      }
                    }}
                    className="rounded-lg border border-[#cfc3aa] bg-white px-2.5 py-1.5 font-semibold text-[#0f5132] hover:bg-[#e8f3ed]"
                  >
                    {u.fullName} ({u.phone})
                  </button>
                ))}
              </div>
            </details>
          </form>
        ) : (
          <form onSubmit={handleRegisterSubmit} className="mt-4 space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="cit-reg-name" className="block text-xs font-bold text-[#17211d]">
                  {lang === 'kn' ? 'ಪೂರ್ಣ ಹೆಸರು *' : 'Full Name *'}
                </label>
                <input
                  id="cit-reg-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Ramesh Kulkarni"
                  className="mt-1 w-full rounded-xl border border-[#cfc3aa] px-3 py-2 text-sm focus:border-[#0f5132] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="cit-reg-phone" className="block text-xs font-bold text-[#17211d]">
                  {lang === 'kn' ? '10 ಅಂಕಿಯ ಮೊಬೈಲ್ ಸಂಖ್ಯೆ *' : '10-Digit Mobile Number *'}
                </label>
                <input
                  id="cit-reg-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="98450 55667"
                  className="mt-1 w-full rounded-xl border border-[#cfc3aa] px-3 py-2 text-sm focus:border-[#0f5132] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="cit-reg-ward" className="block text-xs font-bold text-[#17211d]">
                  {lang === 'kn' ? 'ರಾಯಚೂರು ವಾರ್ಡ್' : 'Home Raichur Ward'}
                </label>
                <select
                  id="cit-reg-ward"
                  value={wardId}
                  onChange={(e) => setWardId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#cfc3aa] bg-white px-3 py-2 text-sm focus:border-[#0f5132] focus:outline-none"
                >
                  {RAICHUR_WARDS.map((w) => (
                    <option key={w.id} value={w.id}>
                      {lang === 'kn' ? w.nameKn : w.nameEn}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="cit-reg-email" className="block text-xs font-bold text-[#17211d]">
                  {lang === 'kn' ? 'ಇಮೇಲ್ (ಐಚ್ಛಿಕ)' : 'Email (Optional)'}
                </label>
                <input
                  id="cit-reg-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="citizen@example.in"
                  className="mt-1 w-full rounded-xl border border-[#cfc3aa] px-3 py-2 text-sm focus:border-[#0f5132] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="cit-reg-pw" className="block text-xs font-bold text-[#17211d]">
                  {lang === 'kn' ? 'ಪಾಸ್‌ವರ್ಡ್ (ಕನಿಷ್ಠ 6 ಅಕ್ಷರ) *' : 'Password (min 6 chars) *'}
                </label>
                <input
                  id="cit-reg-pw"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#cfc3aa] px-3 py-2 text-sm focus:border-[#0f5132] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="cit-reg-pw2" className="block text-xs font-bold text-[#17211d]">
                  {lang === 'kn' ? 'ಪಾಸ್‌ವರ್ಡ್ ದೃಢೀಕರಿಸಿ *' : 'Confirm Password *'}
                </label>
                <input
                  id="cit-reg-pw2"
                  type="password"
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#cfc3aa] px-3 py-2 text-sm focus:border-[#0f5132] focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-2 rounded-xl border border-[#e2d8c5] bg-white/60 p-3 text-xs">
              <label className="flex items-center gap-2 font-semibold text-[#17211d]">
                <input
                  type="checkbox"
                  checked={smsConsent}
                  onChange={(e) => setSmsConsent(e.target.checked)}
                  className="h-4 w-4 accent-[#0f5132]"
                />
                <Phone className="h-3.5 w-3.5 text-[#0f5132]" />
                <span>
                  {lang === 'kn'
                    ? 'ಡೀಫಾಲ್ಟ್ SMS ನವೀಕರಣಗಳಿಗೆ ಸಮ್ಮತಿ'
                    : 'Enable default SMS notifications on my reports'}
                </span>
              </label>
              <label className="flex items-center gap-2 font-semibold text-[#17211d]">
                <input
                  type="checkbox"
                  checked={waConsent}
                  onChange={(e) => setWaConsent(e.target.checked)}
                  className="h-4 w-4 accent-[#0f5132]"
                />
                <MessageSquare className="h-3.5 w-3.5 text-emerald-700" />
                <span>
                  {lang === 'kn'
                    ? 'ಡೀಫಾಲ್ಟ್ WhatsApp ನವೀಕರಣಗಳಿಗೆ ಸಮ್ಮತಿ'
                    : 'Enable default WhatsApp notifications on my reports'}
                </span>
              </label>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0f5132] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#0a3822] disabled:opacity-60"
            >
              <UserPlus className="h-4 w-4" />
              <span>
                {busy
                  ? 'Registering...'
                  : lang === 'kn'
                  ? 'ನಾಗರಿಕ ಖಾತೆ ನೋಂದಾಯಿಸಿ'
                  : 'Create Citizen Account'}
              </span>
            </button>
          </form>
        )}

        <p className="mt-4 border-t border-[#efe7d6] pt-3 text-[11px] text-[#5e6d65]">
          {lang === 'kn'
            ? 'ಮಾದರಿ ಸೂಚನೆ: ನಾಗರಿಕ ಖಾತೆಗಳು ಈ ಬ್ರೌಸರ್‌ನ ಸ್ಥಳೀಯ ಸಂಗ್ರಹಣೆಯಲ್ಲಿ ಉಳಿಯುತ್ತವೆ.'
            : 'Prototype notice: Citizen accounts and sessions are stored locally in this browser and do not sync across devices.'}
        </p>
      </div>
    </div>
  );
};
