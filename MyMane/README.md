# MyMane

The Real-estate website — MyMane is a full-stack real-estate project maintained by NitraVerse. It contains an ASP.NET Core (C#) backend API, a React + Vite frontend, and SQL schema & seed data for a MariaDB/MySQL database. This README explains how the repository is organized and how to run the project locally.

Why this README was updated
- I inspected the repository layout, backend/frontend code and SQL files and updated this README to provide concrete, actionable setup and run instructions for each component (Backend, Frontend, Database), plus notes on environment variables and where to find key files.

Table of Contents
- Project Overview
- Repo Layout
- Tech Stack
- Quickstart (local)
  - Prerequisites
  - Database (import)
  - Backend (MyMane_API)
  - Frontend (MyMane_React)
- Environment variables and configuration
- Common tasks & scripts
- Where to find things
- Contributing
- Roadmap & TODOs
- License & Contact

Project overview
MyMane provides functionality for property listings, projects, media, reviews, user authentication (phone/password), and more. The backend is primarily C# (ASP.NET Core API). The frontend is a Vite + React application with login / signup pages. The repo also includes SQL schema and seed data for MariaDB/MySQL.

Repo layout (important folders)
- MyMane_Backend/MyMane_API/ — ASP.NET Core backend API (C#)
- MyMane_Frontend/MyMane_React/ — React + Vite frontend
- Database/ — SQL schema and queries
  - mymane_database.sql — full dump with tables & seed data
  - MyMane_Queries.sql — query scripts & recommended DB schema
- README.md (this file)

Tech stack
- Backend: C# / ASP.NET Core Web API
- Frontend: React (v19) + Vite
- Database: MariaDB / MySQL (SQL files provided)
- Additional: react-phone-input-2, react-router-dom, react-icons

Language composition (repository)
- C#: ~72.5%
- JavaScript: ~16.5%
- CSS: ~10.6%
- HTML: ~0.4%

Quickstart — run locally

Prerequisites
- .NET SDK (recommended 7+; check backend global.json or project for targeted SDK)
- Node.js (18+) and npm (or yarn)
- MariaDB / MySQL (or Docker)
- Git

1) Clone repository
```bash
git clone https://github.com/NitraVerse/MyMane.git
cd MyMane
```

2) Database — import schema and seed data
- Using local MariaDB/MySQL:
  - Create a database called `mymane` (or any name you prefer).
  - Import the provided dump:
    ```bash
    # Using mysql client
    mysql -u root -p
    CREATE DATABASE mymane CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
    exit
    mysql -u root -p mymane < Database/mymane_database.sql
    ```
- Or use the MyMane_Queries.sql file to create schema and seeds:
  ```bash
  mysql -u root -p mymane < Database/MyMane_Queries.sql
  ```
- If using Docker, you can run a MariaDB container and then import the SQL file into it.

3) Backend (MyMane_Backend/MyMane_API)
- Go to the backend project folder:
  ```bash
  cd MyMane_Backend/MyMane_API
  ```
- Update connection string and environment variables (see "Environment variables" below).
- Restore & run (example):
  ```bash
  dotnet restore
  dotnet build
  dotnet run
  ```
- Default URLs and ports will depend on the project's launchSettings or Kestrel configuration. In the frontend code there are examples calling https://localhost:7249/api/Users — if your backend uses that port, ensure the app runs with HTTPS on 7249 or adjust the frontend/API URL accordingly.

4) Frontend (MyMane_Frontend/MyMane_React)
- Install dependencies and start dev server:
  ```bash
  cd MyMane_Frontend/MyMane_React
  npm install
  npm run dev
  ```
- Vite dev server usually runs at http://localhost:5173. The React app's Login page makes requests to the backend (example: fetch("https://localhost:7249/api/Users")), so set CORS and correct API base URL.

