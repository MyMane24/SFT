import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import "../styles/RequirementModal.css";
import "../styles/PostRequirement.css";
import { postRequirement } from "../services/RequirementService";
import GuestLoginModal from "../Modal/GuestLoginModal";
import CustomSelect from "../components/CustomSelect";
import { useCity } from "../context/CityContext";
import areas from "../data/areas";

const propertyTypes = [
  { value: "house", label: "Independent House" },
  { value: "flat", label: "Flat / Apartment" },
  { value: "pg", label: "PG / Hostel" },
  { value: "shop", label: "Shop / Office" },
  { value: "plot", label: "Plot / Site" },
  { value: "land", label: "Commercial Land" },
  { value: "agricultural", label: "Agricultural Land" }
];

const listingTypes = [
  { value: "rent", label: "Rent" },
  { value: "buy", label: "Buy" },
  { value: "lease", label: "Lease" }
];

const bhkOptions = ["Single Room", "1 RK", "1 BHK", "2 BHK", "3 BHK", "4 BHK", "5 BHK", "6 BHK", "6+ BHK"];
const foodOptions = [" Pure Veg", "Non-Veg"];
const floorOptions = ["Any", "Ground", "1st", "2nd", "3+"];
const loanOptions = ["Yes", "No", "Not Sure"];

const landSizes = [
  { label: "40 × 60", value: "40x60", area: 2400 },
  { label: "Other", value: "other", area: null }
];

const plotSizes = [
  { label: "20 × 30", value: "20x30", area: 600 },
  { label: "30 × 40", value: "30x40", area: 1200 },
  { label: "30 × 60", value: "30x60", area: 1800 },
  { label: "40 × 60", value: "40x60", area: 2400 },
  { label: "Other", value: "other", area: null }
];

