# ACME Salary Management — Requirements

**Goal:** Replace Excel-based salary management with a web app that lets the HR Manager view, manage, and analyse compensation for 10,000 employees across multiple countries.

---

## Scope & Features

| Area | Features |
|---|---|
| **Employee management** | List (search, filter, sort, paginate); profile; add with mandatory salary; edit; soft-terminate |
| **Salary history** | Append-only records (effective_date → end_date); auto-close on new entry; backdated record guard |
| **Multi-currency** | Salaries stored in local currency; `fx_rates` table for USD normalization; comparisons always in USD |
| **Analytics** | Dashboard KPIs; salary distribution; dept/country breakdown; gender pay gap; top earners; headcount trend |
| **Pay Insights** | P25/Median/P75/P90 by dept/country/title; outliers (±2σ); underpaid list; within-group gender gap |
| **Departments** | List with headcount + avg salary; clickable → filtered employee list |

---

## Deliberately Left Out

| Feature | Reason |
|---|---|
| **Authentication** | Single persona, internal tool. In production: SSO + RBAC + audit log. Explicitly a decision, not an oversight. |
| **Payroll processing** | Different product domain (Workday, ADP). |
| **Live FX rates** | Static rates in `fx_rates` table are sufficient for comparison. `as_of` date documents capture time. |
| **CSV import** | Adds ~4h of edge-case handling. Data is seeded programmatically. |
| **Employee self-service** | Out of scope for HR Manager persona. |

---

## Stack

- **Backend:** Ruby on Rails 7.1 (API mode) · SQLite3 · Kaminari
- **Frontend:** React + TypeScript + Vite · Tailwind CSS · TanStack Query · Recharts
- **Tests:** RSpec + FactoryBot + Shoulda Matchers (74 examples, 0 failures)
- **Seed:** 10,000 employees, deterministic (`srand(42)`), ~30s via `insert_all!`
