import React from "react";
import { Navigate, useLocation } from "react-router-dom";

const AdminRoute = ({ children }) => {
  const location = useLocation();
  const hasAdminSession =
    typeof window !== "undefined" && !!localStorage.getItem("adminUser");

  if (!hasAdminSession) {
    return <Navigate to="/admin/login" replace state={{ from: location }} />;
  }

  return children;
};

export default AdminRoute;
