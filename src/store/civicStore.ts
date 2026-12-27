import { ALL_WARD_IDS, OFFICERS } from '../data/raichurCatalog';
import { createSeedDatabaseState } from '../data/seedData';
import {
  CitizenUser,
  CivicDatabaseState,
  ComplaintRecord,
  ComplaintStatus,
  NotificationEvent,
  OfficerAccount,
  SlaRule,
  StaffRole,
} from '../types/civic';
import { generateSalt, hashPassword, verifyPassword } from '../utils/authUtils';
import { dispatchNotificationsViaGateway } from '../utils/notificationDispatcher';
import {
  addInternalStaffNote,
  CreateComplaintInput,
  createComplaintSubmission,
  evaluateSlaAndEscalations,
  extractLast10Digits,
  normalizeIndianPhone,
  reassignComplaintOfficer,
  submitCitizenFeedback,
  transitionComplaintStatus,
} from '../utils/workflowEngine';

const DB_NAME = 'raichur_civic_services_db';
const STORE_NAME = 'civic_state';
const STATE_KEY = 'state_v1';
const LS_FALLBACK_KEY = 'raichur_civic_state_v1';
const LS_LANG_KEY = 'raichur_civic_lang_v1';
const LS_ACTIVE_OFFICER_KEY = 'raichur_civic_officer_session_v1';
const LS_ACTIVE_CITIZEN_KEY = 'raichur_civic_citizen_session_v1';

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB'));
  });
}

async function readPersistedState(): Promise<CivicDatabaseState | null> {
  try {
    const db = await openDatabase();
    return await new Promise<CivicDatabaseState | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(STATE_KEY);
      req.onsuccess = () => {
        db.close();
        resolve((req.result as CivicDatabaseState | undefined) ?? null);
      };
      req.onerror = () => {
        db.close();
        reject(req.error);
      };
    });
  } catch {
    try {
      if (typeof localStorage !== 'undefined') {
        const raw = localStorage.getItem(LS_FALLBACK_KEY);
        if (raw) return JSON.parse(raw) as CivicDatabaseState;
      }
    } catch {
      return null;
    }
    return null;
  }
}

async function writePersistedState(state: CivicDatabaseState): Promise<void> {
  let savedToIdb = false;
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(state, STATE_KEY);
      req.onsuccess = () => {
        db.close();
        savedToIdb = true;
        resolve();
      };
      req.onerror = () => {
        db.close();
        reject(req.error);
      };
    });
  } catch {
    savedToIdb = false;
  }

  // Also keep lightweight localStorage copy when small enough or when IndexedDB unavailable
  try {
    if (typeof localStorage !== 'undefined') {
      const json = JSON.stringify(state);
      if (!savedToIdb || json.length < 2_500_000) {
        localStorage.setItem(LS_FALLBACK_KEY, json);
      }
    }
  } catch {
    // Ignore localStorage quota exceeded when IndexedDB succeeded
  }
}

type Listener = (state: CivicDatabaseState) => void;

class UnifiedCivicStore {
  private state: CivicDatabaseState | null = null;
  private listeners = new Set<Listener>();
  private channel: BroadcastChannel | null = null;
  private initPromise: Promise<CivicDatabaseState> | null = null;

  constructor() {
    if (typeof BroadcastChannel !== 'undefined') {
      this.channel = new BroadcastChannel('raichur_civic_sync');
      this.channel.onmessage = (evt) => {
        if (evt.data?.type === 'STATE_UPDATED' && evt.data?.state) {
          this.state = evt.data.state as CivicDatabaseState;
          this.emit();
        }
      };
    }

    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('storage', (evt) => {
        if (evt.key === LS_FALLBACK_KEY && evt.newValue) {
          try {
            this.state = JSON.parse(evt.newValue) as CivicDatabaseState;
            this.emit();
          } catch {
            // ignore malformed JSON
          }
        }
      });
    }
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    if (this.state) {
      listener(this.state);
    }
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit() {
    if (!this.state) return;
    for (const listener of this.listeners) {
      listener(this.state);
    }
  }

  private async commit(next: CivicDatabaseState, broadcast = true): Promise<CivicDatabaseState> {
    this.state = next;
    await writePersistedState(next);
    this.emit();
    if (broadcast && this.channel) {
      try {
        this.channel.postMessage({ type: 'STATE_UPDATED', state: next });
      } catch {
        // ignore clone errors
      }
    }
    return next;
  }

