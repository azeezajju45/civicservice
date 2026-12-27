import React, { useState } from 'react';
import { DEPARTMENTS, RAICHUR_WARDS } from '../data/raichurCatalog';
import { ROLE_LABELS, UI_TEXT } from '../i18n/translations';
import { CitizenUser, Language, OfficerAccount, StaffRole } from '../types/civic';
import { RoleBadge } from './StatusBadges';
import {
  AlertTriangle,
  CheckCircle2,
  KeyRound,
  Lock,
  LogIn,
  MessageSquare,
  Phone,
  ShieldCheck,
  User,
  UserPlus,
} from 'lucide-react';

interface AuthGatePageProps {
  lang: Language;
  seedCitizens: CitizenUser[];
  officers: OfficerAccount[];
  onLoginCitizen: (params: { identifier: string; password: string }) => Promise<CitizenUser>;
  onRegisterCitizen: (params: {
    fullName: string;
    phone: string;
    wardId: string;
    email?: string;
    defaultSmsConsent: boolean;
    defaultWhatsappConsent: boolean;
    password: string;
  }) => Promise<CitizenUser>;
  onLoginOfficer: (params: { identifier: string; password: string }) => Promise<OfficerAccount>;
  onRegisterOfficer: (params: {
    name: string;
    nameKn?: string;
    badgeId: string;
    role: StaffRole;
    departmentId: string;
    assignedWardIds: string[];
    designationEn: string;
    phone: string;
    email: string;
    password: string;
  }) => Promise<OfficerAccount>;
}

