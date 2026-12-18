require "faker"

# ─── DETERMINISTIC ──────────────────────────────────────────────────────────
srand(42)
Faker::Config.random = Random.new(42)

puts "🌱 Starting ACME Salary Management seed..."
puts "⚠️  Clearing existing data..."

SalaryRecord.delete_all
Employee.delete_all
Department.delete_all
FxRate.delete_all

# ─── FX RATES ────────────────────────────────────────────────────────────────
puts "💱 Seeding FX rates..."
FxRate.seed_rates!
puts "   ✓ #{FxRate.count} FX rates seeded"

# ─── CONFIGURATION ───────────────────────────────────────────────────────────

DEPARTMENTS = [
  { name: "Engineering",        description: "Software development, platform, and infrastructure",        weight: 25 },
  { name: "Product",            description: "Product management, roadmap, and strategy",                 weight: 8  },
  { name: "Design",             description: "UX, visual design, and research",                           weight: 5  },
  { name: "Data & Analytics",   description: "Data science, ML engineering, and business intelligence",   weight: 8  },
  { name: "Sales",              description: "New business, account management, and revenue growth",      weight: 12 },
  { name: "Marketing",          description: "Brand, growth, demand generation, and communications",      weight: 7  },
  { name: "Human Resources",    description: "Talent acquisition, people operations, and culture",        weight: 5  },
  { name: "Finance",            description: "FP&A, accounting, treasury, and compliance",                weight: 6  },
  { name: "Legal",              description: "Corporate law, contracts, IP, and regulatory affairs",      weight: 3  },
  { name: "Operations",         description: "Business operations, process improvement, and facilities",  weight: 7  },
  { name: "Customer Success",   description: "Onboarding, retention, and customer health",                weight: 8  },
  { name: "Security",           description: "Information security, compliance, and risk management",     weight: 4  },
  { name: "Infrastructure",     description: "Cloud infrastructure, DevOps, and reliability engineering", weight: 2  },
].freeze

# Country → { currency, usd_rate, salary_mult, weight }
# salary_mult: multiplier applied to USD base to get LOCAL salary
# e.g. India: USD 90,000 base × 0.25 USD/INR rate → INR 90000/0.012 ≈ ₹7,500,000
COUNTRIES = {
  "United States"  => { currency: "USD", usd_rate: 1.0,   weight: 35, local_mult: 1.0    },
  "United Kingdom" => { currency: "GBP", usd_rate: 1.27,  weight: 12, local_mult: 0.78   },
  "Germany"        => { currency: "EUR", usd_rate: 1.08,  weight: 10, local_mult: 0.85   },
  "India"          => { currency: "INR", usd_rate: 0.012, weight: 15, local_mult: 25.0   },
  "Canada"         => { currency: "CAD", usd_rate: 0.74,  weight: 8,  local_mult: 1.12   },
  "Australia"      => { currency: "AUD", usd_rate: 0.65,  weight: 5,  local_mult: 1.30   },
  "Singapore"      => { currency: "SGD", usd_rate: 0.74,  weight: 5,  local_mult: 1.15   },
  "France"         => { currency: "EUR", usd_rate: 1.08,  weight: 4,  local_mult: 0.82   },
  "Brazil"         => { currency: "BRL", usd_rate: 0.20,  weight: 3,  local_mult: 4.0    },
  "Netherlands"    => { currency: "EUR", usd_rate: 1.08,  weight: 3,  local_mult: 0.88   },
}.freeze

