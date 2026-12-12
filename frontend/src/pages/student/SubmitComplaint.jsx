
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Send,
  LoaderCircle,
  AlertCircle,
  ImagePlus,
  X,
  Clock,
  Brain,
} from "lucide-react";

import api from "../../services/api";

function SubmitComplaint() {
  const navigate = useNavigate();

  const [departments, setDepartments] = useState([]);
  const [selectedImage, setSelectedImage] = useState(null);
  const [imageError, setImageError] = useState("");

  const [loadingDepartments, setLoadingDepartments] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // ML prediction states
  const [predicting, setPredicting] = useState(false);
  const [prediction, setPrediction] = useState(null);
  const [predictionError, setPredictionError] = useState("");

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    department_id: "",
    priority: "medium",
    is_anonymous: false,
  });

  // Convert backend errors into readable text
  const getErrorMessage = (err) => {
    const detail = err.response?.data?.detail;

    if (Array.isArray(detail)) {
      return detail
        .map((item) => {
          const location = Array.isArray(item.loc)
            ? item.loc.join(" → ")
            : "";

          return location
            ? `${location}: ${item.msg}`
            : item.msg || JSON.stringify(item);
        })
        .join("\n");
    }

    if (typeof detail === "string") {
      return detail;
    }

    if (detail && typeof detail === "object") {
      return JSON.stringify(detail);
    }

    return (
      err.message ||
      "Something went wrong. Please try again."
    );
  };

  // Fetch available departments
  useEffect(() => {
    const fetchDepartments = async () => {
      try {
        const response = await api.get("/departments/");
        setDepartments(response.data);
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoadingDepartments(false);
      }
    };

    fetchDepartments();
  }, []);

  // Handle form input changes
  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;

    setFormData((previousData) => ({
      ...previousData,
      [name]: type === "checkbox" ? checked : value,
    }));

    // Clear an old prediction when its input changes
    if (
      ["title", "description", "department_id", "priority"].includes(name)
    ) {
      setPrediction(null);
      setPredictionError("");
    }
  };

  // Request ML resolution-time prediction
  const handlePrediction = async () => {
    setPredicting(true);
    setPrediction(null);
    setPredictionError("");

    try {
      const selectedDepartment = departments.find(
        (department) => department.id === formData.department_id
      );

      if (!selectedDepartment) {
        setPredictionError("Please select a valid department.");
        return;
      }

      const response = await api.post(
        "/ml/predict-resolution-time",
        {
          title: formData.title.trim(),
          description: formData.description.trim(),
          department: selectedDepartment.name,
          priority: formData.priority,
        }
      );

      setPrediction(response.data);
    } catch (err) {
      console.error("ML prediction error:", err);
      setPredictionError(
        "Unable to estimate resolution time right now. Please try again."
      );
    } finally {
      setPredicting(false);
    }
  };

  // Validate and select an image
  const handleImageChange = (event) => {
    const file = event.target.files?.[0];

    setImageError("");
    setSelectedImage(null);

    if (!file) {
      return;
    }

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      setImageError(
        "Only JPG, PNG, and WEBP images are allowed."
      );
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setImageError("Image size must not exceed 5 MB.");
      event.target.value = "";
      return;
    }

    setSelectedImage(file);
  };

  // Remove selected image
  const removeImage = () => {
    setSelectedImage(null);
    setImageError("");

    const fileInput = document.getElementById("complaint-image");

    if (fileInput) {
      fileInput.value = "";
    }
  };

  // Submit complaint and upload image if selected
  const handleSubmit = async (event) => {
    event.preventDefault();

    setSubmitting(true);
    setError("");
    setSuccess("");

    try {
      // First, create the complaint
      const complaintResponse = await api.post(
        "/complaints/",
        formData
      );

      const complaintId = complaintResponse.data.id;

      // Then, upload the selected image
      if (selectedImage) {
        const imageData = new FormData();
        imageData.append("file", selectedImage);

        await api.post(
          `/complaints/${complaintId}/image`,
          imageData,
          {
            headers: {
              "Content-Type": "multipart/form-data",
            },
          }
        );
      }

      setSuccess(
        "Your complaint has been submitted successfully!"
      );

      setTimeout(() => {
        navigate("/student/dashboard");
      }, 1500);

    } catch (err) {
      console.error("Complaint submission error:", err);

      setError(getErrorMessage(err));

    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 p-6 md:p-10">
      <div className="max-w-3xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-800">
            Submit a Complaint
          </h1>

          <p className="text-gray-500 mt-2">
            Describe your campus issue so the concerned department
            can resolve it.
          </p>
        </div>

        <div className="bg-white rounded-2xl shadow-sm p-6 md:p-8">
          <form onSubmit={handleSubmit}>
            {/* Complaint title */}
            <div className="mb-6">
              <label className="block text-gray-700 font-medium mb-2">
                Complaint Title
              </label>

              <input
                type="text"
                name="title"
                value={formData.title}
                onChange={handleChange}
                placeholder="e.g. Wi-Fi not working in hostel"
                required
                className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Description */}
            <div className="mb-6">
              <label className="block text-gray-700 font-medium mb-2">
                Description
              </label>

              <textarea
                name="description"
                value={formData.description}
                onChange={handleChange}
                placeholder="Explain the issue in detail..."
                rows={5}
                required
                className="w-full border border-gray-300 rounded-lg px-4 py-3 resize-y focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Department */}
            <div className="mb-6">
              <label className="block text-gray-700 font-medium mb-2">
                Department
              </label>

              {loadingDepartments ? (
                <p className="text-gray-500 text-sm">
                  Loading departments...
                </p>
              ) : (
                <select
                  name="department_id"
                  value={formData.department_id}
                  onChange={handleChange}
                  required
                  className="w-full border border-gray-300 rounded-lg px-4 py-3 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select a department</option>

                  {departments.map((department) => (
                    <option
                      key={department.id}
                      value={department.id}
                    >
                      {department.name}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Priority */}
            <div className="mb-6">
              <label className="block text-gray-700 font-medium mb-2">
                Priority
              </label>

              <select
                name="priority"
                value={formData.priority}
                onChange={handleChange}
                className="w-full border border-gray-300 rounded-lg px-4 py-3 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>

            {/* ML resolution-time prediction */}
            <div className="mb-6 rounded-xl border border-blue-200 bg-blue-50 p-5">
              <div className="flex items-center gap-2 mb-2">
                <Brain className="text-blue-600" size={22} />

                <h2 className="font-semibold text-gray-800">
                  AI Resolution Time Estimate
                </h2>
              </div>

              <p className="text-sm text-gray-600 mb-4">
                Get an estimated time for resolving your complaint
                using our machine learning model.
              </p>

              <button
                type="button"
                onClick={handlePrediction}
                disabled={
                  predicting ||
                  !formData.title.trim() ||
                  formData.title.trim().length < 3 ||
                  !formData.description.trim() ||
                  formData.description.trim().length < 5 ||
                  !formData.department_id
                }
                className="flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-300"
              >
                {predicting ? (
                  <>
                    <LoaderCircle
                      size={19}
                      className="animate-spin"
                    />
                    Estimating...
                  </>
                ) : (
                  <>
                    <Clock size={19} />
                    Estimate Resolution Time
                  </>
                )}
              </button>

              {prediction?.available === true && (
                <div className="mt-4 rounded-lg border border-green-200 bg-green-50 p-4">
                  <p className="font-semibold text-green-800">
                    Estimated Resolution Time
                  </p>

                  <p className="mt-2 text-2xl font-bold text-green-700">
                    {prediction.predicted_resolution_time_hours} hours
                  </p>

                  <p className="text-sm text-green-700">
                    Approximately{" "}
                    {prediction.predicted_resolution_time_days} days
                  </p>

                  <p className="mt-2 text-xs text-green-700">
                    Model: {prediction.model_name}
                  </p>

                  <p className="text-xs text-green-700">
                    Mean Absolute Error: {prediction.mae_hours} hours
                  </p>

                  <p className="mt-2 text-xs text-green-700">
                    Experimental estimate. Actual resolution time may vary.
                  </p>
                </div>
              )}

              {prediction?.available === false && (
                <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-4">
                  <div className="flex items-start gap-2">
                    <AlertCircle
                      size={20}
                      className="shrink-0 text-amber-600"
                    />

                    <div>
                      <p className="font-semibold text-amber-800">
                        Predictions are not available yet
                      </p>

                      <p className="mt-1 text-sm text-amber-700">
                        More genuine resolved complaints are required
                        to train and validate the machine learning model.
                        You can still submit your complaint normally.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {predictionError && (
                <p className="mt-3 text-sm text-red-600">
                  {predictionError}
                </p>
              )}
            </div>

            {/* Anonymous complaint */}
            <div className="mb-6 flex items-center gap-3">
              <input
                type="checkbox"
                id="is_anonymous"
                name="is_anonymous"
                checked={formData.is_anonymous}
                onChange={handleChange}
                className="h-4 w-4 accent-blue-600"
              />

              <label
                htmlFor="is_anonymous"
                className="text-gray-700"
              >
                Submit this complaint anonymously
              </label>
            </div>

            {/* Image upload */}
            <div className="mb-6">
              <label className="block text-gray-700 font-medium mb-2">
                Attach an Image (Optional)
              </label>

              <label
                htmlFor="complaint-image"
                className="flex items-center justify-center gap-2 border-2 border-dashed border-gray-300 rounded-lg p-6 cursor-pointer hover:border-blue-500 hover:bg-blue-50 transition"
              >
                <ImagePlus className="text-blue-600" size={24} />

                <span className="text-gray-600">
                  Choose an image
                </span>

                <input
                  id="complaint-image"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImageChange}
                  className="hidden"
                />
              </label>

              <p className="text-xs text-gray-500 mt-2">
                JPG, PNG or WEBP. Maximum size: 5 MB.
              </p>

              {selectedImage && (
                <div className="mt-3 flex items-center justify-between bg-slate-50 border rounded-lg p-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <ImagePlus
                      size={20}
                      className="text-green-600 shrink-0"
                    />

                    <span className="text-sm text-gray-700 truncate">
                      {selectedImage.name}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={removeImage}
                    className="text-red-600 hover:text-red-800"
                    aria-label="Remove selected image"
                  >
                    <X size={20} />
                  </button>
                </div>
              )}

              {imageError && (
                <p className="text-red-600 text-sm mt-2">
                  {imageError}
                </p>
              )}
            </div>

            {/* Error message */}
            {error && (
              <div className="mb-5 flex items-start gap-2 rounded-lg bg-red-50 p-4 text-red-700">
                <AlertCircle size={20} className="shrink-0" />

                <p className="text-sm whitespace-pre-line">
                  {error}
                </p>
              </div>
            )}

            {/* Success message */}
            {success && (
              <p className="mb-5 rounded-lg bg-green-50 p-4 text-green-700">
                {success}
              </p>
            )}

            {/* Submit button */}
            <button
              type="submit"
              disabled={
                submitting ||
                loadingDepartments ||
                departments.length === 0
              }
              className="w-full flex items-center justify-center gap-2 bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 disabled:bg-blue-300"
            >
              {submitting ? (
                <>
                  <LoaderCircle
                    size={20}
                    className="animate-spin"
                  />
                  Submitting...
                </>
              ) : (
                <>
                  <Send size={20} />
                  Submit Complaint
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default SubmitComplaint;
