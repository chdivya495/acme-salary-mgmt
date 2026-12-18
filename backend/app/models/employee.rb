class Employee < ApplicationRecord
  belongs_to :department, optional: true
  has_many :salary_records, dependent: :destroy

  EMPLOYMENT_TYPES = %w[full_time part_time contract intern].freeze
  STATUSES = %w[active inactive terminated on_leave].freeze
  GENDERS = %w[male female non_binary prefer_not_to_say].freeze

  validates :employee_id, presence: true, uniqueness: true
  validates :first_name, :last_name, presence: true
  validates :email, presence: true, uniqueness: { case_sensitive: false },
                    format: { with: URI::MailTo::EMAIL_REGEXP }
  validates :hire_date, presence: true
  validates :employment_type, inclusion: { in: EMPLOYMENT_TYPES }
  validates :status, inclusion: { in: STATUSES }

  scope :active,      -> { where(status: "active") }
  scope :inactive,    -> { where(status: "inactive") }
  scope :by_country,  ->(country) { where(country: country) }
  scope :by_department, ->(dept_id) { where(department_id: dept_id) }
  scope :search,      ->(q) { where("first_name LIKE ? OR last_name LIKE ? OR email LIKE ? OR employee_id LIKE ? OR job_title LIKE ?", "%#{q}%", "%#{q}%", "%#{q}%", "%#{q}%", "%#{q}%") }

  def full_name
    "#{first_name} #{last_name}"
  end

  def current_salary
    salary_records.where(end_date: nil).order(effective_date: :desc).first
  end

  def salary_history
    salary_records.order(effective_date: :desc)
  end

  def tenure_years
    return 0 unless hire_date
    ((Date.today - hire_date) / 365.25).floor
  end
end
