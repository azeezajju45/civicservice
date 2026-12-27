# civicservice

**Raichur City Civic Services** — A responsive civic issue reporting, photo EXIF GPS extraction, SLA escalation, and service tracking web application prototype for Raichur, Karnataka (English & ಕನ್ನಡ).

## Features

- **Login & Registration Gate**: Requires Citizen or Officer registration and sign-in before accessing portals (`AuthGatePage`).
- **Citizen Flows**:
  - **Home**: Quick-start reporting across 9 Raichur municipal service categories, 3-step guide, and sanitized public updates.
  - **3-Step Issue Submission**: Automatically extracts EXIF GPS coordinates from original uploaded photos *before* low-bandwidth compression (`exifr`), detects multi-photo coordinate conflicts, falls back to device GPS or manual Leaflet map pin placement, and requires explicit pin confirmation.
  - **Track & Citizen Feedback**: Verified lookup via Tracking Number + Mobile Number (plus instant list for signed-in citizens), 4-stage visual progress bar, plain-language public timeline, and repair confirmation (`Resolved → Closed`) or reopening (`Resolved → Reopened`).
- **Officer Dashboard (RBAC)**:
  - Role-based access for **Service Officer**, **Supervisor**, **Department Head**, and **Commissioner / Admin**.
  - Search, multi-facet filters, List & interactive Raichur Map views with overdue/escalated badges, assignment/reassignment, status updates, internal staff notes (hidden from public views), CSV/JSON exports, and registered Staff Roster management.
  - Configurable SLA response & resolution deadlines per service and priority, plus automatic reminder & 4-tier escalation (`Assigned Officer → Supervisor → Department Head → Commissioner / Admin`).
- **SMS & WhatsApp Notification Logs**: Records separate SMS and WhatsApp events at every workflow step (`receipt`, `assigned`, `reassigned`, `acknowledged`, `in_progress`, `reminder`, `escalated`, `resolved`, `reopened`, `rejected`, `closed`) respecting per-channel citizen consent.

## Run Locally

```bash
npm install
npm run dev
```

Run tests and production build:

```bash
npm test
npm run build
```

## Prototype Limitations

- **Browser-Local Storage**: All complaints, photo attachments, user/officer accounts, and notification logs are stored locally in the current browser via `IndexedDB` (with `localStorage` fallback) in `src/store/civicStore.ts`. Records do not synchronize across devices.
- **Live / Simulated SMS & WhatsApp Notifications**:
  - Includes a Vercel Serverless API endpoint at `api/notify.ts` (`POST /api/notify` and `GET /api/notify`).
  - When deployed on Vercel without gateway environment variables, notifications are recorded locally in the browser as `prototype_simulated_log` entries and are **not** delivered to phones.
  - To enable real SMS & WhatsApp delivery on Vercel, add server-side Environment Variables (without `VITE_` prefix) in Vercel Project Settings and redeploy:
    - **SMS (Fast2SMS India — 1 key):** `FAST2SMS_API_KEY` (no US phone number needed; uses Quick SMS route `q` by default)
    - **SMS (Textbelt — 1 key):** `TEXTBELT_API_KEY`
    - **SMS (Twilio or Webhook):** `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM_NUMBER` (or `SMS_WEBHOOK_URL`)
    - **WhatsApp (Meta Cloud API or Twilio):** `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID` (optional `WHATSAPP_TEMPLATE_NAME`), or `TWILIO_WHATSAPP_FROM`, or `WHATSAPP_WEBHOOK_URL`
