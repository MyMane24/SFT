# MyMane CRM — Mobile App

Expo SDK 54 mobile application for the MyMane CRM real estate platform.

## Tech Stack

- **Framework:** Expo SDK 54 (React Native)
- **Navigation:** Expo Router (file-based)
- **State:** React Query (server), Context API (auth)
- **Forms:** react-hook-form + Zod
- **Styling:** NativeWind v4 (Tailwind CSS)
- **HTTP:** Axios with JWT interceptor
- **Backend:** ASP.NET Core 10 + PostgreSQL (hosted separately)

## Project Structure

```
Mobile/
├── app/                      # Expo Router screens
│   ├── (auth)/               # Login, Forgot Password
│   ├── (tabs)/               # Bottom tab screens
│   │   ├── dashboard.tsx     # Overview stats + quick actions
│   │   ├── leads.tsx         # Lead list with search/filter
│   │   ├── visits.tsx        # Site visit schedule
│   │   ├── tasks.tsx         # Task list
│   │   └── profile.tsx       # Profile + menu navigation
│   ├── _layout.tsx           # Root stack layout
│   ├── create-lead.tsx       # Lead creation form
│   ├── lead-details.tsx      # Single lead detail view
│   ├── properties.tsx        # Property listing
│   ├── property-details.tsx  # Single property detail
│   ├── visits.tsx            # Visit listing
│   ├── visit-details.tsx     # Single visit detail
│   ├── payments.tsx          # Payment records
│   ├── evaluations.tsx       # Property evaluations
│   ├── escalations.tsx       # Escalation tracking
│   ├── documents.tsx         # Document submissions
│   ├── approvals.tsx         # Approval queue
│   ├── users.tsx             # User management (admin)
│   ├── settings.tsx          # App settings
│   └── notifications.tsx     # Notification center
├── components/
│   └── ui/                   # Reusable UI (Card, Button, EmptyState, etc.)
├── context/
│   └── AuthContext.tsx        # Auth state + JWT login/logout
├── hooks/
│   ├── useApi.ts             # All React Query hooks (API calls)
│   └── useAuth.ts            # Auth hook with navigation
├── services/
│   ├── api.ts                # Axios instance + 401 interceptor
│   └── storage.ts            # AsyncStorage wrapper
├── constants/
│   ├── api.ts                # API endpoint URLs
│   └── app.ts                # Colors, status colors, query keys
├── types/
│   └── index.ts              # TypeScript types (matches backend)
├── utils/
│   └── errorHandler.ts       # Error parsing + currency formatting
├── .env                      # API base URL
└── tailwind.config.js        # NativeWind config
```

## App Flow

### 1. Authentication

```
Login Screen → POST /api/Auth/login → JWT Token stored → Dashboard
```

- Credentials: email + password
- Response: `{ token, userId, fullName, roleName }`
- Token attached to all subsequent API requests via Axios interceptor
- 401 response triggers automatic logout

### 2. Dashboard

```
Dashboard → GET /api/Dashboard/summary → Stats cards
         → GET /api/Leads?hasFollowUp=true → Follow-up list
         → GET /api/Notifications/{userId} → Unread badge
```

Shows: total leads, active leads, today's visits, properties, revenue, follow-ups. Quick actions for creating leads, scheduling visits, and navigating to key screens.

### 3. Lead Management

```
Leads List → GET /api/Leads → Filter by status, search by name
          → Tap lead → GET /api/Leads/{id} → Lead Details

Create Lead → POST /api/Leads → Refresh list
```

- Full CRUD for leads
- Status transitions: New → Contacted → Site Visit → Negotiation → Converted / Lost
- Follow-up tracking per lead

### 4. Site Visits

```
Visits List → GET /api/SiteVisits → Filter by date/status
           → Tap visit → GET /api/SiteVisits/{id} → Visit Details
```

- Schedule and track property visits
- Link visits to leads and properties
- Status: Scheduled → Completed → Cancelled

### 5. Properties

```
Properties List → GET /api/Properties → Filter/type search
               → Tap property → GET /api/Properties/{id} → Property Details
```

- Property listings with type, location, price
- Linked evaluations and document status

### 6. Payments

```
Payments → GET /api/Payments → List all payment records
```

- Track payment status per lead
- Amount, method, date, reference

### 7. Evaluations

```
Evaluations → GET /api/PropertyEvaluations → Property review recommendations
```

- Proceed / OnHold / Decline recommendations
- Review notes from evaluators

### 8. Escalations

```
Escalations → GET /api/Escalations → Track issues
```

- Flag and track issues requiring attention
- Priority levels and status tracking

### 9. Documents

```
Documents → GET /api/DocumentSubmissions → Track document collection
```

- Sale deed, khata certificate, tax receipts, other docs
- Status: Pending → Collected → Verified / Rejected

### 10. Approvals

```
Approvals → GET /api/Approvals → Pending approval items
```

- Admin-level approval workflow
- Approve or reject pending items

### 11. Users (Admin)

```
Users → GET /api/Users → User management
```

- View and manage CRM users
- Role-based access control

### 12. Notifications

```
Notifications → GET /api/Notifications/{userId} → List with unread badges
             → PUT /api/Notifications/{id}/read → Mark as read
```

- System alerts, success messages, info notifications
- Unread count badge on dashboard bell icon
- Mark individual or all as read

## Environment Setup

```bash
# Install dependencies
npm install

# Configure API URL in .env
EXPO_PUBLIC_API_BASE_URL=http://<YOUR_IP>:5080/api

# Start development server
npx expo start

# Run on specific platform
npx expo start --android
npx expo start --ios
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/Auth/login` | Authenticate user |
| GET | `/api/Dashboard/summary` | Dashboard stats |
| GET | `/api/Leads` | List leads |
| GET | `/api/Leads/{id}` | Lead detail |
| POST | `/api/Leads` | Create lead |
| PUT | `/api/Leads/{id}` | Update lead |
| DELETE | `/api/Leads/{id}` | Delete lead |
| GET | `/api/SiteVisits` | List visits |
| GET | `/api/SiteVisits/{id}` | Visit detail |
| POST | `/api/SiteVisits` | Create visit |
| PUT | `/api/SiteVisits/{id}` | Update visit |
| GET | `/api/Properties` | List properties |
| GET | `/api/Properties/{id}` | Property detail |
| POST | `/api/Properties` | Create property |
| PUT | `/api/Properties/{id}` | Update property |
| GET | `/api/Payments` | List payments |
| GET | `/api/PropertyEvaluations` | List evaluations |
| GET | `/api/Escalations` | List escalations |
| GET | `/api/DocumentSubmissions` | List documents |
| GET | `/api/Approvals` | List approvals |
| GET | `/api/Users` | List users |
| GET | `/api/Notifications/{userId}` | User notifications |
| PUT | `/api/Notifications/{id}/read` | Mark read |
| DELETE | `/api/Notifications/{id}` | Delete notification |

## Role-Based Access

| Role | Access |
|------|--------|
| Admin | Full access — all screens, user management, approvals |
| Manager | Leads, visits, properties, escalations, approvals |
| Executive | Leads, visits, assigned tasks only |
