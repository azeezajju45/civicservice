import { NotificationEvent } from '../types/civic';

export interface GatewayStatusResponse {
  available: boolean;
  smsConfigured: boolean;
  whatsappConfigured: boolean;
  smsProvider: string | null;
  whatsappProvider: string | null;
}

interface DispatchApiResultItem {
  id: string;
  channel: 'SMS' | 'WhatsApp';
  status: 'gateway_sent' | 'gateway_failed' | 'not_configured';
  providerName?: string;
  providerMessageId?: string;
  error?: string;
}

export function formatDigitsForWhatsApp(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, '');
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 12 && digits.startsWith('91')) return digits;
  return digits;
}

export function buildWhatsAppShareUrl(phone: string, message: string): string {
  const digits = formatDigitsForWhatsApp(phone);
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function buildSmsShareUrl(phone: string, message: string): string {
  const digits = formatDigitsForWhatsApp(phone);
  return `sms:+${digits}?body=${encodeURIComponent(message)}`;
}

export async function checkServerGatewayStatus(): Promise<GatewayStatusResponse> {
  if (typeof window === 'undefined' || typeof fetch !== 'function') {
    return {
      available: false,
      smsConfigured: false,
      whatsappConfigured: false,
      smsProvider: null,
      whatsappProvider: null,
    };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const res = await fetch('/api/notify', {
      method: 'GET',
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!res.ok) {
      return {
        available: false,
        smsConfigured: false,
        whatsappConfigured: false,
        smsProvider: null,
        whatsappProvider: null,
      };
    }

    const data = (await res.json()) as Partial<GatewayStatusResponse>;
    return {
      available: true,
      smsConfigured: Boolean(data.smsConfigured),
      whatsappConfigured: Boolean(data.whatsappConfigured),
      smsProvider: data.smsProvider ?? null,
      whatsappProvider: data.whatsappProvider ?? null,
    };
  } catch {
    return {
      available: false,
      smsConfigured: false,
      whatsappConfigured: false,
      smsProvider: null,
      whatsappProvider: null,
    };
  }
}

/**
 * Attempts real SMS & WhatsApp dispatch through the server-side /api/notify Vercel Function.
 * When running locally without /api/notify or without Vercel env vars, falls back honestly
 * to prototype_simulated_log without ever claiming carrier delivery succeeded.
 */
export async function dispatchNotificationsViaGateway(
  notifications: NotificationEvent[]
): Promise<NotificationEvent[]> {
  const consented = notifications.filter((n) => n.consentGranted);
  if (
    consented.length === 0 ||
    typeof window === 'undefined' ||
    typeof fetch !== 'function'
  ) {
    return notifications;
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch('/api/notify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        notifications: consented.map((n) => ({
          id: n.id,
          channel: n.channel,
          recipientPhone: n.recipientPhone,
          message: n.messageEn,
          trackingNumber: n.trackingNumber,
          statusLabel: n.complaintStatus,
        })),
      }),
    });
    clearTimeout(timer);

    if (!res.ok) {
      return notifications;
    }

    const data = (await res.json()) as { results?: DispatchApiResultItem[] };
    if (!Array.isArray(data.results)) {
      return notifications;
    }

    const byId = new Map(data.results.map((r) => [r.id, r]));
    return notifications.map((n) => {
      const result = byId.get(n.id);
      if (!result) return n;

      if (result.status === 'gateway_sent') {
        return {
          ...n,
          deliveryStatus: 'gateway_sent',
          providerMode: 'server_proxy_configured',
          providerName: result.providerName,
          providerMessageId: result.providerMessageId,
          failureReason: undefined,
        };
      }

      if (result.status === 'gateway_failed') {
        return {
          ...n,
          deliveryStatus: 'gateway_failed',
          providerMode: 'server_proxy_configured',
          providerName: result.providerName,
          failureReason: result.error || 'Carrier gateway rejected request',
        };
      }

      // not_configured: keep honest simulated log and record server explanation
      return {
        ...n,
        deliveryStatus: 'simulated_sent',
        providerMode: 'prototype_simulated_log',
        failureReason: result.error,
      };
    });
  } catch {
    return notifications;
  }
}
