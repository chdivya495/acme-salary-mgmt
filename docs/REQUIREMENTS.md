# Requirements Document

**Version:** 1.0 | **Date:** December 2026 | **Status:** Approved

---

## Goal

Replace ACME's Excel-based salary management process with a web application that lets the HR Manager view, manage, and analyse salary data for 10,000 employees across multiple countries — from a single, reliable interface.

---

## User Persona

**Primary user:** HR Manager (single persona, internal tooling)

---

## Problem Statement

The HR team maintains salary data for 10,000 employees in Excel spreadsheets. This process:

- Is error-prone (copy-paste mistakes, formula drift)
- Provides no audit trail for salary changes
- Makes answering questions like "what is our average salary in Germany?" a manual exercise
- Cannot detect outliers or pay gaps without custom formulas
- Scales poorly as headcount grows

---

## Scope & Features

### Employee Management
- Paginated employee list (25/page) with search, sort, and multi-filter (status, country, department, type)
- Employee profile: personal info, current role, current salary, full salary history
- Add employee with salary (salary is mandatory — no employee without compensation)
- Edit employee attributes
- Soft-delete / terminate (data is never hard-deleted)

### Salary Management
- Salary history: full chronological log per employee
- Add salary record (base salary + bonus + effective date + pay grade)
- Auto-close previous record on new entry (via `before_save` callback)
- Multi-currency: store in local currency, compare in USD via FX rates
- Pay grades L1–L8

### Analytics & Pay Insights
- **Dashboard KPIs:** Active headcount, avg salary (USD), annual payroll (active only), bonus pool, new hires, avg tenure
- **Salary distribution:** Histogram across USD bands ($30K buckets)
- **Department breakdown:** Headcount, avg/min/max salary (USD), total payroll
- **Country breakdown:** Headcount and avg salary (USD)
- **Gender pay gap:** Avg salary by gender with computed % gap (USD-normalized)
- **Top earners:** Ranked by USD equivalent, showing local currency in brackets
- **Pay Insights:** P25/Median/P75/P90 by department, country, or job title; outlier detection; underpaid list

### Departments
- List with headcount and average salary
- Clickable cards navigate to filtered employee list
- Add new department

---

## Technical Constraints

| Layer | Technology |
|---|---|
| Backend | Ruby on Rails 7.1 (API mode) |
| Database | SQLite3 |
| Frontend | React + TypeScript + Vite |
| UI | Tailwind CSS + custom components |
| Charts | Recharts |
| State | TanStack Query |
| Testing | RSpec + FactoryBot + Shoulda Matchers |

---

## What Is Deliberately Left Out

| Feature | Reason |
|---|---|
| **Authentication / SSO** | Salary data is sensitive. In production: SSO, RBAC, and audit logging are required. For a single-persona demo tool on a local network, auth adds complexity without demonstrating the core product. This is a deliberate decision, not an oversight. |
| **Payroll processing** | Different product domain (Workday, ADP). Out of scope. |
| **Benefits, equity, RSUs** | Phase 2 scope. |
| **Live FX rates** | Requires third-party API key, caching, and downtime handling. Static rates in `fx_rates` table are sufficient for comparison purposes. |
| **CSV import/export** | Useful for the Excel migration story but adds ~4h of edge-case handling. The data is seeded programmatically for the demo. |
| **Employee self-service** | Single HR Manager persona. Employee portal is a separate product. |
| **Deployment** | Local demo. See README for deployment notes. |

---

## Non-Functional Requirements

| Concern | Approach |
|---|---|
| Data integrity | Foreign keys, NOT NULL constraints, unique indexes, model validations |
| Performance | Indexes on status, country, department_id, effective_date; `insert_all!` for seeding |
| Pagination | All list endpoints paginated (default 25/page) via Kaminari |
| Test coverage | 56 RSpec tests: models, validations, business logic, API request specs |
| Determinism | Seed uses `srand(42)` for reproducible data |
| Currency | All cross-country comparisons in USD via `fx_rates` JOIN |

---

## Future Roadmap (Phase 2)

1. Authentication (Devise + JWT + SSO)
2. RBAC (HR Manager full, Finance read-only, Manager own team)
3. CSV import with column mapping and row-level validation
4. Bulk salary update (% raise across department or grade)
5. Audit log UI (data exists via `created_by` + timestamps)
6. Deploy to cloud (Render/Railway + Vercel)
7. Live FX rate refresh job
