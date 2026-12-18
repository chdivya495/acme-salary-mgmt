FactoryBot.define do
  factory :department do
    sequence(:name) { |n| "Department #{n}" }
    description { Faker::Company.catch_phrase }
  end
end