  async init(): Promise<CivicDatabaseState> {
    if (this.state) return this.state;
    if (this.initPromise) return this.initPromise;

    this.initPromise = (async () => {
      const existing = await readPersistedState();
      const seedDefaults = createSeedDatabaseState();
      const base: CivicDatabaseState =
        existing && Array.isArray(existing.complaints)
          ? {
              ...seedDefaults,
              ...existing,
              complaints: (() => {
                const seedById = new Map(seedDefaults.complaints.map((c) => [c.id, c]));
                const oldSeedCoords = new Set([
                  '16.2104,77.3596',
                  '16.2041,77.3551',
                  '16.2139,77.3446',
                  '16.2089,77.3676',
                  '16.2185,77.3392',
                ]);
                return existing.complaints.map((cmp) => {
                  const seedMatch = seedById.get(cmp.id);
                  if (!seedMatch) return cmp;
                  const coordKey = `${cmp.location.lat},${cmp.location.lng}`;
                  if (!oldSeedCoords.has(coordKey)) return cmp;
                  return {
                    ...cmp,
                    wardId: seedMatch.wardId,
                    wardName: seedMatch.wardName,
                    nearbyLandmark: seedMatch.nearbyLandmark,
                    location: seedMatch.location,
                  };
                });
              })(),
            citizenUsers:
                Array.isArray(existing.citizenUsers) && existing.citizenUsers.length > 0
                  ? existing.citizenUsers
                  : seedDefaults.citizenUsers,
            officers: (() => {
                if (!Array.isArray(existing.officers) || existing.officers.length === 0) {
                  return seedDefaults.officers;
                }
                const catalogById = new Map(OFFICERS.map((o) => [o.id, o]));
                return existing.officers.map((off) => {
                  if (off.isSeeded === false) return off;
                  const fresh = catalogById.get(off.id);
                  return fresh ? { ...off, assignedWardIds: fresh.assignedWardIds } : off;
                });
              })(),
            }
          : seedDefaults;

      // Run initial deadline/escalation check automatically on load
      const sweep = evaluateSlaAndEscalations({
        complaints: base.complaints,
        slaRules: base.slaRules,
        officersList: base.officers,
      });

      const hydrated: CivicDatabaseState = {
        ...base,
        complaints: sweep.complaints,
        notifications: [...sweep.newNotifications, ...base.notifications],
        lastEscalationCheckAt: new Date().toISOString(),
      };

      await writePersistedState(hydrated);
      this.state = hydrated;
      this.emit();
      return hydrated;
    })();

    try {
      return await this.initPromise;
    } finally {
      this.initPromise = null;
    }
  }

  getSnapshot(): CivicDatabaseState {
    if (!this.state) {
      this.state = createSeedDatabaseState();
    }
    return this.state;
  }

  async submitCitizenReport(input: CreateComplaintInput): Promise<{
    complaint: ComplaintRecord;
    notifications: NotificationEvent[];
  }> {
    const current = await this.init();
    const { complaint, notifications } = createComplaintSubmission(
      input,
      current.complaints,
      current.slaRules,
      undefined,
      current.officers
    );

    const dispatched = await dispatchNotificationsViaGateway(notifications);
    const next: CivicDatabaseState = {
      ...current,
      complaints: [complaint, ...current.complaints],
      notifications: [...dispatched, ...current.notifications],
    };
    await this.commit(next);
    return { complaint, notifications: dispatched };
  }

  async updateComplaintStatus(params: {
    complaintId: string;
    nextStatus: ComplaintStatus;
    actor: OfficerAccount;
    note?: string;
    rejectionReason?: string;
  }): Promise<ComplaintRecord> {
    const current = await this.init();
    const existing = current.complaints.find((c) => c.id === params.complaintId);
    if (!existing) throw new Error('Complaint not found');

    const { complaint, notifications } = transitionComplaintStatus({
      complaint: existing,
      nextStatus: params.nextStatus,
      actor: params.actor,
      note: params.note,
      rejectionReason: params.rejectionReason,
    });

    const dispatched = await dispatchNotificationsViaGateway(notifications);
    const next: CivicDatabaseState = {
      ...current,
      complaints: current.complaints.map((c) => (c.id === complaint.id ? complaint : c)),
      notifications: [...dispatched, ...current.notifications],
    };
    await this.commit(next);
    return complaint;
  }

