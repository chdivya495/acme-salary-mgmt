import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { getPayInsights } from "../api";
import { Card, CardHeader, CardTitle, CardContent, PageLoader, Badge, PageHeader, Select } from "../components/ui";
import { formatCurrency, formatNumber } from "../lib/utils";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell, ReferenceLine,
} from "recharts";
import { AlertTriangle, ArrowUpRight } from "lucide-react";

const COLORS = ["#6366f1","#10b981","#f59e0b","#ef4444","#8b5cf6","#ec4899","#06b6d4","#f97316"];

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const RangeTip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-gray-100 rounded-xl shadow-xl p-3 text-xs">
      <p className="font-semibold text-gray-700 mb-2">{label}</p>
      {payload.map((p: any) => (
        <p key={p.name} style={{ color: p.fill || p.stroke }}>
          {p.name}: {formatCurrency(p.value)}
        </p>
      ))}
    </div>
  );
};

export default function PayInsightsPage() {
  const [groupBy, setGroupBy] = useState("department");

  const { data, isLoading } = useQuery({
    queryKey: ["analytics", "payInsights", groupBy],
    queryFn: () => getPayInsights(groupBy),
  });

  if (isLoading) return <PageLoader />;

  const stats = data?.stats ?? [];
  const underpaid = data?.underpaid ?? [];

  // Build chart data for percentile range bars
  const chartData = stats.slice(0, 10).map((s: any) => ({
    name: s.group?.length > 16 ? s.group.slice(0, 16) + "…" : s.group,
    fullName: s.group,
    p25: s.p25,
    median: s.median,
    p75: s.p75,
    mean: s.mean,
    spread: s.p75 - s.p25,
  }));

  return (
    <div className="p-8 space-y-8 animate-fade-in">
      <PageHeader
        title="Pay Insights"
        subtitle="Percentile analysis, outliers, and pay equity — all in USD equivalent."
        action={
          <Select
            value={groupBy}
            onChange={(e) => setGroupBy(e.target.value)}
            options={[
              { value: "department", label: "By Department" },
              { value: "country",    label: "By Country" },
              { value: "job_title",  label: "By Job Title" },
            ]}
            className="w-44"
          />
        }
      />

      {/* Percentile chart */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Salary Percentiles (P25 / Median / P75)</CardTitle>
            <Badge className="bg-indigo-50 text-indigo-600">USD equivalent</Badge>
          </div>
          <p className="text-xs text-gray-400 mt-1">
            Each bar shows the interquartile range (P25→P75). The line marks the median.
          </p>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={340}>
            <BarChart data={chartData} layout="vertical" margin={{ left: 20, right: 60 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 10, fill: "#9ca3af" }}
                tickFormatter={(v) => `$${(v / 1000).toFixed(0)}K`}
                axisLine={false} tickLine={false} />
              <YAxis type="category" dataKey="name" tick={{ fontSize: 10, fill: "#6b7280" }}
                width={120} axisLine={false} tickLine={false} />
              <Tooltip content={<RangeTip />} cursor={{ fill: "rgba(0,0,0,0.03)" }} />
              <Bar dataKey="p25" name="P25" stackId="a" fill="transparent" />
              <Bar dataKey="spread" name="IQR (P25–P75)" stackId="a" radius={[0, 4, 4, 0]} maxBarSize={22}>
                {chartData.map((_: any, i: number) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} fillOpacity={0.7} />
                ))}
              </Bar>
              <ReferenceLine x={0} stroke="#e5e7eb" />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Percentile table */}
      <Card>
        <CardHeader>
          <CardTitle>Full Percentile Breakdown</CardTitle>
        </CardHeader>
        <CardContent className="p-0 pb-2">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-y border-gray-50 bg-gray-50/60">
                  <th className="text-left px-5 py-3 text-xs font-semibold text-gray-400 uppercase">Group</th>
                  <th className="text-right px-5 py-3 text-xs font-semibold text-gray-400 uppercase">N</th>
                  <th className="text-right px-5 py-3 text-xs font-semibold text-gray-400 uppercase">Min</th>
                  <th className="text-right px-5 py-3 text-xs font-semibold text-gray-400 uppercase">P25</th>
                  <th className="text-right px-5 py-3 text-xs font-semibold text-gray-400 uppercase">Median</th>
                  <th className="text-right px-5 py-3 text-xs font-semibold text-gray-400 uppercase">Mean</th>
                  <th className="text-right px-5 py-3 text-xs font-semibold text-gray-400 uppercase">P75</th>
                  <th className="text-right px-5 py-3 text-xs font-semibold text-gray-400 uppercase">P90</th>
                  <th className="text-right px-5 py-3 text-xs font-semibold text-gray-400 uppercase">Max</th>
                  <th className="text-right px-5 py-3 text-xs font-semibold text-gray-400 uppercase">Pay Gap</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {stats.map((s: any, i: number) => (
                  <tr key={s.group} className="table-row-hover">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full shrink-0" style={{ background: COLORS[i % COLORS.length] }} />
                        <span className="text-sm font-semibold text-gray-800">{s.group}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-right text-gray-500">{formatNumber(s.headcount)}</td>
                    <td className="px-5 py-3 text-right text-gray-400 text-xs">{formatCurrency(s.min)}</td>
                    <td className="px-5 py-3 text-right text-blue-600">{formatCurrency(s.p25)}</td>
                    <td className="px-5 py-3 text-right font-bold text-indigo-600">{formatCurrency(s.median)}</td>
                    <td className="px-5 py-3 text-right text-gray-600">{formatCurrency(s.mean)}</td>
                    <td className="px-5 py-3 text-right text-emerald-600">{formatCurrency(s.p75)}</td>
                    <td className="px-5 py-3 text-right text-orange-600">{formatCurrency(s.p90)}</td>
                    <td className="px-5 py-3 text-right text-gray-400 text-xs">{formatCurrency(s.max)}</td>
                    <td className="px-5 py-3 text-right">
                      {s.gender_gap ? (
                        <Badge className={s.gender_gap.gap_pct > 10 ? "bg-red-50 text-red-600" : "bg-emerald-50 text-emerald-600"}>
                          {s.gender_gap.gap_pct}%
                        </Badge>
                      ) : (
                        <span className="text-xs text-gray-300">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Underpaid list */}
      {underpaid.length > 0 && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-amber-500" />
                  Underpaid Employees
                </CardTitle>
                <p className="text-xs text-gray-400 mt-1">
                  Employees earning below 85% of P25 for their job title. Top {underpaid.length} shown.
                </p>
              </div>
              <Badge className="bg-amber-50 text-amber-600">{underpaid.length} flagged</Badge>
            </div>
          </CardHeader>
          <CardContent className="p-0 pb-2">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-y border-gray-50 bg-gray-50/60">
                  <th className="text-left px-5 py-3 text-xs font-semibold text-gray-400 uppercase">Employee</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-gray-400 uppercase">Job Title</th>
                  <th className="text-right px-5 py-3 text-xs font-semibold text-gray-400 uppercase">Current (USD)</th>
                  <th className="text-right px-5 py-3 text-xs font-semibold text-gray-400 uppercase">P25 for Title</th>
                  <th className="text-right px-5 py-3 text-xs font-semibold text-gray-400 uppercase">Gap</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {underpaid.map((emp: any) => {
                  const gap = ((emp.p25_for_title - emp.salary_usd) / emp.p25_for_title * 100).toFixed(1);
                  return (
                    <tr key={emp.id} className="table-row-hover">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2.5">
                          <div className="flex items-center justify-center w-7 h-7 rounded-full bg-amber-100 text-amber-700 text-xs font-bold shrink-0">
                            {emp.full_name?.[0]}
                          </div>
                          <span className="text-sm font-medium text-gray-800">{emp.full_name}</span>
                        </div>
                      </td>
                      <td className="px-5 py-3 text-sm text-gray-500">{emp.job_title}</td>
                      <td className="px-5 py-3 text-right font-semibold text-red-600">{formatCurrency(emp.salary_usd)}</td>
                      <td className="px-5 py-3 text-right text-gray-500">{formatCurrency(emp.p25_for_title)}</td>
                      <td className="px-5 py-3 text-right">
                        <Badge className="bg-red-50 text-red-600">-{gap}%</Badge>
                      </td>
                      <td className="px-5 py-3">
                        <Link to={`/employees/${emp.id}`}>
                          <button className="text-xs text-indigo-500 hover:text-indigo-700 flex items-center gap-1 transition-colors">
                            View <ArrowUpRight className="h-3 w-3" />
                          </button>
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
