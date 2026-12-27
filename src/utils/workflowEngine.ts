import {
  ESCALATION_LABELS,
  getDepartmentById,
  getEscalationTargetOfficer,
  getServiceMeta,
  getWardById,
  routeComplaintToDepartmentAndOfficer,
} from '../data/raichurCatalog';
import { STATUS_LABELS } from '../i18n/translations';
import {
  CitizenContact,
  ComplaintLocation,
  ComplaintRecord,
  ComplaintStatus,
  EscalationLevel,
  NotificationChannel,
  NotificationEvent,
  NotificationWorkflowStep,
  OfficerAccount,
  PhotoAttachment,
  PriorityLevel,
  PublicComplaintSummary,
  ServiceCategoryId,
  SlaRule,
  StaffRole,
  TimelineEvent,
} from '../types/civic';

/**
 * Integration boundary for future server-side SMS Gateway & WhatsApp Business API.
 * Browser prototype NEVER stores or reads real provider API keys/tokens.
 */
export interface ServerNotificationGatewayContract {
  mode: 'prototype_simulated_log' | 'server_proxy_configured';
  endpointPath: '/api/notify';
  supportedSmsEnvVars: string[];
  supportedWhatsappEnvVars: string[];
  note: string;
}

export const GATEWAY_INTEGRATION_CONTRACT: ServerNotificationGatewayContract = {
  mode: 'prototype_simulated_log',
  endpointPath: '/api/notify',
  supportedSmsEnvVars: [
    'FAST2SMS_API_KEY',
    'TEXTBELT_API_KEY',
    'TWILIO_ACCOUNT_SID',
    'TWILIO_AUTH_TOKEN',
    'TWILIO_FROM_NUMBER',
    'SMS_WEBHOOK_URL',
  ],
  supportedWhatsappEnvVars: [
    'WHATSAPP_ACCESS_TOKEN',
    'WHATSAPP_PHONE_NUMBER_ID',
    'WHATSAPP_TEMPLATE_NAME',
    'TWILIO_WHATSAPP_FROM',
    'WHATSAPP_WEBHOOK_URL',
  ],
  note: 'Provider credentials must live strictly in server-side Vercel environment variables behind /api/notify — never in browser code.',
};

function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function normalizeIndianPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return `+91 ${digits.slice(2, 7)} ${digits.slice(7)}`;
  }
  if (digits.length === 10) {
    return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
  }
  return raw.trim();
}

