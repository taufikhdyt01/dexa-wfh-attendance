# WFH Attendance & Employee Monitoring

Fullstack technical test: a web app where employees sign in and record their work-from-home attendance (date, time and a photo as proof), and where HR admins manage employee master data and monitor submitted attendance (view only).

| Layer    | Stack                                                                                  |
| -------- | -------------------------------------------------------------------------------------- |
| Backend  | NestJS 11 microservices (TCP transport), TypeScript, TypeORM, MySQL 8, JWT, Swagger    |
| Frontend | React 19, Vite, TypeScript, Ant Design 6, TanStack Query, React Router                 |

## Features

**Employee**

- Sign in with email and password (JWT).
- **Check in** once per day with a photo taken from the webcam (or uploaded when no camera is available) and optional notes.
- **Check out** later the same day with a second photo; the working duration is shown.
- Date and time always come from the **server clock** (in `APP_TIMEZONE`, default `Asia/Jakarta`), so they cannot be changed from the browser.
- Personal attendance history with a date range filter and photo previews.

**Admin HRD**

- Employee master data: list with search, role filter and pagination, add, edit (including reset password, role and active status) and delete (soft delete, so attendance history keeps the employee's name).
- Attendance monitoring for all employees (view only), filtered by employee and date range.
- Guard rails: an admin cannot delete, deactivate or demote their own account; inactive employees cannot sign in.

## Architecture

```mermaid
flowchart TB
  SPA["React SPA (Vite, Ant Design)"] -- "HTTP /api, /uploads" --> GW
  subgraph Backend [NestJS monorepo]
    GW["API Gateway :3000<br/>REST, JWT guard, roles, photo upload, Swagger"]
    AUTH["auth-service :4001<br/>login, sign JWT"]
    EMP["employee-service :4002<br/>employee CRUD, credentials"]
    ATT["attendance-service :4003<br/>check-in, check-out, history"]
    GW -- TCP --> AUTH
    GW -- TCP --> EMP
    GW -- TCP --> ATT
    AUTH -- TCP --> EMP
  end
  EMP --> DB1[("MySQL employee_db")]
  ATT --> DB2[("MySQL attendance_db")]
```

- **API Gateway** is the only HTTP entry point. It validates input (`class-validator`), verifies the JWT, enforces roles, stores uploaded photos on disk and maps microservice errors to HTTP status codes.
- Each microservice is a separate Nest application talking over the **TCP transport** (`@nestjs/microservices`) and **owns its own database** (database-per-service). Services never read each other's tables. When a screen needs data from two services (admin monitoring needs employee names), the gateway composes it.
- **auth-service** does not touch a database: it asks employee-service to validate credentials, and the password hash never leaves employee-service.
- Shared contracts (message patterns, DTOs, types and the RPC helpers) live in `backend/libs/common`.

## Database design

```mermaid
erDiagram
  EMPLOYEES ||..o{ ATTENDANCES : "records (logical reference)"
  EMPLOYEES {
    int id PK
    varchar employee_code UK "e.g. EMP001"
    varchar full_name
    varchar email UK
    varchar password_hash "bcrypt"
    enum role "ADMIN or EMPLOYEE"
    varchar position
    varchar department
    varchar phone "nullable"
    tinyint is_active
    datetime created_at
    datetime updated_at
    datetime deleted_at "soft delete"
  }
  ATTENDANCES {
    int id PK
    int employee_id "refers to employees.id"
    date attendance_date "UK with employee_id"
    datetime check_in_at
    varchar check_in_photo
    datetime check_out_at "nullable"
    varchar check_out_photo "nullable"
    varchar notes "nullable"
    datetime created_at
    datetime updated_at
  }
```

- `employees` lives in `employee_db`; `attendances` lives in `attendance_db`. Because they are in different databases, `employee_id` is a logical reference without a physical foreign key.
- `UNIQUE (employee_id, attendance_date)` guarantees a single attendance per employee per day, even under concurrent requests. Check-out uses a conditional update (`WHERE check_out_at IS NULL`) so it can only happen once.
- All timestamps are written by the application in UTC, independent of the MySQL server time zone.
- Schemas are created by TypeORM **migrations** (`apps/*/src/migrations`), which run automatically when each service starts. `synchronize` is off.

## Getting started

### Prerequisites

- Node.js 20.12 or newer (developed on Node 24)
- MySQL 8, either your own instance or the one in `docker-compose.yml`

### 1. Database

With Docker:

```bash
docker compose up -d        # MySQL 8 on localhost:3306, user root / password root
```

The container runs `docker/init.sql`, which creates `employee_db` and `attendance_db`. If you use your own MySQL, run that file once (`mysql -u root -p < docker/init.sql`).

### 2. Backend

```bash
cd backend
cp .env.example .env        # adjust DB_* and JWT_SECRET if needed
npm install
npm run build
npm start                   # starts gateway, auth, employee and attendance together
```

For development with watch mode, use `npm run dev` instead of build + start.

- API: http://localhost:3000/api
- Swagger docs: http://localhost:3000/docs

On first start, when the `employees` table is empty, employee-service creates the accounts defined by the `SEED_*` variables in `.env`.

### 3. Frontend

```bash
cd frontend
npm install
npm run dev                 # http://localhost:5173
```

The Vite dev server proxies `/api` and `/uploads` to the gateway (`VITE_GATEWAY_URL`, default `http://localhost:3000`).

### Demo accounts

These come from `backend/.env.example` and are meant for local evaluation only. Change them in `.env` for any shared environment.

| Role      | Email              | Password       |
| --------- | ------------------ | -------------- |
| Admin HRD | `admin@dexa.local` | `Admin123!`    |
| Employee  | `budi@dexa.local`  | `Employee123!` |

## API overview

All routes are under `/api` and need `Authorization: Bearer <token>` except login. Full request and response schemas are in Swagger at `/docs`.

| Method | Path                     | Role     | Description                                              |
| ------ | ------------------------ | -------- | -------------------------------------------------------- |
| POST   | `/auth/login`            | public   | Returns `accessToken` and the user profile                |
| GET    | `/auth/me`               | any      | Current user profile                                     |
| POST   | `/attendance/check-in`   | any      | `multipart/form-data`: `photo` (required), `notes`        |
| POST   | `/attendance/check-out`  | any      | `multipart/form-data`: `photo` (required)                 |
| GET    | `/attendance/today`      | any      | Today's record of the current user, or `null`            |
| GET    | `/attendance/me`         | any      | Own history: `page`, `limit`, `dateFrom`, `dateTo`        |
| GET    | `/attendance`            | ADMIN    | All attendance: `employeeId`, `dateFrom`, `dateTo`, paging |
| GET    | `/employees`             | ADMIN    | List: `search`, `role`, `page`, `limit`                  |
| GET    | `/employees/:id`         | ADMIN    | Employee detail                                          |
| POST   | `/employees`             | ADMIN    | Create employee                                          |
| PATCH  | `/employees/:id`         | ADMIN    | Update employee (password optional)                      |
| DELETE | `/employees/:id`         | ADMIN    | Soft delete employee                                     |

Photos must be JPG, PNG or WEBP up to 2 MB. They are stored under `backend/uploads` with random file names and served from `/uploads/<file>`. A photo is deleted again when the request is rejected (for example a second check-in on the same day).

## Project structure

```
backend/
  apps/
    gateway/      HTTP API, guards, upload handling, Swagger
    auth/         login and JWT signing
    employee/     employee entity, migration, CRUD, seed
    attendance/   attendance entity, migration, check-in/out, history
  libs/common/    message patterns, DTOs, shared types, RPC and DB helpers
frontend/
  src/
    api/          typed API client
    auth/         auth context and protected routes
    components/   custom components (CameraCapture, AttendanceStatusCard, ...)
    layouts/      app shell
    pages/        Login, Today, History, Employees, Monitoring
docker/           MySQL init script
```

## Scripts

| Location | Command          | What it does                              |
| -------- | ---------------- | ----------------------------------------- |
| backend  | `npm run dev`    | All four services in watch mode           |
| backend  | `npm run build`  | Build all services to `dist/apps/*`       |
| backend  | `npm start`      | Run the built services                    |
| backend  | `npm test`       | Unit tests (Jest)                         |
| frontend | `npm run dev`    | Vite dev server on port 5173              |
| frontend | `npm run build`  | Type-check and production build           |
| frontend | `npm run lint`   | Lint with oxlint                          |
