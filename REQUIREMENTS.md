# ACME Employee Salary Management System — Requirements Document

**Version:** 1.0  
**Author:** Engineering  
**Date:** December 2026  
**Status:** Approved

---

## 1. Goal

Replace ACME's Excel-based salary management process with a web application that lets the HR Manager view, manage, and analyse salary data for 10,000+ employees across multiple countries and currencies — from a single, reliable interface.

---

## 2. User Persona

**Primary user:** HR Manager  
Single persona, internal tooling. No multi-tenant, no self-service employee portal in this release.

---

## 3. Problem Statement

The HR team currently maintains salary data for 10,000 employees in Excel spreadsheets. This process:

- Is error-prone (copy-paste mistakes, formula drift, broken lookups)
- Provides no audit trail for salary changes
- Makes answering questions like "what is our average salary in Germany?" a manual exercise
- Scales poorly as headcount grows

---

## 4. Scope & Features

### 4.1 Employee Management

| Feature | Description |
|---|---|
| Employee list | Paginated table (25 per page) with search, sort, and multi-filter (status, country, department, employment type) |
| Employee profile | Full detail view: personal info, current role, current salary, full salary history |
| Add employee | Form-based creation with all required fields |
| Edit employee | Update job title, department, status, location |
| Soft-delete / terminate | Sets status to `terminated` — data is never deleted |

### 4.2 Salary Management

| Feature | Description |
|---|---|
| Salary history | Full chronological log of salary changes per employee |
| Add salary record | HR can record a new base salary + bonus with effective date and pay grade |
| Auto-close previous record | When a new salary record is added, the previous one is automatically end-dated |
| Multi-currency support | Records store currency alongside amount (USD, GBP, EUR, INR, CAD, AUD, SGD) |
| Pay grades | L1–L8 bands aligned to seniority |

### 4.3 Analytics & Insights

| Feature | Description |
|---|---|
| Dashboard KPIs | Active headcount, avg salary, monthly payroll, bonus pool, new hires, avg tenure |
| Salary distribution | Histogram of salaries across defined bands ($30K buckets) |
| Department breakdown | Headcount, avg salary, payroll, min/max per department |
| Country breakdown | Headcount and avg salary by country, pie chart + table |
| Gender pay gap | Average salary by gender with computed gap % |
| Top earners | Top 10 (or N) earners by base salary |

### 4.4 Departments

- List all departments with headcount and average salary
- Add new departments

---

## 5. Data Model

```
Department
  - id, name, description

Employee
  - id, employee_id (ACME-XXXXX), first_name, last_name, email
  - hire_date, job_title, employment_type, status, gender
  - department_id (FK), country, city, currency

SalaryRecord
  - id, employee_id (FK)
  - base_salary (decimal 15,2), bonus (decimal 15,2)
  - currency, effective_date, end_date (NULL = current)
  - pay_grade, notes, created_by
```

**Key design decision:** Salary history uses a date-range model (`effective_date` → `end_date`). `end_date = NULL` means current record. Creating a new record auto-closes the previous one. This gives a full audit trail with zero data loss.

---

## 6. Tech Stack

| Layer | Technology | Reasoning |
|---|---|---|
| Backend | Ruby on Rails 7.1 (API mode) | As per role requirement; mature, convention-over-configuration, excellent ORM |
| Database | SQLite3 | Zero-infrastructure, runs anywhere, sufficient for 10K employees + analytics |
| Frontend | React + TypeScript + Vite | Fast builds, strong typing, component-based |
| UI Library | Tailwind CSS + custom shadcn-style components | Polished, accessible, no heavy runtime |
| Charts | Recharts | Lightweight, composable, React-native |
| State / Fetching | TanStack Query (React Query) | Server state caching, stale-while-revalidate, pagination |
| Testing | RSpec + FactoryBot + Shoulda Matchers | Rails-idiomatic, expressive, fast |

---

## 7. What We Are Deliberately Leaving Out

| Feature | Reason Omitted |
|---|---|
| Authentication / SSO | Significant scope increase. This is an internal HR tool assumed to run behind a corporate network. Auth can be layered on with Devise + Doorkeeper in a future sprint. |
| Role-based access control | Single persona (HR Manager) in this release. RBAC adds complexity without user value at this stage. |
| Payroll processing / payslips | That is a separate product domain (integrates with payroll vendors). Out of scope. |
| Benefits, equity, RSUs | Compensation beyond base + bonus is a phase 2 feature. |
| Real-time currency conversion | Live FX rates would require a third-party API key and add cost/complexity. Salaries are stored in original currency; comparisons are approximate. |
| Bulk import / CSV upload | Useful for migration but high edge-case surface area. Data is seeded programmatically. |
| Employee self-service portal | This release targets HR Manager only. Employee-facing views are a separate product. |
| Audit logs UI | Records exist in the DB (created_by field, timestamps) but a dedicated audit log UI is deferred. |
| Notifications / alerts | Out of scope for MVP. |

---

## 8. Non-Functional Requirements

| Concern | Approach |
|---|---|
| Performance | DB indexes on `employee_id`, `email`, `status`, `country`, `department_id`, `effective_date`. Seed tested at 10K employees + 43K salary records. |
| Data integrity | Foreign keys, NOT NULL constraints, unique indexes on email and employee_id, model-level validations. |
| Pagination | All list endpoints paginated (default 25/page) via Kaminari. Total count exposed in response headers. |
| Test coverage | 56 RSpec tests covering models (validations, scopes, business logic) and API request specs (happy path + error cases). |
| Seed data | Realistic: 13 departments, 10 countries, 10 currencies, weighted job titles per department, annual raise history. |

---

## 9. Future Roadmap (Phase 2)

1. Authentication (Devise + JWT)
2. CSV import with column mapping
3. Bulk salary update (% raise across department or grade)
4. Compensation benchmarking (percentile bands)
5. Headcount trend charts (12-month rolling)
6. Export to Excel / PDF
7. Audit log UI
