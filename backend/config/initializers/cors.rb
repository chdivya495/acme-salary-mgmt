Rails.application.config.middleware.insert_before 0, Rack::Cors do
  allow do
    origins(
      "http://localhost:5173",
      "http://127.0.0.1:5173",
      /https:\/\/.*\.vercel\.app/,
      /https:\/\/.*\.netlify\.app/,
      ENV.fetch("FRONTEND_URL", "")
    )
    resource "*",
      headers: :any,
      methods: [:get, :post, :put, :patch, :delete, :options, :head],
      expose: ["X-Total-Count", "X-Page", "X-Per-Page", "X-Total-Pages"]
  end
end
