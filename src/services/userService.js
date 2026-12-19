import api from "../client/axiosClient";
import { APIEndpoint } from "../constant/constant";
import { resolveProfileImage } from "../utils/imageUtils";

// Backend may send "id" or "_id"
export const getUserId = (user) => user?.id || user?._id;

// Turn any backend user object into one consistent shape for the UI
export const normalizeUser = (user) => ({
    _id: getUserId(user),
    userName: user?.userName || user?.username || user?.name || "",
    userEmail: user?.userEmail || user?.email || "",
    userRole: user?.userRole || user?.role || "",
    userContact: user?.userContact || user?.contact || "",
    isVerified: user?.isVerified || user?.verified || false,
    profileImage: resolveProfileImage(user?.profileImage),
    profileImageFull: user?.profileImage ?? null,
});

const userService = {
    // All users, exactly as the backend sends them
    async getAllUsers() {
        const res = await api.get(APIEndpoint.GET_ALL_USERS);
        return res.data?.users ?? [];
    },

    // One user by id
    // Returns { profile, raw} : profile = clean UI shape, raw = backend shape
    async getUserById(userId) {
        const res = await userService.getAllUsers();
        const rawUser = res.find((user) => getUserId(user) === userId);
        if (!rawUser) throw new Error(`User with id ${userId} not found`);
        return { profile: normalizeUser(rawUser), rawUser };
    },

    // Update name and contact only.
    // Email is NOT allowed to change, so it is never sent
    async updateUser(userId, data) {
        const allowedFields = {
            userName: data.userName?.trim(),
            userContact: data.userContact?.trim() ?? ""
        };
        const res = await api.put(APIEndpoint.UPDATE_USER(userId), allowedFields);
        return res.data?.user;
    },

    // Upload new avatar/profile image
    async updateProfileImage(userId, file) {
        const formData = new FormData();
        formData.append("profileImage", file);
        // Don't set Content-Type yourself - axios adds it with the correct boundary
        const res = await api.put(APIEndpoint.UPDATE_USER(userId), formData);
        return res.data?.user;
    },

    // Remove existing profile image
    async removeProfileImage(userId) {
        const res = await api.put(APIEndpoint.UPDATE_USER(userId), { removeImage: true });
        return res.data?.user;
    }
}

export default userService;

