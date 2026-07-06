import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { FaEye, FaEyeSlash } from "react-icons/fa";
import { toast } from "react-toastify";
import "../../styles/AdminLogin.css";

const AdminLogin = () => {
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const returnTo = location.state?.from?.pathname || "/admindashboard";
  useEffect(() => {
    const cached = localStorage.getItem("adminUser");
    if (cached) {
      navigate(returnTo, { replace: true });
    }
  }, [navigate, returnTo]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const normalizedPhone = (phone || "").replace(/\D/g, "");
    if (!normalizedPhone || !password) {
      toast.warn("Enter phone and password.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/public/auth/admin/login", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mobileNumber: normalizedPhone, password })
      });
      if (!res.ok) {
        const msg = (await res.json().catch(() => ({}))).message;
        toast.error(msg || "Invalid credentials.");
        setLoading(false);
        return;
      }
      const data = await res.json();
      if (data.user) {
        localStorage.setItem("adminUser", JSON.stringify(data.user));
        if (data.accessToken) localStorage.setItem("adminToken", data.accessToken);
      }
      navigate(returnTo, { replace: true });
    } catch {
      toast.error("Login failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-login-page">
      <div className="admin-login-card">
        <div className="admin-login-header">
          <h1>Admin Login</h1>
          <p>Sign in to manage the dashboard.</p>
        </div>

        <form className="admin-login-form" onSubmit={handleSubmit}>
          <label>
            Phone
            <input
              type="tel"
              placeholder="Enter phone number"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </label>

          <label>
            Password
            <div className="admin-password-field">
              <input
                type={showPassword ? "text" : "password"}
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                className="admin-password-toggle"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <FaEyeSlash /> : <FaEye />}
              </button>
            </div>
          </label>
          <button type="submit" className="admin-login-submit" disabled={loading}>
            {loading ? "Signing in..." : "Login"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default AdminLogin;
