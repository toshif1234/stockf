import React, { useState, useEffect } from "react";
import { useNavigate, Link, useLocation } from "react-router-dom";

const NAV_LINKS = [
  { to: "/dashboard", icon: "/home.svg", label: "Analytics" },
  { to: "/import", icon: "/import.svg", label: "Import" },
  { to: "/customize", icon: "/list.svg", label: "Customize" },
  { to: "/manageentry", icon: "/manage.svg", label: "Manage Entry" },
  { to: "/viewapproved", icon: "/view.svg", label: "View Approved" },
  { to: "/export", icon: "/export.svg", label: "Export" },
];

const Sidebar = ({ isCollapsed, onToggle }) => {
  const [userData, setUserData] = useState(null);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const storedUserData = localStorage.getItem("user_data");
    if (storedUserData) {
      setUserData(JSON.parse(storedUserData));
    } else {
      navigate("/");
    }
  }, [navigate]);

  const handleLogout = () => {
    localStorage.clear();
    navigate("/");
  };

  const baseLinkClasses =
    "flex items-center gap-3 rounded-2xl px-3 py-2 text-sm font-medium text-white/80 transition hover:bg-white/10 hover:text-white";

  return (
    <aside
      className={`fixed top-0 left-0 z-40 flex h-screen flex-col border-r border-white/5 px-4 py-6 backdrop-blur-sm transition-all duration-300 ${
        isCollapsed ? "w-20" : "w-64"
      }`}
      style={{
        background:
          "linear-gradient(145deg, rgba(60,61,55,0.95) 0%, rgba(51,52,47,0.95) 100%)",
      }}
    >
      <button
        onClick={onToggle}
        className="mb-5 inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/5 text-white/70 shadow-sm transition hover:bg-white/10 hover:text-white"
        aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
      >
        <img
          src={isCollapsed ? "/max.svg" : "/min.svg"}
          alt=""
          className={`transition ${isCollapsed ? "h-5 w-5" : "h-4 w-4"}`}
        />
      </button>

      <div className="mb-6 flex items-center justify-center">
        <img
          src={isCollapsed ? "/Logo varient 2.png" : "/wobg Logo.png"}
          alt="Stocksnap logo"
          className={`${isCollapsed ? "h-10 w-10" : "h-12"} object-contain`}
        />
      </div>

      <div className="mb-8 flex items-center gap-3 rounded-2xl border border-white/5 bg-white/5 px-3 py-2">
        <img
          src="/admin1.png"
          alt="User avatar"
          className={`h-10 w-10 rounded-full border border-white/20 object-cover ${
            isCollapsed ? "hidden" : "block"
          }`}
        />
        {!isCollapsed && userData && (
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold uppercase tracking-[0.16em] text-white/60">
              {userData.role || "User"}
            </p>
            <p className="truncate text-sm font-semibold text-white">{userData.org_id}</p>
          </div>
        )}
      </div>

      <nav className="flex flex-1 flex-col gap-2">
        {NAV_LINKS.map(({ to, icon, label }) => {
          const isActive = location.pathname === to;
          return (
            <Link
              key={to}
              to={to}
              className={`${baseLinkClasses} ${
                isActive ? "bg-white/15 text-white shadow-inner" : ""
              }`}
              title={isCollapsed ? label : undefined}
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-white/10">
                <img src={icon} alt="" className="h-4 w-4" />
              </span>
              <span className={`${isCollapsed ? "hidden" : "block"} truncate`}>{label}</span>
            </Link>
          );
        })}

        {userData?.role === "Admin" && (
          <Link
            to="/user"
            className={`${baseLinkClasses} ${
              location.pathname === "/user" ? "bg-white/15 text-white shadow-inner" : ""
            }`}
            title={isCollapsed ? "Users" : undefined}
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-white/10">
              <img src="/user.svg" alt="" className="h-4 w-4" />
            </span>
            <span className={`${isCollapsed ? "hidden" : "block"} truncate`}>Users</span>
          </Link>
        )}
      </nav>

      <div className="mt-6 space-y-2">
        <Link
          to="/settings"
          className={`${baseLinkClasses} ${
            location.pathname === "/settings" ? "bg-white/15 text-white shadow-inner" : ""
          }`}
          title={isCollapsed ? "Settings" : undefined}
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-white/10">
            <img src="/setting.svg" alt="" className="h-4 w-4" />
          </span>
          <span className={`${isCollapsed ? "hidden" : "block"} truncate`}>Settings</span>
        </Link>
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-3 py-2 text-sm font-medium text-white/80 transition hover:bg-white/10 hover:text-white"
          title={isCollapsed ? "Logout" : undefined}
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-white/10">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              className="h-4 w-4 text-white/80"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
              <polyline points="10 17 15 12 10 7" />
              <line x1="15" y1="12" x2="3" y2="12" />
            </svg>
          </span>
          <span className={`${isCollapsed ? "hidden" : "block"} truncate`}>Logout</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
