# Performance Notes

## Seed Benchmarks

| Operation | Count | Time |
|---|---|---|
| Employee insert (insert_all! batches of 500) | 10,000 | ~8s |
| Salary record insert (insert_all! batches of 1000) | 43,560 | ~12s |
| Total seed run time | — | ~30s |

Using `.create` in a loop would take ~8 minutes. `insert_all!` bypasses ActiveRecord callbacks and validations, reducing it to ~30 seconds. The seed is called only once at setup, so this is acceptable.

---

## Database Indexes

```sql
-- employees
CREATE UNIQUE INDEX ON employees (employee_id);
CREATE UNIQUE INDEX ON employees (email);
CREATE INDEX ON employees (status);         -- filter: active, terminated
CREATE INDEX ON employees (country);        -- filter and group-by
CREATE INDEX ON employees (department_id);  -- foreign key + filter

-- salary_records
CREATE INDEX ON salary_records (employee_id, effective_date);  -- history queries
CREATE INDEX ON salary_records (effective_date);               -- date range scans
CREATE INDEX ON salary_records (end_date);                     -- current record: WHERE end_date IS NULL

-- fx_rates
CREATE UNIQUE INDEX ON fx_rates (currency, as_of);
CREATE INDEX ON fx_rates (currency);  -- JOIN on currency
```

**Why each index exists:**

- `employees.status` — every analytics query filters `WHERE status = 'active'`
- `employees.country` — country breakdown groups by this column
- `salary_records (employee_id, effective_date)` — composite covers both employee history queries and date range scans in a single seek
- `fx_rates.currency` — joined on every analytics query that converts to USD

---

## Query Performance on 10K Employees

Measured on a 2024 MacBook (SQLite in-process):

| Endpoint | Approx. p95 latency |
|---|---|
| `GET /employees` (paginated, 25 rows) | ~15ms |
| `GET /employees?search=...` | ~40ms |
| `GET /analytics/overview` | ~80ms |
| `GET /analytics/country_breakdown` | ~30ms |
| `GET /analytics/department_breakdown` | ~200ms (13 × subquery in Ruby) |
| `GET /analytics/pay_insights` | ~300ms (full table scan + Ruby percentiles) |

---

## Where It Would Break

| Scenario | Problem | Solution |
|---|---|---|
| 100K+ employees | `pay_insights` does a full table scan; Ruby percentile computation becomes slow | Materialize percentile results nightly; use PostgreSQL `PERCENTILE_CONT` |
| 1M employees | SQLite single-writer becomes a bottleneck; `select *` in analytics is too slow | Migrate to PostgreSQL; add read replicas; use column store for analytics |
| Concurrent HR managers | SQLite allows only one writer at a time | PostgreSQL with MVCC handles concurrent writes natively |
| Live FX rates | Static rates drift over time | Add a `FxRateRefreshJob` that calls an exchange rate API daily |

---

## What Would Change at Scale

1. **Database:** PostgreSQL instead of SQLite. The ActiveRecord layer abstracts most of this — only SQLite-specific SQL (`julianday`, Ruby percentiles) needs updating.

2. **Analytics queries:** Pre-compute and cache department/country breakdowns in a `analytics_snapshots` table. Regenerate hourly via a background job. The API reads from the cache.

3. **Search:** Add a `pg_trgm` index for fuzzy name/email search, or integrate Elasticsearch for full-text search across 1M employees.

4. **Connection pooling:** Add PgBouncer or use Rails' built-in connection pool tuning.

5. **Frontend:** Add virtual scrolling for the employee table (react-virtual) if rendering 100+ rows becomes janky.
