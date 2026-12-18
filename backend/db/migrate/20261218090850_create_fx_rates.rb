class CreateFxRates < ActiveRecord::Migration[7.1]
  def change
    create_table :fx_rates do |t|
      t.string  :currency,  null: false
      t.decimal :usd_rate,  precision: 10, scale: 6, null: false
      t.date    :as_of,     null: false
      t.timestamps
    end

    add_index :fx_rates, [:currency, :as_of], unique: true
    add_index :fx_rates, :currency
  end
end
