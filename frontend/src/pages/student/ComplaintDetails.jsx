
import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Clock,
  LoaderCircle,
  CheckCircle,
  Circle,
  Image as ImageIcon,
  Brain,
} from "lucide-react";

import api from "../../services/api";

function ComplaintDetails() {
  const { complaintId } = useParams();
  const navigate = useNavigate();

  const [complaint, setComplaint] = useState(null);
  const [history, setHistory] = useState([]);
  const [signedImageUrl, setSignedImageUrl] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [imageError, setImageError] = useState("");

  useEffect(() => {
    const fetchComplaintDetails = async () => {
      try {
        // Fetch the logged-in student's complaints
        const complaintsResponse = await api.get("/complaints/my");

        // Find the complaint matching the URL ID
        const selectedComplaint = complaintsResponse.data.find(
          (item) => item.id === complaintId
        );

        if (!selectedComplaint) {
          setError("Complaint not found.");
          return;
        }

        setComplaint(selectedComplaint);

        // Fetch the complaint status history
        const historyResponse = await api.get(
          `/complaints/${complaintId}/history`
        );

        setHistory(historyResponse.data);

        // Request a temporary signed URL if an image exists
        if (selectedComplaint.image_url) {
          try {
            const imageResponse = await api.get(
              `/complaints/${complaintId}/image-url`
            );

            setSignedImageUrl(imageResponse.data.signed_url);
          } catch (imageErr) {
            console.error("Image URL error:", imageErr);

            setImageError(
              "Unable to load the attached image."
            );
          }
        }
      } catch (err) {
        setError(
          err.response?.data?.detail ||
            "Unable to load complaint details."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchComplaintDetails();
  }, [complaintId]);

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

  if (error || !complaint) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-4">
        <p className="text-red-600 bg-red-50 p-4 rounded-lg">
          {error || "Complaint not found."}
        </p>

        <button
          onClick={() => navigate("/student/my-complaints")}
          className="mt-5 text-blue-600 hover:underline"
        >
          Back to My Complaints
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 p-6 md:p-10">
      <div className="max-w-4xl mx-auto">

        {/* Back button */}
        <button
          onClick={() => navigate("/student/my-complaints")}
          className="flex items-center gap-2 text-blue-600 hover:text-blue-800 mb-6"
        >
          <ArrowLeft size={18} />
          Back to My Complaints
        </button>

        {/* Complaint information */}
        <div className="bg-white rounded-xl shadow-sm p-6 md:p-8">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div>
              <p className="text-sm text-gray-500">
                Complaint Details
              </p>

              <h1 className="text-2xl font-bold text-gray-800 mt-2">
                {complaint.title}
              </h1>
            </div>

            <span
              className={`px-3 py-1 rounded-full text-sm font-semibold capitalize self-start ${getStatusStyle(
                complaint.status
              )}`}
            >
              {complaint.status.replaceAll("_", " ")}
            </span>
          </div>

          <div className="mt-6">
            <h2 className="font-semibold text-gray-800">
              Description
            </h2>

            <p className="text-gray-600 mt-2 leading-relaxed">
              {complaint.description}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mt-6 pt-6 border-t">
            <div>
              <p className="text-sm text-gray-500">
                Priority
              </p>

              <p className="font-semibold text-gray-800 capitalize mt-1">
                {complaint.priority}
              </p>
            </div>

            <div>
              <p className="text-sm text-gray-500">
                Submitted on
              </p>

              <p className="font-semibold text-gray-800 mt-1">
                {new Date(
                  complaint.created_at
                ).toLocaleDateString("en-GB")}
              </p>
            </div>

            <div>
              <p className="text-sm text-gray-500">
                Submission type
              </p>

              <p className="font-semibold text-gray-800 mt-1">
                {complaint.is_anonymous
                  ? "Anonymous"
                  : "Identified"}
              </p>
            </div>
          </div>
        </div>

        {/* ML predicted resolution time */}
        <div className="bg-white rounded-xl shadow-sm p-6 md:p-8 mt-7">
          <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
            <Brain size={22} className="text-indigo-600" />
            Predicted Resolution Time
          </h2>

          {complaint.predicted_resolution_hours != null &&
          Number.isFinite(
            Number(complaint.predicted_resolution_hours)
          ) ? (
            <div className="mt-5 rounded-lg border border-indigo-100 bg-indigo-50 p-5">
              <p className="text-sm text-indigo-700">
                Estimated time to resolve your complaint
              </p>

              <p className="text-2xl font-bold text-indigo-800 mt-2">
                {formatPredictedTime(
                  Number(complaint.predicted_resolution_hours)
                )}
              </p>
            </div>
          ) : (
            <div className="mt-5 rounded-lg border border-gray-200 bg-gray-50 p-5">
              <p className="font-semibold text-gray-700">
                Estimate not available yet
              </p>

              <p className="text-sm text-gray-600 mt-2">
                More genuine resolved complaints are needed to
                train and validate the prediction model.
              </p>
            </div>
          )}

          <p className="text-xs text-gray-500 mt-4">
            This is an experimental estimate, not a guaranteed
            resolution deadline.
          </p>
        </div>

        {/* Attached complaint image */}
        <div className="bg-white rounded-xl shadow-sm p-6 md:p-8 mt-7">
          <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2 mb-5">
            <ImageIcon size={22} />
            Attached Image
          </h2>

          {imageError ? (
            <p className="text-red-600 bg-red-50 p-4 rounded-lg">
              {imageError}
            </p>
          ) : signedImageUrl ? (
            <img
              src={signedImageUrl}
              alt="Evidence attached to this complaint"
              className="max-h-[450px] w-auto max-w-full rounded-lg border border-gray-200 object-contain"
            />
          ) : (
            <p className="text-gray-500">
              {complaint.image_url
                ? "Loading image..."
                : "No image was attached to this complaint."}
            </p>
          )}
        </div>

        {/* Status history */}
        <div className="bg-white rounded-xl shadow-sm p-6 md:p-8 mt-7">
          <h2 className="text-xl font-bold text-gray-800 mb-6">
            Complaint Status Timeline
          </h2>

          {history.length === 0 ? (
            <p className="text-gray-500">
              No status history is available yet.
            </p>
          ) : (
            <div className="space-y-6">
              {history.map((item, index) => (
                <div key={item.id} className="flex gap-4">
                  <div className="flex flex-col items-center">
                    {index === history.length - 1 ? (
                      <CheckCircle
                        size={23}
                        className="text-green-600"
                      />
                    ) : (
                      <Circle
                        size={23}
                        className="text-blue-500"
                      />
                    )}

                    {index !== history.length - 1 && (
                      <div className="w-px flex-1 min-h-10 bg-gray-200 mt-2" />
                    )}
                  </div>

                  <div className="flex-1 pb-2">
                    <p className="font-semibold text-gray-800 capitalize">
                      {item.new_status.replaceAll("_", " ")}
                    </p>

                    <p className="text-sm text-gray-500 mt-1">
                      {new Date(
                        item.created_at
                      ).toLocaleString("en-GB")}
                    </p>

                    {item.remarks && (
                      <p className="text-gray-600 text-sm mt-2">
                        {item.remarks}
                      </p>
                    )}

                    {item.old_status && (
                      <p className="text-xs text-gray-400 mt-2">
                        Previous status:{" "}
                        {item.old_status.replaceAll("_", " ")}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}

export default ComplaintDetails;
