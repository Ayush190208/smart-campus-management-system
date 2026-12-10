
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search,
  RefreshCw,
  AlertCircle,
  ClipboardList,
  Eye,
  Clock,
} from "lucide-react";
import api from "../../services/api";

function AdminComplaints() {
  const navigate = useNavigate();

  const [complaints, setComplaints] = useState([]);
  const [viewMode, setViewMode] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchComplaints = async () => {
    try {
      setLoading(true);
      setError("");

      const endpoint =
        viewMode === "overdue"
          ? "/complaints/admin/overdue"
          : "/complaints/";

      const response = await api.get(endpoint);
      setComplaints(response.data);
    } catch (err) {
      console.error("Failed to fetch complaints:", err);
      setError(
        err.response?.data?.detail ||
          "Unable to load complaints. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchComplaints();
  }, [viewMode]);

  const filteredComplaints = useMemo(() => {
    return complaints.filter((complaint) => {
      const search = searchTerm.toLowerCase();

      const matchesSearch =
        (complaint.title || "").toLowerCase().includes(search) ||
        (complaint.description || "").toLowerCase().includes(search) ||
        String(complaint.id || "").toLowerCase().includes(search);

      const matchesStatus =
        statusFilter === "all" ||
        complaint.status === statusFilter;

      const matchesPriority =
        priorityFilter === "all" ||
        complaint.priority === priorityFilter;

      return matchesSearch && matchesStatus && matchesPriority;
    });
  }, [complaints, searchTerm, statusFilter, priorityFilter]);

  const getStatusStyle = (status) => {
    const styles = {
      submitted: "bg-yellow-100 text-yellow-700",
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
      high: "bg-red-100 text-red-700",
    };

    return styles[priority] || "bg-gray-100 text-gray-700";
  };

  const formatLabel = (value) => {
    if (!value) return "N/A";

    return value
      .replaceAll("_", " ")
      .replace(/\b\w/g, (letter) => letter.toUpperCase());
  };

  const formatDate = (date) => {
    if (!date) return "N/A";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const openComplaintDetails = (complaintId) => {
    navigate(`/admin/complaints/${complaintId}`);
  };

  return (
    <div className="min-h-screen bg-slate-100 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Page heading */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">
              {viewMode === "overdue"
                ? "Overdue Complaints"
                : "All Complaints"}
            </h1>

            <p className="text-sm text-gray-500 mt-1">
              {viewMode === "overdue"
                ? "Complaints that have remained unresolved for more than 7 days."
                : "View and manage complaints submitted across the campus."}
            </p>
          </div>

          <button
            onClick={fetchComplaints}
            disabled={loading}
            className="flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-60 transition"
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>

        {/* View mode buttons */}
        <div className="flex flex-wrap gap-3 mb-6">
          <button
            onClick={() => setViewMode("all")}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition ${
              viewMode === "all"
                ? "bg-blue-600 text-white"
                : "bg-white text-gray-700 border border-gray-200 hover:bg-gray-50"
            }`}
          >
            All Complaints
          </button>

          <button
            onClick={() => setViewMode("overdue")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition ${
              viewMode === "overdue"
                ? "bg-red-600 text-white"
                : "bg-white text-red-700 border border-red-200 hover:bg-red-50"
            }`}
          >
            <Clock size={16} />
            Overdue Only
          </button>
        </div>

        {/* Complaint count */}
        <div className="bg-white rounded-xl border border-gray-200 p-5 mb-6">
          <div className="flex items-center gap-3">
            <div
              className={`p-3 rounded-lg ${
                viewMode === "overdue"
                  ? "bg-red-100 text-red-700"
                  : "bg-blue-100 text-blue-700"
              }`}
            >
              {viewMode === "overdue" ? (
                <Clock size={22} />
              ) : (
                <ClipboardList size={22} />
              )}
            </div>

            <div>
              <p className="text-sm text-gray-500">
                {viewMode === "overdue"
                  ? "Overdue Complaints"
                  : "Matching Complaints"}
              </p>
              <p className="text-2xl font-bold text-gray-800">
                {filteredComplaints.length}
              </p>
            </div>
          </div>
        </div>

        {/* Search and filters */}
        <div className="bg-white rounded-xl border border-gray-200 p-4 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="relative">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search title, description or ID..."
                className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Statuses</option>
              <option value="submitted">Submitted</option>
              <option value="assigned">Assigned</option>
              <option value="in_progress">In Progress</option>
              <option value="resolved">Resolved</option>
            </select>

            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Priorities</option>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>
        </div>

        {/* Error state */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-4 mb-6 flex items-center gap-2">
            <AlertCircle size={18} />
            <p className="text-sm">{error}</p>
          </div>
        )}

        {/* Complaints table */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          {loading ? (
            <div className="p-10 text-center text-gray-500">
              Loading complaints...
            </div>
          ) : filteredComplaints.length === 0 ? (
            <div className="p-10 text-center">
              <ClipboardList
                size={36}
                className="mx-auto text-gray-300 mb-3"
              />
              <p className="font-semibold text-gray-700">
                {viewMode === "overdue"
                  ? "No overdue complaints"
                  : "No complaints found"}
              </p>
              <p className="text-sm text-gray-500 mt-1">
                {viewMode === "overdue"
                  ? "All unresolved complaints are within the 7-day limit."
                  : "Try changing your search or filters."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-gray-50 text-gray-600 border-b border-gray-200">
                  <tr>
                    <th className="px-5 py-4 font-semibold">Complaint</th>
                    <th className="px-5 py-4 font-semibold">Priority</th>
                    <th className="px-5 py-4 font-semibold">Status</th>
                    <th className="px-5 py-4 font-semibold">Submitted</th>
                    <th className="px-5 py-4 font-semibold">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100">
                  {filteredComplaints.map((complaint) => (
                    <tr
                      key={complaint.id}
                      className="hover:bg-gray-50 transition"
                    >
                      <td className="px-5 py-4 min-w-64">
                        <p className="font-semibold text-gray-800">
                          {complaint.title}
                        </p>

                        <p className="text-gray-500 text-xs mt-1 line-clamp-2">
                          {complaint.description}
                        </p>

                        <p className="text-gray-400 text-xs mt-1">
                          ID: {complaint.id}
                        </p>

                        {complaint.is_overdue && (
                          <span className="inline-flex items-center gap-1 mt-2 px-2.5 py-1 rounded-full bg-red-100 text-red-700 text-xs font-semibold">
                            <Clock size={12} />
                            Overdue (7+ days)
                          </span>
                        )}
                      </td>

                      <td className="px-5 py-4 whitespace-nowrap">
                        <span
                          className={`px-2.5 py-1 rounded-full text-xs font-semibold ${getPriorityStyle(
                            complaint.priority
                          )}`}
                        >
                          {formatLabel(complaint.priority)}
                        </span>
                      </td>

                      <td className="px-5 py-4 whitespace-nowrap">
                        <span
                          className={`px-2.5 py-1 rounded-full text-xs font-semibold ${getStatusStyle(
                            complaint.status
                          )}`}
                        >
                          {formatLabel(complaint.status)}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-gray-600 whitespace-nowrap">
                        {formatDate(complaint.created_at)}
                      </td>

                      <td className="px-5 py-4 whitespace-nowrap">
                        <button
                          onClick={() =>
                            openComplaintDetails(complaint.id)
                          }
                          className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-blue-50 text-blue-700 text-xs font-semibold hover:bg-blue-100 transition"
                        >
                          <Eye size={15} />
                          View Details
                        </button>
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

export default AdminComplaints;
