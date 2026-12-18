# This file is auto-generated from the current state of the database. Instead
# of editing this file, please use the migrations feature of Active Record to
# incrementally modify your database, and then regenerate this schema definition.
#
# This file is the source Rails uses to define your schema when running `bin/rails
# db:schema:load`. When creating a new database, `bin/rails db:schema:load` tends to
# be faster and is potentially less error prone than running all of your
# migrations from scratch. Old migrations may fail to apply correctly if those
# migrations use external dependencies or application code.
#
# It's strongly recommended that you check this file into your version control system.

ActiveRecord::Schema[7.1].define(version: 2026_12_18_090850) do
  create_table "departments", force: :cascade do |t|
    t.string "name"
    t.text "description"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
  end

  create_table "employees", force: :cascade do |t|
    t.string "employee_id", null: false
    t.string "first_name", null: false
    t.string "last_name", null: false
    t.string "email", null: false
    t.string "phone"
    t.string "gender"
    t.date "date_of_birth"
    t.date "hire_date", null: false
    t.string "job_title"
    t.string "employment_type", default: "full_time"
    t.string "status", default: "active"
    t.integer "department_id"
    t.string "country"
    t.string "city"
    t.string "currency", default: "USD"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["country"], name: "index_employees_on_country"
    t.index ["department_id"], name: "index_employees_on_department_id"
    t.index ["email"], name: "index_employees_on_email", unique: true
    t.index ["employee_id"], name: "index_employees_on_employee_id", unique: true
    t.index ["status"], name: "index_employees_on_status"
  end

  create_table "fx_rates", force: :cascade do |t|
    t.string "currency", null: false
    t.decimal "usd_rate", precision: 10, scale: 6, null: false
    t.date "as_of", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["currency", "as_of"], name: "index_fx_rates_on_currency_and_as_of", unique: true
    t.index ["currency"], name: "index_fx_rates_on_currency"
  end

  create_table "salary_records", force: :cascade do |t|
    t.integer "employee_id", null: false
    t.decimal "base_salary", precision: 15, scale: 2, null: false
    t.decimal "bonus", precision: 15, scale: 2, default: "0.0"
    t.string "currency", default: "USD", null: false
    t.date "effective_date", null: false
    t.date "end_date"
    t.string "pay_grade"
    t.text "notes"
    t.string "created_by"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["effective_date"], name: "index_salary_records_on_effective_date"
    t.index ["employee_id", "effective_date"], name: "index_salary_records_on_employee_id_and_effective_date"
    t.index ["employee_id"], name: "index_salary_records_on_employee_id"
  end

  add_foreign_key "employees", "departments"
  add_foreign_key "salary_records", "employees"
end
