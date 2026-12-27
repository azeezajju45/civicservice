import React from 'react';
import { ESCALATION_LABELS } from '../data/raichurCatalog';
import { PRIORITY_LABELS, ROLE_LABELS, STATUS_LABELS } from '../i18n/translations';
import {
  ComplaintStatus,
  EscalationLevel,
  Language,
  LocationSource,
  PriorityLevel,
  StaffRole,
} from '../types/civic';
import { AlertTriangle, Camera, CheckCircle2, Clock, Locate, MapPin, ShieldAlert } from 'lucide-react';

export const StatusBadge: React.FC<{ status: ComplaintStatus; lang: Language }> = ({
  status,
  lang,
}) => {
  const meta = STATUS_LABELS[status];
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.badgeBg}`}
    >
      {lang === 'kn' ? meta.kn : meta.en}
    </span>
  );
};

export const PriorityBadge: React.FC<{ priority: PriorityLevel; lang: Language }> = ({
  priority,
  lang,
}) => {
  const meta = PRIORITY_LABELS[priority];
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold ${meta.cls}`}
    >
      {lang === 'kn' ? meta.kn : meta.en}
    </span>
  );
};

export const EscalationBadge: React.FC<{ level: EscalationLevel; lang: Language }> = ({
  level,
  lang,
}) => {
  if (level === 0) {
    return (
      <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-700">
        {lang === 'kn' ? ESCALATION_LABELS[0].kn : ESCALATION_LABELS[0].en}
      </span>
    );
  }
  const color =
    level === 3
      ? 'border-red-300 bg-red-50 text-red-900'
      : level === 2
      ? 'border-orange-300 bg-orange-50 text-orange-900'
      : 'border-amber-300 bg-amber-50 text-amber-900';
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${color}`}
    >
      <ShieldAlert className="h-3 w-3" />
      {lang === 'kn' ? ESCALATION_LABELS[level].kn : ESCALATION_LABELS[level].en}
    </span>
  );
};

export const OverdueBadge: React.FC<{ lang: Language }> = ({ lang }) => (
  <span className="inline-flex items-center gap-1 rounded-md border border-red-400 bg-red-100 px-2 py-0.5 text-[11px] font-bold text-red-900">
    <AlertTriangle className="h-3 w-3" />
    {lang === 'kn' ? 'ಗಡುವು ಮೀರಿದೆ' : 'OVERDUE'}
  </span>
);

export const LocationSourceBadge: React.FC<{ source: LocationSource; lang: Language }> = ({
  source,
  lang,
}) => {
  if (source === 'photo_exif' || source === 'photo_exif_conflict_resolved') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-900">
        <Camera className="h-3.5 w-3.5" />
        {source === 'photo_exif_conflict_resolved'
          ? lang === 'kn'
            ? 'ಫೋಟೋ EXIF ಜಿಪಿಎಸ್ (ಪರಿಹರಿಸಿದ ಆಯ್ಕೆ)'
            : 'From Photo EXIF GPS (Selected)'
          : lang === 'kn'
          ? 'ಅಪ್‌ಲೋಡ್ ಮಾಡಿದ ಫೋಟೋ EXIF ನಿಂದ ಪತ್ತೆಯಾಗಿದೆ'
          : 'Detected from Uploaded Photo EXIF'}
      </span>
    );
  }
  if (source === 'device_gps') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-300 bg-sky-50 px-2.5 py-0.5 text-xs font-semibold text-sky-900">
        <Locate className="h-3.5 w-3.5" />
        {lang === 'kn' ? 'ಫೋನ್ / ಸಾಧನದ GPS' : 'From Device GPS'}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
      <MapPin className="h-3.5 w-3.5" />
      {lang === 'kn' ? 'ನಾಗರಿಕರಿಂದ ಕೈಯಾರೆ ಗುರುತಿಸಿದ ಪಿನ್' : 'Manual Map Pin'}
    </span>
  );
};

export const RoleBadge: React.FC<{ role: StaffRole; lang: Language }> = ({ role, lang }) => {
  const cls =
    role === 'commissioner'
      ? 'border-[#c6922c] bg-[#f6e7c3] text-[#5c3d04]'
      : role === 'department_head'
      ? 'border-purple-300 bg-purple-50 text-purple-900'
      : role === 'supervisor'
      ? 'border-amber-300 bg-amber-50 text-amber-900'
      : 'border-emerald-300 bg-emerald-50 text-emerald-900';

  return (
    <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-bold ${cls}`}>
      {lang === 'kn' ? ROLE_LABELS[role].kn : ROLE_LABELS[role].en}
    </span>
  );
};

export function formatDeadlineCountdown(iso: string, lang: Language): { text: string; isLate: boolean } {
  const diffMs = new Date(iso).getTime() - Date.now();
  const absHours = Math.round(Math.abs(diffMs) / (3600 * 1000));
  const absMins = Math.round(Math.abs(diffMs) / (60 * 1000));
  if (diffMs < 0) {
    const label = absHours >= 1 ? `${absHours}h` : `${Math.max(1, absMins)}m`;
    return {
      isLate: true,
      text: lang === 'kn' ? `${label} ವಿಳಂಬ` : `${label} overdue`,
    };
  }
  const label = absHours >= 1 ? `${absHours}h` : `${Math.max(1, absMins)}m`;
  return {
    isLate: false,
    text: lang === 'kn' ? `${label} ಬಾಕಿ` : `${label} left`,
  };
}

export const SlaTimerChip: React.FC<{
  deadlineIso: string;
  terminal?: boolean;
  lang: Language;
}> = ({ deadlineIso, terminal, lang }) => {
  if (terminal) {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
        <CheckCircle2 className="h-3.5 w-3.5" />
        {lang === 'kn' ? 'ಪೂರ್ಣಗೊಂಡಿದೆ' : 'Completed'}
      </span>
    );
  }
  const { text, isLate } = formatDeadlineCountdown(deadlineIso, lang);
  return (
    <span
      className={`inline-flex items-center gap-1 text-xs font-semibold ${
        isLate ? 'text-red-700' : 'text-[#0f5132]'
      }`}
    >
      <Clock className="h-3.5 w-3.5" />
      {text}
    </span>
  );
};
