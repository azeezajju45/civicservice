import { ComplaintStatus, Language, PriorityLevel, StaffRole } from '../types/civic';

export const STATUS_LABELS: Record<
  ComplaintStatus,
  { en: string; kn: string; colorClass: string; badgeBg: string }
> = {
  Submitted: {
    en: 'Submitted',
    kn: 'ಸಲ್ಲಿಸಲಾಗಿದೆ',
    colorClass: 'text-slate-700',
    badgeBg: 'bg-slate-100 text-slate-800 border-slate-300',
  },
  Assigned: {
    en: 'Assigned',
    kn: 'ನಿಯೋಜಿಸಲಾಗಿದೆ',
    colorClass: 'text-amber-800',
    badgeBg: 'bg-amber-50 text-amber-900 border-amber-300',
  },
  Acknowledged: {
    en: 'Acknowledged',
    kn: 'ಸ್ವೀಕರಿಸಲಾಗಿದೆ',
    colorClass: 'text-sky-800',
    badgeBg: 'bg-sky-50 text-sky-900 border-sky-300',
  },
  'In Progress': {
    en: 'In Progress',
    kn: 'ಪ್ರಗತಿಯಲ್ಲಿದೆ',
    colorClass: 'text-indigo-800',
    badgeBg: 'bg-indigo-50 text-indigo-900 border-indigo-300',
  },
  Resolved: {
    en: 'Resolved',
    kn: 'ಪರಿಹರಿಸಲಾಗಿದೆ',
    colorClass: 'text-emerald-800',
    badgeBg: 'bg-emerald-50 text-emerald-900 border-emerald-300',
  },
  Reopened: {
    en: 'Reopened',
    kn: 'ಮರುತೆರೆಯಲಾಗಿದೆ',
    colorClass: 'text-rose-800',
    badgeBg: 'bg-rose-50 text-rose-900 border-rose-300',
  },
  Rejected: {
    en: 'Rejected',
    kn: 'ತಿರಸ್ಕರಿಸಲಾಗಿದೆ',
    colorClass: 'text-red-800',
    badgeBg: 'bg-red-50 text-red-900 border-red-300',
  },
  Closed: {
    en: 'Closed',
    kn: 'ಮುಕ್ತಾಯಗೊಂಡಿದೆ',
    colorClass: 'text-emerald-950',
    badgeBg: 'bg-emerald-100 text-emerald-950 border-emerald-400',
  },
};

export const PRIORITY_LABELS: Record<PriorityLevel, { en: string; kn: string; cls: string }> = {
  Low: { en: 'Low', kn: 'ಕಡಿಮೆ', cls: 'bg-slate-100 text-slate-700 border-slate-300' },
  Medium: { en: 'Medium', kn: 'ಮಧ್ಯಮ', cls: 'bg-amber-50 text-amber-800 border-amber-300' },
  High: { en: 'High', kn: 'ಹೆಚ್ಚು', cls: 'bg-orange-50 text-orange-900 border-orange-300' },
  Critical: { en: 'Critical', kn: 'ಅತ್ಯಂತ ತುರ್ತು', cls: 'bg-red-100 text-red-900 border-red-400' },
};

export const ROLE_LABELS: Record<StaffRole, { en: string; kn: string }> = {
  service_officer: { en: 'Service Officer', kn: 'ಸೇವಾ ಅಧಿಕಾರಿ' },
  supervisor: { en: 'Supervisor', kn: 'ಮೇಲ್ವಿಚಾರಕರು' },
  department_head: { en: 'Department Head', kn: 'ವಿಭಾಗದ ಮುಖ್ಯಸ್ಥರು' },
  commissioner: { en: 'Commissioner / Admin', kn: 'ಆಯುಕ್ತರು / ಆಡಳಿತಾಧಿಕಾರಿ' },
};

