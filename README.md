# MyMane CRM

Internal CRM/WMS for real-estate agents and operations teams. Includes lead management, property inventory, 14-parameter property evaluation, document workflow, site visit scheduling with GPS verification, payment tracking, escalation management, WhatsApp chatbot automation (via Meta Cloud API), social login, and role-based dashboards.

## Repo Structure

```
MyMane_CRM/
├── Backend/MyMane.API/       # ASP.NET Core 10 API — 29 controllers, EF Core + PostgreSQL, JWT, SignalR
│   ├── Controllers/           # API endpoints (Auth, Leads, Properties, SiteVisits, Payments, etc.)
│   ├── Models/                # 45+ entity models + enums (9 roles, 10 lead statuses, 7 property statuses)
│   ├── Data/                  # AppDbContext + SeedData (9 demo users)
│   ├── Services/              # Business logic (JWT, WhatsApp, ExternalAuth, GCS, etc.)
│   ├── Security/              # BCrypt password hashing
│   ├── Hubs/                  # SignalR hub for real-time WhatsApp
│   ├── Contracts/             # Request/response DTOs
│   └── Migrations/            # EF Core migrations
├── Frontend/                  # Vite + React 18 + TypeScript + Tailwind 4 CRM dashboard
│   ├── src/pages/             # 12 page components (Dashboard, Leads, Properties, etc.)
│   ├── src/components/        # Shared UI (Sidebar, Modals, DataTable) + ui/ primitives
│   ├── src/hooks/             # Data-fetching hooks (useLeads, useProperties, etc.)
│   ├── src/contexts/          # AuthContext (useReducer + JWT)
│   ├── src/services/          # Centralized API client with token injection
│   └── src/types/             # TypeScript type definitions
├── Mobile/                    # React Native (Expo 54) field associate app
│   ├── src/screens/           # Login, Dashboard, VisitDetail
│   ├── src/navigation/        # Stack navigator (auth-conditional)
│   ├── src/contexts/          # Auth context with expo-secure-store
│   └── src/api/               # Axios HTTP client
├── MyMane/                    # Separate public real-estate website (ASP.NET Core + React)
│   ├── MyMane_Backend/        # Public API
│   ├── MyMane_Frontend/       # Public React frontend
│   └── Database/              # SQL schema + seed scripts
├── docker-compose.yml         # PostgreSQL 16 service
├── migrate_data.py            # Data migration script
└── package.json               # Root meta package
```

## Prerequisites

- .NET 10 SDK
- Node.js 18+
- PostgreSQL (or `docker compose up -d`)
- Expo CLI (for mobile)

## Backend

```powershell
cd Backend\MyMane.API
dotnet build
dotnet run
```

API runs on `http://localhost:5080` (Swagger at `/swagger`).

### Seed Users (9 roles)

| Role       | Mobile       | Password     |
|------------|-------------|--------------|
| Admin      | 9999999999  | Admin@123    |
| Ops Head   | 8888888888  | Ops@123      |
| Sales      | 7777777777  | Sales@123    |
| Field Assoc| 6666666666  | Field@123    |
| Doc Exec   | 5555555555  | DocExec@123  |
| Doc Head   | 4444444444  | DocHead@123  |
| Core Team  | 3333333333  | Core@123     |
| CRS        | 2222222222  | CRS@123      |
| Founder    | 1111111111  | Founder@123  |

## Frontend (CRM Dashboard)

```powershell
cd Frontend
npm install
npm run dev
```

Runs on `http://localhost:5173`, calls API at `http://localhost:5080` (override with `VITE_API_URL`).

### Role-Based Access

- **OpsHead** — Full access (users, roles, publishing, evaluations)
- **SalesAssociate** — Lead management, property intake, visit scheduling
- **FieldAssociate** — Site visits (mobile-first), masked owner contacts
- **DocumentationTeam** — Property verification
- **DocExecutive** — Document collection
- **DocTeamHead** — Document verification/rejection
- **CoreTeam** — Property evaluations
- **CRS** — Customer relationship management
- **Founder** — Escalation oversight, full visibility