  async reassignReport(params: {
    complaintId: string;
    targetOfficer: OfficerAccount;
    actor: OfficerAccount;
    reason?: string;
  }): Promise<ComplaintRecord> {
    const current = await this.init();
    const existing = current.complaints.find((c) => c.id === params.complaintId);
    if (!existing) throw new Error('Complaint not found');

    const { complaint, notifications } = reassignComplaintOfficer({
      complaint: existing,
      targetOfficer: params.targetOfficer,
      actor: params.actor,
      reason: params.reason,
    });

    const dispatched = await dispatchNotificationsViaGateway(notifications);
    const next: CivicDatabaseState = {
      ...current,
      complaints: current.complaints.map((c) => (c.id === complaint.id ? complaint : c)),
      notifications: [...dispatched, ...current.notifications],
    };
    await this.commit(next);
    return complaint;
  }

  async addInternalNote(params: {
    complaintId: string;
    actor: OfficerAccount;
    noteText: string;
  }): Promise<ComplaintRecord> {
    const current = await this.init();
    const existing = current.complaints.find((c) => c.id === params.complaintId);
    if (!existing) throw new Error('Complaint not found');

    const updated = addInternalStaffNote({
      complaint: existing,
      actor: params.actor,
      noteText: params.noteText,
    });

    const next: CivicDatabaseState = {
      ...current,
      complaints: current.complaints.map((c) => (c.id === updated.id ? updated : c)),
    };
    await this.commit(next);
    return updated;
  }

  async submitFeedback(params: {
    complaintId: string;
    confirmedFixed: boolean;
    rating?: number;
    comment?: string;
  }): Promise<ComplaintRecord> {
    const current = await this.init();
    const existing = current.complaints.find((c) => c.id === params.complaintId);
    if (!existing) throw new Error('Complaint not found');

    const { complaint, notifications } = submitCitizenFeedback({
      complaint: existing,
      confirmedFixed: params.confirmedFixed,
      rating: params.rating,
      comment: params.comment,
      slaRules: current.slaRules,
      officersList: current.officers,
    });

    const dispatched = await dispatchNotificationsViaGateway(notifications);
    const next: CivicDatabaseState = {
      ...current,
      complaints: current.complaints.map((c) => (c.id === complaint.id ? complaint : c)),
      notifications: [...dispatched, ...current.notifications],
    };
    await this.commit(next);
    return complaint;
  }

  async runSlaEscalationSweep(simulateFutureHours = 0): Promise<{
    escalatedCount: number;
    remindedCount: number;
  }> {
    const current = await this.init();
    const evalTime = new Date(Date.now() + simulateFutureHours * 3600 * 1000).toISOString();
    const sweep = evaluateSlaAndEscalations({
      complaints: current.complaints,
      slaRules: current.slaRules,
      nowIso: evalTime,
      officersList: current.officers,
    });

    const dispatched = await dispatchNotificationsViaGateway(sweep.newNotifications);
    const next: CivicDatabaseState = {
      ...current,
      complaints: sweep.complaints,
      notifications: [...dispatched, ...current.notifications],
      lastEscalationCheckAt: new Date().toISOString(),
    };
    await this.commit(next);
    return {
      escalatedCount: sweep.escalatedCount,
      remindedCount: sweep.remindedCount,
    };
  }

  async updateSlaRules(slaRules: SlaRule[]): Promise<void> {
    const current = await this.init();
    await this.commit({ ...current, slaRules });
  }

