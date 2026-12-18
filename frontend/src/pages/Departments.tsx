import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { getDepartments, createDepartment } from "../api";
import { Button, Card, Input, PageLoader, StatCard, PageHeader, Badge } from "../components/ui";
import { formatCurrency, formatNumber } from "../lib/utils";
import { Building2, Users, DollarSign, Plus, X, TrendingUp, ChevronRight } from "lucide-react";

const DEPT_COLORS = [
  "from-indigo-500 to-purple-600",
  "from-blue-500 to-cyan-600",
  "from-emerald-500 to-teal-600",
  "from-orange-500 to-amber-600",
  "from-pink-500 to-rose-600",
  "from-violet-500 to-purple-600",
  "from-cyan-500 to-blue-600",
  "from-teal-500 to-emerald-600",
  "from-amber-500 to-orange-600",
  "from-rose-500 to-pink-600",
  "from-indigo-400 to-blue-500",
  "from-green-500 to-emerald-600",
  "from-purple-500 to-violet-600",
];

export default function DepartmentsPage() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");

  const { data: departments, isLoading } = useQuery({
    queryKey: ["departments"],
    queryFn: getDepartments,
  });

  const mutation = useMutation({
    mutationFn: createDepartment,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["departments"] });
      setShowForm(false);
      setName(""); setDesc("");
    },
  });

  if (isLoading) return <PageLoader />;

  const totalHeadcount = departments?.reduce((s, d) => s + d.employee_count, 0) ?? 0;
  const avgSalary = departments && departments.length > 0
    ? departments.reduce((s, d) => s + d.average_salary, 0) / departments.length : 0;
  const topDept = departments?.sort((a, b) => b.employee_count - a.employee_count)[0];

  return (
    <div className="p-8 space-y-6 animate-fade-in">
      <PageHeader
        title="Departments"
        subtitle={`${departments?.length ?? 0} departments across the organization`}
        action={
          <Button variant="gradient" onClick={() => setShowForm((v) => !v)}>
            <Plus className="h-4 w-4" />
            Add Department
          </Button>
        }
      />

      {/* KPIs */}
      <div className="grid grid-cols-3 gap-4 stagger-children">
        <StatCard label="Total Departments"      value={departments?.length ?? 0}  icon={<Building2 className="h-5 w-5" />}  color="blue"   gradient />
        <StatCard label="Total Active Employees" value={formatNumber(totalHeadcount)} icon={<Users className="h-5 w-5" />}     color="green"  gradient />
        <StatCard label="Avg Salary (USD)"        value={formatCurrency(avgSalary)} icon={<DollarSign className="h-5 w-5" />} color="purple" gradient />
      </div>

      {/* Add form */}
      {showForm && (
        <Card className="p-5 border-indigo-100 animate-scale-in">
          <div className="flex items-center justify-between mb-4">
            <p className="font-semibold text-gray-900 flex items-center gap-2">
              <Building2 className="h-4 w-4 text-indigo-600" />
              New Department
            </p>
            <button onClick={() => setShowForm(false)} className="text-gray-400 hover:text-gray-600 transition-colors">
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="flex gap-3">
            <Input
              placeholder="Department name *"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="max-w-xs"
            />
            <Input
              placeholder="Description (optional)"
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              className="flex-1"
            />
            <Button
              variant="gradient"
              loading={mutation.isPending}
              disabled={!name.trim()}
              onClick={() => mutation.mutate({ name, description: desc })}
            >
              Create
            </Button>
          </div>
        </Card>
      )}

      {/* Department Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 stagger-children">
        {departments?.map((dept, i) => (
          <Card
            key={dept.id}
            className="overflow-hidden hover:shadow-lg transition-all duration-300 hover:-translate-y-1 animate-fade-in cursor-pointer group"
            style={{ animationDelay: `${i * 40}ms` }}
            onClick={() => navigate(`/employees?department_id=${dept.id}&department_name=${encodeURIComponent(dept.name)}`)}
          >
            {/* Gradient header */}
            <div className={`h-1.5 bg-gradient-to-r ${DEPT_COLORS[i % DEPT_COLORS.length]}`} />

            <div className="p-5">
              <div className="flex items-start gap-3 mb-4">
                <div className={`flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br ${DEPT_COLORS[i % DEPT_COLORS.length]} text-white shadow-md shrink-0`}>
                  <Building2 className="h-5 w-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-gray-900 text-sm group-hover:text-indigo-700 transition-colors">{dept.name}</p>
                  {dept.description && (
                    <p className="text-xs text-gray-400 mt-0.5 line-clamp-1">{dept.description}</p>
                  )}
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {dept.employee_count === topDept?.employee_count && (
                    <Badge className="bg-amber-50 text-amber-600 text-[10px]">Largest</Badge>
                  )}
                  <ChevronRight className="h-4 w-4 text-gray-300 group-hover:text-indigo-500 group-hover:translate-x-0.5 transition-all" />
                </div>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-gray-50 rounded-xl p-3">
                  <div className="flex items-center gap-1.5 mb-1">
                    <Users className="h-3.5 w-3.5 text-gray-400" />
                    <p className="text-xs text-gray-400">Employees</p>
                  </div>
                  <p className="text-xl font-bold text-gray-900">{formatNumber(dept.employee_count)}</p>
                </div>
                <div className="bg-emerald-50 rounded-xl p-3">
                  <div className="flex items-center gap-1.5 mb-1">
                    <TrendingUp className="h-3.5 w-3.5 text-emerald-500" />
                    <p className="text-xs text-gray-400">Avg Salary</p>
                  </div>
                  <p className="text-lg font-bold text-emerald-600">
                    {dept.average_salary ? formatCurrency(dept.average_salary) : "—"}
                  </p>
                </div>
              </div>

              {/* Click hint */}
              <p className="mt-3 text-xs text-gray-300 group-hover:text-indigo-400 transition-colors flex items-center gap-1">
                <Users className="h-3 w-3" />
                View all employees →
              </p>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
