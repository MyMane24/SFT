# MyMane CRM

Internal CRM/WMS for real-estate agents and operations teams. Includes lead management, property inventory, payment tracking, WhatsApp automation, and an admin dashboard.

## Repo Structure

```
MyMane_CRM/
├── Backend/MyMane.API/       # ASP.NET Core 10 API (PostgreSQL, EF Core, JWT, SignalR)
├── Frontend/                  # Vite + React 18 + TypeScript + Tailwind 4
├── docs/                      # Architecture diagrams, MVP spec, qualification fields
├── docker-compose.yml         # PostgreSQL 16 + Backend + Frontend services
└── README.md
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
| 3 | `AddFieldVisitAssignment` | Adds CRS/AssignedBy to SiteVisits + join table (idempotent) |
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

## Demo Login Credentials

After seeding, log in with any of these accounts:

| Role | Email | Password |
|---|---|---|
| Founder | founder@company.com | Founder@123 |
| CRS | crs@company.com | Crs@123 |

## Seed Data

When the Roles table is empty, the app auto-seeds:

- **2 Roles**: Founder, CRS
- **10 Users**: 2 Founders + 8 CRS
- **20 Leads** in various stages (NewLead -> Lost) with realistic budgets and sources
- **30 Properties** (Apartments, Villas, Penthouse, Plots, etc.)
- **Activity Logs** for lead and property operations

To re-seed, truncate the Roles table and restart the API.

## Tech Stack

| Layer | Stack |
|---|---|
| Backend | .NET 10, ASP.NET Core, EF Core, Npgsql, JWT, SignalR |
| Frontend | React 18, TypeScript 5, Tailwind 4, TanStack Query 5 |
| Database | PostgreSQL 16 |
| Infra | Docker Compose, Google Cloud Storage (Media) |
| Integrations | WhatsApp Cloud API, Razorpay/Cashfree (planned) |
