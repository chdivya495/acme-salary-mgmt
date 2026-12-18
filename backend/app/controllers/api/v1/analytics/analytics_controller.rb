module Api
  module V1
    module Analytics
      class AnalyticsController < BaseController

        # GET /api/v1/analytics/overview
        def overview
          total_active    = Employee.active.count
          total_headcount = Employee.count
          new_this_month  = Employee.where(hire_date: Date.today.beginning_of_month..Date.today).count
          avg_tenure      = Employee.active.average("julianday('now') - julianday(hire_date)").to_f / 365.25

          # Compute USD totals in Ruby (SQLite can't alias in aggregates)
          rows = SalaryRecord.current
            .joins(:employee)
            .joins("LEFT JOIN fx_rates ON fx_rates.currency = employees.currency")
            .where(employees: { status: "active" })
            .pluck(
              Arel.sql("salary_records.base_salary * COALESCE(fx_rates.usd_rate, 1.0)"),
              Arel.sql("salary_records.bonus * COALESCE(fx_rates.usd_rate, 1.0)")
            )

          count = rows.size
          annual_payroll_usd = rows.sum(&:first).round(2)
          annual_bonus_usd   = rows.sum(&:last).round(2)
          avg_salary_usd     = count > 0 ? (annual_payroll_usd / count).round(2) : 0

          render json: {
            total_active_employees: total_active,
            total_headcount:        total_headcount,
            new_hires_this_month:   new_this_month,
            average_tenure_years:   avg_tenure.round(1),
            average_salary_usd:     avg_salary_usd,
            annual_payroll_usd:     annual_payroll_usd,
            annual_bonus_usd:       annual_bonus_usd,
            departments_count:      Department.count,
            countries_count:        Employee.active.distinct.count(:country)
          }
        end

        # GET /api/v1/analytics/salary_distribution
        def salary_distribution
          ranges = [
            { label: "< $30K",      min: 0,       max: 30_000  },
            { label: "$30K–$60K",   min: 30_000,  max: 60_000  },
            { label: "$60K–$90K",   min: 60_000,  max: 90_000  },
            { label: "$90K–$120K",  min: 90_000,  max: 120_000 },
            { label: "$120K–$150K", min: 120_000, max: 150_000 },
            { label: "$150K–$200K", min: 150_000, max: 200_000 },
            { label: "> $200K",     min: 200_000, max: Float::INFINITY },
          ]

          usd_salaries = SalaryRecord.current
            .joins(:employee)
            .joins("LEFT JOIN fx_rates ON fx_rates.currency = employees.currency")
            .where(employees: { status: "active" })
            .pluck(Arel.sql("salary_records.base_salary * COALESCE(fx_rates.usd_rate, 1.0)"))

          distribution = ranges.map do |range|
            count = usd_salaries.count do |s|
              range[:max] == Float::INFINITY ? s >= range[:min] : s >= range[:min] && s < range[:max]
            end
            { label: range[:label], count: count, min: range[:min], max: range[:max] }
          end

          render json: { distribution: distribution }
        end

        # GET /api/v1/analytics/department_breakdown
        def department_breakdown
          data = Department.all.map do |dept|
            usd_vals = SalaryRecord.current
              .joins(:employee)
              .joins("LEFT JOIN fx_rates ON fx_rates.currency = employees.currency")
              .where(employees: { department_id: dept.id, status: "active" })
              .pluck(Arel.sql("salary_records.base_salary * COALESCE(fx_rates.usd_rate, 1.0)"))

            next nil if usd_vals.empty?
            {
              department:        dept.name,
              department_id:     dept.id,
              headcount:         usd_vals.size,
              avg_salary_usd:    (usd_vals.sum / usd_vals.size).round(2),
              total_payroll_usd: usd_vals.sum.round(2),
              min_salary_usd:    usd_vals.min.round(2),
              max_salary_usd:    usd_vals.max.round(2),
            }
          end.compact.sort_by { |d| -d[:headcount] }

          render json: { departments: data }
        end

        # GET /api/v1/analytics/country_breakdown
        def country_breakdown
          data = Employee.active
            .joins(salary_records: [])
            .joins("INNER JOIN salary_records sr ON sr.employee_id = employees.id AND sr.end_date IS NULL")
            .joins("LEFT JOIN fx_rates ON fx_rates.currency = employees.currency")
            .group("employees.country")
            .select("
              employees.country,
              COUNT(DISTINCT employees.id) as headcount,
              AVG(sr.base_salary * COALESCE(fx_rates.usd_rate, 1.0)) as avg_salary_usd,
              SUM(sr.base_salary * COALESCE(fx_rates.usd_rate, 1.0)) as total_payroll_usd
            ")
            .map do |r|
              {
                country:          r.country,
                headcount:        r.headcount.to_i,
                avg_salary_usd:   r.avg_salary_usd.to_f.round(2),
                total_payroll_usd: r.total_payroll_usd.to_f.round(2),
              }
            end.sort_by { |d| -d[:headcount] }

          render json: { countries: data }
        end

        # GET /api/v1/analytics/gender_pay_gap
        def gender_pay_gap
          data = Employee.active
            .joins("INNER JOIN salary_records sr ON sr.employee_id = employees.id AND sr.end_date IS NULL")
            .joins("LEFT JOIN fx_rates ON fx_rates.currency = employees.currency")
            .where.not(gender: [nil, ""])
            .group("employees.gender")
            .select("
              employees.gender,
              COUNT(employees.id) as headcount,
              AVG(sr.base_salary * COALESCE(fx_rates.usd_rate, 1.0)) as avg_salary_usd
            ")
            .map do |r|
              { gender: r.gender, headcount: r.headcount.to_i, avg_salary_usd: r.avg_salary_usd.to_f.round(2) }
            end

          male_avg   = data.find { |d| d[:gender] == "male" }&.dig(:avg_salary_usd) || 0
          female_avg = data.find { |d| d[:gender] == "female" }&.dig(:avg_salary_usd) || 0
          gap_pct    = male_avg > 0 ? (((male_avg - female_avg) / male_avg) * 100).round(1) : 0

          render json: { by_gender: data, pay_gap_percentage: gap_pct }
        end

        # GET /api/v1/analytics/top_earners
        def top_earners
          limit = [(params[:limit] || 10).to_i, 50].min

          rows = SalaryRecord.current
            .joins("INNER JOIN employees ON employees.id = salary_records.employee_id")
            .joins("LEFT JOIN fx_rates ON fx_rates.currency = employees.currency")
            .joins("LEFT JOIN departments ON departments.id = employees.department_id")
            .where(employees: { status: "active" })
            .order(Arel.sql("salary_records.base_salary * COALESCE(fx_rates.usd_rate, 1.0) DESC"))
            .limit(limit)
            .pluck(
              "employees.id",
              "employees.first_name",
              "employees.last_name",
              "employees.job_title",
              "employees.country",
              "departments.name",
              "salary_records.base_salary",
              "salary_records.bonus",
              "salary_records.currency",
              "salary_records.pay_grade",
              Arel.sql("salary_records.base_salary * COALESCE(fx_rates.usd_rate, 1.0)")
            )

          render json: {
            top_earners: rows.map do |r|
              {
                id:              r[0],
                full_name:       "#{r[1]} #{r[2]}",
                job_title:       r[3],
                country:         r[4],
                department:      r[5],
                base_salary:     r[6].to_f,
                bonus:           r[7].to_f,
                currency:        r[8],
                pay_grade:       r[9],
                base_salary_usd: r[10].to_f.round(2),
              }
            end
          }
        end

        # GET /api/v1/analytics/headcount_trend
        def headcount_trend
          months = (11).downto(0).map do |i|
            date = i.months.ago
            {
              month:  date.strftime("%b %Y"),
              hired:  Employee.where("hire_date <= ?", date.end_of_month).count,
              active: Employee.where(status: "active").where("hire_date <= ?", date.end_of_month).count,
            }
          end
          render json: { trend: months }
        end

        # GET /api/v1/analytics/compensation_bands
        def compensation_bands
          data = SalaryRecord.current
            .joins(employee: :department)
            .joins("LEFT JOIN fx_rates ON fx_rates.currency = salary_records.currency")
            .group("departments.name", "salary_records.pay_grade")
            .select("
              departments.name as dept_name,
              salary_records.pay_grade,
              COUNT(*) as count,
              AVG(salary_records.base_salary * COALESCE(fx_rates.usd_rate, 1.0)) as avg_salary_usd,
              MIN(salary_records.base_salary * COALESCE(fx_rates.usd_rate, 1.0)) as min_salary_usd,
              MAX(salary_records.base_salary * COALESCE(fx_rates.usd_rate, 1.0)) as max_salary_usd
            ")
            .map do |r|
              {
                department:    r.dept_name,
                pay_grade:     r.pay_grade,
                count:         r.count.to_i,
                avg_salary_usd: r.avg_salary_usd.to_f.round(2),
                min_salary_usd: r.min_salary_usd.to_f,
                max_salary_usd: r.max_salary_usd.to_f,
              }
            end

          render json: { bands: data }
        end

        # GET /api/v1/analytics/pay_insights
        def pay_insights
          group_by = params[:group_by] || "department"

          rows = SalaryRecord.current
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
              Arel.sql("salary_records.base_salary * COALESCE(fx_rates.usd_rate, 1.0)")
            )
            .map do |r|
              {
                id:         r[0],
                full_name:  r[1],
                job_title:  r[2],
                gender:     r[3],
                country:    r[4],
                department: r[5],
                pay_grade:  r[6],
                salary_usd: r[7].to_f.round(2),
              }
            end

          group_key = case group_by
            when "country"   then :country
            when "job_title" then :job_title
            else :department
          end

          grouped = rows.group_by { |r| r[group_key] }

          stats = grouped.map do |group_name, members|
            salaries = members.map { |m| m[:salary_usd] }.sort
            next nil if salaries.empty?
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
              gender_gap: gender_pay_gap_within(members),
            }
          end.compact.sort_by { |s| -(s[:headcount]) }

          underpaid = []
          rows.group_by { |r| r[:job_title] }.each do |_title, group|
            next if group.size < 5
            sals = group.map { |r| r[:salary_usd] }.sort
            p25  = percentile(sals, 25)
            group.each do |emp|
              underpaid << emp.merge(p25_for_title: p25.round(2)) if emp[:salary_usd] < p25 * 0.85
            end
          end

          render json: {
            group_by:  group_by,
            stats:     stats,
            underpaid: underpaid.sort_by { |e| e[:salary_usd] }.first(20),
          }
        end

        # Returns an AR relation with base_salary_usd and bonus_usd computed inline
        def usd_salary_query(employee_scope)
          # SQLite doesn't allow alias in aggregates, so we wrap in a subquery
          ids = employee_scope.pluck(:id)
          return SalaryRecord.none if ids.empty?

          SalaryRecord
            .joins("INNER JOIN employees ON employees.id = salary_records.employee_id")
            .joins("LEFT JOIN fx_rates ON fx_rates.currency = employees.currency")
            .where(end_date: nil)
            .where(employee_id: ids)
            .select("
              salary_records.*,
              salary_records.base_salary * COALESCE(fx_rates.usd_rate, 1.0) as base_salary_usd,
              salary_records.bonus       * COALESCE(fx_rates.usd_rate, 1.0) as bonus_usd
            ")
        end

        def percentile(sorted_array, pct)
          return 0 if sorted_array.empty?
          return sorted_array.first if sorted_array.size == 1
          rank  = (pct / 100.0) * (sorted_array.size - 1)
          lower = sorted_array[rank.floor]
          upper = sorted_array[rank.ceil]
          lower + (upper - lower) * (rank - rank.floor)
        end

        def find_outliers(members)
          return [] if members.size < 5
          salaries = members.map { |m| m[:salary_usd] }.sort
          mean     = salaries.sum / salaries.size
          variance = salaries.sum { |s| (s - mean) ** 2 } / salaries.size
          std_dev  = Math.sqrt(variance)
          return [] if std_dev == 0
          members.select { |m| (m[:salary_usd] - mean).abs > 2 * std_dev }
                 .map { |m| m.slice(:id, :full_name, :job_title, :salary_usd) }
        end

        def gender_pay_gap_within(members)
          return nil if members.size < 5
          male_sals   = members.select { |m| m[:gender] == "male" }.map { |m| m[:salary_usd] }
          female_sals = members.select { |m| m[:gender] == "female" }.map { |m| m[:salary_usd] }
          return nil if male_sals.size < 3 || female_sals.size < 3
          male_med   = percentile(male_sals.sort, 50)
          female_med = percentile(female_sals.sort, 50)
          gap_pct    = male_med > 0 ? (((male_med - female_med) / male_med) * 100).round(1) : 0
          {
            male_median:   male_med.round(2),
            female_median: female_med.round(2),
            gap_pct:       gap_pct,
            male_count:    male_sals.size,
            female_count:  female_sals.size,
          }
        end
      end
    end
  end
end
