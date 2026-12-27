import React, { useMemo, useState } from 'react';
import {
  RAICHUR_WARDS,
  SERVICE_CATEGORIES,
  findNearestWard,
  getServiceMeta,
  routeComplaintToDepartmentAndOfficer,
} from '../data/raichurCatalog';
import { UI_TEXT } from '../i18n/translations';
import {
  CitizenUser,
  ComplaintRecord,
  Language,
  LocationSource,
  NotificationEvent,
  OfficerAccount,
  PhotoAttachment,
  PriorityLevel,
  ServiceCategoryId,
  SlaRule,
} from '../types/civic';
import {
  analyzePhotoCoordinates,
  formatBytes,
  processUploadedPhoto,
} from '../utils/exifGps';
import { createGeotaggedSampleJpegFile } from '../utils/sampleExifGenerator';
import { extractLast10Digits } from '../utils/workflowEngine';
import { ServiceCategoryIcon } from './CivicIcons';
import { RaichurMap } from './RaichurMap';
import { LocationSourceBadge } from './StatusBadges';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Camera,
  CheckCircle2,
  Locate,
  MapPin,
  MessageSquare,
  Phone,
  Trash2,
  Upload,
} from 'lucide-react';

interface SubmitReportFlowProps {
  lang: Language;
  initialCategory?: ServiceCategoryId;
  slaRules: SlaRule[];
  officers: OfficerAccount[];
  loggedInCitizen?: CitizenUser | null;
  onOpenCitizenAuth?: () => void;
  onSubmitReport: (input: {
    serviceCategory: ServiceCategoryId;
    title: string;
    description: string;
    wardId: string;
    nearbyLandmark: string;
    location: {
      lat: number;
      lng: number;
      source: LocationSource;
      confirmedByCitizen: boolean;
      selectedPhotoId?: string;
      conflictDetected?: boolean;
      conflictPhotoCoords?: Array<{
        photoId: string;
        fileName: string;
        lat: number;
        lng: number;
      }>;
    };
    photos: PhotoAttachment[];
    citizen: {
      name: string;
      phone: string;
      smsConsent: boolean;
      whatsappConsent: boolean;
      citizenUserId?: string;
    };
    priority: PriorityLevel;
  }) => Promise<{ complaint: ComplaintRecord; notifications: NotificationEvent[] }>;
  onGoToTrack: (trackingNumber: string, phone: string) => void;
  onBackHome: () => void;
}

const URGENCY_OPTIONS: Array<{ value: PriorityLevel; labelEn: string; labelKn: string }> = [
  { value: 'Low', labelEn: 'Routine', labelKn: 'ಸಾಮಾನ್ಯ' },
  { value: 'Medium', labelEn: 'Normal', labelKn: 'ಮಧ್ಯಮ' },
  { value: 'High', labelEn: 'Urgent', labelKn: 'ತುರ್ತು' },
  { value: 'Critical', labelEn: 'Emergency', labelKn: 'ಅತ್ಯಂತ ತುರ್ತು' },
];

