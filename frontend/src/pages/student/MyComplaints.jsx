
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ClipboardList,
  LoaderCircle,
  AlertCircle,
  Clock,
  RefreshCw,
  ArrowUpRight,
  Brain,
} from "lucide-react";

import api from "../../services/api";

function MyComplaints() {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch complaints belonging to the logged-in student
  const fetchComplaints = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await api.get("/complaints/my");
      setComplaints(response.data);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to load your complaints."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchComplaints();
  }, []);

  // Choose a status style
  const getStatusStyle = (status) => {
    switch (status) {
      case "resolved":
        return "bg-green-100 text-green-700";

      case "in_progress":
        return "bg-blue-100 text-blue-700";

      case "assigned":
        return "bg-purple-100 text-purple-700";

      case "submitted":
        return "bg-yellow-100 text-yellow-700";

      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  // Choose a priority style
  const getPriorityStyle = (priority) => {
    switch (priority) {
      case "high":
        return "bg-red-100 text-red-700";

      case "medium":
        return "bg-yellow-100 text-yellow-700";

      case "low":
        return "bg-green-100 text-green-700";

      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  // Format predicted resolution time
  const formatPredictedTime = (hours) => {
    const days = hours / 24;

    return `${hours.toFixed(2)} hours (${days.toFixed(2)} days)`;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoaderCircle
          size={36}
          className="animate-spin text-blue-600"
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 p-6 md:p-10">
      <div className="max-w-7xl mx-auto">

        {/* Page heading */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-800">
              My Complaints
            </h1>

            <p className="text-gray-500 mt-2">
              View and track all the complaints you have submitted.
            </p>
          </div>

          <button
            onClick={fetchComplaints}
            className="flex items-center justify-center gap-2 bg-white border border-gray-300 px-4 py-2 rounded-lg text-gray-700 hover:bg-gray-50"
          >
            <RefreshCw size={17} />
            Refresh
          </button>
        </div>

        {/* Error message */}
        {error && (
          <div className="mb-6 flex items-center gap-3 bg-red-50 text-red-700 p-4 rounded-lg">
            <AlertCircle size={20} />
            <p>{error}</p>
          </div>
        )}

        {/* Complaint count */}
        <div className="bg-white rounded-xl shadow-sm p-5 mb-6 flex items-center gap-4">
          <div className="bg-blue-100 text-blue-700 p-3 rounded-lg">
            <ClipboardList size={25} />
          </div>

          <div>
            <p className="text-sm text-gray-500">
              Total complaints submitted
            </p>

            <p className="text-2xl font-bold text-gray-800">
              {complaints.length}
            </p>
          </div>
        </div>

        {/* Empty state */}
        {complaints.length === 0 && !error ? (
          <div className="bg-white rounded-xl shadow-sm p-12 text-center">
            <ClipboardList
              size={45}
              className="mx-auto text-gray-300 mb-4"
            />

            <h2 className="text-xl font-semibold text-gray-800">
              No complaints found
            </h2>

            <p className="text-gray-500 mt-2">
              You haven't submitted any complaints yet.
            </p>
          </div>
        ) : (

          /* Complaints list */
          <div className="space-y-5">
            {complaints.map((complaint) => (
              <Link
                key={complaint.id}
                to={`/student/complaints/${complaint.id}`}
                className="block bg-white rounded-xl shadow-sm p-6 hover:shadow-md hover:ring-1 hover:ring-blue-200 transition focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">

                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <h2 className="text-lg font-bold text-gray-800">
                        {complaint.title}
                      </h2>

                      <ArrowUpRight
                        size={18}
                        className="text-gray-400 shrink-0"
                      />
                    </div>

                    <p className="text-gray-600 mt-2 leading-relaxed">
                      {complaint.description}
                    </p>

                    <div className="flex flex-wrap gap-3 mt-4">

                      <span
                        className={`px-3 py-1 rounded-full text-xs font-semibold capitalize ${getStatusStyle(
                          complaint.status
                        )}`}
                      >
                        {complaint.status.replaceAll("_", " ")}
                      </span>

                      <span
                        className={`px-3 py-1 rounded-full text-xs font-semibold capitalize ${getPriorityStyle(
                          complaint.priority
                        )}`}
                      >
                        {complaint.priority} priority
                      </span>

                    </div>

                    {/* ML predicted resolution time */}
                    <div className="mt-5 rounded-lg border border-indigo-100 bg-indigo-50 p-4">
                      <div className="flex items-center gap-2 text-indigo-800">
                        <Brain size={19} />

                        <h3 className="font-semibold">
                          Predicted Resolution Time
                        </h3>
                      </div>

                      {complaint.predicted_resolution_hours != null &&
                      Number.isFinite(
                        Number(complaint.predicted_resolution_hours)
                      ) ? (
                        <p className="mt-2 text-sm font-semibold text-indigo-700">
                          {formatPredictedTime(
                            Number(complaint.predicted_resolution_hours)
                          )}
                        </p>
                      ) : (
                        <p className="mt-2 text-sm text-gray-600">
                          Estimate not available yet. More genuine resolved
                          complaints are needed to train and validate the
                          prediction model.
                        </p>
                      )}

                      <p className="mt-2 text-xs text-gray-500">
                        This is an experimental estimate, not a guaranteed
                        resolution deadline.
                      </p>
                    </div>
                  </div>

                  <div className="text-sm text-gray-500 md:text-right shrink-0">
                    <p className="flex items-center gap-2 md:justify-end">
                      <Clock size={16} />
                      Submitted
                    </p>

                    <p className="mt-1 font-medium text-gray-700">
                      {new Date(
                        complaint.created_at
                      ).toLocaleDateString("en-GB")}
                    </p>
                  </div>

                </div>

                {complaint.is_anonymous && (
                  <p className="mt-4 text-xs text-gray-500">
                    Submitted anonymously
                  </p>
                )}

                <p className="text-blue-600 text-sm font-medium mt-4">
                  View complaint details
                </p>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default MyComplaints;
