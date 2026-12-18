module Api
  module V1
    class SalaryRecordsController < BaseController
      before_action :set_employee
      before_action :set_salary_record, only: [:update, :destroy]

      def index
        records = @employee.salary_records.order(effective_date: :desc)
        render json: records
      end

      def create
        record = @employee.salary_records.create!(salary_record_params)
        # Keep employee's currency in sync
        @employee.update_column(:currency, record.currency)
        render json: record, status: :created
      end

      def update
        @salary_record.update!(salary_record_params)
        render json: @salary_record
      end

      def destroy
        @salary_record.destroy!
        head :no_content
      end

      private

      def set_employee
        @employee = Employee.find(params[:employee_id])
      end

      def set_salary_record
        @salary_record = @employee.salary_records.find(params[:id])
      end

      def salary_record_params
        params.require(:salary_record).permit(
          :base_salary, :bonus, :currency,
          :effective_date, :end_date, :pay_grade, :notes, :created_by
        )
      end
    end
  end
end