export const SubmitReportFlow: React.FC<SubmitReportFlowProps> = ({
  lang,
  initialCategory,
  slaRules: _slaRules,
  officers,
  loggedInCitizen = null,
  onOpenCitizenAuth,
  onSubmitReport,
  onGoToTrack,
  onBackHome,
}) => {
  const t = UI_TEXT[lang];
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Step 1: What happened?
  const [serviceCategory, setServiceCategory] = useState<ServiceCategoryId>(
    initialCategory ?? 'roads'
  );
  const [priority, setPriority] = useState<PriorityLevel>(
    getServiceMeta(initialCategory ?? 'roads').defaultPriority
  );
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  // Step 2: Photo & Map Pin
  const [photos, setPhotos] = useState<PhotoAttachment[]>([]);
  const [isProcessingPhotos, setIsProcessingPhotos] = useState(false);
  const [wardId, setWardId] = useState(loggedInCitizen?.wardId ?? 'ward-12');
  const [nearbyLandmark, setNearbyLandmark] = useState('');

  const [pinLat, setPinLat] = useState<number | null>(null);
  const [pinLng, setPinLng] = useState<number | null>(null);
  const [locationSource, setLocationSource] = useState<LocationSource | null>(null);
  const [selectedPhotoId, setSelectedPhotoId] = useState<string | undefined>(undefined);
  const [confirmedByCitizen, setConfirmedByCitizen] = useState(false);
  const [geoStatus, setGeoStatus] = useState<
    'idle' | 'requesting' | 'found' | 'denied_or_unavailable'
  >('idle');
  const [geoStatusNote, setGeoStatusNote] = useState('');

  // Step 3: Contact & Submit
  const [citizenName, setCitizenName] = useState(loggedInCitizen?.fullName ?? '');
  const [citizenPhone, setCitizenPhone] = useState(loggedInCitizen?.phone ?? '');
  const [smsConsent, setSmsConsent] = useState(loggedInCitizen?.defaultSmsConsent ?? true);
  const [whatsappConsent, setWhatsappConsent] = useState(
    loggedInCitizen?.defaultWhatsappConsent ?? true
  );

  // Submission state
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedResult, setSubmittedResult] = useState<{
    complaint: ComplaintRecord;
    notifications: NotificationEvent[];
  } | null>(null);

  const photoAnalysis = useMemo(() => analyzePhotoCoordinates(photos), [photos]);

  const handleCategoryChange = (nextCat: ServiceCategoryId) => {
    setServiceCategory(nextCat);
    setPriority(getServiceMeta(nextCat).defaultPriority);
  };

  const applyWardSuggestionFromCoords = (lat: number, lng: number) => {
    const nearest = findNearestWard(lat, lng);
    setWardId(nearest.id);
  };

  const requestDeviceLocationFallback = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGeoStatus('denied_or_unavailable');
      setGeoStatusNote(
        lang === 'kn'
          ? 'ಸಾಧನದ GPS ಲಭ್ಯವಿಲ್ಲ. ದಯವಿಟ್ಟು ಕೆಳಗಿನ ನಕ್ಷೆಯ ಮೇಲೆ ಟ್ಯಾಪ್ ಮಾಡಿ ಪಿನ್ ಇರಿಸಿ.'
          : 'Device GPS is unavailable here. Please tap the map below to place the pin.'
      );
      return;
    }

    setGeoStatus('requesting');
    setGeoStatusNote(
      lang === 'kn'
        ? 'ನಿಮ್ಮ ಪ್ರಸ್ತುತ ಸ್ಥಳವನ್ನು ಪಡೆಯಲಾಗುತ್ತಿದೆ...'
        : 'Checking your phone/device location...'
    );

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        setPinLat(lat);
        setPinLng(lng);
        setLocationSource('device_gps');
        setConfirmedByCitizen(false);
        setGeoStatus('found');
        setGeoStatusNote(
          lang === 'kn'
            ? 'ಪ್ರಸ್ತುತ ಸ್ಥಳ ಪತ್ತೆಯಾಗಿದೆ — ದಯವಿಟ್ಟು ಕೆಳಗೆ ದೃಢೀಕರಿಸಿ.'
            : 'Using your current device location — confirm the pin below.'
        );
        applyWardSuggestionFromCoords(lat, lng);
      },
      () => {
        setGeoStatus('denied_or_unavailable');
        setGeoStatusNote(
          lang === 'kn'
            ? 'ಸ್ಥಳ ಅನುಮತಿ ಸಿಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ನಕ್ಷೆಯಲ್ಲಿ ಟ್ಯಾಪ್ ಮಾಡಿ ಪಿನ್ ಇರಿಸಿ.'
            : 'Location access denied or unavailable. Please tap the map below to drop your pin.'
        );
      },
      { enableHighAccuracy: true, timeout: 7000, maximumAge: 60000 }
    );
  };

  const evaluatePhotoLocationAfterChange = (nextPhotos: PhotoAttachment[]) => {
    const analysis = analyzePhotoCoordinates(nextPhotos);
    if (analysis.status === 'single_or_consistent') {
      setPinLat(analysis.lat);
      setPinLng(analysis.lng);
      setLocationSource('photo_exif');
      setSelectedPhotoId(analysis.primaryPhotoId);
      setConfirmedByCitizen(false);
      setGeoStatus('idle');
      setGeoStatusNote('');
      applyWardSuggestionFromCoords(analysis.lat, analysis.lng);
    } else if (analysis.status === 'conflict') {
      setPinLat(null);
      setPinLng(null);
      setLocationSource(null);
      setSelectedPhotoId(undefined);
      setConfirmedByCitizen(false);
      setGeoStatus('idle');
      setGeoStatusNote('');
    } else if (locationSource !== 'manual_pin' && locationSource !== 'device_gps') {
      requestDeviceLocationFallback();
    }
  };

  const handleFilesSelected = async (files: FileList | File[] | null) => {
    if (!files || files.length === 0) return;
    setIsProcessingPhotos(true);
    setErrorMsg(null);
    try {
      const processed: PhotoAttachment[] = [];
      for (const file of Array.from(files)) {
        if (!file.type.startsWith('image/') && !/\.(jpe?g|png|heic|webp)$/i.test(file.name)) {
          continue;
        }
        const att = await processUploadedPhoto(file);
        processed.push(att);
      }
      const combined = [...photos, ...processed].slice(0, 4);
      setPhotos(combined);
      evaluatePhotoLocationAfterChange(combined);
    } finally {
      setIsProcessingPhotos(false);
    }
  };

  const handleRemovePhoto = (id: string) => {
    const next = photos.filter((p) => p.id !== id);
    setPhotos(next);
    if (next.length > 0) {
      evaluatePhotoLocationAfterChange(next);
    } else if (locationSource === 'photo_exif' || locationSource === 'photo_exif_conflict_resolved') {
      setPinLat(null);
      setPinLng(null);
      setLocationSource(null);
      setSelectedPhotoId(undefined);
      setConfirmedByCitizen(false);
    }
  };

  const handleSelectConflictPhoto = (candidate: {
    photoId: string;
    lat: number;
    lng: number;
  }) => {
    setPinLat(candidate.lat);
    setPinLng(candidate.lng);
    setSelectedPhotoId(candidate.photoId);
    setLocationSource('photo_exif_conflict_resolved');
    setConfirmedByCitizen(true);
    applyWardSuggestionFromCoords(candidate.lat, candidate.lng);
  };

  const handleManualMapChange = (lat: number, lng: number) => {
    setPinLat(lat);
    setPinLng(lng);
    if (locationSource !== 'photo_exif' && locationSource !== 'photo_exif_conflict_resolved') {
      setLocationSource('manual_pin');
    }
    setConfirmedByCitizen(true);
    applyWardSuggestionFromCoords(lat, lng);
  };

  const handleJumpToWardPin = (selectedWardId: string, forceMove = false) => {
    setWardId(selectedWardId);
    const ward = RAICHUR_WARDS.find((w) => w.id === selectedWardId);
    if (!ward) return;
    const hasExifPin =
      locationSource === 'photo_exif' || locationSource === 'photo_exif_conflict_resolved';
    if (forceMove || !hasExifPin) {
      setPinLat(ward.centerLat);
      setPinLng(ward.centerLng);
      setLocationSource('manual_pin');
      setConfirmedByCitizen(false);
    }
  };

  const handleLoadSampleExifPhoto = async (variant: 'azad' | 'station') => {
    const sampleFile =
      variant === 'azad'
        ? await createGeotaggedSampleJpegFile({
            fileName: 'sample-azad-nagar-water-leak.jpg',
            lat: 16.1968,
            lng: 77.3425,
            label: 'Azad Nagar Water Leak',
          })
        : await createGeotaggedSampleJpegFile({
            fileName: 'sample-station-road-pothole.jpg',
            lat: 16.1921,
            lng: 77.339,
            label: 'Station Road Approach Pothole',
          });
    await handleFilesSelected([sampleFile]);
  };

  const validateStep = (currentStep: 1 | 2 | 3): string | null => {
    if (currentStep === 1) {
      if (title.trim().length < 5) {
        return lang === 'kn'
          ? 'ದಯವಿಟ್ಟು ಸಮಸ್ಯೆಯ ಕುರಿತು ಕನಿಷ್ಠ 5 ಅಕ್ಷರಗಳನ್ನು ಬರೆಯಿರಿ.'
          : 'Please tell us briefly what the problem is (at least 5 characters).';
      }
      return null;
    }

    if (currentStep === 2) {
      if (
        photoAnalysis.status === 'conflict' &&
        locationSource !== 'photo_exif_conflict_resolved' &&
        locationSource !== 'manual_pin'
      ) {
        return lang === 'kn'
          ? 'ಫೋಟೋಗಳಲ್ಲಿ ಬೇರೆ ಬೇರೆ ಸ್ಥಳಗಳಿವೆ. ದಯವಿಟ್ಟು ಸರಿಯಾದ ಸ್ಥಳವನ್ನು ಆಯ್ಕೆಮಾಡಿ.'
          : 'Your photos have different GPS spots. Please choose which photo is right or tap the map.';
      }
      if (pinLat === null || pinLng === null || !locationSource) {
        return lang === 'kn'
          ? 'ದಯವಿಟ್ಟು ನಕ್ಷೆಯ ಮೇಲೆ ಟ್ಯಾಪ್ ಮಾಡಿ ಸಮಸ್ಯೆಯ ಸ್ಥಳವನ್ನು ಗುರುತಿಸಿ.'
          : 'Please tap the map to mark where the issue is located.';
      }
      if (!confirmedByCitizen) {
        return lang === 'kn'
          ? 'ದಯವಿಟ್ಟು "ಈ ಸ್ಥಳವನ್ನು ದೃಢೀಕರಿಸಿ" ಬಟನ್ ಒತ್ತಿರಿ.'
          : 'Please tap "Yes, Confirm This Pin" before moving to the last step.';
      }
      if (nearbyLandmark.trim().length < 3) {
        return lang === 'kn'
          ? 'ದಯವಿಟ್ಟು ಹತ್ತಿರದ ಗುರುತು (Landmark) ನಮೂದಿಸಿ.'
          : 'Please add a nearby landmark so workers can find the spot quickly.';
      }
      return null;
    }

    if (currentStep === 3) {
      if (citizenName.trim().length < 2) {
        return lang === 'kn' ? 'ದಯವಿಟ್ಟು ನಿಮ್ಮ ಹೆಸರನ್ನು ನಮೂದಿಸಿ.' : 'Please enter your name.';
      }
      if (extractLast10Digits(citizenPhone).length !== 10) {
        return lang === 'kn'
          ? 'ದಯವಿಟ್ಟು ಸರಿಯಾದ 10 ಅಂಕಿಯ ಮೊಬೈಲ್ ಸಂಖ್ಯೆ ನಮೂದಿಸಿ.'
          : 'Please enter a valid 10-digit mobile number.';
      }
      return null;
    }

    return null;
  };

  const handleNext = () => {
    const err = validateStep(step);
    if (err) {
      setErrorMsg(err);
      return;
    }
    setErrorMsg(null);
    setStep((s) => Math.min(3, s + 1) as 1 | 2 | 3);
  };

  const handleFinalSubmit = async () => {
    const err = validateStep(3);
    if (err) {
      setErrorMsg(err);
      return;
    }
    if (pinLat === null || pinLng === null || !locationSource || !confirmedByCitizen) {
      setErrorMsg('Please confirm your map location first.');
      return;
    }
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await onSubmitReport({
        serviceCategory,
        title: title.trim(),
        description: description.trim() || title.trim(),
        wardId,
        nearbyLandmark,
        location: {
          lat: pinLat,
          lng: pinLng,
          source: locationSource,
          confirmedByCitizen,
          selectedPhotoId,
          conflictDetected: photoAnalysis.status === 'conflict',
          conflictPhotoCoords:
            photoAnalysis.status === 'conflict'
              ? photoAnalysis.candidates.map((c) => ({
                  photoId: c.photoId,
                  fileName: c.fileName,
                  lat: c.lat,
                  lng: c.lng,
                }))
              : undefined,
        },
        photos,
        citizen: {
          name: citizenName,
          phone: citizenPhone,
          smsConsent,
          whatsappConsent,
          citizenUserId: loggedInCitizen?.id,
        },
        priority,
      });
      setSubmittedResult(res);
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : 'Failed to submit report.');
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedResult) {
    const { complaint, notifications } = submittedResult;
    const { department, officer } = routeComplaintToDepartmentAndOfficer(
      complaint.serviceCategory,
      complaint.wardId,
      officers
    );
    return (
      <div className="mx-auto max-w-2xl space-y-5 rounded-3xl border border-emerald-300/80 bg-white/68 p-6 shadow-sm backdrop-blur-[2px]">
        <div className="flex flex-col items-center gap-3 border-b border-[#efe7d6] pb-5 text-center">
          <img
            src="/assets/raichur-city-seal.png"
            alt={t.sealAlt}
            width={447}
            height={447}
            className="h-14 w-14 object-contain"
          />
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-900">
            <CheckCircle2 className="h-4 w-4" />
            {lang === 'kn' ? 'ದೂರು ದಾಖಲಾಗಿದೆ!' : 'Report Submitted!'}
          </span>
          <h2 className="text-2xl font-extrabold text-[#0f5132]">
            {lang === 'kn' ? 'ಟ್ರ್ಯಾಕಿಂಗ್ ಸಂಖ್ಯೆ: ' : 'Your Tracking Number: '}
            <span className="font-mono text-[#7f1d1d]">{complaint.trackingNumber}</span>
          </h2>
          <p className="max-w-md text-xs text-[#4b5a53]">
            {lang === 'kn'
              ? `ನಿಮ್ಮ ದೂರನ್ನು ${department.nameKn} (${officer.name}) ಅವರಿಗೆ ಕಳುಹಿಸಲಾಗಿದೆ.`
              : `Sent to ${department.nameEn} (${officer.name}). Save this number to track progress anytime.`}
          </p>
        </div>

        <div className="rounded-2xl border border-amber-300 bg-amber-50/70 p-4 text-xs">
          <p className="font-bold text-[#5c3d04]">
            {lang === 'kn'
              ? `SMS ಮತ್ತು WhatsApp ಅಧಿಸೂಚನೆಗಳು (${notifications.length} ಮಾದರಿ ದಾಖಲೆ)`
              : `SMS & WhatsApp Updates Logged (${notifications.length} prototype records)`}
          </p>
          <p className="mt-1 text-amber-900">
            {lang === 'kn'
              ? 'ಮಾದರಿ ಆವೃತ್ತಿಯಲ್ಲಿ ಈ ಸಂದೇಶಗಳು ಅಧಿಕಾರಿ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್‌ನಲ್ಲಿ ಸ್ಥಳೀಯವಾಗಿ ದಾಖಲಾಗುತ್ತವೆ.'
              : 'Prototype notice: Carrier gateway is not connected, so these alerts are saved locally in the Officer Dashboard notification log.'}
          </p>
        </div>

        <div className="flex flex-wrap justify-between gap-3">
          <button
            type="button"
            onClick={onBackHome}
            className="rounded-xl border border-[#cfc3aa] px-4 py-2.5 text-sm font-semibold text-[#17211d] hover:bg-[#faf6ee]"
          >
            {t.navHome}
          </button>
          <button
            type="button"
            onClick={() => onGoToTrack(complaint.trackingNumber, complaint.citizen.phone)}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0f5132] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#0a3822]"
          >
            <span>{lang === 'kn' ? 'ಪ್ರಗತಿ ನೋಡಿ' : 'Track This Report'}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  }

  const stepLabels = [
    lang === 'kn' ? '1. ಸಮಸ್ಯೆ ಏನು?' : '1. What’s Wrong?',
    lang === 'kn' ? '2. ಫೋಟೋ ಮತ್ತು ಸ್ಥಳ' : '2. Photo & Spot',
    lang === 'kn' ? '3. ಸಂಪರ್ಕ ಮತ್ತು ಸಲ್ಲಿಸಿ' : '3. Contact & Send',
  ];

  const routingPreview = routeComplaintToDepartmentAndOfficer(serviceCategory, wardId, officers);

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      {/* Simple 3-step Progress Header */}
      <div className="rounded-2xl border border-white/75 bg-white/65 p-4 shadow-xs backdrop-blur-[2px] sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-extrabold text-[#0f5132] sm:text-xl">
            {lang === 'kn' ? 'ಸಮಸ್ಯೆ ವರದಿ ಮಾಡಿ' : 'Report an Issue'}
          </h2>
          <span className="text-xs font-bold text-[#5e6d65]">
            {lang === 'kn' ? `ಹಂತ ${step} / 3` : `Step ${step} of 3`}
          </span>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2">
          {stepLabels.map((lbl, idx) => {
            const num = (idx + 1) as 1 | 2 | 3;
            const active = step === num;
            const done = step > num;
            return (
              <button
                key={lbl}
                type="button"
                disabled={num > step}
                onClick={() => {
                  if (num < step) {
                    setErrorMsg(null);
                    setStep(num);
                  }
                }}
                className={`rounded-xl border px-2.5 py-2 text-center text-xs font-bold transition ${
                  active
                    ? 'border-[#0f5132] bg-[#0f5132] text-white'
                    : done
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                    : 'border-white/70 bg-white/55 text-[#6d7c74]'
                }`}
              >
                {lbl}
              </button>
            );
          })}
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-red-300 bg-red-50 p-3.5 text-xs font-bold text-red-900 sm:text-sm"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* STEP 1: SERVICE + ISSUE */}
      {step === 1 && (
        <div className="space-y-5 rounded-2xl border border-white/75 bg-white/65 p-5 shadow-xs backdrop-blur-[2px] sm:p-6">
          <div>
            <label className="block text-sm font-bold text-[#17211d]">
              {lang === 'kn' ? 'ಸೇವೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ' : 'Pick a Service'}
            </label>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {SERVICE_CATEGORIES.map((cat) => {
                const selected = serviceCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleCategoryChange(cat.id)}
                    className={`flex items-center gap-2 rounded-xl border p-2.5 text-left transition ${
                      selected
                        ? 'border-[#0f5132] bg-[#e8f3ed] ring-2 ring-[#0f5132]/25'
                        : 'border-white/70 bg-white/60 hover:bg-white/85'
                    }`}
                  >
                    <div
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                        selected ? 'bg-[#0f5132] text-white' : 'bg-[#f2ead9] text-[#0f5132]'
                      }`}
                    >
                      <ServiceCategoryIcon iconName={cat.iconName} className="h-4 w-4" />
                    </div>
                    <span className="text-xs font-bold text-[#17211d]">
                      {lang === 'kn' ? cat.nameKn : cat.nameEn}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label htmlFor="issue-title" className="block text-sm font-bold text-[#17211d]">
              {lang === 'kn' ? 'ಸಮಸ್ಯೆ ಏನು? *' : 'What is the problem? *'}
            </label>
            <input
              id="issue-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                lang === 'kn'
                  ? 'ಉದಾ. ಆಜಾದ್ ನಗರ ವೃತ್ತದ ಬಳಿ ಬೀದಿ ದೀಪ ಉರಿಯುತ್ತಿಲ್ಲ'
                  : 'e.g. Streetlight out near Teen Kandil Circle'
              }
              className="mt-1.5 w-full rounded-xl border border-[#cfc3aa] bg-white px-3.5 py-2.5 text-sm focus:border-[#0f5132] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="issue-desc" className="block text-sm font-bold text-[#17211d]">
              {lang === 'kn' ? 'ಹೆಚ್ಚಿನ ವಿವರ (ಐಚ್ಛಿಕ)' : 'Extra details (optional)'}
            </label>
            <textarea
              id="issue-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={
                lang === 'kn'
                  ? 'ಎಷ್ಟು ದಿನಗಳಿಂದ ಸಮಸ್ಯೆ ಇದೆ ಅಥವಾ ಯಾವುದೇ ಅಪಾಯವಿದೆಯೇ...'
                  : 'Since when has this been happening, or any safety hazard nearby...'
              }
              className="mt-1.5 w-full rounded-xl border border-[#cfc3aa] bg-white px-3.5 py-2.5 text-sm focus:border-[#0f5132] focus:outline-none"
            />
          </div>

          <div>
            <span className="block text-sm font-bold text-[#17211d]">
              {lang === 'kn' ? 'ಎಷ್ಟು ತುರ್ತು?' : 'How urgent is this?'}
            </span>
            <div className="mt-2 grid grid-cols-4 gap-2">
              {URGENCY_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setPriority(opt.value)}
                  className={`rounded-xl border py-2 text-xs font-bold transition ${
                    priority === opt.value
                      ? 'border-[#0f5132] bg-[#0f5132] text-white'
                      : 'border-[#cfc3aa]/80 bg-white/60 text-[#17211d] hover:bg-[#e8f3ed]'
                  }`}
                >
                  {lang === 'kn' ? opt.labelKn : opt.labelEn}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* STEP 2: PHOTO + MAP SPOT */}
      {step === 2 && (
        <div className="space-y-5 rounded-2xl border border-white/75 bg-white/65 p-5 shadow-xs backdrop-blur-[2px] sm:p-6">
          {/* Clean Photo Upload */}
          <div className="space-y-3">
            <div>
              <h3 className="text-base font-extrabold text-[#17211d]">
                {lang === 'kn' ? 'ಫೋಟೋ ಲಗತ್ತಿಸಿ (ಐಚ್ಛಿಕ)' : 'Add a Photo (Recommended)'}
              </h3>
              <p className="text-xs text-[#4b5a53]">
                {lang === 'kn'
                  ? 'ಫೋಟೋದಲ್ಲಿರುವ ಸ್ಥಳವನ್ನು ನಾವು ಸ್ವಯಂಚಾಲಿತವಾಗಿ ಓದಿ, ನಂತರ ಡೇಟಾ ಉಳಿಸಲು ಫೋಟೋ ಗಾತ್ರ ಕಡಿಮೆ ಮಾಡುತ್ತೇವೆ.'
                  : 'We automatically read GPS from your photo before shrinking it to save mobile data.'}
              </p>
            </div>

            <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#0f5132]/40 bg-white/55 p-5 text-center transition hover:border-[#0f5132] hover:bg-[#e8f3ed]/50">
              <Upload className="h-7 w-7 text-[#0f5132]" />
              <span className="mt-2 text-sm font-bold text-[#0f5132]">
                {isProcessingPhotos
                  ? lang === 'kn'
                    ? 'ಫೋಟೋ ಪರಿಶೀಲಿಸಲಾಗುತ್ತಿದೆ...'
                    : 'Reading photo location & shrinking...'
                  : lang === 'kn'
                  ? 'ಫೋಟೋ ತೆಗೆಯಿರಿ ಅಥವಾ ಗ್ಯಾಲರಿಯಿಂದ ಆಯ್ಕೆಮಾಡಿ'
                  : 'Take a photo or choose from phone'}
              </span>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => {
                  handleFilesSelected(e.target.files);
                  e.target.value = '';
                }}
                className="hidden"
              />
            </label>

            {/* Quiet collapsible desktop test helper */}
            <details className="rounded-xl border border-[#e6dcc8] bg-white/55 px-3 py-2 text-xs">
              <summary className="cursor-pointer font-semibold text-[#5e6d65]">
                {lang === 'kn'
                  ? 'ಡೆಸ್ಕ್‌ಟಾಪ್ ಪರೀಕ್ಷೆ: ಮಾದರಿ GPS ಫೋಟೋ ಬಳಸಿ'
                  : 'Testing on desktop? Try a sample geotagged photo'}
              </summary>
              <div className="mt-2 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleLoadSampleExifPhoto('azad')}
                  className="rounded-lg border border-[#cfc3aa] bg-white px-2.5 py-1 font-semibold text-[#0f5132] hover:bg-[#e8f3ed]"
                >
                  + Sample Photo (Azad Nagar)
                </button>
                <button
                  type="button"
                  onClick={() => handleLoadSampleExifPhoto('station')}
                  className="rounded-lg border border-[#cfc3aa] bg-white px-2.5 py-1 font-semibold text-[#7f1d1d] hover:bg-red-50"
                >
                  + Sample Photo (Station Rd)
                </button>
              </div>
            </details>

            {photos.length > 0 && (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {photos.map((photo) => (
                  <div
                    key={photo.id}
                    className="flex items-center gap-3 rounded-xl border border-[#ddd2bc] bg-white/75 p-2"
                  >
                    <img
                      src={photo.dataUrl}
                      alt={photo.fileName}
                      className="h-16 w-20 shrink-0 rounded-lg object-cover border border-[#e2d8c5]"
                    />
                    <div className="min-w-0 flex-1 text-xs">
                      <div className="flex items-center justify-between gap-1">
                        <p className="truncate font-bold text-[#17211d]">{photo.fileName}</p>
                        <button
                          type="button"
                          onClick={() => handleRemovePhoto(photo.id)}
                          className="rounded p-1 text-red-700 hover:bg-red-50"
                          aria-label={`Remove ${photo.fileName}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <p className="text-[11px] text-[#5e6d65]">
                        {formatBytes(photo.originalSizeBytes)} →{' '}
                        <strong className="text-[#0f5132]">
                          {formatBytes(photo.compressedSizeBytes)}
                        </strong>
                      </p>
                      {photo.exifGps ? (
                        <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-800">
                          <Camera className="h-3 w-3" />
                          {lang === 'kn' ? 'ಫೋಟೋದಲ್ಲಿ GPS ಸಿಕ್ಕಿದೆ' : 'GPS found in photo'}
                        </p>
                      ) : (
                        <p className="mt-0.5 text-[11px] text-amber-800">
                          {lang === 'kn' ? 'ಫೋಟೋದಲ್ಲಿ GPS ಇಲ್ಲ' : 'No GPS in photo'}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Conflict Resolution Banner */}
          {photoAnalysis.status === 'conflict' && (
            <div className="space-y-2.5 rounded-xl border-2 border-red-400 bg-red-50 p-4">
              <div className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-700" />
                <div className="text-xs">
                  <p className="font-extrabold text-red-950">
                    {lang === 'kn'
                      ? 'ಈ ಫೋಟೋಗಳು ಬೇರೆ ಬೇರೆ ಸ್ಥಳಗಳನ್ನು ತೋರಿಸುತ್ತಿವೆ'
                      : 'Your photos were taken in different places'}
                  </p>
                  <p className="text-red-900">
                    {lang === 'kn'
                      ? 'ಸರಿಯಾದ ಸ್ಥಳದ ಫೋಟೋವನ್ನು ಆಯ್ಕೆಮಾಡಿ:'
                      : 'Tap the photo that shows the exact problem spot:'}
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {photoAnalysis.candidates.map((cand) => {
                  const chosen =
                    selectedPhotoId === cand.photoId &&
                    locationSource === 'photo_exif_conflict_resolved';
                  return (
                    <button
                      key={cand.photoId}
                      type="button"
                      onClick={() => handleSelectConflictPhoto(cand)}
                      className={`flex items-center gap-2.5 rounded-lg border p-2 text-left text-xs ${
                        chosen
                          ? 'border-[#0f5132] bg-emerald-50 ring-2 ring-[#0f5132]/30'
                          : 'border-red-200 bg-white hover:border-[#0f5132]'
                      }`}
                    >
                      <img
                        src={cand.dataUrl}
                        alt={cand.fileName}
                        className="h-12 w-14 shrink-0 rounded object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-bold text-[#17211d]">{cand.fileName}</p>
                        <p className="font-mono text-[11px] text-[#0f5132]">
                          {cand.lat.toFixed(4)}, {cand.lng.toFixed(4)}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Location Map + Simple Confirmation */}
          <div className="space-y-3 border-t border-[#efe7d6] pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-extrabold text-[#17211d]">
                  {lang === 'kn' ? 'ಸಮಸ್ಯೆಯ ಸ್ಥಳ *' : 'Where is the issue? *'}
                </h3>
                {locationSource && <LocationSourceBadge source={locationSource} lang={lang} />}
              </div>
              <button
                type="button"
                onClick={requestDeviceLocationFallback}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#cfc3aa] bg-white/70 px-3 py-1.5 text-xs font-bold text-[#0f5132] hover:bg-[#e8f3ed]"
              >
                <Locate className="h-3.5 w-3.5" />
                <span>{lang === 'kn' ? 'ನನ್ನ ಸ್ಥಳ ಬಳಸಿ' : 'Use My Location'}</span>
              </button>
            </div>

            {geoStatusNote && (
              <p
                className={`rounded-lg border px-3 py-2 text-xs font-medium ${
                  geoStatus === 'denied_or_unavailable'
                    ? 'border-amber-300 bg-amber-50 text-amber-950'
                    : 'border-sky-300 bg-sky-50 text-sky-950'
                }`}
              >
                {geoStatusNote}
              </p>
            )}

            <RaichurMap
              mode="picker"
              lang={lang}
              lat={pinLat}
              lng={pinLng}
              onChange={handleManualMapChange}
              heightClass="h-64 sm:h-72"
            />

            {pinLat !== null && pinLng !== null && (
              <div
                className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 text-xs ${
                  confirmedByCitizen
                    ? 'border-emerald-300 bg-emerald-50'
                    : 'border-amber-400 bg-amber-50'
                }`}
              >
                <span className="font-bold text-[#17211d]">
                  {confirmedByCitizen
                    ? lang === 'kn'
                      ? '✓ ಸ್ಥಳ ದೃಢೀಕರಿಸಲಾಗಿದೆ'
                      : '✓ Map pin confirmed'
                    : lang === 'kn'
                    ? 'ಪಿನ್ ಸರಿಯಾಗಿದೆಯೇ ಎಂದು ದೃಢೀಕರಿಸಿ'
                    : 'Is this pin on the right spot?'}
                </span>
                {!confirmedByCitizen && (
                  <button
                    type="button"
                    onClick={() => setConfirmedByCitizen(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f5132] px-4 py-2 font-bold text-white hover:bg-[#0a3822]"
                  >
                    <MapPin className="h-3.5 w-3.5" />
                    <span>{lang === 'kn' ? 'ಹೌದು, ದೃಢೀಕರಿಸಿ' : 'Yes, Confirm This Pin'}</span>
                  </button>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="ward-select" className="block text-xs font-bold text-[#17211d]">
                  {lang === 'kn' ? 'ವಾರ್ಡ್ / ಪ್ರದೇಶ' : 'Raichur Area / Ward'}
                </label>
                <select
                  id="ward-select"
                  value={wardId}
                  onChange={(e) => handleJumpToWardPin(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#cfc3aa] bg-white px-3 py-2.5 text-sm font-medium focus:border-[#0f5132] focus:outline-none"
                >
                  {RAICHUR_WARDS.map((w) => (
                    <option key={w.id} value={w.id}>
                      {lang === 'kn' ? w.nameKn : w.nameEn}
                    </option>
                  ))}
                </select>
                {(() => {
                  const selWard = RAICHUR_WARDS.find((w) => w.id === wardId);
                  if (!selWard) return null;
                  return (
                    <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#4b5a53]">
                      <span>
                        {lang === 'kn' ? 'ಪ್ರಮುಖ ಪ್ರದೇಶಗಳು: ' : 'Covers: '}
                        {selWard.landmarks.join(', ')}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleJumpToWardPin(wardId, true)}
                        className="font-bold text-[#0f5132] hover:underline"
                      >
                        {lang === 'kn' ? 'ಪಿನ್ ಇಲ್ಲಿಗೆ ಸರಿಸಿ' : 'Center pin here'}
                      </button>
                    </div>
                  );
                })()}
              </div>

              <div>
                <label htmlFor="landmark-input" className="block text-xs font-bold text-[#17211d]">
                  {lang === 'kn' ? 'ಹತ್ತಿರದ ಗುರುತು (Landmark) *' : 'Nearby Landmark *'}
                </label>
                <input
                  id="landmark-input"
                  type="text"
                  value={nearbyLandmark}
                  onChange={(e) => setNearbyLandmark(e.target.value)}
                  placeholder={
                    lang === 'kn' ? 'ಉದಾ. ಅಂಬೇಡ್ಕರ್ ಪಾರ್ಕ್ ಹತ್ತಿರ' : 'e.g. Opposite Ambedkar Park'
                  }
                  className="mt-1 w-full rounded-xl border border-[#cfc3aa] bg-white px-3.5 py-2.5 text-sm focus:border-[#0f5132] focus:outline-none"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* STEP 3: CONTACT + REVIEW SUMMARY + SUBMIT */}
      {step === 3 && (
        <div className="space-y-5 rounded-2xl border border-white/75 bg-white/65 p-5 shadow-xs backdrop-blur-[2px] sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-extrabold text-[#17211d]">
              {lang === 'kn' ? 'ನಿಮ್ಮ ಸಂಪರ್ಕ ಮತ್ತು ದೃಢೀಕರಣ' : 'Your Contact & Quick Review'}
            </h3>
            {loggedInCitizen ? (
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-900">
                {lang === 'kn' ? 'ಖಾತೆಯಿಂದ ತುಂಬಲಾಗಿದೆ' : `Signed in: ${loggedInCitizen.fullName}`}
              </span>
            ) : (
              onOpenCitizenAuth && (
                <button
                  type="button"
                  onClick={onOpenCitizenAuth}
                  className="text-xs font-bold text-[#0f5132] underline"
                >
                  {lang === 'kn' ? 'ಲಾಗಿನ್ ಮಾಡಿ (ಐಚ್ಛಿಕ) →' : 'Have an account? Sign in →'}
                </button>
              )
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="citizen-name" className="block text-xs font-bold text-[#17211d]">
                {lang === 'kn' ? 'ನಿಮ್ಮ ಹೆಸರು *' : 'Your Name *'}
              </label>
              <input
                id="citizen-name"
                type="text"
                value={citizenName}
                onChange={(e) => setCitizenName(e.target.value)}
                placeholder="Ramesh Kumar"
                className="mt-1 w-full rounded-xl border border-[#cfc3aa] px-3.5 py-2.5 text-sm focus:border-[#0f5132] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="citizen-phone" className="block text-xs font-bold text-[#17211d]">
                {lang === 'kn' ? 'ಮೊಬೈಲ್ ಸಂಖ್ಯೆ (+91) *' : 'Mobile Number (+91) *'}
              </label>
              <input
                id="citizen-phone"
                type="tel"
                value={citizenPhone}
                onChange={(e) => setCitizenPhone(e.target.value)}
                placeholder="98450 12345"
                className="mt-1 w-full rounded-xl border border-[#cfc3aa] px-3.5 py-2.5 text-sm focus:border-[#0f5132] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[#e2d8c5] bg-white/60 p-3 text-xs font-semibold text-[#17211d]">
              <input
                type="checkbox"
                checked={smsConsent}
                onChange={(e) => setSmsConsent(e.target.checked)}
                className="h-4 w-4 accent-[#0f5132]"
              />
              <Phone className="h-4 w-4 text-[#0f5132]" />
              <span>
                {lang === 'kn' ? 'SMS ಮೂಲಕ ಮಾಹಿತಿ ಪಡೆಯಿರಿ' : 'Send SMS updates at every step'}
              </span>
            </label>

            <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[#e2d8c5] bg-white/60 p-3 text-xs font-semibold text-[#17211d]">
              <input
                type="checkbox"
                checked={whatsappConsent}
                onChange={(e) => setWhatsappConsent(e.target.checked)}
                className="h-4 w-4 accent-[#0f5132]"
              />
              <MessageSquare className="h-4 w-4 text-emerald-700" />
              <span>
                {lang === 'kn'
                  ? 'WhatsApp ಮೂಲಕ ಮಾಹಿತಿ ಪಡೆಯಿರಿ'
                  : 'Send WhatsApp updates at every step'}
              </span>
            </label>
          </div>

          {/* Clean Review Summary right before Submit */}
          <div className="rounded-xl border border-[#d9ceb8] bg-white/60 p-4 text-xs space-y-1.5">
            <p className="font-extrabold uppercase tracking-wider text-[#5e6d65]">
              {lang === 'kn' ? 'ದೂರಿನ ಸಾರಾಂಶ' : 'Quick Review'}
            </p>
            <p className="text-sm font-bold text-[#17211d]">{title}</p>
            <p className="text-[#4b5a53]">
              {lang === 'kn'
                ? getServiceMeta(serviceCategory).nameKn
                : getServiceMeta(serviceCategory).nameEn}{' '}
              · {RAICHUR_WARDS.find((w) => w.id === wardId)?.nameEn} · {nearbyLandmark}
            </p>
            <p className="text-[#0f5132] font-semibold">
              {lang === 'kn' ? 'ಹಂಚಿಕೆ: ' : 'Assigned to: '}
              {lang === 'kn' ? routingPreview.department.nameKn : routingPreview.department.nameEn}{' '}
              ({routingPreview.officer.name})
            </p>
          </div>
        </div>
      )}

      {/* Navigation Buttons */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            setErrorMsg(null);
            if (step === 1) onBackHome();
            else setStep((s) => (s - 1) as 1 | 2 | 3);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#cfc3aa] bg-white/75 px-4 py-2.5 text-sm font-semibold text-[#17211d] hover:bg-white"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{step === 1 ? t.navHome : lang === 'kn' ? 'ಹಿಂದೆ' : 'Back'}</span>
        </button>

        {step < 3 ? (
          <button
            type="button"
            onClick={handleNext}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0f5132] px-6 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-[#0a3822]"
          >
            <span>{lang === 'kn' ? 'ಮುಂದೆ' : 'Next'}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            disabled={submitting}
            onClick={handleFinalSubmit}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0f5132] px-6 py-3 text-sm font-extrabold text-white shadow-md hover:bg-[#0a3822] disabled:opacity-60"
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>
              {submitting
                ? lang === 'kn'
                  ? 'ಸಲ್ಲಿಸಲಾಗುತ್ತಿದೆ...'
                  : 'Submitting...'
                : lang === 'kn'
                ? 'ದೂರು ಸಲ್ಲಿಸಿ'
                : 'Submit Report'}
            </span>
          </button>
        )}
      </div>
    </div>
  );
};