const PostRequirement = () => {
  const navigate = useNavigate();
  const { selectedCity, setSelectedCity } = useCity();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(false);
  const [isFormValid, setIsFormValid] = useState(false);
  const [showLoginPrompt, setShowLoginPrompt] = useState(false);
  const [pendingRequirementId, setPendingRequirementId] = useState(null);
  const [showCityDropdown, setShowCityDropdown] = useState(false);
  const locationRef = useRef(null);
  const suggestionRef = useRef(null);
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const [formData, setFormData] = useState({
    guestName: "",
    guestPhone: "",
    listingType: "rent",
    propertyType: "house",
    bhk: "",
    foodPreference: "",
    floorPreference: "Any",
    loanRequired: "",
    plotSize: "",
    plotLength: "",
    plotWidth: "",
    agriValue: "",
    agriUnit: "acres",
    landValue: "",
    landUnit: "acres",
    landSize: "",
    industrialUse: false,
    minArea: "",
    maxArea: "",
    location: "",
    minBudget: "",
    maxBudget: "",
    leaseAmount: "",
    description: ""
  });


  const [errors, setErrors] = useState({});
  const isLoggedIn = !!user;

  const getVal = (obj, keyName) => {
    if (!obj) return "";
    const key = Object.keys(obj).find(k => k.toLowerCase() === keyName.toLowerCase());
    return key ? obj[key] : "";
  };

  useEffect(() => {
    const storedUserStr = localStorage.getItem("currentUser") || localStorage.getItem("user");
    if (storedUserStr) {
      try {
        const parsed = JSON.parse(storedUserStr);
        setUser(parsed);

        const fName = getVal(parsed, "firstname");
        const lName = getVal(parsed, "lastname");
        const singleName = getVal(parsed, "name") || getVal(parsed, "fullname");
        const phone = getVal(parsed, "phone") || getVal(parsed, "mobile") || getVal(parsed, "phonenumber");

        const fullName = fName ? (lName ? `${fName} ${lName}` : fName) : (singleName || "");

        setFormData(prev => ({
          ...prev,
          guestName: fullName,
          guestPhone: phone
        }));
      } catch (e) {
        console.error("Error parsing user data", e);
      }
    }
  }, []);

  useEffect(() => {
    if (formData.propertyType === "pg") {
      setFormData(prev => ({ ...prev, listingType: "rent" }));
    }
    if (formData.propertyType !== "plot") {
      setFormData(prev => ({ ...prev, plotSize: "", plotLength: "", plotWidth: "" }));
    }
    if (formData.propertyType !== "agricultural") {
      setFormData(prev => ({ ...prev, agriValue: "", agriUnit: "acres" }));
    }
    if (formData.propertyType !== "land") {
      setFormData(prev => ({ ...prev, landValue: "", landUnit: "acres", landSize: "" }));
    }
  }, [formData.propertyType]);

  useEffect(() => {
    if ((formData.listingType === "buy" || formData.listingType === "lease") && formData.propertyType === "pg") {
      setFormData(prev => ({ ...prev, propertyType: "house" }));
    }
    if (formData.listingType === "buy") {
      setFormData(prev => ({ ...prev, foodPreference: "" }));
    }
  }, [formData.listingType]);

  const filteredPropertyTypes = formData.listingType === "buy" || formData.listingType === "lease"
    ? propertyTypes.filter(pt => pt.value !== "pg")
    : propertyTypes;

  const isResidential = formData.propertyType === "house" || formData.propertyType === "flat" || formData.propertyType === "pg";
  const isCommercial = formData.propertyType === "shop" || formData.propertyType === "plot" || formData.propertyType === "land" || formData.propertyType === "agricultural";
  const showBhk = isResidential && formData.propertyType !== "pg";
  const showFood = (formData.propertyType === "house" || formData.propertyType === "flat" || formData.propertyType === "pg") && formData.listingType !== "buy";
  const showLoan = formData.listingType === "buy";
  const showArea = isCommercial || formData.listingType === "buy";
  const showFloor = formData.propertyType !== "land" && formData.propertyType !== "plot" && formData.propertyType !== "agricultural";

  const validateForm = () => {
    let newErrors = {};
    let isValid = true;

    if (!formData.guestName.trim()) {
      newErrors.guestName = "Name is required.";
      isValid = false;
    }

    const phoneRegex = /^[0-9]{10}$/;
    if (!formData.guestPhone) {
      newErrors.guestPhone = "Phone number is required.";
      isValid = false;
    } else if (!phoneRegex.test(formData.guestPhone)) {
      newErrors.guestPhone = "Enter a valid 10-digit mobile number.";
      isValid = false;
    }

    if (showBhk && !formData.bhk) {
      newErrors.bhk = "BHK type is required.";
      isValid = false;
    }

    if (showFood && !formData.foodPreference) {
      newErrors.foodPreference = "Food preference is required.";
      isValid = false;
    }

    if (showLoan && !formData.loanRequired) {
      newErrors.loanRequired = "This field is required.";
      isValid = false;
    }

    if (showArea && formData.propertyType !== "plot" && formData.propertyType !== "agricultural" && formData.propertyType !== "land") {
      if (formData.minArea && formData.maxArea && Number(formData.maxArea) < Number(formData.minArea)) {
        newErrors.area = "Max area must be greater than or equal to Min area.";
        isValid = false;
      }
    }

    if (!formData.location.trim()) {
      newErrors.location = "Location is required.";
      isValid = false;
    }

    if (!formData.minBudget) {
      newErrors.minBudget = "Minimum budget is required.";
      isValid = false;
    }
    if (!formData.maxBudget) {
      newErrors.maxBudget = "Maximum budget is required.";
      isValid = false;
    }
    if (Number(formData.minBudget) && Number(formData.maxBudget)) {
      if (Number(formData.minBudget) > Number(formData.maxBudget)) {
        newErrors.maxBudget = "Max budget cannot be less than Min.";
        isValid = false;
      }
    }

    if (formData.listingType === "lease" && !formData.leaseAmount) {
      newErrors.leaseAmount = "Lease amount is required.";
      isValid = false;
    }

    if (formData.propertyType === "plot" && !formData.plotSize) {
      newErrors.plotSize = "Please select a plot size.";
      isValid = false;
    }
    if (formData.propertyType === "plot" && formData.plotSize === "other") {
      if (!formData.plotLength) {
        newErrors.plotLength = "Enter length.";
        isValid = false;
      }
      if (!formData.plotWidth) {
        newErrors.plotWidth = "Enter width.";
        isValid = false;
      }
    }

    if (formData.propertyType === "agricultural" && !formData.agriValue) {
      newErrors.agriValue = "Enter land area.";
      isValid = false;
    }

    if (formData.propertyType === "land") {
      const hasPresetSize = formData.industrialUse && formData.landSize && formData.landSize !== "other";
      const hasCustomValue = formData.landValue;
      if (!hasPresetSize && !hasCustomValue) {
        if (formData.industrialUse) {
          newErrors.landSize = "Select a size or enter land area.";
        } else {
          newErrors.landValue = "Enter land area.";
        }
        isValid = false;
      }
    }

    setErrors(newErrors);
    setIsFormValid(isValid);
    return isValid;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === "guestPhone") {
      const numericValue = value.replace(/\D/g, "").slice(0, 10);
      setFormData(prev => ({ ...prev, [name]: numericValue }));
      return;
    }
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleChip = (name, value) => {
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handlePlotSize = (value) => {
    if (value === "other") {
      setFormData(prev => ({ ...prev, plotSize: value, minArea: "", maxArea: "", plotLength: "", plotWidth: "" }));
    } else {
      const size = plotSizes.find(p => p.value === value);
      if (size) {
        setFormData(prev => ({ ...prev, plotSize: value, minArea: String(size.area), maxArea: String(size.area), plotLength: "", plotWidth: "" }));
      }
    }
  };

  const handlePlotDimension = (e) => {
    const { name, value } = e.target;
    const num = value.replace(/\D/g, "");
    setFormData(prev => {
      const length = name === "plotLength" ? Number(num) : Number(prev.plotLength);
      const width = name === "plotWidth" ? Number(num) : Number(prev.plotWidth);
      const area = length && width ? String(length * width) : "";
      return { ...prev, [name]: num, minArea: area, maxArea: area };
    });
  };

  const handleAgriChange = (e) => {
    const { name, value } = e.target;
    if (name === "agriValue") {
      const num = value.replace(/\D/g, "");
      setFormData(prev => {
        const val = Number(num);
        const unit = prev.agriUnit;
        const mult = unit === "acres" ? 43560 : 1089;
        const area = val > 0 ? String(val * mult) : "";
        return { ...prev, agriValue: num, minArea: area, maxArea: area };
      });
    } else {
      setFormData(prev => {
        const val = Number(prev.agriValue);
        const mult = value === "acres" ? 43560 : 1089;
        const area = val > 0 ? String(val * mult) : "";
        return { ...prev, agriUnit: value, minArea: area, maxArea: area };
      });
    }
  };

  const handleLandChange = (e) => {
    const { name, value } = e.target;
    if (name === "landValue") {
      const num = value.replace(/\D/g, "");
      setFormData(prev => {
        const val = Number(num);
        const unit = prev.landUnit;
        const mult = unit === "acres" ? 43560 : 1089;
        const area = val > 0 ? String(val * mult) : "";
        return { ...prev, landValue: num, minArea: area, maxArea: area };
      });
    } else {
      setFormData(prev => {
        const val = Number(prev.landValue);
        const mult = value === "acres" ? 43560 : 1089;
        const area = val > 0 ? String(val * mult) : "";
        return { ...prev, landUnit: value, minArea: area, maxArea: area };
      });
    }
  };

  const handleLandSize = (value) => {
    if (value === "other") {
      setFormData(prev => ({ ...prev, landSize: value, minArea: "", maxArea: "", landValue: "", landUnit: "acres" }));
    } else {
      const size = landSizes.find(s => s.value === value);
      if (size) {
        setFormData(prev => ({ ...prev, landSize: value, minArea: String(size.area), maxArea: String(size.area), landValue: "", landUnit: "acres" }));
      }
    }
  };

  const handleSubmit = async () => {
    const valid = validateForm();
    if (!valid) return;

    setLoading(true);
    const shouldSendArea = showArea || formData.propertyType === "plot" || formData.propertyType === "agricultural" || formData.propertyType === "land";

    const payload = {
      user_Id: user ? (user.Id || user.id || getVal(user, "id")) : 0,
      guest_Name: formData.guestName,
      guest_Phone: formData.guestPhone,
      property_Type: formData.propertyType,
      listing_Type: formData.listingType,
      bhk: formData.bhk,
      food_Preference: showFood ? formData.foodPreference : null,
      floor_Preference: showFloor ? formData.floorPreference : null,
      loan_Required: showLoan ? formData.loanRequired : null,
      min_Area: shouldSendArea && formData.minArea ? Number(formData.minArea) : null,
      max_Area: shouldSendArea && formData.maxArea ? Number(formData.maxArea) : null,
      location: formData.location,
      min_Budget: Number(formData.minBudget),
      max_Budget: Number(formData.maxBudget),
      lease_Amount: formData.listingType === "lease" ? Number(formData.leaseAmount) : null,
      description: formData.description,
      plotSize: formData.propertyType === "plot" && formData.plotSize ? formData.plotSize : null,
      plotLength: formData.propertyType === "plot" && formData.plotSize === "other" ? Number(formData.plotLength) : null,
      plotWidth: formData.propertyType === "plot" && formData.plotSize === "other" ? Number(formData.plotWidth) : null,
      agriValue: formData.propertyType === "agricultural" ? Number(formData.agriValue) : null,
      agriUnit: formData.propertyType === "agricultural" ? formData.agriUnit : null,
      landValue: formData.propertyType === "land" ? Number(formData.landValue) : null,
      landUnit: formData.propertyType === "land" ? formData.landUnit : null,
      landSize: formData.propertyType === "land" && formData.industrialUse ? formData.landSize : null,
      industrialUse: formData.propertyType === "land" ? formData.industrialUse : null
    };

    try {
      const result = await postRequirement(payload);
      if (user) {
        toast.success("Request received! We will find a property for you shortly.");
        navigate('/');
      } else {
        setPendingRequirementId(result.id);
        setShowLoginPrompt(true);
      }
    } catch (error) {
      console.error(error);
      toast.error("Failed to submit request. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (
        suggestionRef.current && !suggestionRef.current.contains(e.target) &&
        locationRef.current && !locationRef.current.contains(e.target)
      ) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const query = formData.location.trim().toLowerCase();
    if (query.length < 1) {
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }
    const cityAreas = areas[selectedCity] || [];
    const allAreas = selectedCity === "All Cities"
      ? Object.values(areas).flat()
      : cityAreas;
    if (allAreas.some(a => a.toLowerCase() === query)) {
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }
    const filtered = allAreas
      .filter((a) => a.toLowerCase().includes(query))
      .sort((a, b) => {
        const aStarts = a.toLowerCase().startsWith(query) ? 0 : 1;
        const bStarts = b.toLowerCase().startsWith(query) ? 0 : 1;
        return aStarts - bStarts;
      })
      .slice(0, 6);
    setSuggestions(filtered);
    setShowSuggestions(filtered.length > 0);
  }, [formData.location, selectedCity]);

  const handleLocationSuggestionClick = (area) => {
    setFormData(prev => ({ ...prev, location: area }));
    setShowSuggestions(false);
  };

  const isContactValid = formData.guestName?.trim() && /^[0-9]{10}$/.test(formData.guestPhone);
  const isLocationValid = formData.location?.trim().length > 0;
  const isBudgetValid = formData.minBudget && formData.maxBudget && (Number(formData.minBudget) <= Number(formData.maxBudget));

  return (
    <div className="pr-page">
      <div className="pr-split-layout">
        <div className="pr-split-left">
          <button className="pr-back-btn pr-back-abs" onClick={() => navigate(-1)}>
            &larr;
          </button>
          <div className="pr-brand-content">
            <div className="pr-brand-icon">
              <svg viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M40 4L2 36h12v38h18V52h16v22h18V36h12L40 4z" fill="currentColor" opacity="0.9"/>
                <rect x="30" y="44" width="20" height="16" rx="2" fill="currentColor" opacity="0.3"/>
              </svg>
            </div>
            <h1 className="pr-brand-title">MyMane</h1>
            <p className="pr-brand-tagline">Find Your Perfect Property</p>
            <div className="pr-brand-features">
              <div className="pr-brand-feature">
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                  <circle cx="10" cy="10" r="10" fill="currentColor" opacity="0.2"/>
                  <path d="M6 10l3 3 5-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                Post your property requirements
              </div>
              <div className="pr-brand-feature">
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                  <circle cx="10" cy="10" r="10" fill="currentColor" opacity="0.2"/>
                  <path d="M6 10l3 3 5-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                Get matched with the best options
              </div>
              <div className="pr-brand-feature">
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                  <circle cx="10" cy="10" r="10" fill="currentColor" opacity="0.2"/>
                  <path d="M6 10l3 3 5-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                Connect with owners directly
              </div>
            </div>
          </div>
        </div>

        <div className="pr-split-right">
          <div className="pr-header">
            <button className="pr-back-btn pr-back-mobile" onClick={() => navigate(-1)}>
              &larr;
            </button>
            <h3 className="pr-title">Post Requirement</h3>
            <div className="nav-divider" style={{height: 24, margin: '0 8px'}}></div>
            <div className="city-selector" onClick={() => setShowCityDropdown(prev => !prev)} style={{cursor:'pointer', position: 'relative'}}>
              <span className="city-dropdown-label">{selectedCity}</span>
              <i className="fa fa-chevron-down city-chevron"></i>
              {showCityDropdown && (
                <>
                  <div className="city-dropdown-backdrop" onClick={(e) => { e.stopPropagation(); setShowCityDropdown(false); }} />
                  <div className="city-dropdown-menu" onClick={(e) => e.stopPropagation()}>
                    {["All Cities", "Belagavi", "Hubballi"].map((c) => (
                      <button
                        key={c}
                        className={`city-dropdown-item ${selectedCity === c ? "active" : ""}`}
                        onClick={(e) => { e.stopPropagation(); setSelectedCity(c); setShowCityDropdown(false); }}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="pr-body">
            <p className="rm-subtitle">
              Tell us what you are looking for.
            </p>

            <div className="rm-form-group">
              <label className="rm-label">
                Contact Details
                <span className="required-star">*</span>
              </label>
              <div className="rm-row">
                <div style={{flex: 1}}>
                  <input
                    type="text"
                    name="guestName"
                    placeholder="Your Name"
                    className={`rm-input ${errors.guestName ? 'error-border' : ''}`}
                    value={formData.guestName}
                    onChange={handleChange}
                    readOnly={isLoggedIn}
                    aria-readonly={isLoggedIn}
                  />
                  {errors.guestName && <span className="error-text">{errors.guestName}</span>}
                </div>
                <div style={{flex: 1}}>
                  <input
                    type="text"
                    name="guestPhone"
                    placeholder="Mobile Number"
                    className={`rm-input ${errors.guestPhone ? 'error-border' : ''}`}
                    value={formData.guestPhone}
                    onChange={handleChange}
                    readOnly={isLoggedIn}
                    aria-readonly={isLoggedIn}
                  />
                  {errors.guestPhone && <span className="error-text">{errors.guestPhone}</span>}
                </div>
              </div>
            </div>

            <div className="rm-form-group">
              <label className="rm-label">I am looking to<span className="required-star">*</span></label>
              <div className="chip-group">
                {listingTypes.map(lt => {
                  const disabled = formData.propertyType === "pg" && lt.value !== "rent";
                  return (
                    <label
                      key={lt.value}
                      className={`chip-item ${formData.listingType === lt.value ? 'chip-active' : ''} ${disabled ? 'chip-disabled' : ''}`}
                      style={disabled ? {opacity: 0.5, pointerEvents: 'none'} : {}}
                    >
                      <input
                        type="radio"
                        name="listingType"
                        value={lt.value}
                        checked={formData.listingType === lt.value}
                        onChange={() => handleChip("listingType", lt.value)}
                        disabled={disabled}
                      />
                      <span>{lt.label}</span>
                    </label>
                  );
                })}
              </div>
              {formData.propertyType === "pg" && <span className="info-text">PG properties are only available for Rent.</span>}
            </div>

            <div className="rm-form-group">
              <label className="rm-label">Property Type<span className="required-star">*</span></label>
              <CustomSelect
                name="propertyType"
                value={formData.propertyType}
                onChange={handleChange}
                options={filteredPropertyTypes}
              />
              {formData.propertyType === "land" && (
                <label style={{marginTop: 12, display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer'}}>
                  <input
                    type="checkbox"
                    name="industrialUse"
                    checked={formData.industrialUse}
                    onChange={(e) => setFormData(prev => ({ ...prev, industrialUse: e.target.checked, landSize: e.target.checked ? prev.landSize : "" }))}
                    style={{width: 18, height: 18, accentColor: 'var(--pr-primary)', cursor: 'pointer'}}
                  />
                  <span style={{fontSize: 14, fontWeight: 500, color: 'var(--pr-text-secondary)', userSelect: 'none'}}>
                    For industrial use?
                  </span>
                </label>
              )}
            </div>

            {showBhk && (
              <div className="rm-form-group">
                <label className="rm-label">BHK Type<span className="required-star">*</span></label>
                <div className="chip-group">
                  {bhkOptions.map(opt => (
                    <label key={opt} className={`chip-item ${formData.bhk === opt ? 'chip-active' : ''}`}>
                      <input
                        type="radio"
                        name="bhk"
                        value={opt}
                        checked={formData.bhk === opt}
                        onChange={() => handleChip("bhk", opt)}
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
                {errors.bhk && <span className="error-text">{errors.bhk}</span>}
              </div>
            )}

            {showFood && (
              <div className="rm-form-group">
                <label className="rm-label">Food Preference<span className="required-star">*</span></label>
                <div className="chip-group">
                  {foodOptions.map(opt => (
                    <label key={opt} className={`chip-item ${formData.foodPreference === opt ? 'chip-active' : ''}`}>
                      <input
                        type="radio"
                        name="foodPreference"
                        value={opt}
                        checked={formData.foodPreference === opt}
                        onChange={() => handleChip("foodPreference", opt)}
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
                {errors.foodPreference && <span className="error-text">{errors.foodPreference}</span>}
              </div>
            )}

            {showFloor && (
              <div className="rm-form-group">
                <label className="rm-label">Floor Preference<span className="required-star">*</span></label>
                <div className="chip-group">
                  {floorOptions.map(opt => (
                    <label key={opt} className={`chip-item ${formData.floorPreference === opt ? 'chip-active' : ''}`}>
                      <input
                        type="radio"
                        name="floorPreference"
                        value={opt}
                        checked={formData.floorPreference === opt}
                        onChange={() => handleChip("floorPreference", opt)}
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            <div className="rm-form-group" style={{ position: 'relative' }}>
              <label className="rm-label">
                Preferred Location
                <span className="required-star">*</span>
              </label>
              <input
                type="text"
                name="location"
                placeholder="e.g. Anagol, Belagavi"
                className={`rm-input ${errors.location ? 'error-border' : ''}`}
                value={formData.location}
                onChange={handleChange}
                ref={locationRef}
                onFocus={() => { if (suggestions.length > 0) setShowSuggestions(true); }}
              />
              {errors.location && <span className="error-text">{errors.location}</span>}
              {showSuggestions && (
                <div
                  ref={suggestionRef}
                  style={{
                    position: 'absolute',
                    top: '100%',
                    left: 0,
                    right: 0,
                    background: '#fff',
                    border: '1px solid rgba(54,126,193,0.15)',
                    borderRadius: 10,
                    boxShadow: '0 10px 24px rgba(15,23,42,0.12)',
                    zIndex: 100,
                    overflow: 'hidden',
                    marginTop: 2,
                  }}
                >
                  {suggestions.map((area) => (
                    <div
                      key={area}
                      onMouseDown={() => handleLocationSuggestionClick(area)}
                      style={{
                        padding: '10px 14px',
                        cursor: 'pointer',
                        fontSize: 14,
                        color: '#1e293b',
                        transition: 'background 0.15s',
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(54,126,193,0.08)'}
                      onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                    >
                      {area}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {showLoan && (
              <div className="rm-form-group">
                <label className="rm-label">Going for loan?<span className="required-star">*</span></label>
                <div className="chip-group">
                  {loanOptions.map(opt => (
                    <label key={opt} className={`chip-item ${formData.loanRequired === opt ? 'chip-active' : ''}`}>
                      <input
                        type="radio"
                        name="loanRequired"
                        value={opt}
                        checked={formData.loanRequired === opt}
                        onChange={() => handleChip("loanRequired", opt)}
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
                {errors.loanRequired && <span className="error-text">{errors.loanRequired}</span>}
              </div>
            )}

            {showArea && formData.propertyType !== "plot" && formData.propertyType !== "agricultural" && formData.propertyType !== "land" && (
              <div className="rm-form-group">
                <label className="rm-label">Sq.ft Required</label>
                <div className="rm-row">
                  <input
                    type="number"
                    name="minArea"
                    placeholder="Min Area"
                    className="rm-input"
                    value={formData.minArea}
                    onChange={handleChange}
                  />
                  <input
                    type="number"
                    name="maxArea"
                    placeholder="Max Area"
                    className="rm-input"
                    value={formData.maxArea}
                    onChange={handleChange}
                  />
                </div>
                {errors.area && <span className="error-text">{errors.area}</span>}
              </div>
            )}

            {formData.propertyType === "agricultural" && (
              <div className="rm-form-group">
                <label className="rm-label">
                  Land Area
                  <span className="required-star">*</span>
                </label>
                <div className="rm-row">
                  <div style={{flex: 1}}>
                    <input
                      type="text"
                      name="agriValue"
                      placeholder="Enter value"
                      className={`rm-input ${errors.agriValue ? 'error-border' : ''}`}
                      value={formData.agriValue}
                      onChange={handleAgriChange}
                    />
                    {errors.agriValue && <span className="error-text">{errors.agriValue}</span>}
                  </div>
                  <CustomSelect
                    name="agriUnit"
                    value={formData.agriUnit}
                    onChange={handleAgriChange}
                    options={[{ value: "acres", label: "Acres" }, { value: "gunta", label: "Gunta" }]}
                    style={{width: 130, flexShrink: 0}}
                  />
                </div>
                {formData.agriValue && (
                  <span className="info-text" style={{marginTop: 6, display: 'block'}}>
                    ≈ {formData.agriUnit === "acres"
                      ? `${(Number(formData.agriValue) * 40).toLocaleString()} gunta`
                      : `${(Number(formData.agriValue) / 40).toLocaleString()} acres`
                    }
                  </span>
                )}
              </div>
            )}

            {formData.propertyType === "land" && (
              <div className="rm-form-group">
                <label className="rm-label">
                  Land Area
                  <span className="required-star">*</span>
                </label>

                {formData.industrialUse && (
                  <div className="chip-group" style={{marginBottom: formData.landSize === "other" ? 12 : 0}}>
                    {landSizes.map(s => (
                      <label
                        key={s.value}
                        className={`chip-item ${formData.landSize === s.value ? 'chip-active' : ''}`}
                      >
                        <input
                          type="radio"
                          name="landSize"
                          value={s.value}
                          checked={formData.landSize === s.value}
                          onChange={() => handleLandSize(s.value)}
                        />
                        <span>{s.label}</span>
                      </label>
                    ))}
                  </div>
                )}
                {errors.landSize && <span className="error-text">{errors.landSize}</span>}

                {(!formData.industrialUse || formData.landSize === "other") && (
                  <>
                    <div className="rm-row">
                      <div style={{flex: 1}}>
                        <input
                          type="text"
                          name="landValue"
                          placeholder="Enter value"
                          className={`rm-input ${errors.landValue ? 'error-border' : ''}`}
                          value={formData.landValue}
                          onChange={handleLandChange}
                        />
                        {errors.landValue && <span className="error-text">{errors.landValue}</span>}
                      </div>
                      <CustomSelect
                        name="landUnit"
                        value={formData.landUnit}
                        onChange={handleLandChange}
                        options={[{ value: "acres", label: "Acres" }, { value: "gunta", label: "Gunta" }]}
                        style={{width: 130, flexShrink: 0}}
                      />
                    </div>
                    {formData.landValue && (
                      <span className="info-text" style={{marginTop: 6, display: 'block'}}>
                        ≈ {formData.landUnit === "acres"
                          ? `${(Number(formData.landValue) * 40).toLocaleString()} gunta`
                          : `${(Number(formData.landValue) / 40).toLocaleString()} acres`
                        }
                      </span>
                    )}
                  </>
                )}
              </div>
            )}

            {formData.propertyType === "plot" && (
              <div className="rm-form-group">
                <label className="rm-label">
                  Plot Size
                  <span className="required-star">*</span>
                </label>
                <div className="chip-group">
                  {plotSizes.map(pt => (
                    <label
                      key={pt.value}
                      className={`chip-item ${formData.plotSize === pt.value ? 'chip-active' : ''}`}
                    >
                      <input
                        type="radio"
                        name="plotSize"
                        value={pt.value}
                        checked={formData.plotSize === pt.value}
                        onChange={() => handlePlotSize(pt.value)}
                      />
                      <span>{pt.label}</span>
                    </label>
                  ))}
                </div>
                {formData.plotSize === "other" && (
                  <div style={{marginTop: 12}}>
                    <div className="rm-budget-wrapper">
                      <div style={{flex: 1}}>
                        <input
                          type="text"
                          name="plotLength"
                          placeholder="Length"
                          className={`rm-input ${errors.plotLength ? 'error-border' : ''}`}
                          value={formData.plotLength}
                          onChange={handlePlotDimension}
                        />
                        {errors.plotLength && <span className="error-text">{errors.plotLength}</span>}
                      </div>
                      <span className="rm-budget-separator">×</span>
                      <div style={{flex: 1}}>
                        <input
                          type="text"
                          name="plotWidth"
                          placeholder="Width"
                          className={`rm-input ${errors.plotWidth ? 'error-border' : ''}`}
                          value={formData.plotWidth}
                          onChange={handlePlotDimension}
                        />
                        {errors.plotWidth && <span className="error-text">{errors.plotWidth}</span>}
                      </div>
                    </div>
                    {formData.plotLength && formData.plotWidth && (
                      <span className="info-text" style={{marginTop: 6, display: 'block'}}>
                        Area: {Number(formData.plotLength) * Number(formData.plotWidth)} sq.ft
                      </span>
                    )}
                  </div>
                )}
                {errors.plotSize && <span className="error-text">{errors.plotSize}</span>}
              </div>
            )}

            <div className="rm-form-group">
              <label className="rm-label">
                Budget Range (₹)
                <span className="required-star">*</span>
              </label>
              <div className="rm-budget-wrapper">
                <div style={{flex: 1}}>
                  <input
                    type="number"
                    name="minBudget"
                    placeholder="Min"
                    className={`rm-input ${errors.minBudget ? 'error-border' : ''}`}
                    value={formData.minBudget}
                    onChange={handleChange}
                  />
                  {errors.minBudget && <span className="error-text">{errors.minBudget}</span>}
                </div>
                <span className="rm-budget-separator">to</span>
                <div style={{flex: 1}}>
                  <input
                    type="number"
                    name="maxBudget"
                    placeholder="Max"
                    className={`rm-input ${errors.maxBudget ? 'error-border' : ''}`}
                    value={formData.maxBudget}
                    onChange={handleChange}
                  />
                  {errors.maxBudget && <span className="error-text">{errors.maxBudget}</span>}
                </div>
              </div>
            </div>

            {formData.listingType === "lease" && (
              <div className="rm-form-group">
                <label className="rm-label">Lease Amount (₹)<span className="required-star">*</span></label>
                <input
                  type="number"
                  name="leaseAmount"
                  placeholder="e.g. 50000"
                  className={`rm-input ${errors.leaseAmount ? 'error-border' : ''}`}
                  value={formData.leaseAmount}
                  onChange={handleChange}
                />
                {errors.leaseAmount && <span className="error-text">{errors.leaseAmount}</span>}
              </div>
            )}

            <div className="rm-form-group">
              <label className="rm-label">Additional Notes</label>
              <textarea
                name="description"
                placeholder="e.g. Need parking, pet friendly, near metro, semi furnished..."
                className="rm-textarea"
                value={formData.description}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="pr-footer">
            <button
              className="rm-submit-btn"
              onClick={handleSubmit}
              disabled={loading}
            >
              {loading ? "Submitting..." : "Submit Requirement"}
            </button>
          </div>
        </div>
      </div>

      <GuestLoginModal
        isOpen={showLoginPrompt}
        onClose={() => navigate('/')}
        title="Login Required"
        message="Log in to submit your requirement and track its status."
        linkRequirementId={pendingRequirementId}
      />
    </div>
  );
};

export default PostRequirement;
