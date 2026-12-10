
import { useEffect, useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  PlusCircle,
  ClipboardList,
  Bell,
  LogOut,
  GraduationCap,
} from "lucide-react";

import { useAuth } from "../context/useAuth";
import api from "../services/api";

function StudentLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [unreadCount, setUnreadCount] = useState(0);

  // Fetch the unread notification count
  const fetchUnreadCount = async () => {
    try {
      const response = await api.get("/notifications/unread-count");
      setUnreadCount(response.data.unread_count);
    } catch (error) {
      console.error("Could not fetch unread notifications:", error);
    }
  };

  // Fetch once when the layout loads, then every 30 seconds
  useEffect(() => {
    fetchUnreadCount();

    const intervalId = setInterval(fetchUnreadCount, 30000);

    return () => clearInterval(intervalId);
  }, []);

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  const navigationLinks = [
    {
      name: "Dashboard",
      path: "/student/dashboard",
      icon: LayoutDashboard,
    },
    {
      name: "Submit Complaint",
      path: "/student/submit-complaint",
      icon: PlusCircle,
    },
    {
      name: "My Complaints",
      path: "/student/my-complaints",
      icon: ClipboardList,
    },
    {
      name: "Notifications",
      path: "/student/notifications",
      icon: Bell,
    },
  ];

  return (
    <div className="min-h-screen bg-slate-100">
      <nav className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 md:px-8">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between py-4 gap-4">

            {/* Application logo and name */}
            <div className="flex items-center gap-2">
              <div className="bg-blue-600 text-white p-2 rounded-lg">
                <GraduationCap size={24} />
              </div>

              <div>
                <h1 className="text-lg font-bold text-gray-800">
                  Smart Campus
                </h1>
                <p className="text-xs text-gray-500">
                  Student Portal
                </p>
              </div>
            </div>

            {/* Navigation links */}
            <div className="flex flex-wrap items-center gap-2">
              {navigationLinks.map((link) => {
                const Icon = link.icon;

                return (
                  <NavLink
                    key={link.path}
                    to={link.path}
                    className={({ isActive }) =>
                      `flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition ${
                        isActive
                          ? "bg-blue-100 text-blue-700"
                          : "text-gray-600 hover:bg-gray-100"
                      }`
                    }
                  >
                    <Icon size={17} />

                    {link.name}

                    {/* Unread notification badge */}
                    {link.name === "Notifications" &&
                      unreadCount > 0 && (
                        <span className="bg-red-600 text-white text-xs font-bold min-w-5 h-5 px-1 rounded-full flex items-center justify-center">
                          {unreadCount > 99 ? "99+" : unreadCount}
                        </span>
                      )}
                  </NavLink>
                );
              })}
            </div>

            {/* User information and logout */}
            <div className="flex items-center justify-between md:justify-end gap-4">
              <div className="text-sm md:text-right">
                <p className="font-semibold text-gray-800">
                  {user?.full_name || "Student"}
                </p>

                <p className="text-xs text-gray-500">
                  {user?.email}
                </p>
              </div>

              <button
                onClick={handleLogout}
                className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50 transition"
              >
                <LogOut size={17} />
                Logout
              </button>
            </div>

          </div>
        </div>
      </nav>

      <main>
        <Outlet />
      </main>
    </div>
  );
}

export default StudentLayout;
