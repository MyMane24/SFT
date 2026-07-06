import React, { useState, useEffect, useRef } from "react";
import "../styles/Auth.css";
import { FaGoogle, FaFacebookF, FaApple } from "react-icons/fa";
import PhoneInput from "react-phone-input-2";
import "react-phone-input-2/lib/style.css";
import { useNavigate, useLocation } from "react-router-dom";
import { LoginVisuals } from '../components/AuthVisuals';
import axiosClient from "../api/axiosClient"; 
import { toast } from "react-toastify";
import { linkRequirementToUser } from "../services/RequirementService";

const Login = () => {
  const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || "669919103535-jlfkjmn2fhnmbpgi7kcifjs7a9kg115p.apps.googleusercontent.com";
  const FACEBOOK_APP_ID = import.meta.env.VITE_FACEBOOK_APP_ID || "987623456713980";
  const FACEBOOK_API_VERSION = import.meta.env.VITE_FACEBOOK_API_VERSION || "v19.0";

  const [phone, setPhone] = useState("");
  const [countryData, setCountryData] = useState({ dialCode: "91", countryCode: "in" });
  const [password, setPassword] = useState("");
  const [currentUser, setCurrentUser] = useState(null); 
  const [showPassword, setShowPassword] = useState(false);
  const [attemptsLeft, setAttemptsLeft] = useState(3);
  
  const [showPasswordInput, setShowPasswordInput] = useState(false);
  const [isPasswordFocused, setIsPasswordFocused] = useState(false);
  const [animState, setAnimState] = useState('idle');
  const [showOtpModal, setShowOtpModal] = useState(false);
  const [otp, setOtp] = useState(new Array(6).fill(""));
  const [otpMode, setOtpMode] = useState("forgot");
  const [socialSignupToken, setSocialSignupToken] = useState("");
  const [socialProfile, setSocialProfile] = useState(null);
  const [socialPhone, setSocialPhone] = useState("");
  const [socialCountryData, setSocialCountryData] = useState({ dialCode: "91", countryCode: "in" });
  const [socialPhoneExists, setSocialPhoneExists] = useState(false);
  const [socialOtpSent, setSocialOtpSent] = useState(false);
  const [socialSubmitting, setSocialSubmitting] = useState(false);
  const [googleReady, setGoogleReady] = useState(false);
  const [facebookReady, setFacebookReady] = useState(false);
  const isLockedOut = showPasswordInput && attemptsLeft <= 0;
  const googleButtonRef = useRef(null);

  const navigate = useNavigate();
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const returnUrl = params.get("returnUrl") || "/";

  useEffect(() => {
    const phoneParam = params.get("phone");
    const cc = params.get("countryCode");
    const iso = params.get("iso");
    if (phoneParam) {
      setPhone(`${cc || ""}${phoneParam}`);
      if (cc && iso) setCountryData({ dialCode: cc, countryCode: iso });
    }
  }, [location.search]);

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return undefined;

    const existingScript = document.querySelector('script[src="https://accounts.google.com/gsi/client"]');
    if (existingScript && window.google?.accounts?.id) {
      setGoogleReady(true);
      return undefined;
    }

    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = () => setGoogleReady(true);
    document.body.appendChild(script);

    return () => {
      script.onload = null;
    };
  }, [GOOGLE_CLIENT_ID]);

  useEffect(() => {
    if (!FACEBOOK_APP_ID) return undefined;

    window.fbAsyncInit = () => {
      if (!window.FB) return;

      window.FB.init({
        appId: FACEBOOK_APP_ID,
        cookie: true,
        xfbml: false,
        version: FACEBOOK_API_VERSION,
      });
      setFacebookReady(true);
    };

    const existingScript = document.querySelector('script[src="https://connect.facebook.net/en_US/sdk.js"]');
    if (existingScript && window.FB) {
      window.fbAsyncInit?.();
      return undefined;
    }

    const script = document.createElement("script");
    script.src = "https://connect.facebook.net/en_US/sdk.js";
    script.async = true;
    script.defer = true;
    document.body.appendChild(script);

    return () => {
      script.onload = null;
    };
  }, [FACEBOOK_API_VERSION, FACEBOOK_APP_ID]);

  useEffect(() => {
    if (!googleReady || !GOOGLE_CLIENT_ID || !googleButtonRef.current || !window.google?.accounts?.id) {
      return;
    }

    googleButtonRef.current.innerHTML = "";
    window.google.accounts.id.initialize({
      client_id: GOOGLE_CLIENT_ID,
      callback: (response) => {
        if (!response?.credential) {
          toast.error("Google login did not return a token.");
          return;
        }

        handleSocialAuth("google", response.credential);
      },
    });

    window.google.accounts.id.renderButton(googleButtonRef.current, {
      type: "standard",
      theme: "outline",
      text: "continue_with",
      shape: "pill",
      width: 320,
      size: "large",
      logo_alignment: "left",
    });
  }, [GOOGLE_CLIENT_ID, googleReady]);

  const getFullPhoneNumber = () => (phone || "").replace(/\D/g, "");
  const getNationalNumber = () => {
    let n = getFullPhoneNumber();
    if (countryData?.dialCode && n.startsWith(countryData.dialCode)) n = n.slice(countryData.dialCode.length);
    return n;
  };

  const getSocialNationalNumber = () => {
    let n = (socialPhone || "").replace(/\D/g, "");
    if (socialCountryData?.dialCode && n.startsWith(socialCountryData.dialCode)) n = n.slice(socialCountryData.dialCode.length);
    return n;
  };

  const completeLogin = async (user, successMessage = "Welcome back to My Mane") => {
    if (user) {
      localStorage.setItem("currentUser", JSON.stringify(user));
    }
    const linkReqId = location.state?.linkRequirement || params.get("linkRequirement");
    if (linkReqId) {
      try {
        await linkRequirementToUser(Number(linkReqId));
        successMessage = "Requirement linked to your account!";
      } catch (e) {
        console.error("Failed to link requirement:", e);
      }
    }
    toast.success(successMessage);
    setAnimState("open");
    setTimeout(() => navigate(returnUrl), 1200);
  };

  const handleSocialAuth = async (provider, token) => {
    try {
      const res = await axiosClient.post(`/auth/social/${provider}`, { token });

      if (res.data?.user) {
        completeLogin(res.data.user, `Welcome to My Mane`);
        return;
      }

      if (res.data?.requiresPhone && res.data?.signupToken) {
        setOtpMode("social");
        setSocialSignupToken(res.data.signupToken);
        setSocialProfile(res.data.profile || null);
        setSocialPhone(phone || "");
        setSocialCountryData(countryData || { dialCode: "91", countryCode: "in" });
        setSocialPhoneExists(false);
        setSocialOtpSent(false);
        setOtp(new Array(6).fill(""));
        setShowOtpModal(true);
        return;
      }

      toast.error("Unable to complete social login.");
    } catch (err) {
      const message = err.response?.data?.message || `Failed to login with ${provider}.`;
      toast.error(message);
    }
  };

  const handlePhoneChange = (value, country) => {
    setPhone(value); setCountryData(country); setAnimState('typing');
    const timeout = setTimeout(() => setAnimState('idle'), 500);
    return () => clearTimeout(timeout);
  };

  const handleContinue = async (e) => {
    e.preventDefault();
    const nationalNumber = getNationalNumber();
    if (!nationalNumber || nationalNumber.length < 10) { toast.warn("Please enter a valid phone number"); return; }
    
    try {
      const res = await axiosClient.get(`/Users/exists?phone=${nationalNumber}`);
      
      if (res.data.exists) {
        setCurrentUser({ phone: nationalNumber, firstName: "User" }); 
        setAttemptsLeft(3);
        setPassword("");
        setShowPasswordInput(true); 
      } else {
        const cc = countryData?.dialCode || "91"; 
        const iso = countryData?.countryCode || "in";
        navigate(`/signup?phone=${encodeURIComponent(nationalNumber)}&countryCode=${cc}&iso=${iso}&returnUrl=${encodeURIComponent(returnUrl)}`);
      }
    } catch (err) {
      console.error(err);
      toast.error("Unable to verify number. Please check your connection."); 
    }
  };

  const handleChangeNumber = () => {
    setShowPasswordInput(false);
    setPassword("");
    setShowPassword(false);
    setIsPasswordFocused(false);
    setAttemptsLeft(3);
    setCurrentUser(null);
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    if (isLockedOut) {
      toast.info("Too many failed attempts. Use Forgot? to reset password or Change to use another number.");
      return;
    }

    const nationalNumber = getNationalNumber();

    try {
      const res = await axiosClient.post("/auth/login", {
        phone: nationalNumber,
        password: password
      });

      if (res.status === 200) {
        // --- FIX START: Save User Profile to LocalStorage ---
        // The backend returns { message: "...", user: { ... } }
        if (res.data.user) {
            localStorage.setItem("currentUser", JSON.stringify(res.data.user));
        }
        // --- FIX END ---

        toast.success("Welcome back to My Mane");
        setAnimState('open'); 
        setTimeout(() => navigate(returnUrl), 1500);
      }
    } catch (err) {
      console.error(err);
      const status = err.response?.status;

      if (status === 401) {
        const left = Math.max(attemptsLeft - 1, 0);
        setAttemptsLeft(left);
        if (left <= 0) {
          setPassword("");
          toast.error("Too many attempts. Password entry is disabled. Please use Forgot? to reset password.");
        } else {
          toast.warn(`Incorrect password. Attempts left: ${left}`);
        }
      } else {
        toast.error("Login failed. Please try again later.");
      }
    }
  };

  const sendOtp = async () => {
    const nationalPhone = getNationalNumber(); 
    if (!nationalPhone || nationalPhone.length < 10) { toast.warn("Invalid phone number"); return; }
    
    const otpPayload = { phone: nationalPhone, name: "User", flow: "forgot" };
    
    try {
      await axiosClient.post("/WhatsaAppOTP/send", otpPayload);
      
      setOtpMode("forgot");
      setShowOtpModal(true); 
      setOtp(new Array(6).fill("")); 
      setTimeout(() => document.getElementById("otp-0")?.focus(), 100);
    } catch (err) { 
      const msg = err.response?.data?.error || err.message;
      toast.error("Failed to send OTP: " + msg); 
    }
  };

  const sendSocialOtp = async () => {
    const nationalPhone = getSocialNationalNumber();
    if (!nationalPhone || nationalPhone.length < 10) {
      toast.warn("Enter a valid WhatsApp number to continue.");
      return;
    }

    setSocialSubmitting(true);
    try {
      const existsRes = await axiosClient.get(`/Users/exists?phone=${encodeURIComponent(nationalPhone)}`);
      setSocialPhoneExists(Boolean(existsRes.data?.exists));

      await axiosClient.post("/WhatsaAppOTP/send", {
        phone: nationalPhone,
        name: socialProfile?.firstname || "User",
        flow: "signup",
      });

      setSocialOtpSent(true);
      setOtp(new Array(6).fill(""));
      setTimeout(() => document.getElementById("otp-0")?.focus(), 100);
      toast.success("OTP sent to your WhatsApp number.");
    } catch (err) {
      const msg = err.response?.data?.error || err.message;
      toast.error(`Failed to send OTP: ${msg}`);
    } finally {
      setSocialSubmitting(false);
    }
  };

  const verifyOtpAndNavigate = async () => {
    const enteredOtp = otp.join("");
    if (!enteredOtp || enteredOtp.length !== 6) { toast.warn("Please enter the 6-digit OTP."); return; }
    
    const nationalPhone = getNationalNumber(); 
    const otpPayload = { phone: nationalPhone, otp: enteredOtp, flow: "forgot" };
    
    try {
      const res = await axiosClient.post("/WhatsaAppOTP/verify", otpPayload);
      
      if (res.data.verified) {
        setShowOtpModal(false);
        navigate(`/password-setup?phone=${encodeURIComponent(nationalPhone)}&returnUrl=${encodeURIComponent(returnUrl)}`);
      } else {
        toast.error(res.data.message || "Invalid OTP");
      }
    } catch (err) { 
      toast.error("OTP verification failed"); 
    }
  };

  const verifySocialOtp = async () => {
    const enteredOtp = otp.join("");
    const nationalPhone = getSocialNationalNumber();

    if (!nationalPhone || nationalPhone.length < 10) {
      toast.warn("Enter a valid WhatsApp number to continue.");
      return;
    }

    if (!enteredOtp || enteredOtp.length !== 6) {
      toast.warn("Please enter the 6-digit OTP.");
      return;
    }

    setSocialSubmitting(true);
    try {
      const res = await axiosClient.post("/auth/social/complete-phone", {
        signupToken: socialSignupToken,
        phone: nationalPhone,
        otp: enteredOtp,
      });

      setShowOtpModal(false);
      completeLogin(res.data?.user, res.data?.message || "Signup successful. Welcome!");
    } catch (err) {
      const message = err.response?.data?.message || "OTP verification failed";
      toast.error(message);
    } finally {
      setSocialSubmitting(false);
    }
  };

  const handleFacebookLogin = () => {
    if (!FACEBOOK_APP_ID) {
      toast.error("Facebook login is not configured.");
      return;
    }

    if (!facebookReady || !window.FB) {
      toast.error("Facebook SDK is still loading. Please try again.");
      return;
    }

    window.FB.login(
      (response) => {
        const accessToken = response?.authResponse?.accessToken;
        if (!accessToken) {
          toast.info("Facebook login was cancelled.");
          return;
        }

        handleSocialAuth("facebook", accessToken);
      },
      { scope: "public_profile,email" }
    );
  };

  const closeOtpModal = () => {
    setShowOtpModal(false);
    setOtp(new Array(6).fill(""));
    setSocialPhoneExists(false);
    if (otpMode === "social") {
      setSocialOtpSent(false);
      setSocialSubmitting(false);
    }
  };

  const handleOtpChange = (value, index) => {
    if (isNaN(value)) return;
    const newOtp = [...otp]; newOtp[index] = value; setOtp(newOtp);
    if (value && index < otp.length - 1) document.getElementById(`otp-${index + 1}`).focus();
  };

  const handleOtpKeyDown = (e, index) => {
    if (e.key !== "Backspace") return;
    if (otp[index] || index === 0) return;

    e.preventDefault();
    const newOtp = [...otp];
    newOtp[index - 1] = "";
    setOtp(newOtp);
    document.getElementById(`otp-${index - 1}`)?.focus();
  };

  return (
    <div className="auth-page-wrapper">
      <div className="auth-visual-side">
        <LoginVisuals
          animState={animState}
          isPasswordMode={showPasswordInput}
          isPasswordFocused={isPasswordFocused}
          isShowPassword={showPassword}
        />
      </div>

      <div className="auth-form-side">
        <div className="auth-container">
          <div className="auth-header">
            <h2 className="auth-title">{showPasswordInput ? "Welcome Back" : "Login or Signup"}</h2>
          </div>

          <form className="auth-form" onSubmit={showPasswordInput ? handleLogin : handleContinue}>
             <div className="auth-scrollable">
              {!showPasswordInput ? (
                <div className="fade-in-up">
                  <div className="input-container">
                    <PhoneInput 
                      country="in" 
                      value={phone} 
                      onChange={handlePhoneChange} 
                      countryCodeEditable={false} 
                      inputProps={{
                        name: 'phone',
                        id: 'login-phone-input',
                        required: true,
                        autoFocus: true
                      }}
                      inputStyle={{ width: "100%", height: "54px", borderRadius: "12px", fontSize: "16px" }} 
                      buttonStyle={{ borderRadius: "12px 0 0 12px", background: "transparent", border: "none", borderRight: "1px solid #e2e8f0" }} 
                    />
                    <label style={{ marginLeft: "4px" }}>WhatsApp Number</label>
                  </div>
                  {/* ... social login buttons ... */}
                   <div className="separator"><span>or continue with</span></div>
                  <div className="social-login">
                    <div className="google-button-shell">
                      {!GOOGLE_CLIENT_ID ? (
                        <button type="button" className="social-fallback-btn" onClick={() => toast.error("Google login is not configured.")}>
                          <FaGoogle color="#DB4437"/> Google
                        </button>
                      ) : (
                        <div ref={googleButtonRef} className="google-button-slot" />
                      )}
                    </div>
                    <button type="button" onClick={handleFacebookLogin} disabled={!FACEBOOK_APP_ID || !facebookReady}>
                      <FaFacebookF color="#4267B2"/> Facebook
                    </button>
                  </div>
                </div>
              ) : (
                <div className="fade-in-up">
                  <div className={`user-preview ${isLockedOut ? "lockout-dim" : ""}`}>
                      <span>{phone}</span>
                      <button type="button" className="link-btn" onClick={handleChangeNumber}>Change</button>
                  </div>
                  <div className={`name-fields-container ${isLockedOut ? "lockout-dim" : ""}`}>
                      <div className="floating-input">
                        {/* FIX 2: Add Name, ID, and AutoComplete */}
                        <input 
                          type={showPassword ? "text" : "password"} 
                          name="password"
                          id="login-password-input"
                          autoComplete="current-password"
                          value={password} 
                          onChange={(e) => setPassword(e.target.value)} 
                          onFocus={() => setIsPasswordFocused(true)} 
                          onBlur={() => setIsPasswordFocused(false)} 
                          placeholder=" " 
                          autoFocus
                          disabled={isLockedOut}
                        />
                        <label>Password</label>
                      </div>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <label className="show-password">
                        <input 
                            type="checkbox" 
                            id="show-password-checkbox"
                            checked={showPassword} 
                            onChange={() => setShowPassword(!showPassword)}
                            disabled={isLockedOut}
                        /> 
                        Show
                    </label>
                    <button type="button" className="forgot-password-link" style={{ width: 'auto', marginTop: '8px', fontWeight: isLockedOut ? 700 : 500 }} onClick={sendOtp}>Forgot?</button>
                  </div>
                  {isLockedOut && (
                    <p style={{ marginTop: "10px", color: "#b91c1c", fontSize: "14px" }}>
                      Password is disabled after 3 failed attempts. Use Forgot? to reset your password, or Change to try a different number.
                    </p>
                  )}
                </div>
              )}
            </div>

            <div className="auth-footer">
               <button
                 type={showPasswordInput && isLockedOut ? "button" : "submit"}
                 className="continue-btn"
                 onClick={showPasswordInput && isLockedOut ? sendOtp : undefined}
               >
                 {showPasswordInput ? (isLockedOut ? "Use Forgot Password" : "Login") : "Continue"}
               </button>
            </div>
          </form>
        </div>
      </div>
      
      {showOtpModal && (
        <div className="otp-overlay">
          <div className="otp-modal">
            <button className="close-btn" onClick={closeOtpModal}>&times;</button>
            {otpMode === "forgot" ? (
              <>
                <h3>Verify Identity</h3>
                <p>Enter the code sent to your WhatsApp.</p>
                <div className="otp-inputs">
                  {otp.map((d, i) => (
                    <input key={i} id={`otp-${i}`} maxLength={1} value={d} onChange={(e) => handleOtpChange(e.target.value, i)} onKeyDown={(e) => handleOtpKeyDown(e, i)} />
                  ))}
                </div>
                <button onClick={verifyOtpAndNavigate} className="continue-btn">Verify & Reset</button>
                <button className="link-btn" style={{ marginTop: '1rem', display: 'block', width: '100%' }} onClick={sendOtp}>Resend Code</button>
              </>
            ) : (
              <>
                <h3>{socialPhoneExists ? "Verify Existing Account" : "Complete Signup"}</h3>
                <p>
                  {socialPhoneExists
                    ? "We found an existing account. Verify phone to continue."
                    : `${socialProfile?.provider ? `Finish your ${socialProfile.provider} login` : "Finish your social login"} by verifying your WhatsApp number.`}
                </p>
                <div className="social-otp-phone">
                  <PhoneInput
                    country={socialCountryData?.countryCode || "in"}
                    value={socialPhone}
                    onChange={(value, country) => {
                      setSocialPhone(value);
                      setSocialCountryData(country);
                      setSocialPhoneExists(false);
                    }}
                    countryCodeEditable={false}
                    inputProps={{
                      name: "socialPhone",
                      id: "social-phone-input",
                      required: true,
                    }}
                    inputStyle={{ width: "100%", height: "54px", borderRadius: "12px", fontSize: "16px" }}
                    buttonStyle={{ borderRadius: "12px 0 0 12px", background: "transparent", border: "none", borderRight: "1px solid #e2e8f0" }}
                  />
                </div>
                {socialOtpSent && (
                  <div className="otp-inputs">
                    {otp.map((d, i) => (
                      <input key={i} id={`otp-${i}`} maxLength={1} value={d} onChange={(e) => handleOtpChange(e.target.value, i)} onKeyDown={(e) => handleOtpKeyDown(e, i)} />
                    ))}
                  </div>
                )}
                {!socialOtpSent ? (
                  <button onClick={sendSocialOtp} className="continue-btn" disabled={socialSubmitting}>
                    {socialSubmitting ? "Sending..." : "Send OTP"}
                  </button>
                ) : (
                  <>
                    <button onClick={verifySocialOtp} className="continue-btn" disabled={socialSubmitting}>
                      {socialSubmitting ? "Verifying..." : "Verify & Continue"}
                    </button>
                    <button className="link-btn" style={{ marginTop: '1rem', display: 'block', width: '100%' }} onClick={sendSocialOtp}>
                      Resend Code
                    </button>
                  </>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
export default Login;
