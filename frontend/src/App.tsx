import { BrowserRouter, Routes, Route } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import Layout from "./components/layout/Layout";
import DashboardPage from "./pages/Dashboard";
import EmployeesPage from "./pages/Employees";
import EmployeeDetailPage from "./pages/EmployeeDetail";
import AnalyticsPage from "./pages/Analytics";
import DepartmentsPage from "./pages/Departments";
import PayInsightsPage from "./pages/PayInsights";

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 1000 * 60 * 2, retry: 1 } },
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<DashboardPage />} />
            <Route path="employees" element={<EmployeesPage />} />
            <Route path="employees/:id" element={<EmployeeDetailPage />} />
            <Route path="analytics" element={<AnalyticsPage />} />
            <Route path="pay-insights" element={<PayInsightsPage />} />
            <Route path="departments" element={<DepartmentsPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
