require "rails_helper"

RSpec.describe "Api::V1::SalaryRecords", type: :request do
  let!(:employee) { create(:employee) }
  let!(:salary_record) { create(:salary_record, employee: employee) }

  describe "GET /api/v1/employees/:employee_id/salary_records" do
    it "returns salary history for an employee" do
      get "/api/v1/employees/#{employee.id}/salary_records"
      expect(response).to have_http_status(:ok)
      json = JSON.parse(response.body)
      expect(json).to be_an(Array)
      expect(json.first["employee_id"]).to eq(employee.id)
    end
  end

  describe "POST /api/v1/employees/:employee_id/salary_records" do
    let(:valid_params) do
      {
        salary_record: {
          base_salary: 110_000,
          bonus: 12_000,
          currency: "USD",
          effective_date: Date.today.to_s,
          pay_grade: "L4",
          notes: "Promotion raise",
          created_by: "HR Manager"
        }
      }
    end

    it "creates a salary record" do
      expect {
        post "/api/v1/employees/#{employee.id}/salary_records", params: valid_params
      }.to change(SalaryRecord, :count).by(1)
      expect(response).to have_http_status(:created)
    end

    it "auto-closes the previous current record" do
      post "/api/v1/employees/#{employee.id}/salary_records", params: valid_params
      salary_record.reload
      expect(salary_record.end_date).not_to be_nil
    end

    it "returns error for missing base_salary" do
      post "/api/v1/employees/#{employee.id}/salary_records",
           params: { salary_record: { currency: "USD", effective_date: Date.today.to_s } }
      expect(response).to have_http_status(:unprocessable_entity)
    end
  end

  describe "DELETE /api/v1/employees/:employee_id/salary_records/:id" do
    it "deletes a salary record" do
      expect {
        delete "/api/v1/employees/#{employee.id}/salary_records/#{salary_record.id}"
      }.to change(SalaryRecord, :count).by(-1)
      expect(response).to have_http_status(:no_content)
    end
  end
end
