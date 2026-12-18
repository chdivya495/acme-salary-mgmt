# ACME Salary Management System

A full-stack web application for managing salary data for 10,000 employees across multiple countries — built for ACME Corp's HR Manager.

**Stack:** Ruby on Rails 7.1 (API) · React + TypeScript · SQLite3 · Tailwind CSS · Recharts

🌐 **Live Demo:** [https://acme-salary-mgmt.vercel.app](https://acme-salary-mgmt.vercel.app)

📁 **Repo:** [https://github.com/chdivya495/acme-salary-mgmt](https://github.com/chdivya495/acme-salary-mgmt)

---

## Screenshots

| Dashboard | Employees | Analytics |
|---|---|---|
| KPIs, top earners, dept table | Search, filter, sort, paginate | Distribution, pay gap, country breakdown |

---

## Features

- 📋 **Employee Management** — Full CRUD, search, multi-filter, sort, pagination
- 💰 **Salary History** — Chronological audit trail per employee, auto-close on new record
- 📊 **Analytics Dashboard** — 8 insight endpoints: distribution, gender pay gap, dept/country breakdown, top earners
- 🌍 **Multi-currency** — USD, GBP, EUR, INR, CAD, AUD, SGD
- 🏢 **Department Management** — Headcount and average salary per department
- 🌱 **10,000 employee seed** — Realistic data with weighted countries, departments, job titles, 8-year history

---

## Quick Start

### Prerequisites

- Ruby 3.2+, Rails 7.1+, Node.js 18+, Bundler

### 1. Clone & Setup

```bash
git clone https://github.com/chdivya495/acme-salary-mgmt.git
cd acme-salary-mgmt
```

### 2. Backend

```bash
cd backend
bundle install
rails db:create db:migrate
rails db:seed          # Seeds 10,000 employees (~30s)
rails server -p 3001
```

### 3. Frontend

```bash
cd frontend
npm install
npm run dev            # http://localhost:5173
```

### 4. Run Tests

```bash
cd backend
bundle exec rspec --format documentation
# Expected: 56 examples, 0 failures
```

---

## Deployment

### Backend → Railway

1. Go to [railway.app](https://railway.app) → New Project → Deploy from GitHub repo
2. Set root directory to `backend/`
3. Add environment variables:
   ```
   RAILS_ENV=production
   SECRET_KEY_BASE=<run: bundle exec rails secret>
   FRONTEND_URL=https://acme-salary-mgmt.vercel.app
   ```
4. Settings → Volumes → Mount at `/data` (keeps SQLite data across redeploys)
5. Railway auto-detects Dockerfile and runs migrate + seed on startup

### Frontend → Vercel

1. Go to [vercel.com](https://vercel.com) → Import GitHub repo
2. Set root directory to `frontend/`
3. Add environment variable:
   ```
   VITE_API_URL=https://your-railway-app.up.railway.app/api/v1
   ```
4. Deploy — `vercel.json` handles SPA routing automatically

---

## API Reference

Base URL: `http://localhost:3001/api/v1`

### Employees

| Method | Path | Description |
|---|---|---|
| GET | `/employees` | List with pagination, search, filters |
| GET | `/employees/:id` | Employee detail with salary history |
| POST | `/employees` | Create employee |
| PATCH | `/employees/:id` | Update employee |
| DELETE | `/employees/:id` | Soft-terminate employee |
| GET | `/employees/:id/salary_history` | Full salary history |

**Query params for GET /employees:**
- `search` — name, email, job title, employee ID
- `status` — active, inactive, terminated, on_leave
- `country` — country name
- `department_id` — integer
- `employment_type` — full_time, part_time, contract, intern
- `gender` — male, female, non_binary, prefer_not_to_say
- `sort` — first_name, last_name, hire_date, country, job_title
- `dir` — asc, desc
- `page`, `per_page` — pagination

### Salary Records

| Method | Path | Description |
|---|---|---|
| GET | `/employees/:id/salary_records` | List all salary records |
| POST | `/employees/:id/salary_records` | Add new salary record (auto-closes previous) |
| PATCH | `/employees/:id/salary_records/:id` | Update a record |
| DELETE | `/employees/:id/salary_records/:id` | Delete a record |

### Departments

| Method | Path | Description |
|---|---|---|
| GET | `/departments` | List all with headcount + avg salary |
| POST | `/departments` | Create department |
| GET | `/departments/:id` | Department detail |

### Analytics

| Method | Path | Description |
|---|---|---|
| GET | `/analytics/overview` | KPIs: headcount, avg salary, payroll, tenure |
| GET | `/analytics/salary_distribution` | Bucket histogram |
| GET | `/analytics/department_breakdown` | Per-dept: headcount, avg, min, max salary |
| GET | `/analytics/country_breakdown` | Per-country: headcount, avg salary |
| GET | `/analytics/gender_pay_gap` | Avg salary by gender + gap % |
| GET | `/analytics/top_earners` | Top N earners (default 10, max 50) |
| GET | `/analytics/headcount_trend` | 12-month rolling headcount |
| GET | `/analytics/compensation_bands` | Pay grade × department matrix |

---

## Project Structure

```
acme-salary-mgmt/
├── backend/
│   ├── app/
│   │   ├── controllers/api/v1/
│   │   │   ├── base_controller.rb
│   │   │   ├── employees_controller.rb
│   │   │   ├── departments_controller.rb
│   │   │   ├── salary_records_controller.rb
│   │   │   └── analytics/analytics_controller.rb
│   │   └── models/
│   │       ├── employee.rb
│   │       ├── department.rb
│   │       └── salary_record.rb
│   ├── db/
│   │   ├── migrate/
│   │   └── seeds.rb           ← 10,000 employees
│   └── spec/
│       ├── models/            ← 40 unit tests
│       └── requests/          ← 16 API tests
├── frontend/
│   └── src/
│       ├── api/               ← typed API client
│       ├── components/
│       │   ├── ui/            ← Button, Card, Badge, Input, Select, Spinner
│       │   ├── layout/        ← Sidebar + Layout
│       │   └── employees/     ← AddEmployeeModal
│       ├── pages/
│       │   ├── Dashboard.tsx
│       │   ├── Employees.tsx
│       │   ├── EmployeeDetail.tsx
│       │   ├── Analytics.tsx
│       │   └── Departments.tsx
│       ├── types/             ← TypeScript interfaces
│       └── lib/utils.ts       ← formatCurrency, formatDate, etc.
├── REQUIREMENTS.md
└── README.md
```

---

## Architecture Decisions

### Salary History Model
Salaries use a date-range model (`effective_date` → `end_date`). `end_date = NULL` means active/current record. Adding a new salary record automatically end-dates the previous one via an ActiveRecord `before_save` callback. This provides a full audit trail.

### Soft Delete
Employees are never hard-deleted. The `DELETE /employees/:id` endpoint sets `status = "terminated"`. This preserves salary history integrity and audit trails.

### Pagination
All list endpoints use Kaminari for pagination. Response metadata (`total_count`, `total_pages`, `current_page`) is included in every paginated response body. CORS headers expose `X-Total-Count` for future header-based pagination.

### No Auth (By Design)
Authentication is intentionally out of scope for this release. See `REQUIREMENTS.md` for the full reasoning.

---

## Seed Data Stats

After running `rails db:seed`:

| Resource | Count |
|---|---|
| Departments | 13 |
| Employees | 10,000 |
| Salary Records | ~43,000 |
| Active Employees | ~8,500 |
| Countries | 10 |
| Currencies | 7 |

---

## Running with Foreman (optional)

If you have [Foreman](https://github.com/ddollar/foreman) installed:

```bash
gem install foreman
foreman start
```

This runs both the backend (port 3001) and frontend (port 5173) together.
