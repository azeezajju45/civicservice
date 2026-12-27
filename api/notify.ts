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

function toLast10Digits(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

function detectGatewayConfig(env: Record<string, string | undefined>) {
  const hasTwilioCore = Boolean(env.TWILIO_ACCOUNT_SID && env.TWILIO_AUTH_TOKEN);
  const hasTwilioSmsSender = Boolean(env.TWILIO_FROM_NUMBER || env.TWILIO_MESSAGING_SERVICE_SID);
  const smsProvider = env.FAST2SMS_API_KEY
    ? 'fast2sms'
    : env.TEXTBELT_API_KEY
    ? 'textbelt'
    : hasTwilioCore && hasTwilioSmsSender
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
  from?: string;
  messagingServiceSid?: string;
  to: string;
  body: string;
}): Promise<{ ok: boolean; id?: string; error?: string }> {
  const formObj: Record<string, string> = {
    To: params.to,
    Body: params.body,
  };
  if (params.messagingServiceSid) {
    formObj.MessagingServiceSid = params.messagingServiceSid;
  } else if (params.from) {
    formObj.From = params.from;
  }
  const form = new URLSearchParams(formObj);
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

async function sendViaFast2Sms(params: {
  apiKey: string;
  to10Digits: string;
  message: string;
  route?: string;
}): Promise<{ ok: boolean; id?: string; error?: string }> {
  if (params.to10Digits.length !== 10) {
    return { ok: false, error: 'Recipient phone number must have 10 digits for Fast2SMS.' };
  }
  const cleanMessage = params.message.replace(/[\u2013\u2014]/g, '-').slice(0, 480);
  const res = await fetch('https://www.fast2sms.com/dev/bulkV2', {
    method: 'POST',
    headers: {
      authorization: params.apiKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      route: params.route || 'q',
      message: cleanMessage,
      language: 'english',
      flash: '0',
      numbers: params.to10Digits,
    }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    return?: boolean;
    request_id?: string;
    message?: string | string[];
  };
  if (!res.ok || data.return === false) {
    const errText = Array.isArray(data.message)
      ? data.message.join(', ')
      : data.message ?? `Fast2SMS HTTP ${res.status}`;
    return { ok: false, error: errText };
  }
  return { ok: true, id: data.request_id };
}

async function sendViaTextbelt(params: {
  apiKey: string;
  toE164: string;
  message: string;
}): Promise<{ ok: boolean; id?: string; error?: string }> {
  const form = new URLSearchParams({
    phone: params.toE164,
    message: params.message.slice(0, 480),
    key: params.apiKey,
  });
  const res = await fetch('https://textbelt.com/text', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form.toString(),
  });
  const data = (await res.json().catch(() => ({}))) as {
    success?: boolean;
    textId?: string;
    error?: string;
  };
  if (!res.ok || !data.success) {
    return { ok: false, error: data.error ?? `Textbelt HTTP ${res.status}` };
  }
  return { ok: true, id: data.textId };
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

        if (config.smsProvider === 'fast2sms') {
          let out = await sendViaFast2Sms({
            apiKey: env.FAST2SMS_API_KEY!,
            to10Digits: toLast10Digits(item.recipientPhone),
            message: item.message,
            route: env.FAST2SMS_ROUTE,
          });
          let usedProvider = 'fast2sms';

          // Optional automatic failover if Twilio is also configured
          if (
            !out.ok &&
            env.TWILIO_ACCOUNT_SID &&
            env.TWILIO_AUTH_TOKEN &&
            (env.TWILIO_FROM_NUMBER || env.TWILIO_MESSAGING_SERVICE_SID)
          ) {
            const fallback = await sendViaTwilio({
              sid: env.TWILIO_ACCOUNT_SID,
              token: env.TWILIO_AUTH_TOKEN,
              from: env.TWILIO_FROM_NUMBER,
              messagingServiceSid: env.TWILIO_MESSAGING_SERVICE_SID,
              to: e164,
              body: item.message,
            });
            if (fallback.ok) {
              out = fallback;
              usedProvider = 'twilio_sms';
            }
          }

          if (!out.ok) {
            console.error(`SMS dispatch failed (${usedProvider}):`, out.error);
          }
          results.push({
            id: item.id,
            channel: 'SMS',
            status: out.ok ? 'gateway_sent' : 'gateway_failed',
            providerName: usedProvider,
            providerMessageId: out.id,
            error: out.error,
          });
        } else if (config.smsProvider === 'textbelt') {
          const out = await sendViaTextbelt({
            apiKey: env.TEXTBELT_API_KEY!,
            toE164: e164,
            message: item.message,
          });
          if (!out.ok) {
            console.error('SMS dispatch failed (textbelt):', out.error);
          }
          results.push({
            id: item.id,
            channel: 'SMS',
            status: out.ok ? 'gateway_sent' : 'gateway_failed',
            providerName: 'textbelt',
            providerMessageId: out.id,
            error: out.error,
          });
        } else if (config.smsProvider === 'twilio_sms') {
          const out = await sendViaTwilio({
            sid: env.TWILIO_ACCOUNT_SID!,
            token: env.TWILIO_AUTH_TOKEN!,
            from: env.TWILIO_FROM_NUMBER,
            messagingServiceSid: env.TWILIO_MESSAGING_SERVICE_SID,
            to: e164,
            body: item.message,
          });
          if (!out.ok) {
            console.error('SMS dispatch failed (twilio_sms):', out.error);
          }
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
