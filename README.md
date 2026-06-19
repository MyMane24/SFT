# MyMane CRM

Internal CRM/WMS for real-estate agents and operations teams. Includes lead management, property inventory, site visit scheduling, payment tracking, WhatsApp automation, and an admin dashboard.

## Repo Structure

```
MyMane_CRM/
├── Backend/MyMane.API/       # ASP.NET Core 10 API (PostgreSQL, EF Core, JWT, SignalR)
├── Frontend/                  # Vite + React 18 + TypeScript + Tailwind 4
├── MyMane/                    # Git submodule — public real-estate website
├── Mobile/                    # Placeholder for future Flutter field app
├── docker-compose.yml         # PostgreSQL 16 service
├── MVP.md                     # MVP feature specification
├── architecture.html          # Architecture diagrams
└── LEAD_LIFECYCLE_FLOW.html   # Lead lifecycle documentation
```

## Prerequisites

- .NET 10 SDK
- Node.js 18+
- PostgreSQL (or `docker compose up -d`)

## Backend

```powershell
cd Backend\MyMane.API
dotnet build
dotnet run
```

Default seed user:
- Mobile: `9999999999`
- Password: `Admin@123`

## Frontend

```powershell
cd Frontend
npm install
npm run dev
```

The frontend calls the API at `http://localhost:5080` by default. Override with `VITE_API_URL`.

## Docker (Database only)

```powershell
docker compose up -d    # starts PostgreSQL on port 5432
```

## EF Migrations

```powershell
cd Backend\MyMane.API
dotnet ef database update
```

## Public Website (MyMane submodule)

The `MyMane/` directory is a separate project (the public real-estate site). See its own README for setup.

## Mobile App

`Mobile/` is reserved for a future Flutter field-ops app.

## Tech Stack

| Layer       | Stack                                                    |
|-------------|----------------------------------------------------------|
| Backend     | .NET 10, ASP.NET Core, EF Core, Npgsql, JWT, SignalR     |
| Frontend    | React 18, TypeScript 5, Tailwind 4, TanStack Query 5     |
| Database    | PostgreSQL 16                                            |
| Infra       | Docker Compose, Google Cloud Storage (Media)             |
| Integrations| WhatsApp Cloud API, Razorpay/Cashfree (planned)          |