export const UI_TEXT: Record<Language, Record<string, string>> = {
  en: {
    govTopBar: 'Raichur City Civic Services · Karnataka',
    prototypeNotice: 'Browser-local demo (saved on this device)',
    cityTitle: 'Raichur City Civic Services',
    citySubtitle: 'Report local issues, verify location, and track repairs',
    navHome: 'Home',
    navSubmit: 'Report Issue',
    navTrack: 'Track Report',
    navOfficer: 'Officer Portal',
    langSwitchLabel: 'ಕನ್ನಡ',
    heroBadge: 'Raichur Citizen Helpdesk',
    heroTitle: 'Report a problem in Raichur in under a minute.',
    heroDesc:
      'Snap a photo, confirm the pin on the map, and receive SMS & WhatsApp updates until it is fixed.',
    ctaReport: 'Report an Issue',
    ctaTrack: 'Track My Report',
    howItWorksTitle: '3 Easy Steps',
    step1Title: '1. Photo & Auto-Location',
    step1Desc: 'Attach a photo — we automatically read its GPS spot before shrinking the file for mobile data.',
    step2Title: '2. Sent to Ward Officer',
    step2Desc: 'Your report goes straight to the right Raichur ward team with automatic escalation if delayed.',
    step3Title: '3. Track & Confirm',
    step3Desc: 'Get SMS and WhatsApp updates at every stage, then confirm when the work is done.',
    step4Title: '4. Feedback',
    step4Desc: 'Reopen any unresolved issue in one tap.',
    servicesHeading: 'What do you want to report?',
    servicesSub: 'Tap a service below to start immediately.',
    recentUpdatesHeading: 'Recent Public City Updates',
    recentUpdatesSub:
      'Public progress across Raichur wards (citizen contact details are always kept private).',
    footerGovIdentity: 'Government of Karnataka · Civic Services Interface Prototype',
    footerRaichurNote:
      'Built for Raichur, Karnataka civic workflows. Prototype data is stored in this browser (IndexedDB/localStorage) and does not sync across devices. Simulated SMS & WhatsApp entries are local logs until linked to an authorized server gateway.',
    sealAlt: 'Official round seal of Raichur City Corporation featuring twin elephants before brick ramparts in Kannada and English',
    emblemAlt: 'State Emblem of Karnataka featuring the Lion Capital, Gandaberunda shield, Sharabha supporters, and Satyameva Jayate motto',
  },
  kn: {
    govTopBar: 'ರಾಯಚೂರು ನಗರ ನಾಗರಿಕ ಸೇವೆಗಳು · ಕರ್ನಾಟಕ',
    prototypeNotice: 'ಬ್ರೌಸರ್-ಸ್ಥಳೀಯ ಮಾದರಿ (ಈ ಸಾಧನದಲ್ಲಿ ಉಳಿಯುತ್ತದೆ)',
    cityTitle: 'ರಾಯಚೂರು ನಗರ ನಾಗರಿಕ ಸೇವೆಗಳು',
    citySubtitle: 'ಸಮಸ್ಯೆಗಳನ್ನು ವರದಿ ಮಾಡಿ ಮತ್ತು ದುರಸ್ತಿ ಪ್ರಗತಿ ಗಮನಿಸಿ',
    navHome: 'ಮುಖಪುಟ',
    navSubmit: 'ಸಮಸ್ಯೆ ವರದಿ ಮಾಡಿ',
    navTrack: 'ದೂರು ಪರಿಶೀಲಿಸಿ',
    navOfficer: 'ಅಧಿಕಾರಿ ಪೋರ್ಟಲ್',
    langSwitchLabel: 'English',
    heroBadge: 'ರಾಯಚೂರು ನಾಗರಿಕ ಸಹಾಯ ಕೇಂದ್ರ',
    heroTitle: 'ರಾಯಚೂರಿನ ಸ್ಥಳೀಯ ಸಮಸ್ಯೆಯನ್ನು ಒಂದು ನಿಮಿಷದಲ್ಲಿ ವರದಿ ಮಾಡಿ.',
    heroDesc:
      'ಫೋಟೋ ಲಗತ್ತಿಸಿ, ನಕ್ಷೆಯಲ್ಲಿ ಸ್ಥಳ ದೃಢೀಕರಿಸಿ, ಮತ್ತು ಕೆಲಸ ಮುಗಿಯುವವರೆಗೆ SMS ಮತ್ತು WhatsApp ನಲ್ಲಿ ಮಾಹಿತಿ ಪಡೆಯಿರಿ.',
    ctaReport: 'ಸಮಸ್ಯೆ ವರದಿ ಮಾಡಿ',
    ctaTrack: 'ನನ್ನ ದೂರು ಪರಿಶೀಲಿಸಿ',
    howItWorksTitle: '3 ಸರಳ ಹಂತಗಳು',
    step1Title: '1. ಫೋಟೋ ಮತ್ತು ಸ್ಥಳ ಪತ್ತೆ',
    step1Desc: 'ಫೋಟೋ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ — ಡೇಟಾ ಉಳಿಸಲು ಸಂಕುಚಿತಗೊಳಿಸುವ ಮುನ್ನವೇ GPS ಸ್ಥಳ ಓದಲಾಗುತ್ತದೆ.',
    step2Title: '2. ವಾರ್ಡ್ ಅಧಿಕಾರಿಗೆ ಹಂಚಿಕೆ',
    step2Desc: 'ದೂರು ನೇರವಾಗಿ ಸಂಬಂಧಿತ ರಾಯಚೂರು ವಾರ್ಡ್ ತಂಡಕ್ಕೆ ಹೋಗುತ್ತದೆ; ವಿಳಂಬವಾದರೆ ಮೇಲಧಿಕಾರಿಗೆ ವರ್ಗಾಯಿಸಲಾಗುತ್ತದೆ.',
    step3Title: '3. ಮಾಹಿತಿ ಮತ್ತು ದೃಢೀಕರಣ',
    step3Desc: 'ಪ್ರತಿ ಹಂತದಲ್ಲೂ SMS ಮತ್ತು WhatsApp ಸಂದೇಶ ಪಡೆಯಿರಿ ಹಾಗೂ ಕೆಲಸ ಮುಗಿದ ಮೇಲೆ ದೃಢೀಕರಿಸಿ.',
    step4Title: '4. ಪ್ರತಿಕ್ರಿಯೆ',
    step4Desc: 'ಸಮಸ್ಯೆ ಬಗೆಹರಿಯದಿದ್ದರೆ ಸುಲಭವಾಗಿ ಮರುತೆರೆಯಿರಿ.',
    servicesHeading: 'ನೀವು ಯಾವ ಸಮಸ್ಯೆ ವರದಿ ಮಾಡಲು ಬಯಸುತ್ತೀರಿ?',
    servicesSub: 'ಪ್ರಾರಂಭಿಸಲು ಕೆಳಗಿನ ಸೇವೆಯನ್ನು ಟ್ಯಾಪ್ ಮಾಡಿ.',
    recentUpdatesHeading: 'ಇತ್ತೀಚಿನ ಸಾರ್ವಜನಿಕ ನಗರ ಮಾಹಿತಿಗಳು',
    recentUpdatesSub:
      'ರಾಯಚೂರು ವಾರ್ಡ್‌ಗಳ ಪ್ರಗತಿ (ನಾಗರಿಕರ ಫೋನ್ ಸಂಖ್ಯೆ ಮತ್ತು ಆಂತರಿಕ ಟಿಪ್ಪಣಿಗಳು ಗೌಪ್ಯವಾಗಿರುತ್ತವೆ).',
    footerGovIdentity: 'ಕರ್ನಾಟಕ ಸರ್ಕಾರ · ನಾಗರಿಕ ಸೇವಾ ಇಂಟರ್ಫೇಸ್ ಮಾದರಿ',
    footerRaichurNote:
      'ರಾಯಚೂರು, ಕರ್ನಾಟಕ ನಾಗರಿಕ ಸೇವೆಗಳಿಗಾಗಿ ನಿರ್ಮಿಸಲಾಗಿದೆ. ಮಾದರಿ ದತ್ತಾಂಶವನ್ನು ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ (IndexedDB/localStorage) ಸಂಗ್ರಹಿಸಲಾಗಿದೆ ಮತ್ತು ಸಾಧನಗಳ ನಡುವೆ ಸಿಂಕ್ ಆಗುವುದಿಲ್ಲ. ಅಧಿಕೃತ ಗೇಟ್‌ವೇ ಸಂಪರ್ಕಗೊಳ್ಳುವವರೆಗೆ SMS ಮತ್ತು WhatsApp ದಾಖಲೆಗಳು ಸ್ಥಳೀಯ ಮಾದರಿ ದಾಖಲೆಗಳಾಗಿರುತ್ತವೆ.',
    sealAlt: 'ರಾಯಚೂರು ಮಹಾನಗರ ಪಾಲಿಕೆಯ ಅಧಿಕೃತ ವೃತ್ತಾಕಾರದ ಮುದ್ರೆ - ಕೋಟೆಯ ಗೋಡೆಯ ಮುಂದೆ ಎರಡು ಆನೆಗಳ ಚಿತ್ರ ಹಾಗೂ ಕನ್ನಡ ಮತ್ತು ಇಂಗ್ಲಿಷ್ ಅಕ್ಷರಗಳು',
    emblemAlt: 'ಕರ್ನಾಟಕ ರಾಜ್ಯ ಲಾಂಛನ - ಸಿಂಹ ಪೀಠ, ಗಂಡಭೇರುಂಡ ಗುರಾಣಿ, ಶರಭ ಆಕೃತಿಗಳು ಮತ್ತು ಸತ್ಯಮೇವ ಜಯತೆ ಧ್ಯೇಯವಾಕ್ಯ',
  },
};
