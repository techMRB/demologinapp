import axios from "axios";

const BASE_URL = "http://localhost:5000/api";

// Only print debug logs in development mode
const isDev = process.env.NODE_ENV === "development";
const log = (...args) => {
  if (isDev) {
    console.log("[axiosClient]", ...args);
  }
}

let currentAccessToken = null;
export const setAccessToken = (token) => {
  currentAccessToken = token;
};

export const getAccessToken = () => currentAccessToken;

// force logout
let forceLogoutCallback = () => { };

export const registerForceLogout = (callback) => {
  forceLogoutCallback = callback;
};

// Axios instance
const api = axios.create({
  baseURL: BASE_URL,
  withCredentials: true, // send the refresh-token cookie
});

// Attach the access token to every request 
api.interceptors.request.use((config) => {
  if (currentAccessToken) {
    config.headers.Authorization = `Bearer ${currentAccessToken}`;
  }
  return config;
});

// Refresh session
let refreshPromise = null;

export const refreshSession = () => {
  if (!refreshPromise) {
    refreshPromise = api.post("/auth/refresh")
      .then((response) => {
        setAccessToken(response.data.accessToken);
        return response.data;
      }).finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
};

//Handle expired access token
const AUTH_ROUTES = ["/auth/login", "/auth/refresh", "/auth/logout"];
const isAuthRoute = (config) => AUTH_ROUTES.some((path) => config?.url?.includes(path));

const isReuseError = (error) => error?.response?.data?.errorCode === "REFRESH_TOKEN_REUSE_DETECTED" ||
  error?.response?.status === 403;

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const failedRequest = error.config;

    // no response at all = network or CORS problem
    if (!failedRequest || !error.response) {
      log("No response object — likely CORS or network failure");
      return Promise.reject(error);
    }

    log("Error caught:", error.response.status, failedRequest.url);

    // Backend says the refresh token was reused -> log out immedialely
    if (error.response.data?.errorCode === "REFRESH_TOKEN_REUSE_DETECTED") {
      forceLogoutCallback("Suspicious activity detected. Please log in again.");
      return Promise.reject(error);
    }

    // Only try to refresh for a 401, once, and never for auth routes
    const shouldRefresh = error.response.status === 401 &&
      !failedRequest._alreadyRetried &&
      !isAuthRoute(failedRequest);

    if (!shouldRefresh) {
      return Promise.reject(error);
    }
    failedRequest._alreadyRetried = true;

    try {
      const { accessToken } = await refreshSession();
      failedRequest.headers.Authorization = `Bearer ${accessToken}`;
      return api(failedRequest);
    } catch (refreshError) {
      forceLogoutCallback(isReuseError(refreshError) ? "Suspicious activity detected. Please log in again."
        : "Your session has expired. Please log in again."
      );
      return Promise.reject(refreshError);
    }
  }
);

// Helper: readable error message
export const getErrorMessage = (err, fallback = "Something went wrong.") =>
  err?.response?.data?.message || err?.message || fallback;

export default api;

// let isCurrentlyRefreshing = false;
// let requestsWaitingForRefresh = [];
// const resolveWaitingRequests = (error, newAccessToken) => {
//   requestsWaitingForRefresh.forEach((waitingRequest) => {
//     if (error) {
//       waitingRequest.reject(error);
//     } else {
//       waitingRequest.resolve(newAccessToken);
//     }
//   });
//   requestsWaitingForRefresh = [];
// };

// const urlIncludes = (config, path) =>
//   Boolean(config?.url && config.url.includes(path));
// api.interceptors.response.use(
//   (response) => response,
//   async (error) => {
//     console.log(
//       "[axiosClient] error caught:",
//       error.response?.status,
//       error.config?.url,
//     );
//     const failedRequest = error.config;
//     if (!failedRequest || !error.response) {
//       console.log(
//         "[axiosClient] no response object — likely CORS or network failure",
//       );
//       return Promise.reject(error);
//     }
//     const statusCode = error.response.status;
//     const alreadyRetried = failedRequest._alreadyRetried === true;
//     const isExemptFromRefresh =
//       urlIncludes(failedRequest, "/auth/login") ||
//       urlIncludes(failedRequest, "/auth/refresh") ||
//       urlIncludes(failedRequest, "/auth/logout");

//     if (statusCode === 403) return Promise.reject(error);
//     if (statusCode !== 401 || alreadyRetried || isExemptFromRefresh) {
//       return Promise.reject(error);
//     }
//     const errorCode = error.response.data?.errorCode;
//     const isReuseDetected =
//       errorCode === "REFRESH_TOKEN_REUSE_DETECTED" || statusCode === 403;
//     if (isReuseDetected) {
//       forceLogoutCallback("Suspicious activity detected. Please log in again.");
//       return Promise.reject(error);
//     }
//     if (isCurrentlyRefreshing) {
//       return new Promise((resolve, reject) => {
//         requestsWaitingForRefresh.push({ resolve, reject });
//       }).then((newAccessToken) => {
//         failedRequest.headers.Authorization = "Bearer " + newAccessToken;
//         failedRequest._alreadyRetried = true;
//         return api(failedRequest);
//       });
//     }
//     isCurrentlyRefreshing = true;
//     failedRequest._alreadyRetried = true;
//     try {
//       const refreshResponse = await api.post("/auth/refresh");
//       console.log("[axiosClient] refresh response:", refreshResponse.data);
//       const newAccessToken = refreshResponse.data.accessToken;
//       setAccessToken(newAccessToken);
//       resolveWaitingRequests(null, newAccessToken);
//       failedRequest.headers.Authorization = "Bearer " + newAccessToken;
//       return api(failedRequest);
//     } catch (refreshError) {
//       resolveWaitingRequests(refreshError, null);

//       const refreshErrorCode = refreshError.response?.data?.errorCode;
//       const message =
//         refreshErrorCode === " SESSION_INVALIDATED"
//           ? "Your permissions were updated by an administrator. Please log in again."
//           : refreshErrorCode === "REFRESH_TOKEN_REUSE_DETECTED"
//             ? "Suspicious activity detected. Please log in again."
//             : "Your session has expired. Please log in again.";
//       forceLogoutCallback(message);
//       return Promise.reject(refreshError);
//     } finally {
//       isCurrentlyRefreshing = false;
//     }
//   },
// );

// export default api;
