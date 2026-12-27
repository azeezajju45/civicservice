import React, { useEffect, useMemo, useState } from 'react';
import {
  ESCALATION_LABELS,
  RAICHUR_WARDS,
  SERVICE_CATEGORIES,
  getDepartmentById,
  getEscalationTargetOfficer,
  getOfficerById,
  getServiceMeta,
} from '../data/raichurCatalog';
import { PRIORITY_LABELS, STATUS_LABELS } from '../i18n/translations';
import {
  ComplaintRecord,
  ComplaintStatus,
  Language,
  NotificationEvent,
  OfficerAccount,
  PriorityLevel,
  ServiceCategoryId,
  SlaRule,
} from '../types/civic';
import { formatBytes } from '../utils/exifGps';
import {
  GatewayStatusResponse,
  buildSmsShareUrl,
  buildWhatsAppShareUrl,
  checkServerGatewayStatus,
} from '../utils/notificationDispatcher';
import {
  GATEWAY_INTEGRATION_CONTRACT,
  canOfficerPerform,
  filterComplaintsForRole,
  isComplaintOverdue,
  isComplaintTerminal,
} from '../utils/workflowEngine';
import { RaichurMap } from './RaichurMap';
import {
  EscalationBadge,
  LocationSourceBadge,
  OverdueBadge,
  PriorityBadge,
  RoleBadge,
  SlaTimerChip,
  StatusBadge,
} from './StatusBadges';
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Filter,
  List,
  Lock,
  LogOut,
  Map as MapIcon,
  MessageSquare,
  Phone,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  Settings2,
  ShieldAlert,
  UserCheck,
  Users,
} from 'lucide-react';

interface OfficerDashboardProps {
  lang: Language;
  complaints: ComplaintRecord[];
  notifications: NotificationEvent[];
  slaRules: SlaRule[];
  officers: OfficerAccount[];
  activeOfficer: OfficerAccount;
  onLogoutOfficer: () => void;
  onToggleOfficerStatus: (officerId: string, status: 'active' | 'suspended') => Promise<void>;
  onUpdateStatus: (params: {
    complaintId: string;
    nextStatus: ComplaintStatus;
    actor: OfficerAccount;
    note?: string;
    rejectionReason?: string;
  }) => Promise<ComplaintRecord>;
  onReassign: (params: {
    complaintId: string;
    targetOfficer: OfficerAccount;
    actor: OfficerAccount;
    reason?: string;
  }) => Promise<ComplaintRecord>;
  onAddNote: (params: {
    complaintId: string;
    actor: OfficerAccount;
    noteText: string;
  }) => Promise<ComplaintRecord>;
  onRunSlaSweep: (simulateFutureHours?: number) => Promise<{
    escalatedCount: number;
    remindedCount: number;
  }>;
  onUpdateSlaRules: (rules: SlaRule[]) => Promise<void>;
  onNotificationAction: (
    id: string,
    mode: 'retry' | 'simulate_failure' | 'mark_manual_sent'
  ) => Promise<void>;
  onResetDemoData: () => Promise<void>;
}

type OfficerSubTab = 'workbench' | 'notifications' | 'sla' | 'staff';

const STEP_DISPLAY_LABELS: Record<string, string> = {
  receipt: 'Submitted',
  assigned: 'Assigned',
  acknowledged: 'Acknowledged',
  in_progress: 'In Progress',
  resolved: 'Resolved',
  reopened: 'Reopened',
  rejected: 'Rejected',
  closed: 'Closed',
  reassigned: 'Reassigned',
  reminder: 'Reminder',
  escalated: 'Escalated',
  status_updated: 'Status Update',
};

function formatTimelineActor(name: string): string {
  if (name === 'Raichur Routing Engine') return 'Raichur Municipal Desk';
  if (name === 'SLA Monitor') return 'Deadline Monitor';
  if (name === 'SLA Escalation Engine') return 'Escalation Desk';
  return name;
}

function isRedundantSystemInternalDetail(detail?: string): boolean {
  if (!detail) return true;
  return (
    detail.startsWith('Auto-routed via ward') ||
    detail.startsWith('Automated SLA reminder') ||
    detail.startsWith('Escalated L') ||
    detail.startsWith('Reassigned by ')
  );
}

const QuickDeviceDispatchLink: React.FC<{
  notification: NotificationEvent;
  lang: Language;
  onDispatched: (id: string) => void;
}> = ({ notification, lang, onDispatched }) => {
  if (!notification.consentGranted || notification.deliveryStatus === 'gateway_sent') {
    return null;
  }
  const msg = lang === 'kn' ? notification.messageKn : notification.messageEn;
  const href =
    notification.channel === 'WhatsApp'
      ? buildWhatsAppShareUrl(notification.recipientPhone, msg)
      : buildSmsShareUrl(notification.recipientPhone, msg);
  return (
    <a
      href={href}
      target={notification.channel === 'WhatsApp' ? '_blank' : undefined}
      rel={notification.channel === 'WhatsApp' ? 'noopener noreferrer' : undefined}
      onClick={() => onDispatched(notification.id)}
      className="inline-flex items-center gap-1 rounded-lg bg-[#0f5132] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#0a3822]"
    >
      <ExternalLink className="h-3 w-3" />
      <span>{notification.channel === 'WhatsApp' ? 'Send WhatsApp' : 'Send SMS'}</span>
    </a>
  );
};

