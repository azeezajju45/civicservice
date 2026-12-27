import { useEffect, useMemo, useState } from 'react';
import { createSeedDatabaseState } from './data/seedData';
import {
  civicStore,
  getSavedCitizenSessionId,
  getSavedLanguage,
  getSavedOfficerSessionId,
  saveCitizenSessionId,
  saveLanguage,
  saveOfficerSessionId,
} from './store/civicStore';
import { CivicDatabaseState, Language, ServiceCategoryId } from './types/civic';
import { isComplaintOverdue } from './utils/workflowEngine';
import { AuthGatePage } from './components/AuthGatePage';
import { CitizenAuthPanel } from './components/CitizenAuthPanel';
import { CitizenHome } from './components/CitizenHome';
import { AppView, CivicFooter, CivicHeader } from './components/HeaderFooter';
import { OfficerDashboard } from './components/OfficerDashboard';
import { SubmitReportFlow } from './components/SubmitReportFlow';
import { TrackAndFeedbackView } from './components/TrackAndFeedbackView';

export function App() {
  const [lang, setLang] = useState<Language>(() => getSavedLanguage());
  const [view, setView] = useState<AppView>('home');
  const [preselectedCategory, setPreselectedCategory] = useState<ServiceCategoryId | undefined>(
    undefined
  );
  const [trackPrefill, setTrackPrefill] = useState<{ tracking?: string; phone?: string }>({});
  const [loggedInCitizenId, setLoggedInCitizenId] = useState<string | null>(() =>
    getSavedCitizenSessionId()
  );
  const [loggedInOfficerId, setLoggedInOfficerId] = useState<string | null>(() =>
    getSavedOfficerSessionId()
  );
  const [dbState, setDbState] = useState<CivicDatabaseState>(() => createSeedDatabaseState());
  const [hydrated, setHydrated] = useState(false);

  // Hydrate unified IndexedDB/localStorage store & run periodic SLA deadline checks
  useEffect(() => {
    let mounted = true;
    const unsubscribe = civicStore.subscribe((next) => {
      if (mounted) {
        setDbState(next);
      }
    });

    civicStore.init().then((initial) => {
      if (mounted) {
        setDbState(initial);
        setHydrated(true);
      }
    });

    // Preserve ?track= deep link so it opens immediately after user signs in
    const params = new URLSearchParams(window.location.search);
    const trackParam = params.get('track');
    if (trackParam) {
      setTrackPrefill({ tracking: trackParam });
      setView('track');
    }

    const timer = window.setInterval(() => {
      civicStore.runSlaEscalationSweep(0);
    }, 60_000);

    return () => {
      mounted = false;
      unsubscribe();
      window.clearInterval(timer);
    };
  }, []);

  const loggedInCitizen = useMemo(() => {
    if (!loggedInCitizenId) return null;
    return dbState.citizenUsers.find((u) => u.id === loggedInCitizenId) ?? null;
  }, [dbState.citizenUsers, loggedInCitizenId]);

  const activeOfficer = useMemo(() => {
    if (!loggedInOfficerId) return null;
    const found = dbState.officers.find((o) => o.id === loggedInOfficerId) ?? null;
    if (!found || found.accountStatus === 'suspended') return null;
    return found;
  }, [dbState.officers, loggedInOfficerId]);

  const isAuthenticated = Boolean(loggedInCitizen || activeOfficer);

  const toggleLanguage = () => {
    const next: Language = lang === 'en' ? 'kn' : 'en';
    setLang(next);
    saveLanguage(next);
  };

  const handleSignOut = () => {
    saveCitizenSessionId(null);
    saveOfficerSessionId(null);
    setLoggedInCitizenId(null);
    setLoggedInOfficerId(null);
    setView('home');
  };

  const overdueCount = useMemo(
    () => dbState.complaints.filter((c) => isComplaintOverdue(c)).length,
    [dbState.complaints]
  );

  return (
    <div
      className={`relative flex min-h-screen flex-col bg-white ${
        lang === 'kn' ? 'font-kannada' : ''
      }`}
    >
      {/* Light-theme landmark backgrounds: Raichur Fort on login page, Elephant statue after login */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-white"
      >
        <div
          className={`absolute inset-0 bg-cover bg-center bg-no-repeat transition-opacity duration-500 ${
            isAuthenticated
              ? 'opacity-[0.82] brightness-[1.03] contrast-[1.05] saturate-[1.05]'
              : 'opacity-[0.74] brightness-[1.06] contrast-[1.03] saturate-[1.02]'
          }`}
          style={{
            backgroundImage: isAuthenticated
              ? "url('/assets/raichur-landmark-bg.jpg')"
              : "url('/assets/raichur-fort-bg.jpg')",
          }}
        />
        <div
          className={`absolute inset-0 bg-gradient-to-b ${
            isAuthenticated
              ? 'from-white/15 via-transparent to-white/15'
              : 'from-white/25 via-white/10 to-white/25'
          }`}
        />
      </div>

      <CivicHeader
        activeView={view}
        onNavigate={(nextView) => {
          setView(nextView);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        lang={lang}
        onToggleLang={toggleLanguage}
        overdueCount={overdueCount}
        loggedInCitizen={loggedInCitizen}
        loggedInOfficer={activeOfficer}
        onSignOut={handleSignOut}
      />

      <main className="relative z-10 mx-auto w-full max-w-7xl flex-1 px-3 py-6 sm:px-6">
        {!hydrated && (
          <div className="mb-4 rounded-xl border border-[#e2d8c5] bg-white/75 backdrop-blur-sm px-4 py-2 text-xs text-[#4b5a53]">
            {lang === 'kn'
              ? 'ರಾಯಚೂರು ನಾಗರಿಕ ಸೇವೆಗಳ ದತ್ತಾಂಶವನ್ನು ಲೋಡ್ ಮಾಡಲಾಗುತ್ತಿದೆ...'
              : 'Loading Raichur City Civic Services records from local browser storage...'}
          </div>
        )}

        {/* Gate: Until user registers & logs in, do NOT show Citizen Home or Officer Dashboard */}
        {!isAuthenticated ? (
          <AuthGatePage
            lang={lang}
            seedCitizens={dbState.citizenUsers}
            officers={dbState.officers}
            onLoginCitizen={async (params) => {
              const user = await civicStore.loginCitizen(params);
              saveOfficerSessionId(null);
              setLoggedInOfficerId(null);
              setLoggedInCitizenId(user.id);
              if (trackPrefill.tracking) {
                setTrackPrefill((prev) => ({
                  tracking: prev.tracking,
                  phone: prev.phone || user.phone,
                }));
                setView('track');
              } else {
                setView('home');
              }
              return user;
            }}
            onRegisterCitizen={(params) => civicStore.registerCitizen(params)}
            onLoginOfficer={async (params) => {
              const off = await civicStore.loginOfficer(params);
              saveCitizenSessionId(null);
              setLoggedInCitizenId(null);
              setLoggedInOfficerId(off.id);
              setView('officer');
              return off;
            }}
            onRegisterOfficer={(params) => civicStore.registerOfficer(params)}
          />
        ) : activeOfficer ? (
          <OfficerDashboard
            lang={lang}
            complaints={dbState.complaints}
            notifications={dbState.notifications}
            slaRules={dbState.slaRules}
            officers={dbState.officers}
            activeOfficer={activeOfficer}
            onLogoutOfficer={handleSignOut}
            onToggleOfficerStatus={(officerId, status) =>
              civicStore.setOfficerAccountStatus(officerId, status)
            }
            onUpdateStatus={(params) => civicStore.updateComplaintStatus(params)}
            onReassign={(params) => civicStore.reassignReport(params)}
            onAddNote={(params) => civicStore.addInternalNote(params)}
            onRunSlaSweep={(hrs) => civicStore.runSlaEscalationSweep(hrs)}
            onUpdateSlaRules={(rules) => civicStore.updateSlaRules(rules)}
            onNotificationAction={(id, mode) => civicStore.updateNotificationStatus(id, mode)}
            onResetDemoData={async () => {
              await civicStore.resetToDemoSeed();
            }}
          />
        ) : (
          <>
            {view === 'home' && (
              <CitizenHome
                lang={lang}
                complaints={dbState.complaints}
                notifications={dbState.notifications}
                loggedInCitizen={loggedInCitizen}
                onStartReport={(cat) => {
                  setPreselectedCategory(cat);
                  setView('submit');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onQuickTrack={(trackingNumber, phone) => {
                  setTrackPrefill({ tracking: trackingNumber, phone });
                  setView('track');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            )}

            {view === 'submit' && (
              <SubmitReportFlow
                lang={lang}
                initialCategory={preselectedCategory}
                slaRules={dbState.slaRules}
                officers={dbState.officers}
                loggedInCitizen={loggedInCitizen}
                onOpenCitizenAuth={() => {
                  setView('citizen-auth');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onSubmitReport={(input) => civicStore.submitCitizenReport(input)}
                onGoToTrack={(trackingNumber, phone) => {
                  setTrackPrefill({ tracking: trackingNumber, phone });
                  setView('track');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onBackHome={() => setView('home')}
              />
            )}

            {view === 'track' && (
              <TrackAndFeedbackView
                lang={lang}
                complaints={dbState.complaints}
                notifications={dbState.notifications}
                officers={dbState.officers}
                loggedInCitizen={loggedInCitizen}
                initialTrackingNumber={trackPrefill.tracking}
                initialPhone={trackPrefill.phone}
                onSubmitFeedback={(params) => civicStore.submitFeedback(params)}
              />
            )}

            {view === 'citizen-auth' && (
              <CitizenAuthPanel
                lang={lang}
                loggedInCitizen={loggedInCitizen}
                seedCitizens={dbState.citizenUsers}
                complaints={dbState.complaints}
                onLogin={async (params) => {
                  const user = await civicStore.loginCitizen(params);
                  setLoggedInCitizenId(user.id);
                  return user;
                }}
                onRegister={(params) => civicStore.registerCitizen(params)}
                onLogout={handleSignOut}
                onStartReport={() => {
                  setPreselectedCategory(undefined);
                  setView('submit');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onOpenComplaint={(trackingNumber, phone) => {
                  setTrackPrefill({ tracking: trackingNumber, phone });
                  setView('track');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            )}
          </>
        )}
      </main>

      <div className="relative z-10">
        <CivicFooter
          lang={lang}
          showNavLinks={Boolean(loggedInCitizen && !activeOfficer)}
          onNavigate={(nextView) => {
            setView(nextView);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      </div>
    </div>
  );
}

export default App;
