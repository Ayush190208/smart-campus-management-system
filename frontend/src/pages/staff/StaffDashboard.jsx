
import { useEffect, useState } from "react";
import {
  ClipboardList,
  Clock,
  CheckCircle,
  RefreshCw,
  AlertCircle,
  Send,
} from "lucide-react";

import api from "../../services/api";

function StaffDashboard() {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [remarks, setRemarks] = useState({});
  const [updatingId, setUpdatingId] = useState(null);
  const [actionMessage, setActionMessage] = useState("");

  // Fetch complaints assigned to the logged-in staff member
  const fetchAssignedComplaints = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/complaints/assigned");
      setComplaints(response.data);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to load assigned complaints."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAssignedComplaints();
  }, []);

  // Update the remarks for a particular complaint
  const handleRemarksChange = (complaintId, value) => {
    setRemarks((previous) => ({
      ...previous,
      [complaintId]: value,
    }));
  };

  // Update complaint status
  const updateComplaintStatus = async (complaintId, newStatus) => {
    try {
      setUpdatingId(complaintId);
      setError("");
      setActionMessage("");

      await api.put(`/complaints/${complaintId}/status`, {
        status: newStatus,
        remarks: remarks[complaintId]?.trim() || null,
      });

      setActionMessage(
        `Complaint successfully marked as ${newStatus.replaceAll("_", " ")}.`
      );

      setRemarks((previous) => ({
        ...previous,
        [complaintId]: "",
      }));

      await fetchAssignedComplaints();
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to update complaint status."
      );
    } finally {
      setUpdatingId(null);
    }
  };

  // Calculate dashboard statistics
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
      title: "Total Assigned",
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

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-8 py-8">

      {/* Dashboard heading */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">
            Staff Dashboard
          </h1>

          <p className="text-gray-500 mt-1">
            Manage complaints assigned to you.
          </p>
        </div>

        <button
          onClick={fetchAssignedComplaints}
          disabled={loading}
          className="flex items-center justify-center gap-2 bg-white border border-gray-300 px-4 py-2 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
        >
          <RefreshCw size={16} />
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

      {/* Success message */}
      {actionMessage && (
        <div className="bg-green-50 border border-green-200 text-green-700 p-4 rounded-lg mb-6">
          {actionMessage}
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

      {/* Assigned complaints */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100">
        <div className="p-5 border-b border-gray-100">
          <h2 className="text-lg font-bold text-gray-800">
            Assigned Complaints
          </h2>

          <p className="text-sm text-gray-500 mt-1">
            Complaints that require your attention.
          </p>
        </div>

        {loading ? (
          <div className="p-10 text-center text-gray-500">
            Loading assigned complaints...
          </div>
        ) : error && complaints.length === 0 ? (
          <div className="p-10 text-center text-gray-500">
            Could not display complaints.
          </div>
        ) : complaints.length === 0 ? (
          <div className="p-10 text-center">
            <ClipboardList
              size={40}
              className="mx-auto text-gray-300 mb-3"
            />

            <p className="font-medium text-gray-700">
              No complaints assigned yet.
            </p>

            <p className="text-sm text-gray-500 mt-1">
              Assigned complaints will appear here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {complaints.map((complaint) => (
              <div
                key={complaint.id}
                className="p-5 hover:bg-gray-50 transition"
              >
                <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3">

                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-800">
                      {complaint.title}
                    </h3>

                    <p className="text-sm text-gray-500 mt-2">
                      {complaint.description}
                    </p>

                    <p className="text-xs text-gray-400 mt-3">
                      Submitted:{" "}
                      {new Date(
                        complaint.created_at
                      ).toLocaleDateString("en-GB")}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-3 py-1 rounded-full text-xs font-semibold bg-orange-100 text-orange-700">
                      {complaint.priority}
                    </span>

                    <span
                      className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusStyle(
                        complaint.status
                      )}`}
                    >
                      {complaint.status.replaceAll("_", " ")}
                    </span>
                  </div>
                </div>

                {/* Status update controls */}
                {complaint.status !== "resolved" && (
                  <div className="mt-5 border-t border-gray-100 pt-4">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Work remarks (optional)
                    </label>

                    <textarea
                      value={remarks[complaint.id] || ""}
                      onChange={(event) =>
                        handleRemarksChange(
                          complaint.id,
                          event.target.value
                        )
                      }
                      placeholder="Describe the work done or action taken..."
                      rows={2}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />

                    <div className="flex flex-wrap gap-3 mt-3">
                      {complaint.status === "assigned" && (
                        <button
                          onClick={() =>
                            updateComplaintStatus(
                              complaint.id,
                              "in_progress"
                            )
                          }
                          disabled={updatingId === complaint.id}
                          className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
                        >
                          <Send size={15} />
                          {updatingId === complaint.id
                            ? "Updating..."
                            : "Start Progress"}
                        </button>
                      )}

                      {complaint.status === "in_progress" && (
                        <button
                          onClick={() =>
                            updateComplaintStatus(
                              complaint.id,
                              "resolved"
                            )
                          }
                          disabled={updatingId === complaint.id}
                          className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-700 disabled:opacity-50"
                        >
                          <CheckCircle size={16} />
                          {updatingId === complaint.id
                            ? "Updating..."
                            : "Mark Resolved"}
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {complaint.status === "resolved" && (
                  <p className="text-sm text-green-700 mt-4 font-medium">
                    <CheckCircle size={16} className="inline mr-1" />
                    This complaint has been resolved.
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default StaffDashboard;
