class FxRate < ApplicationRecord
  validates :currency, presence: true
  validates :usd_rate, presence: true, numericality: { greater_than: 0 }
  validates :as_of, presence: true

  # Static rates as of Dec 2024 — stored in DB for reproducibility
  RATES = {
    "USD" => 1.0,
    "GBP" => 1.27,
    "EUR" => 1.08,
    "INR" => 0.012,
    "CAD" => 0.74,
    "AUD" => 0.65,
    "SGD" => 0.74,
    "BRL" => 0.20,
  }.freeze

  def self.to_usd(amount, currency)
    rate = find_by(currency: currency.to_s.upcase)&.usd_rate || RATES[currency.to_s.upcase] || 1.0
    (amount.to_f * rate.to_f).round(2)
  end

  def self.seed_rates!
    as_of = Date.new(2024, 12, 1)
    RATES.each do |currency, rate|
      find_or_create_by!(currency: currency, as_of: as_of) do |r|
        r.usd_rate = rate
      end
    end
  end
end