# [job_title, pay_grade, usd_base_min, usd_base_max]
JOBS_BY_DEPT = {
  "Engineering"     => [
    ["Junior Software Engineer",  "L2",  65_000,  85_000],
    ["Software Engineer",         "L3",  90_000, 125_000],
    ["Senior Software Engineer",  "L4", 125_000, 165_000],
    ["Staff Engineer",            "L5", 160_000, 210_000],
    ["Principal Engineer",        "L6", 200_000, 270_000],
    ["Engineering Manager",       "L5", 165_000, 220_000],
  ],
  "Product"         => [
    ["Associate Product Manager", "L2",  65_000,  88_000],
    ["Product Manager",           "L3",  90_000, 128_000],
    ["Senior Product Manager",    "L4", 125_000, 165_000],
    ["Director of Product",       "L6", 175_000, 235_000],
  ],
  "Design"          => [
    ["Junior Designer",           "L2",  58_000,  78_000],
    ["UX Designer",               "L3",  80_000, 112_000],
    ["Senior UX Designer",        "L4", 108_000, 148_000],
    ["Design Lead",               "L5", 142_000, 185_000],
  ],
  "Data & Analytics" => [
    ["Data Analyst",              "L2",  65_000,  92_000],
    ["Senior Data Analyst",       "L3",  88_000, 122_000],
    ["Data Scientist",            "L4", 112_000, 158_000],
    ["ML Engineer",               "L4", 118_000, 162_000],
    ["Data Engineering Lead",     "L5", 152_000, 202_000],
  ],
  "Sales"           => [
    ["Sales Development Rep",     "L1",  45_000,  62_000],
    ["Account Executive",         "L2",  65_000,  92_000],
    ["Senior Account Executive",  "L3",  88_000, 125_000],
    ["Sales Manager",             "L4", 108_000, 150_000],
    ["VP of Sales",               "L6", 175_000, 245_000],
  ],
  "Marketing"       => [
    ["Marketing Coordinator",     "L2",  50_000,  68_000],
    ["Marketing Manager",         "L3",  75_000, 108_000],
    ["Senior Marketing Manager",  "L4", 102_000, 142_000],
    ["Growth Lead",               "L4", 108_000, 148_000],
  ],
  "Human Resources" => [
    ["HR Coordinator",            "L2",  50_000,  68_000],
    ["HR Business Partner",       "L3",  72_000, 102_000],
    ["Senior HRBP",               "L4",  98_000, 132_000],
    ["HR Director",               "L5", 138_000, 182_000],
  ],
  "Finance"         => [
    ["Financial Analyst",         "L2",  60_000,  82_000],
    ["Senior Financial Analyst",  "L3",  80_000, 112_000],
    ["Finance Manager",           "L4", 108_000, 148_000],
    ["VP Finance",                "L6", 172_000, 238_000],
  ],
  "Legal"           => [
    ["Legal Associate",           "L3",  88_000, 128_000],
    ["Counsel",                   "L4", 128_000, 175_000],
    ["Senior Counsel",            "L5", 172_000, 228_000],
  ],
  "Operations"      => [
    ["Operations Analyst",        "L2",  55_000,  78_000],
    ["Operations Manager",        "L3",  78_000, 112_000],
    ["Senior Ops Manager",        "L4", 108_000, 148_000],
  ],
  "Customer Success" => [
    ["CS Associate",              "L1",  45_000,  62_000],
    ["Customer Success Manager",  "L2",  62_000,  88_000],
    ["Senior CSM",                "L3",  85_000, 118_000],
    ["CS Director",               "L5", 138_000, 185_000],
  ],
  "Security"        => [
    ["Security Analyst",          "L3",  85_000, 118_000],
    ["Senior Security Engineer",  "L4", 118_000, 162_000],
    ["Security Architect",        "L5", 158_000, 218_000],
  ],
  "Infrastructure"  => [
    ["DevOps Engineer",           "L3",  88_000, 128_000],
    ["Senior DevOps Engineer",    "L4", 122_000, 165_000],
    ["Platform Lead",             "L5", 158_000, 212_000],
  ],
}.freeze

CITIES_BY_COUNTRY = {
  "United States"  => ["San Francisco", "New York", "Austin", "Seattle", "Boston", "Chicago"],
  "United Kingdom" => ["London", "Manchester", "Edinburgh", "Bristol"],
  "Germany"        => ["Berlin", "Munich", "Hamburg", "Frankfurt"],
  "India"          => ["Bengaluru", "Mumbai", "Hyderabad", "Pune", "Chennai"],
  "Canada"         => ["Toronto", "Vancouver", "Montreal"],
  "Australia"      => ["Sydney", "Melbourne", "Brisbane"],
  "Singapore"      => ["Singapore"],
  "France"         => ["Paris", "Lyon", "Marseille"],
  "Brazil"         => ["São Paulo", "Rio de Janeiro"],
  "Netherlands"    => ["Amsterdam", "Rotterdam"],
}.freeze

