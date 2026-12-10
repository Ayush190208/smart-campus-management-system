
import { useEffect, useState } from "react";
import {
  Users,
  UserPlus,
  Mail,
  Calendar,
  RefreshCw,
  AlertCircle,
  CheckCircle,
  Eye,
  EyeOff,
} from "lucide-react";

import api from "../../services/api";

function AdminStaff() {
  const [staffMembers, setStaffMembers] = useState([]);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchStaffMembers = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/auth/staff-members");

      setStaffMembers(response.data);
    } catch (err) {
      console.error("Failed to fetch staff members:", err);

      setError(
        err.response?.data?.detail ||
        "Unable to load staff members."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStaffMembers();
  }, []);

  const handleCreateStaff = async (e) => {
    e.preventDefault();

    try {
      setCreating(true);
      setError("");
      setSuccess("");

      await api.post("/auth/create-staff", {
        full_name: fullName,
        email: email,
        password: password,
      });

      setSuccess("Staff account created successfully.");

      setFullName("");
      setEmail("");
      setPassword("");
      setShowPassword(false);

      await fetchStaffMembers();
    } catch (err) {
      console.error("Failed to create staff account:", err);

      setError(
        err.response?.data?.detail ||
        "Unable to create staff account."
      );
    } finally {
      setCreating(false);
    }
  };

  const formatDate = (value) => {
    if (!value) return "N/A";

    return new Date(value).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  return (
    <div className="min-h-screen bg-slate-100 p-4 md:p-8">
      <div className="max-w-6xl mx-auto">

        {/* Page heading */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">
              Staff Management
            </h1>

            <p className="text-sm text-gray-500 mt-1">
              Create and manage campus staff accounts.
            </p>
          </div>

          <button
            onClick={fetchStaffMembers}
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

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* Create staff form */}
          <div className="bg-white rounded-xl border border-gray-200 p-6 h-fit">
            <div className="flex items-center gap-2 mb-5">
              <div className="bg-blue-100 text-blue-700 p-2.5 rounded-lg">
                <UserPlus size={21} />
              </div>

              <h2 className="text-lg font-bold text-gray-800">
                Create Staff Account
              </h2>
            </div>

            <form onSubmit={handleCreateStaff} className="space-y-4">

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Full Name
                </label>

                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter staff member's name"
                  required
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Email Address
                </label>

                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter email address"
                  required
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Password field with show/hide button */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Password
                </label>

                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Create a password"
                    required
                    minLength={8}
                    className="w-full px-3 py-2.5 pr-11 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword((previous) => !previous)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? (
                      <EyeOff size={19} />
                    ) : (
                      <Eye size={19} />
                    )}
                  </button>
                </div>

                <p className="text-xs text-gray-400 mt-1">
                  Use at least 8 characters.
                </p>
              </div>

              <button
                type="submit"
                disabled={creating}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition"
              >
                <UserPlus size={16} />
                {creating ? "Creating Account..." : "Create Staff Account"}
              </button>
            </form>
          </div>

          {/* Staff members list */}
          <div className="lg:col-span-2 bg-white rounded-xl border border-gray-200 p-6">
            <div className="flex items-center justify-between gap-3 mb-5">
              <div className="flex items-center gap-2">
                <Users size={21} className="text-blue-600" />

                <h2 className="text-lg font-bold text-gray-800">
                  Staff Members
                </h2>
              </div>

              <span className="bg-blue-100 text-blue-700 text-xs font-semibold px-3 py-1 rounded-full">
                {staffMembers.length} Total
              </span>
            </div>

            {loading ? (
              <p className="text-center text-gray-500 py-10">
                Loading staff members...
              </p>
            ) : staffMembers.length === 0 ? (
              <div className="text-center py-10">
                <Users
                  size={36}
                  className="mx-auto text-gray-300 mb-3"
                />

                <p className="text-gray-600 font-medium">
                  No staff members found.
                </p>

                <p className="text-sm text-gray-400 mt-1">
                  Create the first staff account using the form.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {staffMembers.map((staff) => (
                  <div
                    key={staff.id}
                    className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">

                      <div className="flex items-start gap-3 min-w-0">
                        <div className="bg-blue-100 text-blue-700 rounded-full p-2.5 shrink-0">
                          <Users size={19} />
                        </div>

                        <div className="min-w-0">
                          <h3 className="font-semibold text-gray-800">
                            {staff.full_name}
                          </h3>

                          <p className="text-sm text-gray-500 flex items-center gap-2 mt-1 break-all">
                            <Mail size={14} className="shrink-0" />
                            {staff.email}
                          </p>

                          <p className="text-xs text-gray-400 flex items-center gap-2 mt-2">
                            <Calendar size={14} />
                            Joined: {formatDate(staff.created_at)}
                          </p>
                        </div>
                      </div>

                      <span className="self-start sm:self-center bg-green-100 text-green-700 text-xs font-semibold px-3 py-1 rounded-full">
                        Staff
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default AdminStaff;
