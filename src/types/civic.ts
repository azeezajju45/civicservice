export type Language = 'en' | 'kn';

export type ServiceCategoryId =
  | 'streetlights'
  | 'roads'
  | 'drainage'
  | 'water'
  | 'waste'
  | 'parks'
  | 'sidewalks'
  | 'signage'
  | 'other';

export type ComplaintStatus =
  | 'Submitted'
  | 'Assigned'
  | 'Acknowledged'
  | 'In Progress'
  | 'Resolved'
  | 'Reopened'
  | 'Rejected'
  | 'Closed';

export type PriorityLevel = 'Low' | 'Medium' | 'High' | 'Critical';

export type StaffRole =
  | 'service_officer'
  | 'supervisor'
  | 'department_head'
  | 'commissioner';

export type EscalationLevel = 0 | 1 | 2 | 3;

export type LocationSource =
  | 'photo_exif'
  | 'photo_exif_conflict_resolved'
  | 'device_gps'
  | 'manual_pin';

export interface ExifGpsReading {
  lat: number;
  lng: number;
  altitude?: number;
  capturedAt?: string;
  cameraModel?: string;
}

export interface PhotoAttachment {
  id: string;
  fileName: string;
  originalSizeBytes: number;
  compressedSizeBytes: number;
  dataUrl: string;
  mimeType: string;
  exifGps: ExifGpsReading | null;
  exifReadBeforeCompression: true;
}

export interface ComplaintLocation {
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
}

export type TimelineEventType =
  | 'submitted'
  | 'assigned'
  | 'reassigned'
  | 'status_change'
  | 'reminder'
  | 'escalated'
  | 'internal_note'
  | 'citizen_feedback'
  | 'reopened'
  | 'rejected'
  | 'closed';

export interface TimelineEvent {
  id: string;
  timestamp: string;
  type: TimelineEventType;
  actorName: string;
  actorRole: StaffRole | 'citizen' | 'system';
  publicSummaryEn: string;
  publicSummaryKn: string;
  internalDetails?: string;
  statusAfter?: ComplaintStatus;
  escalationLevelAfter?: EscalationLevel;
  isPublic: boolean;
}

export type NotificationChannel = 'SMS' | 'WhatsApp';

export type NotificationWorkflowStep =
  | 'receipt'
  | 'assigned'
  | 'reassigned'
  | 'acknowledged'
  | 'in_progress'
  | 'reminder'
  | 'escalated'
  | 'resolved'
  | 'reopened'
  | 'rejected'
  | 'closed';

export type NotificationDeliveryStatus =
  | 'gateway_sent'
  | 'gateway_failed'
  | 'manual_dispatched'
  | 'simulated_sent'
  | 'consent_withheld'
  | 'simulated_failed';

export interface NotificationEvent {
  id: string;
  complaintId: string;
  trackingNumber: string;
  channel: NotificationChannel;
  workflowStep: NotificationWorkflowStep;
  category: ServiceCategoryId;
  complaintStatus: ComplaintStatus;
  recipientPhone: string;
  recipientMasked: string;
  consentGranted: boolean;
  deliveryStatus: NotificationDeliveryStatus;
  providerMode: 'prototype_simulated_log' | 'server_proxy_configured';
  providerName?: string;
  providerMessageId?: string;
  messageEn: string;
  messageKn: string;
  trackingUrl: string;
  createdAt: string;
  failureReason?: string;
  retryCount: number;
}

export interface CitizenContact {
  name: string;
  phone: string;
  smsConsent: boolean;
  whatsappConsent: boolean;
  citizenUserId?: string;
}

export interface CitizenUser {
  id: string;
  fullName: string;
  phone: string;
  wardId: string;
  email?: string;
  defaultSmsConsent: boolean;
  defaultWhatsappConsent: boolean;
  salt: string;
  passwordHash: string;
  createdAt: string;
}

export interface CitizenFeedbackRecord {
  confirmedFixed: boolean;
  rating?: number;
  comment?: string;
  submittedAt: string;
}

export interface ComplaintRecord {
  id: string;
  trackingNumber: string;
  serviceCategory: ServiceCategoryId;
  title: string;
  description: string;
  wardId: string;
  wardName: string;
  nearbyLandmark: string;
  location: ComplaintLocation;
  photos: PhotoAttachment[];
  citizen: CitizenContact;
  priority: PriorityLevel;
  status: ComplaintStatus;
  rejectionReason?: string;
  departmentId: string;
  assignedOfficerId: string;
  escalationLevel: EscalationLevel;
  escalatedToOfficerId?: string;
  createdAt: string;
  updatedAt: string;
  responseDeadlineAt: string;
  resolutionDeadlineAt: string;
  acknowledgedAt?: string;
  resolvedAt?: string;
  closedAt?: string;
  reminderSentAt?: string;
  reopenCount: number;
  citizenFeedback?: CitizenFeedbackRecord;
  timeline: TimelineEvent[];
}

export interface SlaRule {
  category: ServiceCategoryId;
  priority: PriorityLevel;
  responseHours: number;
  resolutionHours: number;
}

export interface Department {
  id: string;
  code: string;
  nameEn: string;
  nameKn: string;
  categories: ServiceCategoryId[];
  headOfficerId: string;
  supervisorOfficerId: string;
}

export interface OfficerAccount {
  id: string;
  name: string;
  nameKn: string;
  badgeId: string;
  role: StaffRole;
  departmentId: string;
  assignedWardIds: string[];
  designationEn: string;
  designationKn: string;
  phone: string;
  email?: string;
  salt?: string;
  passwordHash?: string;
  accountStatus?: 'active' | 'suspended';
  registeredAt?: string;
  isSeeded?: boolean;
}

export interface RaichurWard {
  id: string;
  number: number;
  nameEn: string;
  nameKn: string;
  zone: 'Central' | 'North' | 'South' | 'East' | 'West';
  centerLat: number;
  centerLng: number;
  landmarks: string[];
}

export interface ServiceCategoryMeta {
  id: ServiceCategoryId;
  nameEn: string;
  nameKn: string;
  descriptionEn: string;
  descriptionKn: string;
  departmentId: string;
  defaultPriority: PriorityLevel;
  iconName:
    | 'Lightbulb'
    | 'Construction'
    | 'CloudRain'
    | 'Droplets'
    | 'Trash2'
    | 'Trees'
    | 'Footprints'
    | 'Signpost'
    | 'Building2';
}

export interface PublicComplaintSummary {
  id: string;
  trackingNumber: string;
  serviceCategory: ServiceCategoryId;
  title: string;
  wardId: string;
  wardName: string;
  nearbyLandmark: string;
  status: ComplaintStatus;
  priority: PriorityLevel;
  departmentId: string;
  escalationLevel: EscalationLevel;
  createdAt: string;
  updatedAt: string;
  responseDeadlineAt: string;
  resolutionDeadlineAt: string;
  isOverdue: boolean;
  publicTimeline: Array<Omit<TimelineEvent, 'internalDetails'>>;
}

export interface CivicDatabaseState {
  version: number;
  complaints: ComplaintRecord[];
  notifications: NotificationEvent[];
  slaRules: SlaRule[];
  citizenUsers: CitizenUser[];
  officers: OfficerAccount[];
  lastEscalationCheckAt: string;
}
