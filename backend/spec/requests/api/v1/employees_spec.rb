require "rails_helper"

RSpec.describe "Api::V1::Employees", type: :request do
  let!(:dept)     { create(:department, name: "Engineering") }
  let!(:employee) { create(:employee, department: dept) }

  describe "GET /api/v1/employees" do
    it "returns paginated employees" do
      get "/api/v1/employees"
      expect(response).to have_http_status(:ok)
      json = JSON.parse(response.body)
      expect(json).to have_key("data")
      expect(json).to have_key("meta")
      expect(json["data"]).to be_an(Array)
    end

    it "filters by search query" do
      get "/api/v1/employees", params: { search: employee.first_name }
      json = JSON.parse(response.body)
      expect(json["data"].map { |e| e["id"] }).to include(employee.id)
    end

    it "filters by status" do
      active_emp   = create(:employee, status: "active")
      inactive_emp = create(:employee, status: "inactive")
      get "/api/v1/employees", params: { status: "active" }
      json = JSON.parse(response.body)
      ids = json["data"].map { |e| e["id"] }
      expect(ids).to include(active_emp.id)
      expect(ids).not_to include(inactive_emp.id)
    end

    it "filters by country" do
      us_emp = create(:employee, country: "United States")
      in_emp = create(:employee, country: "India")
      get "/api/v1/employees", params: { country: "India" }
      json = JSON.parse(response.body)
      ids  = json["data"].map { |e| e["id"] }
      expect(ids).to include(in_emp.id)
      expect(ids).not_to include(us_emp.id)
    end

    it "paginates results" do
      create_list(:employee, 30, department: dept)
      get "/api/v1/employees", params: { per_page: 10 }
      json = JSON.parse(response.body)
      expect(json["data"].length).to eq(10)
      expect(json["meta"]["total_pages"]).to be > 1
    end
  end

  describe "GET /api/v1/employees/:id" do
    it "returns employee details" do
      get "/api/v1/employees/#{employee.id}"
      expect(response).to have_http_status(:ok)
      json = JSON.parse(response.body)
      expect(json["id"]).to eq(employee.id)
      expect(json["full_name"]).to eq(employee.full_name)
    end

    it "returns 404 for non-existent employee" do
      get "/api/v1/employees/99999"
      expect(response).to have_http_status(:not_found)
    end
  end

  describe "POST /api/v1/employees" do
    let(:valid_params) do
      {
        employee: {
          employee_id: "ACME-99999",
          first_name: "Alice",
          last_name: "Tester",
          email: "alice.tester@acme.com",
          hire_date: "2023-01-15",
          job_title: "QA Engineer",
          employment_type: "full_time",
          status: "active",
          department_id: dept.id,
          country: "United States",
          currency: "USD"
        }
      }
    end

    it "creates an employee" do
      expect {
        post "/api/v1/employees", params: valid_params
      }.to change(Employee, :count).by(1)
      expect(response).to have_http_status(:created)
    end

    it "returns errors for invalid data" do
      post "/api/v1/employees", params: { employee: { first_name: "" } }
      expect(response).to have_http_status(:unprocessable_entity)
    end
  end

  describe "PATCH /api/v1/employees/:id" do
    it "updates employee attributes" do
      patch "/api/v1/employees/#{employee.id}", params: { employee: { job_title: "Principal Engineer" } }
      expect(response).to have_http_status(:ok)
      expect(employee.reload.job_title).to eq("Principal Engineer")
    end
  end

  describe "DELETE /api/v1/employees/:id" do
    it "marks employee as terminated (soft delete)" do
      delete "/api/v1/employees/#{employee.id}"
      expect(response).to have_http_status(:ok)
      expect(employee.reload.status).to eq("terminated")
    end
  end
end
