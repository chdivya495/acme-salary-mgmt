module Api
  module V1
    class DepartmentsController < BaseController
      before_action :set_department, only: [:show, :update, :destroy]

      def index
        departments = Department.ordered.includes(:employees)
        render json: departments.map { |d|
          d.as_json.merge(
            employee_count: d.employees.active.count,
            average_salary: d.average_salary
          )
        }
      end

      def show
        render json: @department.as_json.merge(
          employee_count: @department.employees.active.count,
          average_salary: @department.average_salary
        )
      end

      def create
        department = Department.create!(department_params)
        render json: department, status: :created
      end

      def update
        @department.update!(department_params)
        render json: @department
      end

      def destroy
        @department.destroy!
        head :no_content
      end

      private

      def set_department
        @department = Department.find(params[:id])
      end

      def department_params
        params.require(:department).permit(:name, :description)
      end
    end
  end
end
