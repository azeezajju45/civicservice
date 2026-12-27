import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SLA_RULES,
  OFFICERS,
  RAICHUR_WARDS,
  SERVICE_CATEGORIES,
  findNearestWard,
  getOfficerById,
  routeComplaintToDepartmentAndOfficer,
} from '../data/raichurCatalog';
import { createSeedDatabaseState } from '../data/seedData';
import { analyzePhotoCoordinates, processUploadedPhoto } from '../utils/exifGps';
import { createGeotaggedSampleJpegFile } from '../utils/sampleExifGenerator';
import {
  addInternalStaffNote,
  canOfficerPerform,
  createComplaintSubmission,
  evaluateSlaAndEscalations,
  filterComplaintsForRole,
  submitCitizenFeedback,
  toPublicComplaintSummary,
  transitionComplaintStatus,
  verifyCitizenTrackingMatch,
} from '../utils/workflowEngine';
import {
  civicStore,
  getSavedCitizenSessionId,
  getSavedOfficerSessionId,
  saveCitizenSessionId,
  saveOfficerSessionId,
} from '../store/civicStore';
import {
  buildSmsShareUrl,
  buildWhatsAppShareUrl,
  dispatchNotificationsViaGateway,
} from '../utils/notificationDispatcher';
import { GET as notifyGet, POST as notifyPost } from '../../api/notify';

