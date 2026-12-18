# SalaryAnalyticsService
#
# Encapsulates all compensation analytics business logic.
# Controller is thin — it calls a service method and renders JSON.
#
# Design decisions:
# - All cross-country comparisons use USD equivalent (base_salary * fx_rate)
# - Within-group comparisons only (title+level+country) to avoid country-mix bias
# - Percentiles computed in Ruby (SQLite lacks PERCENTILE_CONT)
# - Single JOIN to salary_records to avoid double-counting historical rows
class SalaryAnalyticsService
  # ── Core USD salary fetch ────────────────────────────────────────────────

  # Returns array of hashes with USD-normalized salary data for active employees.
  # Single query — one JOIN to salary_records (end_date IS NULL only).
  def self.current_usd_salaries
    SalaryRecord.current
      .joins("INNER JOIN employees ON employees.id = salary_records.employee_id")
      .joins("LEFT JOIN fx_rates ON fx_rates.currency = employees.currency")
      .joins("LEFT JOIN departments ON departments.id = employees.department_id")
      .where(employees: { status: "active" })
      .pluck(
        Arel.sql("employees.id"),
        Arel.sql("employees.first_name || ' ' || employees.last_name"),
        Arel.sql("employees.job_title"),
        Arel.sql("employees.gender"),
        Arel.sql("employees.country"),
        Arel.sql("departments.name"),
        Arel.sql("salary_records.pay_grade"),
        Arel.sql("employees.currency"),
        Arel.sql("salary_records.base_salary"),
        Arel.sql("salary_records.bonus"),
        Arel.sql("salary_records.base_salary * COALESCE(fx_rates.usd_rate, 1.0)"),
        Arel.sql("salary_records.bonus * COALESCE(fx_rates.usd_rate, 1.0)")
      )
      .map do |r|
        {
          id:            r[0],
          full_name:     r[1],
          job_title:     r[2],
          gender:        r[3],
          country:       r[4],
          department:    r[5],
          pay_grade:     r[6],
          currency:      r[7],
          local_salary:  r[8].to_f,
          local_bonus:   r[9].to_f,
          salary_usd:    r[10].to_f.round(2),
          bonus_usd:     r[11].to_f.round(2),
        }
      end
  end

  # ── Overview KPIs ────────────────────────────────────────────────────────

  def self.overview
    rows = current_usd_salaries
    total_active    = rows.size
    total_headcount = Employee.count
    new_this_month  = Employee.where(hire_date: Date.today.beginning_of_month..Date.today).count
    avg_tenure      = Employee.active
                              .average("julianday('now') - julianday(hire_date)")
                              .to_f / 365.25

    annual_payroll_usd = rows.sum { |r| r[:salary_usd] }.round(2)
    annual_bonus_usd   = rows.sum { |r| r[:bonus_usd] }.round(2)
    avg_salary_usd     = total_active > 0 ? (annual_payroll_usd / total_active).round(2) : 0

    {
      total_active_employees: total_active,
      total_headcount:        total_headcount,
      new_hires_this_month:   new_this_month,
      average_tenure_years:   avg_tenure.round(1),
      average_salary_usd:     avg_salary_usd,
      annual_payroll_usd:     annual_payroll_usd,
      annual_bonus_usd:       annual_bonus_usd,
      departments_count:      Department.count,
      countries_count:        rows.map { |r| r[:country] }.uniq.size,
    }
  end

  # ── Salary Distribution ──────────────────────────────────────────────────

  def self.salary_distribution
    usd_salaries = current_usd_salaries.map { |r| r[:salary_usd] }
    ranges = [
      { label: "< $30K",      min: 0,       max: 30_000  },
      { label: "$30K–$60K",   min: 30_000,  max: 60_000  },
      { label: "$60K–$90K",   min: 60_000,  max: 90_000  },
      { label: "$90K–$120K",  min: 90_000,  max: 120_000 },
      { label: "$120K–$150K", min: 120_000, max: 150_000 },
      { label: "$150K–$200K", min: 150_000, max: 200_000 },
      { label: "> $200K",     min: 200_000, max: Float::INFINITY },
    ]
    ranges.map do |r|
      count = usd_salaries.count { |s| r[:max] == Float::INFINITY ? s >= r[:min] : s >= r[:min] && s < r[:max] }
      { label: r[:label], count: count, min: r[:min], max: r[:max] }
    end
  end

  # ── Department Breakdown ─────────────────────────────────────────────────

  def self.department_breakdown
    rows = current_usd_salaries
    rows.group_by { |r| r[:department] }.map do |dept_name, members|
      sals = members.map { |r| r[:salary_usd] }
      {
        department:        dept_name,
        headcount:         members.size,
        avg_salary_usd:    (sals.sum / sals.size).round(2),
        total_payroll_usd: sals.sum.round(2),
        min_salary_usd:    sals.min.round(2),
        max_salary_usd:    sals.max.round(2),
      }
    end.sort_by { |d| -d[:headcount] }
  end

  # ── Country Breakdown ────────────────────────────────────────────────────
  # Fixed: single JOIN (no double-count), COUNT is natural group size

  def self.country_breakdown
    rows = current_usd_salaries
    rows.group_by { |r| r[:country] }.map do |country, members|
      sals = members.map { |r| r[:salary_usd] }
      {
        country:           country,
        headcount:         members.size,
        avg_salary_usd:    (sals.sum / sals.size).round(2),
        total_payroll_usd: sals.sum.round(2),
        min_salary_usd:    sals.min.round(2),
        max_salary_usd:    sals.max.round(2),
      }
    end.sort_by { |d| -d[:headcount] }
  end

  # ── Gender Pay Gap ───────────────────────────────────────────────────────
  # Compare within title+level+country to remove country-mix bias

  def self.gender_pay_gap
    rows = current_usd_salaries.reject { |r| r[:gender].blank? }

    # Org-wide averages (for display)
    by_gender = rows.group_by { |r| r[:gender] }.map do |gender, members|
      sals = members.map { |r| r[:salary_usd] }
      { gender: gender, headcount: members.size, avg_salary_usd: (sals.sum / sals.size).round(2) }
    end

    male_avg   = by_gender.find { |d| d[:gender] == "male" }&.dig(:avg_salary_usd) || 0
    female_avg = by_gender.find { |d| d[:gender] == "female" }&.dig(:avg_salary_usd) || 0
    org_gap    = male_avg > 0 ? (((male_avg - female_avg) / male_avg) * 100).round(1) : 0

    # Within-group gap (title + pay_grade + country) — removes country-mix bias
    within_group_gaps = []
    rows.group_by { |r| [r[:job_title], r[:pay_grade], r[:country]] }.each do |group_key, members|
      next if members.size < 5
      male_sals   = members.select { |r| r[:gender] == "male" }.map { |r| r[:salary_usd] }
      female_sals = members.select { |r| r[:gender] == "female" }.map { |r| r[:salary_usd] }
      next if male_sals.size < 3 || female_sals.size < 3

      m_med = percentile(male_sals.sort, 50)
      f_med = percentile(female_sals.sort, 50)
      gap   = m_med > 0 ? (((m_med - f_med) / m_med) * 100).round(1) : 0

      within_group_gaps << {
        job_title:    group_key[0],
        pay_grade:    group_key[1],
        country:      group_key[2],
        male_median:  m_med.round(2),
        female_median: f_med.round(2),
        gap_pct:      gap,
        sample_size:  members.size,
      }
    end

    {
      by_gender:             by_gender,
      org_gap_percentage:    org_gap,
      within_group_gaps:     within_group_gaps.sort_by { |g| -g[:gap_pct].abs }.first(10),
      note: "org_gap_percentage is influenced by country mix. within_group_gaps compares within same title+level+country.",
    }
  end

  # ── Top Earners ──────────────────────────────────────────────────────────

  def self.top_earners(limit: 10)
    current_usd_salaries
      .sort_by { |r| -r[:salary_usd] }
      .first(limit)
      .map do |r|
        r.merge(
          base_salary:     r[:local_salary],
          base_salary_usd: r[:salary_usd],
          bonus:           r[:local_bonus],
        )
      end
  end

  # ── Pay Insights ─────────────────────────────────────────────────────────
  # Compares within title+level+country to avoid mixing apples and oranges

  def self.pay_insights(group_by: "department")
    rows = current_usd_salaries

    group_key = case group_by
      when "country"   then :country
      when "job_title" then :job_title
      else :department
    end

    stats = rows.group_by { |r| r[group_key] }.map do |group_name, members|
      next nil if members.empty?
      salaries = members.map { |m| m[:salary_usd] }.sort
      {
        group:      group_name,
        headcount:  salaries.size,
        min:        salaries.first.round(2),
        max:        salaries.last.round(2),
        mean:       (salaries.sum / salaries.size).round(2),
        median:     percentile(salaries, 50).round(2),
        p25:        percentile(salaries, 25).round(2),
        p75:        percentile(salaries, 75).round(2),
        p90:        percentile(salaries, 90).round(2),
        outliers:   find_outliers(members),
        gender_gap: within_group_gender_gap(members),
      }
    end.compact.sort_by { |s| -(s[:headcount]) }

    # Underpaid: within title+level+country (not across countries)
    underpaid = []
    rows.group_by { |r| [r[:job_title], r[:pay_grade], r[:country]] }.each do |_, group|
      next if group.size < 5
      sals = group.map { |r| r[:salary_usd] }.sort
      p25  = percentile(sals, 25)
      group.each do |emp|
        if emp[:salary_usd] < p25 * 0.85
          underpaid << emp.slice(:id, :full_name, :job_title, :pay_grade, :country, :salary_usd)
                          .merge(p25_for_group: p25.round(2))
        end
      end
    end

    {
      group_by:  group_by,
      stats:     stats,
      underpaid: underpaid.sort_by { |e| e[:salary_usd] }.first(20),
    }
  end

  # ── Headcount Trend ──────────────────────────────────────────────────────

  def self.headcount_trend
    (11).downto(0).map do |i|
      date = i.months.ago
      {
        month:  date.strftime("%b %Y"),
        hired:  Employee.where("hire_date <= ?", date.end_of_month).count,
        active: Employee.where(status: "active").where("hire_date <= ?", date.end_of_month).count,
      }
    end
  end

  # ── Compensation Bands ───────────────────────────────────────────────────

  def self.compensation_bands
    current_usd_salaries
      .group_by { |r| [r[:department], r[:pay_grade]] }
      .map do |(dept, grade), members|
        sals = members.map { |r| r[:salary_usd] }
        {
          department:     dept,
          pay_grade:      grade,
          count:          members.size,
          avg_salary_usd: (sals.sum / sals.size).round(2),
          min_salary_usd: sals.min.round(2),
          max_salary_usd: sals.max.round(2),
        }
      end
  end

  # ── Private Helpers ──────────────────────────────────────────────────────

  def self.percentile(sorted_array, pct)
    return 0 if sorted_array.empty?
    return sorted_array.first.to_f if sorted_array.size == 1
    rank  = (pct / 100.0) * (sorted_array.size - 1)
    lower = sorted_array[rank.floor].to_f
    upper = sorted_array[rank.ceil].to_f
    lower + (upper - lower) * (rank - rank.floor)
  end

  def self.find_outliers(members)
    return [] if members.size < 5
    salaries = members.map { |m| m[:salary_usd] }
    mean     = salaries.sum / salaries.size
    variance = salaries.sum { |s| (s - mean)**2 } / salaries.size
    std_dev  = Math.sqrt(variance)
    return [] if std_dev < 1

    members.select { |m| (m[:salary_usd] - mean).abs > 2 * std_dev }
           .map { |m| m.slice(:id, :full_name, :job_title, :salary_usd) }
  end

  def self.within_group_gender_gap(members)
    return nil if members.size < 5
    male_sals   = members.select { |m| m[:gender] == "male" }.map { |m| m[:salary_usd] }
    female_sals = members.select { |m| m[:gender] == "female" }.map { |m| m[:salary_usd] }
    return nil if male_sals.size < 3 || female_sals.size < 3

    m_med = percentile(male_sals.sort, 50)
    f_med = percentile(female_sals.sort, 50)
    gap   = m_med > 0 ? (((m_med - f_med) / m_med) * 100).round(1) : 0
    { male_median: m_med.round(2), female_median: f_med.round(2), gap_pct: gap,
      male_count: male_sals.size, female_count: female_sals.size }
  end

  private_class_method :percentile, :find_outliers, :within_group_gender_gap
end
