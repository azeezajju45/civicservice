/**
 * Vercel Serverless Function for dispatching real SMS and WhatsApp Business notifications.
 * Credentials are read strictly from server-side Vercel Environment Variables and never exposed to browsers.
 */

interface IncomingNotificationItem {
  id: string;
  channel: 'SMS' | 'WhatsApp';
  recipientPhone: string;
  message: string;
  trackingNumber?: string;
  statusLabel?: string;
}

interface DispatchResultItem {
  id: string;
  channel: 'SMS' | 'WhatsApp';
  status: 'gateway_sent' | 'gateway_failed' | 'not_configured';
  providerName?: string;
  providerMessageId?: string;
  error?: string;
}

function getServerEnv(): Record<string, string | undefined> {
  const g = globalThis as unknown as {
    process?: { env?: Record<string, string | undefined> };
  };
  return g.process?.env ?? {};
}

function toE164IndianPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 12 && digits.startsWith('91')) return `+${digits}`;
  if (raw.trim().startsWith('+')) return `+${digits}`;
  return `+${digits}`;
}

function detectGatewayConfig(env: Record<string, string | undefined>) {
  const hasTwilioCore = Boolean(env.TWILIO_ACCOUNT_SID && env.TWILIO_AUTH_TOKEN);
  const smsProvider =
    hasTwilioCore && env.TWILIO_FROM_NUMBER
      ? 'twilio_sms'
      : env.SMS_WEBHOOK_URL
      ? 'custom_sms_webhook'
      : null;

  const whatsappProvider =
    env.WHATSAPP_ACCESS_TOKEN && env.WHATSAPP_PHONE_NUMBER_ID
      ? 'meta_whatsapp_cloud'
      : hasTwilioCore && env.TWILIO_WHATSAPP_FROM
      ? 'twilio_whatsapp'
      : env.WHATSAPP_WEBHOOK_URL
      ? 'custom_whatsapp_webhook'
      : null;

  return {
    smsConfigured: Boolean(smsProvider),
    whatsappConfigured: Boolean(whatsappProvider),
    smsProvider,
    whatsappProvider,
  };
}

async function sendViaTwilio(params: {
  sid: string;
  token: string;
  from: string;
  to: string;
  body: string;
}): Promise<{ ok: boolean; id?: string; error?: string }> {
  const form = new URLSearchParams({
    From: params.from,
    To: params.to,
    Body: params.body,
  });
  const auth = btoa(`${params.sid}:${params.token}`);
  const res = await fetch(
    `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(params.sid)}/Messages.json`,
    {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: form.toString(),
    }
  );
  const data = (await res.json().catch(() => ({}))) as { sid?: string; message?: string };
  if (!res.ok) {
    return { ok: false, error: data.message ?? `Twilio HTTP ${res.status}` };
  }
  return { ok: true, id: data.sid };
}

async function sendViaMetaWhatsApp(params: {
  accessToken: string;
  phoneNumberId: string;
  toDigits: string;
  message: string;
  templateName?: string;
  templateLang?: string;
}): Promise<{ ok: boolean; id?: string; error?: string }> {
  const payload = params.templateName
    ? {
        messaging_product: 'whatsapp',
        to: params.toDigits,
        type: 'template',
        template: {
          name: params.templateName,
          language: { code: params.templateLang || 'en' },
          components: [
            {
              type: 'body',
              parameters: [{ type: 'text', text: params.message.slice(0, 1024) }],
            },
          ],
        },
      }
    : {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: params.toDigits,
        type: 'text',
        text: { preview_url: true, body: params.message },
      };

  const res = await fetch(
    `https://graph.facebook.com/v21.0/${encodeURIComponent(params.phoneNumberId)}/messages`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${params.accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    }
  );
  const data = (await res.json().catch(() => ({}))) as {
    messages?: Array<{ id?: string }>;
    error?: { message?: string };
  };
  if (!res.ok) {
    return { ok: false, error: data.error?.message ?? `WhatsApp Cloud API HTTP ${res.status}` };
  }
  return { ok: true, id: data.messages?.[0]?.id };
}

async function sendViaWebhook(params: {
  url: string;
  bearerToken?: string;
  payload: Record<string, unknown>;
}): Promise<{ ok: boolean; id?: string; error?: string }> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (params.bearerToken) {
    headers.Authorization = `Bearer ${params.bearerToken}`;
  }
  const res = await fetch(params.url, {
    method: 'POST',
    headers,
    body: JSON.stringify(params.payload),
  });
  const data = (await res.json().catch(() => ({}))) as { id?: string; messageId?: string; error?: string };
  if (!res.ok) {
    return { ok: false, error: data.error ?? `Webhook HTTP ${res.status}` };
  }
  return { ok: true, id: data.id ?? data.messageId };
}

export async function GET(): Promise<Response> {
  const env = getServerEnv();
  const status = detectGatewayConfig(env);
  return Response.json(status, { status: 200 });
}