describe('Raichur City Civic Services Workflow & EXIF Engine', () => {
  it('extracts embedded EXIF GPS from original JPEG before compression and flags conflicting multi-photo GPS', async () => {
    const fileA = await createGeotaggedSampleJpegFile({
      fileName: 'azad-nagar.jpg',
      lat: 16.2105,
      lng: 77.3595,
      label: 'Azad Nagar Leak',
    });
    const fileB = await createGeotaggedSampleJpegFile({
      fileName: 'station-road.jpg',
      lat: 16.2042,
      lng: 77.3552,
      label: 'Station Road Crater',
    });

    const attA = await processUploadedPhoto(fileA);
    expect(attA.exifReadBeforeCompression).toBe(true);
    expect(attA.exifGps).not.toBeNull();
    expect(attA.exifGps!.lat).toBeCloseTo(16.2105, 3);
    expect(attA.exifGps!.lng).toBeCloseTo(77.3595, 3);

    const singleAnalysis = analyzePhotoCoordinates([attA]);
    expect(singleAnalysis.status).toBe('single_or_consistent');

    const attB = await processUploadedPhoto(fileB);
    expect(attB.exifGps).not.toBeNull();

    const conflictAnalysis = analyzePhotoCoordinates([attA, attB]);
    expect(conflictAnalysis.status).toBe('conflict');
    if (conflictAnalysis.status === 'conflict') {
      expect(conflictAnalysis.maxSpreadMeters).toBeGreaterThan(500);
      expect(conflictAnalysis.candidates).toHaveLength(2);
    }
  });

  it('routes all 9 service categories and emits SMS + WhatsApp notifications at every step', () => {
    expect(RAICHUR_WARDS).toHaveLength(35);
    expect(SERVICE_CATEGORIES).toHaveLength(9);
    for (const ward of RAICHUR_WARDS) {
      expect(findNearestWard(ward.centerLat, ward.centerLng).id).toBe(ward.id);
    }
    expect(findNearestWard(16.1921, 77.339).id).toBe('ward-18'); // Raichur Railway Station
    expect(findNearestWard(16.1991, 77.3491).id).toBe('ward-19'); // Raichur Fort
    expect(findNearestWard(16.2313, 77.3606).id).toBe('ward-05'); // RIMS Medical Campus
    expect(findNearestWard(16.2515, 77.362).id).toBe('ward-35'); // Yeramarus Campus
    for (const cat of SERVICE_CATEGORIES) {
      for (const ward of RAICHUR_WARDS) {
        const routed = routeComplaintToDepartmentAndOfficer(cat.id, ward.id);
        expect(routed.department.id).toBe(cat.departmentId);
        expect(routed.officer.role).toBe('service_officer');
        expect(routed.officer.assignedWardIds).toContain(ward.id);
      }
    }

    const seed = createSeedDatabaseState();
    const { complaint, notifications } = createComplaintSubmission(
      {
        serviceCategory: 'streetlights',
        title: 'Dark junction at Gunj circle',
        description: 'Three pole lights out since two nights.',
        wardId: 'ward-15',
        nearbyLandmark: 'APMC Gunj Circle',
        location: {
          lat: 16.2085,
          lng: 77.3672,
          source: 'photo_exif',
          confirmedByCitizen: true,
        },
        photos: [],
        citizen: {
          name: 'Suresh Patil',
          phone: '9845099887',
          smsConsent: true,
          whatsappConsent: false,
        },
      },
      seed.complaints,
      DEFAULT_SLA_RULES
    );

    expect(complaint.status).toBe('Assigned');
    // Receipt (SMS+WA) + Assigned (SMS+WA) = 4 notifications
    expect(notifications).toHaveLength(4);
    const smsNotifs = notifications.filter((n) => n.channel === 'SMS');
    const waNotifs = notifications.filter((n) => n.channel === 'WhatsApp');
    expect(smsNotifs.every((n) => n.deliveryStatus === 'simulated_sent')).toBe(true);
    expect(waNotifs.every((n) => n.deliveryStatus === 'consent_withheld')).toBe(true);

    // Transition Assigned -> Acknowledged -> In Progress -> Resolved
    const officer = getOfficerById(complaint.assignedOfficerId);
    const ack = transitionComplaintStatus({
      complaint,
      nextStatus: 'Acknowledged',
      actor: officer,
    });
    expect(ack.notifications.map((n) => n.channel).sort()).toEqual(['SMS', 'WhatsApp']);

    const inProg = transitionComplaintStatus({
      complaint: ack.complaint,
      nextStatus: 'In Progress',
      actor: officer,
      note: 'Technician dispatched',
    });
    expect(inProg.notifications).toHaveLength(2);

    const resolved = transitionComplaintStatus({
      complaint: inProg.complaint,
      nextStatus: 'Resolved',
      actor: officer,
      note: 'Bulbs replaced',
    });
    expect(resolved.complaint.status).toBe('Resolved');
    expect(resolved.notifications).toHaveLength(2);

    // Citizen reopens -> increments reopenCount & escalates
    const reopened = submitCitizenFeedback({
      complaint: resolved.complaint,
      confirmedFixed: false,
      comment: 'Still flickering after 9 PM',
      slaRules: DEFAULT_SLA_RULES,
    });
    expect(reopened.complaint.status).toBe('Reopened');
    expect(reopened.complaint.reopenCount).toBe(1);
    expect(reopened.complaint.escalationLevel).toBe(1);
    expect(reopened.notifications).toHaveLength(2);

    // Officer resolves again -> Citizen confirms -> Closed
    const reResolved = transitionComplaintStatus({
      complaint: reopened.complaint,
      nextStatus: 'Resolved',
      actor: officer,
    });
    const closed = submitCitizenFeedback({
      complaint: reResolved.complaint,
      confirmedFixed: true,
      rating: 5,
      comment: 'Working reliably now',
      slaRules: DEFAULT_SLA_RULES,
    });
    expect(closed.complaint.status).toBe('Closed');
    expect(closed.notifications).toHaveLength(2);
  });

  it('escalates overdue complaints through Officer -> Supervisor -> Dept Head -> Commissioner', () => {
    const seed = createSeedDatabaseState();
    const { complaint } = createComplaintSubmission(
      {
        serviceCategory: 'water',
        title: 'Supply main burst',
        description: 'Heavy leakage on main road.',
        wardId: 'ward-12',
        nearbyLandmark: 'Azad Nagar Chowk',
        location: { lat: 16.2102, lng: 77.3592, source: 'manual_pin', confirmedByCitizen: true },
        photos: [],
        citizen: { name: 'Asha', phone: '9880011223', smsConsent: true, whatsappConsent: true },
        priority: 'Critical',
      },
      seed.complaints,
      DEFAULT_SLA_RULES,
      '2026-12-27T01:00:00.000Z'
    );

    expect(complaint.escalationLevel).toBe(0);

    // Sweep 1: +5h -> Level 1 Supervisor
    const s1 = evaluateSlaAndEscalations({
      complaints: [complaint],
      slaRules: DEFAULT_SLA_RULES,
      nowIso: '2026-12-27T06:00:00.000Z',
    });
    expect(s1.escalatedCount).toBe(1);
    expect(s1.complaints[0].escalationLevel).toBe(1);
    expect(s1.newNotifications.some((n) => n.workflowStep === 'reminder')).toBe(true);
    expect(s1.newNotifications.some((n) => n.workflowStep === 'escalated')).toBe(true);

    // Sweep 2: +15h -> Level 2 Department Head
    const s2 = evaluateSlaAndEscalations({
      complaints: s1.complaints,
      slaRules: DEFAULT_SLA_RULES,
      nowIso: '2026-12-27T21:00:00.000Z',
    });
    expect(s2.complaints[0].escalationLevel).toBe(2);

    // Sweep 3: +30h -> Level 3 Commissioner
    const s3 = evaluateSlaAndEscalations({
      complaints: s2.complaints,
      slaRules: DEFAULT_SLA_RULES,
      nowIso: '2026-12-29T03:00:00.000Z',
    });
    expect(s3.complaints[0].escalationLevel).toBe(3);
  });

  it('keeps internal staff notes and private citizen phone out of public summaries and enforces RBAC', () => {
    const seed = createSeedDatabaseState();
    const target = seed.complaints[0];
    const supervisor = OFFICERS.find((o) => o.role === 'supervisor')!;
    const serviceOff = OFFICERS.find((o) => o.role === 'service_officer')!;
    const commissioner = OFFICERS.find((o) => o.role === 'commissioner')!;

    const withNote = addInternalStaffNote({
      complaint: target,
      actor: supervisor,
      noteText: 'CONFIDENTIAL: Internal vendor penalty warning',
    });

    const pub = toPublicComplaintSummary(withNote);
    const serialized = JSON.stringify(pub);
    expect(serialized).not.toContain('CONFIDENTIAL');
    expect(serialized).not.toContain(target.citizen.phone);
    expect(pub.publicTimeline.every((e) => e.isPublic && e.type !== 'internal_note')).toBe(true);

    // RBAC checks
    expect(canOfficerPerform(serviceOff.role, 'configure_sla')).toBe(false);
    expect(canOfficerPerform(serviceOff.role, 'reassign')).toBe(false);
    expect(canOfficerPerform(supervisor.role, 'reassign')).toBe(true);
    expect(canOfficerPerform(commissioner.role, 'configure_sla')).toBe(true);
    expect(filterComplaintsForRole(seed.complaints, commissioner)).toHaveLength(
      seed.complaints.length
    );

    // Rejection requires reason
    expect(() =>
      transitionComplaintStatus({
        complaint: target,
        nextStatus: 'Rejected',
        actor: supervisor,
        rejectionReason: '   ',
      })
    ).toThrow();

    // Tracking verification requires matching tracking number + 10-digit phone
    expect(verifyCitizenTrackingMatch(seed.complaints, target.trackingNumber, '0000000000')).toBeNull();
    expect(
      verifyCitizenTrackingMatch(seed.complaints, target.trackingNumber, '9845011223')?.id
    ).toBe(target.id);
  });

  it('persists citizen submissions, officer updates, reassignments, and SLA sweeps in unified civicStore', async () => {
    const initial = await civicStore.resetToDemoSeed();
    const initialCount = initial.complaints.length;

    const { complaint, notifications } = await civicStore.submitCitizenReport({
      serviceCategory: 'drainage',
      title: 'Stormwater drain choked near Basaveshwara Circle',
      description: 'Water pooling onto sidewalk after evening showers.',
      wardId: 'ward-22',
      nearbyLandmark: 'Basaveshwara Circle',
      location: { lat: 16.1995, lng: 77.3495, source: 'device_gps', confirmedByCitizen: true },
      photos: [],
      citizen: {
        name: 'Veeresh Kumar',
        phone: '9916022334',
        smsConsent: true,
        whatsappConsent: true,
      },
      priority: 'High',
    });

    expect(notifications).toHaveLength(4);
    const afterSubmit = civicStore.getSnapshot();
    expect(afterSubmit.complaints).toHaveLength(initialCount + 1);

    const sup = OFFICERS.find((o) => o.role === 'supervisor' && o.departmentId === 'dept-engineering')!;
    const otherEng = OFFICERS.find((o) => o.id === 'off-eng-1')!;
    await civicStore.reassignReport({
      complaintId: complaint.id,
      targetOfficer: otherEng,
      actor: sup,
      reason: 'Zone A backup crew nearer to site',
    });

    await civicStore.updateComplaintStatus({
      complaintId: complaint.id,
      nextStatus: 'Acknowledged',
      actor: otherEng,
    });
    await civicStore.updateComplaintStatus({
      complaintId: complaint.id,
      nextStatus: 'Resolved',
      actor: otherEng,
      note: 'Culvert desilted and grating cleared',
    });

    const closed = await civicStore.submitFeedback({
      complaintId: complaint.id,
      confirmedFixed: true,
      rating: 5,
      comment: 'Drain flowing smoothly now',
    });
    expect(closed.status).toBe('Closed');
    expect(civicStore.getSnapshot().notifications.length).toBeGreaterThan(initial.notifications.length);
  });

  it('supports citizen registration/login and officer registration/login/suspension in unified civicStore', async () => {
    await civicStore.resetToDemoSeed();
    saveCitizenSessionId(null);
    saveOfficerSessionId(null);

    // 1) Citizen registration & login (registration alone does not open a session)
    const registeredCitizen = await civicStore.registerCitizen({
      fullName: 'Geetha Sharma',
      phone: '9886012345',
      wardId: 'ward-04',
      email: 'geetha@raichur.in',
      defaultSmsConsent: true,
      defaultWhatsappConsent: false,
      password: 'MyPassword1',
    });
    expect(registeredCitizen.passwordHash).not.toBe('MyPassword1');
    expect(getSavedCitizenSessionId()).toBeNull();

    // Duplicate citizen phone rejected
    await expect(
      civicStore.registerCitizen({
        fullName: 'Duplicate',
        phone: '+91 98860 12345',
        wardId: 'ward-04',
        defaultSmsConsent: true,
        defaultWhatsappConsent: true,
        password: 'MyPassword1',
      })
    ).rejects.toThrow();

    // Citizen login success & wrong password rejection
    const loggedInCit = await civicStore.loginCitizen({
      identifier: '9886012345',
      password: 'MyPassword1',
    });
    expect(loggedInCit.id).toBe(registeredCitizen.id);
    await expect(
      civicStore.loginCitizen({ identifier: '9886012345', password: 'WrongPassword' })
    ).rejects.toThrow();

    // 2) Officer registration & login
    const newOfficer = await civicStore.registerOfficer({
      name: 'Santosh Kulkarni',
      badgeId: 'RCR-SG-999',
      role: 'service_officer',
      departmentId: 'dept-traffic',
      assignedWardIds: ['ward-04'],
      designationEn: 'Ward 4 Signage Engineer',
      phone: '9448099988',
      email: 'santosh.sg@raichur.gov.in',
      password: 'StaffPass99',
    });
    expect(newOfficer.badgeId).toBe('RCR-SG-999');
    expect(newOfficer.passwordHash).not.toBe('StaffPass99');
    expect(getSavedOfficerSessionId()).toBeNull();

    // Login via badge ID and email
    const byBadge = await civicStore.loginOfficer({
      identifier: 'rcr-sg-999',
      password: 'StaffPass99',
    });
    expect(byBadge.id).toBe(newOfficer.id);

    const byEmail = await civicStore.loginOfficer({
      identifier: 'santosh.sg@raichur.gov.in',
      password: 'StaffPass99',
    });
    expect(byEmail.id).toBe(newOfficer.id);

    // Duplicate badge rejected
    await expect(
      civicStore.registerOfficer({
        name: 'Duplicate Badge',
        badgeId: 'RCR-SG-999',
        role: 'service_officer',
        departmentId: 'dept-traffic',
        assignedWardIds: ['ward-04'],
        designationEn: 'Engineer',
        phone: '9448099977',
        email: 'dup@raichur.gov.in',
        password: 'StaffPass99',
      })
    ).rejects.toThrow();

    // Suspend officer -> login rejected -> reactivate -> login succeeds
    await civicStore.setOfficerAccountStatus(newOfficer.id, 'suspended');
    await expect(
      civicStore.loginOfficer({ identifier: 'RCR-SG-999', password: 'StaffPass99' })
    ).rejects.toThrow();

    await civicStore.setOfficerAccountStatus(newOfficer.id, 'active');
    const reactivated = await civicStore.loginOfficer({
      identifier: 'RCR-SG-999',
      password: 'StaffPass99',
    });
    expect(reactivated.accountStatus).toBe('active');
  });

  it('dispatches SMS and WhatsApp progress updates and updates gateway delivery statuses when /api/notify is configured', async () => {
    const initial = await civicStore.resetToDemoSeed();
    // c2 (RCR-2026-1002) is already In Progress; officer sends a new progress update
    const inProgComplaint = initial.complaints.find((c) => c.trackingNumber === 'RCR-2026-1002')!;
    const engOfficer = getOfficerById(inProgComplaint.assignedOfficerId);

    const prevNotifCount = civicStore.getSnapshot().notifications.length;
    await civicStore.updateComplaintStatus({
      complaintId: inProgComplaint.id,
      nextStatus: 'In Progress',
      actor: engOfficer,
      note: 'Asphalt crew arrived on site',
    });

    const latestNotifs = civicStore.getSnapshot().notifications;
    expect(latestNotifs.length).toBe(prevNotifCount + 2);
    expect(latestNotifs[0].messageEn).toContain('Asphalt crew arrived on site');
    expect(latestNotifs[1].messageEn).toContain('Asphalt crew arrived on site');

    // Verify gateway dispatcher updates statuses when /api/notify responds
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({
          results: [
            {
              id: latestNotifs[0].id,
              channel: latestNotifs[0].channel,
              status: 'gateway_sent',
              providerName: 'twilio_sms',
              providerMessageId: 'SM-TEST-01',
            },
            {
              id: latestNotifs[1].id,
              channel: latestNotifs[1].channel,
              status: 'gateway_failed',
              providerName: 'meta_whatsapp_cloud',
              error: 'Invalid template',
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )) as typeof fetch;

    try {
      const dispatched = await dispatchNotificationsViaGateway(latestNotifs.slice(0, 2));
      expect(dispatched[0].deliveryStatus).toBe('gateway_sent');
      expect(dispatched[0].providerMessageId).toBe('SM-TEST-01');
      expect(dispatched[1].deliveryStatus).toBe('gateway_failed');
      expect(dispatched[1].failureReason).toBe('Invalid template');
    } finally {
      globalThis.fetch = originalFetch;
    }

    // Verify 1-tap WhatsApp & SMS share URLs and manual dispatch tracking
    const waUrl = buildWhatsAppShareUrl('+91 99001 44556', 'Work started');
    const smsUrl = buildSmsShareUrl('9900144556', 'Work started');
    expect(waUrl).toContain('https://wa.me/919900144556?text=');
    expect(smsUrl).toContain('sms:+919900144556?body=');

    await civicStore.updateNotificationStatus(latestNotifs[0].id, 'mark_manual_sent');
    const afterManual = civicStore.getSnapshot().notifications.find((n) => n.id === latestNotifs[0].id)!;
    expect(afterManual.deliveryStatus).toBe('manual_dispatched');
  });

  it('supports 1-key Fast2SMS and Textbelt SMS dispatch in api/notify', async () => {
    const procEnv = (
      globalThis as unknown as { process: { env: Record<string, string | undefined> } }
    ).process.env;
    const prevFast2Sms = procEnv.FAST2SMS_API_KEY;
    const prevTextbelt = procEnv.TEXTBELT_API_KEY;
    const prevTwilioSid = procEnv.TWILIO_ACCOUNT_SID;
    const prevTwilioToken = procEnv.TWILIO_AUTH_TOKEN;
    const prevTwilioMsgSid = procEnv.TWILIO_MESSAGING_SERVICE_SID;
    const originalFetch = globalThis.fetch;

    try {
      procEnv.FAST2SMS_API_KEY = 'demo-fast2sms-key';
      delete procEnv.TEXTBELT_API_KEY;

      const statusRes = await notifyGet();
      const statusJson = (await statusRes.json()) as {
        smsConfigured: boolean;
        smsProvider: string | null;
      };
      expect(statusJson.smsConfigured).toBe(true);
      expect(statusJson.smsProvider).toBe('fast2sms');

      globalThis.fetch = (async () =>
        new Response(JSON.stringify({ return: true, request_id: 'f2s-123' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })) as typeof fetch;

      const req = new Request('https://example.com/api/notify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          notifications: [
            {
              id: 'n-f2s',
              channel: 'SMS',
              recipientPhone: '+91 98450 11223',
              message: 'Test update',
            },
          ],
        }),
      });
      const res = await notifyPost(req);
      const body = (await res.json()) as {
        results: Array<{ status: string; providerName?: string; providerMessageId?: string }>;
      };
      expect(body.results[0].status).toBe('gateway_sent');
      expect(body.results[0].providerName).toBe('fast2sms');
      expect(body.results[0].providerMessageId).toBe('f2s-123');

      // Test Textbelt fallback when Fast2SMS is unset
      delete procEnv.FAST2SMS_API_KEY;
      procEnv.TEXTBELT_API_KEY = 'textbelt';
      globalThis.fetch = (async () =>
        new Response(JSON.stringify({ success: true, textId: 'tb-999' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })) as typeof fetch;

      const tbRes = await notifyPost(
        new Request('https://example.com/api/notify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            notifications: [
              { id: 'n-tb', channel: 'SMS', recipientPhone: '9845011223', message: 'Test TB' },
            ],
          }),
        })
      );
      const tbBody = (await tbRes.json()) as {
        results: Array<{ status: string; providerName?: string; providerMessageId?: string }>;
      };
      expect(tbBody.results[0].status).toBe('gateway_sent');
      expect(tbBody.results[0].providerName).toBe('textbelt');
      expect(tbBody.results[0].providerMessageId).toBe('tb-999');

      // Test Fast2SMS failure failing over automatically to Twilio Messaging Service when both configured
      procEnv.FAST2SMS_API_KEY = 'unfunded-f2s-key';
      delete procEnv.TEXTBELT_API_KEY;
      procEnv.TWILIO_ACCOUNT_SID = 'AC00000000000000000000000000000000';
      procEnv.TWILIO_AUTH_TOKEN = 'test-auth-token';
      procEnv.TWILIO_MESSAGING_SERVICE_SID = 'MG00000000000000000000000000000000';

      let callCount = 0;
      globalThis.fetch = (async (url: string | URL | Request) => {
        callCount++;
        const urlStr = String(url);
        if (urlStr.includes('fast2sms.com')) {
          return new Response(
            JSON.stringify({
              return: false,
              message: 'You need to complete one transaction of 100 INR or more before using API route.',
            }),
            { status: 400, headers: { 'Content-Type': 'application/json' } }
          );
        }
        return new Response(JSON.stringify({ sid: 'SM-FALLBACK-777' }), {
          status: 201,
          headers: { 'Content-Type': 'application/json' },
        });
      }) as typeof fetch;

      const foRes = await notifyPost(
        new Request('https://example.com/api/notify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            notifications: [
              { id: 'n-fo', channel: 'SMS', recipientPhone: '9845011223', message: 'Status — Updated' },
            ],
          }),
        })
      );
      const foBody = (await foRes.json()) as {
        results: Array<{ status: string; providerName?: string; providerMessageId?: string }>;
      };
      expect(callCount).toBe(2);
      expect(foBody.results[0].status).toBe('gateway_sent');
      expect(foBody.results[0].providerName).toBe('twilio_sms');
      expect(foBody.results[0].providerMessageId).toBe('SM-FALLBACK-777');
    } finally {
      globalThis.fetch = originalFetch;
      if (prevFast2Sms === undefined) delete procEnv.FAST2SMS_API_KEY;
      else procEnv.FAST2SMS_API_KEY = prevFast2Sms;
      if (prevTextbelt === undefined) delete procEnv.TEXTBELT_API_KEY;
      else procEnv.TEXTBELT_API_KEY = prevTextbelt;
      if (prevTwilioSid === undefined) delete procEnv.TWILIO_ACCOUNT_SID;
      else procEnv.TWILIO_ACCOUNT_SID = prevTwilioSid;
      if (prevTwilioToken === undefined) delete procEnv.TWILIO_AUTH_TOKEN;
      else procEnv.TWILIO_AUTH_TOKEN = prevTwilioToken;
      if (prevTwilioMsgSid === undefined) delete procEnv.TWILIO_MESSAGING_SERVICE_SID;
      else procEnv.TWILIO_MESSAGING_SERVICE_SID = prevTwilioMsgSid;
    }
  });
});
