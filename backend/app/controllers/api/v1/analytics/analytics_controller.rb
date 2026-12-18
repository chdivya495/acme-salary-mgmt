module Api
  module V1
    module Analytics
      # Thin controller — all business logic lives in SalaryAnalyticsService.
      class AnalyticsController < BaseController
        def overview
          render json: SalaryAnalyticsService.overview
        end

        def salary_distribution
          render json: { distribution: SalaryAnalyticsService.salary_distribution }
        end

        def department_breakdown
          render json: { departments: SalaryAnalyticsService.department_breakdown }
        end

        def country_breakdown
          render json: { countries: SalaryAnalyticsService.country_breakdown }
        end

        def gender_pay_gap
          render json: SalaryAnalyticsService.gender_pay_gap
        end

        def top_earners
          limit = [(params[:limit] || 10).to_i, 50].min
          render json: { top_earners: SalaryAnalyticsService.top_earners(limit: limit) }
        end

        def headcount_trend
          render json: { trend: SalaryAnalyticsService.headcount_trend }
        end

        def compensation_bands
          render json: { bands: SalaryAnalyticsService.compensation_bands }
        end

        def pay_insights
          render json: SalaryAnalyticsService.pay_insights(
            group_by: params[:group_by] || "department"
          )
        end
      end
    end
  end
end
