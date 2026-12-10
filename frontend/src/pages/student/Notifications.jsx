
import { useEffect, useState } from "react";
import {
  Bell,
  Check,
  CheckCheck,
  LoaderCircle,
  RefreshCw,
  AlertCircle,
  BellRing,
} from "lucide-react";

import api from "../../services/api";

function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState(null);
  const [markingAll, setMarkingAll] = useState(false);

  // Fetch notifications and unread count
  const fetchNotifications = async () => {
    setLoading(true);
    setError("");

    try {
      const [notificationsResponse, countResponse] =
        await Promise.all([
          api.get("/notifications/"),
          api.get("/notifications/unread-count"),
        ]);

      setNotifications(notificationsResponse.data);
      setUnreadCount(countResponse.data.unread_count);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to load notifications."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  // Mark one notification as read
  const markAsRead = async (notificationId) => {
    setUpdatingId(notificationId);
    setError("");

    try {
      await api.patch(
        `/notifications/${notificationId}/read`
      );

      setNotifications((previous) =>
        previous.map((notification) =>
          notification.id === notificationId
            ? { ...notification, is_read: true }
            : notification
        )
      );

      setUnreadCount((previous) => Math.max(0, previous - 1));
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to update notification."
      );
    } finally {
      setUpdatingId(null);
    }
  };

  // Mark every notification as read
  const markAllAsRead = async () => {
    setMarkingAll(true);
    setError("");

    try {
      await api.patch("/notifications/read-all");

      setNotifications((previous) =>
        previous.map((notification) => ({
          ...notification,
          is_read: true,
        }))
      );

      setUnreadCount(0);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to mark all notifications as read."
      );
    } finally {
      setMarkingAll(false);
    }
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
      <div className="max-w-4xl mx-auto">

        {/* Heading */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-800">
              Notifications
            </h1>

            <p className="text-gray-500 mt-2">
              Stay updated about your campus complaints.
            </p>
          </div>

          <button
            onClick={fetchNotifications}
            className="flex items-center justify-center gap-2 bg-white border border-gray-300 px-4 py-2 rounded-lg text-gray-700 hover:bg-gray-50"
          >
            <RefreshCw size={17} />
            Refresh
          </button>
        </div>

        {/* Error */}
        {error && (
          <div className="mb-6 flex items-center gap-3 bg-red-50 text-red-700 p-4 rounded-lg">
            <AlertCircle size={20} />
            <p>{error}</p>
          </div>
        )}

        {/* Notification summary */}
        <div className="bg-white rounded-xl shadow-sm p-6 mb-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="bg-blue-100 text-blue-700 p-3 rounded-lg">
              <BellRing size={25} />
            </div>

            <div>
              <p className="text-sm text-gray-500">
                Unread notifications
              </p>

              <p className="text-2xl font-bold text-gray-800">
                {unreadCount}
              </p>
            </div>
          </div>

          <button
            onClick={markAllAsRead}
            disabled={unreadCount === 0 || markingAll}
            className="flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-800 disabled:text-gray-400 disabled:cursor-not-allowed"
          >
            {markingAll ? (
              <LoaderCircle size={17} className="animate-spin" />
            ) : (
              <CheckCheck size={17} />
            )}

            Mark all as read
          </button>
        </div>

        {/* Notifications list */}
        {notifications.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm p-12 text-center">
            <Bell
              size={45}
              className="mx-auto text-gray-300 mb-4"
            />

            <h2 className="text-xl font-semibold text-gray-800">
              No notifications yet
            </h2>

            <p className="text-gray-500 mt-2">
              You'll see complaint updates here.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {notifications.map((notification) => (
              <div
                key={notification.id}
                className={`bg-white rounded-xl shadow-sm p-5 border-l-4 ${
                  notification.is_read
                    ? "border-gray-200"
                    : "border-blue-500"
                }`}
              >
                <div className="flex items-start gap-4">
                  <div
                    className={`p-3 rounded-lg ${
                      notification.is_read
                        ? "bg-gray-100 text-gray-500"
                        : "bg-blue-100 text-blue-700"
                    }`}
                  >
                    <Bell size={21} />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-semibold text-gray-800">
                        {notification.title}
                      </h2>

                      {!notification.is_read && (
                        <span className="bg-blue-100 text-blue-700 text-xs px-2 py-1 rounded-full">
                          New
                        </span>
                      )}
                    </div>

                    <p className="text-gray-600 text-sm mt-2">
                      {notification.message}
                    </p>

                    <p className="text-xs text-gray-400 mt-3">
                      {new Date(
                        notification.created_at
                      ).toLocaleString("en-GB")}
                    </p>

                    {!notification.is_read && (
                      <button
                        onClick={() => markAsRead(notification.id)}
                        disabled={updatingId === notification.id}
                        className="flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-800 mt-3 disabled:text-gray-400"
                      >
                        {updatingId === notification.id ? (
                          <LoaderCircle
                            size={16}
                            className="animate-spin"
                          />
                        ) : (
                          <Check size={16} />
                        )}

                        Mark as read
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default Notifications;