  async updateNotificationStatus(
    notificationId: string,
    mode: 'retry' | 'simulate_failure' | 'mark_manual_sent'
  ): Promise<void> {
    const current = await this.init();
    const target = current.notifications.find((n) => n.id === notificationId);
    if (!target) return;

    if (mode === 'mark_manual_sent') {
      const updated = current.notifications.map((n) =>
        n.id === notificationId
          ? {
              ...n,
              deliveryStatus: 'manual_dispatched' as const,
              failureReason: undefined,
            }
          : n
      );
      await this.commit({ ...current, notifications: updated });
      return;
    }

    if (mode === 'simulate_failure') {
      const updated = current.notifications.map((n) =>
        n.id === notificationId
          ? {
              ...n,
              deliveryStatus: 'simulated_failed' as const,
              failureReason: 'Simulated carrier timeout (test log for authorized staff)',
            }
          : n
      );
      await this.commit({ ...current, notifications: updated });
      return;
    }

    if (!target.consentGranted) return;
    const retried = await dispatchNotificationsViaGateway([
      { ...target, retryCount: target.retryCount + 1, failureReason: undefined },
    ]);
    const retriedItem = retried[0];
    const updated = current.notifications.map((n) =>
      n.id === notificationId ? retriedItem : n
    );
    await this.commit({ ...current, notifications: updated });
  }

  async resetToDemoSeed(): Promise<CivicDatabaseState> {
    const fresh = createSeedDatabaseState();
    return this.commit(fresh);
  }

  async registerCitizen(params: {
    fullName: string;
    phone: string;
    wardId: string;
    email?: string;
    defaultSmsConsent: boolean;
    defaultWhatsappConsent: boolean;
    password: string;
  }): Promise<CitizenUser> {
    const current = await this.init();
    const phone10 = extractLast10Digits(params.phone);
    if (phone10.length !== 10) {
      throw new Error('Please enter a valid 10-digit Indian mobile number.');
    }
    if (params.fullName.trim().length < 2) {
      throw new Error('Please enter your full name.');
    }
    if (params.password.length < 6) {
      throw new Error('Password must be at least 6 characters.');
    }
    const cleanEmail = params.email?.trim().toLowerCase() || undefined;
    const duplicate = current.citizenUsers.find(
      (u) =>
        extractLast10Digits(u.phone) === phone10 ||
        (cleanEmail && u.email?.toLowerCase() === cleanEmail)
    );
    if (duplicate) {
      throw new Error('A citizen account with this mobile number or email already exists.');
    }

    const salt = generateSalt();
    const newUser: CitizenUser = {
      id: `cit-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      fullName: params.fullName.trim(),
      phone: normalizeIndianPhone(params.phone),
      wardId: params.wardId,
      email: cleanEmail,
      defaultSmsConsent: params.defaultSmsConsent,
      defaultWhatsappConsent: params.defaultWhatsappConsent,
      salt,
      passwordHash: hashPassword(params.password, salt),
      createdAt: new Date().toISOString(),
    };

    await this.commit({
      ...current,
      citizenUsers: [newUser, ...current.citizenUsers],
    });
    return newUser;
  }

  async loginCitizen(params: { identifier: string; password: string }): Promise<CitizenUser> {
    const current = await this.init();
    const raw = params.identifier.trim();
    const phone10 = extractLast10Digits(raw);
    const lower = raw.toLowerCase();

    const user = current.citizenUsers.find(
      (u) =>
        (phone10.length === 10 && extractLast10Digits(u.phone) === phone10) ||
        (lower.includes('@') && u.email?.toLowerCase() === lower)
    );
    if (!user || !verifyPassword(params.password, user.salt, user.passwordHash)) {
      throw new Error('Invalid mobile number / email or password.');
    }
    saveCitizenSessionId(user.id);
    return user;
  }

  async registerOfficer(params: {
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
  }): Promise<OfficerAccount> {
    const current = await this.init();
    const cleanBadge = params.badgeId.trim().toUpperCase();
    const cleanEmail = params.email.trim().toLowerCase();
    const phone10 = extractLast10Digits(params.phone);

    if (params.name.trim().length < 2) {
      throw new Error('Please enter the officer full name.');
    }
    if (cleanBadge.length < 4) {
      throw new Error('Please enter a valid municipal Badge / Employee ID (e.g., RCR-EN-310).');
    }
    if (!cleanEmail.includes('@')) {
      throw new Error('Please enter a valid official email address.');
    }
    if (phone10.length !== 10) {
      throw new Error('Please enter a valid 10-digit mobile number.');
    }
    if (params.password.length < 6) {
      throw new Error('Password must be at least 6 characters.');
    }
    if (params.role !== 'commissioner' && params.assignedWardIds.length === 0) {
      throw new Error('Please select at least one assigned Raichur ward.');
    }

    const dup = current.officers.find(
      (o) =>
        o.badgeId.toUpperCase() === cleanBadge ||
        o.email?.toLowerCase() === cleanEmail ||
        extractLast10Digits(o.phone) === phone10
    );
    if (dup) {
      throw new Error(
        'An officer account with this Badge ID, email, or mobile number is already registered.'
      );
    }

    const salt = generateSalt();
    const newOfficer: OfficerAccount = {
      id: `off-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      name: params.name.trim(),
      nameKn: params.nameKn?.trim() || params.name.trim(),
      badgeId: cleanBadge,
      role: params.role,
      departmentId: params.role === 'commissioner' ? 'all' : params.departmentId,
      assignedWardIds:
        params.role === 'commissioner' ? ALL_WARD_IDS : params.assignedWardIds,
      designationEn: params.designationEn.trim() || 'Civic Staff Officer',
      designationKn: params.designationEn.trim() || 'ನಾಗರಿಕ ಸೇವಾ ಅಧಿಕಾರಿ',
      phone: normalizeIndianPhone(params.phone),
      email: cleanEmail,
      salt,
      passwordHash: hashPassword(params.password, salt),
      accountStatus: 'active',
      registeredAt: new Date().toISOString(),
      isSeeded: false,
    };

    await this.commit({
      ...current,
      officers: [...current.officers, newOfficer],
    });
    return newOfficer;
  }

