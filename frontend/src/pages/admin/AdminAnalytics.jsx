
import { useEffect, useState } from "react";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";

import { RefreshCw } from "lucide-react";
import api from "../../services/api";

const COLORS = ["#F59E0B", "#3B82F6", "#10B981"];

const PRIORITY_COLORS = {
  low: "#10B981",
  medium: "#F59E0B",
  high: "#EF4444",
};

function AdminAnalytics() {
  const [dashboard, setDashboard] = useState(null);
  const [departmentStats, setDepartmentStats] = useState([]);
  const [priorityStats, setPriorityStats] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const fetchAnalytics = async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const [
        dashboardResponse,
        departmentResponse,
        priorityResponse,
      ] = await Promise.all([
        api.get("/complaints/admin/dashboard"),
        api.get("/complaints/admin/department-stats"),
        api.get("/complaints/admin/priority-stats"),
      ]);

      setDashboard(dashboardResponse.data);
      setDepartmentStats(departmentResponse.data);
      setPriorityStats(priorityResponse.data);
    } catch (err) {
      console.error("Analytics loading error:", err);

      setError(
        err.response?.data?.detail ||
          "Unable to load analytics. Please try again."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const statusData = dashboard
    ? [
        {
          name: "Pending",
          value: dashboard.pending_complaints,
        },
        {
          name: "In Progress",
          value: dashboard.in_progress_complaints,
        },
        {
          name: "Resolved",
          value: dashboard.resolved_complaints,
        },
      ]
    : [];

  const statCards = dashboard
    ? [
        {
          title: "Total Complaints",
          value: dashboard.total_complaints,
          color: "text-gray-800",
        },
        {
          title: "Pending",
          value: dashboard.pending_complaints,
          color: "text-amber-600",
        },
        {
          title: "In Progress",
          value: dashboard.in_progress_complaints,
          color: "text-blue-600",
        },
        {
          title: "Resolved",
          value: dashboard.resolved_complaints,
          color: "text-green-600",
        },
      ]
    : [];

  if (loading) {
    return (
      <div className="flex min-h-[300px] items-center justify-center">
        <p className="text-gray-500">Loading analytics...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Page heading */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">
            Analytics Dashboard
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Understand complaint activity across campus.
          </p>
        </div>

        <button
          onClick={() => fetchAnalytics(true)}
          disabled={refreshing}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <RefreshCw
            size={16}
            className={refreshing ? "animate-spin" : ""}
          />
          {refreshing ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {dashboard && (
        <>
          {/* Summary cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {statCards.map((card) => (
              <div
                key={card.title}
                className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
              >
                <p className="text-sm font-medium text-gray-500">
                  {card.title}
                </p>

                <p className={`mt-3 text-3xl font-bold ${card.color}`}>
                  {card.value}
                </p>
              </div>
            ))}
          </div>

          {/* Additional user statistics */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
              <p className="text-sm font-medium text-gray-500">
                Total Students
              </p>
              <p className="mt-2 text-2xl font-bold text-gray-800">
                {dashboard.total_students}
              </p>
            </div>

            <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
              <p className="text-sm font-medium text-gray-500">
                Total Staff
              </p>
              <p className="mt-2 text-2xl font-bold text-gray-800">
                {dashboard.total_staff}
              </p>
            </div>
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            {/* Complaint status chart */}
            <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
              <h2 className="text-lg font-semibold text-gray-800">
                Complaints by Status
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                Distribution of campus complaints.
              </p>

              <div className="mt-5 h-80">
                {dashboard.total_complaints === 0 ? (
                  <div className="flex h-full items-center justify-center text-gray-500">
                    No complaint data available.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={statusData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={100}
                        label
                      >
                        {statusData.map((entry, index) => (
                          <Cell
                            key={entry.name}
                            fill={COLORS[index]}
                          />
                        ))}
                      </Pie>

                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            {/* Department chart */}
            <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
              <h2 className="text-lg font-semibold text-gray-800">
                Complaints by Department
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                Compare complaint volume across departments.
              </p>

              <div className="mt-5 h-80">
                {departmentStats.length === 0 ? (
                  <div className="flex h-full items-center justify-center text-gray-500">
                    No department data available.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={departmentStats}
                      margin={{
                        top: 10,
                        right: 10,
                        left: 0,
                        bottom: 45,
                      }}
                    >
                      <CartesianGrid strokeDasharray="3 3" />

                      <XAxis
                        dataKey="department"
                        angle={-25}
                        textAnchor="end"
                        interval={0}
                        height={65}
                        tick={{ fontSize: 11 }}
                      />

                      <YAxis allowDecimals={false} />

                      <Tooltip />

                      <Bar
                        dataKey="complaint_count"
                        name="Complaints"
                        fill="#3B82F6"
                        radius={[6, 6, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            {/* Priority chart */}
            <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
              <h2 className="text-lg font-semibold text-gray-800">
                Complaints by Priority
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                Understand the urgency of reported campus issues.
              </p>

              <div className="mt-5 h-80">
                {priorityStats.length === 0 ||
                priorityStats.every(
                  (item) => item.complaint_count === 0
                ) ? (
                  <div className="flex h-full items-center justify-center text-gray-500">
                    No priority data available.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={priorityStats}
                      margin={{
                        top: 20,
                        right: 20,
                        left: 0,
                        bottom: 10,
                      }}
                    >
                      <CartesianGrid strokeDasharray="3 3" />

                      <XAxis
                        dataKey="priority"
                        tickFormatter={(value) =>
                          value.charAt(0).toUpperCase() +
                          value.slice(1)
                        }
                      />

                      <YAxis allowDecimals={false} />

                      <Tooltip
                        formatter={(value) => [
                          value,
                          "Complaints",
                        ]}
                        labelFormatter={(label) =>
                          label.charAt(0).toUpperCase() +
                          label.slice(1) +
                          " Priority"
                        }
                      />

                      <Bar
                        dataKey="complaint_count"
                        name="Complaints"
                        radius={[6, 6, 0, 0]}
                      >
                        {priorityStats.map((item) => (
                          <Cell
                            key={item.priority}
                            fill={
                              PRIORITY_COLORS[item.priority] ||
                              "#64748B"
                            }
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default AdminAnalytics;