export async function POST(request: Request): Promise<Response> {
  const env = getServerEnv();
  const config = detectGatewayConfig(env);

  let body: { notifications?: IncomingNotificationItem[] } = {};
  try {
    body = (await request.json()) as { notifications?: IncomingNotificationItem[] };
  } catch (err) {
    console.error('Invalid JSON in /api/notify:', err);
    return Response.json({ error: 'Invalid JSON request body' }, { status: 400 });
  }

  const items = Array.isArray(body.notifications) ? body.notifications : [];
  const results: DispatchResultItem[] = [];

  for (const item of items) {
    const e164 = toE164IndianPhone(item.recipientPhone);

    try {
      if (item.channel === 'SMS') {
        if (!config.smsConfigured) {
          results.push({
            id: item.id,
            channel: 'SMS',
            status: 'not_configured',
            error: 'SMS provider environment variables not set on server.',
          });
          continue;
        }

        if (config.smsProvider === 'twilio_sms') {
          const out = await sendViaTwilio({
            sid: env.TWILIO_ACCOUNT_SID!,
            token: env.TWILIO_AUTH_TOKEN!,
            from: env.TWILIO_FROM_NUMBER!,
            to: e164,
            body: item.message,
          });
          results.push({
            id: item.id,
            channel: 'SMS',
            status: out.ok ? 'gateway_sent' : 'gateway_failed',
            providerName: 'twilio_sms',
            providerMessageId: out.id,
            error: out.error,
          });
        } else {
          const out = await sendViaWebhook({
            url: env.SMS_WEBHOOK_URL!,
            bearerToken: env.SMS_WEBHOOK_BEARER_TOKEN,
            payload: {
              channel: 'SMS',
              to: e164,
              message: item.message,
              trackingNumber: item.trackingNumber,
              statusLabel: item.statusLabel,
            },
          });
          results.push({
            id: item.id,
            channel: 'SMS',
            status: out.ok ? 'gateway_sent' : 'gateway_failed',
            providerName: 'custom_sms_webhook',
            providerMessageId: out.id,
            error: out.error,
          });
        }
      } else {
        // WhatsApp
        if (!config.whatsappConfigured) {
          results.push({
            id: item.id,
            channel: 'WhatsApp',
            status: 'not_configured',
            error: 'WhatsApp provider environment variables not set on server.',
          });
          continue;
        }

        if (config.whatsappProvider === 'meta_whatsapp_cloud') {
          const out = await sendViaMetaWhatsApp({
            accessToken: env.WHATSAPP_ACCESS_TOKEN!,
            phoneNumberId: env.WHATSAPP_PHONE_NUMBER_ID!,
            toDigits: e164.replace(/^\+/, ''),
            message: item.message,
            templateName: env.WHATSAPP_TEMPLATE_NAME,
            templateLang: env.WHATSAPP_TEMPLATE_LANG,
          });
          results.push({
            id: item.id,
            channel: 'WhatsApp',
            status: out.ok ? 'gateway_sent' : 'gateway_failed',
            providerName: 'meta_whatsapp_cloud',
            providerMessageId: out.id,
            error: out.error,
          });
        } else if (config.whatsappProvider === 'twilio_whatsapp') {
          const fromWa = env.TWILIO_WHATSAPP_FROM!.startsWith('whatsapp:')
            ? env.TWILIO_WHATSAPP_FROM!
            : `whatsapp:${env.TWILIO_WHATSAPP_FROM!}`;
          const out = await sendViaTwilio({
            sid: env.TWILIO_ACCOUNT_SID!,
            token: env.TWILIO_AUTH_TOKEN!,
            from: fromWa,
            to: `whatsapp:${e164}`,
            body: item.message,
          });
          results.push({
            id: item.id,
            channel: 'WhatsApp',
            status: out.ok ? 'gateway_sent' : 'gateway_failed',
            providerName: 'twilio_whatsapp',
            providerMessageId: out.id,
            error: out.error,
          });
        } else {
          const out = await sendViaWebhook({
            url: env.WHATSAPP_WEBHOOK_URL!,
            bearerToken: env.WHATSAPP_WEBHOOK_BEARER_TOKEN,
            payload: {
              channel: 'WhatsApp',
              to: e164,
              message: item.message,
              trackingNumber: item.trackingNumber,
              statusLabel: item.statusLabel,
            },
          });
          results.push({
            id: item.id,
            channel: 'WhatsApp',
            status: out.ok ? 'gateway_sent' : 'gateway_failed',
            providerName: 'custom_whatsapp_webhook',
            providerMessageId: out.id,
            error: out.error,
          });
        }
      }
    } catch (err) {
      console.error(`Error dispatching ${item.channel} notification ${item.id}:`, err);
      results.push({
        id: item.id,
        channel: item.channel,
        status: 'gateway_failed',
        error: err instanceof Error ? err.message : 'Unexpected server dispatch error',
      });
    }
  }

  return Response.json({ config, results }, { status: 200 });
}