## Mobile (Field Associate App)

```powershell
cd Mobile
npm install
npx expo start
```

Features:
- Login with JWT
- Dashboard with visit counts (today, active, completed)
- Visit list with status filters
- Visit detail with GPS start/complete

## Docker (Database only)

```powershell
docker compose up -d    # starts PostgreSQL 16 on port 5432
```

## EF Migrations

```powershell
cd Backend\MyMane.API
dotnet ef database update
```

## Key Features

### Lead Management
- Full pipeline: New → Contacted → Interested → Site Visit Scheduled → Visit Completed → Negotiation → Payment Pending → Paid → Closed/Lost
- Source tracking (UTM, campaigns, ads), quality scoring (Cold/Warm/Hot), follow-up scheduling, duplicate detection

### Property Management
- Intake → Verification → Publishing → Sale/Rent workflow
- Office visit scheduling, listing fee tracking, crystal-clear title flag
- Data masking for FieldAssociate role

### 14-Parameter Property Evaluation
Location Connectivity, Locality Demand, Property Type Market Fit, Pricing vs Market, Construction Quality, Floor/Facing, Configuration, Amenities, Legal Status, Rental Yield, Neighbourhood Profile, Deal Speed, USP, Competition — each scored 1-10 with recommendation (Proceed/OnHold/Decline)

### Document Management
- Track Sale Deed, Khata Certificate, Tax Receipts
- Workflow: Pending → Collected (DocExecutive) → Verified/Rejected (DocTeamHead)

### Site Visits
- GPS-verified field visits, auto-updates lead status
- Mobile app for field associates

### WhatsApp Chatbot
- Full state machine: idle → intent → property type → listing type → location → budget → extras
- Property code lookup with PDF delivery
- Real-time messages via SignalR to dashboard
- OTP verification via WhatsApp templates
- HMAC-SHA256 webhook validation

### Social Login
- Google & Facebook OAuth with account linking
- Temporary signup tokens for phone OTP collection

### Escalation System
- Priority levels: Normal / High / Critical
- Assignable, trackable resolution workflow

### Analytics & Dashboards
- Role-specific dashboards with real-time stats
- Admin overview: listings, users, trends

### Blog Management
- Rich content with image upload (GCS or DB storage)

## Tech Stack

| Layer       | Stack                                                       |
|-------------|-------------------------------------------------------------|
| Backend     | .NET 10, ASP.NET Core, EF Core 10, Npgsql, JWT Bearer, SignalR, BCrypt.Net |
| Frontend    | React 18, TypeScript 5, Vite 7, Tailwind 4, TanStack Query 5, React Hook Form, Zod |
| Mobile      | React Native 0.76, Expo 54, React Navigation 7, Axios, expo-location, expo-secure-store |
| Database    | PostgreSQL 16                                               |
| Infra       | Docker Compose, Google Cloud Storage (Media)                |
| Integrations| Meta WhatsApp Cloud API, Google Auth, Facebook Auth, SignalR |

## Public Website (MyMane)

The `MyMane/` directory is a separate public-facing real-estate site with its own ASP.NET Core API + React frontend + MySQL database. See `MyMane/README.md` for setup.

## Environment Variables

### Backend (`appsettings.json`)

| Key | Description |
|-----|-------------|
| `ConnectionStrings:DefaultConnection` | PostgreSQL connection string |
| `Jwt:Key` | JWT signing secret |
| `WhatsApp:AccessToken` | Meta WhatsApp Cloud API token |
| `WhatsApp:PhoneNumberId` | WhatsApp business phone ID |
| `WhatsApp:VerifyToken` | Webhook verification token |
| `ExternalAuth:Google:ClientId` | Google OAuth client ID |
| `ExternalAuth:Facebook:ClientId` | Facebook OAuth client ID |
| `GoogleCloud:CredentialFilePath` | GCS service account JSON path |
| `GoogleCloud:BucketName` | GCS bucket name |

### Frontend

| Variable | Default | Description |
|----------|---------|-------------|
| `VITE_API_URL` | `http://localhost:5080` | Backend API base URL |
