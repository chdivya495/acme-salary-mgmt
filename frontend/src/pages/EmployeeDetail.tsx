import { useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getEmployee, createSalaryRecord, deleteSalaryRecord } from "../api";
import {
  Button, Badge, Card, CardHeader, CardTitle, CardContent,
  Input, Select, PageLoader, StatCard,
} from "../components/ui";
import { formatCurrency, formatDate, getStatusColor, getEmploymentTypeColor, titleCase } from "../lib/utils";
import {
  ArrowLeft, DollarSign, Calendar, MapPin, Briefcase,
  Plus, Trash2, TrendingUp, User, Mail, Phone,
  CheckCircle2, Clock,
} from "lucide-react";

export default function EmployeeDetailPage() {
  const { id } = useParams<{ id: string }>();
  const qc = useQueryClient();
  const [showSalaryForm, setShowSalaryForm] = useState(false);
  const [salaryForm, setSalaryForm] = useState({
    base_salary: "", bonus: "", currency: "USD",
    effective_date: new Date().toISOString().split("T")[0],
    pay_grade: "", notes: "",
  });

  const { data: employee, isLoading } = useQuery({
    queryKey: ["employee", id],
    queryFn: () => getEmployee(Number(id)),
  });

  const addSalary = useMutation({
    mutationFn: (p: any) => createSalaryRecord(Number(id), p),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["employee", id] });
      setShowSalaryForm(false);
      setSalaryForm({ base_salary: "", bonus: "", currency: "USD", effective_date: new Date().toISOString().split("T")[0], pay_grade: "", notes: "" });
    },
  });

  const deleteSalary = useMutation({
    mutationFn: (rId: number) => deleteSalaryRecord(Number(id), rId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["employee", id] }),
  });

  if (isLoading) return <PageLoader />;
  if (!employee) return <div className="p-8 text-gray-500">Employee not found</div>;

  const current = employee.current_salary;
  const history = employee.salary_history ?? [];

  const initials = `${employee.first_name[0]}${employee.last_name[0]}`;

  return (
    <div className="p-8 space-y-6 max-w-5xl mx-auto animate-fade-in">
      {/* Back */}
      <Link to="/employees" className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-indigo-600 transition-colors font-medium group">
        <ArrowLeft className="h-4 w-4 group-hover:-translate-x-1 transition-transform" />
        Back to Employees
      </Link>

      {/* Profile Hero Card */}
      <Card className="overflow-hidden">
        {/* Top gradient bar */}
        <div className="h-2 bg-gradient-to-r from-indigo-500 via-purple-500 to-blue-500" />

        <div className="p-6">
          <div className="flex items-start gap-6">
            {/* Avatar */}
            <div className="relative shrink-0">
              <div className="flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white text-2xl font-bold shadow-lg shadow-indigo-500/30">
                {initials}
              </div>
              <div className={`absolute -bottom-1 -right-1 w-5 h-5 rounded-full border-2 border-white ${
                employee.status === "active" ? "bg-emerald-500" :
                employee.status === "on_leave" ? "bg-amber-500" : "bg-gray-400"
              }`} />
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-4 flex-wrap">
                <div>
                  <h1 className="text-2xl font-bold text-gray-900">{employee.full_name}</h1>
                  <p className="text-gray-500 mt-0.5">{employee.job_title ?? "No title"}</p>
                  <p className="text-xs font-mono text-gray-400 mt-1 bg-gray-100 inline-block px-2 py-0.5 rounded-lg">
                    {employee.employee_id}
                  </p>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge className={getStatusColor(employee.status)} dot>{titleCase(employee.status)}</Badge>
                  <Badge className={getEmploymentTypeColor(employee.employment_type)}>{titleCase(employee.employment_type)}</Badge>
                </div>
              </div>

              {/* Detail grid */}
              <div className="mt-5 grid grid-cols-2 md:grid-cols-4 gap-3">
                <div className="flex items-center gap-2 text-sm text-gray-500">
                  <div className="p-1.5 rounded-lg bg-gray-100"><Mail className="h-3.5 w-3.5" /></div>
                  <span className="truncate text-xs">{employee.email}</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-500">
                  <div className="p-1.5 rounded-lg bg-gray-100"><MapPin className="h-3.5 w-3.5" /></div>
                  <span className="text-xs">{employee.city && `${employee.city}, `}{employee.country ?? "—"}</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-500">
                  <div className="p-1.5 rounded-lg bg-gray-100"><Briefcase className="h-3.5 w-3.5" /></div>
                  <span className="text-xs">{employee.department?.name ?? "No dept"}</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-500">
                  <div className="p-1.5 rounded-lg bg-gray-100"><Calendar className="h-3.5 w-3.5" /></div>
                  <span className="text-xs">Hired {formatDate(employee.hire_date)}</span>
                </div>
                {employee.phone && (
                  <div className="flex items-center gap-2 text-sm text-gray-500">
                    <div className="p-1.5 rounded-lg bg-gray-100"><Phone className="h-3.5 w-3.5" /></div>
                    <span className="text-xs">{employee.phone}</span>
                  </div>
                )}
                <div className="flex items-center gap-2 text-sm text-gray-500">
                  <div className="p-1.5 rounded-lg bg-gray-100"><User className="h-3.5 w-3.5" /></div>
                  <span className="text-xs capitalize">{employee.gender?.replace("_", " ") ?? "—"}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 stagger-children">
        <StatCard
          label="Current Salary"
          value={current ? formatCurrency(current.base_salary, current.currency) : "—"}
          icon={<DollarSign className="h-5 w-5" />}
          color="green"
          gradient
        />
        <StatCard
          label="Annual Bonus"
          value={current?.bonus ? formatCurrency(current.bonus, current.currency) : "—"}
          icon={<TrendingUp className="h-5 w-5" />}
          color="orange"
          gradient
        />
        <StatCard
          label="Pay Grade"
          value={current?.pay_grade ?? "—"}
          icon={<Briefcase className="h-5 w-5" />}
          color="purple"
          gradient
        />
        <StatCard
          label="Tenure"
          value={`${employee.tenure_years} yrs`}
          icon={<Clock className="h-5 w-5" />}
          color="blue"
          gradient
        />
      </div>

      {/* Salary History */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Salary History</CardTitle>
              <p className="text-xs text-gray-400 mt-0.5">{history.length} records</p>
            </div>
            <Button variant="gradient" size="sm" onClick={() => setShowSalaryForm((v) => !v)}>
              <Plus className="h-3.5 w-3.5" />
              Add Record
            </Button>
          </div>
        </CardHeader>

        {/* Add Salary Form */}
        {showSalaryForm && (
          <div className="mx-6 mb-6 p-5 rounded-2xl bg-indigo-50/60 border border-indigo-100 animate-scale-in">
            <p className="text-sm font-semibold text-indigo-700 mb-4 flex items-center gap-2">
              <Plus className="h-4 w-4" />
              New Salary Record
            </p>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              <div>
                <label className="text-xs font-semibold text-gray-500 mb-1.5 block">Base Salary *</label>
                <Input type="number" required value={salaryForm.base_salary} onChange={(e) => setSalaryForm((f) => ({ ...f, base_salary: e.target.value }))} placeholder="90000" />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500 mb-1.5 block">Bonus</label>
                <Input type="number" value={salaryForm.bonus} onChange={(e) => setSalaryForm((f) => ({ ...f, bonus: e.target.value }))} placeholder="10000" />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500 mb-1.5 block">Currency</label>
                <Select value={salaryForm.currency} onChange={(e) => setSalaryForm((f) => ({ ...f, currency: e.target.value }))} options={["USD","GBP","EUR","INR","CAD","AUD","SGD"].map((c) => ({ value: c, label: c }))} />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500 mb-1.5 block">Effective Date *</label>
                <Input type="date" required value={salaryForm.effective_date} onChange={(e) => setSalaryForm((f) => ({ ...f, effective_date: e.target.value }))} />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500 mb-1.5 block">Pay Grade</label>
                <Select value={salaryForm.pay_grade} onChange={(e) => setSalaryForm((f) => ({ ...f, pay_grade: e.target.value }))} placeholder="Select Grade" options={["L1","L2","L3","L4","L5","L6","L7","L8"].map((g) => ({ value: g, label: g }))} />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500 mb-1.5 block">Notes</label>
                <Input value={salaryForm.notes} onChange={(e) => setSalaryForm((f) => ({ ...f, notes: e.target.value }))} placeholder="e.g. Annual review" />
              </div>
            </div>
            <div className="flex gap-2 mt-4">
              <Button
                size="sm" variant="gradient"
                loading={addSalary.isPending}
                onClick={() => addSalary.mutate({
                  ...salaryForm,
                  base_salary: Number(salaryForm.base_salary),
                  bonus: salaryForm.bonus ? Number(salaryForm.bonus) : 0,
                  created_by: "HR Manager",
                })}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Save Record
              </Button>
              <Button size="sm" variant="outline" onClick={() => setShowSalaryForm(false)}>Cancel</Button>
            </div>
          </div>
        )}

        <CardContent className="p-0 pb-2">
          {history.length === 0 ? (
            <div className="p-10 text-center text-sm text-gray-400">No salary records yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-y border-gray-50 bg-gray-50/60">
                    <th className="text-left px-6 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Effective Date</th>
                    <th className="text-left px-6 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Status</th>
                    <th className="text-right px-6 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Base Salary</th>
                    <th className="text-right px-6 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Bonus</th>
                    <th className="text-left px-6 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Grade</th>
                    <th className="text-left px-6 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Notes</th>
                    <th className="px-6 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {history.map((rec, i) => (
                    <tr key={rec.id} className="table-row-hover transition-colors animate-fade-in" style={{ animationDelay: `${i * 30}ms` }}>
                      <td className="px-6 py-4 text-sm font-medium text-gray-700">{formatDate(rec.effective_date)}</td>
                      <td className="px-6 py-4">
                        {rec.end_date ? (
                          <span className="text-xs text-gray-400">{formatDate(rec.end_date)}</span>
                        ) : (
                          <Badge className="bg-emerald-50 text-emerald-700" dot>Current</Badge>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right font-bold text-emerald-600">
                        {formatCurrency(rec.base_salary, rec.currency)}
                      </td>
                      <td className="px-6 py-4 text-right text-sm text-gray-500">
                        {rec.bonus ? formatCurrency(rec.bonus, rec.currency) : "—"}
                      </td>
                      <td className="px-6 py-4">
                        {rec.pay_grade ? (
                          <Badge className="bg-indigo-50 text-indigo-700">{rec.pay_grade}</Badge>
                        ) : "—"}
                      </td>
                      <td className="px-6 py-4 text-xs text-gray-400 max-w-[180px] truncate">{rec.notes ?? "—"}</td>
                      <td className="px-6 py-4">
                        <Button
                          variant="ghost" size="xs"
                          className="text-red-400 hover:bg-red-50 hover:text-red-600"
                          onClick={() => deleteSalary.mutate(rec.id)}
                          loading={deleteSalary.isPending}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
