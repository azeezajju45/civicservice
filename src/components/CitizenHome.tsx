import React, { useState } from 'react';
import { SERVICE_CATEGORIES, getServiceMeta } from '../data/raichurCatalog';
import { UI_TEXT } from '../i18n/translations';
import { CitizenUser, ComplaintRecord, Language, NotificationEvent, ServiceCategoryId } from '../types/civic';
import { extractLast10Digits, toPublicComplaintSummary } from '../utils/workflowEngine';
import { ServiceCategoryIcon } from './CivicIcons';
import { StatusBadge } from './StatusBadges';
import {
  ArrowRight,
  Bell,
  BellRing,
  Camera,
  FileSearch,
  MapPin,
  PlusCircle,
} from 'lucide-react';

interface CitizenHomeProps {
  lang: Language;
  complaints: ComplaintRecord[];
  notifications?: NotificationEvent[];
  loggedInCitizen?: CitizenUser | null;
  onStartReport: (category?: ServiceCategoryId) => void;
  onQuickTrack: (trackingNumber?: string, phone?: string) => void;
}

export const CitizenHome: React.FC<CitizenHomeProps> = ({
  lang,
  complaints,
  notifications = [],
  loggedInCitizen = null,
  onStartReport,
  onQuickTrack,
}) => {
  const t = UI_TEXT[lang];
  const [quickTrackId, setQuickTrackId] = useState('');

  // Strictly sanitize complaints for public view (never leak citizen phone or internal staff notes)
  const publicUpdates = complaints.slice(0, 4).map((c) => toPublicComplaintSummary(c));

  const myRecentAlerts = loggedInCitizen
    ? notifications
        .filter(
          (n) =>
            extractLast10Digits(n.recipientPhone) === extractLast10Digits(loggedInCitizen.phone) &&
            n.consentGranted
        )
        .slice(0, 4)
    : [];

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      {/* Clean, welcoming Hero Card */}
      <section className="rounded-3xl border border-white/70 bg-white/62 p-6 shadow-sm backdrop-blur-[2px] sm:p-8">
        <div className="flex flex-col items-start gap-6 md:flex-row md:items-center md:justify-between">
          <div className="flex items-start gap-4 sm:items-center">
            <img
              src="/assets/raichur-city-seal.png"
              alt={t.sealAlt}
              width={447}
              height={447}
              className="h-16 w-16 shrink-0 object-contain sm:h-20 sm:w-20"
            />
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#7f1d1d]">
                {t.heroBadge}
              </p>
              <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-[#0f5132] sm:text-3xl">
                {t.heroTitle}
              </h2>
              <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-[#4b5a53]">
                {t.heroDesc}
              </p>
            </div>
          </div>
        </div>

        {/* Two prominent primary buttons + simple quick-track */}
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onStartReport()}
              className="inline-flex items-center gap-2 rounded-2xl bg-[#0f5132] px-6 py-3.5 text-base font-extrabold text-white shadow-sm transition hover:bg-[#0a3822]"
            >
              <PlusCircle className="h-5 w-5" />
              <span>{t.ctaReport}</span>
            </button>

            <button
              type="button"
              onClick={() => onQuickTrack()}
              className="inline-flex items-center gap-2 rounded-2xl border-2 border-[#0f5132]/25 bg-white/70 px-5 py-3.5 text-base font-bold text-[#0f5132] transition hover:bg-[#e8f3ed]/90"
            >
              <FileSearch className="h-5 w-5" />
              <span>{t.ctaTrack}</span>
            </button>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              onQuickTrack(quickTrackId.trim());
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={quickTrackId}
              onChange={(e) => setQuickTrackId(e.target.value)}
              placeholder={lang === 'kn' ? 'ಟ್ರ್ಯಾಕಿಂಗ್ ಸಂಖ್ಯೆ...' : 'Have a Tracking #?'}
              className="w-44 rounded-xl border border-[#cfc3aa] bg-white/85 px-3 py-2.5 text-xs font-semibold text-[#17211d] placeholder:text-[#7c8a82] focus:border-[#0f5132] focus:bg-white focus:outline-none sm:w-48"
            />
            <button
              type="submit"
              className="rounded-xl bg-[#c6922c] px-4 py-2.5 text-xs font-extrabold text-[#17211d] hover:bg-[#d8a43b]"
            >
              {lang === 'kn' ? 'ಹುಡುಕಿ' : 'Check'}
            </button>
          </form>
        </div>
      </section>

      {/* Signed-in Citizen's Personal SMS / WhatsApp Alerts */}
      {loggedInCitizen && myRecentAlerts.length > 0 && (
        <section className="rounded-2xl border border-[#0f5132]/30 bg-[#e8f3ed]/50 p-4 shadow-xs backdrop-blur-[2px] sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="inline-flex items-center gap-2 text-sm font-extrabold text-[#0f5132] sm:text-base">
              <Bell className="h-4 w-4" />
              <span>
                {lang === 'kn'
                  ? 'ನಿಮ್ಮ ದೂರುಗಳ ಇತ್ತೀಚಿನ SMS / WhatsApp ಅಪ್‌ಡೇಟ್‌ಗಳು'
                  : 'Your Recent SMS & WhatsApp Updates'}
              </span>
            </h2>
          </div>
          <div className="mt-3 space-y-2">
            {myRecentAlerts.map((n) => (
              <div
                key={n.id}
                className="flex flex-col gap-1.5 rounded-xl border border-[#d6e7dd] bg-white/70 px-3 py-2.5 text-xs sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <span className="font-bold text-[#0f5132]">
                    {n.channel} · {n.trackingNumber}
                  </span>
                  <span className="ml-2 rounded bg-white/80 px-1.5 py-0.5 text-[10px] font-bold text-[#5c3d04]">
                    {n.deliveryStatus === 'gateway_sent' ||
                    n.deliveryStatus === 'manual_dispatched'
                      ? 'Sent'
                      : n.deliveryStatus === 'gateway_failed'
                      ? 'Failed'
                      : 'Recorded'}
                  </span>
                  <p className="mt-1 text-[#2b3932]">
                    {lang === 'kn' ? n.messageKn : n.messageEn}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onQuickTrack(n.trackingNumber, loggedInCitizen.phone)}
                  className="shrink-0 font-bold text-[#0f5132] hover:underline"
                >
                  {lang === 'kn' ? 'ತೆರೆಯಿರಿ →' : 'Open →'}
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Simple 1-tap Service Picker (9 services) */}
      <section aria-labelledby="services-heading" className="space-y-3">
        <div>
          <h2 id="services-heading" className="text-lg font-extrabold text-[#0f5132] sm:text-xl">
            {t.servicesHeading}
          </h2>
          <p className="text-xs text-[#4b5a53] sm:text-sm">{t.servicesSub}</p>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {SERVICE_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => onStartReport(cat.id)}
              className="group flex items-center gap-3 rounded-2xl border border-white/70 bg-white/62 p-3.5 text-left shadow-xs backdrop-blur-[2px] transition hover:-translate-y-0.5 hover:border-[#0f5132] hover:bg-white/85 hover:shadow-md sm:p-4"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#e8f3ed] text-[#0f5132] transition group-hover:bg-[#0f5132] group-hover:text-white">
                <ServiceCategoryIcon iconName={cat.iconName} className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-xs font-bold text-[#17211d] group-hover:text-[#0f5132] sm:text-sm">
                  {lang === 'kn' ? cat.nameKn : cat.nameEn}
                </h3>
              </div>
              <ArrowRight className="hidden h-4 w-4 shrink-0 text-[#9aa7a0] transition group-hover:translate-x-0.5 group-hover:text-[#0f5132] sm:block" />
            </button>
          ))}
        </div>
      </section>

      {/* Clean 3-Step Strip */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="flex items-start gap-3 rounded-2xl border border-white/70 bg-white/62 p-4 backdrop-blur-[2px]">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0f5132] text-white">
            <Camera className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#17211d]">{t.step1Title}</h3>
            <p className="mt-0.5 text-xs leading-relaxed text-[#4b5a53]">{t.step1Desc}</p>
          </div>
        </div>

        <div className="flex items-start gap-3 rounded-2xl border border-white/70 bg-white/62 p-4 backdrop-blur-[2px]">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#c6922c] text-[#17211d]">
            <MapPin className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#17211d]">{t.step2Title}</h3>
            <p className="mt-0.5 text-xs leading-relaxed text-[#4b5a53]">{t.step2Desc}</p>
          </div>
        </div>

        <div className="flex items-start gap-3 rounded-2xl border border-white/70 bg-white/62 p-4 backdrop-blur-[2px]">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#7f1d1d] text-white">
            <BellRing className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#17211d]">{t.step3Title}</h3>
            <p className="mt-0.5 text-xs leading-relaxed text-[#4b5a53]">{t.step3Desc}</p>
          </div>
        </div>
      </section>

      {/* Clean Public Updates (top 4) */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold text-[#0f5132] sm:text-xl">
              {t.recentUpdatesHeading}
            </h2>
            <p className="text-xs text-[#4b5a53]">{t.recentUpdatesSub}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {publicUpdates.map((item) => {
            const cat = getServiceMeta(item.serviceCategory);
            const latestEvt = item.publicTimeline[item.publicTimeline.length - 1];
            return (
              <article
                key={item.id}
                className="flex flex-col justify-between rounded-2xl border border-white/70 bg-white/62 p-4 shadow-xs backdrop-blur-[2px]"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#0f5132]">
                      {lang === 'kn' ? cat.nameKn : cat.nameEn} · {item.wardName}
                    </span>
                    <StatusBadge status={item.status} lang={lang} />
                  </div>
                  <h3 className="mt-1.5 text-sm font-bold text-[#17211d]">{item.title}</h3>
                  {latestEvt && (
                    <p className="mt-1.5 text-xs text-[#4b5a53]">
                      {lang === 'kn' ? latestEvt.publicSummaryKn : latestEvt.publicSummaryEn}
                    </p>
                  )}
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-[#efe7d6] pt-2 text-[11px]">
                  <span className="font-mono text-[#5e6d65]">{item.trackingNumber}</span>
                  <button
                    type="button"
                    onClick={() => onQuickTrack(item.trackingNumber)}
                    className="font-bold text-[#0f5132] hover:underline"
                  >
                    {lang === 'kn' ? 'ವಿವರ ನೋಡಿ →' : 'View status →'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
};
