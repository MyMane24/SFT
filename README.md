# MyMane CRM

Internal CRM/WMS for real-estate agents and operations teams. Includes lead management, property inventory, site visit scheduling, payment tracking, WhatsApp automation, and an admin dashboard.

## Repo Structure

```
MyMane_CRM/
├── Backend/MyMane.API/       # ASP.NET Core 10 API (PostgreSQL, EF Core, JWT, SignalR)
├── Frontend/                  # Vite + React 18 + TypeScript + Tailwind 4
├── MyMane/                    # Git submodule — public real-estate website
├── Mobile/                    # React Native (Expo) field app
├── docker-compose.yml         # PostgreSQL 16 service
├── MVP.md                     # MVP feature specification
├── architecture.html          # Architecture diagrams
└── LEAD_LIFECYCLE_FLOW.html   # Lead lifecycle documentation
```

## Prerequisites

- .NET 10 SDK
- Node.js 18+
- PostgreSQL 16+ (see Docker section below)
- EF Core CLI: `dotnet tool install --global dotnet-ef`

## Docker (Database only)

```powershell
docker compose up -d    # starts PostgreSQL on port 5432
```

This creates the `mymane_crm` database with user `postgres` / password `postgres`. The connection string in `appsettings.json` is `Host=localhost;Port=5432;Database=mymane_crm;Username=postgres;Password=postgres`.

## Backend

```powershell
cd Backend\MyMane.API
dotnet restore
dotnet build
```

### Apply EF Core Migrations

```powershell
dotnet ef database update
```

This applies all 4 migrations in order, creating the required tables, indexes, and constraints.

**Works on both fresh and existing databases.** Migrations 2 and 4 are idempotent (use `IF NOT EXISTS` / `EXCEPTION` blocks via raw SQL), so they safely skip changes that already exist from earlier setup workarounds.

Migration chain:

| # | Migration | What it does |
|---|-----------|-------------|
| 1 | `InitialCreate` | Creates all tables with base columns |
| 2 | `AddIsRegistered` | Adds `IsRegistered` column to Users (idempotent) |
| 3 | `AddFieldVisitAssignment` | Adds FieldAssociate/AssignedBy to SiteVisits + join table (idempotent) |
| 4 | `AddUniqueIndexOnUserEmail` | Creates unique index on Users.Email (idempotent) |

### Run the API

```powershell
dotnet run
```

The API starts on `http://localhost:5080`. At startup it:

1. Applies any pending EF Core migrations
2. Seeds demo data if the database is empty (Roles table is empty)

## Frontend

```powershell
cd Frontend
npm install
npm run dev
```

The frontend calls the API at `http://localhost:5080` by default. Override with `VITE_API_URL`.

To build for production:

```powershell
npm run build
```

## Mobile App

The mobile app uses React Native with Expo (SDK 54).

```powershell
cd Mobile\MyManeFE
npm install
npm start       # starts Expo dev server
npm run ios     # opens iOS simulator
npm run android # opens Android emulator
```

To type-check:

```powershell
npx tsc --noEmit
```

### Mobile API URL

Copy `.env.example` to `.env` and update the API URL:

```powershell
cp .env.example .env
```

- **iOS simulator**: Use `http://localhost:5080`
- **Physical device / Android emulator**: Use your machine's LAN IP (e.g., `http://192.168.x.x:5080`)

## Demo Login Credentials

After seeding, log in with any of these accounts:

| Role             | Email                              | Password     |
|------------------|------------------------------------|--------------|
| Founder          | founder@company.com                | Founder@123  |
| Ops Head         | ops.head@company.com               | Ops@123      |
| CRS              | crs@company.com                    | Crs@123      |
| Sales Associate  | sales.associate@company.com        | Sales@123    |
| Core Team Lead   | core.team@company.com              | Core@123     |
| Doc Executive    | doc.executive@company.com          | DocExe@123   |
| Field Associate  | arun.fa@company.com                | Field@123    |
| Field Associate  | priya.fa@company.com               | Field@123    |
| Field Associate  | rahul.fa@company.com               | Field@123    |
| Field Associate  | anjali.fa@company.com              | Field@123    |
| Field Associate  | vikram.fa@company.com              | Field@123    |

## Seed Data

When the Roles table is empty, the app auto-seeds:

- **8 Roles**: OpsHead, SalesAssociate, DocumentationTeam, FieldAssociate, CRS, CoreTeam, DocExecutive, Founder
- **11 Users**: 1 per role + 5 Field Associates with Bangalore-area data
- **20 Leads** in various stages (NewLead → Lost) with realistic budgets and sources
- **30 Properties** (Apartments, Villas, Penthouse, Plots, etc.)
- **10 Site Visits** with property assignments and statuses
- **Activity Logs** for lead and property operations

To re-seed, truncate the Roles table and restart the API.

## Public Website (MyMane submodule)

The `MyMane/` directory is a separate project (the public real-estate site). See its own README for setup.

## Tech Stack

| Layer       | Stack                                                |
|-------------|------------------------------------------------------|
| Backend     | .NET 10, ASP.NET Core, EF Core, Npgsql, JWT, SignalR |
| Frontend    | React 18, TypeScript 5, Tailwind 4, TanStack Query 5 |
| Mobile      | React Native, Expo, TypeScript                       |
| Database    | PostgreSQL 16                                        |
| Infra       | Docker Compose, Google Cloud Storage (Media)         |
| Integrations| WhatsApp Cloud API, Razorpay/Cashfree (planned)      |