export function extractLast10Digits(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

export function maskPhoneNumber(phone: string): string {
  const last10 = extractLast10Digits(phone);
  if (last10.length < 4) return '******';
  return `+91 ******${last10.slice(-4)}`;
}

export function buildTrackingUrl(trackingNumber: string): string {
  if (typeof window !== 'undefined' && window.location?.origin) {
    return `${window.location.origin}/?track=${encodeURIComponent(trackingNumber)}`;
  }
  return `https://civic-prototype.raichur.local/?track=${encodeURIComponent(trackingNumber)}`;
}

export function getSlaRule(
  rules: SlaRule[],
  category: ServiceCategoryId,
  priority: PriorityLevel
): SlaRule {
  return (
    rules.find((r) => r.category === category && r.priority === priority) ?? {
      category,
      priority,
      responseHours: 6,
      resolutionHours: 48,
    }
  );
}

export function addHoursIso(baseIso: string, hours: number): string {
  const dt = new Date(baseIso);
  dt.setTime(dt.getTime() + hours * 3600 * 1000);
  return dt.toISOString();
}

export function generateTrackingNumber(existing: ComplaintRecord[]): string {
  const year = new Date().getFullYear();
  let seq = 1001 + existing.length;
  const used = new Set(existing.map((c) => c.trackingNumber));
  while (used.has(`RCR-${year}-${seq}`)) {
    seq++;
  }
  return `RCR-${year}-${seq}`;
}

export function createWorkflowNotifications(params: {
  complaint: ComplaintRecord;
  step: NotificationWorkflowStep;
  detailEn: string;
  detailKn: string;
  timestamp: string;
}): NotificationEvent[] {
  const { complaint, step, detailEn, detailKn, timestamp } = params;
  const serviceMeta = getServiceMeta(complaint.serviceCategory);
  const trackingUrl = buildTrackingUrl(complaint.trackingNumber);
  const statusEn = STATUS_LABELS[complaint.status].en;
  const statusKn = STATUS_LABELS[complaint.status].kn;
  const formattedTime = new Date(timestamp).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const messageEn = `[Raichur Civic] #${complaint.trackingNumber} (${serviceMeta.nameEn}) — Status: ${statusEn}. ${detailEn} Time: ${formattedTime}. Track: ${trackingUrl}`;
  const messageKn = `[ರಾಯಚೂರು ನಾಗರಿಕ] #${complaint.trackingNumber} (${serviceMeta.nameKn}) — ಸ್ಥಿತಿ: ${statusKn}. ${detailKn} ಸಮಯ: ${formattedTime}. ಟ್ರ್ಯಾಕ್: ${trackingUrl}`;

  const channels: Array<{ channel: NotificationChannel; consent: boolean }> = [
    { channel: 'SMS', consent: complaint.citizen.smsConsent },
    { channel: 'WhatsApp', consent: complaint.citizen.whatsappConsent },
  ];

  return channels.map(({ channel, consent }) => ({
    id: makeId('notif'),
    complaintId: complaint.id,
    trackingNumber: complaint.trackingNumber,
    channel,
    workflowStep: step,
    category: complaint.serviceCategory,
    complaintStatus: complaint.status,
    recipientPhone: complaint.citizen.phone,
    recipientMasked: maskPhoneNumber(complaint.citizen.phone),
    consentGranted: consent,
    deliveryStatus: consent ? 'simulated_sent' : 'consent_withheld',
    providerMode: 'prototype_simulated_log',
    messageEn,
    messageKn,
    trackingUrl,
    createdAt: timestamp,
    failureReason: consent ? undefined : `Citizen declined ${channel} notifications`,
    retryCount: 0,
  }));
}

export interface CreateComplaintInput {
  serviceCategory: ServiceCategoryId;
  title: string;
  description: string;
  wardId: string;
  nearbyLandmark: string;
  location: ComplaintLocation;
  photos: PhotoAttachment[];
  citizen: CitizenContact;
  priority?: PriorityLevel;
}

export function createComplaintSubmission(
  input: CreateComplaintInput,
  existingComplaints: ComplaintRecord[],
  slaRules: SlaRule[],
  nowIso = new Date().toISOString(),
  officersList?: OfficerAccount[]
): { complaint: ComplaintRecord; notifications: NotificationEvent[] } {
  const serviceMeta = getServiceMeta(input.serviceCategory);
  const ward = getWardById(input.wardId);
  const priority = input.priority ?? serviceMeta.defaultPriority;
  const sla = getSlaRule(slaRules, input.serviceCategory, priority);
  const { department, officer } = routeComplaintToDepartmentAndOfficer(
    input.serviceCategory,
    ward.id,
    officersList
  );

  const trackingNumber = generateTrackingNumber(existingComplaints);
  const normalizedCitizen: CitizenContact = {
    ...input.citizen,
    phone: normalizeIndianPhone(input.citizen.phone),
  };

  const submittedAt = nowIso;
  const assignedAt = new Date(new Date(nowIso).getTime() + 1000).toISOString();

  const timeline: TimelineEvent[] = [
    {
      id: makeId('evt'),
      timestamp: submittedAt,
      type: 'submitted',
      actorName: normalizedCitizen.name,
      actorRole: 'citizen',
      publicSummaryEn: `Complaint submitted under ${serviceMeta.nameEn} near ${input.nearbyLandmark}.`,
      publicSummaryKn: `${input.nearbyLandmark} ಹತ್ತಿರ ${serviceMeta.nameKn} ವಿಭಾಗದಲ್ಲಿ ದೂರು ಸಲ್ಲಿಸಲಾಗಿದೆ.`,
      statusAfter: 'Submitted',
      isPublic: true,
    },
    {
      id: makeId('evt'),
      timestamp: assignedAt,
      type: 'assigned',
      actorName: 'Raichur Routing Engine',
      actorRole: 'system',
      publicSummaryEn: `Routed to ${department.nameEn} (${officer.name}, ${officer.designationEn}).`,
      publicSummaryKn: `${department.nameKn} (${officer.name}) ಅವರಿಗೆ ಸ್ವಯಂ ನಿಯೋಜಿಸಲಾಗಿದೆ.`,
      internalDetails: `Auto-routed via ward ${ward.number} (${ward.nameEn}) & category ${input.serviceCategory}. SLA response: ${sla.responseHours}h, resolution: ${sla.resolutionHours}h.`,
      statusAfter: 'Assigned',
      escalationLevelAfter: 0,
      isPublic: true,
    },
  ];

  const complaint: ComplaintRecord = {
    id: makeId('cmp'),
    trackingNumber,
    serviceCategory: input.serviceCategory,
    title: input.title.trim(),
    description: input.description.trim(),
    wardId: ward.id,
    wardName: ward.nameEn,
    nearbyLandmark: input.nearbyLandmark.trim(),
    location: input.location,
    photos: input.photos,
    citizen: normalizedCitizen,
    priority,
    status: 'Assigned',
    departmentId: department.id,
    assignedOfficerId: officer.id,
    escalationLevel: 0,
    escalatedToOfficerId: officer.id,
    createdAt: submittedAt,
    updatedAt: assignedAt,
    responseDeadlineAt: addHoursIso(assignedAt, sla.responseHours),
    resolutionDeadlineAt: addHoursIso(assignedAt, sla.resolutionHours),
    reopenCount: 0,
    timeline,
  };

  // Emit SMS + WhatsApp for BOTH receipt (Submitted) AND initial assignment (Assigned)
  const receiptComplaintView: ComplaintRecord = { ...complaint, status: 'Submitted' };
  const receiptNotifs = createWorkflowNotifications({
    complaint: receiptComplaintView,
    step: 'receipt',
    detailEn: `Complaint received for ${ward.nameEn}.`,
    detailKn: `${ward.nameKn} ವ್ಯಾಪ್ತಿಯ ದೂರು ಸ್ವೀಕರಿಸಲಾಗಿದೆ.`,
    timestamp: submittedAt,
  });

  const assignedNotifs = createWorkflowNotifications({
    complaint,
    step: 'assigned',
    detailEn: `Assigned to ${officer.name} (${department.nameEn}).`,
    detailKn: `${officer.name} (${department.nameKn}) ಅವರಿಗೆ ನಿಯೋಜಿಸಲಾಗಿದೆ.`,
    timestamp: assignedAt,
  });

  return {
    complaint,
    notifications: [...receiptNotifs, ...assignedNotifs],
  };
}

export function isComplaintTerminal(status: ComplaintStatus): boolean {
  return status === 'Resolved' || status === 'Rejected' || status === 'Closed';
}

export function isComplaintOverdue(
  complaint: ComplaintRecord,
  nowMs = Date.now()
): boolean {
  if (isComplaintTerminal(complaint.status)) return false;
  if (!complaint.acknowledgedAt && new Date(complaint.responseDeadlineAt).getTime() < nowMs) {
    return true;
  }
  return new Date(complaint.resolutionDeadlineAt).getTime() < nowMs;
}

export function transitionComplaintStatus(params: {
  complaint: ComplaintRecord;
  nextStatus: ComplaintStatus;
  actor: OfficerAccount;
  note?: string;
  rejectionReason?: string;
  nowIso?: string;
}): { complaint: ComplaintRecord; notifications: NotificationEvent[] } {
  const { complaint, nextStatus, actor, note, rejectionReason, nowIso = new Date().toISOString() } = params;

  if (nextStatus === 'Rejected' && (!rejectionReason || !rejectionReason.trim())) {
    throw new Error('A clear reason is required when rejecting a complaint.');
  }

  let step: NotificationWorkflowStep = 'in_progress';
  let publicSummaryEn = `Status updated to ${nextStatus} by ${actor.name}.`;
  let publicSummaryKn = `${actor.name} ಅವರಿಂದ ಸ್ಥಿತಿಯನ್ನು ${STATUS_LABELS[nextStatus].kn} ಎಂದು ನವೀಕರಿಸಲಾಗಿದೆ.`;
  let detailEn = publicSummaryEn;
  let detailKn = publicSummaryKn;
  let eventType: TimelineEvent['type'] = 'status_change';

  if (nextStatus === 'Acknowledged') {
    step = 'acknowledged';
    publicSummaryEn = `Complaint acknowledged by ${actor.name} (${actor.designationEn}). Inspection scheduled.`;
    publicSummaryKn = `${actor.name} ದೂರನ್ನು ಸ್ವೀಕರಿಸಿದ್ದಾರೆ. ಸ್ಥಳ ಪರಿಶೀಲನೆ ನಿಗದಿಯಾಗಿದೆ.`;
    detailEn = `Acknowledged by ${actor.name}.`;
    detailKn = `${actor.name} ದೂರನ್ನು ಸ್ವೀಕರಿಸಿದ್ದಾರೆ.`;
  } else if (nextStatus === 'In Progress') {
    step = 'in_progress';
    publicSummaryEn = `Field repair work is now in progress under ${actor.name}.${note ? ` Update: ${note.trim()}` : ''}`;
    publicSummaryKn = `${actor.name} ನೇತೃತ್ವದಲ್ಲಿ ದುರಸ್ತಿ ಕಾರ್ಯ ಪ್ರಗತಿಯಲ್ಲಿದೆ.${note ? ` ಮಾಹಿತಿ: ${note.trim()}` : ''}`;
    detailEn = note?.trim() ? `Work in progress: ${note.trim()}` : 'Field team started work.';
    detailKn = note?.trim() ? `ಕೆಲಸ ಪ್ರಗತಿಯಲ್ಲಿದೆ: ${note.trim()}` : 'ಕ್ಷೇತ್ರ ತಂಡ ಕೆಲಸ ಪ್ರಾರಂಭಿಸಿದೆ.';
  } else if (nextStatus === 'Resolved') {
    step = 'resolved';
    publicSummaryEn = `Issue marked Resolved by ${actor.name}. Please confirm if fixed or reopen if problem remains.${note ? ` Summary: ${note.trim()}` : ''}`;
    publicSummaryKn = `${actor.name} ಸಮಸ್ಯೆಯನ್ನು ಪರಿಹರಿಸಲಾಗಿದೆ ಎಂದು ಗುರುತಿಸಿದ್ದಾರೆ. ದಯವಿಟ್ಟು ಪರಿಶೀಲಿಸಿ ದೃಢೀಕರಿಸಿ ಅಥವಾ ಮರುತೆರೆಯಿರಿ.`;
    detailEn = 'Repair completed. Please confirm on the tracking page.';
    detailKn = 'ದುರಸ್ತಿ ಪೂರ್ಣಗೊಂಡಿದೆ. ದಯವಿಟ್ಟು ಟ್ರ್ಯಾಕಿಂಗ್ ಪುಟದಲ್ಲಿ ದೃಢೀಕರಿಸಿ.';
  } else if (nextStatus === 'Rejected') {
    step = 'rejected';
    eventType = 'rejected';
    publicSummaryEn = `Complaint rejected by ${actor.name}. Reason: ${rejectionReason!.trim()}`;
    publicSummaryKn = `${actor.name} ದೂರನ್ನು ತಿರಸ್ಕರಿಸಿದ್ದಾರೆ. ಕಾರಣ: ${rejectionReason!.trim()}`;
    detailEn = `Rejected: ${rejectionReason!.trim()}`;
    detailKn = `ತಿರಸ್ಕರಿಸಲಾಗಿದೆ: ${rejectionReason!.trim()}`;
  } else if (nextStatus === 'Closed') {
    step = 'closed';
    eventType = 'closed';
    publicSummaryEn = `Complaint formally closed by ${actor.name}.${note ? ` Note: ${note.trim()}` : ''}`;
    publicSummaryKn = `${actor.name} ದೂರನ್ನು ಅಧಿಕೃತವಾಗಿ ಮುಕ್ತಾಯಗೊಳಿಸಿದ್ದಾರೆ.`;
    detailEn = 'Complaint closed.';
    detailKn = 'ದೂರು ಮುಕ್ತಾಯಗೊಂಡಿದೆ.';
  }

  const event: TimelineEvent = {
    id: makeId('evt'),
    timestamp: nowIso,
    type: eventType,
    actorName: actor.name,
    actorRole: actor.role,
    publicSummaryEn,
    publicSummaryKn,
    internalDetails: note?.trim() || undefined,
    statusAfter: nextStatus,
    isPublic: true,
  };

  const updated: ComplaintRecord = {
    ...complaint,
    status: nextStatus,
    rejectionReason: nextStatus === 'Rejected' ? rejectionReason?.trim() : complaint.rejectionReason,
    updatedAt: nowIso,
    acknowledgedAt:
      nextStatus === 'Acknowledged' && !complaint.acknowledgedAt ? nowIso : complaint.acknowledgedAt,
    resolvedAt: nextStatus === 'Resolved' ? nowIso : complaint.resolvedAt,
    closedAt: nextStatus === 'Closed' ? nowIso : complaint.closedAt,
    timeline: [...complaint.timeline, event],
  };

  const notifications = createWorkflowNotifications({
    complaint: updated,
    step,
    detailEn,
    detailKn,
    timestamp: nowIso,
  });

  return { complaint: updated, notifications };
}

export function reassignComplaintOfficer(params: {
  complaint: ComplaintRecord;
  targetOfficer: OfficerAccount;
  actor: OfficerAccount;
  reason?: string;
  nowIso?: string;
}): { complaint: ComplaintRecord; notifications: NotificationEvent[] } {
  const { complaint, targetOfficer, actor, reason, nowIso = new Date().toISOString() } = params;
  const targetDept = getDepartmentById(targetOfficer.departmentId);

  const event: TimelineEvent = {
    id: makeId('evt'),
    timestamp: nowIso,
    type: 'reassigned',
    actorName: actor.name,
    actorRole: actor.role,
    publicSummaryEn: `Complaint reassigned to ${targetOfficer.name} (${targetDept.nameEn}).`,
    publicSummaryKn: `ದೂರನ್ನು ${targetOfficer.name} (${targetDept.nameKn}) ಅವರಿಗೆ ಮರುನಿಯೋಜಿಸಲಾಗಿದೆ.`,
    internalDetails: reason?.trim()
      ? `Reassigned by ${actor.name} (${actor.role}): ${reason.trim()}`
      : `Reassigned by ${actor.name} (${actor.role}).`,
    statusAfter: complaint.status === 'Submitted' ? 'Assigned' : complaint.status,
    isPublic: true,
  };

  const nextStatus: ComplaintStatus =
    complaint.status === 'Submitted' ? 'Assigned' : complaint.status;

  const updated: ComplaintRecord = {
    ...complaint,
    departmentId: targetOfficer.departmentId === 'all' ? complaint.departmentId : targetOfficer.departmentId,
    assignedOfficerId: targetOfficer.id,
    status: nextStatus,
    updatedAt: nowIso,
    timeline: [...complaint.timeline, event],
  };

  const notifications = createWorkflowNotifications({
    complaint: updated,
    step: 'reassigned',
    detailEn: `Reassigned to ${targetOfficer.name} (${targetDept.nameEn}).`,
    detailKn: `${targetOfficer.name} (${targetDept.nameKn}) ಅವರಿಗೆ ಮರುನಿಯೋಜಿಸಲಾಗಿದೆ.`,
    timestamp: nowIso,
  });

  return { complaint: updated, notifications };
}

export function addInternalStaffNote(params: {
  complaint: ComplaintRecord;
  actor: OfficerAccount;
  noteText: string;
  nowIso?: string;
}): ComplaintRecord {
  const { complaint, actor, noteText, nowIso = new Date().toISOString() } = params;
  const trimmed = noteText.trim();
  if (!trimmed) return complaint;

  const event: TimelineEvent = {
    id: makeId('note'),
    timestamp: nowIso,
    type: 'internal_note',
    actorName: actor.name,
    actorRole: actor.role,
    publicSummaryEn: 'Internal staff coordination note logged.',
    publicSummaryKn: 'ಆಂತರಿಕ ಸಿಬ್ಬಂದಿ ಟಿಪ್ಪಣಿ ದಾಖಲಾಗಿದೆ.',
    internalDetails: trimmed,
    isPublic: false,
  };

  return {
    ...complaint,
    updatedAt: nowIso,
    timeline: [...complaint.timeline, event],
  };
}

export function submitCitizenFeedback(params: {
  complaint: ComplaintRecord;
  confirmedFixed: boolean;
  rating?: number;
  comment?: string;
  slaRules: SlaRule[];
  nowIso?: string;
  officersList?: OfficerAccount[];
}): { complaint: ComplaintRecord; notifications: NotificationEvent[] } {
  const {
    complaint,
    confirmedFixed,
    rating,
    comment,
    slaRules,
    nowIso = new Date().toISOString(),
    officersList,
  } = params;

  if (confirmedFixed) {
    const event: TimelineEvent = {
      id: makeId('evt'),
      timestamp: nowIso,
      type: 'citizen_feedback',
      actorName: complaint.citizen.name,
      actorRole: 'citizen',
      publicSummaryEn: `Citizen confirmed the issue is resolved${rating ? ` (${rating}/5)` : ''}.${comment?.trim() ? ` "${comment.trim()}"` : ''}`,
      publicSummaryKn: `ಸಮಸ್ಯೆ ಬಗೆಹರಿದಿದೆ ಎಂದು ನಾಗರಿಕರು ದೃಢೀಕರಿಸಿದ್ದಾರೆ${rating ? ` (${rating}/5)` : ''}.`,
      statusAfter: 'Closed',
      isPublic: true,
    };

    const updated: ComplaintRecord = {
      ...complaint,
      status: 'Closed',
      closedAt: nowIso,
      updatedAt: nowIso,
      citizenFeedback: {
        confirmedFixed: true,
        rating,
        comment: comment?.trim() || undefined,
        submittedAt: nowIso,
      },
      timeline: [...complaint.timeline, event],
    };

    const notifications = createWorkflowNotifications({
      complaint: updated,
      step: 'closed',
      detailEn: 'Thank you for confirming the repair. Complaint is now closed.',
      detailKn: 'ದುರಸ್ತಿಯನ್ನು ದೃಢೀಕರಿಸಿದ್ದಕ್ಕಾಗಿ ಧನ್ಯವಾದಗಳು. ದೂರು ಮುಕ್ತಾಯಗೊಂಡಿದೆ.',
      timestamp: nowIso,
    });

    return { complaint: updated, notifications };
  }

  // Citizen reports issue remains -> Reopen and escalate 1 level if possible
  const nextLevel = Math.min(3, complaint.escalationLevel + 1) as EscalationLevel;
  const escalatedOfficer = getEscalationTargetOfficer(
    complaint.departmentId,
    nextLevel,
    complaint.assignedOfficerId,
    officersList
  );
  const sla = getSlaRule(slaRules, complaint.serviceCategory, complaint.priority);

  const event: TimelineEvent = {
    id: makeId('evt'),
    timestamp: nowIso,
    type: 'reopened',
    actorName: complaint.citizen.name,
    actorRole: 'citizen',
    publicSummaryEn: `Citizen reported the problem remains and reopened the ticket.${comment?.trim() ? ` Reason: ${comment.trim()}` : ''} Escalated to ${ESCALATION_LABELS[nextLevel].en} (${escalatedOfficer.name}).`,
    publicSummaryKn: `ಸಮಸ್ಯೆ ಇನ್ನೂ ಉಳಿದಿದೆ ಎಂದು ನಾಗರಿಕರು ದೂರನ್ನು ಮರುತೆರೆದಿದ್ದಾರೆ. ${ESCALATION_LABELS[nextLevel].kn} (${escalatedOfficer.name}) ಅವರಿಗೆ ವರ್ಗಾಯಿಸಲಾಗಿದೆ.`,
    statusAfter: 'Reopened',
    escalationLevelAfter: nextLevel,
    isPublic: true,
  };

  const updated: ComplaintRecord = {
    ...complaint,
    status: 'Reopened',
    reopenCount: complaint.reopenCount + 1,
    escalationLevel: nextLevel,
    escalatedToOfficerId: escalatedOfficer.id,
    updatedAt: nowIso,
    resolvedAt: undefined,
    closedAt: undefined,
    responseDeadlineAt: addHoursIso(nowIso, sla.responseHours),
    resolutionDeadlineAt: addHoursIso(nowIso, sla.resolutionHours),
    citizenFeedback: {
      confirmedFixed: false,
      rating,
      comment: comment?.trim() || undefined,
      submittedAt: nowIso,
    },
    timeline: [...complaint.timeline, event],
  };

  const notifications = createWorkflowNotifications({
    complaint: updated,
    step: 'reopened',
    detailEn: `Complaint reopened and escalated to ${escalatedOfficer.name}.`,
    detailKn: `ದೂರು ಮರುತೆರೆಯಲಾಗಿದ್ದು, ${escalatedOfficer.name} ಅವರಿಗೆ ವರ್ಗಾಯಿಸಲಾಗಿದೆ.`,
    timestamp: nowIso,
  });

  return { complaint: updated, notifications };
}

/**
 * Evaluates SLA deadlines across all active complaints.
 * If an officer missed the response or resolution deadline, sends a reminder
 * and escalates through: Assigned officer (0) -> Supervisor (1) -> Dept head (2) -> Commissioner (3).
 */
export function evaluateSlaAndEscalations(params: {
  complaints: ComplaintRecord[];
  slaRules: SlaRule[];
  nowIso?: string;
  officersList?: OfficerAccount[];
}): {
  complaints: ComplaintRecord[];
  newNotifications: NotificationEvent[];
  escalatedCount: number;
  remindedCount: number;
} {
  const { complaints, slaRules, nowIso = new Date().toISOString(), officersList } = params;
  const nowMs = new Date(nowIso).getTime();
  const newNotifications: NotificationEvent[] = [];
  let escalatedCount = 0;
  let remindedCount = 0;

  const updatedComplaints = complaints.map((cmp) => {
    if (isComplaintTerminal(cmp.status)) return cmp;

    const missedAck =
      !cmp.acknowledgedAt && new Date(cmp.responseDeadlineAt).getTime() < nowMs;
    const missedResolution = new Date(cmp.resolutionDeadlineAt).getTime() < nowMs;

    if (!missedAck && !missedResolution) {
      return cmp;
    }

    const updatedTimeline = [...cmp.timeline];
    let updatedCmp: ComplaintRecord = { ...cmp };

    const breachReasonEn = missedAck
      ? 'Response acknowledgement deadline missed'
      : 'Resolution deadline missed';
    const breachReasonKn = missedAck
      ? 'ಪ್ರತಿಕ್ರಿಯೆ ಸ್ವೀಕಾರ ಗಡುವು ಮೀರಿದೆ'
      : 'ಪರಿಹಾರ ಗಡುವು ಮೀರಿದೆ';

    // Step 1: Send reminder if none logged recently for current level
    const currentOfficer = getEscalationTargetOfficer(
      cmp.departmentId,
      cmp.escalationLevel,
      cmp.assignedOfficerId,
      officersList
    );
    const alreadyRemindedAtCurrentLevel = cmp.timeline.some(
      (e) =>
        e.type === 'reminder' &&
        (e.escalationLevelAfter ?? cmp.escalationLevel) === cmp.escalationLevel &&
        new Date(nowIso).getTime() - new Date(e.timestamp).getTime() < 3600 * 1000
    );

    if (!alreadyRemindedAtCurrentLevel) {
      remindedCount++;
      const reminderEvt: TimelineEvent = {
        id: makeId('evt'),
        timestamp: nowIso,
        type: 'reminder',
        actorName: 'SLA Monitor',
        actorRole: 'system',
        publicSummaryEn: `Deadline reminder issued to ${currentOfficer.name} (${breachReasonEn}).`,
        publicSummaryKn: `${currentOfficer.name} ಅವರಿಗೆ ಗಡುವು ಎಚ್ಚರಿಕೆ ಕಳುಹಿಸಲಾಗಿದೆ (${breachReasonKn}).`,
        internalDetails: `Automated SLA reminder triggered for ${currentOfficer.badgeId} (${currentOfficer.name}).`,
        escalationLevelAfter: cmp.escalationLevel,
        isPublic: true,
      };
      updatedTimeline.push(reminderEvt);
      updatedCmp.reminderSentAt = nowIso;

      newNotifications.push(
        ...createWorkflowNotifications({
          complaint: updatedCmp,
          step: 'reminder',
          detailEn: `${breachReasonEn}. SLA reminder sent to ${currentOfficer.name}.`,
          detailKn: `${breachReasonKn}. ${currentOfficer.name} ಅವರಿಗೆ ಎಚ್ಚರಿಕೆ ಕಳುಹಿಸಲಾಗಿದೆ.`,
          timestamp: nowIso,
        })
      );
    }

    // Step 2: Escalate if below Commissioner (Level 3)
    if (cmp.escalationLevel < 3) {
      escalatedCount++;
      const nextLevel = (cmp.escalationLevel + 1) as EscalationLevel;
      const nextOfficer = getEscalationTargetOfficer(
        cmp.departmentId,
        nextLevel,
        cmp.assignedOfficerId,
        officersList
      );
      const sla = getSlaRule(slaRules, cmp.serviceCategory, cmp.priority);
      const escalationTime = new Date(nowMs + 1000).toISOString();

      const escEvt: TimelineEvent = {
        id: makeId('evt'),
        timestamp: escalationTime,
        type: 'escalated',
        actorName: 'SLA Escalation Engine',
        actorRole: 'system',
        publicSummaryEn: `Automatically escalated to ${ESCALATION_LABELS[nextLevel].en} (${nextOfficer.name}) because ${breachReasonEn.toLowerCase()}.`,
        publicSummaryKn: `${breachReasonKn} ಕಾರಣದಿಂದ ${ESCALATION_LABELS[nextLevel].kn} (${nextOfficer.name}) ಅವರಿಗೆ ಸ್ವಯಂಚಾಲಿತವಾಗಿ ವರ್ಗಾಯಿಸಲಾಗಿದೆ.`,
        internalDetails: `Escalated L${cmp.escalationLevel} → L${nextLevel} (${nextOfficer.badgeId}). New review deadlines granted.`,
        escalationLevelAfter: nextLevel,
        isPublic: true,
      };
      updatedTimeline.push(escEvt);

      updatedCmp = {
        ...updatedCmp,
        escalationLevel: nextLevel,
        escalatedToOfficerId: nextOfficer.id,
        updatedAt: escalationTime,
        // Extend active window for next tier so it doesn't skip multiple tiers in one single millisecond
        responseDeadlineAt: !updatedCmp.acknowledgedAt
          ? addHoursIso(escalationTime, Math.max(2, Math.round(sla.responseHours / 2)))
          : updatedCmp.responseDeadlineAt,
        resolutionDeadlineAt: missedResolution
          ? addHoursIso(escalationTime, Math.max(6, Math.round(sla.resolutionHours / 2)))
          : updatedCmp.resolutionDeadlineAt,
        timeline: updatedTimeline,
      };

      newNotifications.push(
        ...createWorkflowNotifications({
          complaint: updatedCmp,
          step: 'escalated',
          detailEn: `Escalated to ${ESCALATION_LABELS[nextLevel].en} (${nextOfficer.name}).`,
          detailKn: `${ESCALATION_LABELS[nextLevel].kn} (${nextOfficer.name}) ಅವರಿಗೆ ವರ್ಗಾಯಿಸಲಾಗಿದೆ.`,
          timestamp: escalationTime,
        })
      );
    } else {
      updatedCmp = {
        ...updatedCmp,
        updatedAt: nowIso,
        timeline: updatedTimeline,
      };
    }

    return updatedCmp;
  });

  return {
    complaints: updatedComplaints,
    newNotifications,
    escalatedCount,
    remindedCount,
  };
}

/**
 * Strips private citizen details and internal staff notes for public feeds.
 */
export function toPublicComplaintSummary(
  complaint: ComplaintRecord,
  nowMs = Date.now()
): PublicComplaintSummary {
  const publicTimeline = complaint.timeline
    .filter((evt) => evt.isPublic && evt.type !== 'internal_note')
    .map(({ internalDetails: _omit, ...rest }) => rest);

  return {
    id: complaint.id,
    trackingNumber: complaint.trackingNumber,
    serviceCategory: complaint.serviceCategory,
    title: complaint.title,
    wardId: complaint.wardId,
    wardName: complaint.wardName,
    nearbyLandmark: complaint.nearbyLandmark,
    status: complaint.status,
    priority: complaint.priority,
    departmentId: complaint.departmentId,
    escalationLevel: complaint.escalationLevel,
    createdAt: complaint.createdAt,
    updatedAt: complaint.updatedAt,
    responseDeadlineAt: complaint.responseDeadlineAt,
    resolutionDeadlineAt: complaint.resolutionDeadlineAt,
    isOverdue: isComplaintOverdue(complaint, nowMs),
    publicTimeline,
  };
}

export function verifyCitizenTrackingMatch(
  complaints: ComplaintRecord[],
  trackingNumberInput: string,
  phoneInput: string
): ComplaintRecord | null {
  const cleanTrack = trackingNumberInput.trim().toUpperCase();
  const cleanPhone10 = extractLast10Digits(phoneInput);
  if (!cleanTrack || cleanPhone10.length < 10) return null;

  return (
    complaints.find(
      (c) =>
        c.trackingNumber.toUpperCase() === cleanTrack &&
        extractLast10Digits(c.citizen.phone) === cleanPhone10
    ) ?? null
  );
}

export type OfficerPermissionAction =
  | 'view_all_departments'
  | 'reassign'
  | 'reject'
  | 'configure_sla'
  | 'run_escalation'
  | 'export_records'
  | 'view_notification_logs'
  | 'update_assigned_status'
  | 'add_internal_note';

export function canOfficerPerform(
  role: StaffRole,
  action: OfficerPermissionAction,
  officer?: OfficerAccount,
  complaint?: ComplaintRecord
): boolean {
  switch (action) {
    case 'view_all_departments':
      return role === 'commissioner' || role === 'department_head';
    case 'configure_sla':
      return role === 'commissioner' || role === 'department_head';
    case 'reassign':
      return role === 'supervisor' || role === 'department_head' || role === 'commissioner';
    case 'reject':
      return role === 'supervisor' || role === 'department_head' || role === 'commissioner';
    case 'run_escalation':
      return role === 'supervisor' || role === 'department_head' || role === 'commissioner';
    case 'export_records':
      return role === 'supervisor' || role === 'department_head' || role === 'commissioner';
    case 'view_notification_logs':
      return true;
    case 'update_assigned_status':
    case 'add_internal_note':
      if (!complaint || !officer) return true;
      if (role === 'commissioner') return true;
      if (role === 'department_head' || role === 'supervisor') {
        return officer.departmentId === 'all' || officer.departmentId === complaint.departmentId;
      }
      return (
        complaint.assignedOfficerId === officer.id ||
        complaint.departmentId === officer.departmentId
      );
  }
}

export function filterComplaintsForRole(
  complaints: ComplaintRecord[],
  officer: OfficerAccount
): ComplaintRecord[] {
  if (officer.role === 'commissioner' || officer.departmentId === 'all') {
    return complaints;
  }
  if (officer.role === 'department_head') {
    // Infrastructure HOD oversees engineering, electrical, parks, signage; water & health have their wings
    if (officer.id === 'off-hod-eng') {
      return complaints.filter((c) =>
        ['dept-engineering', 'dept-electrical', 'dept-horticulture', 'dept-traffic'].includes(
          c.departmentId
        )
      );
    }
    if (officer.id === 'off-hod-health') {
      return complaints.filter((c) =>
        ['dept-sanitation', 'dept-general'].includes(c.departmentId)
      );
    }
    return complaints.filter((c) => c.departmentId === officer.departmentId);
  }
  if (officer.role === 'supervisor') {
    if (officer.id === 'off-sup-eng') {
      return complaints.filter((c) =>
        ['dept-engineering', 'dept-horticulture', 'dept-traffic'].includes(c.departmentId)
      );
    }
    if (officer.id === 'off-sup-san') {
      return complaints.filter((c) =>
        ['dept-sanitation', 'dept-general'].includes(c.departmentId)
      );
    }
    return complaints.filter((c) => c.departmentId === officer.departmentId);
  }
  // Service Officer sees their assigned complaints + ward department complaints
  return complaints.filter(
    (c) =>
      c.assignedOfficerId === officer.id ||
      (c.departmentId === officer.departmentId && officer.assignedWardIds.includes(c.wardId))
  );
}