Environment variables & config
- Backend:
  - Configure your DB connection string (MySQL/MariaDB) in appsettings.json or via environment variables (e.g., ConnectionStrings:DefaultConnection).
  - If you use HTTPS and a dev certificate, confirm the port in Properties/launchSettings.json or the Kestrel configuration.
- Frontend:
  - If you want to change the API base URL, you can create environment variables for Vite (e.g., VITE_API_BASE_URL) and use import.meta.env.VITE_API_BASE_URL in code — currently some pages hardcode `https://localhost:7249/api/Users`.
  - Example .env at MyMane_Frontend/MyMane_React/.env:
    ```
    VITE_API_BASE_URL=https://localhost:7249
    ```
  - If you change the API base URL, update network calls in code (Login.jsx / Signup.jsx) to use it.

Important notes from inspected files
- Frontend Login.jsx and Signup.jsx:
  - Login.jsx fetches users from `https://localhost:7249/api/Users`. The login flow checks phone and either prompts for password (existing user) or OTP for new user.
  - Signup.jsx posts to `https://localhost:7249/api/Users` to create user records.
  - Phone input uses `react-phone-input-2`.
- Database schema:
  - The Database directory contains a full dump (mymane_database.sql) with tables such as users, properties, amenities, projects, media, reviews, and seed data (amenities, preferences, etc.).
  - Note the backend and frontend must agree on column/field names (e.g., `users.password_hash` vs code referencing `password_Hash` — ensure your API mapping/DTOs are consistent).
    - In the SQL: column is `password_hash`.
    - In frontend Signup.jsx payload, it sends `password_Hash` (capital H and underscore). You may need to adjust model names or serialization on the backend to accept this field or update the frontend to use the backend's expected property name.

CORS and HTTPS
- If frontend runs on a different origin than backend, enable CORS in ASP.NET Core:
  - In Program.cs or Startup.cs, add a CORS policy allowing your frontend origin (http://localhost:5173) and use it.
- Backend may run with HTTPS and a self-signed dev certificate. In development, Vite may reject such requests if not configured — ensure fetch uses https or change to http if you configure Kestrel accordingly.

Scripts & useful commands
- Frontend
  - npm run dev — start Vite dev server
  - npm run build — build production assets
  - npm run preview — preview the production build
  - npm run lint — run ESLint
- Backend
  - dotnet run — run API locally
  - dotnet test — run tests (if test projects are present)
  - dotnet ef migrations add/ef database update — if Entity Framework is used (check project for EF)

Where to look next (key files)
- Backend: MyMane_Backend/MyMane_API/ (controllers, models, appsettings.json)
- Frontend entry: MyMane_Frontend/MyMane_React/src/main.jsx
- Frontend pages: MyMane_Frontend/MyMane_React/src/pages/Login.jsx and Signup.jsx
- Database dumps: Database/mymane_database.sql and Database/MyMane_Queries.sql
- Vite config: MyMane_Frontend/MyMane_React/vite.config.js
- package.json: MyMane_Frontend/MyMane_React/package.json (dependency list & scripts)

Contributing
- Fork the repository
- Create a feature branch: git checkout -b feat/your-feature
- Commit and open a Pull Request with a clear description and tests if applicable
- Make sure linting passes (npm run lint) and backend builds successfully.

Roadmap & TODOs (suggested)
- Align frontend payload field names with backend model property names (password_Hash vs password_hash).
- Add authentication endpoints that return tokens (JWT) and protect routes.
- Add migrations & seeders if using EF Core for easier DB setup.
- Add unit/integration tests for API and frontend flows.
- Add CI pipeline (GitHub Actions) to run build & tests for both backend and frontend.

Contact
- Maintainer: NitraVerse — https://github.com/NitraVerse
- Repo: https://github.com/NitraVerse/MyMane
- If you want, I can prepare a PR to add this README.md to the repo or further customize it (add exact .NET SDK version, precise backend run command, or a sample .env). Tell me which you'd prefer and any missing details (license, exact .NET SDK, desired DB name/credentials) and I'll update the README accordingly.
