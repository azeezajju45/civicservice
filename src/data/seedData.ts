import { DEFAULT_SLA_RULES, OFFICERS, getWardById } from '../data/raichurCatalog';
import {
  CitizenUser,
  CivicDatabaseState,
  ComplaintRecord,
  NotificationEvent,
  OfficerAccount,
} from '../types/civic';
import { generateSalt, hashPassword } from '../utils/authUtils';
import { createWorkflowNotifications } from '../utils/workflowEngine';

function hoursAgoIso(hours: number): string {
  return new Date(Date.now() - hours * 3600 * 1000).toISOString();
}

function hoursFromNowIso(hours: number): string {
  return new Date(Date.now() + hours * 3600 * 1000).toISOString();
}

function makeSeedPhotoSvgDataUrl(label: string, accent: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="0 0 640 400">
    <rect width="640" height="400" fill="#efe8da"/>
    <rect y="250" width="640" height="150" fill="#323b37"/>
    <rect x="24" y="24" width="592" height="48" rx="6" fill="#0f5132"/>
    <text x="40" y="54" fill="#ffffff" font-family="sans-serif" font-size="18" font-weight="bold">RAICHUR CIVIC PROTOTYPE SAMPLE</text>
    <rect x="44" y="106" width="552" height="114" rx="10" fill="#ffffff" stroke="${accent}" stroke-width="3"/>
    <text x="64" y="148" fill="#17211d" font-family="sans-serif" font-size="20" font-weight="bold">${label}</text>
    <text x="64" y="182" fill="#4b5a53" font-family="sans-serif" font-size="14">Sample civic illustration attached to seeded prototype record</text>
    <circle cx="320" cy="322" r="24" fill="${accent}"/>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function createSeedDatabaseState(): CivicDatabaseState {
  const c1Created = hoursAgoIso(34);
  const c1Assigned = hoursAgoIso(33.9);
  const c2Created = hoursAgoIso(18);
  const c2Assigned = hoursAgoIso(17.9);
  const c3Created = hoursAgoIso(52);
  const c3Resolved = hoursAgoIso(6);
  const c4Created = hoursAgoIso(8);
  const c5Created = hoursAgoIso(4);

  const ward12 = getWardById('ward-12');
  const ward18 = getWardById('ward-18');
  const ward07 = getWardById('ward-07');
  const ward15 = getWardById('ward-15');
  const ward05 = getWardById('ward-05');

  const c1: ComplaintRecord = {
    id: 'cmp-seed-1',
    trackingNumber: 'RCR-2026-1001',
    serviceCategory: 'water',
    title: 'Main drinking water pipeline burst near Teen Kandil Chowk',
    description:
      'Pressurized municipal water has been leaking across the lane since early morning, reducing tap pressure in nearby homes.',
    wardId: ward12.id,
    wardName: ward12.nameEn,
    nearbyLandmark: 'Azad Nagar Chowk, Vidyabharati Road',
    location: {
      lat: 16.1968,
      lng: 77.3425,
      source: 'photo_exif',
      confirmedByCitizen: true,
    },
    photos: [
      {
        id: 'photo-seed-1',
        fileName: 'azad-nagar-pipe-leak.jpg',
        originalSizeBytes: 2450000,
        compressedSizeBytes: 98400,
        dataUrl: makeSeedPhotoSvgDataUrl('Water Pipeline Leak · Ward 12', '#0284c7'),
        mimeType: 'image/svg+xml',
        exifGps: { lat: 16.1968, lng: 77.3425, cameraModel: 'Sample Android Camera' },
        exifReadBeforeCompression: true,
      },
    ],
    citizen: {
      name: 'Farhan Ahmed',
      phone: '+91 98450 11223',
      smsConsent: true,
      whatsappConsent: true,
    },
    priority: 'Critical',
    status: 'Assigned',
    departmentId: 'dept-water',
    assignedOfficerId: 'off-water-1',
    escalationLevel: 1,
    escalatedToOfficerId: 'off-sup-water',
    createdAt: c1Created,
    updatedAt: hoursAgoIso(2),
    // Deliberately past response deadline to demonstrate live overdue / escalation status
    responseDeadlineAt: hoursAgoIso(5),
    resolutionDeadlineAt: hoursAgoIso(1),
    reminderSentAt: hoursAgoIso(10),
    reopenCount: 0,
    timeline: [
      {
        id: 'evt-s1-1',
        timestamp: c1Created,
        type: 'submitted',
        actorName: 'Farhan Ahmed',
        actorRole: 'citizen',
        publicSummaryEn: 'Complaint submitted under Water Supply & Leaks near Teen Kandil Circle, Azad Nagar.',
        publicSummaryKn: 'ತೀನ್ ಕಂದಿಲ್ ವೃತ್ತ, ಆಜಾದ್ ನಗರ ಹತ್ತಿರ ನೀರು ಸರಬರಾಜು ದೂರು ಸಲ್ಲಿಸಲಾಗಿದೆ.',
        statusAfter: 'Submitted',
        isPublic: true,
      },
      {
        id: 'evt-s1-2',
        timestamp: c1Assigned,
        type: 'assigned',
        actorName: 'Raichur Municipal Desk',
        actorRole: 'system',
        publicSummaryEn: 'Routed to Water Supply & UGD Division (Basavaraj Gowda).',
        publicSummaryKn: 'ಕುಡಿಯುವ ನೀರು ಸರಬರಾಜು ವಿಭಾಗಕ್ಕೆ (ಬಸವರಾಜ ಗೌಡ) ನಿಯೋಜಿಸಲಾಗಿದೆ.',
        statusAfter: 'Assigned',
        escalationLevelAfter: 0,
        isPublic: true,
      },
      {
        id: 'evt-s1-3',
        timestamp: hoursAgoIso(10),
        type: 'reminder',
        actorName: 'Deadline Monitor',
        actorRole: 'system',
        publicSummaryEn: 'Deadline reminder issued to Basavaraj Gowda (Response acknowledgement deadline missed).',
        publicSummaryKn: 'ಬಸವರಾಜ ಗೌಡ ಅವರಿಗೆ ಗಡುವು ಎಚ್ಚರಿಕೆ ಕಳುಹಿಸಲಾಗಿದೆ.',
        escalationLevelAfter: 0,
        isPublic: true,
      },
      {
        id: 'evt-s1-4',
        timestamp: hoursAgoIso(9),
        type: 'escalated',
        actorName: 'Escalation Desk',
        actorRole: 'system',
        publicSummaryEn: 'Escalated to Level 1 · Supervisor (Siddaramaiah H.) due to missed SLA deadline.',
        publicSummaryKn: 'ಗಡುವು ಮೀರಿದ ಕಾರಣ ಹಂತ 1 · ಮೇಲ್ವಿಚಾರಕರಿಗೆ (ಸಿದ್ದರಾಮಯ್ಯ ಎಚ್.) ವರ್ಗಾಯಿಸಲಾಗಿದೆ.',
        escalationLevelAfter: 1,
        isPublic: true,
      },
      {
        id: 'evt-s1-5',
        timestamp: hoursAgoIso(2),
        type: 'internal_note',
        actorName: 'Siddaramaiah H.',
        actorRole: 'supervisor',
        publicSummaryEn: 'Internal coordination note.',
        publicSummaryKn: 'ಆಂತರಿಕ ಟಿಪ್ಪಣಿ.',
        internalDetails: 'Valve shut-off crew requested from Ambedkar Tank pump house for 4 PM repair window.',
        isPublic: false,
      },
    ],
  };

  const c2: ComplaintRecord = {
    id: 'cmp-seed-2',
    trackingNumber: 'RCR-2026-1002',
    serviceCategory: 'roads',
    title: 'Deep road crater outside Raichur Railway Station approach',
    description:
      'Two-wheelers and autos are swerving near the entry lane due to a deep pothole filled with rainwater.',
    wardId: ward18.id,
    wardName: ward18.nameEn,
    nearbyLandmark: 'Raichur Railway Station Auto Stand, Station Road',
    location: {
      lat: 16.1921,
      lng: 77.339,
      source: 'photo_exif',
      confirmedByCitizen: true,
    },
    photos: [
      {
        id: 'photo-seed-2',
        fileName: 'station-road-pothole.jpg',
        originalSizeBytes: 1850000,
        compressedSizeBytes: 84200,
        dataUrl: makeSeedPhotoSvgDataUrl('Road Crater · Station Road', '#c6922c'),
        mimeType: 'image/svg+xml',
        exifGps: { lat: 16.1921, lng: 77.339 },
        exifReadBeforeCompression: true,
      },
    ],
    citizen: {
      name: 'Mallamma Patil',
      phone: '+91 99001 44556',
      smsConsent: true,
      whatsappConsent: true,
    },
    priority: 'High',
    status: 'In Progress',
    departmentId: 'dept-engineering',
    assignedOfficerId: 'off-eng-1',
    escalationLevel: 0,
    escalatedToOfficerId: 'off-eng-1',
    createdAt: c2Created,
    updatedAt: hoursAgoIso(4),
    responseDeadlineAt: hoursAgoIso(12),
    resolutionDeadlineAt: hoursFromNowIso(18),
    acknowledgedAt: hoursAgoIso(14),
    reopenCount: 0,
    timeline: [
      {
        id: 'evt-s2-1',
        timestamp: c2Created,
        type: 'submitted',
        actorName: 'Mallamma Patil',
        actorRole: 'citizen',
        publicSummaryEn: 'Complaint submitted under Roads & Potholes near Raichur Railway Station Auto Stand.',
        publicSummaryKn: 'ರಾಯಚೂರು ರೈಲು ನಿಲ್ದಾಣದ ಆಟೋ ನಿಲ್ದಾಣದ ಬಳಿ ರಸ್ತೆ ಗುಂಡಿ ದೂರು ಸಲ್ಲಿಸಲಾಗಿದೆ.',
        statusAfter: 'Submitted',
        isPublic: true,
      },
      {
        id: 'evt-s2-2',
        timestamp: c2Assigned,
        type: 'assigned',
        actorName: 'Raichur Municipal Desk',
        actorRole: 'system',
        publicSummaryEn: 'Routed to Civil Engineering, Roads & Drainage (Anitha Deshmukh).',
        publicSummaryKn: 'ಸಿವಿಲ್ ಎಂಜಿನಿಯರಿಂಗ್ ವಿಭಾಗಕ್ಕೆ (ಅನಿತಾ ದೇಶಮುಖ್) ನಿಯೋಜಿಸಲಾಗಿದೆ.',
        statusAfter: 'Assigned',
        isPublic: true,
      },
      {
        id: 'evt-s2-3',
        timestamp: hoursAgoIso(14),
        type: 'status_change',
        actorName: 'Anitha Deshmukh',
        actorRole: 'service_officer',
        publicSummaryEn: 'Complaint acknowledged by Anitha Deshmukh. Site inspected and barricaded.',
        publicSummaryKn: 'ಅನಿತಾ ದೇಶಮುಖ್ ದೂರನ್ನು ಸ್ವೀಕರಿಸಿದ್ದಾರೆ. ಸ್ಥಳ ಪರಿಶೀಲಿಸಿ ಬ್ಯಾರಿಕೇಡ್ ಹಾಕಲಾಗಿದೆ.',
        statusAfter: 'Acknowledged',
        isPublic: true,
      },
      {
        id: 'evt-s2-4',
        timestamp: hoursAgoIso(4),
        type: 'status_change',
        actorName: 'Anitha Deshmukh',
        actorRole: 'service_officer',
        publicSummaryEn: 'Field repair work is now in progress. Update: Wet-mix leveling completed; hot-mix asphalt scheduled.',
        publicSummaryKn: 'ದುರಸ್ತಿ ಕಾರ್ಯ ಪ್ರಗತಿಯಲ್ಲಿದೆ. ಜಲ್ಲಿ ಸಮತಟ್ಟು ಪೂರ್ಣಗೊಂಡಿದ್ದು, ಡಾಂಬರೀಕರಣ ನಡೆಯಲಿದೆ.',
        internalDetails: 'Contractor batch #ENG-19 mobilized.',
        statusAfter: 'In Progress',
        isPublic: true,
      },
    ],
  };

  const c3: ComplaintRecord = {
    id: 'cmp-seed-3',
    trackingNumber: 'RCR-2026-1003',
    serviceCategory: 'streetlights',
    title: 'Five consecutive LED streetlights dark on Water Tank Road',
    description:
      'Entire residential stretch near the park has been unlit for three nights, causing safety concerns for evening walkers.',
    wardId: ward07.id,
    wardName: ward07.nameEn,
    nearbyLandmark: 'Nijalingappa Colony, Chetana Hospital Road',
    location: {
      lat: 16.207,
      lng: 77.3362,
      source: 'device_gps',
      confirmedByCitizen: true,
    },
    photos: [
      {
        id: 'photo-seed-3',
        fileName: 'nijalingappa-pole-14.jpg',
        originalSizeBytes: 1210000,
        compressedSizeBytes: 71000,
        dataUrl: makeSeedPhotoSvgDataUrl('Streetlights Restored · Ward 07', '#0f5132'),
        mimeType: 'image/svg+xml',
        exifGps: null,
        exifReadBeforeCompression: true,
      },
    ],
    citizen: {
      name: 'Shankaragouda Biradar',
      phone: '+91 97412 88990',
      smsConsent: true,
      whatsappConsent: false,
    },
    priority: 'Medium',
    status: 'Resolved',
    departmentId: 'dept-electrical',
    assignedOfficerId: 'off-elec-2',
    escalationLevel: 0,
    escalatedToOfficerId: 'off-elec-2',
    createdAt: c3Created,
    updatedAt: c3Resolved,
    responseDeadlineAt: hoursAgoIso(46),
    resolutionDeadlineAt: hoursAgoIso(28),
    acknowledgedAt: hoursAgoIso(48),
    resolvedAt: c3Resolved,
    reopenCount: 0,
    timeline: [
      {
        id: 'evt-s3-1',
        timestamp: c3Created,
        type: 'submitted',
        actorName: 'Shankaragouda Biradar',
        actorRole: 'citizen',
        publicSummaryEn: 'Complaint submitted under Streetlights near Nijalingappa Colony Park Gate.',
        publicSummaryKn: 'ನಿಜಲಿಂಗಪ್ಪ ಕಾಲೋನಿ ಉದ್ಯಾನದ ದ್ವಾರದ ಬಳಿ ಬೀದಿ ದೀಪ ದೂರು ಸಲ್ಲಿಸಲಾಗಿದೆ.',
        statusAfter: 'Submitted',
        isPublic: true,
      },
      {
        id: 'evt-s3-2',
        timestamp: hoursAgoIso(51.8),
        type: 'assigned',
        actorName: 'Raichur Municipal Desk',
        actorRole: 'system',
        publicSummaryEn: 'Routed to Street Lighting & Electrical Wing (Sharanabasava Patil).',
        publicSummaryKn: 'ಬೀದಿ ದೀಪ ಮತ್ತು ವಿದ್ಯುತ್ ವಿಭಾಗಕ್ಕೆ (ಶರಣಬಸವ ಪಾಟೀಲ್) ನಿಯೋಜಿಸಲಾಗಿದೆ.',
        statusAfter: 'Assigned',
        isPublic: true,
      },
      {
        id: 'evt-s3-3',
        timestamp: hoursAgoIso(48),
        type: 'status_change',
        actorName: 'Sharanabasava Patil',
        actorRole: 'service_officer',
        publicSummaryEn: 'Complaint acknowledged by Sharanabasava Patil.',
        publicSummaryKn: 'ಶರಣಬಸವ ಪಾಟೀಲ್ ದೂರನ್ನು ಸ್ವೀಕರಿಸಿದ್ದಾರೆ.',
        statusAfter: 'Acknowledged',
        isPublic: true,
      },
      {
        id: 'evt-s3-4',
        timestamp: c3Resolved,
        type: 'status_change',
        actorName: 'Sharanabasava Patil',
        actorRole: 'service_officer',
        publicSummaryEn: 'Issue marked Resolved: Timer relay & 2 failed 60W LED drivers replaced; all 5 poles tested live.',
        publicSummaryKn: 'ಸಮಸ್ಯೆ ಪರಿಹರಿಸಲಾಗಿದೆ: ಟೈಮರ್ ರಿಲೇ ಮತ್ತು 2 ಎಲ್‌ಇಡಿ ಚಾಲಕಗಳನ್ನು ಬದಲಾಯಿಸಲಾಗಿದೆ.',
        statusAfter: 'Resolved',
        isPublic: true,
      },
    ],
  };

  const c4: ComplaintRecord = {
    id: 'cmp-seed-4',
    trackingNumber: 'RCR-2026-1004',
    serviceCategory: 'waste',
    title: 'Overflowing market waste bin near APMC Gunj Gate',
    description:
      'Organic vegetable refuse has spilled onto the side lane near Osmania Market entrance since yesterday evening.',
    wardId: ward15.id,
    wardName: ward15.nameEn,
    nearbyLandmark: 'APMC Gunj Gate, Siya Talab Road',
    location: {
      lat: 16.2157,
      lng: 77.3555,
      source: 'manual_pin',
      confirmedByCitizen: true,
    },
    photos: [],
    citizen: {
      name: 'Laxmi Devi',
      phone: '+91 96112 33445',
      smsConsent: true,
      whatsappConsent: true,
    },
    priority: 'High',
    status: 'Acknowledged',
    departmentId: 'dept-sanitation',
    assignedOfficerId: 'off-san-1',
    escalationLevel: 0,
    escalatedToOfficerId: 'off-san-1',
    createdAt: c4Created,
    updatedAt: hoursAgoIso(5),
    responseDeadlineAt: hoursAgoIso(5),
    resolutionDeadlineAt: hoursFromNowIso(4),
    acknowledgedAt: hoursAgoIso(5),
    reopenCount: 0,
    timeline: [
      {
        id: 'evt-s4-1',
        timestamp: c4Created,
        type: 'submitted',
        actorName: 'Laxmi Devi',
        actorRole: 'citizen',
        publicSummaryEn: 'Complaint submitted under Waste Collection & Dumping near APMC Gunj Gate No. 2.',
        publicSummaryKn: 'ಎಪಿಎಂಸಿ ಗಂಜ್ ಗೇಟ್ 2 ರ ಬಳಿ ತ್ಯಾಜ್ಯ ಸಂಗ್ರಹಣೆ ದೂರು ಸಲ್ಲಿಸಲಾಗಿದೆ.',
        statusAfter: 'Submitted',
        isPublic: true,
      },
      {
        id: 'evt-s4-2',
        timestamp: hoursAgoIso(7.9),
        type: 'assigned',
        actorName: 'Raichur Municipal Desk',
        actorRole: 'system',
        publicSummaryEn: 'Routed to Public Health & Solid Waste Management (Kavitha Nayak).',
        publicSummaryKn: 'ಸಾರ್ವಜನಿಕ ಆರೋಗ್ಯ ಮತ್ತು ತ್ಯಾಜ್ಯ ನಿರ್ವಹಣೆ ವಿಭಾಗಕ್ಕೆ (ಕವಿತಾ ನಾಯಕ್) ನಿಯೋಜಿಸಲಾಗಿದೆ.',
        statusAfter: 'Assigned',
        isPublic: true,
      },
      {
        id: 'evt-s4-3',
        timestamp: hoursAgoIso(5),
        type: 'status_change',
        actorName: 'Kavitha Nayak',
        actorRole: 'service_officer',
        publicSummaryEn: 'Complaint acknowledged by Kavitha Nayak. Tipper auto dispatched for afternoon clearance.',
        publicSummaryKn: 'ಕವಿತಾ ನಾಯಕ್ ದೂರನ್ನು ಸ್ವೀಕರಿಸಿದ್ದಾರೆ. ಮಧ್ಯಾಹ್ನ ಸ್ವಚ್ಛತಾ ವಾಹನ ಕಳುಹಿಸಲಾಗುವುದು.',
        statusAfter: 'Acknowledged',
        isPublic: true,
      },
    ],
  };

  const c5: ComplaintRecord = {
    id: 'cmp-seed-5',
    trackingNumber: 'RCR-2026-1005',
    serviceCategory: 'drainage',
    title: 'Blocked roadside stormwater drain near RIMS Hospital front gate',
    description:
      'Silt and plastic debris blocking the stormwater culvert causing stagnant water along the pedestrian entrance.',
    wardId: ward05.id,
    wardName: ward05.nameEn,
    nearbyLandmark: 'RIMS Teaching Hospital Main Gate, Hyderabad Road',
    location: {
      lat: 16.2313,
      lng: 77.3606,
      source: 'photo_exif',
      confirmedByCitizen: true,
    },
    photos: [],
    citizen: {
      name: 'Dr. Arvind Kulkarni',
      phone: '+91 94481 77665',
      smsConsent: true,
      whatsappConsent: true,
    },
    priority: 'High',
    status: 'Assigned',
    departmentId: 'dept-engineering',
    assignedOfficerId: 'off-eng-2',
    escalationLevel: 0,
    escalatedToOfficerId: 'off-eng-2',
    createdAt: c5Created,
    updatedAt: c5Created,
    // Already overdue on response to showcase live SLA sweep
    responseDeadlineAt: hoursAgoIso(1),
    resolutionDeadlineAt: hoursFromNowIso(14),
    reopenCount: 0,
    timeline: [
      {
        id: 'evt-s5-1',
        timestamp: c5Created,
        type: 'submitted',
        actorName: 'Dr. Arvind Kulkarni',
        actorRole: 'citizen',
        publicSummaryEn: 'Complaint submitted under Drainage & Flooding near RIMS Hospital Main Gate.',
        publicSummaryKn: 'ರಿಮ್ಸ್ ಆಸ್ಪತ್ರೆ ಮುಖ್ಯ ದ್ವಾರದ ಬಳಿ ಚರಂಡಿ ದೂರು ಸಲ್ಲಿಸಲಾಗಿದೆ.',
        statusAfter: 'Submitted',
        isPublic: true,
      },
      {
        id: 'evt-s5-2',
        timestamp: hoursAgoIso(3.9),
        type: 'assigned',
        actorName: 'Raichur Municipal Desk',
        actorRole: 'system',
        publicSummaryEn: 'Routed to Civil Engineering, Roads & Drainage (Mohammed Iliyas Pasha).',
        publicSummaryKn: 'ಸಿವಿಲ್ ಎಂಜಿನಿಯರಿಂಗ್ ವಿಭಾಗಕ್ಕೆ (ಮೊಹಮ್ಮದ್ ಇಲಿಯಾಸ್ ಪಾಷಾ) ನಿಯೋಜಿಸಲಾಗಿದೆ.',
        statusAfter: 'Assigned',
        isPublic: true,
      },
    ],
  };

  const complaints = [c1, c2, c3, c4, c5];
  const notifications: NotificationEvent[] = [
    ...createWorkflowNotifications({
      complaint: { ...c1, status: 'Submitted' },
      step: 'receipt',
      detailEn: 'Complaint received for Ward 12 – Azad Nagar.',
      detailKn: 'ವಾರ್ಡ್ 12 – ಆಜಾದ್ ನಗರ ದೂರು ಸ್ವೀಕರಿಸಲಾಗಿದೆ.',
      timestamp: c1Created,
    }),
    ...createWorkflowNotifications({
      complaint: { ...c1, status: 'Assigned' },
      step: 'assigned',
      detailEn: 'Assigned to Basavaraj Gowda (Water Supply & UGD Division).',
      detailKn: 'ಬಸವರಾಜ ಗೌಡ ಅವರಿಗೆ ನಿಯೋಜಿಸಲಾಗಿದೆ.',
      timestamp: c1Assigned,
    }),
    ...createWorkflowNotifications({
      complaint: c1,
      step: 'reminder',
      detailEn: 'Response acknowledgement deadline missed. Reminder sent to Basavaraj Gowda.',
      detailKn: 'ಪ್ರತಿಕ್ರಿಯೆ ಗಡುವು ಮೀರಿದೆ. ಬಸವರಾಜ ಗೌಡ ಅವರಿಗೆ ಎಚ್ಚರಿಕೆ ಕಳುಹಿಸಲಾಗಿದೆ.',
      timestamp: hoursAgoIso(10),
    }),
    ...createWorkflowNotifications({
      complaint: c1,
      step: 'escalated',
      detailEn: 'Escalated to Level 1 · Supervisor (Siddaramaiah H.).',
      detailKn: 'ಹಂತ 1 · ಮೇಲ್ವಿಚಾರಕರಿಗೆ (ಸಿದ್ದರಾಮಯ್ಯ ಎಚ್.) ವರ್ಗಾಯಿಸಲಾಗಿದೆ.',
      timestamp: hoursAgoIso(9),
    }),
    ...createWorkflowNotifications({
      complaint: { ...c2, status: 'Submitted' },
      step: 'receipt',
      detailEn: 'Complaint received for Ward 18 – Station Road.',
      detailKn: 'ವಾರ್ಡ್ 18 – ಸ್ಟೇಷನ್ ರಸ್ತೆ ದೂರು ಸ್ವೀಕರಿಸಲಾಗಿದೆ.',
      timestamp: c2Created,
    }),
    ...createWorkflowNotifications({
      complaint: c2,
      step: 'in_progress',
      detailEn: 'Wet-mix leveling completed; hot-mix asphalt scheduled.',
      detailKn: 'ಜಲ್ಲಿ ಸಮತಟ್ಟು ಪೂರ್ಣಗೊಂಡಿದೆ.',
      timestamp: hoursAgoIso(4),
    }),
    ...createWorkflowNotifications({
      complaint: c3,
      step: 'resolved',
      detailEn: 'All 5 streetlights repaired. Confirm on tracking page.',
      detailKn: 'ಎಲ್ಲಾ 5 ಬೀದಿ ದೀಪಗಳನ್ನು ಸರಿಪಡಿಸಲಾಗಿದೆ.',
      timestamp: c3Resolved,
    }),
    ...createWorkflowNotifications({
      complaint: c4,
      step: 'acknowledged',
      detailEn: 'Acknowledged by Kavitha Nayak.',
      detailKn: 'ಕವಿತಾ ನಾಯಕ್ ದೂರನ್ನು ಸ್ವೀಕರಿಸಿದ್ದಾರೆ.',
      timestamp: hoursAgoIso(5),
    }),
    ...createWorkflowNotifications({
      complaint: c5,
      step: 'assigned',
      detailEn: 'Assigned to Mohammed Iliyas Pasha.',
      detailKn: 'ಮೊಹಮ್ಮದ್ ಇಲಿಯಾಸ್ ಪಾಷಾ ಅವರಿಗೆ ನಿಯೋಜಿಸಲಾಗಿದೆ.',
      timestamp: hoursAgoIso(3.9),
    }),
  ];

  const seedCitizens: CitizenUser[] = [
    {
      id: 'cit-seed-1',
      fullName: 'Farhan Ahmed',
      phone: '+91 98450 11223',
      wardId: 'ward-12',
      email: 'farhan.ahmed@example.in',
      defaultSmsConsent: true,
      defaultWhatsappConsent: true,
      salt: 'seed-cit-1',
      passwordHash: hashPassword('Citizen@123', 'seed-cit-1'),
      createdAt: c1Created,
    },
    {
      id: 'cit-seed-2',
      fullName: 'Mallamma Patil',
      phone: '+91 99001 44556',
      wardId: 'ward-18',
      email: 'mallamma.patil@example.in',
      defaultSmsConsent: true,
      defaultWhatsappConsent: true,
      salt: 'seed-cit-2',
      passwordHash: hashPassword('Citizen@123', 'seed-cit-2'),
      createdAt: c2Created,
    },
    {
      id: 'cit-seed-3',
      fullName: 'Shankaragouda Biradar',
      phone: '+91 97412 88990',
      wardId: 'ward-07',
      email: 'shankar.biradar@example.in',
      defaultSmsConsent: true,
      defaultWhatsappConsent: false,
      salt: 'seed-cit-3',
      passwordHash: hashPassword('Citizen@123', 'seed-cit-3'),
      createdAt: c3Created,
    },
  ];

  const seedOfficers: OfficerAccount[] = OFFICERS.map((off) => {
    const salt = `seed-${off.id}`;
    return {
      ...off,
      email: `${off.badgeId.toLowerCase()}@raichur.gov.in`,
      salt,
      passwordHash: hashPassword('Officer@123', salt),
      accountStatus: 'active',
      registeredAt: hoursAgoIso(120),
      isSeeded: true,
    };
  });

  // Preserve unused generateSalt import check cleanly
  void generateSalt;

  return {
    version: 2,
    complaints,
    notifications,
    slaRules: DEFAULT_SLA_RULES,
    citizenUsers: seedCitizens,
    officers: seedOfficers,
    lastEscalationCheckAt: new Date().toISOString(),
  };
}
