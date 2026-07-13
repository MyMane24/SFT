import React, { useEffect, useState, useRef } from "react";
import "../styles/Auth.css"; 
import PhoneInput from "react-phone-input-2";
import "react-phone-input-2/lib/style.css";
import { useNavigate, useLocation } from "react-router-dom";
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import dayjs from 'dayjs';
import { toast } from "react-toastify";
import { HouseBuilder } from '../components/AuthVisuals';

const Signup = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  
  const prefillPhone = params.get("phone") || "";
  const prefillCountryCode = params.get("countryCode") || "91";
  const prefillIso = params.get("iso") || "in";
  const returnUrl = params.get("returnUrl") || "/";
  
  const [showExistingUserPopup, setShowExistingUserPopup] = useState(false);
  const [existingUserPhone, setExistingUserPhone] = useState(null);
  const [existingUserCountry, setExistingUserCountry] = useState(null);
  const [phoneAlreadyExists, setPhoneAlreadyExists] = useState(false);
  const debounceRef = useRef(null);

  const [formData, setFormData] = useState({
    firstName: "", lastName: "", birthday: null, email: "",
    phone: "", password: "", role: 2, status: 1, countryCode: "91", isoCode: "in",
  });

  const [showOtpModal, setShowOtpModal] = useState(false);
  const [otp, setOtp] = useState(new Array(6).fill(""));
  const [isPasswordFocused, setIsPasswordFocused] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [birthDateError, setBirthDateError] = useState("");
  const [phoneError, setPhoneError] = useState("");
  const [firstNameError, setFirstNameError] = useState("");
  const [lastNameError, setLastNameError] = useState("");
  const [termsError, setTermsError] = useState("");
  const [otpError, setOtpError] = useState("");
  const [passwordErrorMsg, setPasswordErrorMsg] = useState("");
  const [passwordErrors, setPasswordErrors] = useState({
    length: true, uppercase: true, lowercase: true, number: true, specialChar: true,
  });
  const maxBirthDate = dayjs().subtract(18, "year");

  const calculateProgress = () => {
    let step = 0;
    if (formData.firstName.trim().length > 0) {
      step = 1;
      if (formData.lastName.trim().length > 0) {
        step = 2;
        if (formData.birthday) {
          step = 3;
          if (formData.phone && formData.phone.length > 8) {
            step = 4;
            if (formData.password && formData.password.length >= 8) {
              step = 5;
              if (agreed) step = 6;
            }
          }
        }
      }
    }
    return step;
  };
  const currentProgress = calculateProgress();

  const validatePasswordRules = (password) => {
    setPasswordErrors({
      length: password.length < 8,
      uppercase: !/[A-Z]/.test(password),
      lowercase: !/[a-z]/.test(password),
      number: !/[0-9]/.test(password),
      specialChar: !/[!@#$%^&*(),.?":{}|<>]/.test(password),
    });
  };

  useEffect(() => {
    if (prefillPhone || prefillCountryCode || prefillIso) {
      const combined = prefillPhone ? `${prefillCountryCode}${prefillPhone}` : "";
      setFormData((p) => ({ ...p, phone: combined, countryCode: prefillCountryCode, isoCode: prefillIso }));
    }
  }, [prefillPhone, prefillCountryCode, prefillIso]);

  const handleOtpChange = (value, index) => {
    if (isNaN(value)) return;
    const newOtp = [...otp]; newOtp[index] = value; setOtp(newOtp);
    if (otpError) setOtpError("");
    if (value && index < otp.length - 1) document.getElementById(`otp-${index + 1}`)?.focus();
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

  const checkPhoneExists = async (nationalNumber) => {
    try {
      const res = await fetch(`/api/Users/exists?phone=${nationalNumber}`);
      if (res.ok) { const data = await res.json(); return data.exists === true; }
      const all = await fetch("/api/Users"); const users = await all.json();
      return users.some((u) => (u.phone || "").replace(/\D/g, "") === nationalNumber);
    } catch (e) { return false; }
  };

  const debounceCheckPhone = (nationalNumber, country) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      const exists = await checkPhoneExists(nationalNumber);
      if (exists) {
        setExistingUserPhone(nationalNumber);
        setExistingUserCountry(country);
        setPhoneAlreadyExists(true);
      } else setPhoneAlreadyExists(false);
    }, 500); 
  };

  const sendSignupOtp = async (phone) => {
    const digitsOnly = (typeof phone === "string" && phone ? phone : formData.phone || "").replace(/\D/g, "");
    const countryCode = formData.countryCode || "91";
    const phoneToSend = digitsOnly.startsWith(countryCode) ? digitsOnly.substring(countryCode.length) : digitsOnly;
    const otpPayload = { phone: phoneToSend, name: formData.firstName || "User" };

    try {
      const res = await fetch("/api/WhatsaAppOTP/send", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(otpPayload),
      });
      if (res.ok) {
        setOtp(new Array(6).fill(""));
        setOtpError("");
        setShowOtpModal(true);
      } else {
        const errorData = await res.json().catch(() => ({}));
        toast.error("Failed to send OTP: " + (errorData.error || res.statusText));
      }
    } catch (err) { toast.error("Server error while sending OTP"); }
  };

  const verifySignupOtpAndCreate = async () => {
    const enteredOtp = otp.join("");
    if (!enteredOtp || enteredOtp.length !== 6) {
      setOtpError("Please enter the 6-digit OTP.");
      setShowOtpModal(true);
      setTimeout(() => document.getElementById('otp-0')?.focus(), 50);
      return;
    }
    setOtpError("");
    try {
      const digitsOnly = (formData.phone || "").replace(/\D/g, "");
      const countryCode = formData.countryCode || "91";
      const phoneToSend = digitsOnly.startsWith(countryCode) ? digitsOnly.substring(countryCode.length) : digitsOnly;
      const otpPayload = { phone: phoneToSend, otp: enteredOtp, flow: "signup" };
      const res = await fetch("/api/WhatsaAppOTP/verify", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(otpPayload),
      });
      const data = await res.json();
      if (res.ok && data.verified) {
        if (data.userExists) {
          setShowOtpModal(false);
          setExistingUserPhone(phoneToSend);
          setExistingUserCountry({ dialCode: formData.countryCode, countryCode: formData.isoCode });
          setShowExistingUserPopup(true);
          toast.info("User already exists. Please login.");
          return;
        }
        const userPayload = {
          firstName: formData.firstName, lastName: formData.lastName,
          birth_Date: formData.birthday ? dayjs(formData.birthday).format("YYYY-MM-DD") : null,
          email: formData.email || null, phone: phoneToSend, password_Hash: formData.password,
          role: formData.role, status: 1, is_Verified: true
        };
        const create = await fetch("/api/Users", {
          method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(userPayload),
        });
        if (create.ok) {
          const createdUser = await create.json().catch(() => null);
          if (createdUser) localStorage.setItem("currentUser", JSON.stringify(createdUser));
          setShowOtpModal(false);
          toast.success("Signup successful. Welcome!");
          setTimeout(() => navigate(returnUrl), 400);
        } else toast.error("Signup failed");
      } else toast.error(data.message || "Invalid OTP");
    } catch (err) { toast.error("OTP verification failed"); }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (name === "password") validatePasswordRules(value);
    if (name === "firstName" && value.trim()) setFirstNameError("");
    if (name === "lastName" && value.trim()) setLastNameError("");
    if (name === "password" && passwordErrorMsg) setPasswordErrorMsg("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.firstName || !formData.firstName.trim()) {
      setFirstNameError("First name is required");
      setTimeout(() => document.getElementById('firstName')?.focus(), 50);
      return;
    }
    if (!formData.lastName || !formData.lastName.trim()) {
      setLastNameError("Last name is required");
      setTimeout(() => document.getElementById('lastName')?.focus(), 50);
      return;
    }
    if (!formData.birthday) {
      setBirthDateError("Birthdate is required");
      setTimeout(() => document.getElementById('birthdate')?.focus(), 50);
      return;
    }
    if (dayjs(formData.birthday).isAfter(maxBirthDate, "day")) {
      setBirthDateError("You must be at least 18 years old to register.");
      setTimeout(() => document.getElementById('birthdate')?.focus(), 50);
      return;
    }
    setBirthDateError("");
    if (!formData.phone) {
      setPhoneError("Phone number is required");
      setTimeout(() => document.getElementById('signup-phone')?.focus(), 50);
      return;
    }
    const digits = (formData.phone || "").replace(/\D/g, "");
    const countryCode = formData.countryCode || "91";
    const nationalNumber = digits.replace(new RegExp(`^${countryCode}`), "");
    setPhoneError("");
    // phone format checks
    if (countryCode === "91") {
      if (!nationalNumber || nationalNumber.length !== 10) {
        setPhoneError("Please enter a valid 10-digit phone number");
        setTimeout(() => document.getElementById('signup-phone')?.focus(), 50);
        return;
      }
    } else {
      if (!nationalNumber || nationalNumber.length < 8) {
        setPhoneError("Please enter a valid phone number");
        setTimeout(() => document.getElementById('signup-phone')?.focus(), 50);
        return;
      }
    }
    const exists = await checkPhoneExists(nationalNumber);
    if (exists) {
      setExistingUserPhone(nationalNumber);
      setExistingUserCountry({ dialCode: formData.countryCode, countryCode: formData.isoCode });
      setShowExistingUserPopup(true);
      return;
    }
    if (!agreed) {
      setTermsError("You must agree to the Terms to continue.");
      setTimeout(() => document.getElementById('terms-agreement')?.focus(), 50);
      return;
    }
    // password strength check
    const anyPasswordIssue = Object.values(passwordErrors).some(Boolean);
    if (anyPasswordIssue) {
      setPasswordErrorMsg("Please fix password requirements before continuing.");
      setTimeout(() => document.getElementById('signup-password')?.focus(), 50);
      return;
    }
    setTermsError("");
    await sendSignupOtp(nationalNumber);
  };

 return (
    <div className="auth-page-wrapper">
      <div className="auth-visual-side">
        <HouseBuilder progress={currentProgress} />
      </div>

      <div className="auth-form-side">
        <div className="auth-container">
          <div className="auth-header">
            <button className="back-btn" onClick={() => navigate(-1)}>&lt;</button>
            <h2 className="auth-title">Create Account</h2>
          </div>
          
          <form className="auth-form" onSubmit={handleSubmit}>
            <div className="auth-scrollable">
              <div className="name-fields-container">
                <div className="floating-input">
                  {/* FIX 1: Add ID */}
                  <input type="text" id="firstName" name="firstName" placeholder=" " value={formData.firstName} onChange={handleChange} required />
                  <label htmlFor="firstName">First Name <span className="required">*</span></label>
                  {firstNameError && <div style={{ color: 'red', fontSize: '0.85rem', marginTop: '6px' }}>{firstNameError}</div>}
                </div>
                <div className="floating-input">
                  {/* FIX 2: Add ID */}
                  <input type="text" id="lastName" name="lastName" placeholder=" " value={formData.lastName} onChange={handleChange} required />
                  <label htmlFor="lastName">Last Name <span className="required">*</span></label>
                  {lastNameError && <div style={{ color: 'red', fontSize: '0.85rem', marginTop: '6px' }}>{lastNameError}</div>}
                </div>
              </div>
              
              <div className="input-container" style={{ marginTop: '0.5rem' }}>
                <LocalizationProvider dateAdapter={AdapterDayjs}>
                  {/* DatePicker usually handles IDs internally, but you can pass slotProps if needed */}
                  <DatePicker
                    label="Birthdate"
                    value={formData.birthday ? dayjs(formData.birthday) : null}
                    onChange={(val) => {
                      const selectedDate = val && dayjs(val).isValid() ? val.toDate() : null;
                      setFormData(prev => ({ ...prev, birthday: selectedDate }));
                      setBirthDateError("");
                    }}
                    maxDate={maxBirthDate}
                    format="DD/MM/YYYY"
                    slotProps={{
                      textField: {
                        fullWidth: true,
                        id: 'birthdate',
                        error: !!birthDateError,
                        helperText: birthDateError,
                        sx: { '& .MuiOutlinedInput-root': { borderRadius: '12px', height: '56px' } }
                      }
                    }}
                  />
                </LocalizationProvider>
              </div>

              <div className="input-container">
                {/* FIX 3: Add inputProps for autofill */}
                <PhoneInput
                  country={formData.isoCode || "in"}
                  value={formData.phone}
                  onChange={(phone, country) => {
                    setFormData((prev) => ({ ...prev, phone, countryCode: country.dialCode, isoCode: country.countryCode }));
                    setPhoneError("");
                    const digits = phone.replace(/\D/g, "");
                    const nationalNumber = digits.replace(new RegExp(`^${country.dialCode}`), "");
                    if (nationalNumber && nationalNumber !== prefillPhone) debounceCheckPhone(nationalNumber, country);
                  }}
                  onBlur={() => {
                    const phoneVal = formData.phone || "";
                    const digits = phoneVal.replace(/\D/g, "");
                    const countryCodeNow = formData.countryCode || "91";
                    const nationalNumberNow = digits.replace(new RegExp(`^${countryCodeNow}`), "");
                    if (!phoneVal || digits.length === 0) {
                      setPhoneError("Phone number is required");
                      setTimeout(() => document.getElementById('signup-phone')?.focus(), 50);
                    } else if (countryCodeNow === "91" && nationalNumberNow.length !== 10) {
                      setPhoneError("Please enter a valid 10-digit phone number");
                      setTimeout(() => document.getElementById('signup-phone')?.focus(), 50);
                    } else if (nationalNumberNow.length < 8) {
                      setPhoneError("Please enter a valid phone number");
                      setTimeout(() => document.getElementById('signup-phone')?.focus(), 50);
                    } else setPhoneError("");
                  }}
                  countryCodeEditable={false}
                  inputProps={{
                    name: 'phone',
                    id: 'signup-phone',
                    required: true
                  }}
                  inputStyle={{ width: "100%", height: "56px", borderRadius: "12px", fontSize: "16px" }}
                  buttonStyle={{ borderRadius: "12px 0 0 12px", background: "transparent", border: "none", borderRight: "1px solid #e2e8f0" }}
                />
                <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '4px' }}>
                  WhatsApp Number {phoneAlreadyExists && <span style={{color:'red', fontWeight: 'bold'}}>(Already Registered)</span>}
                </div>
                {phoneError && (
                  <div style={{ color: 'red', fontSize: '0.85rem', marginTop: '6px' }}>{phoneError}</div>
                )}
              </div>

              <div className="name-fields-container">
                <div className="floating-input">
                  {/* FIX 4: Add ID and AutoComplete */}
                  <input
                    type={showPassword ? "text" : "password"} 
                    name="password" 
                    id="signup-password"
                    autoComplete="new-password"
                    placeholder=" " required
                    value={formData.password} onChange={handleChange}
                    onFocus={() => setIsPasswordFocused(true)}
                    onBlur={() => setTimeout(() => setIsPasswordFocused(false), 150)}
                  />
                  <label htmlFor="signup-password">Password <span className="required">*</span></label>
                  {passwordErrorMsg && <div style={{ color: 'red', fontSize: '0.85rem', marginTop: '6px' }}>{passwordErrorMsg}</div>}
                </div>
              </div>
              <label className="show-password">
                <input type="checkbox" id="show-signup-password" checked={showPassword} onChange={() => setShowPassword(!showPassword)} /> Show Password
              </label>

              {/* ... password rules (keep same) ... */}
              {(isPasswordFocused || formData.password) && (
                <ul className="password-rules">
                  <li className={!passwordErrors.length ? "valid" : "invalid"}><span>{passwordErrors.length ? '○' : '✔'}</span> 8+ chars</li>
                  <li className={!passwordErrors.uppercase ? "valid" : "invalid"}><span>{passwordErrors.uppercase ? '○' : '✔'}</span> Uppercase</li>
                  <li className={!passwordErrors.lowercase ? "valid" : "invalid"}><span>{passwordErrors.lowercase ? '○' : '✔'}</span> Lowercase</li>
                  <li className={!passwordErrors.number ? "valid" : "invalid"}><span>{passwordErrors.number ? '○' : '✔'}</span> Number</li>
                  <li className={!passwordErrors.specialChar ? "valid" : "invalid"}><span>{passwordErrors.specialChar ? '○' : '✔'}</span> Symbol</li>
                </ul>
              )}
            </div>

            <div className="auth-footer">
               <div className="agreement" style={{ display: 'flex', gap: '10px', marginBottom: '10px' }}>
                {/* FIX 5: Add ID */}
                  <input type="checkbox" id="terms-agreement" checked={agreed} onChange={(e) => { setAgreed(e.target.checked); if (e.target.checked) setTermsError(""); }} style={{ width:'20px', height:'20px', marginTop: '0' }}/>
                <span style={{ fontSize: '0.85rem', color: '#64748b', lineHeight: '1.4' }}>
                  By continuing, I agree to MyMane’s <a href="#">Terms of Service</a> and <a href="#">Privacy Policy</a>.
                </span>
              </div>
              {termsError && (
                <div style={{ color: 'red', fontSize: '0.85rem', marginTop: '6px' }}>{termsError}</div>
              )}
              <button type="submit" className="continue-btn">Create Account</button>
            </div>
          </form>
        </div>
      </div>
      
      {/* ... keep OTP Modal and Existing User Popup same ... */}
      {showOtpModal && (
        <div className="otp-overlay">
          <div className="otp-modal">
            <button className="close-btn" onClick={() => setShowOtpModal(false)}>&times;</button>
            <h3>Verify Number</h3>
            <p>Enter the code sent to<br/><strong>+{formData.phone}</strong></p>
            <div className="otp-inputs">
              {otp.map((d, i) => (
                <input
                  key={i}
                  id={`otp-${i}`}
                  maxLength={1}
                  value={d}
                  onChange={(e) => handleOtpChange(e.target.value, i)}
                  onKeyDown={(e) => handleOtpKeyDown(e, i)}
                />
              ))}
            </div>
            {otpError && (
              <div style={{ color: 'red', fontSize: '0.9rem', marginTop: '8px', textAlign: 'center' }}>{otpError}</div>
            )}
            <button onClick={verifySignupOtpAndCreate} className="continue-btn">Verify</button>
            <button className="link-btn" style={{ marginTop: '1rem', display: 'block', width: '100%', color: '#2563eb', background: 'none', border:'none' }} onClick={() => sendSignupOtp()}>Resend Code</button>
          </div>
        </div>
      )}

      {showExistingUserPopup && (
        <div className="otp-overlay">
          <div className="otp-modal">
            <button className="close-btn" onClick={() => setShowExistingUserPopup(false)}>&times;</button>
            <h3>Account Exists</h3>
            <p>The number <strong>{existingUserPhone}</strong> is already registered.</p>
            <button className="continue-btn" onClick={() => {
               navigate(`/login?phone=${encodeURIComponent(existingUserPhone)}&countryCode=${existingUserCountry.dialCode}&iso=${existingUserCountry.countryCode}&returnUrl=${encodeURIComponent(returnUrl)}`);
            }}>Login Instead</button>
          </div>
        </div>
      )}
    </div>
  );
};
export default Signup;
