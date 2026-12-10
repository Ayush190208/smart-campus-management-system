
import { useEffect, useState } from "react";
import {
  ClipboardList,
  Clock,
  RefreshCw,
  CheckCircle,
  AlertCircle,
  RotateCw,
} from "lucide-react";

import api from "../../services/api";

function AdminDashboard() {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch all complaints (admin-only backend endpoint)
  const fetchComplaints = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/complaints/");

      setComplaints(response.data);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to load campus complaints."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchComplaints();
  }, []);

  // Calculate statistics from the fetched complaints
  const totalComplaints = complaints.length;

  const pendingComplaints = complaints.filter(
    (complaint) =>
      complaint.status === "submitted" ||
      complaint.status === "assigned"
  ).length;

  const inProgressComplaints = complaints.filter(
    (complaint) => complaint.status === "in_progress"
  ).length;

  const resolvedComplaints = complaints.filter(
    (complaint) => complaint.status === "resolved"
  ).length;

  const statistics = [
    {
      title: "Total Complaints",
      count: totalComplaints,
      icon: ClipboardList,
      color: "bg-blue-100 text-blue-700",
    },
    {
      title: "Pending",
      count: pendingComplaints,
      icon: Clock,
      color: "bg-yellow-100 text-yellow-700",
    },
    {
      title: "In Progress",
      count: inProgressComplaints,
      icon: RefreshCw,
      color: "bg-purple-100 text-purple-700",
    },
    {
      title: "Resolved",
      count: resolvedComplaints,
      icon: CheckCircle,
      color: "bg-green-100 text-green-700",
    },
  ];

  const getStatusStyle = (status) => {
    const styles = {
      submitted: "bg-gray-100 text-gray-700",
      assigned: "bg-blue-100 text-blue-700",
      in_progress: "bg-purple-100 text-purple-700",
      resolved: "bg-green-100 text-green-700",
    };

    return styles[status] || "bg-gray-100 text-gray-700";
  };

  const getPriorityStyle = (priority) => {
    const styles = {
      low: "bg-green-100 text-green-700",
      medium: "bg-yellow-100 text-yellow-700",
      high: "bg-orange-100 text-orange-700",
      urgent: "bg-red-100 text-red-700",
    };

    return styles[priority] || "bg-gray-100 text-gray-700";
  };

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-8 py-8">

      {/* Dashboard heading */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">
            Admin Dashboard
          </h1>

          <p className="text-gray-500 mt-1">
            Monitor and manage complaints across the campus.
          </p>
        </div>

        <button
          onClick={fetchComplaints}
          disabled={loading}
          className="flex items-center justify-center gap-2 bg-white border border-gray-300 px-4 py-2 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
        >
          <RotateCw size={16} />
          Refresh
        </button>
      </div>

      {/* Error message */}
      {error && (
        <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 p-4 rounded-lg mb-6">
          <AlertCircle size={20} />
          <p>{error}</p>
        </div>
      )}

      {/* Statistics cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
        {statistics.map((statistic) => {
          const Icon = statistic.icon;

          return (
            <div
              key={statistic.title}
              className="bg-white rounded-xl shadow-sm border border-gray-100 p-5"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">
                    {statistic.title}
                  </p>

                  <h2 className="text-3xl font-bold text-gray-800 mt-2">
                    {loading ? "—" : statistic.count}
                  </h2>
                </div>

                <div className={`p-3 rounded-lg ${statistic.color}`}>
                  <Icon size={24} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Recent complaints table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100">
        <div className="p-5 border-b border-gray-100">
          <h2 className="text-lg font-bold text-gray-800">
            Campus Complaints
          </h2>

          <p className="text-sm text-gray-500 mt-1">
            Overview of the latest complaints submitted across campus.
          </p>
        </div>

        {loading ? (
          <div className="p-10 text-center text-gray-500">
            Loading campus complaints...
          </div>
        ) : error ? (
          <div className="p-10 text-center text-gray-500">
            Could not load complaints. Please try refreshing.
          </div>
        ) : complaints.length === 0 ? (
          <div className="p-10 text-center text-gray-500">
            No complaints have been submitted yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-gray-50 text-gray-600 text-xs uppercase">
                <tr>
                  <th className="px-5 py-4">Complaint</th>
                  <th className="px-5 py-4">Priority</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4">Submitted</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {[...complaints]
                  .sort(
                    (a, b) =>
                      new Date(b.created_at) -
                      new Date(a.created_at)
                  )
                  .slice(0, 10)
                  .map((complaint) => (
                    <tr
                      key={complaint.id}
                      className="hover:bg-gray-50"
                    >
                      <td className="px-5 py-4">
                        <p className="font-medium text-gray-800">
                          {complaint.title}
                        </p>

                        <p className="text-xs text-gray-500 mt-1">
                          {complaint.description}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-semibold ${getPriorityStyle(
                            complaint.priority
                          )}`}
                        >
                          {complaint.priority}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusStyle(
                            complaint.status
                          )}`}
                        >
                          {complaint.status.replaceAll("_", " ")}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-sm text-gray-500 whitespace-nowrap">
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
  );
}

export default AdminDashboard;
