class Department < ApplicationRecord
  has_many :employees, dependent: :nullify

  validates :name, presence: true, uniqueness: { case_sensitive: false }

  scope :ordered, -> { order(:name) }

  def employee_count
    employees.active.count
  end

  def average_salary
    employees.active.joins(:salary_records)
             .where(salary_records: { end_date: nil })
             .average("salary_records.base_salary")
             &.round(2) || 0
  end
end
