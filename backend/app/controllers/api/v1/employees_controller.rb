module Api
  module V1
    class EmployeesController < BaseController
      before_action :set_employee, only: [:show, :update, :destroy, :salary_history]

      def index
        employees = Employee.includes(:department, :salary_records)

        # Filters
        employees = employees.search(params[:search])          if params[:search].present?
        employees = employees.by_country(params[:country])     if params[:country].present?
        employees = employees.by_department(params[:department_id]) if params[:department_id].present?
        employees = employees.where(status: params[:status])   if params[:status].present?
        employees = employees.where(employment_type: params[:employment_type]) if params[:employment_type].present?
        employees = employees.where(gender: params[:gender])   if params[:gender].present?

        # Sorting
        sort_column = %w[first_name last_name hire_date country job_title].include?(params[:sort]) ? params[:sort] : "first_name"
        sort_dir    = params[:dir] == "desc" ? "desc" : "asc"
        employees   = employees.order("#{sort_column} #{sort_dir}")

        paginated = paginate(employees)

        render json: {
          data: paginated.map { |e| employee_json(e) },
          meta: pagination_meta(paginated)
        }
      end

      def show
        render json: employee_json(@employee, detailed: true)
      end

      def create
        ActiveRecord::Base.transaction do
          employee = Employee.create!(employee_params)

          # Salary is mandatory — create atomically in same transaction
          if params[:salary].present?
            employee.salary_records.create!(
              salary_params.merge(
                effective_date: employee.hire_date,
                created_by: "HR Manager"
              )
            )
            employee.update_column(:currency, params[:salary][:currency] || "USD")
          end

          render json: employee_json(employee), status: :created
        end
      end

      def update
        @employee.update!(employee_params)
        render json: employee_json(@employee)
      end

      def destroy
        @employee.update!(status: "terminated")
        render json: { message: "Employee terminated successfully" }
      end

      def salary_history
        records = @employee.salary_records.order(effective_date: :desc)
        render json: {
          employee: { id: @employee.id, full_name: @employee.full_name },
          salary_history: records
        }
      end

      private

      def set_employee
        @employee = Employee.find(params[:id])
      end

      def employee_json(employee, detailed: false)
        data = {
          id: employee.id,
          employee_id: employee.employee_id,
          full_name: employee.full_name,
          first_name: employee.first_name,
          last_name: employee.last_name,
          email: employee.email,
          phone: employee.phone,
          gender: employee.gender,
          date_of_birth: employee.date_of_birth,
          hire_date: employee.hire_date,
          job_title: employee.job_title,
          employment_type: employee.employment_type,
          status: employee.status,
          country: employee.country,
          city: employee.city,
          currency: employee.currency,
          department: employee.department ? { id: employee.department.id, name: employee.department.name } : nil,
          tenure_years: employee.tenure_years,
          current_salary: employee.current_salary
        }

        if detailed
          data[:salary_history] = employee.salary_history
        end

        data
      end

      def employee_params
        params.require(:employee).permit(
          :employee_id, :first_name, :last_name, :email, :phone,
          :gender, :date_of_birth, :hire_date, :job_title,
          :employment_type, :status, :department_id,
          :country, :city, :currency
        )
      end

      def salary_params
        params.require(:salary).permit(
          :base_salary, :bonus, :currency, :pay_grade, :notes
        )
      end
    end
  end
end