  async loginOfficer(params: { identifier: string; password: string }): Promise<OfficerAccount> {
    const current = await this.init();
    const raw = params.identifier.trim();
    const upper = raw.toUpperCase();
    const lower = raw.toLowerCase();
    const phone10 = extractLast10Digits(raw);

    const officer = current.officers.find(
      (o) =>
        o.badgeId.toUpperCase() === upper ||
        o.email?.toLowerCase() === lower ||
        (phone10.length === 10 && extractLast10Digits(o.phone) === phone10)
    );

    if (!officer || !officer.salt || !officer.passwordHash) {
      throw new Error('Invalid Badge ID / Email / Mobile or password.');
    }
    if (!verifyPassword(params.password, officer.salt, officer.passwordHash)) {
      throw new Error('Invalid Badge ID / Email / Mobile or password.');
    }
    if (officer.accountStatus === 'suspended') {
      throw new Error(
        'This officer account is currently suspended. Contact the Commissioner / Administrator.'
      );
    }

    saveOfficerSessionId(officer.id);
    return officer;
  }

  async setOfficerAccountStatus(
    officerId: string,
    status: 'active' | 'suspended'
  ): Promise<void> {
    const current = await this.init();
    await this.commit({
      ...current,
      officers: current.officers.map((o) =>
        o.id === officerId ? { ...o, accountStatus: status } : o
      ),
    });
  }
}

export const civicStore = new UnifiedCivicStore();

export function getSavedLanguage(): 'en' | 'kn' {
  try {
    const val = localStorage.getItem(LS_LANG_KEY);
    return val === 'kn' ? 'kn' : 'en';
  } catch {
    return 'en';
  }
}

export function saveLanguage(lang: 'en' | 'kn'): void {
  try {
    localStorage.setItem(LS_LANG_KEY, lang);
  } catch {
    // ignore
  }
}

export function getSavedOfficerSessionId(): string | null {
  try {
    return localStorage.getItem(LS_ACTIVE_OFFICER_KEY) || null;
  } catch {
    return null;
  }
}

export function saveOfficerSessionId(officerId: string | null): void {
  try {
    if (officerId) {
      localStorage.setItem(LS_ACTIVE_OFFICER_KEY, officerId);
    } else {
      localStorage.removeItem(LS_ACTIVE_OFFICER_KEY);
    }
  } catch {
    // ignore
  }
}

export function getSavedCitizenSessionId(): string | null {
  try {
    return localStorage.getItem(LS_ACTIVE_CITIZEN_KEY) || null;
  } catch {
    return null;
  }
}

export function saveCitizenSessionId(citizenId: string | null): void {
  try {
    if (citizenId) {
      localStorage.setItem(LS_ACTIVE_CITIZEN_KEY, citizenId);
    } else {
      localStorage.removeItem(LS_ACTIVE_CITIZEN_KEY);
    }
  } catch {
    // ignore
  }
}
