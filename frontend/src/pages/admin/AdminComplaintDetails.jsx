
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ClipboardList,
  UserRound,
  Calendar,
  AlertCircle,
  RefreshCw,
  UserCheck,
  Image as ImageIcon,
  Mail,
  Brain,
} from "lucide-react";

import api from "../../services/api";

function AdminComplaintDetails() {
  const { complaintId } = useParams();
  const navigate = useNavigate();

  const [complaint, setComplaint] = useState(null);
  const [staffMembers, setStaffMembers] = useState([]);
  const [studentMembers, setStudentMembers] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [selectedStaff, setSelectedStaff] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [imageLoading, setImageLoading] = useState(false);
  const [imageError, setImageError] = useState("");

  const [loading, setLoading] = useState(true);
  const [assigning, setAssigning] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchData = async () => {
    try {
      setLoading(true);
      setError("");

      const [
        complaintsResponse,
        staffResponse,
        departmentsResponse,
        studentsResponse,
      ] = await Promise.all([
        api.get("/complaints/"),
        api.get("/auth/staff-members"),
        api.get("/departments/"),
        api.get("/auth/student-members"),
      ]);

      const foundComplaint = complaintsResponse.data.find(
        (item) => item.id === complaintId
      );

      setStaffMembers(staffResponse.data);
      setStudentMembers(studentsResponse.data);
      setDepartments(departmentsResponse.data);

      if (!foundComplaint) {
        setComplaint(null);
        setError("Complaint not found.");
        return;
      }

      setComplaint(foundComplaint);
      setSelectedStaff(foundComplaint.assigned_to || "");

      setImageUrl("");
      setImageError("");

      if (foundComplaint.image_url) {
        try {
          setImageLoading(true);

          const imageResponse = await api.get(
            `/complaints/${complaintId}/image-url`
          );

          setImageUrl(imageResponse.data.signed_url);
        } catch (imageErr) {
          console.error("Failed to load complaint image:", imageErr);

          setImageError(
            imageErr.response?.data?.detail ||
            "Unable to load the complaint image."
          );
        } finally {
          setImageLoading(false);
        }
      } else {
        setImageLoading(false);
      }
    } catch (err) {
      console.error("Failed to load complaint details:", err);

      setError(
        err.response?.data?.detail ||
        "Unable to load complaint details."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [complaintId]);

  const handleAssignment = async () => {
    if (!selectedStaff) {
      setError("Please select a staff member.");
      return;
    }

    try {
      setAssigning(true);
      setError("");
      setSuccess("");

      await api.put(`/complaints/${complaintId}/assign`, {
        assigned_to: selectedStaff,
      });

      setSuccess("Complaint successfully assigned to staff.");

      await fetchData();
    } catch (err) {
      console.error("Failed to assign complaint:", err);

      setError(
        err.response?.data?.detail ||
        "Unable to assign complaint. Please try again."
      );
    } finally {
      setAssigning(false);
    }
  };

  const formatLabel = (value) => {
    if (!value) return "N/A";

    return value
      .replaceAll("_", " ")
      .replace(/\b\w/g, (letter) => letter.toUpperCase());
  };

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

  const assignedStaff = staffMembers.find(
    (staff) => staff.id === complaint?.assigned_to
  );

  const complaintDepartment = departments.find(
    (department) => department.id === complaint?.department_id
  );

  const submittingStudent = studentMembers.find(
    (student) => student.id === complaint?.submitted_by
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center">
        <p className="text-gray-500">Loading complaint details...</p>
      </div>
    );
  }

  if (!complaint) {
    return (
      <div className="min-h-screen bg-slate-100 p-6">
        <div className="max-w-4xl mx-auto bg-white rounded-xl p-8 text-center">
          <AlertCircle className="mx-auto text-red-500 mb-3" size={36} />

          <p className="text-gray-700 font-semibold">
            {error || "Complaint not found."}
          </p>

          <button
            onClick={() => navigate("/admin/complaints")}
            className="mt-5 text-blue-600 font-medium hover:underline"
          >
            Back to All Complaints
          </button>
        </div>
      </div>
    );
  }

  const hasPrediction =
    complaint.predicted_resolution_hours != null &&
    Number.isFinite(Number(complaint.predicted_resolution_hours));

  return (
    <div className="min-h-screen bg-slate-100 p-4 md:p-8">
      <div className="max-w-5xl mx-auto">

        <button
          onClick={() => navigate("/admin/complaints")}
          className="flex items-center gap-2 text-gray-600 hover:text-blue-600 mb-6"
        >
          <ArrowLeft size={18} />
          Back to All Complaints
        </button>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">
              Complaint Details
            </h1>

            <p className="text-sm text-gray-500 mt-1">
              Review and manage this campus complaint.
            </p>
          </div>

          <button
            onClick={fetchData}
            disabled={loading}
            className="flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-white border border-gray-300 text-gray-700 text-sm hover:bg-gray-50"
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-4 mb-5 text-sm">
            {error}
          </div>
        )}

        {success && (
          <div className="bg-green-50 border border-green-200 text-green-700 rounded-lg p-4 mb-5 text-sm">
            {success}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* Main complaint details */}
          <div className="lg:col-span-2 bg-white rounded-xl border border-gray-200 p-6">

            <div className="flex items-start gap-3 mb-5">
              <div className="bg-blue-100 text-blue-700 p-3 rounded-lg">
                <ClipboardList size={22} />
              </div>

              <div className="min-w-0">
                <h2 className="text-xl font-bold text-gray-800">
                  {complaint.title}
                </h2>

                <p className="text-xs text-gray-400 mt-1 break-all">
                  ID: {complaint.id}
                </p>
              </div>
            </div>

            <h3 className="font-semibold text-gray-700 mb-2">
              Description
            </h3>

            <p className="text-sm text-gray-600 whitespace-pre-wrap leading-6">
              {complaint.description}
            </p>

            {/* Complaint image preview */}
            <div className="border-t border-gray-100 mt-6 pt-5">
              <div className="flex items-center gap-2 mb-3">
                <ImageIcon size={18} className="text-blue-600" />

                <h3 className="font-semibold text-gray-700">
                  Attached Image
                </h3>
              </div>

              {!complaint.image_url ? (
                <p className="text-sm text-gray-500">
                  No image attached to this complaint.
                </p>
              ) : imageLoading ? (
                <p className="text-sm text-gray-500">
                  Loading image...
                </p>
              ) : imageError ? (
                <p className="text-sm text-red-600">
                  {imageError}
                </p>
              ) : imageUrl ? (
                <img
                  src={imageUrl}
                  alt="Complaint attachment"
                  className="max-h-96 w-auto max-w-full rounded-lg border border-gray-200 object-contain"
                />
              ) : (
                <p className="text-sm text-gray-500">
                  Image preview is unavailable.
                </p>
              )}
            </div>

            {/* Submission information */}
            <div className="border-t border-gray-100 mt-6 pt-5 space-y-4">
              <div>
                <p className="text-xs text-gray-400 mb-1">
                  Submitted By
                </p>

                {complaint.is_anonymous ? (
                  <p className="text-sm text-gray-700">
                    Anonymous submission
                  </p>
                ) : submittingStudent ? (
                  <div className="space-y-2">
                    <p className="text-sm font-semibold text-gray-800 flex items-center gap-2">
                      <UserRound size={16} className="text-gray-500" />
                      {submittingStudent.full_name}
                    </p>

                    <p className="text-sm text-gray-600 flex items-center gap-2 break-all">
                      <Mail size={16} className="text-gray-500 shrink-0" />
                      {submittingStudent.email}
                    </p>
                  </div>
                ) : (
                  <p className="text-sm text-gray-500 break-all">
                    Student details unavailable
                  </p>
                )}
              </div>

              <div>
                <p className="text-xs text-gray-400 mb-1">
                  Department
                </p>

                <p className="text-sm text-gray-700">
                  {complaintDepartment
                    ? complaintDepartment.name
                    : "Department not found"}
                </p>
              </div>
            </div>
          </div>

          {/* Right side information */}
          <div className="space-y-6">

            {/* Complaint information */}
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <h3 className="font-bold text-gray-800 mb-4">
                Complaint Information
              </h3>

              <div className="space-y-4">
                <div>
                  <p className="text-xs text-gray-400 mb-1">
                    Status
                  </p>

                  <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${getStatusStyle(complaint.status)}`}>
                    {formatLabel(complaint.status)}
                  </span>
                </div>

                <div>
                  <p className="text-xs text-gray-400 mb-1">
                    Priority
                  </p>

                  <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${getPriorityStyle(complaint.priority)}`}>
                    {formatLabel(complaint.priority)}
                  </span>
                </div>

                <div>
                  <p className="text-xs text-gray-400 mb-1">
                    Submitted
                  </p>

                  <p className="text-sm text-gray-700 flex items-center gap-2">
                    <Calendar size={15} />
                    {formatDate(complaint.created_at)}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-400 mb-1">
                    Last Updated
                  </p>

                  <p className="text-sm text-gray-700">
                    {formatDate(complaint.updated_at)}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-400 mb-1">
                    Anonymous
                  </p>

                  <p className="text-sm text-gray-700">
                    {complaint.is_anonymous ? "Yes" : "No"}
                  </p>
                </div>
              </div>
            </div>

            {/* ML prediction information */}
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <div className="flex items-center gap-2 mb-4">
                <Brain size={20} className="text-indigo-600" />

                <h3 className="font-bold text-gray-800">
                  ML Resolution Prediction
                </h3>
              </div>

              {hasPrediction ? (
                <div className="rounded-lg border border-indigo-100 bg-indigo-50 p-4">
                  <p className="text-xs text-indigo-700">
                    Predicted resolution time
                  </p>

                  <p className="text-lg font-bold text-indigo-800 mt-2">
                    {formatPredictedTime(
                      Number(complaint.predicted_resolution_hours)
                    )}
                  </p>
                </div>
              ) : (
                <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
                  <p className="text-sm font-semibold text-gray-700">
                    Prediction unavailable
                  </p>

                  <p className="text-xs text-gray-500 mt-2">
                    More genuine resolved complaints are needed
                    before the model can provide estimates.
                  </p>
                </div>
              )}

              <p className="text-xs text-gray-500 mt-3">
                Experimental estimate only. It is not a guaranteed
                resolution deadline.
              </p>
            </div>

            {/* Staff assignment */}
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <div className="flex items-center gap-2 mb-4">
                <UserCheck size={20} className="text-blue-600" />

                <h3 className="font-bold text-gray-800">
                  Staff Assignment
                </h3>
              </div>

              <div className="mb-4">
                <p className="text-xs text-gray-400 mb-1">
                  Currently Assigned To
                </p>

                <p className="text-sm font-medium text-gray-700">
                  {assignedStaff
                    ? assignedStaff.full_name
                    : complaint.assigned_to || "Not assigned"}
                </p>
              </div>

              <label className="block text-sm font-medium text-gray-700 mb-2">
                Select Staff Member
              </label>

              <select
                value={selectedStaff}
                onChange={(e) => setSelectedStaff(e.target.value)}
                className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Choose a staff member</option>

                {staffMembers.map((staff) => (
                  <option key={staff.id} value={staff.id}>
                    {staff.full_name} ({staff.email})
                  </option>
                ))}
              </select>

              {staffMembers.length === 0 && (
                <p className="text-xs text-amber-600 mt-2">
                  No staff accounts are currently available.
                </p>
              )}

              <button
                onClick={handleAssignment}
                disabled={
                  assigning ||
                  !selectedStaff ||
                  selectedStaff === complaint.assigned_to
                }
                className="w-full mt-4 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition"
              >
                <UserRound size={16} />

                {assigning ? "Assigning..." : "Assign Complaint"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AdminComplaintDetails;
