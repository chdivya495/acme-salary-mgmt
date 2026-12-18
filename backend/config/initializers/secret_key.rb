# Use SECRET_KEY_BASE env var in production instead of encrypted credentials.
# This avoids committing master.key to the repository.
if Rails.env.production?
  Rails.application.config.secret_key_base = ENV.fetch("SECRET_KEY_BASE") do
    raise "SECRET_KEY_BASE environment variable is not set. " \
          "Run `rails secret` and set it in your deployment environment."
  end
end
