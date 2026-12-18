FROM ruby:3.2.11-slim

RUN apt-get update -qq && apt-get install -y \
  build-essential \
  libsqlite3-dev \
  curl \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY Gemfile Gemfile.lock ./
RUN bundle install --without development test

COPY . .

RUN bundle exec rails assets:precompile 2>/dev/null || true

EXPOSE 3001

# On startup: migrate, seed if empty, then start server
CMD bundle exec rails db:migrate && \
    bundle exec rails runner "Employee.count == 0 && Rails.application.load_seed" && \
    bundle exec rails server -p ${PORT:-3001} -b 0.0.0.0
