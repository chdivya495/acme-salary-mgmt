require "rails_helper"

RSpec.describe Department, type: :model do
  describe "associations" do
    it { should have_many(:employees).dependent(:nullify) }
  end

  describe "validations" do
    subject { build(:department) }
    it { should validate_presence_of(:name) }
    it { should validate_uniqueness_of(:name).case_insensitive }
  end

  describe "scopes" do
    let!(:dept_z) { create(:department, name: "Zebra Dept") }
    let!(:dept_a) { create(:department, name: "Alpha Dept") }

    it "returns departments ordered by name" do
      expect(Department.ordered.first).to eq(dept_a)
      expect(Department.ordered.last).to eq(dept_z)
    end
  end

  describe "#employee_count" do
    let(:dept) { create(:department) }

    it "counts only active employees" do
      create(:employee, department: dept, status: "active")
      create(:employee, department: dept, status: "inactive")
      expect(dept.employee_count).to eq(1)
    end
  end

  describe "#average_salary" do
    let(:dept) { create(:department) }

    it "calculates average salary of current records" do
      emp1 = create(:employee, department: dept, hire_date: 2.years.ago.to_date)
      emp2 = create(:employee, department: dept, hire_date: 2.years.ago.to_date)
      create(:salary_record, employee: emp1, base_salary: 100_000, effective_date: 2.years.ago.to_date)
      create(:salary_record, employee: emp2, base_salary: 80_000,  effective_date: 2.years.ago.to_date)
      expect(dept.average_salary).to eq(90_000.0)
    end

    it "returns 0 when no salary records exist" do
      expect(dept.average_salary).to eq(0)
    end
  end
end
