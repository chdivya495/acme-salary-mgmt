class CreateSalaryRecords < ActiveRecord::Migration[7.1]
  def change
    create_table :salary_records do |t|
      t.references :employee, null: false, foreign_key: true
      t.decimal :base_salary, precision: 15, scale: 2, null: false
      t.decimal :bonus, precision: 15, scale: 2, default: 0.0
      t.string :currency, null: false, default: "USD"
      t.date :effective_date, null: false
      t.date :end_date
      t.string :pay_grade
      t.text :notes
      t.string :created_by

      t.timestamps
    end

    add_index :salary_records, [:employee_id, :effective_date]
    add_index :salary_records, :effective_date
  end
end
