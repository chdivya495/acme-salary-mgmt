FactoryBot.define do
  factory :employee do
    sequence(:employee_id) { |n| "ACME-#{n.to_s.rjust(5, "0")}" }
    first_name      { Faker::Name.first_name }
    last_name       { Faker::Name.last_name }
    sequence(:email) { |n| "employee#{n}@acme.com" }
    phone           { Faker::PhoneNumber.phone_number }
    gender          { "female" }
    date_of_birth   { Faker::Date.between(from: 45.years.ago, to: 25.years.ago) }
    hire_date       { Faker::Date.between(from: 3.years.ago, to: 1.month.ago) }
    job_title       { "Software Engineer" }
    employment_type { "full_time" }
    status          { "active" }
    country         { "United States" }
    city            { "San Francisco" }
    currency        { "USD" }
    association :department

    trait :inactive do
      status { "inactive" }
    end

    trait :terminated do
      status { "terminated" }
    end

    trait :on_leave do
      status { "on_leave" }
    end
  end
end