export const AuthGatePage: React.FC<AuthGatePageProps> = ({
  lang,
  seedCitizens,
  officers,
  onLoginCitizen,
  onRegisterCitizen,
  onLoginOfficer,
  onRegisterOfficer,
}) => {
  const t = UI_TEXT[lang];
  const [portal, setPortal] = useState<'citizen' | 'officer'>('citizen');
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Citizen Login
  const [citLoginId, setCitLoginId] = useState('');
  const [citLoginPw, setCitLoginPw] = useState('');

  // Citizen Register
  const [citName, setCitName] = useState('');
  const [citPhone, setCitPhone] = useState('');
  const [citWardId, setCitWardId] = useState('ward-12');
  const [citEmail, setCitEmail] = useState('');
  const [citSms, setCitSms] = useState(true);
  const [citWa, setCitWa] = useState(true);
  const [citPw, setCitPw] = useState('');
  const [citPw2, setCitPw2] = useState('');

  // Officer Login
  const [offLoginId, setOffLoginId] = useState('');
  const [offLoginPw, setOffLoginPw] = useState('');

  // Officer Register
  const [offName, setOffName] = useState('');
  const [offNameKn, setOffNameKn] = useState('');
  const [offBadge, setOffBadge] = useState('');
  const [offRole, setOffRole] = useState<StaffRole>('service_officer');
  const [offDeptId, setOffDeptId] = useState(DEPARTMENTS[0].id);
  const [offWards, setOffWards] = useState<string[]>(['ward-12', 'ward-18']);
  const [offDesig, setOffDesig] = useState('');
  const [offPhone, setOffPhone] = useState('');
  const [offEmail, setOffEmail] = useState('');
  const [offPw, setOffPw] = useState('');
  const [offPw2, setOffPw2] = useState('');

  const demoOfficers = [
    officers.find((o) => o.id === 'off-elec-1'),
    officers.find((o) => o.id === 'off-sup-eng'),
    officers.find((o) => o.id === 'off-hod-eng'),
    officers.find((o) => o.id === 'off-comm-1'),
  ].filter((o): o is OfficerAccount => Boolean(o));

  const switchPortal = (nextPortal: 'citizen' | 'officer') => {
    setPortal(nextPortal);
    setAuthTab('login');
    setErrorMsg(null);
    setSuccessMsg(null);
  };

  const toggleWard = (wardId: string) => {
    setOffWards((prev) =>
      prev.includes(wardId) ? prev.filter((id) => id !== wardId) : [...prev, wardId]
    );
  };

  const handleCitizenLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setBusy(true);
    try {
      await onLoginCitizen({ identifier: citLoginId, password: citLoginPw });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Login failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleCitizenRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    if (citPw !== citPw2) {
      setErrorMsg(lang === 'kn' ? 'ಪಾಸ್‌ವರ್ಡ್‌ಗಳು ಹೊಂದಿಕೆಯಾಗುತ್ತಿಲ್ಲ.' : 'Passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      const created = await onRegisterCitizen({
        fullName: citName,
        phone: citPhone,
        wardId: citWardId,
        email: citEmail,
        defaultSmsConsent: citSms,
        defaultWhatsappConsent: citWa,
        password: citPw,
      });
      setCitLoginId(created.phone);
      setCitLoginPw('');
      setCitPw('');
      setCitPw2('');
      setAuthTab('login');
      setSuccessMsg(
        lang === 'kn'
          ? 'ನಾಗರಿಕ ಖಾತೆ ರಚಿಸಲಾಗಿದೆ! ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ತೆರೆಯಲು ಈಗ ಲಾಗಿನ್ ಆಗಿ.'
          : 'Account registered! Please sign in below to open your civic dashboard.'
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleOfficerLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setBusy(true);
    try {
      await onLoginOfficer({ identifier: offLoginId, password: offLoginPw });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Officer login failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleOfficerRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    if (offPw !== offPw2) {
      setErrorMsg(lang === 'kn' ? 'ಪಾಸ್‌ವರ್ಡ್‌ಗಳು ಹೊಂದಿಕೆಯಾಗುತ್ತಿಲ್ಲ.' : 'Passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      const created = await onRegisterOfficer({
        name: offName,
        nameKn: offNameKn,
        badgeId: offBadge,
        role: offRole,
        departmentId: offDeptId,
        assignedWardIds: offWards,
        designationEn: offDesig,
        phone: offPhone,
        email: offEmail,
        password: offPw,
      });
      setOffLoginId(created.badgeId);
      setOffLoginPw('');
      setOffPw('');
      setOffPw2('');
      setAuthTab('login');
      setSuccessMsg(
        lang === 'kn'
          ? 'ಅಧಿಕಾರಿ ಖಾತೆ ನೋಂದಾಯಿಸಲಾಗಿದೆ! ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ತೆರೆಯಲು ಈಗ ಲಾಗಿನ್ ಆಗಿ.'
          : 'Officer account registered! Please sign in with your Badge ID and password to open the Officer Dashboard.'
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Officer registration failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl py-2 sm:py-4">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left Identity Card */}
        <section className="rounded-3xl border border-white/80 bg-white/62 p-6 text-[#17211d] shadow-sm backdrop-blur-[3px] lg:col-span-5">
          <div className="flex items-center gap-3.5">
            <div className="rounded-full border-2 border-[#c6922c] bg-white/90 p-1">
              <img
                src="/assets/raichur-city-seal.png"
                alt={t.sealAlt}
                width={447}
                height={447}
                className="h-16 w-16 object-contain"
              />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#7f1d1d]">
                {t.govTopBar}
              </p>
              <h2 className="text-xl font-extrabold text-[#0f5132]">{t.cityTitle}</h2>
            </div>
          </div>

          <div className="mt-6 space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#0f5132]/20 bg-[#e8f3ed]/85 px-3 py-1 text-xs font-semibold text-[#0f5132]">
              <Lock className="h-3.5 w-3.5" />
              <span>
                {lang === 'kn'
                  ? 'ಖಾತೆ ದೃಢೀಕರಣ ಅಗತ್ಯವಿದೆ'
                  : 'Sign in required before entering portal'}
              </span>
            </div>

            <h3 className="text-lg font-extrabold leading-snug text-[#17211d]">
              {lang === 'kn'
                ? 'ಮುಂದುವರಿಯಲು ನೋಂದಾಯಿಸಿ ಮತ್ತು ಲಾಗಿನ್ ಮಾಡಿ.'
                : 'Register and sign in to access Raichur Civic Services.'}
            </h3>

            <p className="text-xs leading-relaxed text-[#3f4f47]">
              {lang === 'kn'
                ? 'ನಾಗರಿಕರು ದೂರುಗಳನ್ನು ಸಲ್ಲಿಸಲು, ಟ್ರ್ಯಾಕ್ ಮಾಡಲು ಮತ್ತು ದೃಢೀಕರಿಸಲು ಲಾಗಿನ್ ಆಗಬೇಕು. ಅಧಿಕಾರಿಗಳು ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ತೆರೆಯಲು ಸಿಬ್ಬಂದಿ ಲಾಗಿನ್ ಬಳಸಬೇಕು.'
                : 'Citizens sign in to submit, track, and confirm repairs. Municipal officers sign in to manage complaints, deadlines, and escalations.'}
            </p>
          </div>

          <ul className="mt-5 space-y-2 border-t border-[#d9ceb8]/75 pt-4 text-xs font-medium text-[#2b3932]">
            <li>✓ {lang === 'kn' ? 'ಫೋಟೋದಿಂದ ಸ್ವಯಂ GPS ಪತ್ತೆ' : 'Automatic photo GPS detection'}</li>
            <li>✓ {lang === 'kn' ? 'ಪ್ರತಿ ಹಂತದಲ್ಲೂ SMS ಮತ್ತು WhatsApp ಮಾಹಿತಿ' : 'SMS & WhatsApp status updates'}</li>
            <li>✓ {lang === 'kn' ? 'ಗಡುವು ಮೀರಿದರೆ ಸ್ವಯಂ ಮೇಲ್ಮಟ್ಟದ ವರ್ಗಾವಣೆ' : 'Automatic SLA escalation tracking'}</li>
          </ul>
        </section>

        {/* Right Auth Card */}
        <section className="rounded-3xl border border-white/80 bg-white/68 p-5 shadow-sm backdrop-blur-[3px] sm:p-7 lg:col-span-7">
          {/* Role Selector: Citizen vs Officer */}
          <div className="grid grid-cols-2 gap-2 rounded-2xl border border-[#e2d8c5] bg-white/60 p-1.5">
            <button
              type="button"
              onClick={() => switchPortal('citizen')}
              className={`inline-flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-extrabold transition sm:text-sm ${
                portal === 'citizen'
                  ? 'bg-[#0f5132] text-white shadow-xs'
                  : 'text-[#4b5a53] hover:text-[#17211d]'
              }`}
            >
              <User className="h-4 w-4" />
              <span>{lang === 'kn' ? 'ನಾಗರಿಕ ಲಾಗಿನ್' : 'Citizen Portal'}</span>
            </button>

            <button
              type="button"
              onClick={() => switchPortal('officer')}
              className={`inline-flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-extrabold transition sm:text-sm ${
                portal === 'officer'
                  ? 'bg-[#7f1d1d] text-white shadow-xs'
                  : 'text-[#4b5a53] hover:text-[#17211d]'
              }`}
            >
              <ShieldCheck className="h-4 w-4" />
              <span>{lang === 'kn' ? 'ಅಧಿಕಾರಿ ಲಾಗಿನ್' : 'Officer Portal'}</span>
            </button>
          </div>

          {/* Login / Register Switch */}
          <div className="mt-4 flex items-center justify-between border-b border-[#efe7d6] pb-3">
            <h3 className="text-base font-extrabold text-[#17211d] sm:text-lg">
              {portal === 'citizen'
                ? authTab === 'login'
                  ? lang === 'kn'
                    ? 'ನಾಗರಿಕ ಸೈನ್ ಇನ್'
                    : 'Citizen Sign In'
                  : lang === 'kn'
                  ? 'ಹೊಸ ನಾಗರಿಕ ನೋಂದಣಿ'
                  : 'New Citizen Registration'
                : authTab === 'login'
                ? lang === 'kn'
                  ? 'ಅಧಿಕಾರಿ ಸೈನ್ ಇನ್'
                  : 'Officer Sign In'
                : lang === 'kn'
                ? 'ಹೊಸ ಅಧಿಕಾರಿ ನೋಂದಣಿ'
                : 'New Officer Registration'}
            </h3>

            <div className="inline-flex rounded-xl border border-[#cfc3aa] bg-white/60 p-1">
              <button
                type="button"
                onClick={() => {
                  setAuthTab('login');
                  setErrorMsg(null);
                }}
                className={`inline-flex items-center gap-1 rounded-lg px-3 py-1 text-xs font-bold ${
                  authTab === 'login'
                    ? portal === 'officer'
                      ? 'bg-[#7f1d1d] text-white'
                      : 'bg-[#0f5132] text-white'
                    : 'text-[#4b5a53]'
                }`}
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>{lang === 'kn' ? 'ಲಾಗಿನ್' : 'Sign In'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthTab('register');
                  setErrorMsg(null);
                  setSuccessMsg(null);
                }}
                className={`inline-flex items-center gap-1 rounded-lg px-3 py-1 text-xs font-bold ${
                  authTab === 'register'
                    ? portal === 'officer'
                      ? 'bg-[#7f1d1d] text-white'
                      : 'bg-[#0f5132] text-white'
                    : 'text-[#4b5a53]'
                }`}
              >
                <UserPlus className="h-3.5 w-3.5" />
                <span>{lang === 'kn' ? 'ನೋಂದಣಿ' : 'Register'}</span>
              </button>
            </div>
          </div>

          {successMsg && (
            <div
              role="status"
              className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-xs font-bold text-emerald-950"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
              <span>{successMsg}</span>
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="mt-4 flex items-center gap-2 rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-bold text-red-900"
            >
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* CITIZEN LOGIN */}
          {portal === 'citizen' && authTab === 'login' && (
            <form onSubmit={handleCitizenLogin} className="mt-4 space-y-4">
              <div>
                <label htmlFor="gate-cit-id" className="block text-xs font-bold text-[#17211d]">
                  {lang === 'kn' ? 'ಮೊಬೈಲ್ ಸಂಖ್ಯೆ ಅಥವಾ ಇಮೇಲ್' : 'Mobile Number or Email'}
                </label>
                <input
                  id="gate-cit-id"
                  type="text"
                  required
                  value={citLoginId}
                  onChange={(e) => setCitLoginId(e.target.value)}
                  placeholder="98450 11223"
                  className="mt-1 w-full rounded-xl border border-[#cfc3aa] bg-white/88 px-3.5 py-2.5 text-sm focus:border-[#0f5132] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="gate-cit-pw" className="block text-xs font-bold text-[#17211d]">
                  {lang === 'kn' ? 'ಪಾಸ್‌ವರ್ಡ್' : 'Password'}
                </label>
                <input
                  id="gate-cit-pw"
                  type="password"
                  required
                  value={citLoginPw}
                  onChange={(e) => setCitLoginPw(e.target.value)}
                  placeholder="••••••••"
                  className="mt-1 w-full rounded-xl border border-[#cfc3aa] bg-white/88 px-3.5 py-2.5 text-sm focus:border-[#0f5132] focus:bg-white focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={busy}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0f5132] px-4 py-3 text-sm font-extrabold text-white hover:bg-[#0a3822] disabled:opacity-60"
              >
                <KeyRound className="h-4 w-4" />
                <span>
                  {busy
                    ? 'Signing in...'
                    : lang === 'kn'
                    ? 'ನಾಗರಿಕ ಪೋರ್ಟಲ್ ತೆರೆಯಿರಿ'
                    : 'Sign In to Citizen Portal'}
                </span>
              </button>

              <p className="text-center text-xs text-[#4b5a53]">
                {lang === 'kn' ? 'ಹೊಸ ಬಳಕೆದಾರರೇ? ' : 'New citizen? '}
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('register');
                    setErrorMsg(null);
                  }}
                  className="font-bold text-[#0f5132] underline"
                >
                  {lang === 'kn' ? 'ಇಲ್ಲಿ ನೋಂದಾಯಿಸಿ' : 'Register first'}
                </button>
              </p>

              <details className="rounded-xl border border-[#e2d8c5] bg-white/60 p-3 text-xs">
                <summary className="cursor-pointer font-bold text-[#5c3d04]">
                  {lang === 'kn'
                    ? 'ಡೆಮೋ ಪರೀಕ್ಷೆ: ಮಾದರಿ ನಾಗರಿಕ ಖಾತೆಗಳು (Citizen@123)'
                    : 'Demo helper: Try sample citizen login (Citizen@123)'}
                </summary>
                <div className="mt-2 flex flex-wrap gap-2">
                  {seedCitizens.slice(0, 3).map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => onLoginCitizen({ identifier: u.phone, password: 'Citizen@123' })}
                      className="rounded-lg border border-[#cfc3aa] bg-white px-2.5 py-1.5 font-semibold text-[#0f5132] hover:bg-[#e8f3ed]"
                    >
                      {u.fullName} ({u.phone})
                    </button>
                  ))}
                </div>
              </details>
            </form>
          )}

          {/* CITIZEN REGISTER */}
          {portal === 'citizen' && authTab === 'register' && (
            <form onSubmit={handleCitizenRegister} className="mt-4 space-y-3.5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="gate-creg-name" className="block text-xs font-bold text-[#17211d]">
                    {lang === 'kn' ? 'ಪೂರ್ಣ ಹೆಸರು *' : 'Full Name *'}
                  </label>
                  <input
                    id="gate-creg-name"
                    type="text"
                    required
                    value={citName}
                    onChange={(e) => setCitName(e.target.value)}
                    placeholder="Ramesh Kumar"
                    className="mt-1 w-full rounded-xl border border-[#cfc3aa] bg-white/88 px-3 py-2 text-sm focus:border-[#0f5132] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="gate-creg-phone" className="block text-xs font-bold text-[#17211d]">
                    {lang === 'kn' ? '10 ಅಂಕಿಯ ಮೊಬೈಲ್ ಸಂಖ್ಯೆ *' : '10-Digit Mobile *'}
                  </label>
                  <input
                    id="gate-creg-phone"
                    type="tel"
                    required
                    value={citPhone}
                    onChange={(e) => setCitPhone(e.target.value)}
                    placeholder="98450 55667"
                    className="mt-1 w-full rounded-xl border border-[#cfc3aa] bg-white/88 px-3 py-2 text-sm focus:border-[#0f5132] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="gate-creg-ward" className="block text-xs font-bold text-[#17211d]">
                    {lang === 'kn' ? 'ರಾಯಚೂರು ವಾರ್ಡ್' : 'Home Ward'}
                  </label>
                  <select
                    id="gate-creg-ward"
                    value={citWardId}
                    onChange={(e) => setCitWardId(e.target.value)}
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
                  <label htmlFor="gate-creg-email" className="block text-xs font-bold text-[#17211d]">
                    {lang === 'kn' ? 'ಇಮೇಲ್ (ಐಚ್ಛಿಕ)' : 'Email (Optional)'}
                  </label>
                  <input
                    id="gate-creg-email"
                    type="email"
                    value={citEmail}
                    onChange={(e) => setCitEmail(e.target.value)}
                    placeholder="citizen@example.in"
                    className="mt-1 w-full rounded-xl border border-[#cfc3aa] bg-white/88 px-3 py-2 text-sm focus:border-[#0f5132] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="gate-creg-pw" className="block text-xs font-bold text-[#17211d]">
                    {lang === 'kn' ? 'ಪಾಸ್‌ವರ್ಡ್ (ಕನಿಷ್ಠ 6 ಅಕ್ಷರ) *' : 'Password (min 6 chars) *'}
                  </label>
                  <input
                    id="gate-creg-pw"
                    type="password"
                    required
                    minLength={6}
                    value={citPw}
                    onChange={(e) => setCitPw(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[#cfc3aa] bg-white/88 px-3 py-2 text-sm focus:border-[#0f5132] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="gate-creg-pw2" className="block text-xs font-bold text-[#17211d]">
                    {lang === 'kn' ? 'ಪಾಸ್‌ವರ್ಡ್ ದೃಢೀಕರಿಸಿ *' : 'Confirm Password *'}
                  </label>
                  <input
                    id="gate-creg-pw2"
                    type="password"
                    required
                    minLength={6}
                    value={citPw2}
                    onChange={(e) => setCitPw2(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[#cfc3aa] bg-white/88 px-3 py-2 text-sm focus:border-[#0f5132] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <label className="flex items-center gap-2 rounded-xl border border-[#e2d8c5] bg-white/60 p-2.5 text-xs font-semibold">
                  <input
                    type="checkbox"
                    checked={citSms}
                    onChange={(e) => setCitSms(e.target.checked)}
                    className="h-4 w-4 accent-[#0f5132]"
                  />
                  <Phone className="h-3.5 w-3.5 text-[#0f5132]" />
                  <span>{lang === 'kn' ? 'SMS ನವೀಕರಣ ಸಮ್ಮತಿ' : 'Allow SMS updates'}</span>
                </label>
                <label className="flex items-center gap-2 rounded-xl border border-[#e2d8c5] bg-white/60 p-2.5 text-xs font-semibold">
                  <input
                    type="checkbox"
                    checked={citWa}
                    onChange={(e) => setCitWa(e.target.checked)}
                    className="h-4 w-4 accent-[#0f5132]"
                  />
                  <MessageSquare className="h-3.5 w-3.5 text-emerald-700" />
                  <span>{lang === 'kn' ? 'WhatsApp ನವೀಕರಣ ಸಮ್ಮತಿ' : 'Allow WhatsApp updates'}</span>
                </label>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0f5132] px-4 py-3 text-sm font-extrabold text-white hover:bg-[#0a3822] disabled:opacity-60"
              >
                <UserPlus className="h-4 w-4" />
                <span>
                  {busy
                    ? 'Creating Account...'
                    : lang === 'kn'
                    ? 'ನೋಂದಾಯಿಸಿ ಮತ್ತು ಲಾಗಿನ್‌ಗೆ ಮುಂದುವರಿಯಿರಿ'
                    : 'Register & Continue to Sign In'}
                </span>
              </button>
            </form>
          )}

          {/* OFFICER LOGIN */}
          {portal === 'officer' && authTab === 'login' && (
            <form onSubmit={handleOfficerLogin} className="mt-4 space-y-4">
              <div>
                <label htmlFor="gate-off-id" className="block text-xs font-bold text-[#17211d]">
                  {lang === 'kn'
                    ? 'ಬ್ಯಾಡ್ಜ್ ಐಡಿ, ಇಮೇಲ್ ಅಥವಾ ಮೊಬೈಲ್'
                    : 'Badge ID, Official Email, or Mobile'}
                </label>
                <input
                  id="gate-off-id"
                  type="text"
                  required
                  value={offLoginId}
                  onChange={(e) => setOffLoginId(e.target.value)}
                  placeholder="RCR-COMM-00"
                  className="mt-1 w-full rounded-xl border border-[#cfc3aa] bg-white/88 px-3.5 py-2.5 text-sm focus:border-[#7f1d1d] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="gate-off-pw" className="block text-xs font-bold text-[#17211d]">
                  {lang === 'kn' ? 'ಪಾಸ್‌ವರ್ಡ್' : 'Password'}
                </label>
                <input
                  id="gate-off-pw"
                  type="password"
                  required
                  value={offLoginPw}
                  onChange={(e) => setOffLoginPw(e.target.value)}
                  placeholder="••••••••"
                  className="mt-1 w-full rounded-xl border border-[#cfc3aa] bg-white/88 px-3.5 py-2.5 text-sm focus:border-[#7f1d1d] focus:bg-white focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={busy}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#7f1d1d] px-4 py-3 text-sm font-extrabold text-white hover:bg-[#641414] disabled:opacity-60"
              >
                <KeyRound className="h-4 w-4" />
                <span>
                  {busy
                    ? 'Signing in...'
                    : lang === 'kn'
                    ? 'ಅಧಿಕಾರಿ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ತೆರೆಯಿರಿ'
                    : 'Sign In to Officer Dashboard'}
                </span>
              </button>

              <p className="text-center text-xs text-[#4b5a53]">
                {lang === 'kn' ? 'ಹೊಸ ಅಧಿಕಾರಿಯೇ? ' : 'New municipal officer? '}
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('register');
                    setErrorMsg(null);
                  }}
                  className="font-bold text-[#7f1d1d] underline"
                >
                  {lang === 'kn' ? 'ಇಲ್ಲಿ ನೋಂದಾಯಿಸಿ' : 'Register officer account'}
                </button>
              </p>

              <details className="rounded-xl border border-[#e2d8c5] bg-white/60 p-3 text-xs">
                <summary className="cursor-pointer font-bold text-[#5c3d04]">
                  {lang === 'kn'
                    ? 'ಡೆಮೋ ಪರೀಕ್ಷೆ: ಮಾದರಿ ಅಧಿಕಾರಿ ಖಾತೆಗಳು (Officer@123)'
                    : 'Demo helper: Sample officer accounts (Officer@123)'}
                </summary>
                <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {demoOfficers.map((off) => (
                    <button
                      key={off.id}
                      type="button"
                      onClick={() =>
                        onLoginOfficer({ identifier: off.badgeId, password: 'Officer@123' })
                      }
                      className="flex flex-col items-start gap-1 rounded-xl border border-[#cfc3aa] bg-white p-2 text-left hover:border-[#7f1d1d]"
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <RoleBadge role={off.role} lang={lang} />
                        <span className="font-mono text-[11px] font-bold text-[#0f5132]">
                          {off.badgeId}
                        </span>
                      </div>
                      <span className="font-bold text-[#17211d]">{off.name}</span>
                    </button>
                  ))}
                </div>
              </details>
            </form>
          )}

          {/* OFFICER REGISTER */}
          {portal === 'officer' && authTab === 'register' && (
            <form onSubmit={handleOfficerRegister} className="mt-4 space-y-3.5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="gate-oreg-name" className="block text-xs font-bold text-[#17211d]">
                    {lang === 'kn' ? 'ಅಧಿಕಾರಿಯ ಹೆಸರು *' : 'Officer Full Name *'}
                  </label>
                  <input
                    id="gate-oreg-name"
                    type="text"
                    required
                    value={offName}
                    onChange={(e) => setOffName(e.target.value)}
                    placeholder="Praveen Deshpande"
                    className="mt-1 w-full rounded-xl border border-[#cfc3aa] bg-white/88 px-3 py-2 text-sm focus:border-[#7f1d1d] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="gate-oreg-namekn" className="block text-xs font-bold text-[#17211d]">
                    {lang === 'kn' ? 'ಕನ್ನಡ ಹೆಸರು (ಐಚ್ಛಿಕ)' : 'Kannada Name (Optional)'}
                  </label>
                  <input
                    id="gate-oreg-namekn"
                    type="text"
                    value={offNameKn}
                    onChange={(e) => setOffNameKn(e.target.value)}
                    placeholder="ಪ್ರವೀಣ್ ದೇಶಪಾಂಡೆ"
                    className="mt-1 w-full rounded-xl border border-[#cfc3aa] bg-white/88 px-3 py-2 text-sm focus:border-[#7f1d1d] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label htmlFor="gate-oreg-badge" className="block text-xs font-bold text-[#17211d]">
                    {lang === 'kn' ? 'ಬ್ಯಾಡ್ಜ್ ಐಡಿ *' : 'Badge ID *'}
                  </label>
                  <input
                    id="gate-oreg-badge"
                    type="text"
                    required
                    value={offBadge}
                    onChange={(e) => setOffBadge(e.target.value)}
                    placeholder="RCR-WT-399"
                    className="mt-1 w-full rounded-xl border border-[#cfc3aa] px-3 py-2 font-mono text-sm uppercase focus:border-[#7f1d1d] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="gate-oreg-role" className="block text-xs font-bold text-[#17211d]">
                    {lang === 'kn' ? 'ಪಾತ್ರ *' : 'Role *'}
                  </label>
                  <select
                    id="gate-oreg-role"
                    value={offRole}
                    onChange={(e) => setOffRole(e.target.value as StaffRole)}
                    className="mt-1 w-full rounded-xl border border-[#cfc3aa] bg-white px-3 py-2 text-sm focus:border-[#7f1d1d] focus:outline-none"
                  >
                    {(Object.keys(ROLE_LABELS) as StaffRole[]).map((r) => (
                      <option key={r} value={r}>
                        {lang === 'kn' ? ROLE_LABELS[r].kn : ROLE_LABELS[r].en}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="gate-oreg-dept" className="block text-xs font-bold text-[#17211d]">
                    {lang === 'kn' ? 'ವಿಭಾಗ *' : 'Department *'}
                  </label>
                  <select
                    id="gate-oreg-dept"
                    disabled={offRole === 'commissioner'}
                    value={offRole === 'commissioner' ? 'all' : offDeptId}
                    onChange={(e) => setOffDeptId(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[#cfc3aa] bg-white px-3 py-2 text-sm disabled:bg-slate-100 focus:border-[#7f1d1d] focus:outline-none"
                  >
                    {offRole === 'commissioner' && <option value="all">All Departments</option>}
                    {DEPARTMENTS.map((d) => (
                      <option key={d.id} value={d.id}>
                        {lang === 'kn' ? d.nameKn : d.nameEn}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label htmlFor="gate-oreg-desig" className="block text-xs font-bold text-[#17211d]">
                    {lang === 'kn' ? 'ಹುದ್ದೆ *' : 'Designation *'}
                  </label>
                  <input
                    id="gate-oreg-desig"
                    type="text"
                    required
                    value={offDesig}
                    onChange={(e) => setOffDesig(e.target.value)}
                    placeholder="Junior Engineer"
                    className="mt-1 w-full rounded-xl border border-[#cfc3aa] bg-white/88 px-3 py-2 text-sm focus:border-[#7f1d1d] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="gate-oreg-phone" className="block text-xs font-bold text-[#17211d]">
                    {lang === 'kn' ? 'ಮೊಬೈಲ್ *' : 'Mobile *'}
                  </label>
                  <input
                    id="gate-oreg-phone"
                    type="tel"
                    required
                    value={offPhone}
                    onChange={(e) => setOffPhone(e.target.value)}
                    placeholder="94480 91234"
                    className="mt-1 w-full rounded-xl border border-[#cfc3aa] bg-white/88 px-3 py-2 text-sm focus:border-[#7f1d1d] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="gate-oreg-email" className="block text-xs font-bold text-[#17211d]">
                    {lang === 'kn' ? 'ಅಧಿಕೃತ ಇಮೇಲ್ *' : 'Official Email *'}
                  </label>
                  <input
                    id="gate-oreg-email"
                    type="email"
                    required
                    value={offEmail}
                    onChange={(e) => setOffEmail(e.target.value)}
                    placeholder="officer@raichur.gov.in"
                    className="mt-1 w-full rounded-xl border border-[#cfc3aa] bg-white/88 px-3 py-2 text-sm focus:border-[#7f1d1d] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              {offRole !== 'commissioner' && (
                <div className="rounded-xl border border-[#e2d8c5] bg-white/60 p-2.5 text-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#17211d]">Assigned Wards:</span>
                    <button
                      type="button"
                      onClick={() => setOffWards(RAICHUR_WARDS.map((w) => w.id))}
                      className="font-bold text-[#0f5132] hover:underline"
                    >
                      Select All
                    </button>
                  </div>
                  <div className="grid max-h-44 grid-cols-1 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-2">
                    {RAICHUR_WARDS.map((w) => (
                      <label key={w.id} className="flex items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={offWards.includes(w.id)}
                          onChange={() => toggleWard(w.id)}
                          className="h-3.5 w-3.5 accent-[#7f1d1d]"
                        />
                        <span className="truncate">{w.nameEn}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="gate-oreg-pw" className="block text-xs font-bold text-[#17211d]">
                    {lang === 'kn' ? 'ಪಾಸ್‌ವರ್ಡ್ (ಕನಿಷ್ಠ 6 ಅಕ್ಷರ) *' : 'Password (min 6 chars) *'}
                  </label>
                  <input
                    id="gate-oreg-pw"
                    type="password"
                    required
                    minLength={6}
                    value={offPw}
                    onChange={(e) => setOffPw(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[#cfc3aa] bg-white/88 px-3 py-2 text-sm focus:border-[#7f1d1d] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="gate-oreg-pw2" className="block text-xs font-bold text-[#17211d]">
                    {lang === 'kn' ? 'ಪಾಸ್‌ವರ್ಡ್ ದೃಢೀಕರಿಸಿ *' : 'Confirm Password *'}
                  </label>
                  <input
                    id="gate-oreg-pw2"
                    type="password"
                    required
                    minLength={6}
                    value={offPw2}
                    onChange={(e) => setOffPw2(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[#cfc3aa] bg-white/88 px-3 py-2 text-sm focus:border-[#7f1d1d] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#7f1d1d] px-4 py-3 text-sm font-extrabold text-white hover:bg-[#641414] disabled:opacity-60"
              >
                <UserPlus className="h-4 w-4" />
                <span>
                  {busy
                    ? 'Registering Officer...'
                    : lang === 'kn'
                    ? 'ಅಧಿಕಾರಿ ನೋಂದಾಯಿಸಿ ಮತ್ತು ಲಾಗಿನ್‌ಗೆ ಮುಂದುವರಿಯಿರಿ'
                    : 'Register & Continue to Officer Sign In'}
                </span>
              </button>
            </form>
          )}
        </section>
      </div>
    </div>
  );
};
