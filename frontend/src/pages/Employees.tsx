import { useState, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import { getEmployees, getDepartments } from "../api";
import {
  Button, Badge, Card, Input, Select,
  PageLoader, EmptyState, PageHeader,
} from "../components/ui";
import { formatCurrency, formatDate, titleCase } from "../lib/utils";
import type { EmployeeFilters } from "../types";
import {
  Search, SlidersHorizontal, ChevronLeft, ChevronRight,
  Eye, Plus, ArrowUpDown, X, Building2,
} from "lucide-react";
import AddEmployeeModal from "../components/employees/AddEmployeeModal";

const COUNTRIES = [
  "United States","United Kingdom","Germany","India","Canada",
  "Australia","Singapore","France","Brazil","Netherlands",
];

export default function EmployeesPage() {
  const [searchParams] = useSearchParams();
  const urlDeptId   = searchParams.get("department_id") ?? undefined;
  const urlDeptName = searchParams.get("department_name") ?? undefined;

  const [filters, setFilters] = useState<EmployeeFilters>({
    page: 1, per_page: 25, sort: "first_name", dir: "asc",
    department_id: urlDeptId,
  });
  const [showFilters, setShowFilters] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [searchInput, setSearchInput] = useState("");

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ["employees", filters],
    queryFn: () => getEmployees(filters),
    placeholderData: (prev) => prev,
  });
  const { data: departments } = useQuery({ queryKey: ["departments"], queryFn: getDepartments });

  const updateFilter = useCallback((key: keyof EmployeeFilters, value: string | number) => {
    setFilters((p) => ({ ...p, [key]: value || undefined, page: 1 }));
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setFilters((p) => ({ ...p, search: searchInput || undefined, page: 1 }));
  };

  const handleSort = (col: string) => {
    setFilters((p) => ({ ...p, sort: col, dir: p.sort === col && p.dir === "asc" ? "desc" : "asc" }));
  };

  const clearFilters = () => {
    setFilters({ page: 1, per_page: 25, sort: "first_name", dir: "asc" });
    setSearchInput("");
  };

  const hasFilters = !!(filters.search || filters.status || filters.country || filters.department_id || filters.employment_type);

  const employees = data?.data ?? [];
  const meta = data?.meta;

  const statusColors: Record<string, string> = {
    active:     "bg-emerald-50 text-emerald-700",
    inactive:   "bg-gray-100 text-gray-600",
    terminated: "bg-red-50 text-red-600",
    on_leave:   "bg-amber-50 text-amber-700",
  };

  return (
    <div className="p-8 space-y-6 animate-fade-in">
      <PageHeader
        title="Employees"
        subtitle={meta ? `${meta.total_count.toLocaleString()} total employees` : "Loading..."}
        action={
          <Button variant="gradient" onClick={() => setShowAddModal(true)}>
            <Plus className="h-4 w-4" />
            Add Employee
          </Button>
        }
      />

      {/* Active department banner */}
      {filters.department_id && urlDeptName && (
        <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-indigo-50 border border-indigo-100 animate-fade-in">
          <Building2 className="h-4 w-4 text-indigo-600 shrink-0" />
          <p className="text-sm text-indigo-700 font-medium flex-1">
            Showing employees in <span className="font-bold">{urlDeptName}</span>
          </p>
          <Button
            variant="ghost"
            size="xs"
            className="text-indigo-500 hover:bg-indigo-100"
            onClick={() => {
              setFilters((f) => ({ ...f, department_id: undefined, page: 1 }));
              window.history.replaceState({}, "", "/employees");
            }}
          >
            <X className="h-3.5 w-3.5" />
            Clear filter
          </Button>
        </div>
      )}

      {/* Search + filter bar */}
      <Card className="p-4">
        <div className="flex gap-3 items-center flex-wrap">
          <form onSubmit={handleSearch} className="flex gap-2 flex-1 min-w-[220px]">
            <Input
              placeholder="Search name, email, title, ID..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              icon={<Search className="h-4 w-4" />}
              className="max-w-sm"
            />
            <Button type="submit" variant="outline" size="sm">Search</Button>
          </form>

          <div className="flex items-center gap-2 ml-auto">
            {hasFilters && (
              <Button variant="ghost" size="sm" onClick={clearFilters} className="text-red-500 hover:bg-red-50">
                <X className="h-3.5 w-3.5" />
                Clear
              </Button>
            )}
            <Button
              variant={showFilters ? "primary" : "outline"}
              size="sm"
              onClick={() => setShowFilters((v) => !v)}
            >
              <SlidersHorizontal className="h-4 w-4" />
              Filters
              {hasFilters && (
                <span className="ml-1 w-4 h-4 rounded-full bg-white/30 text-[10px] flex items-center justify-center font-bold">
                  {[filters.status, filters.country, filters.department_id, filters.employment_type].filter(Boolean).length}
                </span>
              )}
            </Button>
          </div>
        </div>

        {showFilters && (
          <div className="mt-4 pt-4 border-t border-gray-100 grid grid-cols-2 md:grid-cols-4 gap-3 animate-fade-in">
            <Select
              placeholder="All Statuses"
              value={filters.status ?? ""}
              onChange={(e) => updateFilter("status", e.target.value)}
              options={[
                { value: "active", label: "Active" },
                { value: "inactive", label: "Inactive" },
                { value: "terminated", label: "Terminated" },
                { value: "on_leave", label: "On Leave" },
              ]}
            />
            <Select
              placeholder="All Countries"
              value={filters.country ?? ""}
              onChange={(e) => updateFilter("country", e.target.value)}
              options={COUNTRIES.map((c) => ({ value: c, label: c }))}
            />
            <Select
              placeholder="All Departments"
              value={filters.department_id ?? ""}
              onChange={(e) => updateFilter("department_id", e.target.value)}
              options={(departments ?? []).map((d) => ({ value: String(d.id), label: d.name }))}
            />
            <Select
              placeholder="Employment Type"
              value={filters.employment_type ?? ""}
              onChange={(e) => updateFilter("employment_type", e.target.value)}
              options={[
                { value: "full_time", label: "Full Time" },
                { value: "part_time", label: "Part Time" },
                { value: "contract", label: "Contract" },
                { value: "intern", label: "Intern" },
              ]}
            />
          </div>
        )}
      </Card>

      {/* Table */}
      <Card className="overflow-hidden">
        {isLoading ? (
          <PageLoader />
        ) : employees.length === 0 ? (
          <EmptyState
            icon={<Search className="h-8 w-8" />}
            title="No employees found"
            description="Try adjusting your search or filters."
          />
        ) : (
          <div className={`overflow-x-auto transition-opacity duration-200 ${isFetching ? "opacity-60" : "opacity-100"}`}>
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50/60">
                  {[
                    { key: "employee_id", label: "ID" },
                    { key: "first_name",  label: "Employee" },
                    { key: "job_title",   label: "Role" },
                    { key: null,          label: "Department" },
                    { key: "country",     label: "Location" },
                    { key: null,          label: "Salary" },
                    { key: null,          label: "Status" },
                    { key: "hire_date",   label: "Hired" },
                    { key: null,          label: "" },
                  ].map((col) => (
                    <th key={col.label} className="text-left px-5 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider whitespace-nowrap">
                      {col.key ? (
                        <button onClick={() => handleSort(col.key!)} className="flex items-center gap-1 hover:text-gray-700 transition-colors">
                          {col.label}
                          <ArrowUpDown className="h-3 w-3" />
                        </button>
                      ) : col.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {employees.map((emp, i) => (
                  <tr
                    key={emp.id}
                    className="table-row-hover transition-colors group animate-fade-in"
                    style={{ animationDelay: `${Math.min(i * 20, 200)}ms` }}
                  >
                    <td className="px-5 py-4">
                      <span className="text-xs font-mono text-gray-400 bg-gray-50 px-2 py-0.5 rounded-lg">
                        {emp.employee_id}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex items-center justify-center w-8 h-8 rounded-full bg-gradient-to-br from-indigo-400 to-purple-500 text-white text-xs font-bold shrink-0">
                          {emp.first_name[0]}{emp.last_name[0]}
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-gray-900">{emp.full_name}</p>
                          <p className="text-xs text-gray-400">{emp.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-sm text-gray-600">{emp.job_title ?? "—"}</td>
                    <td className="px-5 py-4">
                      {emp.department ? (
                        <Badge className="bg-indigo-50 text-indigo-700">{emp.department.name}</Badge>
                      ) : <span className="text-gray-300">—</span>}
                    </td>
                    <td className="px-5 py-4">
                      <div className="text-xs text-gray-500">
                        {emp.city && <span>{emp.city}, </span>}
                        <span>{emp.country ?? "—"}</span>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      {emp.current_salary ? (
                        <div>
                          <p className="text-sm font-bold text-emerald-600">
                            {formatCurrency(emp.current_salary.base_salary, emp.current_salary.currency)}
                          </p>
                          {emp.current_salary.pay_grade && (
                            <span className="text-[10px] text-gray-400">{emp.current_salary.pay_grade}</span>
                          )}
                        </div>
                      ) : (
                        <span className="text-xs text-gray-300 italic">No record</span>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <Badge className={statusColors[emp.status] ?? "bg-gray-100 text-gray-600"} dot>
                        {titleCase(emp.status)}
                      </Badge>
                    </td>
                    <td className="px-5 py-4 text-xs text-gray-400">{formatDate(emp.hire_date)}</td>
                    <td className="px-5 py-4">
                      <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                        <Link to={`/employees/${emp.id}`}>
                          <Button variant="ghost" size="xs" className="text-indigo-600 hover:bg-indigo-50">
                            <Eye className="h-3.5 w-3.5" />
                            View
                          </Button>
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {meta && meta.total_pages > 1 && (
          <div className="flex items-center justify-between px-5 py-4 border-t border-gray-100 bg-gray-50/40">
            <p className="text-xs text-gray-500">
              Page <span className="font-semibold text-gray-700">{meta.current_page}</span> of{" "}
              <span className="font-semibold text-gray-700">{meta.total_pages}</span> ·{" "}
              <span className="font-semibold text-gray-700">{meta.total_count.toLocaleString()}</span> total
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline" size="sm"
                disabled={meta.current_page <= 1 || isFetching}
                onClick={() => setFilters((f) => ({ ...f, page: f.page! - 1 }))}
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Prev
              </Button>
              <Button
                variant="outline" size="sm"
                disabled={meta.current_page >= meta.total_pages || isFetching}
                onClick={() => setFilters((f) => ({ ...f, page: f.page! + 1 }))}
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        )}
      </Card>

      {showAddModal && (
        <AddEmployeeModal departments={departments ?? []} onClose={() => setShowAddModal(false)} />
      )}
    </div>
  );
}
