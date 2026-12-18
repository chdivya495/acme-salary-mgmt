require "rails_helper"

RSpec.describe SalaryAnalyticsService do
  # ── Fixtures ──────────────────────────────────────────────────────────────

  let!(:dept_eng)  { create(:department, name: "Engineering") }
  let!(:dept_sales){ create(:department, name: "Sales") }

  let!(:fx_usd) { FxRate.create!(currency: "USD", usd_rate: 1.0,   as_of: Date.today) }
  let!(:fx_inr) { FxRate.create!(currency: "INR", usd_rate: 0.012, as_of: Date.today) }
  let!(:fx_gbp) { FxRate.create!(currency: "GBP", usd_rate: 1.27,  as_of: Date.today) }

  def make_employee(overrides = {})
    defaults = {
      department: dept_eng, status: "active",
      country: "United States", currency: "USD",
      hire_date: 2.years.ago.to_date
    }
    create(:employee, defaults.merge(overrides))
  end

  def add_salary(employee, amount, currency = nil)
    create(:salary_record,
      employee:       employee,
      base_salary:    amount,
      bonus:          amount * 0.1,
      currency:       currency || employee.currency,
      effective_date: employee.hire_date,
      end_date:       nil
    )
  end

  # ── FxRate.to_usd ─────────────────────────────────────────────────────────

  describe "FxRate.to_usd" do
    it "returns same amount for USD" do
      expect(FxRate.to_usd(100_000, "USD")).to eq(100_000.0)
    end

    it "converts INR to USD using stored rate" do
      result = FxRate.to_usd(8_000_000, "INR")
      expect(result).to be_within(1).of(96_000.0) # 8_000_000 * 0.012
    end

    it "converts GBP to USD using stored rate" do
      result = FxRate.to_usd(100_000, "GBP")
      expect(result).to be_within(1).of(127_000.0)
    end

    it "falls back to 1.0 for unknown currency" do
      expect(FxRate.to_usd(50_000, "XYZ")).to eq(50_000.0)
    end
  end

  # ── percentile (private — tested via public interface) ────────────────────

  describe ".percentile (via pay_insights)" do
    before do
      # 10 employees with known salaries $10K–$100K in steps of $10K
      (1..10).each do |i|
        emp = make_employee
        add_salary(emp, i * 10_000)
      end
    end

    it "computes correct median (P50)" do
      result = SalaryAnalyticsService.pay_insights(group_by: "department")
      eng_stats = result[:stats].find { |s| s[:group] == "Engineering" }
      # Sorted: 10K,20K,30K,40K,50K,60K,70K,80K,90K,100K → median = 55K
      expect(eng_stats[:median]).to be_within(100).of(55_000)
    end

    it "computes correct P25" do
      result = SalaryAnalyticsService.pay_insights(group_by: "department")
      eng_stats = result[:stats].find { |s| s[:group] == "Engineering" }
      expect(eng_stats[:p25]).to be_within(100).of(32_500)
    end

    it "computes correct P75" do
      result = SalaryAnalyticsService.pay_insights(group_by: "department")
      eng_stats = result[:stats].find { |s| s[:group] == "Engineering" }
      expect(eng_stats[:p75]).to be_within(100).of(77_500)
    end
  end

  # ── overview ─────────────────────────────────────────────────────────────

  describe ".overview" do
    before do
      emp1 = make_employee
      emp2 = make_employee
      add_salary(emp1, 100_000)
      add_salary(emp2, 80_000)
    end

    it "counts only active employees" do
      inactive = make_employee(status: "inactive")
      add_salary(inactive, 90_000)
      result = SalaryAnalyticsService.overview
      expect(result[:total_active_employees]).to eq(2)
    end

    it "computes annual payroll from active employees only" do
      result = SalaryAnalyticsService.overview
      expect(result[:annual_payroll_usd]).to eq(180_000.0)
    end

    it "computes correct average salary" do
      result = SalaryAnalyticsService.overview
      expect(result[:average_salary_usd]).to eq(90_000.0)
    end

    it "includes USD-converted salaries for non-USD employees" do
      inr_emp = make_employee(currency: "INR", country: "India")
      add_salary(inr_emp, 8_000_000, "INR") # ~$96K USD
      result = SalaryAnalyticsService.overview
      expect(result[:annual_payroll_usd]).to be_within(500).of(276_000)
    end
  end

  # ── country_breakdown — no double JOIN ───────────────────────────────────

  describe ".country_breakdown" do
    it "counts each employee exactly once regardless of salary history" do
      emp = make_employee(country: "United States")
      # Create salary history (old closed record + current)
      SalaryRecord.insert({
        employee_id: emp.id, base_salary: 70_000, bonus: 0,
        currency: "USD", pay_grade: "L2",
        effective_date: 2.years.ago.to_date,
        end_date: 1.year.ago.to_date,
        created_at: Time.now, updated_at: Time.now
      })
      add_salary(emp, 90_000)

      result = SalaryAnalyticsService.country_breakdown
      us = result.find { |r| r[:country] == "United States" }
      expect(us[:headcount]).to eq(1)
    end

    it "uses current salary only for average (not historical)" do
      emp = make_employee(country: "United Kingdom", currency: "GBP")
      SalaryRecord.insert({
        employee_id: emp.id, base_salary: 50_000, bonus: 0,
        currency: "GBP", pay_grade: "L2",
        effective_date: 2.years.ago.to_date,
        end_date: 1.year.ago.to_date,
        created_at: Time.now, updated_at: Time.now
      })
      add_salary(emp, 80_000, "GBP") # current: £80K = $101.6K

      result = SalaryAnalyticsService.country_breakdown
      uk = result.find { |r| r[:country] == "United Kingdom" }
      expect(uk[:avg_salary_usd]).to be_within(100).of(101_600) # 80_000 * 1.27
    end
  end

  # ── gender_pay_gap — within title+level+country ───────────────────────────

  describe ".gender_pay_gap" do
    it "returns org-wide averages by gender" do
      male   = make_employee(gender: "male")
      female = make_employee(gender: "female")
      add_salary(male,   120_000)
      add_salary(female,  90_000)

      result = SalaryAnalyticsService.gender_pay_gap
      male_data = result[:by_gender].find { |d| d[:gender] == "male" }
      expect(male_data[:avg_salary_usd]).to eq(120_000.0)
    end

    it "includes note about country-mix bias" do
      result = SalaryAnalyticsService.gender_pay_gap
      expect(result[:note]).to include("within_group_gaps")
    end
  end

  # ── pay_insights underpaid — within title+level+country ──────────────────

  describe ".pay_insights underpaid list" do
    it "does not flag Indian employees as underpaid just because USD is lower" do
      # US Software Engineers at $120K
      5.times do
        emp = make_employee(country: "United States", currency: "USD")
        emp.update!(job_title: "Software Engineer")
        add_salary(emp, 120_000)
      end

      # Indian Software Engineers at ₹7.2M (~$86.4K USD) — above US P25
      5.times do
        emp = make_employee(country: "India", currency: "INR")
        emp.update!(job_title: "Software Engineer")
        add_salary(emp, 7_200_000, "INR")
      end

      result = SalaryAnalyticsService.pay_insights(group_by: "job_title")
      underpaid_ids = result[:underpaid].map { |e| e[:country] }
      # Indian employees should NOT be flagged — they're compared within India group
      expect(underpaid_ids).not_to include("India")
    end
  end

  # ── top_earners — ranked by USD ──────────────────────────────────────────

  describe ".top_earners" do
    it "ranks by USD equivalent, not local currency" do
      inr_emp = make_employee(currency: "INR", country: "India")
      usd_emp = make_employee(currency: "USD", country: "United States")
      # INR employee has higher local number but lower USD value
      add_salary(inr_emp, 10_000_000, "INR") # $120K USD
      add_salary(usd_emp, 150_000, "USD")     # $150K USD

      result = SalaryAnalyticsService.top_earners(limit: 2)
      expect(result.first[:country]).to eq("United States")
      expect(result.first[:salary_usd]).to eq(150_000.0)
    end

    it "respects the limit parameter" do
      3.times { emp = make_employee; add_salary(emp, 100_000) }
      expect(SalaryAnalyticsService.top_earners(limit: 2).size).to eq(2)
    end
  end
end