STATUSES        = (["active"] * 85 + ["inactive"] * 5 + ["on_leave"] * 7 + ["terminated"] * 3).freeze
EMPLOYMENT_TYPES = (["full_time"] * 80 + ["part_time"] * 8 + ["contract"] * 10 + ["intern"] * 2).freeze
GENDERS         = (["male"] * 48 + ["female"] * 44 + ["non_binary"] * 5 + ["prefer_not_to_say"] * 3).freeze

# ─── HELPERS ─────────────────────────────────────────────────────────────────

def weighted_sample(collection)
  total = collection.sum { |item| item.is_a?(Hash) ? item[:weight].to_i : item[1].to_i }
  r = rand * total
  cumulative = 0
  collection.each do |item|
    w = item.is_a?(Hash) ? item[:weight].to_i : item[1].to_i
    cumulative += w
    return item if r < cumulative
  end
  collection.last
end

def build_employee_id(index)
  "ACME-#{(index + 1).to_s.rjust(5, "0")}"
end

# Convert USD base salary to local currency (rounded to nearest 100)
def to_local_currency(usd_amount, local_mult)
  (usd_amount * local_mult / 100.0).round * 100
end

# ─── DEPARTMENTS ─────────────────────────────────────────────────────────────
puts "📂 Creating departments..."
dept_records = DEPARTMENTS.map { |d| Department.create!(name: d[:name], description: d[:description]) }
dept_map     = dept_records.index_by(&:name)
puts "   ✓ #{dept_records.count} departments created"

# ─── EMPLOYEES ───────────────────────────────────────────────────────────────
puts "👥 Creating 10,000 employees..."

TOTAL = 10_000
BATCH = 500

employee_rows = []
used_emails   = {}
index         = 0

TOTAL.times do |i|
  country_item = weighted_sample(COUNTRIES.map { |name, data| { name: name, weight: data[:weight] } })
  country_name = country_item[:name]
  country_data = COUNTRIES[country_name]
  currency     = country_data[:currency]
  city         = CITIES_BY_COUNTRY[country_name].sample

  dept_hash    = weighted_sample(DEPARTMENTS)
  dept         = dept_map[dept_hash[:name]]

  job_options  = JOBS_BY_DEPT[dept.name] || JOBS_BY_DEPT["Operations"]
  job_data     = job_options.sample
  job_title, pay_grade, _min, _max = job_data

  gender     = GENDERS.sample
  first_name = gender == "male"   ? Faker::Name.male_first_name :
               gender == "female" ? Faker::Name.female_first_name :
                                    Faker::Name.first_name
  last_name  = Faker::Name.last_name

  base_email = "#{first_name.downcase.gsub(/[^a-z]/, "")}.#{last_name.downcase.gsub(/[^a-z]/, "")}@acme.com"
  email      = base_email
  suffix     = 1
  while used_emails[email]
    email = base_email.sub("@", "#{suffix}@")
    suffix += 1
  end
  used_emails[email] = true

  hire_date = Faker::Date.between(from: 8.years.ago, to: 6.months.ago)
  dob       = Faker::Date.between(from: 55.years.ago, to: 22.years.ago)

  employee_rows << {
    employee_id:     build_employee_id(i),
    first_name:      first_name,
    last_name:       last_name,
    email:           email,
    phone:           Faker::PhoneNumber.phone_number_with_country_code,
    gender:          gender,
    date_of_birth:   dob,
    hire_date:       hire_date,
    job_title:       job_title,
    employment_type: EMPLOYMENT_TYPES.sample,
    status:          STATUSES.sample,
    department_id:   dept.id,
    country:         country_name,
    city:            city,
    currency:        currency,
    created_at:      Time.now,
    updated_at:      Time.now,
  }

  if employee_rows.size >= BATCH || i == TOTAL - 1
    Employee.insert_all!(employee_rows)
    employee_rows = []
    print "   ✓ #{[i + 1, TOTAL].min}/#{TOTAL} employees\r"
    $stdout.flush
  end
