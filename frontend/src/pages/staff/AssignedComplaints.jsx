
import { useEffect, useState } from "react";
import {
  ClipboardList,
  RefreshCw,
  AlertCircle,
  CheckCircle,
  Clock,
  Calendar,
  AlertTriangle,
  Save,
  Brain,
} from "lucide-react";

import api from "../../services/api";

function AssignedComplaints() {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [statusChanges, setStatusChanges] = useState({});
  const [remarksChanges, setRemarksChanges] = useState({});

  const fetchAssignedComplaints = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/complaints/assigned");

      setComplaints(response.data);
    } catch (err) {
      console.error("Failed to fetch assigned complaints:", err);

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

  const formatDate = (value) => {
    if (!value) return "N/A";

    return new Date(value).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  const formatPredictedTime = (hours) => {
    const days = hours / 24;

    return `${hours.toFixed(2)} hours (${days.toFixed(2)} days)`;
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "submitted":
        return "bg-yellow-100 text-yellow-700";
      case "assigned":
        return "bg-blue-100 text-blue-700";
      case "in_progress":
        return "bg-purple-100 text-purple-700";
      case "resolved":
        return "bg-green-100 text-green-700";
      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority?.toLowerCase()) {
      case "high":
        return "bg-red-100 text-red-700";
      case "medium":
        return "bg-orange-100 text-orange-700";
      case "low":
        return "bg-green-100 text-green-700";
      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  const handleStatusChange = (complaintId, value) => {
    setStatusChanges((previous) => ({
      ...previous,
      [complaintId]: value,
    }));
  };

  const handleRemarksChange = (complaintId, value) => {
    setRemarksChanges((previous) => ({
      ...previous,
      [complaintId]: value,
    }));
  };

  const handleUpdateStatus = async (complaint) => {
    const newStatus =
      statusChanges[complaint.id] || complaint.status;

    const remarks = remarksChanges[complaint.id] || "";

    if (newStatus === complaint.status) {
      setError("Please select a different status before updating.");
      setSuccess("");
      return;
    }

    try {
      setUpdatingId(complaint.id);
      setError("");
      setSuccess("");

      await api.put(`/complaints/${complaint.id}/status`, {
        status: newStatus,
        remarks: remarks,
      });

      setSuccess("Complaint status updated successfully.");

      await fetchAssignedComplaints();

      setStatusChanges((previous) => {
        const updated = { ...previous };
        delete updated[complaint.id];
        return updated;
      });

      setRemarksChanges((previous) => {
        const updated = { ...previous };
        delete updated[complaint.id];
        return updated;
      });
    } catch (err) {
      console.error("Failed to update complaint status:", err);

      setError(
        err.response?.data?.detail ||
        "Unable to update complaint status."
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const activeComplaints = complaints.filter(
    (complaint) => complaint.status !== "resolved"
  );

  const resolvedComplaints = complaints.filter(
    (complaint) => complaint.status === "resolved"
  );

  return (
    <div className="min-h-screen bg-slate-100 p-4 md:p-8">
      <div className="max-w-6xl mx-auto">

        {/* Page heading */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">
              Assigned Complaints
            </h1>

            <p className="text-sm text-gray-500 mt-1">
              View and manage complaints assigned to you.
            </p>
          </div>

          <button
            onClick={fetchAssignedComplaints}
            disabled={loading}
            className="flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-white border border-gray-300 text-gray-700 text-sm hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>

        {/* Feedback messages */}
        {error && (
          <div className="flex items-start gap-2 bg-red-50 border border-red-200 text-red-700 rounded-lg p-4 mb-5 text-sm">
            <AlertCircle size={18} className="shrink-0 mt-0.5" />
            <p>{error}</p>
          </div>
        )}

        {success && (
          <div className="flex items-start gap-2 bg-green-50 border border-green-200 text-green-700 rounded-lg p-4 mb-5 text-sm">
            <CheckCircle size={18} className="shrink-0 mt-0.5" />
            <p>{success}</p>
          </div>
        )}

        {/* Summary cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">Total Assigned</p>
              <ClipboardList className="text-blue-600" size={21} />
            </div>

            <p className="text-2xl font-bold text-gray-800 mt-2">
              {complaints.length}
            </p>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">Active</p>
              <Clock className="text-orange-600" size={21} />
            </div>

            <p className="text-2xl font-bold text-gray-800 mt-2">
              {activeComplaints.length}
            </p>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">Resolved</p>
              <CheckCircle className="text-green-600" size={21} />
            </div>

            <p className="text-2xl font-bold text-gray-800 mt-2">
              {resolvedComplaints.length}
            </p>
          </div>
        </div>

        {/* Complaints list */}
        <div className="bg-white rounded-xl border border-gray-200 p-5 md:p-6">
          <div className="flex items-center gap-2 mb-5">
            <ClipboardList size={21} className="text-blue-600" />

            <h2 className="text-lg font-bold text-gray-800">
              Your Complaints
            </h2>
          </div>

          {loading ? (
            <p className="text-center text-gray-500 py-10">
              Loading assigned complaints...
            </p>
          ) : complaints.length === 0 ? (
            <div className="text-center py-12">
              <ClipboardList
                size={40}
                className="mx-auto text-gray-300 mb-3"
              />

              <p className="font-medium text-gray-600">
                No complaints assigned yet.
              </p>

              <p className="text-sm text-gray-400 mt-1">
                Complaints assigned by the admin will appear here.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {complaints.map((complaint) => {
                const selectedStatus =
                  statusChanges[complaint.id] || complaint.status;

                const isResolved = complaint.status === "resolved";

                const hasPrediction =
                  complaint.predicted_resolution_hours != null &&
                  Number.isFinite(
                    Number(complaint.predicted_resolution_hours)
                  );

                return (
                  <div
                    key={complaint.id}
                    className="border border-gray-200 rounded-xl p-4 md:p-5"
                  >
                    {/* Complaint heading */}
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="font-bold text-gray-800 text-base">
                          {complaint.title}
                        </h3>

                        <p className="text-xs text-gray-400 mt-1 break-all">
                          ID: {complaint.id}
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-semibold ${getPriorityColor(
                            complaint.priority
                          )}`}
                        >
                          {complaint.priority} Priority
                        </span>

                        <span
                          className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(
                            complaint.status
                          )}`}
                        >
                          {complaint.status.replace("_", " ")}
                        </span>
                      </div>
                    </div>

                    {/* Complaint description */}
                    <p className="text-sm text-gray-600 mt-4 whitespace-pre-wrap">
                      {complaint.description}
                    </p>

                    {/* Complaint information */}
                    <div className="flex flex-wrap gap-x-5 gap-y-2 mt-4 text-xs text-gray-500">
                      <span className="flex items-center gap-1.5">
                        <Calendar size={14} />
                        Submitted: {formatDate(complaint.created_at)}
                      </span>

                      <span className="flex items-center gap-1.5">
                        <AlertTriangle size={14} />
                        Department ID: {complaint.department_id}
                      </span>
                    </div>

                    {/* ML predicted resolution time */}
                    <div className="mt-5 rounded-lg border border-indigo-100 bg-indigo-50 p-4">
                      <div className="flex items-center gap-2 text-indigo-800">
                        <Brain size={19} />

                        <h4 className="font-semibold text-sm">
                          ML Predicted Resolution Time
                        </h4>
                      </div>

                      {hasPrediction ? (
                        <p className="mt-2 text-sm font-semibold text-indigo-700">
                          {formatPredictedTime(
                            Number(complaint.predicted_resolution_hours)
                          )}
                        </p>
                      ) : (
                        <p className="mt-2 text-sm text-gray-600">
                          Estimate not available yet. More genuine resolved
                          complaints are needed to train and validate the model.
                        </p>
                      )}

                      <p className="mt-2 text-xs text-gray-500">
                        Experimental estimate only; not a guaranteed deadline.
                      </p>
                    </div>

                    {/* Status update controls */}
                    {!isResolved ? (
                      <div className="border-t border-gray-100 mt-5 pt-5">
                        <h4 className="text-sm font-semibold text-gray-700 mb-3">
                          Update Complaint Status
                        </h4>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1.5">
                              New Status
                            </label>

                            <select
                              value={selectedStatus}
                              onChange={(e) =>
                                handleStatusChange(
                                  complaint.id,
                                  e.target.value
                                )
                              }
                              className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                            >
                              <option value="assigned">
                                Assigned
                              </option>

                              <option value="in_progress">
                                In Progress
                              </option>

                              <option value="resolved">
                                Resolved
                              </option>
                            </select>
                          </div>

                          <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1.5">
                              Remarks
                            </label>

                            <input
                              type="text"
                              value={remarksChanges[complaint.id] || ""}
                              onChange={(e) =>
                                handleRemarksChange(
                                  complaint.id,
                                  e.target.value
                                )
                              }
                              placeholder="Enter update remarks"
                              className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                          </div>
                        </div>

                        <button
                          onClick={() => handleUpdateStatus(complaint)}
                          disabled={updatingId === complaint.id}
                          className="mt-4 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-50 transition"
                        >
                          <Save size={16} />

                          {updatingId === complaint.id
                            ? "Updating..."
                            : "Save Status"}
                        </button>
                      </div>
                    ) : (
                      <div className="border-t border-gray-100 mt-5 pt-4">
                        <p className="text-sm text-green-700 font-medium flex items-center gap-2">
                          <CheckCircle size={17} />
                          This complaint has been resolved.
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default AssignedComplaints;
