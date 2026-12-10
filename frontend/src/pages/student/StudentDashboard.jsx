
import { useEffect, useState } from "react";
import {
  ClipboardList,
  Clock,
  LoaderCircle,
  CheckCircle,
  AlertCircle,
  RefreshCw,
} from "lucide-react";

import api from "../../services/api";

function StudentDashboard() {
  const [stats, setStats] = useState(null);
  const [recentComplaints, setRecentComplaints] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const fetchDashboardData = async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      // Fetch dashboard statistics and recent complaints together
      const [statsResponse, recentResponse] = await Promise.all([
        api.get("/complaints/student/dashboard"),
        api.get("/complaints/student/recent"),
      ]);

      setStats(statsResponse.data);
      setRecentComplaints(recentResponse.data);
    } catch (err) {
      console.error("Failed to fetch dashboard data:", err);

      setError(
        err.response?.data?.detail ||
          "Unable to load dashboard data."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const cards = [
    {
      title: "Total Complaints",
      value: stats?.total_complaints ?? 0,
      icon: ClipboardList,
      color: "bg-blue-100 text-blue-700",
    },
    {
      title: "Pending",
      value: stats?.pending_complaints ?? 0,
      icon: Clock,
      color: "bg-yellow-100 text-yellow-700",
    },
    {
      title: "In Progress",
      value: stats?.in_progress_complaints ?? 0,
      icon: AlertCircle,
      color: "bg-purple-100 text-purple-700",
    },
    {
      title: "Resolved",
      value: stats?.resolved_complaints ?? 0,
      icon: CheckCircle,
      color: "bg-green-100 text-green-700",
    },
  ];

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoaderCircle
          className="animate-spin text-blue-600"
          size={36}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 p-6 md:p-10">
      <div className="max-w-7xl mx-auto">

        {/* Dashboard heading and refresh button */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-800">
              Student Dashboard
            </h1>

            <p className="text-gray-500 mt-2">
              Track and manage your campus complaints.
            </p>
          </div>

          <button
            onClick={() => fetchDashboardData(true)}
            disabled={refreshing}
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-white border border-gray-300 text-gray-700 text-sm font-medium hover:bg-gray-50 disabled:opacity-50 transition"
          >
            <RefreshCw
              size={17}
              className={refreshing ? "animate-spin" : ""}
            />

            {refreshing ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        {/* Error message */}
        {error && (
          <div className="flex items-start gap-2 bg-red-50 border border-red-200 text-red-700 rounded-lg p-4 mb-5 text-sm">
            <AlertCircle size={18} className="shrink-0 mt-0.5" />
            <p>{error}</p>
          </div>
        )}

        {/* Statistics cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {cards.map((card) => {
            const Icon = card.icon;

            return (
              <div
                key={card.title}
                className="bg-white rounded-xl shadow-sm p-6"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-500 text-sm">
                      {card.title}
                    </p>

                    <h2 className="text-3xl font-bold text-gray-800 mt-2">
                      {card.value}
                    </h2>
                  </div>

                  <div className={`p-3 rounded-lg ${card.color}`}>
                    <Icon size={24} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Recent complaints section */}
        <div className="mt-10 bg-white rounded-xl shadow-sm p-6">
          <h2 className="text-xl font-bold text-gray-800 mb-5">
            Recent Complaints
          </h2>

          {recentComplaints.length === 0 ? (
            <p className="text-gray-500 text-center py-8">
              You haven't submitted any complaints yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b text-gray-500 text-sm">
                    <th className="py-3 px-4">Title</th>
                    <th className="py-3 px-4">Priority</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Submitted</th>
                  </tr>
                </thead>

                <tbody>
                  {recentComplaints.map((complaint) => (
                    <tr
                      key={complaint.id}
                      className="border-b last:border-0 hover:bg-slate-50"
                    >
                      <td className="py-4 px-4 font-medium text-gray-800">
                        {complaint.title}
                      </td>

                      <td className="py-4 px-4">
                        {complaint.priority}
                      </td>

                      <td className="py-4 px-4">
                        {complaint.status.replace("_", " ")}
                      </td>

                      <td className="py-4 px-4 text-gray-500">
                        {new Date(
                          complaint.created_at
                        ).toLocaleDateString("en-GB")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}

export default StudentDashboard;
