import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
  useMemo,
} from "react";

import api, {
  setAccessToken,
  registerForceLogout,
  refreshSession,
} from "../client/axiosClient";
import { useIdleTimer } from "../utils/idleTimer";
import { useNavigate } from "react-router-dom";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [sessionMessage, setSessionMessage] = useState(null);
  const isLoggingOut = useRef(false);

  // Logout
  const logout = useCallback(
    async (message) => {
      if (isLoggingOut.current) return; // already logging out
      isLoggingOut.current = true;
      try {
        await api.post("/auth/logout"); // tells backend to invalidate refresh token
      } catch (err) {
        // ignored — we clear the local session regardless
      }
      setAccessToken(null);
      setUser(null);
      if (typeof message === "string") setSessionMessage(message);
      isLoggingOut.current = false;
      navigate("/", { replace: true });
    },
    [navigate],
  );

  //  Let axiosClient call logout when the session can't be refreshed
  useEffect(() => {
    registerForceLogout(logout);
  }, [logout]);

  // Login
  const login = useCallback(async (credentials) => {
    setSessionMessage(null);
    const response = await api.post("/auth/login", credentials);
    setAccessToken(response.data.accessToken);
    setUser(response.data.user);
    return response.data.user;
  }, []);

  // Update logged-in user (e.g. after editing profile)
  const updateUser = useCallback((changes) => {
    setUser((prev) => (prev ? { ...prev, ...changes } : null));
  }, []);

  // Restore session on page load / new tab
  useEffect(() => {
    const restoreSession = async () => {
      try {
        const response = await refreshSession();
        console.log("[AuthContext] Restored session:", response.data);
        setUser(response.data.user);
      } catch (err) {
        setAccessToken(null);
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    };
    restoreSession();
  }, []);

  // Auto logout after inactivity
  const handleIdleLogout = useCallback(() => {
    logout("You were logged out after an hour of inactivity.");
  }, [logout]);

  useIdleTimer(handleIdleLogout, Boolean(user));

  // Check if user has any of the given permissions
  const hasPermission = useCallback(
    (...perms) =>
      Boolean(user) && perms.some((p) => user.permissions?.includes(p)),
    [user],
  );

  // context value
  const clearSessionMessage = useCallback(() => setSessionMessage(null), []);

  const contextValue = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isLoading,
      login,
      logout,
      updateUser,
      hasPermission,
      sessionMessage,
      clearSessionMessage,
    }),
    [
      user,
      isLoading,
      login,
      logout,
      updateUser,
      hasPermission,
      sessionMessage,
      clearSessionMessage,
    ],
  );
  return (
    <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth() must be called inside an <AuthProvider>");
  }
  return context;
};
