const BACKEND_ORIGIN = "http://localhost:5000";

// profileImage is { original, mobile, tablet, laptop, desktop }
// Picks the right thumbnail for the current screen width
export const resolveProfileImage = (profileImage) => {
    if (!profileImage?.original) return null;
    const w = window.innerWidth;
    let key = "desktop";
    if (w <= 480)       key = "mobile";
    else if (w <= 768)  key = "tablet";
    else if (w <= 1024) key = "laptop";
    const url = profileImage[key] || profileImage.original;
    return url.startsWith("http") ? url : `${BACKEND_ORIGIN}${url}`;
};
