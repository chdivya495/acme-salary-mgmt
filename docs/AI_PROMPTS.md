# AI Prompts & Usage Log

This document captures the key prompts used during development and, critically, where the AI was wrong and how I caught it.

---

## Key Prompts Used

### 1. Initial Architecture Decision
> "I need to build employee salary management software for 10,000 employees across multiple countries. Backend in Ruby on Rails API mode with SQLite. What should the data model look like, and what are the tradeoffs of storing salaries in local currency vs USD?"

**What it got right:** Suggested the salary history model (append-only records with effective_date/end_date) rather than a mutable salary field. This was the right call.

**What I changed:** The AI initially suggested storing a `usd_equivalent` column pre-computed in the salary record. I rejected this — it would become stale when FX rates change. Instead I store local currency + a separate `fx_rates` table and compute USD at query time.

---

### 2. Seed Script Design
> "Write a seed script for 10,000 employees across 10 countries with realistic local-currency salaries. Use weighted distributions for countries and departments. Make it deterministic with srand(42). Use insert_all! for performance."

**What it got right:** The weighted sampling logic, `insert_all!` for bulk inserts, staggered salary history per employee tenure.

**What I caught:** The initial seed generated USD-scale numbers for all countries. India was seeded with `base_salary: 90_000` with currency `INR` — which would be ₹90,000 (~$1,100), not a realistic Indian tech salary. I corrected this by computing local amounts using a `local_mult` factor (e.g. India `local_mult: 25.0` → `USD 90,000 × 25 = ₹2,250,000`).

---

### 3. Analytics Controller
> "Build 8 analytics endpoints in Rails for a salary management system. All comparisons must use USD equivalents via a JOIN on fx_rates. Include: overview KPIs, salary distribution buckets, department breakdown, country breakdown, gender pay gap, top earners ranked by USD equivalent."

**What it got right:** The SQL join pattern, the structure of each endpoint, the gender pay gap calculation.

**What it got wrong:** Used SQL column aliases (`base_salary_usd`) in aggregate functions (`AVG(base_salary_usd)`). SQLite does not support referencing computed aliases in the same SELECT's aggregate functions. The fix was to either use a subquery or compute aggregates in Ruby after a `pluck`. I chose `pluck` for simplicity.

**How I caught it:** The server returned `SQLite3::SQLException: no such column: base_salary_usd` on the first API test.

---

### 4. React Frontend Architecture
> "Build a React TypeScript frontend with TanStack Query, React Router, Tailwind CSS, and Recharts for this salary management system. Use a sidebar layout. Pages: Dashboard, Employees list (paginated, filterable), Employee Detail with salary history, Analytics with charts, Departments."

**What it got right:** Component structure, TanStack Query patterns, the paginated employee table with filter state.

**What I caught:** The AI used `keepPreviousData: true` which is deprecated in TanStack Query v5. The correct option is `placeholderData: (prev) => prev`. Also used Recharts tooltip with typed `Formatter` callback which failed TypeScript compilation — I replaced with custom tooltip components.

---

### 5. Pay Insights Endpoint
> "Add a pay_insights endpoint that returns percentile statistics (P25, median, P75, P90), outliers (>2 std deviations from mean), gender pay gap within groups, and an underpaid list (employees below P25 of their job title). Group by department, country, or job_title."

**What it got right:** The percentile algorithm (linear interpolation), the outlier detection using standard deviation, the underpaid list logic.

**What I added:** The AI's outlier detection returned the full employee record. I scoped it to only return `{id, full_name, job_title, salary_usd}` to avoid leaking sensitive data in nested responses.

---

### 6. UI Design
> "Redesign the UI to be modern and attractive for a demo. Use a dark indigo gradient sidebar, gradient KPI cards, animated fade-in rows, and professional chart styling."

**What it got right:** The design system (CSS custom properties, Tailwind config, Inter font), the sidebar gradient, stagger animations.

**What I caught:** Unused imports (`AreaChart`, `Area`, `Legend`, `RadarChart`) that caused TypeScript errors. Also the `Card` component was missing `onClick` and `style` props needed by the Departments page — added them.

---

## AI-Assisted vs Manual

| Task | AI contribution | Manual work |
|---|---|---|
| Data model design | Suggested structure | Corrected currency approach |
| Seed script | Wrote 80% | Fixed local-currency multipliers |
| Analytics SQL | Wrote queries | Fixed SQLite alias bug, rewrote aggregates |
| Frontend pages | Wrote 90% | Fixed deprecated TanStack Query API, TypeScript errors |
| UI design system | Generated CSS/Tailwind | Reviewed and adjusted design tokens |
| Test specs | Wrote 90% | Fixed hire_date validation edge cases in fixtures |
| Docs | Drafted content | Rewrote with actual observed values and decisions |

---

## Summary

The AI was most useful for:
- Boilerplate (migrations, model validations, controller structure)
- Generating realistic seed data patterns
- Writing repetitive frontend components

The AI required correction on:
- Database-specific SQL behavior (SQLite alias limitations)
- Deprecated library APIs (TanStack Query v5)
- Domain correctness (local currency salary ranges)
- Security scoping (what to include in nested responses)

The pattern that worked best: **generate a working skeleton, then review every output against the actual runtime behavior**. The first API test for each endpoint was always the real check.
