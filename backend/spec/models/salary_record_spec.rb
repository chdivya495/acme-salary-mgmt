require "rails_helper"

RSpec.describe SalaryRecord, type: :model do
  describe "associations" do
    it { should belong_to(:employee) }
  end

  describe "validations" do
    subject { build(:salary_record) }

    it { should validate_presence_of(:base_salary) }
    it { should validate_presence_of(:currency) }
    it { should validate_presence_of(:effective_date) }
    it { should validate_numericality_of(:base_salary).is_greater_than(0) }
    it { should validate_numericality_of(:bonus).is_greater_than_or_equal_to(0).allow_nil }
  end

  describe "custom validations" do
    let(:emp)  { create(:employee, hire_date: Date.new(2020, 1, 1)) }

    it "is invalid when effective_date is before hire_date" do
      record = build(:salary_record, employee: emp, effective_date: Date.new(2019, 1, 1))
      expect(record).not_to be_valid
      expect(record.errors[:effective_date]).to include("cannot be before the employee's hire date")
    end

    it "is invalid when end_date is before effective_date" do
      record = build(:salary_record, employee: emp,
                     effective_date: Date.new(2021, 1, 1),
                     end_date: Date.new(2020, 6, 1))
      expect(record).not_to be_valid
      expect(record.errors[:end_date]).to include("must be after effective date")
    end
  end

  describe "scopes" do
    let(:emp) { create(:employee, hire_date: 3.years.ago.to_date) }

    # Insert directly to bypass the before_save callback
    let!(:closed) do
      SalaryRecord.insert({
        employee_id:    nil, # filled below
        base_salary:    70_000,
        bonus:          5_000,
        currency:       "USD",
        pay_grade:      "L2",
        effective_date: 3.years.ago.to_date,
        end_date:       1.year.ago.to_date,
        created_at:     Time.now,
        updated_at:     Time.now
      }.merge(employee_id: emp.id))
      SalaryRecord.where(end_date: 1.year.ago.to_date).last
    end

    let!(:current) do
      SalaryRecord.insert({
        employee_id:    emp.id,
        base_salary:    90_000,
        bonus:          10_000,
        currency:       "USD",
        pay_grade:      "L3",
        effective_date: 1.year.ago.to_date + 1.day,
        end_date:       nil,
        created_at:     Time.now,
        updated_at:     Time.now
      })
      SalaryRecord.where(end_date: nil).last
    end

    it ".current returns open-ended records" do
      expect(SalaryRecord.current).to include(current)
      expect(SalaryRecord.current).not_to include(closed)
    end

    it ".historical returns closed records" do
      expect(SalaryRecord.historical).to include(closed)
      expect(SalaryRecord.historical).not_to include(current)
    end
  end

  describe "#total_compensation" do
    it "returns base_salary + bonus" do
      record = build(:salary_record, base_salary: 100_000, bonus: 15_000)
      expect(record.total_compensation).to eq(115_000)
    end

    it "handles nil bonus" do
      record = build(:salary_record, base_salary: 100_000, bonus: nil)
      expect(record.total_compensation).to eq(100_000)
    end
  end

  describe "#active?" do
    it "returns true when end_date is nil" do
      record = build(:salary_record, end_date: nil)
      expect(record.active?).to be true
    end

    it "returns false when end_date is set" do
      record = build(:salary_record, end_date: Date.today)
      expect(record.active?).to be false
    end
  end
end
