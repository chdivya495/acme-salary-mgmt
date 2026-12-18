# Design Document

## System Architecture

```
┌──────────────────────────────────────────────────────┐
│                   React Frontend                      │
│  TanStack Query · React Router · Recharts · Tailwind  │
│              localhost:5173                           │
└────────────────────────┬─────────────────────────────┘
                         │ HTTP/JSON (REST)
┌────────────────────────▼─────────────────────────────┐
│               Rails 7.1 API (API mode)                │
│         Namespaced routes · Rescue-based errors       │
│                 localhost:3001                        │
└────────────────────────┬─────────────────────────────┘
                         │ ActiveRecord ORM
┌────────────────────────▼─────────────────────────────┐
│                   SQLite3 Database                    │
│   departments · employees · salary_records · fx_rates │
└──────────────────────────────────────────────────────┘
```

## Data Model

### Core Tables

**departments**
```
id | name | description | timestamps
```

**employees**
```
id | employee_id (ACME-XXXXX) | first_name | last_name | email
   | hire_date | job_title | employment_type | status | gender
   | department_id (FK) | country | city | currency | timestamps
```

**salary_records**
```
id | employee_id (FK) | base_salary | bonus | currency
   | effective_date | end_date (NULL = current) | pay_grade
   | notes | created_by | timestamps
```

**fx_rates**
```
id | currency | usd_rate | as_of | timestamps
```

## Key Design Decisions

### 1. Salary History as Immutable Log

Salary changes are **append-only**. Each change creates a new `SalaryRecord` with an `effective_date`. The previous record gets an `end_date` set via `before_save` callback.

```
effective_date  end_date     base_salary  currency
2021-03-01     2022-02-28   ₹3,200,000   INR      ← historical
2022-03-01     2023-02-28   ₹3,680,000   INR      ← historical  (+15%)
2023-03-01     NULL          ₹4,100,000   INR      ← current
```

**Why:** Full audit trail with zero extra complexity for the HR Manager. `end_date IS NULL` → current record is a simple query.

### 2. Currency Stored Locally, Compared in USD

Salaries are stored in local currency (`base_salary`, `currency`). The `fx_rates` table provides conversion multipliers. Analytics always compute USD equivalents inline:

```sql
salary_records.base_salary * COALESCE(fx_rates.usd_rate, 1.0)
```

**Why:** Preserves the HR Manager's native currency view while enabling meaningful cross-country comparisons.

### 3. Soft Delete for Employees

`DELETE /employees/:id` sets `status = "terminated"`. Records are never hard-deleted.

**Why:** Salary history references the employee. Hard deleting would orphan history. Termination is also the accurate business event.

### 4. Analytics Computed in SQL, Percentiles in Ruby

Aggregates (AVG, SUM, MIN, MAX, COUNT) are computed in a single SQL query per endpoint. Percentiles (P25/P75/P90) require sorted arrays and are computed in Ruby after the SQL fetch.

**Why:** SQLite lacks a native `PERCENTILE_CONT` function. For the data size (8K–10K rows) this is fast enough (~100ms). On PostgreSQL, all of this would be SQL.

### 5. API Versioning

All routes are namespaced under `/api/v1/`. This is convention-enforced — adding v2 is a new controller namespace, no routing changes needed.

## Frontend Architecture

```
src/
├── api/        ← Axios client, one function per endpoint, fully typed
├── types/      ← TypeScript interfaces matching API responses
├── lib/        ← Pure utils: formatCurrency, formatDate, cn()
├── components/
│   ├── ui/     ← Primitive components (Button, Card, Badge, Input)
│   ├── layout/ ← Sidebar navigation shell
│   └── employees/ ← Domain-specific modals
└── pages/      ← Route-level components (one per route)
```

### Data Fetching Pattern

TanStack Query manages all server state. The `queryKey` includes filter params — changing filters automatically triggers a refetch:

```ts
const { data } = useQuery({
  queryKey: ["employees", filters],  // ← filters change → auto-refetch
  queryFn: () => getEmployees(filters),
  placeholderData: (prev) => prev,   // ← keeps stale data visible during refetch
});
```

Mutations invalidate the relevant query cache on success, so the UI updates without a page reload.
