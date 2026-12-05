# HRIS: Attendance & Employee Monitoring

Fullstack technical test. A small Human Resource Information System where employees record their work-from-home attendance (clock in with a photo, take breaks, clock out), and HR admins manage employee data, working hours and holidays, and monitor attendance (view only).

| Layer    | Stack                                                                                 |
| -------- | ------------------------------------------------------------------------------------- |
| Backend  | NestJS 11 microservices (TCP transport), TypeScript, TypeORM, MySQL 8, JWT, Swagger   |
| Frontend | React 19, Vite, TypeScript, Ant Design 6, TanStack Query, React Router                |
| Delivery | Docker Compose (MySQL, 4 Nest services, nginx serving the SPA)                        |

## Features

**Employee**

- **Dashboard** with a time clock: clock in (webcam photo, or upload when no camera), **take a break / end break**, clock out (second photo). Break time and net work time update live.
- Date and time always come from the **server clock** in `APP_TIMEZONE` (default `Asia/Jakarta`), so they cannot be changed from the browser.
- **Late** flag when clocking in after the work start time plus tolerance (only on working days).
- **My Attendance**: a monthly **calendar** showing clock-in and clock-out times per day and marking present, late, absent, missing clock-out, holidays and days off. Clicking a day opens its details: times, every break, totals, photos and notes. A list view with a date filter is also available.
- Monthly summary: days present, late and absent, total work time and average clock-in time.
- **My profile** with self-service password change.

**Admin HRD**

- **Dashboard**: active employees, clocked in, on break, late, who has not clocked in yet, today's attendance and a 7-day attendance trend.
- **Employees**: search, filter, add, edit (including password reset, role and active status) and delete. Deletes are soft, so attendance history keeps the employee's name.
- **Attendance Report** (view only): all employees with filters, **CSV export**, or one employee's attendance calendar.
- **Work Schedule**: work start time, late tolerance and working days, plus a **holiday** calendar. These drive late and absence tracking and need no redeploy or environment change.
- Guard rails: an admin cannot delete, deactivate or demote their own account; inactive employees cannot sign in.

## Architecture

```mermaid
flowchart TB
  SPA["React SPA (Vite, Ant Design)"] -- "HTTP /api, /uploads" --> GW
  subgraph Backend [NestJS monorepo]
    GW["API Gateway :3000<br/>REST, JWT guard, roles, photo upload, CSV, Swagger"]
    AUTH["auth-service :4001<br/>login, sign JWT"]
    EMP["employee-service :4002<br/>employees, credentials"]
    ATT["attendance-service :4003<br/>clock in/out, breaks, schedule, holidays"]
    GW -- TCP --> AUTH
    GW -- TCP --> EMP
    GW -- TCP --> ATT
    AUTH -- TCP --> EMP
  end
  EMP --> DB1[("MySQL employee_db")]
  ATT --> DB2[("MySQL attendance_db")]
```

- **API Gateway** is the only HTTP entry point. It validates input (`class-validator`), verifies the JWT, enforces roles, stores uploaded photos, composes data from several services (reports, dashboard, CSV) and maps microservice errors to HTTP status codes.
- Each microservice is a separate Nest application on the **TCP transport** (`@nestjs/microservices`) and **owns its own database** (database per service). Services never read each other's tables.
- **auth-service** has no database: it asks employee-service to validate credentials, and the password hash never leaves employee-service.
- Shared contracts (message patterns, DTOs, types and RPC, time and DB helpers) live in `backend/libs/common`.

## Database design

```mermaid
erDiagram
  EMPLOYEES ||..o{ ATTENDANCES : "records (logical reference)"
  ATTENDANCES ||--o{ ATTENDANCE_BREAKS : has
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
    datetime clock_in_at
    varchar clock_in_photo
    tinyint is_late "evaluated at clock-in"
    datetime clock_out_at "nullable"
    varchar clock_out_photo "nullable"
    varchar notes "nullable"
    datetime created_at
    datetime updated_at
  }
  ATTENDANCE_BREAKS {
    int id PK
    int attendance_id FK
    datetime started_at
    datetime ended_at "nullable while on break"
  }
  WORK_SCHEDULE {
    tinyint id PK "single row, id = 1"
    time work_start_time
    smallint late_tolerance_minutes
    varchar work_days "e.g. 1,2,3,4,5 (Mon-Fri)"
    datetime updated_at
  }
  HOLIDAYS {
    int id PK
    date date UK
    varchar name
  }
```

- `employees` lives in `employee_db`; everything else lives in `attendance_db`. `attendances.employee_id` crosses databases, so it is a logical reference without a physical foreign key. `attendance_breaks` has a real FK with `ON DELETE CASCADE`.
- `UNIQUE (employee_id, attendance_date)` guarantees one attendance per employee per day, even under concurrent requests. Break start/end and clock-out lock the day's row (`SELECT ... FOR UPDATE`), so double clicks cannot open two breaks or clock out twice. Clocking out closes an open break.
- `is_late` is stored at clock-in, so changing the schedule later does not rewrite history.
- **Absent** is derived, not stored: a past working day (per `work_schedule.work_days`, excluding `holidays`) after the employee joined, with no attendance.
- All timestamps are written by the application in UTC, independent of the MySQL server time zone.
- Schemas come from TypeORM **migrations** (`apps/*/src/migrations`), which run automatically when each service starts (`synchronize` is off). The default schedule (Mon-Fri, 09:00, no tolerance) is inserted by a migration.

## Getting started

### Option A: Docker (one command)

```bash
docker compose up --build
```