end

puts "\n   ✓ All employees inserted"

# ─── SALARY RECORDS ──────────────────────────────────────────────────────────
puts "💰 Creating salary records with local-currency amounts..."

salary_rows = []

Employee.find_each(batch_size: 500) do |emp|
  country_data = COUNTRIES[emp.country] || COUNTRIES["United States"]
  local_mult   = country_data[:local_mult]

  dept_name   = emp.department&.name || "Operations"
  job_options = JOBS_BY_DEPT[dept_name] || JOBS_BY_DEPT["Operations"]
  job_data    = job_options.find { |j| j[0] == emp.job_title } || job_options.sample
  _, pay_grade, usd_min, usd_max = job_data

  # Convert USD range to local currency
  local_min = to_local_currency(usd_min, local_mult)
  local_max = to_local_currency(usd_max, local_mult)

  initial_salary = rand(local_min..local_max).round(-2)
  bonus          = (initial_salary * rand(0.0..0.20)).round(-2)
  hire_date      = emp.hire_date

  num_raises = ((Date.today - hire_date).to_i / 365.0).floor.clamp(0, 5)

  current_date = hire_date
  current_sal  = initial_salary

  salary_rows << {
    employee_id:    emp.id,
    base_salary:    current_sal,
    bonus:          bonus,
    currency:       emp.currency,
    pay_grade:      pay_grade,
    effective_date: current_date,
    end_date:       num_raises > 0 ? current_date + 1.year - 1.day : nil,
    notes:          "Initial salary on hire",
    created_by:     "HR System",
    created_at:     Time.now,
    updated_at:     Time.now,
  }

  num_raises.times do |r|
    raise_pct   = rand(3..15) / 100.0
    current_sal = (current_sal * (1 + raise_pct)).round(-2)
    current_date = hire_date + (r + 1).years
    next_date    = r + 1 < num_raises ? current_date + 1.year - 1.day : nil
    bonus_new    = (current_sal * rand(0.05..0.25)).round(-2)

    salary_rows << {
      employee_id:    emp.id,
      base_salary:    current_sal,
      bonus:          bonus_new,
      currency:       emp.currency,
      pay_grade:      pay_grade,
      effective_date: current_date,
      end_date:       next_date,
      notes:          "Annual review — #{(raise_pct * 100).round(1)}% increase",
      created_by:     "HR System",
      created_at:     Time.now,
      updated_at:     Time.now,
    }
  end

  if salary_rows.size >= 1000
    SalaryRecord.insert_all!(salary_rows)
    salary_rows = []
  end
end

SalaryRecord.insert_all!(salary_rows) if salary_rows.any?

# ─── SUMMARY ─────────────────────────────────────────────────────────────────
puts ""
puts "✅ Seed complete!"
puts "━" * 50
puts "   Departments : #{Department.count}"
puts "   Employees   : #{Employee.count}"
puts "   Salary Recs : #{SalaryRecord.count}"
puts "   Active      : #{Employee.active.count}"
puts "   Countries   : #{Employee.distinct.count(:country)}"
puts "   FX Rates    : #{FxRate.count}"
puts "━" * 50
puts ""
puts "   Sample checks:"
us_avg  = SalaryRecord.current.joins(:employee).where(employees: { country: "United States" }).average(:base_salary).to_f.round(0)
in_avg  = SalaryRecord.current.joins(:employee).where(employees: { country: "India" }).average(:base_salary).to_f.round(0)
in_usd  = (in_avg * 0.012).round(0)
puts "   US avg salary   : $#{us_avg.to_i.to_s.reverse.gsub(/(\d{3})(?=\d)/, '\1,').reverse}"
puts "   India avg (INR) : ₹#{in_avg.to_i.to_s.reverse.gsub(/(\d{3})(?=\d)/, '\1,').reverse}"
puts "   India avg (USD) : ~$#{in_usd.to_i.to_s.reverse.gsub(/(\d{3})(?=\d)/, '\1,').reverse}"
puts "━" * 50
