module Api
  module V1
    class BaseController < ApplicationController
      rescue_from ActiveRecord::RecordNotFound, with: :not_found
      rescue_from ActiveRecord::RecordInvalid, with: :unprocessable_entity
      rescue_from ActionController::ParameterMissing, with: :bad_request

      private

      def not_found(e)
        render json: { error: e.message }, status: :not_found
      end

      def unprocessable_entity(e)
        render json: { error: e.message, errors: e.record.errors.full_messages }, status: :unprocessable_entity
      end

      def bad_request(e)
        render json: { error: e.message }, status: :bad_request
      end

      def paginate(collection)
        collection.page(params[:page] || 1).per(params[:per_page] || 25)
      end

      def pagination_meta(collection)
        {
          current_page: collection.current_page,
          total_pages: collection.total_pages,
          total_count: collection.total_count,
          per_page: collection.limit_value
        }
      end
    end
  end
end
