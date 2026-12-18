class CreateEmployees < ActiveRecord::Migration[7.1]
  def change
    create_table :employees do |t|
      t.string :employee_id, null: false
      t.string :first_name, null: false
      t.string :last_name, null: false
      t.string :email, null: false
      t.string :phone
      t.string :gender
      t.date :date_of_birth
      t.date :hire_date, null: false
      t.string :job_title
      t.string :employment_type, default: "full_time"
      t.string :status, default: "active"
      t.references :department, null: true, foreign_key: true
      t.string :country
      t.string :city
      t.string :currency, default: "USD"

      t.timestamps
    end

    add_index :employees, :employee_id, unique: true
    add_index :employees, :email, unique: true
    add_index :employees, :status
    add_index :employees, :country
  end
end
