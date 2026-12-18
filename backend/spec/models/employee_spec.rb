require "rails_helper"

RSpec.describe Employee, type: :model do
  describe "associations" do
    it { should belong_to(:department).optional }
    it { should have_many(:salary_records).dependent(:destroy) }
  end

  describe "validations" do
    subject { build(:employee) }

    it { should validate_presence_of(:employee_id) }
    it { should validate_presence_of(:first_name) }
    it { should validate_presence_of(:last_name) }
    it { should validate_presence_of(:email) }
    it { should validate_presence_of(:hire_date) }
    it { should validate_uniqueness_of(:employee_id) }
    it { should validate_uniqueness_of(:email).case_insensitive }
    it { should validate_inclusion_of(:employment_type).in_array(Employee::EMPLOYMENT_TYPES) }
    it { should validate_inclusion_of(:status).in_array(Employee::STATUSES) }
  end

  describe "scopes" do
    let!(:active_emp)     { create(:employee, status: "active") }
    let!(:inactive_emp)   { create(:employee, status: "inactive") }
    let!(:terminated_emp) { create(:employee, status: "terminated") }

    it ".active returns only active employees" do
      expect(Employee.active).to include(active_emp)
      expect(Employee.active).not_to include(inactive_emp, terminated_emp)
    end

    it ".by_country filters by country" do
      us_emp = create(:employee, country: "United States")
      uk_emp = create(:employee, country: "United Kingdom")
      expect(Employee.by_country("United States")).to include(us_emp)
      expect(Employee.by_country("United States")).not_to include(uk_emp)
    end

    it ".search finds employees by name, email, or job title" do
      emp = create(:employee, first_name: "Zephyr", job_title: "Lead Wizard")
      expect(Employee.search("Zephyr")).to include(emp)
      expect(Employee.search("Lead Wizard")).to include(emp)
      expect(Employee.search("zephyr")).to include(emp)
    end
  end

  describe "#full_name" do
    it "returns combined first and last name" do
      emp = build(:employee, first_name: "Jane", last_name: "Doe")
      expect(emp.full_name).to eq("Jane Doe")
    end
  end

  describe "#current_salary" do
    let(:emp) { create(:employee, hire_date: 3.years.ago.to_date) }

    it "returns the salary record with no end_date" do
      old  = create(:salary_record, employee: emp, effective_date: 3.years.ago.to_date, end_date: 1.year.ago.to_date, base_salary: 80_000)
      curr = create(:salary_record, employee: emp, effective_date: 1.year.ago.to_date, end_date: nil, base_salary: 100_000)
      expect(emp.current_salary).to eq(curr)
    end

    it "returns nil when no salary records exist" do
      expect(emp.current_salary).to be_nil
    end
  end

  describe "#tenure_years" do
    it "calculates years since hire" do
      emp = build(:employee, hire_date: 3.years.ago.to_date)
      expect(emp.tenure_years).to eq(3)
    end

    it "returns 0 when hire_date is nil" do
      emp = build(:employee, hire_date: nil)
      expect(emp.tenure_years).to eq(0)
    end
  end
end
