import React, { useState, useEffect, useCallback, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import "./UserProfile.css";
import userService, { getUserId } from "../../services/userService";
import { getErrorMessage } from "../../client/axiosClient";
import { useAuth } from "../../context/AuthContext";

const getInitials = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .map((word) => word[0])
    .join("")
    .toUpperCase()
    .slice(0, 2) || "?";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5MB

// Only these fields can be edited ( email is not aditable)
const getFormValues = (profile) => ({
  userName: profile.userName,
  userContact: profile.userContact,
});

export default function UserProfile() {
  const { userId } = useParams();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const { user: loggedInUser, updateUser: updateLoggedInUser } = useAuth();

  // Page data
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  // Edit profile
  const [mode, setMode] = useState("view"); // view | edit
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);

  // profileImage/Avatar model
  const [showAvatarModal, setShowAvatarModal] = useState(false);
  const [profileImage, setProfileImage] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [avatarError, setAvatarError] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [toast, setToast] = useState(null); // { type: "success"|"error", message }

  const showToast = (type, message) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3500);
  };

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm();

  const isOwnProfile = getUserId(loggedInUser) === userId;

  // Load User
  const loadUser = useCallback(async () => {
    setLoadError(null);
    try {
      const { profile, rawUser } = await userService.getUserById(userId);
      setUser(profile);
      reset(getFormValues(profile));
      return rawUser;
    } catch (error) {
      setLoadError(getErrorMessage(error, "Failed to load user"));
      return null;
    } finally {
      setLoading(false);
    }
  }, [userId, reset]);

  useEffect(() => {
    setLoading(true);
    loadUser();
  }, [loadUser]);

  // Reload, and if it's my own profile, update the navbar/auth user too
  const reloadAndSync = async () => {
    const rawUser = await loadUser();
    if (rawUser && isOwnProfile)
      updateLoggedInUser({
        name: rawUser.name,
        profileImage: rawUser.profileImage,
        contact: rawUser.userContact,
      });
  };

  // Free preview image memory when it changes or the page closes
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  /* ── profile edit ── */
  const startEditing = () => {
    reset(getFormValues(user));
    setSaveError(null);
    setMode("edit");
  };

  const cancelEditing = () => {
    reset(getFormValues(user));
    setSaveError(null);
    setMode("view");
  };

  /* ── Profile update ── */
  const onSubmit = async (formData) => {
    setSaving(true);
    setSaveError(null);
    try {
      await userService.updateUser(userId, formData);
      await reloadAndSync();
      setMode("view");
      showToast("success", "Profile updated successfully.");
    } catch (err) {
      const msg = getErrorMessage(err, "Update failed.");
      setSaveError(msg);
      showToast("error", msg);
    } finally {
      setSaving(false);
    }
  };

  // Avatar
  const openAvatarModal = () => {
    setAvatarError(null);
    setShowAvatarModal(true);
  };
  const closeAvatarModal = () => {
    setShowAvatarModal(false);
    setPreviewUrl(null);
    setProfileImage(null);
    setAvatarError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };
  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setAvatarError("Please select an image file (JPEG, PNG, etc.)");
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      setAvatarError("Image size must be less than 5MB");
      return;
    }
    setAvatarError(null);
    setProfileImage(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleAvatarSave = async () => {
    if (!profileImage) return;
    setUploading(true);
    setAvatarError(null);
    try {
      await userService.updateProfileImage(userId, profileImage);
      await reloadAndSync();
      closeAvatarModal();
      showToast("success", "Profile photo updated successfully.");
    } catch (error) {
      setAvatarError(getErrorMessage(error, "Failed to update profile image"));
      showToast(
        "error",
        getErrorMessage(error, "Failed to update profile image"),
      );
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveImage = async () => {
    setUploading(true);
    setAvatarError(null);
    try {
      await userService.removeProfileImage(userId);
      await reloadAndSync();
      closeAvatarModal();
      showToast("success", "Profile photo removed.");
    } catch (error) {
      setAvatarError(getErrorMessage(error, "Failed to remove profile image"));
      showToast(
        "error",
        getErrorMessage(error, "Failed to remove profile image"),
      );
    } finally {
      setUploading(false);
    }
  };

  if (loading) return <div className="up-loading">⏳ Loading profile…</div>;
  if (loadError) return <div className="up-error">⚠️ {loadError}</div>;
  if (!user) return null;

  const details = [
    ["Name", user.userName],
    ["Role", user.userRole || "—"],
    ["Email", user.userEmail],
    ["Contact", user.userContact || "—"],
    ["Status", user.isVerified ? "Verified" : "Unverified"],
  ];

  return (
    <div className="up-page">
      {/* ── Profile card ── */}
      <div className="up-card">
        {/* Avatar section */}
        <div className="up-avatar-section">
          <div
            className="up-avatar-wrap"
            onClick={openAvatarModal}
            title="Change photo"
          >
            {user.profileImage ? (
              <img
                src={user.profileImage}
                alt={user.userName}
                className="up-avatar-img"
              />
            ) : (
              <div className="up-avatar-initials">
                {getInitials(user.userName)}
              </div>
            )}
            <div className="up-avatar-overlay">
              <span className="up-avatar-edit-icon">✏️</span>
              <span className="up-avatar-edit-text">Change</span>
            </div>
          </div>
          <div className="up-avatar-info">
            <h2 className="up-name">{user.userName}</h2>
            <span
              className={`up-status ${user.isVerified ? "verified" : "unverified"}`}
            >
              {user.isVerified ? "✓ Verified" : "✗ Unverified"}
            </span>
          </div>
        </div>

        {/* ── View mode ── */}
        {mode === "view" && (
          <>
            <div className="up-details">
              {details.map(([label, value]) => (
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
              <button className="up-btn-edit" onClick={startEditing}>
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
                  placeholder="Full Name"
                  {...register("userName", {
                    required: "Name is required",
                    minLength: { value: 2, message: "Name is too short" },
                  })}
                />
                {errors.userName && (
                  <span className="up-err">{errors.userName.message}</span>
                )}
              </div>

              <div className="ul-form-group">
                <label>Email *</label>
                <input
                  type="email"
                  value={user.userEmail}
                  readOnly
                  disabled
                  title="Email cannot be changed"
                />
                <span className="up-hint">Email cannot be changed.</span>
              </div>

              <div className="ul-form-group">
                <label>Contact</label>
                <input
                  placeholder="Phone number"
                  {...register("userContact", {
                    pattern: {
                      value: /^[0-9+\-\s]{7,15}$/,
                      message: "Enter a valid phone number",
                    },
                  })}
                />
                {errors.userContact && (
                  <span className="up-err">{errors.userContact.message}</span>
                )}
              </div>
            </div>

            <div className="up-actions">
              <button
                type="button"
                className="up-btn-back"
                onClick={cancelEditing}
              >
                ← Back
              </button>
              <button type="submit" className="up-btn-edit" disabled={saving}>
                {saving ? "Saving…" : "Save Changes"}
              </button>
            </div>
          </form>
        )}
      </div>

      {toast && (
        <div className={`up-toast up-toast-${toast.type}`}>
          {toast.type === "success" ? "✓" : "⚠️"} {toast.message}
        </div>
      )}

      {/* ── Avatar modal ── */}
      {showAvatarModal && (
        <div className="ul-modal-overlay" onMouseDown={closeAvatarModal}>
          <div
            className="ul-modal up-avatar-modal"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <button className="ul-modal-close" onClick={closeAvatarModal}>
              ✕
            </button>
            <h3>Change Profile Photo</h3>

            <div className="up-avatar-preview-wrap">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt="Preview"
                  className="up-avatar-preview"
                />
              ) : user.profileImageFull?.original ? (
                <img
                  src={
                    user.profileImageFull.original.startsWith("http")
                      ? user.profileImageFull.original
                      : `http://localhost:5000${user.profileImageFull.original}`
                  }
                  alt={user.userName}
                  className="up-avatar-preview"
                />
              ) : (
                <div className="up-avatar-preview-initials">
                  {getInitials(user.userName)}
                </div>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              style={{ display: "none" }}
              onChange={handleFileChange}
            />
            <button
              className="up-btn-choose"
              onClick={() => fileInputRef.current?.click()}
            >
              📁 Choose Image
            </button>
            {user.profileImageFull?.original && !profileImage && (
              <button
                className="up-btn-remove"
                onClick={handleRemoveImage}
                disabled={uploading}
              >
                {uploading ? "Removing…" : "🗑️ Remove Photo"}
              </button>
            )}
            {avatarError && (
              <div className="up-form-error">⚠️ {avatarError} </div>
            )}
            <div className="ul-modal-actions">
              <button className="ul-modal-cancel" onClick={closeAvatarModal}>
                Cancel
              </button>
              <button
                className="ul-modal-save"
                onClick={handleAvatarSave}
                disabled={uploading || !profileImage}
              >
                {uploading ? "Uploading…" : "Save Photo"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
