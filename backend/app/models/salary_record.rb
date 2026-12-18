class SalaryRecord < ApplicationRecord
  belongs_to :employee

  PAY_GRADES = %w[L1 L2 L3 L4 L5 L6 L7 L8].freeze

  validates :base_salary, presence: true, numericality: { greater_than: 0 }
  validates :currency, presence: true
  validates :effective_date, presence: true
  validates :bonus, numericality: { greater_than_or_equal_to: 0 }, allow_nil: true

  validate :effective_date_not_before_hire_date
  validate :end_date_after_effective_date

  scope :current,     -> { where(end_date: nil) }
  scope :historical,  -> { where.not(end_date: nil) }
  scope :by_currency, ->(currency) { where(currency: currency) }

  before_save :close_previous_record, if: :new_record?

  def total_compensation
    (base_salary || 0) + (bonus || 0)
  end

  def active?
    end_date.nil?
  end

  private

  def effective_date_not_before_hire_date
    return unless effective_date && employee&.hire_date
    if effective_date < employee.hire_date
      errors.add(:effective_date, "cannot be before the employee's hire date")
    end
  end

  def end_date_after_effective_date
    return unless end_date && effective_date
    if end_date < effective_date
      errors.add(:end_date, "must be after effective date")
    end
  end

  def close_previous_record
    previous = employee.salary_records.where(end_date: nil).last
    return unless previous
    # Guard: don't allow backdated records to push end_date before effective_date
    if effective_date > previous.effective_date
      previous.update_column(:end_date, effective_date - 1.day)
    else
      errors.add(:effective_date, "cannot be earlier than the current salary record's effective date (#{previous.effective_date})")
      throw :abort
    end
  end
end
