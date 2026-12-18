import { useQuery } from "@tanstack/react-query";
import { getAnalyticsOverview, getTopEarners, getDepartmentBreakdown } from "../api";
import {
  StatCard, Card, CardHeader, CardTitle, CardContent,
  PageLoader, Badge, PageHeader,
} from "../components/ui";
import { formatCurrency, formatNumber } from "../lib/utils";
import {
  Users, DollarSign, Globe, TrendingUp,
  Building2, UserPlus, Clock, Award,
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer,
} from "recharts";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const ChartTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-gray-100 rounded-xl shadow-xl p-3 text-sm">
      {label && <p className="font-semibold text-gray-700 mb-1">{label}</p>}
      <p className="text-indigo-600 font-medium">{formatNumber(Number(payload[0].value))}</p>
    </div>
  );
};

export default function DashboardPage() {
  const { data: overview, isLoading } = useQuery({
    queryKey: ["analytics", "overview"],
    queryFn: getAnalyticsOverview,
  });
  const { data: topEarners } = useQuery({
    queryKey: ["analytics", "topEarners", 5],
    queryFn: () => getTopEarners(5),
  });
  const { data: deptData } = useQuery({
    queryKey: ["analytics", "departmentBreakdown"],
    queryFn: getDepartmentBreakdown,
  });

  if (isLoading) return <PageLoader />;

  const topDepts = deptData?.departments?.slice(0, 6) ?? [];

  return (
    <div className="p-8 space-y-8 animate-fade-in">
      {/* Header */}
      <PageHeader
        title="Dashboard"
        subtitle="Welcome back. Here's your organization at a glance."
      />

      {/* Top gradient KPI cards */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4 stagger-children">
        <StatCard
          label="Active Employees"
          value={formatNumber(overview?.total_active_employees ?? 0)}
          sub={`of ${formatNumber(overview?.total_headcount ?? 0)} total`}
          icon={<Users className="h-5 w-5" />}
          color="blue"
          gradient
        />
        <StatCard
          label="Avg. Base Salary"
          value={formatCurrency(overview?.average_salary_usd ?? 0)}
          sub="current records (USD)"
          icon={<DollarSign className="h-5 w-5" />}
          color="green"
          gradient
        />
        <StatCard
          label="Annual Payroll (Active)"
          value={`$${((overview?.annual_payroll_usd ?? 0) / 1_000_000).toFixed(1)}M`}
          sub="base salaries only"
          icon={<TrendingUp className="h-5 w-5" />}
          color="purple"
          gradient
        />
        <StatCard
          label="New Hires (Month)"
          value={overview?.new_hires_this_month ?? 0}
          sub={`Avg tenure: ${overview?.average_tenure_years ?? 0} yrs`}
          icon={<UserPlus className="h-5 w-5" />}
          color="orange"
          gradient
        />
      </div>

      {/* Secondary KPIs */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4 stagger-children">
        <StatCard label="Departments"   value={overview?.departments_count ?? 0}            icon={<Building2 className="h-5 w-5" />} color="blue" />
        <StatCard label="Countries"     value={overview?.countries_count ?? 0}               icon={<Globe className="h-5 w-5" />}     color="green" />
        <StatCard label="Annual Bonuses" value={`$${((overview?.annual_bonus_usd ?? 0) / 1_000_000).toFixed(1)}M`} icon={<Award className="h-5 w-5" />} color="orange" />
        <StatCard label="Avg. Tenure"   value={`${overview?.average_tenure_years ?? 0} yrs`} icon={<Clock className="h-5 w-5" />}     color="purple" />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Dept headcount bar */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Headcount by Department</CardTitle>
              <Badge className="bg-indigo-50 text-indigo-600">Top 6</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={topDepts} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
                <defs>
                  <linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#6366f1" stopOpacity={1} />
                    <stop offset="100%" stopColor="#8b5cf6" stopOpacity={0.8} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                <XAxis dataKey="department" tick={{ fontSize: 11, fill: "#9ca3af" }} tickFormatter={(v) => v.length > 11 ? v.slice(0, 11) + "…" : v} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "#9ca3af" }} axisLine={false} tickLine={false} />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: "rgba(99,102,241,0.05)" }} />
                <Bar dataKey="headcount" fill="url(#barGrad)" radius={[6, 6, 0, 0]} maxBarSize={48} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Top earners */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Top 5 Earners</CardTitle>
              <Badge className="bg-amber-50 text-amber-600">By Base Salary</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            {topEarners?.top_earners.map((e, i) => (
              <div
                key={e.id}
                className="flex items-center gap-3 p-3 rounded-xl bg-gray-50 hover:bg-indigo-50/60 transition-colors animate-fade-in"
                style={{ animationDelay: `${i * 60}ms` }}
              >
                <div className={`flex items-center justify-center w-8 h-8 rounded-xl text-xs font-bold text-white shrink-0 ${
                  i === 0 ? "bg-gradient-to-br from-amber-400 to-orange-500" :
                  i === 1 ? "bg-gradient-to-br from-gray-400 to-gray-500" :
                  i === 2 ? "bg-gradient-to-br from-amber-600 to-amber-700" :
                  "bg-gradient-to-br from-indigo-400 to-purple-500"
                }`}>
                  {i + 1}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-gray-900 truncate">{e.full_name}</p>
                  <p className="text-xs text-gray-500 truncate">{e.job_title}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-emerald-600">{formatCurrency(e.base_salary, e.currency)}</p>
                  {e.pay_grade && <Badge className="bg-indigo-50 text-indigo-600 text-[10px]">{e.pay_grade}</Badge>}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Dept salary table */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Department Salary Overview</CardTitle>
            <Badge className="bg-gray-100 text-gray-600">{deptData?.departments.length} departments</Badge>
          </div>
        </CardHeader>
        <CardContent className="p-0 pb-2">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-y border-gray-50">
                  <th className="text-left px-6 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Department</th>
                  <th className="text-right px-6 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Headcount</th>
                  <th className="text-right px-6 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Avg Salary</th>
                  <th className="text-right px-6 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Total Payroll</th>
                  <th className="text-right px-6 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Range</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {deptData?.departments.map((d) => (
                  <tr key={d.department_id} className="table-row-hover transition-colors">
                    <td className="px-6 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <div className="w-2 h-2 rounded-full bg-indigo-400" />
                        <span className="text-sm font-semibold text-gray-800">{d.department}</span>
                      </div>
                    </td>
                    <td className="px-6 py-3.5 text-right text-sm text-gray-600">{formatNumber(d.headcount)}</td>
                    <td className="px-6 py-3.5 text-right text-sm font-bold text-emerald-600">{formatCurrency(d.avg_salary_usd)}</td>
                    <td className="px-6 py-3.5 text-right text-sm text-gray-600">{formatCurrency(d.total_payroll_usd)}</td>
                    <td className="px-6 py-3.5 text-right text-xs text-gray-400">
                      {formatCurrency(d.min_salary_usd)} – {formatCurrency(d.max_salary_usd)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
