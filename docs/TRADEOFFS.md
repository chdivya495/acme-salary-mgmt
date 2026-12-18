# Trade-offs

## 1. SQLite vs PostgreSQL

**Chose SQLite.**

| | SQLite | PostgreSQL |
|---|---|---|
| Setup | Zero — file on disk | Requires running server |
| Analytics | Lacks PERCENTILE_CONT, window functions | Full SQL analytics functions |
| Concurrency | Single writer | Full MVCC, concurrent writes |
| Scale | ~100K rows fine, 1M+ degrades | Millions of rows, horizontal scale |

**Decision:** For a single-user HR tool demoed locally with 10K employees, SQLite is the right call. It eliminates infrastructure friction entirely. The tradeoff is that percentile calculations move to Ruby, which is acceptable at this scale.

**Migration path:** Switch `database.yml` to `adapter: postgresql`, run the same migrations. The only code change is replacing `julianday()` (SQLite-specific) with `EXTRACT(EPOCH FROM ...)` in the tenure calculation.

---

## 2. No Authentication

**Deliberately out of scope.**

Salary data is sensitive. In production, this system must have:
- SSO integration (SAML/OIDC with the company's identity provider)
- RBAC: HR Manager (full), Finance (read-only salary), Manager (own team only)
- Session tokens, not cookies (API mode)
- Audit logging of every read and write

**Decision:** Implementing auth correctly takes more time than the entire rest of this system. For a single-persona demo tool on a local network, it is explicitly not built. This is documented as a deliberate decision, not an oversight.

---

## 3. Static FX Rates vs Live Exchange Rates

**Chose static rates as of December 2024.**

Live FX rates would require:
- A third-party API key (ExchangeRate-API, Open Exchange Rates)
- Rate caching and refresh strategy
- Handling API downtime gracefully
- Cost (most APIs have request limits on free tiers)

**Decision:** The purpose of FX rates here is to normalize for comparison, not for financial accounting. Static rates are stored in the `fx_rates` table (not hardcoded), so updating them is a one-line DB operation. The `as_of` date column documents when the rates were captured.

---

## 4. Percentiles Computed in Ruby, Not SQL

**SQLite limitation.**

PostgreSQL supports `PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY salary)`. SQLite does not. Rather than add a SQLite extension or store percentiles pre-computed, we fetch the salary array for each group and compute percentiles in Ruby.

**Cost:** For 13 departments × ~650 employees each, this is ~8,500 float operations. Under 10ms in practice.

**Migration path:** On PostgreSQL, this becomes a single SQL query with window functions. The Ruby implementation in `analytics_controller.rb` can be replaced directly.

---

## 5. Monorepo vs Separate Repos

**Chose monorepo.**

One git repo with `backend/` and `frontend/` subdirectories. Simpler for a demo, easier to review commit history, no cross-repo dependency management.

**Tradeoff:** In production, separate repos allow independent deployment pipelines, different CI/CD cadences, and cleaner access control. The right call at that stage.

---

## 6. No CSV Import/Export

**Left out deliberately.**

CSV import with column mapping and row-level validation would meaningfully improve the HR migration story (coming from Excel). It is excluded because:
- It requires careful error handling (duplicate emails, invalid dates, missing required fields)
- The data is already seeded programmatically
- It would take longer to do correctly than it adds to the demo

**Effort if added:** ~4 hours. Would use the `roo` gem for parsing and return a row-by-row error response.

---

## 7. Rails API Mode vs Full Rails

**Chose API mode.**

No views, no asset pipeline, no session middleware. ~40% smaller boot time. All communication is JSON.

**Tradeoff:** Cannot render server-side HTML if needed in the future. Given the React frontend, this is not a concern.
