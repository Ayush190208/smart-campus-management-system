
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Send,
  LoaderCircle,
  AlertCircle,
  ImagePlus,
  X,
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