Then open **http://localhost:8080** (Swagger: http://localhost:3000/docs). This starts MySQL, the four Nest services and nginx with the built frontend. Ports can be changed with `MYSQL_PORT`, `GATEWAY_PORT` and `WEB_PORT` if they are taken, for example `MYSQL_PORT=3307 docker compose up --build`.

### Option B: Run locally

Prerequisites: Node.js 20.12 or newer (developed on Node 24) and MySQL 8.

1. **Database.** Use your own MySQL and run `docker/init.sql` once (`mysql -u root -p < docker/init.sql`), or start only the database container with `docker compose up -d mysql` (user `root`, password `root`).
2. **Backend**

   ```bash
   cd backend
   cp .env.example .env        # adjust DB_* and JWT_SECRET if needed
   npm install
   npm run dev                 # gateway + auth + employee + attendance in watch mode
   ```

   API: http://localhost:3000/api. Swagger: http://localhost:3000/docs

3. **Frontend**

   ```bash
   cd frontend
   npm install
   npm run dev                 # http://localhost:5173, proxies /api and /uploads to the gateway
   ```

On first start, when the `employees` table is empty, employee-service creates the accounts defined by the `SEED_*` variables.

### Demo accounts

These come from `backend/.env.example` and `docker-compose.yml` and are meant for local evaluation only. Change them for any shared environment.

| Role      | Email              | Password       |
| --------- | ------------------ | -------------- |
| Admin HRD | `admin@dexa.local` | `Admin123!`    |
| Employee  | `budi@dexa.local`  | `Employee123!` |

## API overview

All routes are under `/api` and need `Authorization: Bearer <token>` except login. Request and response schemas are in Swagger at `/docs`.

| Method | Path                              | Role  | Description                                                   |
| ------ | --------------------------------- | ----- | ------------------------------------------------------------- |
| POST   | `/auth/login`                     | -     | Returns `accessToken` and the user profile                    |
| GET    | `/auth/me`                        | any   | Current user profile                                          |
| PATCH  | `/auth/me/password`               | any   | Change own password (`currentPassword`, `newPassword`)        |
| POST   | `/attendance/clock-in`            | any   | `multipart/form-data`: `photo` (required), `notes`            |
| POST   | `/attendance/breaks/start`        | any   | Start a break                                                 |
| POST   | `/attendance/breaks/end`          | any   | End the current break                                         |
| POST   | `/attendance/clock-out`           | any   | `multipart/form-data`: `photo` (required); ends an open break |
| GET    | `/attendance/today`               | any   | Today's record of the current user, or `null`                 |
| GET    | `/attendance/me`                  | any   | Own history: `page`, `limit`, `dateFrom`, `dateTo`            |
| GET    | `/attendance`                     | ADMIN | All attendance: `employeeId`, `dateFrom`, `dateTo`, paging    |
| GET    | `/attendance/export`              | ADMIN | Same filters as above, as a CSV file                          |
| GET    | `/dashboard/admin`                | ADMIN | Today's overview and the 7-day trend                          |
| GET    | `/work-schedule`                  | any   | Work start time, late tolerance, working days                 |
| PUT    | `/work-schedule`                  | ADMIN | Update the work schedule                                      |
| GET    | `/work-schedule/holidays`         | any   | Holidays: `dateFrom`, `dateTo`                                |
| POST   | `/work-schedule/holidays`         | ADMIN | Add a holiday (`date`, `name`)                                |
| PATCH  | `/work-schedule/holidays/:id`     | ADMIN | Update a holiday                                              |
| DELETE | `/work-schedule/holidays/:id`     | ADMIN | Remove a holiday                                              |
| GET    | `/employees`                      | ADMIN | List: `search`, `role`, `page`, `limit`                       |
| GET    | `/employees/:id`                  | ADMIN | Employee detail                                               |
| POST   | `/employees`                      | ADMIN | Create employee                                               |
| PATCH  | `/employees/:id`                  | ADMIN | Update employee (password optional)                           |
| DELETE | `/employees/:id`                  | ADMIN | Soft delete employee                                          |

Photos must be JPG, PNG or WEBP up to 2 MB. They are stored with random file names and served from `/uploads/<file>`. A photo is deleted again when its request is rejected (for example a second clock-in on the same day). CSV cells that start with `=`, `+`, `-` or `@` are prefixed so spreadsheet apps do not run them as formulas.

## Project structure

```
backend/
  apps/
    gateway/      HTTP API, guards, uploads, dashboard, CSV export, Swagger
    auth/         login and JWT signing
    employee/     employee entity, migration, CRUD, seed
    attendance/   attendance, breaks, work schedule and holidays (entities, migrations, services)
  libs/common/    message patterns, DTOs, shared types, RPC, time and DB helpers
frontend/
  src/
    api/          typed API client and shared queries
    auth/         auth context and protected routes
    components/   custom components (TimeClockCard, CameraCapture, AttendanceCalendar, ...)
    layouts/      app shell and navigation
    pages/        Dashboard, My Attendance, Profile, Employees, Attendance Report, Work Schedule
docker/           MySQL init script
```

## Scripts

| Location | Command          | What it does                                  |
| -------- | ---------------- | --------------------------------------------- |
| backend  | `npm run dev`    | All four services in watch mode               |
| backend  | `npm run build`  | Build all services to `dist/apps/*`           |
| backend  | `npm start`      | Run the built services                        |
| backend  | `npm test`       | Unit tests (Jest): time zone, late, durations, CSV |
| frontend | `npm run dev`    | Vite dev server on port 5173                  |
| frontend | `npm run build`  | Type-check and production build               |
| frontend | `npm run lint`   | Lint with oxlint                              |
