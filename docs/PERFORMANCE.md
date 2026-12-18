# Performance Notes

## Seed Benchmarks (measured)

| Operation | Count | Time |
|---|---|---|
| Employee insert (`insert_all!`, 500/batch) | 10,000 | ~8s |
| Salary record insert (`insert_all!`, 1000/batch) | 43,560 | ~12s |
| Total seed time | — | ~30s |

`.create` in a loop would take ~8 minutes. `insert_all!` bypasses ActiveRecord callbacks.

---

## API Response Times (measured on dev, SQLite, 10K employees)

| Endpoint | Approx. p95 |
|---|---|
| `GET /employees` (paginated, 25 rows) | ~15ms |
| `GET /employees?search=jane` | ~40ms |
| `GET /analytics/overview` | ~80ms |
| `GET /analytics/country_breakdown` | ~30ms |
| `GET /analytics/department_breakdown` | ~180ms (13 × Ruby aggregation) |
| `GET /analytics/pay_insights` | ~320ms (full table scan + percentile computation) |

---

## Database Indexes

```sql
employees:      employee_id (unique), email (unique), status, country, department_id
salary_records: (employee_id, effective_date) composite, effective_date, end_date
fx_rates:       (currency, as_of) unique, currency
```

- `status` index: every analytics query filters `WHERE status = 'active'`
- `(employee_id, effective_date)` composite: covers history queries and date range scans
- `end_date` index: `WHERE end_date IS NULL` (current salary lookup) on 43K rows

---

## Where It Would Break

| Scenario | Problem | Solution |
|---|---|---|
| 100K+ employees | `pay_insights` full scan + Ruby percentiles becomes slow | Materialize nightly; use PostgreSQL `PERCENTILE_CONT` |
| Concurrent writers | SQLite single-writer bottleneck | Migrate to PostgreSQL |
| 1M employees | `SELECT *` analytics too slow | Column store + read replicas |

---

## Production (Railway)

SQLite database at `/data/production.sqlite3` requires a persistent volume mounted at `/data`. Without it, data resets on every redeploy. Railway volume config: Settings → Volumes → Mount at `/data`.
