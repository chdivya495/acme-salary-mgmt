export interface Department {
  id: number;
  name: string;
  description: string | null;
  employee_count: number;
  average_salary: number;
}

export interface SalaryRecord {
  id: number;
  employee_id: number;
  base_salary: number;
  bonus: number;
  currency: string;
  effective_date: string;
  end_date: string | null;
  pay_grade: string | null;
  notes: string | null;
  created_by: string | null;
  created_at: string;
}

export interface Employee {
  id: number;
  employee_id: string;
  full_name: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  gender: string | null;
  date_of_birth: string | null;
  hire_date: string;
  job_title: string | null;
  employment_type: string;
  status: string;
  country: string | null;
  city: string | null;
  currency: string;
  department: { id: number; name: string } | null;
  tenure_years: number;
  current_salary: SalaryRecord | null;
  salary_history?: SalaryRecord[];
}

export interface PaginationMeta {
  current_page: number;
  total_pages: number;
  total_count: number;
  per_page: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;
}

export interface AnalyticsOverview {
  total_active_employees: number;
  total_headcount: number;
  new_hires_this_month: number;
  average_tenure_years: number;
  average_salary_usd: number;
  annual_payroll_usd: number;
  annual_bonus_usd: number;
  departments_count: number;
  countries_count: number;
}

export interface SalaryDistribution {
  distribution: Array<{ label: string; count: number; min: number; max: number }>;
}

export interface DepartmentBreakdown {
  departments: Array<{
    department: string;
    department_id: number;
    headcount: number;
    avg_salary_usd: number;
    total_payroll_usd: number;
    min_salary_usd: number;
    max_salary_usd: number;
  }>;
}

export interface CountryBreakdown {
  countries: Array<{
    country: string;
    headcount: number;
    avg_salary_usd: number;
    total_payroll_usd: number;
  }>;
}

export interface GenderPayGap {
  by_gender: Array<{ gender: string; headcount: number; avg_salary_usd: number }>;
  pay_gap_percentage: number;
}

export interface TopEarner {
  id: number;
  full_name: string;
  job_title: string;
  department: string;
  country: string;
  base_salary: number;
  base_salary_usd: number;
  bonus: number;
  currency: string;
  pay_grade: string;
}

export interface EmployeeFilters {
  search?: string;
  status?: string;
  country?: string;
  department_id?: string;
  employment_type?: string;
  gender?: string;
  sort?: string;
  dir?: string;
  page?: number;
  per_page?: number;
}
