import { useQuery } from "@tanstack/react-query";
import {
  getSalaryDistribution, getDepartmentBreakdown,
  getCountryBreakdown, getGenderPayGap, getTopEarners,
} from "../api";
import { Card, CardHeader, CardTitle, CardContent, PageLoader, Badge, StatCard, PageHeader } from "../components/ui";
import { formatCurrency, formatNumber } from "../lib/utils";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell,
} from "recharts";
import { TrendingUp, Users, Globe, Award } from "lucide-react";

const COLORS = ["#6366f1","#10b981","#f59e0b","#ef4444","#8b5cf6","#ec4899","#06b6d4","#f97316"];

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const CurrencyTip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-gray-100 rounded-xl shadow-xl p-3 text-sm">
      {label && <p className="font-semibold text-gray-700 mb-1">{label}</p>}
      <p className="text-emerald-600 font-bold">{formatCurrency(Number(payload[0].value))}</p>
    </div>
  );
};
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const CountTip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-gray-100 rounded-xl shadow-xl p-3 text-sm">
      {label && <p className="font-semibold text-gray-700 mb-1">{label}</p>}
      <p className="text-indigo-600 font-bold">{formatNumber(Number(payload[0].value))} employees</p>
    </div>
  );
};

export default function AnalyticsPage() {
  const { data: dist,     isLoading: l1 } = useQuery({ queryKey: ["analytics","salaryDistribution"], queryFn: getSalaryDistribution });
  const { data: deptData, isLoading: l2 } = useQuery({ queryKey: ["analytics","departmentBreakdown"], queryFn: getDepartmentBreakdown });
  const { data: countryData }              = useQuery({ queryKey: ["analytics","countryBreakdown"],   queryFn: getCountryBreakdown });
  const { data: genderData }               = useQuery({ queryKey: ["analytics","genderPayGap"],       queryFn: getGenderPayGap });
  const { data: topEarners }               = useQuery({ queryKey: ["analytics","topEarners",10],      queryFn: () => getTopEarners(10) });

  if (l1 || l2) return <PageLoader />;

  const totalPayroll = deptData?.departments.reduce((s, d) => s + d.total_payroll_usd, 0) ?? 0;
  const totalHeadcount = deptData?.departments.reduce((s, d) => s + d.headcount, 0) ?? 0;

  return (
    <div className="p-8 space-y-8 animate-fade-in">
      <PageHeader
        title="Analytics"
        subtitle="Comprehensive compensation insights across your organization."
      />

      {/* Quick KPIs */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4 stagger-children">
        <StatCard label="Total Headcount"   value={formatNumber(totalHeadcount)}                                        icon={<Users className="h-5 w-5" />}     color="blue"   gradient />
        <StatCard label="Total Payroll"     value={`$${(totalPayroll / 1_000_000).toFixed(1)}M`}                        icon={<TrendingUp className="h-5 w-5" />} color="green"  gradient />
        <StatCard label="Countries"         value={countryData?.countries.length ?? 0}                                  icon={<Globe className="h-5 w-5" />}     color="purple" gradient />
        <StatCard label="Gender Pay Gap"    value={`${genderData?.pay_gap_percentage ?? 0}%`} sub="male vs female avg"  icon={<Award className="h-5 w-5" />}     color={genderData && genderData.pay_gap_percentage > 10 ? "red" : "orange"} gradient />
      </div>

      {/* Row 1: Salary Distribution + Gender Pay Gap */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Salary Distribution</CardTitle>
              <Badge className="bg-indigo-50 text-indigo-600">By band</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={270}>
              <BarChart data={dist?.distribution} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
                <defs>
                  <linearGradient id="distGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#6366f1" stopOpacity={1} />
                    <stop offset="100%" stopColor="#8b5cf6" stopOpacity={0.7} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 10, fill: "#9ca3af" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: "#9ca3af" }} axisLine={false} tickLine={false} />
                <Tooltip content={<CountTip />} cursor={{ fill: "rgba(99,102,241,0.05)" }} />
                <Bar dataKey="count" fill="url(#distGrad)" radius={[6, 6, 0, 0]} maxBarSize={52} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Gender Pay Analysis</CardTitle>
              <Badge className={genderData && genderData.pay_gap_percentage > 10 ? "bg-red-50 text-red-600" : "bg-emerald-50 text-emerald-600"}>
                {genderData?.pay_gap_percentage}% gap
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={genderData?.by_gender} layout="vertical" margin={{ left: 10, right: 30 }}>
                <defs>
                  {genderData?.by_gender.map((_, i) => (
                    <linearGradient key={i} id={`gGrad${i}`} x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor={COLORS[i % COLORS.length]} stopOpacity={0.8} />
                      <stop offset="100%" stopColor={COLORS[i % COLORS.length]} stopOpacity={1} />
                    </linearGradient>
                  ))}
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 10, fill: "#9ca3af" }} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}K`} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="gender" tick={{ fontSize: 11, fill: "#6b7280" }} tickFormatter={(v) => v.charAt(0).toUpperCase() + v.slice(1).replace("_", " ")} width={80} axisLine={false} tickLine={false} />
                <Tooltip content={<CurrencyTip />} cursor={{ fill: "rgba(0,0,0,0.03)" }} />
                <Bar dataKey="avg_salary_usd" radius={[0, 6, 6, 0]} maxBarSize={36}>
                  {genderData?.by_gender.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
            <div className="mt-4 grid grid-cols-2 gap-2">
              {genderData?.by_gender.map((g, i) => (
                <div key={g.gender} className="flex items-center justify-between p-3 rounded-xl bg-gray-50 text-xs">
                  <div className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />
                    <span className="font-medium capitalize text-gray-700">{g.gender.replace("_", " ")}</span>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-gray-900">{formatCurrency(g.avg_salary_usd)}</p>
                    <p className="text-gray-400">{formatNumber(g.headcount)}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Row 2: Dept avg salary + Country pie */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Average Salary by Department</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={320}>
              <BarChart data={deptData?.departments.slice(0, 10)} layout="vertical" margin={{ left: 10, right: 40 }}>
                <defs>
                  <linearGradient id="deptGrad" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#10b981" stopOpacity={0.8} />
                    <stop offset="100%" stopColor="#059669" stopOpacity={1} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 10, fill: "#9ca3af" }} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}K`} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="department" tick={{ fontSize: 10, fill: "#6b7280" }} width={110} axisLine={false} tickLine={false} />
                <Tooltip content={<CurrencyTip />} cursor={{ fill: "rgba(0,0,0,0.03)" }} />
                <Bar dataKey="avg_salary_usd" fill="url(#deptGrad)" radius={[0, 6, 6, 0]} maxBarSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Headcount by Country</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie
                  data={countryData?.countries}
                  dataKey="headcount"
                  nameKey="country"
                  cx="50%" cy="50%"
                  innerRadius={60}
                  outerRadius={110}
                  paddingAngle={3}
                  label={({ name, percent }) => `${name} ${percent ? (percent * 100).toFixed(0) : 0}%`}
                  labelLine
                >
                  {countryData?.countries.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} strokeWidth={0} />
                  ))}
                </Pie>
                <Tooltip content={<CountTip />} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Row 3: Country table + Top earners */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle>Compensation by Country</CardTitle></CardHeader>
          <CardContent className="p-0 pb-2">
            <table className="w-full">
              <thead>
                <tr className="border-y border-gray-50 bg-gray-50/60">
                  <th className="text-left px-6 py-3 text-xs font-semibold text-gray-400 uppercase">Country</th>
                  <th className="text-right px-6 py-3 text-xs font-semibold text-gray-400 uppercase">Headcount</th>
                  <th className="text-right px-6 py-3 text-xs font-semibold text-gray-400 uppercase">Avg Salary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {countryData?.countries.map((c, i) => (
                  <tr key={c.country} className="table-row-hover">
                    <td className="px-6 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <div className="w-2 h-2 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />
                        <span className="text-sm font-semibold text-gray-800">{c.country}</span>
                      </div>
                    </td>
                    <td className="px-6 py-3.5 text-right text-sm text-gray-600">{formatNumber(c.headcount)}</td>
                    <td className="px-6 py-3.5 text-right text-sm font-bold text-emerald-600">{formatCurrency(c.avg_salary_usd)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Top 10 Earners</CardTitle>
              <Badge className="bg-amber-50 text-amber-600">By base salary</Badge>
            </div>
          </CardHeader>
          <CardContent className="p-0 pb-2">
            <table className="w-full">
              <thead>
                <tr className="border-y border-gray-50 bg-gray-50/60">
                  <th className="text-left px-6 py-3 text-xs font-semibold text-gray-400 uppercase">#</th>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-gray-400 uppercase">Name</th>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-gray-400 uppercase">Country</th>
                  <th className="text-right px-6 py-3 text-xs font-semibold text-gray-400 uppercase">Salary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {topEarners?.top_earners.map((e, i) => (
                  <tr key={e.id} className="table-row-hover">
                    <td className="px-6 py-3.5">
                      <div className={`flex items-center justify-center w-6 h-6 rounded-lg text-xs font-bold text-white ${
                        i === 0 ? "bg-amber-400" : i === 1 ? "bg-gray-400" : i === 2 ? "bg-amber-700" : "bg-indigo-300"
                      }`}>
                        {i + 1}
                      </div>
                    </td>
                    <td className="px-6 py-3.5">
                      <p className="text-sm font-semibold text-gray-900">{e.full_name}</p>
                      <p className="text-xs text-gray-400">{e.job_title}</p>
                    </td>
                    <td className="px-6 py-3.5 text-xs text-gray-500">{e.country}</td>
                    <td className="px-6 py-3.5 text-right font-bold text-emerald-600 text-sm">
                      {formatCurrency(e.base_salary, e.currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
