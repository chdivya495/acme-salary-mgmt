FactoryBot.define do
  factory :salary_record do
    association :employee
    base_salary    { 90_000.00 }
    bonus          { 10_000.00 }
    currency       { "USD" }
    effective_date { |r| r.employee&.hire_date || 1.year.ago.to_date }
    end_date       { nil }
    pay_grade      { "L3" }
    notes          { "Annual review" }
    created_by     { "HR Manager" }
  end
end
