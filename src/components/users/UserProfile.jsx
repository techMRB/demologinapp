import React, { useState, useEffect, useCallback, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import "./UserProfile.css";
import api from "../../client/axiosClient";
import { APIEndpoint } from "../../constant/constant";

const initials = (name = "") =>
  name.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2) || "?";

export default function UserProfile() {
  const { userId } = useParams();
  const navigate   = useNavigate();
  const fileRef    = useRef(null);

  const [user, setUser]           = useState(null);
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState(null);
  const [saving, setSaving]       = useState(false);
  const [mode, setMode]           = useState("view");        // "view" | "edit"
  const [avatarModal, setAvatarModal] = useState(false);
  const [previewUrl, setPreviewUrl]   = useState(null);
  const [avatarFile, setAvatarFile]   = useState(null);

  const { register, handleSubmit, reset, formState: { errors } } = useForm();

  const fetchUser = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res  = await api.get(APIEndpoint.GET_ALL_USERS);
      const raw  = res.data?.users ?? [];
      const found = raw.find((u) => (u.id ?? u._id) === userId);
      if (!found) { setError("User not found."); return; }
      const normalized = {
        _id:         found.id  ?? found._id,
        userName:    found.name ?? found.userName,
        userEmail:   found.email ?? found.userEmail,
        userContact: found.userContact ?? "",
        userRole:    found.role ?? found.userRole ?? "",
        isVerified:  found.isVerified ?? false,
        avatar:      found.avatar ?? null,
      };
      setUser(normalized);
      reset({
        userName:    normalized.userName,
        userEmail:   normalized.userEmail,
        userContact: normalized.userContact,
      });
    } catch (err) {
      setError(err.response?.data?.message ?? "Failed to load user.");
    } finally {
      setLoading(false);
    }
  }, [userId, reset]);

  useEffect(() => { fetchUser(); }, [fetchUser]);

  /* ── Avatar ── */
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setAvatarFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleAvatarSave = async () => {
    if (!avatarFile) { setAvatarModal(false); return; }
    setSaving(true);
    try {
      const formData = new FormData();
      formData.append("avatar", avatarFile);
      await api.put(APIEndpoint.UPDATE_USER(userId), formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      await fetchUser();
      setAvatarModal(false);
      setAvatarFile(null);
    } catch (err) {
      setError(err.response?.data?.message ?? "Failed to update avatar.");
    } finally {
      setSaving(false);
    }
  };

  /* ── Profile update ── */
  const onSubmit = async (data) => {
    setSaving(true);
    try {
      await api.put(APIEndpoint.UPDATE_USER(userId), data);
      await fetchUser();
      setMode("view");
    } catch (err) {
      setError(err.response?.data?.message ?? "Update failed.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="up-loading">⏳ Loading profile…</div>;
  if (error)   return <div className="up-error">⚠️ {error}</div>;
  if (!user)   return null;

  return (
    <div className="up-page">
      {/* ── Profile card ── */}
      <div className="up-card">

        {/* Avatar section */}
        <div className="up-avatar-section">
          <div
            className="up-avatar-wrap"
            onClick={() => setAvatarModal(true)}
            title="Change photo"
          >
            {user.avatar
              ? <img src={user.avatar} alt={user.userName} className="up-avatar-img" />
              : <div className="up-avatar-initials">{initials(user.userName)}</div>
            }
            <div className="up-avatar-overlay">
              <span className="up-avatar-edit-icon">✏️</span>
              <span className="up-avatar-edit-text">Change</span>
            </div>
          </div>
          <div className="up-avatar-info">
            <h2 className="up-name">{user.userName}</h2>
            <span className="up-role-badge">{user.userRole || "—"}</span>
            <span className={`up-status ${user.isVerified ? "verified" : "unverified"}`}>
              {user.isVerified ? "✓ Verified" : "✗ Unverified"}
            </span>
          </div>
        </div>

        {/* ── View mode ── */}
        {mode === "view" && (
          <>
            <div className="up-details">
              {[
                ["Email",   user.userEmail],
                ["Contact", user.userContact || "—"],
                ["Role",    user.userRole    || "—"],
                ["Status",  user.isVerified ? "Verified" : "Unverified"],
              ].map(([label, value]) => (
                <div className="up-detail-row" key={label}>
                  <span className="up-detail-label">{label}</span>
                  <span className="up-detail-value">{value}</span>
                </div>
              ))}
            </div>
            <div className="up-actions">
              <button className="up-btn-back" onClick={() => navigate(-1)}>
                ← Back
              </button>
              <button className="up-btn-edit" onClick={() => setMode("edit")}>
                ✏️ Update Profile
              </button>
            </div>
          </>
        )}

        {/* ── Edit mode ── */}
        {mode === "edit" && (
          <form className="up-form" onSubmit={handleSubmit(onSubmit)}>
            <div className="up-form-grid">
              <div className="ul-form-group">
                <label>Full Name *</label>
                <input
                  placeholder="Full name"
                  {...register("userName", { required: "Name is required" })}
                />
                {errors.userName && <span className="up-err">{errors.userName.message}</span>}
              </div>

              <div className="ul-form-group">
                <label>Email *</label>
                <input
                  type="email"
                  placeholder="Email address"
                  {...register("userEmail", { required: "Email is required" })}
                />
                {errors.userEmail && <span className="up-err">{errors.userEmail.message}</span>}
              </div>

              <div className="ul-form-group">
                <label>Contact</label>
                <input
                  placeholder="Phone number"
                  {...register("userContact")}
                />
              </div>
            </div>

            {error && <div className="up-form-error">⚠️ {error}</div>}

            <div className="up-actions">
              <button type="button" className="up-btn-back" onClick={() => { setMode("view"); setError(null); }}>
                ← Back
              </button>
              <button type="submit" className="up-btn-edit" disabled={saving}>
                {saving ? "Saving…" : "Save Changes"}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* ── Avatar modal ── */}
      {avatarModal && (
        <div className="ul-modal-overlay" onClick={() => { setAvatarModal(false); setPreviewUrl(null); setAvatarFile(null); }}>
          <div className="ul-modal up-avatar-modal" onClick={(e) => e.stopPropagation()}>
            <button className="ul-modal-close" onClick={() => { setAvatarModal(false); setPreviewUrl(null); setAvatarFile(null); }}>✕</button>
            <h3>Change Profile Photo</h3>

            <div className="up-avatar-preview-wrap">
              {previewUrl
                ? <img src={previewUrl} alt="Preview" className="up-avatar-preview" />
                : user.avatar
                  ? <img src={user.avatar} alt={user.userName} className="up-avatar-preview" />
                  : <div className="up-avatar-preview-initials">{initials(user.userName)}</div>
              }
            </div>

            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              style={{ display: "none" }}
              onChange={handleFileChange}
            />
            <button className="up-btn-choose" onClick={() => fileRef.current.click()}>
              📁 Choose Image
            </button>

            <div className="ul-modal-actions">
              <button className="ul-modal-cancel" onClick={() => { setAvatarModal(false); setPreviewUrl(null); setAvatarFile(null); }}>
                Cancel
              </button>
              <button className="ul-modal-save" onClick={handleAvatarSave} disabled={saving || !avatarFile}>
                {saving ? "Uploading…" : "Save Photo"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