export const OfficerDashboard: React.FC<OfficerDashboardProps> = ({
  lang,
  complaints,
  notifications,
  slaRules,
  officers,
  activeOfficer,
  onLogoutOfficer,
  onToggleOfficerStatus,
  onUpdateStatus,
  onReassign,
  onAddNote,
  onRunSlaSweep,
  onUpdateSlaRules,
  onNotificationAction,
  onResetDemoData,
}) => {
  const [subTab, setSubTab] = useState<OfficerSubTab>('workbench');
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [filterWard, setFilterWard] = useState<string>('all');
  const [filterOfficer, setFilterOfficer] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterPriority, setFilterPriority] = useState<string>('all');
  const [filterDeadline, setFilterDeadline] = useState<
    'all' | 'due_soon' | 'overdue' | 'escalated'
  >('all');
  const [showMoreFilters, setShowMoreFilters] = useState(false);

  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Detail action states
  const [statusUpdateNote, setStatusUpdateNote] = useState('');
  const [rejectReason, setRejectReason] = useState('');
  const [showRejectBox, setShowRejectBox] = useState(false);
  const [reassignTargetId, setReassignTargetId] = useState('');
  const [reassignReason, setReassignReason] = useState('');
  const [internalNoteInput, setInternalNoteInput] = useState('');
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [recentNotifComplaintId, setRecentNotifComplaintId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Notification log filters
  const [notifChannelFilter, setNotifChannelFilter] = useState<'all' | 'SMS' | 'WhatsApp'>('all');
  const [notifStatusFilter, setNotifStatusFilter] = useState<string>('all');
  const [notifSearch, setNotifSearch] = useState('');
  const [gatewayStatus, setGatewayStatus] = useState<GatewayStatusResponse | null>(null);

  useEffect(() => {
    let active = true;
    checkServerGatewayStatus().then((status) => {
      if (active) setGatewayStatus(status);
    });
    return () => {
      active = false;
    };
  }, [subTab]);

  // Local SLA editing state
  const [draftSlaRules, setDraftSlaRules] = useState<SlaRule[]>(slaRules);

  // 1) Role-scoped complaints
  const roleScopedComplaints = useMemo(
    () => filterComplaintsForRole(complaints, activeOfficer),
    [complaints, activeOfficer]
  );

  // 2) Apply user search & filters
  const filteredComplaints = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const nowMs = Date.now();
    return roleScopedComplaints.filter((c) => {
      if (filterCategory !== 'all' && c.serviceCategory !== filterCategory) return false;
      if (filterWard !== 'all' && c.wardId !== filterWard) return false;
      if (filterOfficer !== 'all' && c.assignedOfficerId !== filterOfficer) return false;
      if (filterStatus !== 'all' && c.status !== filterStatus) return false;
      if (filterPriority !== 'all' && c.priority !== filterPriority) return false;

      const overdue = isComplaintOverdue(c, nowMs);
      if (filterDeadline === 'overdue' && !overdue) return false;
      if (filterDeadline === 'escalated' && c.escalationLevel === 0) return false;
      if (filterDeadline === 'due_soon') {
        if (isComplaintTerminal(c.status)) return false;
        const hrsLeft = (new Date(c.resolutionDeadlineAt).getTime() - nowMs) / (3600 * 1000);
        if (hrsLeft < 0 || hrsLeft > 6) return false;
      }

      if (q) {
        const hay = `${c.trackingNumber} ${c.title} ${c.description} ${c.nearbyLandmark} ${c.wardName} ${c.citizen.name} ${c.citizen.phone}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    roleScopedComplaints,
    searchQuery,
    filterCategory,
    filterWard,
    filterOfficer,
    filterStatus,
    filterPriority,
    filterDeadline,
  ]);

  const selectedComplaint = useMemo(() => {
    if (selectedId) {
      const found = filteredComplaints.find((c) => c.id === selectedId);
      if (found) return found;
    }
    return filteredComplaints[0] ?? null;
  }, [filteredComplaints, selectedId]);

  const scopedComplaintIds = useMemo(
    () => new Set(roleScopedComplaints.map((c) => c.id)),
    [roleScopedComplaints]
  );

  const filteredNotifications = useMemo(() => {
    const q = notifSearch.trim().toLowerCase();
    return notifications.filter((n) => {
      if (!scopedComplaintIds.has(n.complaintId)) return false;
      if (notifChannelFilter !== 'all' && n.channel !== notifChannelFilter) return false;
      if (notifStatusFilter !== 'all' && n.deliveryStatus !== notifStatusFilter) return false;
      if (q) {
        const hay = `${n.trackingNumber} ${n.workflowStep} ${n.messageEn} ${n.recipientPhone}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [notifications, scopedComplaintIds, notifChannelFilter, notifStatusFilter, notifSearch]);

  // Metrics
  const overdueCount = roleScopedComplaints.filter((c) => isComplaintOverdue(c)).length;
  const escalatedCount = roleScopedComplaints.filter((c) => c.escalationLevel > 0).length;
  const openCount = roleScopedComplaints.filter((c) => !isComplaintTerminal(c.status)).length;
  const failedNotifCount = notifications.filter(
    (n) =>
      scopedComplaintIds.has(n.complaintId) &&
      (n.deliveryStatus === 'simulated_failed' || n.deliveryStatus === 'gateway_failed')
  ).length;

  const canReassign = canOfficerPerform(activeOfficer.role, 'reassign');
  const canReject = canOfficerPerform(activeOfficer.role, 'reject');
  const canExport = canOfficerPerform(activeOfficer.role, 'export_records');
  const canConfigSla = canOfficerPerform(activeOfficer.role, 'configure_sla');
  const canRunEsc = canOfficerPerform(activeOfficer.role, 'run_escalation');

  const handleStatusChange = async (nextStatus: ComplaintStatus) => {
    if (!selectedComplaint) return;
    setActionError(null);
    setActionFeedback(null);
    try {
      await onUpdateStatus({
        complaintId: selectedComplaint.id,
        nextStatus,
        actor: activeOfficer,
        note: statusUpdateNote,
        rejectionReason: nextStatus === 'Rejected' ? rejectReason : undefined,
      });
      setStatusUpdateNote('');
      setRejectReason('');
      setShowRejectBox(false);
      setRecentNotifComplaintId(selectedComplaint.id);
      const sentViaServer = Boolean(
        gatewayStatus?.smsConfigured || gatewayStatus?.whatsappConfigured
      );
      setActionFeedback(
        lang === 'kn'
          ? `ಸ್ಥಿತಿಯನ್ನು ${STATUS_LABELS[nextStatus].kn} ಗೆ ಬದಲಾಯಿಸಲಾಗಿದೆ.`
          : sentViaServer
          ? `Status updated to ${nextStatus}; SMS & WhatsApp sent to citizen.`
          : `Status updated to ${nextStatus}. Citizen SMS & WhatsApp update recorded.`
      );
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Status update failed');
    }
  };

  const handleReassignSubmit = async () => {
    if (!selectedComplaint || !reassignTargetId) return;
    setActionError(null);
    setActionFeedback(null);
    const target = getOfficerById(reassignTargetId, officers);
    await onReassign({
      complaintId: selectedComplaint.id,
      targetOfficer: target,
      actor: activeOfficer,
      reason: reassignReason,
    });
    setReassignReason('');
    setReassignTargetId('');
    setRecentNotifComplaintId(selectedComplaint.id);
    setActionFeedback(
      lang === 'kn'
        ? `ದೂರನ್ನು ${target.name} ಅವರಿಗೆ ಮರುನಿಯೋಜಿಸಲಾಗಿದೆ.`
        : `Reassigned to ${target.name}; SMS & WhatsApp notifications logged.`
    );
  };

  const handleAddInternalNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedComplaint || !internalNoteInput.trim()) return;
    await onAddNote({
      complaintId: selectedComplaint.id,
      actor: activeOfficer,
      noteText: internalNoteInput,
    });
    setInternalNoteInput('');
    setActionFeedback(
      lang === 'kn'
        ? 'ಆಂತರಿಕ ಸಿಬ್ಬಂದಿ ಟಿಪ್ಪಣಿ ಸೇರಿಸಲಾಗಿದೆ (ಸಾರ್ವಜನಿಕರಿಗೆ ಕಾಣುವುದಿಲ್ಲ).'
        : 'Internal staff note saved (hidden from citizen public view).'
    );
  };

  const exportCsv = () => {
    const headers = [
      'TrackingNumber',
      'ServiceCategory',
      'Title',
      'Ward',
      'Landmark',
      'Latitude',
      'Longitude',
      'LocationSource',
      'Status',
      'Priority',
      'EscalationLevel',
      'Department',
      'AssignedOfficer',
      'CitizenName',
      'CitizenPhone',
      'SMSConsent',
      'WhatsAppConsent',
      'CreatedAt',
      'ResponseDeadlineAt',
      'ResolutionDeadlineAt',
      'Overdue',
    ];

    const escapeCsv = (val: unknown) => {
      const s = String(val ?? '').replace(/"/g, '""');
      return `"${s}"`;
    };

    const rows = filteredComplaints.map((c) => [
      c.trackingNumber,
      getServiceMeta(c.serviceCategory).nameEn,
      c.title,
      c.wardName,
      c.nearbyLandmark,
      c.location.lat,
      c.location.lng,
      c.location.source,
      c.status,
      c.priority,
      ESCALATION_LABELS[c.escalationLevel].en,
      getDepartmentById(c.departmentId).nameEn,
      getOfficerById(c.assignedOfficerId, officers).name,
      c.citizen.name,
      c.citizen.phone,
      c.citizen.smsConsent,
      c.citizen.whatsappConsent,
      c.createdAt,
      c.responseDeadlineAt,
      c.resolutionDeadlineAt,
      isComplaintOverdue(c),
    ]);

    const csvContent = [headers.map(escapeCsv).join(','), ...rows.map((r) => r.map(escapeCsv).join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `raichur-civic-reports-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const exportJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      exportedBy: `${activeOfficer.name} (${activeOfficer.role})`,
      count: filteredComplaints.length,
      complaints: filteredComplaints,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `raichur-civic-reports-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Staff Role Switcher & RBAC Identity Header */}
      <section className="rounded-2xl border border-white/40 bg-gradient-to-r from-[#17211d]/88 via-[#1b2e26]/84 to-[#0f5132]/84 p-5 text-white shadow-md backdrop-blur-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded bg-[#c6922c] px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-[#17211d]">
                {lang === 'kn' ? 'ಅಧಿಕಾರಿಗಳ ಕಾರ್ಯಕ್ಷೇತ್ರ' : 'Officer Command Console'}
              </span>
              <RoleBadge role={activeOfficer.role} lang={lang} />
              <span className="font-mono text-xs text-[#fde68a]">{activeOfficer.badgeId}</span>
            </div>
            <h2 className="mt-1.5 text-xl font-extrabold sm:text-2xl">
              {lang === 'kn' ? activeOfficer.nameKn : activeOfficer.name}
            </h2>
            <p className="text-xs text-[#cde0d4]">
              {lang === 'kn' ? activeOfficer.designationKn : activeOfficer.designationEn} ·{' '}
              {activeOfficer.departmentId === 'all'
                ? lang === 'kn'
                  ? 'ಎಲ್ಲಾ ನಗರಸಭೆ ವಿಭಾಗಗಳು'
                  : 'All Municipal Departments'
                : getDepartmentById(activeOfficer.departmentId).nameEn}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="text-right text-xs text-[#fde68a]">
              <p className="font-semibold">
                {lang === 'kn' ? 'ಲಾಗಿನ್ ಆಗಿರುವ ಅಧಿಕಾರಿ' : 'Authenticated Staff Session'}
              </p>
              <p className="text-[11px] text-[#cde0d4]">{activeOfficer.email ?? activeOfficer.phone}</p>
            </div>
            <button
              type="button"
              onClick={onLogoutOfficer}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/30 bg-white/10 px-4 py-2 text-xs font-bold text-white transition hover:bg-white/20"
            >
              <LogOut className="h-4 w-4" />
              <span>{lang === 'kn' ? 'ಲಾಗ್ ಔಟ್ / ಖಾತೆ ಬದಲಿಸಿ' : 'Sign Out / Switch Officer'}</span>
            </button>
          </div>
        </div>

        {/* Summary KPI Bar */}
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl bg-white/10 p-3">
            <p className="text-[11px] font-medium text-[#d0e3d7]">
              {lang === 'kn' ? 'ಗೋಚರ ದೂರುಗಳು' : 'Visible to Your Role'}
            </p>
            <p className="mt-0.5 text-2xl font-extrabold">{roleScopedComplaints.length}</p>
          </div>
          <div className="rounded-xl bg-white/10 p-3">
            <p className="text-[11px] font-medium text-[#d0e3d7]">
              {lang === 'kn' ? 'ಸಕ್ರಿಯ ಬಾಕಿ' : 'Open / Active'}
            </p>
            <p className="mt-0.5 text-2xl font-extrabold text-[#fde68a]">{openCount}</p>
          </div>
          <div className="rounded-xl bg-red-950/60 border border-red-400/40 p-3">
            <p className="text-[11px] font-medium text-red-200">
              {lang === 'kn' ? 'ಗಡುವು ಮೀರಿದವು (Overdue)' : 'Overdue SLA'}
            </p>
            <p className="mt-0.5 text-2xl font-extrabold text-red-300">{overdueCount}</p>
          </div>
          <div className="rounded-xl bg-amber-950/50 border border-amber-400/40 p-3">
            <p className="text-[11px] font-medium text-amber-200">
              {lang === 'kn' ? 'ಮೇಲ್ಮಟ್ಟಕ್ಕೆ ವರ್ಗಾಯಿತ' : 'Escalated Cases'}
            </p>
            <p className="mt-0.5 text-2xl font-extrabold text-amber-300">{escalatedCount}</p>
          </div>
        </div>
      </section>

      {/* Dashboard Navigation Tabs + SLA Sweep / Export Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSubTab('workbench')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition sm:text-sm ${
              subTab === 'workbench'
                ? 'bg-[#0f5132] text-white shadow-sm'
                : 'border border-white/75 bg-white/70 text-[#17211d] hover:bg-white/90'
            }`}
          >
            <List className="h-4 w-4" />
            <span>{lang === 'kn' ? 'ದೂರುಗಳ ನಿರ್ವಹಣೆ' : 'Complaints Workbench'}</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('notifications')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition sm:text-sm ${
              subTab === 'notifications'
                ? 'bg-[#0f5132] text-white shadow-sm'
                : 'border border-white/75 bg-white/70 text-[#17211d] hover:bg-white/90'
            }`}
          >
            <Bell className="h-4 w-4" />
            <span>
              {lang === 'kn' ? 'SMS / WhatsApp ಲಾಗ್' : 'SMS & WhatsApp Log'}
            </span>
            {failedNotifCount > 0 && (
              <span className="rounded-full bg-red-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                {failedNotifCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setDraftSlaRules(slaRules);
              setSubTab('sla');
            }}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition sm:text-sm ${
              subTab === 'sla'
                ? 'bg-[#0f5132] text-white shadow-sm'
                : 'border border-white/75 bg-white/70 text-[#17211d] hover:bg-white/90'
            }`}
          >
            <Settings2 className="h-4 w-4" />
            <span>
              {lang === 'kn' ? 'SLA ಗಡುವು ಮತ್ತು ಏರಿಕೆ ನಿಯಮ' : 'SLA Deadlines & Escalation'}
            </span>
          </button>

          {(activeOfficer.role === 'commissioner' || activeOfficer.role === 'department_head') && (
            <button
              type="button"
              onClick={() => setSubTab('staff')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition sm:text-sm ${
                subTab === 'staff'
                  ? 'bg-[#0f5132] text-white shadow-sm'
                  : 'border border-white/75 bg-white/70 text-[#17211d] hover:bg-white/90'
              }`}
            >
              <Users className="h-4 w-4" />
              <span>
                {lang === 'kn' ? 'ಸಿಬ್ಬಂದಿ ಖಾತೆಗಳು' : 'Staff Roster'} ({officers.length})
              </span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canRunEsc && (
            <button
              type="button"
              onClick={async () => {
                const res = await onRunSlaSweep(0);
                setActionFeedback(
                  lang === 'kn'
                    ? `SLA ಪರಿಶೀಲನೆ ಪೂರ್ಣ: ${res.remindedCount} ಎಚ್ಚರಿಕೆ, ${res.escalatedCount} ಮೇಲ್ಮಟ್ಟದ ವರ್ಗಾವಣೆ.`
                    : `SLA sweep complete: ${res.remindedCount} reminder(s), ${res.escalatedCount} escalation(s) logged.`
                );
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-950 hover:bg-amber-100"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>{lang === 'kn' ? 'SLA ಏರಿಕೆ ಪರಿಶೀಲಿಸಿ' : 'Run SLA Escalation Check'}</span>
            </button>
          )}

          {canExport ? (
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={exportCsv}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#cfc3aa] bg-white px-3 py-2 text-xs font-bold text-[#0f5132] hover:bg-[#e8f3ed]"
              >
                <FileSpreadsheet className="h-3.5 w-3.5" />
                <span>CSV</span>
              </button>
              <button
                type="button"
                onClick={exportJson}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#cfc3aa] bg-white px-3 py-2 text-xs font-bold text-[#0f5132] hover:bg-[#e8f3ed]"
              >
                <Download className="h-3.5 w-3.5" />
                <span>JSON</span>
              </button>
            </div>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] font-medium text-slate-600">
              <Lock className="h-3 w-3" />
              {lang === 'kn' ? 'ರಫ್ತು: ಮೇಲ್ವಿಚಾರಕ+ ಮಾತ್ರ' : 'Export: Supervisor+ only'}
            </span>
          )}
        </div>
      </div>

      {actionFeedback && (
        <div className="space-y-3 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-950">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
              <span>{actionFeedback}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setActionFeedback(null);
                setRecentNotifComplaintId(null);
              }}
              className="underline"
            >
              Dismiss
            </button>
          </div>

          {/* 1-tap direct device WhatsApp & SMS buttons whenever server carrier API isn't configured */}
          {recentNotifComplaintId && (() => {
            const latestPair = notifications
              .filter(
                (n) =>
                  n.complaintId === recentNotifComplaintId &&
                  n.consentGranted &&
                  n.deliveryStatus !== 'gateway_sent'
              )
              .slice(0, 2);
            if (latestPair.length === 0) return null;
            return (
              <div className="flex flex-wrap items-center gap-2 border-t border-emerald-200 pt-2">
                <span className="text-[11px] font-bold text-emerald-900">
                  {lang === 'kn'
                    ? 'ಈಗಲೇ ನಾಗರಿಕರಿಗೆ ನೇರವಾಗಿ ಕಳುಹಿಸಿ:'
                    : 'Send directly from your device right now:'}
                </span>
                {latestPair.map((n) => {
                  const msg = lang === 'kn' ? n.messageKn : n.messageEn;
                  const href =
                    n.channel === 'WhatsApp'
                      ? buildWhatsAppShareUrl(n.recipientPhone, msg)
                      : buildSmsShareUrl(n.recipientPhone, msg);
                  return (
                    <React.Fragment key={n.id}>
                      <a
                        href={href}
                        target={n.channel === 'WhatsApp' ? '_blank' : undefined}
                        rel={n.channel === 'WhatsApp' ? 'noopener noreferrer' : undefined}
                        onClick={() => {
                          void onNotificationAction(n.id, 'mark_manual_sent');
                        }}
                        className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-[11px] font-extrabold text-white shadow-xs ${
                          n.channel === 'WhatsApp'
                            ? 'bg-emerald-700 hover:bg-emerald-800'
                            : 'bg-[#0f5132] hover:bg-[#0a3822]'
                        }`}
                      >
                        <ExternalLink className="h-3 w-3" />
                        <span>
                          {n.channel === 'WhatsApp' ? 'Open WhatsApp Chat' : 'Open SMS App'}
                        </span>
                      </a>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(msg);
                          setCopiedId(n.id);
                          setTimeout(() => setCopiedId(null), 2000);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-white px-2.5 py-1.5 text-[11px] font-bold text-emerald-900 hover:bg-emerald-100"
                      >
                        <Copy className="h-3 w-3" />
                        <span>{copiedId === n.id ? 'Copied!' : `Copy ${n.channel}`}</span>
                      </button>
                    </React.Fragment>
                  );
                })}
              </div>
            );
          })()}
        </div>
      )}

      {actionError && (
        <div className="flex items-center gap-2 rounded-xl border border-red-300 bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-900">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {/* SUBTAB 1: COMPLAINTS WORKBENCH */}
      {subTab === 'workbench' && (
        <div className="space-y-4">
          {/* Clean Search & Filter Bar */}
          <div className="rounded-2xl border border-white/75 bg-white/65 p-4 shadow-sm backdrop-blur-[2px] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="relative min-w-[220px] flex-1">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#6d7c74]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={
                    lang === 'kn'
                      ? 'ಟ್ರ್ಯಾಕಿಂಗ್ #, ಗುರುತು ಅಥವಾ ನಾಗರಿಕ ಹೆಸರು...'
                      : 'Search tracking #, landmark, or citizen...'
                  }
                  className="w-full rounded-xl border border-[#cfc3aa] bg-white/85 py-2 pl-9 pr-3 text-xs font-medium focus:border-[#0f5132] focus:bg-white focus:outline-none sm:text-sm"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setFilterDeadline((d) => (d === 'overdue' ? 'all' : 'overdue'))
                  }
                  className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                    filterDeadline === 'overdue'
                      ? 'border-red-500 bg-red-600 text-white'
                      : 'border-red-300 bg-red-50 text-red-900 hover:bg-red-100'
                  }`}
                >
                  {lang === 'kn' ? 'ಗಡುವು ಮೀರಿದವು' : 'Overdue Only'}
                </button>

                <button
                  type="button"
                  onClick={() => setShowMoreFilters((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#cfc3aa] bg-white/70 px-3 py-2 text-xs font-bold text-[#17211d] hover:bg-white/90"
                >
                  <Filter className="h-3.5 w-3.5" />
                  <span>{showMoreFilters ? 'Hide Filters' : 'More Filters'}</span>
                </button>

                <div className="inline-flex rounded-xl border border-[#cfc3aa] bg-white/65 p-1">
                  <button
                    type="button"
                    onClick={() => setViewMode('list')}
                    className={`inline-flex items-center gap-1 rounded-lg px-3 py-1 text-xs font-bold ${
                      viewMode === 'list' ? 'bg-[#0f5132] text-white' : 'text-[#4b5a53]'
                    }`}
                  >
                    <List className="h-3.5 w-3.5" />
                    <span>{lang === 'kn' ? 'ಪಟ್ಟಿ' : 'List'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('map')}
                    className={`inline-flex items-center gap-1 rounded-lg px-3 py-1 text-xs font-bold ${
                      viewMode === 'map' ? 'bg-[#0f5132] text-white' : 'text-[#4b5a53]'
                    }`}
                  >
                    <MapIcon className="h-3.5 w-3.5" />
                    <span>{lang === 'kn' ? 'ನಕ್ಷೆ' : 'Map'}</span>
                  </button>
                </div>
              </div>
            </div>

            {showMoreFilters && (
              <div className="grid grid-cols-2 gap-2 border-t border-[#efe7d6] pt-3 sm:grid-cols-3 lg:grid-cols-6">
                <select
                  aria-label="Filter by Service"
                  value={filterCategory}
                  onChange={(e) => setFilterCategory(e.target.value)}
                  className="rounded-lg border border-[#d9ceb8] bg-white px-2.5 py-1.5 text-xs"
                >
                  <option value="all">{lang === 'kn' ? 'ಎಲ್ಲಾ ಸೇವೆಗಳು' : 'All Services'}</option>
                  {SERVICE_CATEGORIES.map((s) => (
                    <option key={s.id} value={s.id}>
                      {lang === 'kn' ? s.nameKn : s.nameEn}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter by Ward"
                  value={filterWard}
                  onChange={(e) => setFilterWard(e.target.value)}
                  className="rounded-lg border border-[#d9ceb8] bg-white px-2.5 py-1.5 text-xs"
                >
                  <option value="all">{lang === 'kn' ? 'ಎಲ್ಲಾ ವಾರ್ಡ್‌ಗಳು' : 'All Wards'}</option>
                  {RAICHUR_WARDS.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.nameEn}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter by Officer"
                  value={filterOfficer}
                  onChange={(e) => setFilterOfficer(e.target.value)}
                  className="rounded-lg border border-[#d9ceb8] bg-white px-2.5 py-1.5 text-xs"
                >
                  <option value="all">{lang === 'kn' ? 'ಎಲ್ಲಾ ಅಧಿಕಾರಿಗಳು' : 'All Officers'}</option>
                  {officers.filter((o) => o.role === 'service_officer').map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.name}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter by Status"
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="rounded-lg border border-[#d9ceb8] bg-white px-2.5 py-1.5 text-xs"
                >
                  <option value="all">{lang === 'kn' ? 'ಎಲ್ಲಾ ಸ್ಥಿತಿಗಳು' : 'All Statuses'}</option>
                  {(Object.keys(STATUS_LABELS) as ComplaintStatus[]).map((st) => (
                    <option key={st} value={st}>
                      {lang === 'kn' ? STATUS_LABELS[st].kn : STATUS_LABELS[st].en}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter by Priority"
                  value={filterPriority}
                  onChange={(e) => setFilterPriority(e.target.value)}
                  className="rounded-lg border border-[#d9ceb8] bg-white px-2.5 py-1.5 text-xs"
                >
                  <option value="all">{lang === 'kn' ? 'ಎಲ್ಲಾ ಆದ್ಯತೆ' : 'All Priorities'}</option>
                  {(['Critical', 'High', 'Medium', 'Low'] as PriorityLevel[]).map((pr) => (
                    <option key={pr} value={pr}>
                      {lang === 'kn' ? PRIORITY_LABELS[pr].kn : PRIORITY_LABELS[pr].en}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter by Deadline"
                  value={filterDeadline}
                  onChange={(e) =>
                    setFilterDeadline(e.target.value as 'all' | 'due_soon' | 'overdue' | 'escalated')
                  }
                  className="rounded-lg border border-[#d9ceb8] bg-white px-2.5 py-1.5 text-xs font-semibold"
                >
                  <option value="all">{lang === 'kn' ? 'ಎಲ್ಲಾ ಗಡುವು' : 'All Deadlines'}</option>
                  <option value="overdue">{lang === 'kn' ? 'ಗಡುವು ಮೀರಿದೆ (Overdue)' : 'Overdue Only'}</option>
                  <option value="escalated">{lang === 'kn' ? 'ವರ್ಗಾಯಿತ (Escalated)' : 'Escalated Only'}</option>
                  <option value="due_soon">{lang === 'kn' ? 'ಶೀಘ್ರದಲ್ಲೇ ಗಡುವು (<6h)' : 'Due Soon (<6h)'}</option>
                </select>
              </div>
            )}
          </div>

          {/* Master-Detail Split */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Left: List or Map */}
            <div className="space-y-3 lg:col-span-5">
              {viewMode === 'map' ? (
                <div className="rounded-2xl border border-white/75 bg-white/65 p-3 shadow-sm backdrop-blur-[2px]">
                  <RaichurMap
                    mode="overview"
                    lang={lang}
                    complaints={filteredComplaints}
                    selectedComplaintId={selectedComplaint?.id}
                    onSelectComplaint={(cmp) => setSelectedId(cmp.id)}
                    heightClass="h-[460px]"
                  />
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between px-1 text-xs font-semibold text-[#5e6d65]">
                    <span className="inline-flex items-center gap-1">
                      <Filter className="h-3.5 w-3.5" />
                      {filteredComplaints.length} {lang === 'kn' ? 'ದೂರುಗಳು' : 'matching report(s)'}
                    </span>
                  </div>

                  {filteredComplaints.length === 0 ? (
                    <div className="rounded-2xl border border-white/75 bg-white/65 p-8 text-center text-sm backdrop-blur-[2px] text-[#5e6d65]">
                      {lang === 'kn'
                        ? 'ಈ ಫಿಲ್ಟರ್‌ಗಳಿಗೆ ಯಾವುದೇ ದೂರುಗಳು ಕಂಡುಬಂದಿಲ್ಲ.'
                        : 'No complaints match the current filters for your role.'}
                    </div>
                  ) : (
                    filteredComplaints.map((c) => {
                      const overdue = isComplaintOverdue(c);
                      const isSel = selectedComplaint?.id === c.id;
                      const cat = getServiceMeta(c.serviceCategory);
                      const officer = getOfficerById(c.assignedOfficerId, officers);
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => {
                            setSelectedId(c.id);
                            setShowRejectBox(false);
                            setActionFeedback(null);
                            setActionError(null);
                          }}
                          className={`w-full rounded-xl border p-3.5 text-left transition ${
                            isSel
                              ? 'border-[#0f5132] bg-[#e8f3ed]/60 ring-2 ring-[#0f5132]/25'
                              : overdue
                              ? 'border-red-300 bg-red-50/40 hover:border-red-400'
                              : 'border-white/75 bg-white/68 backdrop-blur-[1px] hover:border-[#0f5132]/50 hover:bg-white/85'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-1.5">
                            <span className="font-mono text-xs font-extrabold text-[#0f5132]">
                              {c.trackingNumber}
                            </span>
                            <div className="flex flex-wrap items-center gap-1">
                              <StatusBadge status={c.status} lang={lang} />
                              {overdue && <OverdueBadge lang={lang} />}
                            </div>
                          </div>
                          <h3 className="mt-1.5 line-clamp-1 text-sm font-bold text-[#17211d]">
                            {c.title}
                          </h3>
                          <p className="mt-0.5 text-[11px] text-[#4b5a53]">
                            {lang === 'kn' ? cat.nameKn : cat.nameEn} · {c.wardName}
                          </p>
                          <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5 border-t border-[#efe7d6] pt-2 text-[11px]">
                            <span className="font-medium text-[#3f4f47]">{officer.name}</span>
                            <div className="flex items-center gap-2">
                              <EscalationBadge level={c.escalationLevel} lang={lang} />
                              <SlaTimerChip
                                deadlineIso={c.resolutionDeadlineAt}
                                terminal={isComplaintTerminal(c.status)}
                                lang={lang}
                              />
                            </div>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              )}
            </div>

            {/* Right: Selected Complaint Full Detail & Controls */}
            <div className="lg:col-span-7">
              {selectedComplaint ? (
                <div className="space-y-5 rounded-2xl border border-white/75 bg-white/68 p-5 shadow-sm backdrop-blur-[2px]">
                  {/* Top Summary */}
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#efe7d6] pb-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-base font-extrabold text-[#0f5132]">
                          {selectedComplaint.trackingNumber}
                        </span>
                        <StatusBadge status={selectedComplaint.status} lang={lang} />
                        <PriorityBadge priority={selectedComplaint.priority} lang={lang} />
                        {isComplaintOverdue(selectedComplaint) && <OverdueBadge lang={lang} />}
                      </div>
                      <h3 className="mt-2 text-lg font-extrabold text-[#17211d]">
                        {selectedComplaint.title}
                      </h3>
                      <p className="mt-1 text-xs text-[#4b5a53] sm:text-sm">
                        {selectedComplaint.description}
                      </p>
                    </div>
                    <EscalationBadge level={selectedComplaint.escalationLevel} lang={lang} />
                  </div>

                  {/* Private Citizen Contact + Location Metadata */}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="rounded-xl border border-[#e2d8c5] bg-white/55 p-3.5 text-xs space-y-1">
                      <p className="font-bold uppercase tracking-wider text-[#7f1d1d]">
                        {lang === 'kn' ? 'ನಾಗರಿಕ ಸಂಪರ್ಕ (ಸಿಬ್ಬಂದಿಗೆ ಮಾತ್ರ)' : 'Citizen Contact (Staff-Only)'}
                      </p>
                      <p className="text-sm font-bold text-[#17211d]">
                        {selectedComplaint.citizen.name}
                      </p>
                      <p className="font-mono font-semibold text-[#0f5132]">
                        {selectedComplaint.citizen.phone}
                      </p>
                      <div className="flex gap-2 pt-1">
                        <span className="rounded bg-white px-2 py-0.5 border border-[#ddd2bc]">
                          SMS: {selectedComplaint.citizen.smsConsent ? 'Yes' : 'No'}
                        </span>
                        <span className="rounded bg-white px-2 py-0.5 border border-[#ddd2bc]">
                          WhatsApp: {selectedComplaint.citizen.whatsappConsent ? 'Yes' : 'No'}
                        </span>
                      </div>
                    </div>

                    <div className="rounded-xl border border-[#e2d8c5] bg-white/55 p-3.5 text-xs space-y-1.5">
                      <p className="font-bold uppercase tracking-wider text-[#5e6d65]">
                        {lang === 'kn' ? 'ಸ್ಥಳ ಮತ್ತು ಗಡುವು' : 'Location & Deadline'}
                      </p>
                      <LocationSourceBadge source={selectedComplaint.location.source} lang={lang} />
                      <p className="font-medium text-[#17211d]">
                        {selectedComplaint.wardName} · {selectedComplaint.nearbyLandmark}
                      </p>
                      <p className="text-[11px] text-[#7f1d1d]">
                        {lang === 'kn' ? 'ಪರಿಹಾರ ಗಡುವು: ' : 'Due by: '}
                        {new Date(selectedComplaint.resolutionDeadlineAt).toLocaleString()}
                      </p>
                    </div>
                  </div>

                  {/* Photos & Mini Map */}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <RaichurMap
                      mode="overview"
                      lang={lang}
                      complaints={[selectedComplaint]}
                      selectedComplaintId={selectedComplaint.id}
                      heightClass="h-44"
                    />
                    <div className="rounded-xl border border-[#e2d8c5] bg-white/55 p-3 text-xs">
                      <p className="font-bold text-[#17211d]">
                        {lang === 'kn' ? 'ಲಗತ್ತಿಸಿದ ಫೋಟೋಗಳು' : 'Attached Citizen Photos'} (
                        {selectedComplaint.photos.length})
                      </p>
                      {selectedComplaint.photos.length === 0 ? (
                        <p className="mt-4 text-center text-[#5e6d65]">No photos attached.</p>
                      ) : (
                        <div className="mt-2 grid grid-cols-2 gap-2">
                          {selectedComplaint.photos.map((p) => (
                            <div key={p.id} className="space-y-1">
                              <img
                                src={p.dataUrl}
                                alt={p.fileName}
                                className="h-20 w-full rounded-lg border border-[#d9ceb8] object-cover"
                              />
                              <p className="truncate text-[10px] text-[#4b5a53]">
                                {formatBytes(p.compressedSizeBytes)}{' '}
                                {p.exifGps ? '· Photo GPS' : ''}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Workflow Status Controls */}
                  <div className="rounded-xl border border-[#0f5132]/30 bg-[#e8f3ed]/45 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="text-sm font-extrabold text-[#0f5132]">
                        {lang === 'kn' ? 'ಸ್ಥಿತಿ ನವೀಕರಣ ನಿಯಂತ್ರಣಗಳು' : 'Workflow Status Controls'}
                      </h4>
                      <span className="text-[11px] font-semibold text-[#4b5a53]">
                        {lang === 'kn'
                          ? 'ಪ್ರತಿ ಬದಲಾವಣೆಗೂ SMS + WhatsApp ಲಾಗ್ ಆಗುತ್ತದೆ'
                          : 'Every update triggers SMS + WhatsApp notification logs'}
                      </span>
                    </div>

                    <input
                      type="text"
                      value={statusUpdateNote}
                      onChange={(e) => setStatusUpdateNote(e.target.value)}
                      placeholder={
                        lang === 'kn'
                          ? 'ನಾಗರಿಕರಿಗೆ ಕಾಣುವ ಪ್ರಗತಿ ವಿವರ (ಐಚ್ಛಿಕ)...'
                          : 'Public progress update note for citizen timeline (optional)...'
                      }
                      className="w-full rounded-lg border border-[#cfc3aa] bg-white px-3 py-2 text-xs focus:border-[#0f5132] focus:outline-none"
                    />

                    <div className="flex flex-wrap gap-2">
                      {(selectedComplaint.status === 'Assigned' ||
                        selectedComplaint.status === 'Submitted' ||
                        selectedComplaint.status === 'Reopened') && (
                        <button
                          type="button"
                          onClick={() => handleStatusChange('Acknowledged')}
                          className="rounded-lg bg-sky-700 px-3 py-2 text-xs font-bold text-white hover:bg-sky-800"
                        >
                          {lang === 'kn' ? 'ಸ್ವೀಕರಿಸಿ (Acknowledge)' : 'Acknowledge'}
                        </button>
                      )}

                      {selectedComplaint.status !== 'Resolved' &&
                        selectedComplaint.status !== 'Closed' &&
                        selectedComplaint.status !== 'Rejected' && (
                          <button
                            type="button"
                            onClick={() => {
                              if (
                                selectedComplaint.status === 'In Progress' &&
                                !statusUpdateNote.trim()
                              ) {
                                setActionError(
                                  lang === 'kn'
                                    ? 'ಪ್ರಗತಿ ನವೀಕರಣ ಕಳುಹಿಸಲು ದಯವಿಟ್ಟು ಮೇಲಿನ ಬಾಕ್ಸ್‌ನಲ್ಲಿ ಪ್ರಗತಿ ವಿವರ ಬರೆಯಿರಿ.'
                                    : 'Enter a progress update note above before sending a progress update to the citizen.'
                                );
                                return;
                              }
                              handleStatusChange('In Progress');
                            }}
                            className="rounded-lg bg-indigo-700 px-3 py-2 text-xs font-bold text-white hover:bg-indigo-800"
                          >
                            {selectedComplaint.status === 'In Progress'
                              ? lang === 'kn'
                                ? 'ಪ್ರಗತಿ ನವೀಕರಣ ಕಳುಹಿಸಿ (SMS + WhatsApp)'
                                : 'Send Progress Update (SMS + WhatsApp)'
                              : lang === 'kn'
                              ? 'ಪ್ರಗತಿಯಲ್ಲಿದೆ (In Progress)'
                              : 'Mark In Progress'}
                          </button>
                        )}

                      {!isComplaintTerminal(selectedComplaint.status) && (
                        <button
                          type="button"
                          onClick={() => handleStatusChange('Resolved')}
                          className="rounded-lg bg-[#0f5132] px-3 py-2 text-xs font-bold text-white hover:bg-[#0a3822]"
                        >
                          {lang === 'kn' ? 'ಪರಿಹರಿಸಲಾಗಿದೆ (Resolve)' : 'Mark Resolved'}
                        </button>
                      )}

                      {selectedComplaint.status === 'Resolved' && (
                        <button
                          type="button"
                          onClick={() => handleStatusChange('Closed')}
                          className="rounded-lg bg-emerald-900 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-950"
                        >
                          {lang === 'kn' ? 'ಮುಕ್ತಾಯಗೊಳಿಸಿ (Close)' : 'Close Ticket'}
                        </button>
                      )}

                      {canReject && !isComplaintTerminal(selectedComplaint.status) && (
                        <button
                          type="button"
                          onClick={() => setShowRejectBox((v) => !v)}
                          className="rounded-lg border border-red-300 bg-white px-3 py-2 text-xs font-bold text-red-800 hover:bg-red-50"
                        >
                          {lang === 'kn' ? 'ತಿರಸ್ಕರಿಸಿ (Reject)' : 'Reject with Reason'}
                        </button>
                      )}
                    </div>

                    {showRejectBox && canReject && (
                      <div className="space-y-2 rounded-lg border border-red-300 bg-red-50 p-3">
                        <input
                          type="text"
                          value={rejectReason}
                          onChange={(e) => setRejectReason(e.target.value)}
                          placeholder={
                            lang === 'kn'
                              ? 'ತಿರಸ್ಕರಿಸಲು ಸ್ಪಷ್ಟ ಕಾರಣ ನಮೂದಿಸಿ (ಕಡ್ಡಾಯ)...'
                              : 'Mandatory rejection reason (e.g. duplicate report, private property)...'
                          }
                          className="w-full rounded-lg border border-red-300 bg-white px-3 py-2 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => handleStatusChange('Rejected')}
                          className="rounded-lg bg-red-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-800"
                        >
                          {lang === 'kn' ? 'ತಿರಸ್ಕಾರ ದೃಢೀಕರಿಸಿ' : 'Confirm Reject'}
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Assignment / Reassignment Control */}
                  <div className="rounded-xl border border-[#e2d8c5] bg-white/55 p-4 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-1.5 font-extrabold text-[#17211d]">
                        <UserCheck className="h-4 w-4 text-[#0f5132]" />
                        {lang === 'kn' ? 'ಅಧಿಕಾರಿ ನಿಯೋಜನೆ / ಮರುನಿಯೋಜನೆ' : 'Assignment & Escalation Target'}
                      </span>
                      <span className="text-[#4b5a53]">
                        Current:{' '}
                        <strong>{getOfficerById(selectedComplaint.assignedOfficerId, officers).name}</strong>
                        {selectedComplaint.escalationLevel > 0 && (
                          <>
                            {' '}
                            → Escalated to{' '}
                            <strong className="text-[#7f1d1d]">
                              {
                                getEscalationTargetOfficer(
                                  selectedComplaint.departmentId,
                                  selectedComplaint.escalationLevel,
                                  selectedComplaint.assignedOfficerId,
                                  officers
                                ).name
                              }
                            </strong>
                          </>
                        )}
                      </span>
                    </div>

                    {canReassign ? (
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                        <select
                          aria-label="Reassign Officer"
                          value={reassignTargetId}
                          onChange={(e) => setReassignTargetId(e.target.value)}
                          className="rounded-lg border border-[#cfc3aa] bg-white px-2.5 py-2 text-xs sm:col-span-5"
                        >
                          <option value="">
                            {lang === 'kn' ? 'ಹೊಸ ಅಧಿಕಾರಿ ಆಯ್ಕೆಮಾಡಿ...' : 'Select officer to reassign...'}
                          </option>
                          {officers
                            .filter((o) => o.role === 'service_officer' && o.accountStatus !== 'suspended')
                            .map((o) => (
                              <option key={o.id} value={o.id}>
                                {o.name} ({getDepartmentById(o.departmentId).code})
                              </option>
                            ))}
                        </select>
                        <input
                          type="text"
                          value={reassignReason}
                          onChange={(e) => setReassignReason(e.target.value)}
                          placeholder={lang === 'kn' ? 'ಕಾರಣ (ಐಚ್ಛಿಕ)' : 'Reason (optional)'}
                          className="rounded-lg border border-[#cfc3aa] bg-white px-2.5 py-2 text-xs sm:col-span-4"
                        />
                        <button
                          type="button"
                          disabled={!reassignTargetId}
                          onClick={handleReassignSubmit}
                          className="rounded-lg bg-[#7f1d1d] px-3 py-2 text-xs font-bold text-white hover:bg-[#641414] disabled:opacity-50 sm:col-span-3"
                        >
                          {lang === 'kn' ? 'ಮರುನಿಯೋಜಿಸಿ' : 'Reassign'}
                        </button>
                      </div>
                    ) : (
                      <p className="text-[11px] text-[#5e6d65]">
                        {lang === 'kn'
                          ? 'ಮರುನಿಯೋಜನೆಗೆ ಮೇಲ್ವಿಚಾರಕ, ವಿಭಾಗ ಮುಖ್ಯಸ್ಥ ಅಥವಾ ಆಯುಕ್ತರ ಅನುಮತಿ ಅಗತ್ಯ.'
                          : 'Reassignment requires Supervisor, Department Head, or Commissioner role.'}
                      </p>
                    )}
                  </div>

                  {/* Internal Staff Notes */}
                  <div className="rounded-xl border border-amber-300 bg-amber-50/50 p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#5c3d04]">
                        {lang === 'kn'
                          ? 'ಆಂತರಿಕ ಸಿಬ್ಬಂದಿ ಟಿಪ್ಪಣಿಗಳು (ನಾಗರಿಕರಿಗೆ ಕಾಣುವುದಿಲ್ಲ)'
                          : 'Internal Staff Notes (Never Shown to Public)'}
                      </h4>
                    </div>

                    <div className="space-y-2">
                      {selectedComplaint.timeline
                        .filter((e) => e.type === 'internal_note')
                        .map((note) => (
                          <div
                            key={note.id}
                            className="rounded-lg border border-amber-200 bg-white px-3 py-2 text-xs"
                          >
                            <div className="flex justify-between font-bold text-[#5c3d04]">
                              <span>
                                {note.actorName} ({note.actorRole})
                              </span>
                              <span className="font-normal text-[#5e6d65]">
                                {new Date(note.timestamp).toLocaleString()}
                              </span>
                            </div>
                            <p className="mt-1 text-[#17211d]">{note.internalDetails}</p>
                          </div>
                        ))}
                    </div>

                    <form onSubmit={handleAddInternalNote} className="flex gap-2">
                      <input
                        type="text"
                        value={internalNoteInput}
                        onChange={(e) => setInternalNoteInput(e.target.value)}
                        placeholder={
                          lang === 'kn'
                            ? 'ಆಂತರಿಕ ಸಿಬ್ಬಂದಿ ಟಿಪ್ಪಣಿ ಸೇರಿಸಿ...'
                            : 'Add internal coordination note (crew dispatch, material request)...'
                        }
                        className="flex-1 rounded-lg border border-amber-300 bg-white px-3 py-2 text-xs focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1 rounded-lg bg-[#5c3d04] px-3 py-2 text-xs font-bold text-white hover:bg-[#422c03]"
                      >
                        <Send className="h-3.5 w-3.5" />
                        <span>{lang === 'kn' ? 'ಸೇರಿಸಿ' : 'Save Note'}</span>
                      </button>
                    </form>
                  </div>

                  {/* Activity Timeline + Per-Ticket Notification Log */}
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="rounded-xl border border-[#e2d8c5] bg-white/70 p-3.5">
                      <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#0f5132]">
                        {lang === 'kn' ? 'ಪ್ರಗತಿ ಕಾಲಾನುಕ್ರಮ' : 'Activity Timeline'}
                      </h4>
                      <ol className="mt-2.5 max-h-60 space-y-2.5 overflow-y-auto border-l-2 border-[#c6922c]/60 pl-3 text-xs">
                        {selectedComplaint.timeline.map((evt) => {
                          const mainText =
                            evt.type === 'internal_note'
                              ? `[Internal] ${evt.internalDetails}`
                              : lang === 'kn'
                              ? evt.publicSummaryKn
                              : evt.publicSummaryEn;
                          const showExtraDetail =
                            evt.type === 'reassigned' &&
                            evt.internalDetails &&
                            !isRedundantSystemInternalDetail(evt.internalDetails);
                          return (
                            <li key={evt.id}>
                              <p className="font-semibold text-[#17211d]">{mainText}</p>
                              {showExtraDetail && (
                                <p className="text-[11px] text-[#5e6d65]">{evt.internalDetails}</p>
                              )}
                              <p className="text-[10px] text-[#5e6d65]">
                                {formatTimelineActor(evt.actorName)} ·{' '}
                                {new Date(evt.timestamp).toLocaleString()}
                              </p>
                            </li>
                          );
                        })}
                      </ol>
                    </div>

                    <div className="rounded-xl border border-[#e2d8c5] bg-white/70 p-3.5">
                      <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#0f5132]">
                        {lang === 'kn' ? 'ಈ ದೂರಿನ ಅಧಿಸೂಚನೆ ಇತಿಹಾಸ' : 'Ticket Notifications'}
                      </h4>
                      <div className="mt-2.5 max-h-60 space-y-2 overflow-y-auto text-xs">
                        {notifications
                          .filter((n) => n.complaintId === selectedComplaint.id)
                          .map((n) => (
                            <div
                              key={n.id}
                              className="rounded-lg border border-[#ebe3d3] bg-white/60 p-2"
                            >
                              <div className="flex items-center justify-between font-bold">
                                <span>
                                  {n.channel} · {STEP_DISPLAY_LABELS[n.workflowStep] ?? n.workflowStep}
                                </span>
                                <span
                                  className={
                                    n.deliveryStatus === 'gateway_sent' ||
                                    n.deliveryStatus === 'manual_dispatched'
                                      ? 'text-emerald-800'
                                      : n.deliveryStatus === 'simulated_failed' ||
                                        n.deliveryStatus === 'gateway_failed'
                                      ? 'text-red-700'
                                      : n.deliveryStatus === 'consent_withheld'
                                      ? 'text-slate-600'
                                      : 'text-amber-800'
                                  }
                                >
                                  {n.deliveryStatus === 'gateway_sent'
                                    ? 'Sent'
                                    : n.deliveryStatus === 'manual_dispatched'
                                    ? 'Sent (Device)'
                                    : n.deliveryStatus === 'gateway_failed' ||
                                      n.deliveryStatus === 'simulated_failed'
                                    ? 'Failed'
                                    : n.deliveryStatus === 'consent_withheld'
                                    ? 'Opted Out'
                                    : 'Recorded'}
                                </span>
                              </div>
                              <p className="mt-1 text-[11px] text-[#3f4f47]">
                                {lang === 'kn' ? n.messageKn : n.messageEn}
                              </p>
                              {n.failureReason && (
                                <p className="mt-1 rounded bg-red-50 px-2 py-1 text-[11px] font-semibold text-red-800">
                                  Gateway error: {n.failureReason}
                                </p>
                              )}
                              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                                <QuickDeviceDispatchLink
                                  notification={n}
                                  lang={lang}
                                  onDispatched={(id) => {
                                    void onNotificationAction(id, 'mark_manual_sent');
                                  }}
                                />
                                {(n.deliveryStatus === 'gateway_failed' ||
                                  n.deliveryStatus === 'simulated_failed') && (
                                  <button
                                    type="button"
                                    onClick={() => onNotificationAction(n.id, 'retry')}
                                    className="inline-flex items-center gap-1 rounded-lg border border-[#cfc3aa] bg-white px-2 py-1 text-[11px] font-bold text-[#17211d] hover:bg-[#e8f3ed]"
                                  >
                                    <RotateCcw className="h-3 w-3" />
                                    <span>Retry</span>
                                  </button>
                                )}
                              </div>
                            </div>
                          ))}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-white/75 bg-white/65 p-12 text-center text-sm backdrop-blur-[2px] text-[#5e6d65]">
                  {lang === 'kn'
                    ? 'ವಿವರಗಳನ್ನು ವೀಕ್ಷಿಸಲು ಎಡಭಾಗದಿಂದ ದೂರನ್ನು ಆಯ್ಕೆಮಾಡಿ.'
                    : 'Select a complaint from the list or map to manage details.'}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 2: SMS & WHATSAPP NOTIFICATION LOG + GATEWAY READINESS */}
      {subTab === 'notifications' && (
        <div className="space-y-4">
          <div
            className={`rounded-2xl border-2 p-4 text-xs ${
              gatewayStatus?.smsConfigured && gatewayStatus?.whatsappConfigured
                ? 'border-emerald-400 bg-emerald-50 text-emerald-950'
                : 'border-amber-400 bg-amber-50 text-amber-950'
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-2.5 flex-1">
                <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" />
                <div>
                  <h3 className="text-sm font-extrabold">
                    {gatewayStatus?.smsConfigured || gatewayStatus?.whatsappConfigured
                      ? lang === 'kn'
                        ? 'ಸರ್ವರ್ SMS / WhatsApp ಗೇಟ್‌ವೇ ಸ್ಥಿತಿ'
                        : 'Server SMS & WhatsApp Gateway Status'
                      : lang === 'kn'
                      ? 'ಮಾದರಿ ಅಧಿಸೂಚನೆ ಲಾಗ್ — ಫೋನ್‌ಗೆ ನಿಜವಾದ SMS / WhatsApp ಹೋಗುತ್ತಿಲ್ಲ'
                      : 'Gateway Not Configured — Citizens Do Not Receive Real Phone SMS / WhatsApp Yet'}
                  </h3>
                  <p className="mt-1 leading-relaxed">{GATEWAY_INTEGRATION_CONTRACT.note}</p>

                  <div className="mt-2.5 flex flex-wrap gap-2">
                    <span
                      className={`rounded-lg px-2.5 py-1 font-bold ${
                        gatewayStatus?.smsConfigured
                          ? 'bg-emerald-200 text-emerald-950'
                          : 'bg-amber-200 text-amber-950'
                      }`}
                    >
                      SMS:{' '}
                      {gatewayStatus?.smsConfigured
                        ? `Connected (${gatewayStatus.smsProvider})`
                        : 'Not Configured (Simulated Log Only)'}
                    </span>
                    <span
                      className={`rounded-lg px-2.5 py-1 font-bold ${
                        gatewayStatus?.whatsappConfigured
                          ? 'bg-emerald-200 text-emerald-950'
                          : 'bg-amber-200 text-amber-950'
                      }`}
                    >
                      WhatsApp:{' '}
                      {gatewayStatus?.whatsappConfigured
                        ? `Connected (${gatewayStatus.whatsappProvider})`
                        : 'Not Configured (Simulated Log Only)'}
                    </span>
                  </div>

                  {(!gatewayStatus?.smsConfigured || !gatewayStatus?.whatsappConfigured) && (
                    <div className="mt-2.5 rounded-xl border border-amber-300 bg-white/80 p-3 text-[11px] text-[#17211d]">
                      <p className="font-bold">
                        To send real SMS &amp; WhatsApp messages to citizens after deploying on Vercel:
                      </p>
                      <p className="mt-1">
                        Add server-side Environment Variables in <strong>Vercel Project Settings → Environment Variables</strong> (no <code>VITE_</code> prefix), then redeploy:
                      </p>
                      <ul className="mt-1 list-disc pl-4 space-y-0.5 font-mono">
                        <li>
                          SMS (India — Fast2SMS): <code>FAST2SMS_API_KEY</code> (requires min ₹100 recharge &amp; Quick API Access ON in Fast2SMS)
                        </li>
                        <li>
                          SMS (Twilio / Textbelt): <code>TWILIO_ACCOUNT_SID</code>, <code>TWILIO_AUTH_TOKEN</code>, <code>TWILIO_FROM_NUMBER</code> (or <code>TWILIO_MESSAGING_SERVICE_SID</code>), or <code>TEXTBELT_API_KEY</code>
                        </li>
                        <li>
                          WhatsApp (Meta Cloud API): <code>WHATSAPP_ACCESS_TOKEN</code>, <code>WHATSAPP_PHONE_NUMBER_ID</code> (or <code>TWILIO_WHATSAPP_FROM</code> / <code>WHATSAPP_WEBHOOK_URL</code>)
                        </li>
                      </ul>
                    </div>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={async () => {
                  const status = await checkServerGatewayStatus();
                  setGatewayStatus(status);
                }}
                className="inline-flex items-center gap-1 rounded-xl border border-current/25 bg-white px-3 py-1.5 font-bold hover:bg-white/80"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Refresh Status</span>
              </button>
            </div>
          </div>

          {/* Notification Filters */}
          <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-white/75 bg-white/65 p-4 shadow-sm backdrop-blur-[2px]">
            <input
              type="text"
              value={notifSearch}
              onChange={(e) => setNotifSearch(e.target.value)}
              placeholder="Search tracking # or step..."
              className="min-w-[200px] flex-1 rounded-xl border border-[#cfc3aa] px-3 py-2 text-xs"
            />
            <select
              value={notifChannelFilter}
              onChange={(e) => setNotifChannelFilter(e.target.value as 'all' | 'SMS' | 'WhatsApp')}
              className="rounded-xl border border-[#cfc3aa] px-3 py-2 text-xs font-semibold"
            >
              <option value="all">All Channels (SMS & WhatsApp)</option>
              <option value="SMS">SMS Only</option>
              <option value="WhatsApp">WhatsApp Only</option>
            </select>
            <select
              value={notifStatusFilter}
              onChange={(e) => setNotifStatusFilter(e.target.value)}
              className="rounded-xl border border-[#cfc3aa] px-3 py-2 text-xs font-semibold"
            >
              <option value="all">All Delivery States</option>
              <option value="gateway_sent">Sent via Server Gateway</option>
              <option value="manual_dispatched">Sent via Officer Device</option>
              <option value="gateway_failed">Gateway Delivery Failed</option>
              <option value="simulated_sent">Simulated Log (No Gateway)</option>
              <option value="consent_withheld">Consent Withheld</option>
              <option value="simulated_failed">Simulated Failure</option>
            </select>
          </div>

          <div className="space-y-2.5">
            {filteredNotifications.map((n) => (
              <div
                key={n.id}
                className={`rounded-xl border bg-white/68 backdrop-blur-[1px] p-4 shadow-xs text-xs ${
                  n.deliveryStatus === 'simulated_failed' || n.deliveryStatus === 'gateway_failed'
                    ? 'border-red-300 bg-red-50/40'
                    : n.deliveryStatus === 'gateway_sent'
                    ? 'border-emerald-300 bg-emerald-50/30'
                    : 'border-[#ddd2bc]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    {n.channel === 'SMS' ? (
                      <span className="inline-flex items-center gap-1 rounded bg-[#e8f3ed] px-2 py-0.5 font-bold text-[#0f5132]">
                        <Phone className="h-3 w-3" /> SMS
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded bg-emerald-100 px-2 py-0.5 font-bold text-emerald-900">
                        <MessageSquare className="h-3 w-3" /> WhatsApp
                      </span>
                    )}
                    <span className="font-mono font-extrabold text-[#17211d]">
                      {n.trackingNumber}
                    </span>
                    <span className="rounded bg-[#f2ead9] px-2 py-0.5 font-semibold text-[#5c3d04]">
                      {STEP_DISPLAY_LABELS[n.workflowStep] ?? n.workflowStep}
                    </span>
                    <span className="font-mono text-[#4b5a53]">{n.recipientPhone}</span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-bold ${
                        n.deliveryStatus === 'gateway_sent' ||
                        n.deliveryStatus === 'manual_dispatched'
                          ? 'bg-emerald-100 text-emerald-900'
                          : n.deliveryStatus === 'simulated_sent'
                          ? 'bg-amber-100 text-amber-900'
                          : n.deliveryStatus === 'simulated_failed' ||
                            n.deliveryStatus === 'gateway_failed'
                          ? 'bg-red-100 text-red-900'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {n.deliveryStatus === 'gateway_sent'
                        ? `Sent (${n.providerName ?? 'Gateway'})`
                        : n.deliveryStatus === 'manual_dispatched'
                        ? 'Sent via Device'
                        : n.deliveryStatus === 'gateway_failed'
                        ? 'Delivery Failed'
                        : n.deliveryStatus === 'simulated_sent'
                        ? 'Recorded Locally'
                        : n.deliveryStatus === 'simulated_failed'
                        ? 'Failed'
                        : 'Opted Out'}
                    </span>

                    <QuickDeviceDispatchLink
                      notification={n}
                      lang={lang}
                      onDispatched={(id) => {
                        void onNotificationAction(id, 'mark_manual_sent');
                      }}
                    />

                    {n.consentGranted && n.deliveryStatus === 'simulated_sent' && (
                      <button
                        type="button"
                        onClick={() => onNotificationAction(n.id, 'simulate_failure')}
                        className="rounded border border-slate-300 px-2 py-0.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        Test Failure
                      </button>
                    )}

                    {(n.deliveryStatus === 'simulated_failed' ||
                      n.deliveryStatus === 'gateway_failed') && (
                      <button
                        type="button"
                        onClick={() => onNotificationAction(n.id, 'retry')}
                        className="inline-flex items-center gap-1 rounded bg-[#0f5132] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#0a3822]"
                      >
                        <RotateCcw className="h-3 w-3" /> Retry Dispatch
                      </button>
                    )}
                  </div>
                </div>

                <p className="mt-2 text-[#2b3932]">
                  {lang === 'kn' ? n.messageKn : n.messageEn}
                </p>
                {n.providerMessageId && (
                  <p className="mt-1 font-mono text-[11px] text-emerald-800">
                    Provider Message ID: {n.providerMessageId}
                  </p>
                )}
                {n.failureReason && (
                  <p className="mt-1 font-semibold text-red-800">Reason: {n.failureReason}</p>
                )}
                <p className="mt-1 text-[11px] text-[#5e6d65]">
                  {new Date(n.createdAt).toLocaleString()}
                  {n.retryCount > 0 ? ` · Retries: ${n.retryCount}` : ''}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUBTAB 3: CONFIGURABLE SLA DEADLINES & ESCALATION LADDER */}
      {subTab === 'sla' && (
        <div className="space-y-6">
          {/* Escalation Ladder & Simulation Box */}
          <div className="rounded-2xl border border-white/75 bg-white/65 p-5 shadow-sm backdrop-blur-[2px] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-extrabold text-[#0f5132]">
                  {lang === 'kn'
                    ? 'ಸ್ವಯಂಚಾಲಿತ ದೂರು ಏರಿಕೆ ಶ್ರೇಣಿ (Escalation Hierarchy)'
                    : 'Automatic SLA Escalation Hierarchy'}
                </h3>
                <p className="text-xs text-[#4b5a53]">
                  Assigned Officer → Supervisor → Department Head → Commissioner or Administrator
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {canRunEsc && (
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await onRunSlaSweep(12);
                      setActionFeedback(
                        `Simulated +12h elapsed: ${res.remindedCount} reminder(s), ${res.escalatedCount} escalation(s) triggered.`
                      );
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#7f1d1d] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#641414]"
                  >
                    <Clock className="h-3.5 w-3.5" />
                    <span>
                      {lang === 'kn'
                        ? '+12 ಗಂಟೆ ಸಮಯ ಪರೀಕ್ಷಿಸಿ (ಏರಿಕೆ ಪ್ರಚೋದಿಸಿ)'
                        : 'Simulate +12h Elapsed (Test Escalation)'}
                    </span>
                  </button>
                )}

                {activeOfficer.role === 'commissioner' && (
                  <button
                    type="button"
                    onClick={async () => {
                      await onResetDemoData();
                      setActionFeedback('Reset prototype records back to clean Raichur demo seed.');
                    }}
                    className="rounded-xl border border-[#cfc3aa] bg-[#faf6ee] px-3 py-2 text-xs font-semibold text-[#17211d] hover:bg-[#f2ead9]"
                  >
                    Reset Demo Data
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
              {([0, 1, 2, 3] as const).map((lvl) => (
                <div
                  key={lvl}
                  className="rounded-xl border border-[#e2d8c5] bg-white/55 p-3 text-xs"
                >
                  <p className="font-bold text-[#7f1d1d]">
                    {lang === 'kn' ? ESCALATION_LABELS[lvl].kn : ESCALATION_LABELS[lvl].en}
                  </p>
                  <p className="mt-1 text-[#4b5a53]">
                    {lvl === 0
                      ? 'Initial ward routing target'
                      : lvl === 1
                      ? 'Triggered on first missed ack/resolution SLA'
                      : lvl === 2
                      ? 'Triggered if Supervisor SLA misses'
                      : 'Highest municipal executive escalation'}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* SLA Rule Matrix Table */}
          <div className="rounded-2xl border border-white/75 bg-white/65 p-5 shadow-sm backdrop-blur-[2px] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-extrabold text-[#0f5132]">
                  {lang === 'kn'
                    ? 'ಸೇವೆ ಮತ್ತು ಆದ್ಯತೆ ಆಧಾರಿತ ಗಡುವು (ಗಂಟೆಗಳಲ್ಲಿ)'
                    : 'Configurable Response & Resolution Deadlines (Hours)'}
                </h3>
                {!canConfigSla && (
                  <p className="mt-0.5 text-xs text-red-700">
                    Read-only for your role. Switch to Department Head or Commissioner to edit SLA rules.
                  </p>
                )}
              </div>
              {canConfigSla && (
                <button
                  type="button"
                  onClick={async () => {
                    await onUpdateSlaRules(draftSlaRules);
                    setActionFeedback('Updated SLA deadline rules saved to unified civic store.');
                  }}
                  className="rounded-xl bg-[#0f5132] px-4 py-2 text-xs font-bold text-white hover:bg-[#0a3822]"
                >
                  {lang === 'kn' ? 'SLA ನಿಯಮ ಉಳಿಸಿ' : 'Save SLA Rules'}
                </button>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#d9ceb8] bg-white/65 text-[#17211d]">
                    <th className="p-2.5 font-bold">Service Category</th>
                    <th className="p-2.5 font-bold">Priority</th>
                    <th className="p-2.5 font-bold">Response SLA (hrs)</th>
                    <th className="p-2.5 font-bold">Resolution SLA (hrs)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#efe7d6]">
                  {draftSlaRules.map((rule, idx) => (
                    <tr key={`${rule.category}-${rule.priority}`} className="hover:bg-[#faf6ee]/50">
                      <td className="p-2.5 font-semibold text-[#17211d]">
                        {getServiceMeta(rule.category as ServiceCategoryId).nameEn}
                      </td>
                      <td className="p-2.5">
                        <PriorityBadge priority={rule.priority} lang={lang} />
                      </td>
                      <td className="p-2.5">
                        <input
                          type="number"
                          min={1}
                          max={168}
                          disabled={!canConfigSla}
                          value={rule.responseHours}
                          onChange={(e) => {
                            const val = Math.max(1, Number(e.target.value) || 1);
                            setDraftSlaRules((prev) =>
                              prev.map((r, i) => (i === idx ? { ...r, responseHours: val } : r))
                            );
                          }}
                          className="w-20 rounded border border-[#cfc3aa] px-2 py-1 font-mono disabled:bg-slate-100"
                        />
                      </td>
                      <td className="p-2.5">
                        <input
                          type="number"
                          min={2}
                          max={720}
                          disabled={!canConfigSla}
                          value={rule.resolutionHours}
                          onChange={(e) => {
                            const val = Math.max(2, Number(e.target.value) || 2);
                            setDraftSlaRules((prev) =>
                              prev.map((r, i) => (i === idx ? { ...r, resolutionHours: val } : r))
                            );
                          }}
                          className="w-20 rounded border border-[#cfc3aa] px-2 py-1 font-mono disabled:bg-slate-100"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 4: REGISTERED STAFF ROSTER & ACCOUNT STATUS */}
      {subTab === 'staff' && (
        <div className="rounded-2xl border border-white/75 bg-white/65 p-5 shadow-sm backdrop-blur-[2px] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-extrabold text-[#0f5132]">
                {lang === 'kn'
                  ? 'ನೋಂದಾಯಿತ ಅಧಿಕಾರಿಗಳು ಮತ್ತು ಸಿಬ್ಬಂದಿ ಪಟ್ಟಿ'
                  : 'Municipal Officer Roster & Registered Accounts'}
              </h3>
              <p className="text-xs text-[#4b5a53]">
                {lang === 'kn'
                  ? 'ಹೊಸದಾಗಿ ನೋಂದಾಯಿಸಿದ ಅಧಿಕಾರಿಗಳು ಸ್ವಯಂ-ಹಂಚಿಕೆ ಮತ್ತು ಮರುನಿಯೋಜನೆಯಲ್ಲಿ ತಕ್ಷಣ ಕಾಣಿಸಿಕೊಳ್ಳುತ್ತಾರೆ.'
                  : 'Includes seeded municipal staff and newly registered officers. Commissioners can suspend or reactivate accounts.'}
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#d9ceb8] bg-[#faf6ee] text-[#17211d]">
                  <th className="p-2.5 font-bold">Badge ID</th>
                  <th className="p-2.5 font-bold">Name &amp; Designation</th>
                  <th className="p-2.5 font-bold">Role</th>
                  <th className="p-2.5 font-bold">Department</th>
                  <th className="p-2.5 font-bold">Contact</th>
                  <th className="p-2.5 font-bold">Status</th>
                  {activeOfficer.role === 'commissioner' && <th className="p-2.5 font-bold">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#efe7d6]">
                {officers.map((off) => {
                  const isSuspended = off.accountStatus === 'suspended';
                  const isSelf = off.id === activeOfficer.id;
                  return (
                    <tr key={off.id} className="hover:bg-[#faf6ee]/60">
                      <td className="p-2.5 font-mono font-bold text-[#0f5132]">{off.badgeId}</td>
                      <td className="p-2.5">
                        <p className="font-bold text-[#17211d]">
                          {off.name}{' '}
                          {!off.isSeeded && (
                            <span className="ml-1 rounded bg-sky-100 px-1.5 py-0.5 text-[10px] font-bold text-sky-900">
                              Registered
                            </span>
                          )}
                        </p>
                        <p className="text-[11px] text-[#4b5a53]">{off.designationEn}</p>
                      </td>
                      <td className="p-2.5">
                        <RoleBadge role={off.role} lang={lang} />
                      </td>
                      <td className="p-2.5 text-[#3f4f47]">
                        {off.departmentId === 'all'
                          ? 'All Departments'
                          : getDepartmentById(off.departmentId).nameEn}
                      </td>
                      <td className="p-2.5 font-mono text-[11px] text-[#4b5a53]">
                        <div>{off.phone}</div>
                        {off.email && <div>{off.email}</div>}
                      </td>
                      <td className="p-2.5">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                            isSuspended
                              ? 'bg-red-100 text-red-900'
                              : 'bg-emerald-100 text-emerald-900'
                          }`}
                        >
                          {isSuspended ? 'Suspended' : 'Active'}
                        </span>
                      </td>
                      {activeOfficer.role === 'commissioner' && (
                        <td className="p-2.5">
                          {isSelf ? (
                            <span className="text-[11px] text-[#5e6d65]">Current user</span>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                onToggleOfficerStatus(off.id, isSuspended ? 'active' : 'suspended')
                              }
                              className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                                isSuspended
                                  ? 'bg-[#0f5132] text-white hover:bg-[#0a3822]'
                                  : 'border border-red-300 bg-white text-red-800 hover:bg-red-50'
                              }`}
                            >
                              {isSuspended ? 'Reactivate' : 'Suspend'}
                            </button>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
