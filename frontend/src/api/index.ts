import axios from "axios";
import type {
  Employee,
  Department,
  SalaryRecord,
  PaginatedResponse,
  AnalyticsOverview,
  SalaryDistribution,
  DepartmentBreakdown,
  CountryBreakdown,
  GenderPayGap,
  TopEarner,
  EmployeeFilters,
} from "../types";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:3001/api/v1",
  headers: { "Content-Type": "application/json" },
});

// ── Employees ──────────────────────────────────────────────────────────────

export const getEmployees = async (
  filters: EmployeeFilters = {}
): Promise<PaginatedResponse<Employee>> => {
  const { data } = await api.get("/employees", { params: filters });
  return data;
};

export const getEmployee = async (id: number): Promise<Employee> => {
  const { data } = await api.get(`/employees/${id}`);
  return data;
};

export const createEmployee = async (
  payload: Partial<Employee>
): Promise<Employee> => {
  const { data } = await api.post("/employees", { employee: payload });
  return data;
};

export const updateEmployee = async (
  id: number,
  payload: Partial<Employee>
): Promise<Employee> => {
  const { data } = await api.patch(`/employees/${id}`, { employee: payload });
  return data;
};

export const terminateEmployee = async (id: number): Promise<void> => {
  await api.delete(`/employees/${id}`);
};

// ── Departments ────────────────────────────────────────────────────────────

export const getDepartments = async (): Promise<Department[]> => {
  const { data } = await api.get("/departments");
  return data;
};

export const createDepartment = async (
  payload: Partial<Department>
): Promise<Department> => {
  const { data } = await api.post("/departments", { department: payload });
  return data;
};

// ── Salary Records ─────────────────────────────────────────────────────────

export const getSalaryRecords = async (
  employeeId: number
): Promise<SalaryRecord[]> => {
  const { data } = await api.get(`/employees/${employeeId}/salary_records`);
  return data;
};

export const createSalaryRecord = async (
  employeeId: number,
  payload: Partial<SalaryRecord>
): Promise<SalaryRecord> => {
  const { data } = await api.post(
    `/employees/${employeeId}/salary_records`,
    { salary_record: payload }
  );
  return data;
};

export const deleteSalaryRecord = async (
  employeeId: number,
  recordId: number
): Promise<void> => {
  await api.delete(`/employees/${employeeId}/salary_records/${recordId}`);
};

// ── Analytics ──────────────────────────────────────────────────────────────

export const getAnalyticsOverview = async (): Promise<AnalyticsOverview> => {
  const { data } = await api.get("/analytics/overview");
  return data;
};

export const getSalaryDistribution = async (): Promise<SalaryDistribution> => {
  const { data } = await api.get("/analytics/salary_distribution");
  return data;
};

export const getDepartmentBreakdown = async (): Promise<DepartmentBreakdown> => {
  const { data } = await api.get("/analytics/department_breakdown");
  return data;
};

export const getCountryBreakdown = async (): Promise<CountryBreakdown> => {
  const { data } = await api.get("/analytics/country_breakdown");
  return data;
};

export const getGenderPayGap = async (): Promise<GenderPayGap> => {
  const { data } = await api.get("/analytics/gender_pay_gap");
  return data;
};

export const getTopEarners = async (
  limit = 10
): Promise<{ top_earners: TopEarner[] }> => {
  const { data } = await api.get("/analytics/top_earners", { params: { limit } });
  return data;
};

export const getPayInsights = async (groupBy = "department") => {
  const { data } = await api.get("/analytics/pay_insights", { params: { group_by: groupBy } });
  return data;
};
