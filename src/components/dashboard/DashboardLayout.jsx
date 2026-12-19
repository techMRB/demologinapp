import React, { useState, useEffect, useRef } from "react";
import "./Dashboard.css";
import { useAuth } from "../../context/AuthContext";
import { useNavigate, useLocation, Outlet } from "react-router-dom";
import { resolveProfileImage } from "../../utils/imageUtils";

const navLinks = [
  { key: "dashboard",   icon: "🏠", label: "Dashboard",   path: "/dashboard" },
  { key: "users",       icon: "👥", label: "Users",       path: "/users" },
  { key: "roles",       icon: "🎭", label: "Roles",       path: "/roles" },
  { key: "permissions", icon: "🔑", label: "Permissions", path: "/permissions" },
];

const DashboardLayout = () => {
  const { user, logout } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const menuRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();

  const activeKey =
    navLinks.find((l) => l.path && location.pathname === l.path)?.key ?? "dashboard";

  const pageTitle = location.pathname.includes("/profile")
    ? "My Profile"
    : location.pathname === "/settings"
    ? "Settings"
    : navLinks.find((l) => l.key === activeKey)?.label ?? "Dashboard";

  const userInitials = (user?.name ?? user?.userName ?? "?")
    .split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2);

  const displayName = user?.name ?? user?.userName ?? "User";
  const displayRole = user?.role ?? user?.userRole ?? "—";
  const avatarImageUrl = resolveProfileImage(user?.profileImage);

  const handleNav = (link) => navigate(link.path);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target))
        setShowUserMenu(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  return (
    <div className={`db-wrapper ${collapsed ? "collapsed" : ""}`}>
      {/* Sidebar */}
      <aside className="db-sidebar">
        <div className="db-sidebar-header">
          {!collapsed && <span className="db-brand">AdminPanel</span>}
          <button className="db-toggle-btn" onClick={() => setCollapsed(!collapsed)}>
            {collapsed ? "»" : "«"}
          </button>
        </div>

        <div className="db-profile" onClick={() => navigate(`/users/${user?.id}/profile`)} style={{ cursor: "pointer" }}>
          <div className="db-avatar">
            {avatarImageUrl
              ? <img src={avatarImageUrl} alt={displayName} className="db-avatar-img" />
              : userInitials
            }
          </div>
          {!collapsed && (
            <div className="db-profile-info">
              <span className="db-username">{displayName}</span>
              <span className="db-role">{displayRole}</span>
            </div>
          )}
        </div>

        <nav className="db-nav">
          {navLinks.map((link) => (
            <button
              key={link.key}
              className={`db-nav-link ${activeKey === link.key ? "active" : ""}`}
              onClick={() => handleNav(link)}
            >
              <span className="db-nav-icon">{link.icon}</span>
              {!collapsed && <span className="db-nav-label">{link.label}</span>}
            </button>
          ))}
        </nav>
      </aside>

      {/* Main */}
      <div className="db-main">
        <header className="db-header">
          <h1 className="db-page-title">{pageTitle}</h1>
          <div className="db-header-right">
            <span className="db-notification">🔔</span>
            <div
              className="db-header-avatar-wrap"
              ref={menuRef}
              onClick={() => setShowUserMenu((v) => !v)}
            >
              <div className="db-header-avatar">
                {avatarImageUrl
                  ? <img src={avatarImageUrl} alt={displayName} className="db-avatar-img" />
                  : userInitials
                }
              </div>
              {showUserMenu && (
                <div className="db-user-menu">
                  <div className="db-user-menu-info">
                    <span className="db-user-menu-name">{displayName}</span>
                    <span className="db-user-menu-role">{displayRole}</span>
                  </div>
                  <button className="db-user-menu-item" onClick={() => navigate(`/users/${user?.id}/profile`)}>
                    👤 View Profile
                  </button>
                  <button className="db-user-menu-item" onClick={() => navigate("/settings")}>
                    ⚙️ Settings
                  </button>
                  <button className="db-user-menu-item logout" onClick={handleLogout}>
                    🚪 Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="db-content">
          <Outlet />
        </main>

        <footer className="db-footer">
          <span>© {new Date().getFullYear()} Tech MRB. All rights reserved.</span>
        </footer>
      </div>
    </div>
  );
};

export default DashboardLayout;
