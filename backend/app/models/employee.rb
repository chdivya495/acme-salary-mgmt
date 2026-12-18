class Employee < ApplicationRecord
  belongs_to :department, optional: true
  has_many :salary_records, dependent: :destroy

  EMPLOYMENT_TYPES = %w[full_time part_time contract intern].freeze
  STATUSES = %w[active inactive terminated on_leave].freeze
  GENDERS = %w[male female non_binary prefer_not_to_say].freeze

  COUNTRIES = [
    "Australia", "Brazil", "Canada", "France", "Germany",
    "India", "Netherlands", "Singapore", "United Kingdom", "United States"
  ].freeze

  JOB_TITLES = [
    "Associate PM", "Associate Product Manager", "Counsel", "CS Associate",
    "CS Director", "Customer Success Manager", "Data Analyst", "Data Engineering Lead",
    "Data Scientist", "Design Lead", "DevOps Engineer", "Director of Product",
    "Engineering Manager", "Financial Analyst", "Finance Manager", "Growth Lead",
    "HR Business Partner", "HR Coordinator", "HR Director", "Junior Designer",
    "Junior Software Engineer", "Legal Associate", "Marketing Coordinator",
    "Marketing Manager", "ML Engineer", "Operations Analyst", "Operations Manager",
    "Platform Lead", "Principal Engineer", "Product Manager", "Sales Development Rep",
    "Sales Manager", "Security Analyst", "Security Architect",
    "Senior Account Executive", "Senior CSM", "Senior Counsel",
    "Senior Data Analyst", "Senior DevOps Engineer", "Senior Financial Analyst",
    "Senior HRBP", "Senior Marketing Manager", "Senior Ops Manager",
    "Senior Product Manager", "Senior Security Engineer", "Senior Software Engineer",
    "Senior UX Designer", "Staff Engineer", "UX Designer", "VP Finance",
    "VP of Sales"
  ].freeze

  before_save :normalize_text_fields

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

  private

  def normalize_text_fields
    self.country   = country.to_s.strip.split.map(&:capitalize).join(" ") if country.present?
    self.city      = city.to_s.strip.split.map(&:capitalize).join(" ")    if city.present?
    self.job_title = job_title.to_s.strip                                  if job_title.present?
  end
end
