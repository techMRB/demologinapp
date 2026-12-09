import Dashboard from "../components/dashboard/Dashboard";
import UserList from "../components/users/UserList";
import UserProfile from "../components/users/UserProfile";
import Settings from "../components/settings/Settings";
import Login from "../components/loginForm/login";
import AccessError from "../errors/AccessError";
import PermissionList from "../components/permissions/PermissionList";
import RoleList from "../components/roles/RoleList";

export const publicRoutes = [
  { path: "/", element: <Login /> },
  { path: "/unauthorized", element: <AccessError /> },
  { path: "*", element: <AccessError type={404} /> },
];

export const protectedRoutes = [
  { path: "/dashboard",              element: <Dashboard /> },
  { path: "/users",                  element: <UserList />,       permissions: ["user:read"] },
  { path: "/users/:userId/profile",  element: <UserProfile />,    permissions: ["user:read"] },
  { path: "/roles",                  element: <RoleList />,       permissions: ["role:read"] },
  { path: "/permissions",            element: <PermissionList />, permissions: ["permission:read"] },
  { path: "/settings",               element: <Settings /> },
];
