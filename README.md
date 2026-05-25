# MyMane CRM MVP

This repo contains:
- `Backend/MyMane.API`: ASP.NET Core API for the CRM MVP
- `Frontend`: Vite + React UI themed like the MyMane property site

## Prerequisites
- .NET 10 SDK
- Node.js 18+
- PostgreSQL running locally on `localhost:5432`

## Backend

```powershell
cd C:\Users\hp\Desktop\MyManeNew\MyMane_CRM\Backend\MyMane.API
dotnet build
dotnet run
```

Default seed user:
- Mobile: `9999999999`
- Password: `Admin@123`

If PostgreSQL is not running, the API will still start, but seeding and data access will fail until the database is available.

## Frontend

```powershell
cd C:\Users\hp\Desktop\MyManeNew\MyMane_CRM\Frontend
npm install
npm run build
npm run dev
```

The frontend calls the API at `http://localhost:5080` by default. Override with `VITE_API_URL` if needed.

## EF migrations

After PostgreSQL is available:

```powershell
cd C:\Users\hp\Desktop\MyManeNew\MyMane_CRM\Backend\MyMane.API
dotnet tool install --global dotnet-ef
dotnet ef migrations add InitialCreate
dotnet ef database update
```
