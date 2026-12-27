import React from 'react';
import { UI_TEXT } from '../i18n/translations';
import { CitizenUser, Language, OfficerAccount } from '../types/civic';
import {
  ClipboardCheck,
  Home,
  Languages,
  LogOut,
  PlusCircle,
  ShieldCheck,
  UserCircle2,
} from 'lucide-react';

export type AppView = 'home' | 'submit' | 'track' | 'citizen-auth' | 'officer';

interface HeaderProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  lang: Language;
  onToggleLang: () => void;
  overdueCount: number;
  loggedInCitizen: CitizenUser | null;
  loggedInOfficer: OfficerAccount | null;
  onSignOut: () => void;
}

export const CivicHeader: React.FC<HeaderProps> = ({
  activeView,
  onNavigate,
  lang,
  onToggleLang,
  overdueCount,
  loggedInCitizen,
  loggedInOfficer,
  onSignOut,
}) => {
  const t = UI_TEXT[lang];
  const isAuthenticated = Boolean(loggedInCitizen || loggedInOfficer);

  const citizenNavItems: Array<{
    id: AppView;
    label: string;
    icon: React.ReactNode;
  }> = [
    { id: 'home', label: t.navHome, icon: <Home className="h-4 w-4" /> },
    { id: 'submit', label: t.navSubmit, icon: <PlusCircle className="h-4 w-4" /> },
    { id: 'track', label: t.navTrack, icon: <ClipboardCheck className="h-4 w-4" /> },
    {
      id: 'citizen-auth',
      label: loggedInCitizen ? loggedInCitizen.fullName.split(' ')[0] : 'Account',
      icon: <UserCircle2 className="h-4 w-4" />,
    },
  ];

  return (
    <header
      className={`sticky top-0 z-40 border-b shadow-sm ${
        isAuthenticated
          ? 'border-white/60 bg-white/65 backdrop-blur-md'
          : 'border-[#d9ceb8] bg-white'
      }`}
    >
      {/* Compact civic top bar */}
      <div className="bg-[#7f1d1d] text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-1.5 text-xs sm:px-6">
          <div className="flex items-center gap-2 font-medium">
            <span className="inline-block h-2 w-2 rounded-full bg-[#f6e7c3]" />
            <span>{t.govTopBar}</span>
          </div>
          <button
            type="button"
            onClick={onToggleLang}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#f6e7c3]/50 bg-white/15 px-3 py-0.5 text-xs font-bold text-white transition hover:bg-white/25"
            aria-label="Switch language between English and Kannada"
          >
            <Languages className="h-3.5 w-3.5 text-[#f6e7c3]" />
            <span>{t.langSwitchLabel}</span>
          </button>
        </div>
      </div>

      {/* Main Header with Raichur City Corporation Seal */}
      <div
        className={
          isAuthenticated
            ? 'border-b border-[#c6922c]/30 bg-white/40'
            : 'border-b-2 border-[#c6922c]/40 bg-[#faf6ee]'
        }
      >
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-3 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="flex shrink-0 items-center rounded-full border-2 border-[#c6922c]/70 bg-white p-0.5 shadow-xs transition hover:scale-[1.02]"
              aria-label={t.navHome}
            >
              <img
                src="/assets/raichur-city-seal.png"
                alt={t.sealAlt}
                width={52}
                height={52}
                className="h-11 w-11 object-contain sm:h-12 sm:w-12"
              />
            </button>
            <div className="min-w-0">
              <h1 className="text-base font-extrabold tracking-tight text-[#0f5132] sm:text-lg">
                {t.cityTitle}
              </h1>
              <p className="text-xs text-[#4b5a53]">{t.citySubtitle}</p>
            </div>
          </div>

          {/* Show dashboard navigation ONLY after authenticated login */}
          {isAuthenticated && (
            <nav
              aria-label="Primary Civic Navigation"
              className="flex flex-wrap items-center gap-1.5 sm:gap-2"
            >
              {loggedInCitizen &&
                !loggedInOfficer &&
                citizenNavItems.map((item) => {
                  const isActive = activeView === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onNavigate(item.id)}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition sm:text-sm ${
                        isActive
                          ? 'bg-[#0f5132] text-white shadow-sm'
                          : 'bg-white/70 text-[#17211d] border border-[#ddd2bc]/80 hover:bg-[#e8f3ed]/90'
                      }`}
                    >
                      {item.icon}
                      <span>{item.label}</span>
                    </button>
                  );
                })}

              {loggedInOfficer && (
                <button
                  type="button"
                  onClick={() => onNavigate('officer')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#7f1d1d] px-3.5 py-2 text-xs font-bold text-white shadow-sm"
                >
                  <ShieldCheck className="h-4 w-4" />
                  <span>
                    {loggedInOfficer.name} ({loggedInOfficer.badgeId})
                  </span>
                  {overdueCount > 0 && (
                    <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#f6e7c3] px-1 text-[10px] font-bold text-[#7f1d1d]">
                      {overdueCount}
                    </span>
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#cfc3aa] bg-white/70 px-3 py-2 text-xs font-bold text-[#7f1d1d] hover:bg-red-50"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>{lang === 'kn' ? 'ಲಾಗ್ ಔಟ್' : 'Sign Out'}</span>
              </button>
            </nav>
          )}
        </div>
      </div>
    </header>
  );
};

export const CivicFooter: React.FC<{
  lang: Language;
  onNavigate: (view: AppView) => void;
  showNavLinks?: boolean;
}> = ({ lang, onNavigate, showNavLinks = false }) => {
  const t = UI_TEXT[lang];
  return (
    <footer className="mt-12 border-t-4 border-[#c6922c] bg-[#0a3822]/90 backdrop-blur-sm text-[#e6efe9]">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12 md:items-center">
          {/* Karnataka Government Emblem Identity Area */}
          <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center md:col-span-7">
            <div className="shrink-0 rounded-xl border border-[#c6922c]/50 bg-white p-2.5 shadow-md">
              <img
                src="/assets/karnataka-emblem.png"
                alt={t.emblemAlt}
                width={481}
                height={415}
                className="h-20 w-auto object-contain"
              />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#f6e7c3]">
                {t.footerGovIdentity}
              </p>
              <h2 className="mt-1 text-base font-bold text-white sm:text-lg">{t.cityTitle}</h2>
              <p className="mt-1.5 text-xs leading-relaxed text-[#cce0d3]">
                {t.footerRaichurNote}
              </p>
            </div>
          </div>

          {/* Quick Civic Links & Seal */}
          <div className="flex flex-col justify-between gap-4 border-t border-white/15 pt-5 md:col-span-5 md:border-l md:border-t-0 md:pl-8 md:pt-0">
            <div className="flex items-center gap-3">
              <img
                src="/assets/raichur-city-seal.png"
                alt={t.sealAlt}
                width={447}
                height={447}
                className="h-12 w-12 shrink-0 object-contain"
              />
              <div className="text-xs text-[#cce0d3]">
                <p className="font-semibold text-white">
                  {lang === 'kn' ? 'ರಾಯಚೂರು ನಗರ ವ್ಯಾಪ್ತಿ (35 ವಾರ್ಡ್‌ಗಳು)' : 'Raichur Urban Service Coverage'}
                </p>
                <p>
                  {lang === 'kn'
                    ? 'ರಾಯಚೂರು - 584101, ಕರ್ನಾಟಕ'
                    : 'Raichur District – 584101, Karnataka'}
                </p>
              </div>
            </div>

            {showNavLinks && (
              <div className="flex flex-wrap gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => onNavigate('home')}
                  className="rounded-md bg-white/10 px-2.5 py-1.5 font-medium text-white hover:bg-white/20"
                >
                  {t.navHome}
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('submit')}
                  className="rounded-md bg-[#c6922c] px-2.5 py-1.5 font-bold text-[#17211d] hover:bg-[#d9a63f]"
                >
                  {t.navSubmit}
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('track')}
                  className="rounded-md bg-white/10 px-2.5 py-1.5 font-medium text-white hover:bg-white/20"
                >
                  {t.navTrack}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
};
