Rails.application.routes.draw do
  namespace :api do
    namespace :v1 do
      resources :departments, only: [:index, :show, :create, :update, :destroy]

      resources :employees, only: [:index, :show, :create, :update, :destroy] do
        resources :salary_records, only: [:index, :create, :update, :destroy]
        member do
          get :salary_history
        end
      end

      namespace :analytics do
        get :overview,             to: "analytics#overview"
        get :salary_distribution,  to: "analytics#salary_distribution"
        get :department_breakdown, to: "analytics#department_breakdown"
        get :country_breakdown,    to: "analytics#country_breakdown"
        get :gender_pay_gap,       to: "analytics#gender_pay_gap"
        get :headcount_trend,      to: "analytics#headcount_trend"
        get :compensation_bands,   to: "analytics#compensation_bands"
        get :top_earners,          to: "analytics#top_earners"
        get :pay_insights,         to: "analytics#pay_insights"
      end
    end
  end

  get "/health", to: proc { [200, {}, [{ status: "ok", time: Time.now.iso8601 }.to_json]] }
end
