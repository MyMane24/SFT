import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import "../styles/Auth.css";
// import "../styles/AuthLayout.css"; // Ensure this import is present (optional if Auth.css covers it)
import { DoorUnlock } from '../components/AuthVisuals';
import axiosClient from "../api/axiosClient";
import { toast } from "react-toastify";

const PasswordSetup = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const params = new URLSearchParams(location.search);
  const phone = params.get("phone");
  const returnUrl = params.get("returnUrl") || "/";
  const requireCurrent = params.get("requireCurrent") === "1";

  const [user, setUser] = useState(null);
  const [currentPassword, setCurrentPassword] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // --- Password Validation State ---
  const [isPasswordFocused, setIsPasswordFocused] = useState(false);
  const [passwordErrors, setPasswordErrors] = useState({
    length: true,
    uppercase: true,
    lowercase: true,
    number: true,
    specialChar: true,
  });

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const res = await fetch("/api/Users");
        const users = await res.json();
        const u = users.find((x) => x.phone === phone);
        if (u) setUser(u);
        else toast.error("User not found for provided phone");
      } catch (err) {
        console.error(err);
        toast.error("Server error fetching user");
      }
    };
    if (phone) fetchUser();
  }, [phone]);

  // --- Validation Logic ---
  const validatePasswordRules = (pwd) => {
    setPasswordErrors({
      length: pwd.length < 8,
      uppercase: !/[A-Z]/.test(pwd),
      lowercase: !/[a-z]/.test(pwd),
      number: !/[0-9]/.test(pwd),
      specialChar: !/[!@#$%^&*(),.?":{}|<>]/.test(pwd),
    });
  };

  const handlePasswordChange = (e) => {
    const val = e.target.value;
    setPassword(val);
    validatePasswordRules(val);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) return;

    if (requireCurrent) {
      if (!currentPassword) {
        toast.warn("Please enter your current password.");
        return;
      }
      if (currentPassword === password) {
        toast.warn("Password matches your current password. Keep it different.");
        return;
      }
      try {
        await axiosClient.post("/auth/login", { phone, password: currentPassword });
      } catch (err) {
        const status = err.response?.status;
        if (status === 401) {
          toast.error("Current password is incorrect.");
          return;
        }
        toast.error("Unable to verify current password.");
        return;
      }
    }

    // Check if password meets all rules
    const hasErrors = Object.values(passwordErrors).some((err) => err);
    if (hasErrors) {
        toast.warn("Password does not meet the requirements.");
        return;
    }

    if (!password || password !== confirm) {
      toast.warn("Passwords do not match.");
      return;
    }

    const updated = { ...user, password_Hash: password };
    try {
      const res = await fetch(`/api/Users/${user.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updated),
      });
      if (res.ok) {
        toast.success("Password updated successfully.");
        navigate(returnUrl);
      } else {
        toast.error("Failed to update password.");
      }
    } catch (err) {
      console.error(err);
      toast.error("Server error updating password.");
    }
  };

  return (
    <div className="auth-page-wrapper">
      {/* 1. LEFT SIDE: Form */}
      <div className="auth-form-side">
        <div className="auth-container">
          <div className="auth-header">
             <button className="back-btn" onClick={() => navigate(-1)}>
               &lt;
             </button>
             <h2 className="auth-title">Set New Password</h2>
          </div>
          
          <form className="auth-form" onSubmit={handleSubmit}>
            {/* Scrollable Content Area */}
            <div className="auth-scrollable">
                <div className="name-fields-container">
                {requireCurrent && (
                  <div className="floating-input">
                      <input 
                      type={showPassword ? "text" : "password"} 
                      placeholder=" " 
                      value={currentPassword} 
                      onChange={(e) => setCurrentPassword(e.target.value)} 
                      required 
                      />
                      <label>Current Password <span className="required">*</span></label>
                  </div>
                )}
                <div className="floating-input">
                    <input 
                    type={showPassword ? "text" : "password"} 
                    placeholder=" " 
                    value={password} 
                    onChange={handlePasswordChange} 
                    onFocus={() => setIsPasswordFocused(true)}
                    onBlur={() => setTimeout(() => setIsPasswordFocused(false), 150)}
                    required 
                    />
                    <label>New Password <span className="required">*</span></label>
                </div>
                <div className="floating-input">
                    <input 
                    type={showPassword ? "text" : "password"} 
                    placeholder=" " 
                    value={confirm} 
                    onChange={(e) => setConfirm(e.target.value)} 
                    required 
                    />
                    <label>Confirm Password <span className="required">*</span></label>
                </div>
                </div>

                <label className="show-password">
                <input
                    type="checkbox"
                    checked={showPassword}
                    onChange={() => setShowPassword(!showPassword)}
                /> Show Password
                </label>

                {/* Password Rules Display */}
                {(isPasswordFocused || (password && Object.values(passwordErrors).some(Boolean))) && (
                <ul className="password-rules">
                    <li className={!passwordErrors.length ? "valid" : "invalid"}>
                        { !passwordErrors.length ? '✔' : '○' } 8+ chars
                    </li>
                    <li className={!passwordErrors.uppercase ? "valid" : "invalid"}>
                        { !passwordErrors.uppercase ? '✔' : '○' } Uppercase
                    </li>
                    <li className={!passwordErrors.lowercase ? "valid" : "invalid"}>
                        { !passwordErrors.lowercase ? '✔' : '○' } Lowercase
                    </li>
                    <li className={!passwordErrors.number ? "valid" : "invalid"}>
                        { !passwordErrors.number ? '✔' : '○' } Number
                    </li>
                    <li className={!passwordErrors.specialChar ? "valid" : "invalid"}>
                        { !passwordErrors.specialChar ? '✔' : '○' } Symbol
                    </li>
                </ul>
                )}
            </div>

            {/* Footer Button */}
            <div className="auth-footer">
                <button type="submit" className="continue-btn">Set Password</button>
            </div>
          </form>
        </div>
      </div>

      {/* 2. RIGHT SIDE: Visuals */}
      <div className="auth-visual-side">
        {/* Uses the 'setup' state for specific text and visuals */}
        <DoorUnlock animState="setup" isShowPassword={showPassword} />
      </div>
    </div>
  );
};

export default PasswordSetup;
