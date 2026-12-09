import React from "react";
import { useNavigate } from "react-router-dom";
import "../dashboard/Dashboard.css";
import { useAuth } from "../../context/AuthContext";

export default function Settings() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const settingsItems = [
    { label: "Update Profile",  icon: "👤", onClick: () => navigate(`/users/${user?.id}/profile`) },
    { label: "Change Password", icon: "🔒" },
    { label: "Notifications",   icon: "🔔" },
    { label: "Privacy",         icon: "🛡️" },
  ];

  return (
    <div className="db-settings">
      <div className="db-settings-grid">
        {settingsItems.map(({ label, icon, onClick }) => (
          <div key={label} className="db-settings-card" onClick={onClick} style={onClick ? { cursor: "pointer" } : {}}>
            <span>{icon} {label}</span>
            <span className="db-settings-arrow">›</span>
          </div>
        ))}
      </div>
    </div>
  );
}
