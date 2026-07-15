# MyMane Field Executive App

The mobile companion to MyMane CRM. Field Associates use this app to view assigned site visits, check in at properties, submit feedback, and manage their daily workflow — all from their phone.

The app communicates with the MyMane CRM backend via REST API. The backend must be running and reachable from the device.

## Features

- **Login** — Authenticate with company email and password
- **Account Activation** — First-time users activate their account with a temporary credential
- **Assigned Visits** — View site visits assigned by the Ops team, filtered by status
- **Start Visit** — Mark a visit as in-progress with an arrival photo
- **Complete Visit** — Submit outcome, customer feedback, and property photos
- **Outcome Report** — Review completed visit reports
- **Profile** — View account info and log out

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | React Native 0.81 (New Architecture) |
| Platform | Expo SDK 54 |
| Language | TypeScript |
| Routing | Expo Router (file-based) |
| Auth | expo-secure-store (encrypted token storage) |
| State | Custom store with AsyncStorage persistence |

## Prerequisites

- **Node.js 18+** with npm
- **Expo Go** app installed on your phone ([iOS App Store](https://apps.apple.com/app/expo-go/id982107779) / [Google Play](https://play.google.com/store/apps/details?id=host.exp.exponent))
- **Backend running** — the MyMane CRM API must be started first (see root README)
- **Same WiFi network** — your phone and backend machine must be on the same network to communicate

## Setup

### 1. Install dependencies

```bash
cd Mobile/MyManeFE
npm install
```

### 2. Configure the API URL

Open `.env.example`, copy it to `.env`, and set the correct URL for your setup:

```bash
cp .env.example .env
```

Edit the `EXPO_PUBLIC_API_URL` value:

| Environment | Value |
|------------|-------|
| iOS Simulator | `http://localhost:5080` |
| Android Emulator | `http://10.0.2.2:5080` |
| Physical device | `http://<YOUR_MACHINE_LAN_IP>:5080` |

### 3. Start Expo

```bash
npx expo start
```

### 4. Run on device

Scan the QR code shown in the terminal with **Expo Go** (iOS) or the **Expo Go** app (Android).

## Backend Configuration

The API base URL is defined in **`app/_api.ts`** (line 8):

```typescript
const base = process.env.EXPO_PUBLIC_API_URL || 'http://192.168.29.27:5080';
```

The app reads the `EXPO_PUBLIC_API_URL` environment variable first. If unset, it falls back to the hardcoded default. Set this variable in your `.env` file (see [Setup step 2](#2-configure-the-api-url)).

**The backend must already be running** before you start the app. Run `dotnet run` from `Backend/MyMane.API` on your development machine.

## Demo Accounts

After seeding the backend with demo data, log in with any of these Field Associate accounts:

| Name | Email | Password |
|------|-------|----------|
| Arun Kumar | arun.fa@company.com | Field@123 |
| Priya Sharma | priya.fa@company.com | Field@123 |
| Rahul Verma | rahul.fa@company.com | Field@123 |
| Anjali Reddy | anjali.fa@company.com | Field@123 |
| Vikram Singh | vikram.fa@company.com | Field@123 |

## Folder Structure

```
Mobile/MyManeFE/
├── app/                  # Expo Router pages (file-based routing)
│   ├── _api.ts           # API client — all backend calls
│   ├── _design.ts        # Design tokens (colors, fonts, spacing)
│   ├── _components.tsx   # Shared UI components
│   ├── _store.ts         # State management + AsyncStorage
│   ├── _layout.tsx       # Root layout (nav bar, auth guard)
│   ├── index.tsx         # Login + Account Activation screen
│   ├── dashboard.tsx     # Main dashboard with visit stats
│   ├── visits.tsx        # Assigned visits list
│   ├── active-visit.tsx  # Active visit flow (start → complete)
│   ├── outcome-report.tsx# Completed visit report
│   ├── arrival-verification.tsx  # Arrival photo + check-in
│   ├── property-feedback.tsx     # Customer/property feedback form
│   ├── profile.tsx       # Account settings
│   ├── settings.tsx      # App settings
│   ├── activity.tsx      # Activity log
│   ├── privacy.tsx       # Privacy policy
│   ├── help.tsx          # Help & support
│   ├── visit-detail/     # Visit detail route
│   └── submitted-report/ # Submitted report route
├── assets/               # Static assets (images, fonts)
│   └── images/
├── app.json              # Expo configuration
├── package.json
└── tsconfig.json
```

## Troubleshooting

### Cannot connect to backend

1. Confirm the backend is running — open `http://localhost:5080/health` in a browser on the backend machine. You should see `{"status":"ok","service":"MyMane.API"}`.
2. Check the API URL in `.env` — physical devices need the **LAN IP** of the backend machine (not `localhost`).
3. Verify both devices are on the same WiFi network.
4. On macOS, check that the backend firewall allows inbound connections on port 5080.

### Expo cache issues

```bash
npx expo start -c
```

The `-c` flag clears Metro bundler caches and often resolves stale-bundle problems.

### QR code not working

- Make sure your phone and development machine are on the same network.
- Use the **Expo Go** app on the same network — if you see "Cannot connect", try switching Expo Go to **Tunnel** mode:
  - Press `s` in the terminal after `npx expo start` to switch from LAN to Tunnel.

### Login fails

- Confirm the backend has seeded demo data (see root README's Seed Data section).
- Verify the credentials match exactly (case-sensitive email).

## Future Improvements

- Image uploads will be migrated to Google Cloud Storage for persistent media storage.
- Offline support with local data sync when connectivity is restored.
- Push notifications for new visit assignments.
