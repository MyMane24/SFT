import React, { useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";
import MasterLayout from "../components/Layout/MasterLayout";
import "../styles/MasterLayout.css";
import "../styles/AddProperty.css";
import ConfirmModal from "../Modal/ConfirmModal"
import { useLocation, useNavigate } from "react-router-dom";
import { useDraft } from "../context/DraftContext";
import { saveDraft, getDraft } from "../services/DraftService";

const AddProperty = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const { draftId, saveDraftId } = useDraft();
  const stateDraftId = location.state?.draftId;
  
  // FIX: Prioritize Navigation State to ensure "Continue Draft" loads the correct ID
  const effectiveDraftId = stateDraftId || draftId;
  
  const [showSaveModal, setShowSaveModal] = useState(false);
  
  const { propertyId } = location.state || {};
  const isDraftMode = !propertyId;

  const [propertyType, setPropertyType] = useState(location.state?.propertyType || "");
  const [listingType, setListingType] = useState(location.state?.listingType || "");
  const [fields, setFields] = useState([]);
  const [formData, setFormData] = useState({});
  const [unitData, setUnitData] = useState({});
  const [errors, setErrors] = useState({});
  const [isYearPickerOpen, setIsYearPickerOpen] = useState(false);
  const yearPickerRef = useRef(null);
  const dateInputRefs = useRef({});

  const [locationData, setLocationData] = useState({
    Address_Line_1: "",
    Address_Line_2: "",
    City: "",
    State: "Karnataka",
    Pin_Code: "",
    Country: "India"
  });

  const [fullDraftData, setFullDraftData] = useState({});

  // --- Helper to safely get data regardless of Case ---
  const getVal = (obj, key) => {
    if (!obj) return null;
    return obj[key] ?? obj[key.charAt(0).toUpperCase() + key.slice(1)] ?? null;
  };

  const CURRENT_YEAR = new Date().getFullYear();

  const extractYear = (value) => {
    if (value === null || value === undefined || value === "") return "";
    if (typeof value === "number" && Number.isFinite(value)) {
      const y = Math.trunc(value);
      return y >= 1000 && y <= 9999 ? String(y) : "";
    }
    const s = String(value).trim();
    const m = s.match(/^(\d{4})/);
    return m ? m[1] : "";
  };

  const normalizeYearBuiltForApi = (value) => {
    const year = extractYear(value);
    if (!year) return "";
    // Backend/admin views treat this as a date; keep it parseable while collecting only a year in the UI.
    return `${year}-01-01`;
  };

  // --- 1. Smart Labels & Placeholders ---
  const getFriendlyLabel = (key) => {
    const overrides = {
      "Config": "BHK Configuration",
      "Address_Line_1": "Address / Street",
      "Address_Line_2": "Locality / Area",
      "Available_From": "Availability Date",
      "Gate_Closing_Time": "Gate Closing Time",
        "Lock_In_Period": "Lock-in Period (months)"
    };
    if (overrides[key]) return overrides[key];
    return key.replace(/_/g, " ").replace(/\b\w/g, (char) => char.toUpperCase());
  };

  const getPlaceholder = (key) => {
    const placeholders = {
      "Title": "e.g. Spacious 2BHK in Indiranagar",
      "Description": "Highlight key features...",
      "Config": "e.g. 2 BHK",
      "Address_Line_1": "House No, Street Name",
      "City": "Enter City",
      "State": "Enter State",
       "Pin_Code": "6-digit Pin",
        "Lock_In_Period": "Enter lock-in period in months"
    };
    return placeholders[key] || `Enter ${getFriendlyLabel(key)}`;
  };

  // --- 2. Validation Logic ---
  const isRequiredField = (fieldName) => {
    const optionalFields = ["Address_Line_2", "Description", "Video_Link"];
    return !optionalFields.includes(fieldName);
  };

  const validateForm = () => {
    const newErrors = {};
    let isValid = true;

    if (!locationData.Address_Line_1) { newErrors.Address_Line_1 = "Address is required"; isValid = false; }
    if (!locationData.City) { newErrors.City = "City is required"; isValid = false; }
    if (!locationData.State) { newErrors.State = "State is required"; isValid = false; }
    if (!locationData.Pin_Code) { newErrors.Pin_Code = "Pin Code is required"; isValid = false; }

    fields.forEach(field => {
      const val = formData[field.name];
      if (isRequiredField(field.name)) {
        if (val === "" || val === null || val === undefined) {
          newErrors[field.name] = `${getFriendlyLabel(field.name)} is required`;
          isValid = false;
        }
      }

      if (field.name === "Year_Built" && val) {
        const year = extractYear(val);
        const numYear = Number(year);
        if (!/^\d{4}$/.test(year) || Number.isNaN(numYear) || numYear < 1800 || numYear > CURRENT_YEAR) {
          newErrors[field.name] = `Enter a valid year (1800-${CURRENT_YEAR})`;
          isValid = false;
        }
      }
    });

    setErrors(newErrors);
    return isValid;
  };

  const clearError = (field) => {
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: null }));
  };

  // --- 3. Effects ---
  useEffect(() => { window.scrollTo(0, 0); }, []);

  useEffect(() => {
    const onDown = (e) => {
      if (!isYearPickerOpen) return;
      if (yearPickerRef.current && !yearPickerRef.current.contains(e.target)) {
        setIsYearPickerOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [isYearPickerOpen]);

  // LOAD DATA (Draft or Edit Mode)
  useEffect(() => {
    const loadData = async () => {
      // A. DRAFT MODE
      if (effectiveDraftId && isDraftMode) {
        // Sync context if we have a state ID
        if (stateDraftId && stateDraftId !== draftId) saveDraftId(stateDraftId);

        try {
          const draft = await getDraft(effectiveDraftId);
          if (draft) {
            
            // --- SECURITY FIX: Verify Ownership ---
            const storedUser = localStorage.getItem("user") || localStorage.getItem("currentUser");
            let currentUserId = null;
            if (storedUser) {
                try {
                    const parsed = JSON.parse(storedUser);
                    currentUserId = parsed.Id || parsed.id || parsed.user_Id || parsed.userId; 
                } catch(e) {}
            }

            // Trust the Navigation State Owner ID if available, otherwise fallback to session
            const trustedOwnerId = location.state?.ownerId;
            const expectedOwnerId = trustedOwnerId || currentUserId;

            if (expectedOwnerId && draft.ownerId && String(draft.ownerId) !== String(expectedOwnerId)) {
                console.warn("Draft ownership mismatch. Clearing stale draft.");
                saveDraftId(null);
                localStorage.removeItem("draftId");
                localStorage.removeItem("draftOwnerId");
                navigate("/post-property"); // Restart flow
                return;
            }
            // -------------------------------------

            setFullDraftData(draft.data || {});
            const pType = draft.propertyTypeName || getVal(draft.data, 'propertyTypeName');
            const lType = draft.listingTypeName || getVal(draft.data, 'listingTypeName');
            if (!propertyType && pType) setPropertyType(pType);
            if (!listingType && lType) setListingType(lType);

            if (draft.data) mapDraftToForm(draft.data);
          }
        } catch (err) {
            console.error("Draft load error:", err);
            if (err.status === 404 || err.status === 403) {
                saveDraftId(null);
                localStorage.removeItem("draftId");
                localStorage.removeItem("draftOwnerId");
                navigate("/post-property");
            }
        }
      } 
      // B. EDIT MODE (Existing Property)
      else if (propertyId && !isDraftMode) {
          try {
             const res = await fetch(`/api/Properties/${propertyId}`);
             if (!res.ok) throw new Error("Property not found");
             
             const property = await res.json();
             const typeMap = { 1: "HouseFlatDetails", 2: "ShopDetails", 3: "CommercialLandDetails", 4: "PgDetails" };
             const mapType = typeMap[property.property_Type_Id];
             
             if (mapType) {
                 const detailRes = await fetch(`/api/${mapType}/${propertyId}`);
                 if (detailRes.ok) {
                     await detailRes.json();
                     // Logic to populate form from existing property would go here
                 }
             }
          } catch (e) {
              console.error("Error loading existing property", e);
          }
      }
    };
    
    loadData();
  }, [effectiveDraftId, propertyId, isDraftMode]);

  // Helper to map Draft Data to Form State
  const mapDraftToForm = (d) => {
      // Map Location Data
      setLocationData({
        Address_Line_1: getVal(d, 'addressLine1') || "",
        Address_Line_2: getVal(d, 'addressLine2') || "",
        City: getVal(d, 'city') || "",
        State: getVal(d, 'state') || "Karnataka",
        Pin_Code: getVal(d, 'pinCode') || "",
        Country: getVal(d, 'country') || "India",
      });

      // Helper for PG Type Mapping
      const pgTypeRaw = getVal(d, 'pgType');
      const mapPgType = (val) => {
        if (val === 0) return "boys";
        if (val === 1) return "girls";
        if (val === 2) return "coliving";
        return "";
      };

      // Map Form Fields
      const mapped = {
        Description: getVal(d, 'description'),
        Title: getVal(d, 'title'),
        Available_From: getVal(d, 'availableFrom') ? getVal(d, 'availableFrom').split('T')[0] : "",
        Year_Built: extractYear(getVal(d, 'yearBuilt')),
        Config: getVal(d, 'config'),
        Bedrooms: getVal(d, 'bedrooms'),
        Bathrooms: getVal(d, 'bathrooms'),
        Built_Up_Area: getVal(d, 'area'),
        Carpet_Area: getVal(d, 'carpetArea'),
        Area: getVal(d, 'area'), 
        Facing: getVal(d, 'facing'),
        Floor: getVal(d, 'floor'),
        Furnishing: getVal(d, 'furnishing'),
        Lock_In_Period: getVal(d, 'lockInPeriod'),
        Water_Source: getVal(d, 'waterSource'),
        Parking: getVal(d, 'parking'),
        Electricity: getVal(d, 'electricity'),
        length: getVal(d, 'length'),
        width: getVal(d, 'width'),
        Length: getVal(d, 'length'),
        Width: getVal(d, 'width'),
        Type: pgTypeRaw !== null ? mapPgType(pgTypeRaw) : "",
        Rent_For_Type: getVal(d, 'rentForType'),
        Sharing_Types: getVal(d, 'sharingTypes'),
        Washroom_Type: getVal(d, 'washroomType'),
        Food_Included: getVal(d, 'foodIncluded'),
        Gate_Closing_Time: getVal(d, 'gateClosingTime'),
      };

      Object.keys(mapped).forEach(k => mapped[k] === undefined && delete mapped[k]);
      setFormData(prev => ({ ...prev, ...mapped }));
  };

  // Fetch Columns Logic
  useEffect(() => {
    if (!propertyType) return;
    let type = "HouseFlatDetails";
    const pType = propertyType.toLowerCase();
    if (pType === "shop") type = "ShopDetails";
    if (pType === "commercial_land") type = "CommercialLandDetails";
    if (pType === "pg") type = "PgDetails";

    fetch(`/api/${type}/columns`)
      .then((res) => {
          if (!res.ok) throw new Error("Failed to load columns");
          return res.json();
      })
      .then((data) => {
        const excluded = ["Property_Id", "Property", "Location_Id", "Locations"];
        let filteredData = data.filter((col) => !excluded.includes(col));
        
        // Hide Lock_In_Period for sale listings
        if (listingType?.toLowerCase() === "sale") {
          filteredData = filteredData.filter((col) => col !== "Lock_In_Period");
        }
        
        const mappedFields = filteredData
          .map((col) => {
            let inputType = "text";
            if (col === "Type" && type === "PgDetails") inputType = "select";
            else if (col === "Rent_For_Type" && type === "PgDetails") inputType = "select";
            else if (["Food_Included", "Electricity"].includes(col)) inputType = "boolean";
            else if (col === "Gate_Closing_Time") inputType = "time24";
            else if (col === "Available_From") inputType = "date";
            else if (col === "Year_Built") inputType = "year";
            else if (col === "Description") inputType = "textarea";
            else if (
              col === "Config" ||
              col.toLowerCase().includes("area")||col.toLowerCase().includes("carpetArea") || col.toLowerCase().includes("bedroom") ||
              col.toLowerCase().includes("bathroom") || col.toLowerCase().includes("period") ||
              col.toLowerCase().includes("length") || col.toLowerCase().includes("width") ||
              col.toLowerCase().includes("floor")
            ) {
              inputType = "number";
            }
            else if (
              ["Facing", "Furnishing", "Water_Source", "Washroom_Type", "Sharing_Types", "Parking"].includes(col)
            ) {
              inputType = "select";
            }

            return { name: col, label: getFriendlyLabel(col), type: inputType };
          });
        setFields(mappedFields);
      })
      .catch(console.error);
  }, [propertyType, listingType]);

  // --- 4. Handlers ---
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    clearError(name);

    if (isRoomNumberField(name)) {
      setFormData((prev) => ({ ...prev, [name]: digitsOnly(value, ROOM_FIELD_MAX_LENGTH) }));
      return;
    }

    if (name === "Gate_Closing_Time" && value) {
      setFormData((prev) => ({ ...prev, [name]: value + ":00" }));
      return;
    }

    if (type === "number") {
      setFormData((prev) => ({ ...prev, [name]: normalizeNumericInput(value) }));
      return;
    }

    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleLocationChange = (e) => {
    const { name, value } = e.target;
    clearError(name);

    if (name === "Pin_Code") {
      setLocationData((prev) => ({
        ...prev,
        [name]: digitsOnly(value, PIN_CODE_MAX_LENGTH),
      }));
      return;
    }

    setLocationData((prev) => ({ ...prev, [name]: value }));
  };

  const areaUnitFactors = {
    square_foot: 1,
    square_meter: 10.7639104167097,
    acre: 43560,
    hectare: 107639.104167097
  };

  const convertAreaValue = (value, fromUnit, toUnit) => {
    if (value === "" || value === null || value === undefined) return value;
    const num = Number(value);
    if (Number.isNaN(num)) return value;
    const fromFactor = areaUnitFactors[fromUnit] ?? areaUnitFactors.square_foot;
    const toFactor = areaUnitFactors[toUnit] ?? areaUnitFactors.square_foot;
    const valueInSqFt = num * fromFactor;
    const converted = valueInSqFt / toFactor;
    return Number(converted.toFixed(6));
  };

  const handleUnitChange = (fieldName, newUnit) => {
    const prevUnit = unitData[fieldName] || "square_foot";
    if (prevUnit !== newUnit) {
      const currentVal = formData[fieldName];
      const converted = convertAreaValue(currentVal, prevUnit, newUnit);
      setFormData((prev) => ({ ...prev, [fieldName]: converted }));
    }
    setUnitData((prev) => ({ ...prev, [fieldName]: newUnit }));
  };

  const isAreaField = (fieldName) => ["Area", "Built_Up_Area", "Carpet_Area"].includes(fieldName);
  const ROOM_FIELD_MAX_LENGTH = 2;
  const PIN_CODE_MAX_LENGTH = 6;
    const ROOM_NUMBER_FIELDS = ["Config", "Bedrooms", "Bathrooms","Floor"];

  const isRoomNumberField = (fieldName) => ROOM_NUMBER_FIELDS.includes(fieldName);

  const digitsOnly = (value, maxLength) => {
    const digits = String(value ?? "").replace(/[^\d]/g, "");
    return typeof maxLength === "number" ? digits.slice(0, maxLength) : digits;
  };

  const normalizeNumericInput = (value) => {
    const next = String(value ?? "");
    if (!next) return "";
    if (next.startsWith("0.")) return next;
    if (/^0\d/.test(next)) {
      const stripped = next.replace(/^0+/, "");
      if (!stripped) return "0";
      return stripped.startsWith(".") ? `0${stripped}` : stripped;
    }
    return next;
  };

  const getNumericDisplayValue = (value) => {
    if (value === "" || value === null || value === undefined) return "";
    return value === 0 || value === "0" ? "" : value;
  };

  const prepareDraftPayload = () => {
    const clean = (val) => (val === "" || val === undefined) ? null : val;
    const cleanNum = (val) => (val === "" || val === undefined || val === null) ? null : Number(val);

    let pgTypeEnum = null;
    if (formData.Type === "boys") pgTypeEnum = 0;
    else if (formData.Type === "girls") pgTypeEnum = 1;
    else if (formData.Type === "coliving") pgTypeEnum = 2;

    const baseData = {
      ...fullDraftData,
      addressLine1: clean(locationData.Address_Line_1),
      addressLine2: clean(locationData.Address_Line_2),
      city: clean(locationData.City),
      state: clean(locationData.State),
      pinCode: clean(locationData.Pin_Code),
      country: clean(locationData.Country),

      title: clean(formData.Title),
      description: clean(formData.Description),
      availableFrom: clean(formData.Available_From),
      config: clean(formData.Config),
      bedrooms: cleanNum(formData.Bedrooms),
      bathrooms: cleanNum(formData.Bathrooms),
      area: cleanNum(formData.Built_Up_Area) || cleanNum(formData.Area),
      carpetArea: cleanNum(formData.Carpet_Area),
      facing: clean(formData.Facing),
      floor: cleanNum(formData.Floor),
      furnishing: clean(formData.Furnishing),
      lockInPeriod: cleanNum(formData.Lock_In_Period),
      waterSource: clean(formData.Water_Source),
      parking: clean(formData.Parking),
      electricity: formData.Electricity === true,
      length: cleanNum(formData.Length ?? formData.length),
      width: cleanNum(formData.Width ?? formData.width),
      // include alternate casing to match backend expectations
      Length: cleanNum(formData.Length ?? formData.length),
      Width: cleanNum(formData.Width ?? formData.width),
      pgType: pgTypeEnum,
      rentForType: clean(formData.Rent_For_Type),
      sharingTypes: clean(formData.Sharing_Types),
      washroomType: clean(formData.Washroom_Type),
      foodIncluded: formData.Food_Included === true,
      gateClosingTime: clean(formData.Gate_Closing_Time),
    };

    let nextData = { ...baseData };
    if (["house_flat", "shop"].includes(propertyType?.toLowerCase())) {
      nextData.yearBuilt = normalizeYearBuiltForApi(formData.Year_Built);
      nextData.carpetArea = cleanNum(formData.Carpet_Area);
    }

    return {
      draftId: effectiveDraftId,
      currentStep: "2",
      data: nextData
    };
  };

  const handleSaveDraft = async (isNavigating = false) => {
    if (!effectiveDraftId) {
      toast.error("No active draft found.");
      return;
    }

    try {
      const payload = prepareDraftPayload();
      
      // FIX: Use trusted ownership ID if available
      const userId = localStorage.getItem("draftOwnerId"); 
      if (userId) payload.ownerId = Number(userId);

      const result = await saveDraft(payload);

      if (result && result.draftId) {
        saveDraftId(result.draftId);
        return result.draftId;
      }
    } catch (err) {
      // --- SECURITY FIX: Handle 403 Forbidden ---
        if (err.status === 403) {
          toast.error("Session conflict: You cannot edit this draft. Please start over.");
          saveDraftId(null);
          localStorage.removeItem("draftId");
          localStorage.removeItem("draftOwnerId");
          navigate("/post-property"); // Restart flow
          return;
      }
      
      console.error("Error saving draft:", err);
      if (!isNavigating) toast.error(err.message || "Failed to save draft. Please check fields.");
    }
  };
  const onSaveConfirm = async () => {
    await handleSaveDraft(false);
    setShowSaveModal(false);
    navigate("/home");
  };
  const handleNext = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      console.log("Validation Failed", errors);
      const contentContainer = document.querySelector('.master-content');
      if (contentContainer) {
        contentContainer.scrollTop = 0;
      }
      return;
    }

    try {
      const savedId = await handleSaveDraft(true);
      if (savedId) {
        navigate(`/gmaps`, {
          state: { draftId: savedId, propertyType: propertyType },
        });
      }
    } catch (error) { }
  };

  // --- 5. Render Helpers ---
  const renderAsterisk = (fieldName, currentValue) => {
    if (isRequiredField(fieldName) && !currentValue) {
      return <span style={{ color: 'red' }}> *</span>;
    }
    return null;
  };

  const renderFieldInput = (field) => {
    const isError = !!errors[field.name];
    const inputClass = isError ? "input-error" : "";

    const wrap = (children) => (
      <div className="validation-wrapper">
        {isError && <div className="error-popper">{errors[field.name]}</div>}
        {children}
      </div>
    );

    switch (field.type) {
      case "select":
        return wrap(
          <select
            name={field.name}
            value={formData[field.name] || ""}
            onChange={handleChange}
            className={inputClass}
          >
            <option value="">Select {field.label}</option>
            {renderSelectOptions(field)}
          </select>
        );

      case "boolean":
        return wrap(
          <select
            name={field.name}
            value={formData[field.name] === true ? "true" : formData[field.name] === false ? "false" : ""}
            onChange={(e) =>
              handleChange({ target: { name: field.name, value: e.target.value === "true" ? true : false } })
            }
            className={inputClass}
          >
            <option value="">Select {field.label}</option>
            <option value="true">Available</option>
            <option value="false">Not Available</option>
          </select>
        );

      case "time24":
        return renderFriendlyTimePicker();

      case "date":
        return wrap(
          <div className="year-picker">
            <input
              ref={(el) => { dateInputRefs.current[field.name] = el; }}
              type="date"
              name={field.name}
              value={formData[field.name] || ""}
              onChange={handleChange}
              className={`year-input availability-date-input ${inputClass}`.trim()}
            />
            <button
              type="button"
              className="year-picker-btn"
              onClick={() => {
                const dateInput = dateInputRefs.current[field.name];
                if (!dateInput) return;
                if (typeof dateInput.showPicker === "function") {
                  dateInput.showPicker();
                } else {
                  dateInput.focus();
                }
              }}
              aria-label={`Pick ${field.label}`}
            >
              <i className="fa fa-calendar"></i>
            </button>
          </div>
        );

      case "year":
        return wrap(
          <div className="year-picker" ref={yearPickerRef}>
            <input
              type="text"
              inputMode="numeric"
              name={field.name}
              value={formData[field.name] || ""}
              onChange={(e) => {
                clearError(field.name);
                const next = String(e.target.value ?? "").replace(/[^\d]/g, "").slice(0, 4);
                setFormData((prev) => ({ ...prev, [field.name]: next }));
              }}
              onFocus={() => setIsYearPickerOpen(true)}
              onBlur={(e) => {
                const next = String(e.target.value ?? "").replace(/[^\d]/g, "").slice(0, 4);
                if (next) {
                  const numYear = Number(next);
                  if (!/^\d{4}$/.test(next) || Number.isNaN(numYear) || numYear < 1800 || numYear > CURRENT_YEAR) {
                    setErrors((prev) => ({ ...prev, [field.name]: `Enter a valid year (1800-${CURRENT_YEAR})` }));
                  }
                }
              }}
              placeholder="YYYY"
              className={`year-input ${inputClass}`}
            />

            <button
              type="button"
              className="year-picker-btn"
              onClick={() => setIsYearPickerOpen((v) => !v)}
              aria-label="Pick year"
            >
              <i className="fa fa-calendar"></i>
            </button>

            {isYearPickerOpen && (
              <div className="year-picker-dropdown" role="listbox" aria-label="Year options">
                {Array.from({ length: (CURRENT_YEAR - 1800) + 1 }, (_, idx) => String(CURRENT_YEAR - idx)).map((y) => (
                  <button
                    type="button"
                    key={y}
                    className={`year-picker-option ${String(formData[field.name] || "") === y ? "selected" : ""}`}
                    onClick={() => {
                      clearError(field.name);
                      setFormData((prev) => ({ ...prev, [field.name]: y }));
                      setIsYearPickerOpen(false);
                    }}
                    role="option"
                    aria-selected={String(formData[field.name] || "") === y}
                  >
                    {y}
                  </button>
                ))}
              </div>
            )}
          </div>
        );

      case "number":
        if (isAreaField(field.name)) {
          return wrap(
            <div className="area-field-wrapper">
              <input
                type="number"
                name={field.name}
                value={getNumericDisplayValue(formData[field.name])}
                onChange={handleChange}
                min="0"
                className={`area-input ${inputClass}`}
                placeholder={getPlaceholder(field.name)}
                onBlur={(e) => {
                  if (e.target.value === '' || e.target.value === null) {
                    setFormData((prev) => ({ ...prev, [field.name]: 0 }));
                  }
                }}
              />
              <select
                value={unitData[field.name] || "square_foot"}
                onChange={(e) => handleUnitChange(field.name, e.target.value)}
                className="area-unit-select"
              >
                <option value="square_foot">Sq Ft</option>
                <option value="square_meter">Sq Meter</option>
                <option value="acre">Acre</option>
                <option value="hectare">Hectare</option>
              </select>
            </div>
          );
        }
        if (isRoomNumberField(field.name)) {
          return wrap(
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={ROOM_FIELD_MAX_LENGTH}
              name={field.name}
              value={getNumericDisplayValue(formData[field.name])}
              onChange={handleChange}
              className={inputClass}
              placeholder={getPlaceholder(field.name)}
            />
          );
        }
        return wrap(
          <input
            type="number"
            name={field.name}
            value={getNumericDisplayValue(formData[field.name])}
            onChange={handleChange}
            min="0"
            className={inputClass}
            placeholder={getPlaceholder(field.name)}
          />
        );

      case "textarea":
        return wrap(
          <textarea
            name={field.name}
            value={formData[field.name] || ""}
            onChange={handleChange}
            placeholder={getPlaceholder(field.name)}
            rows={4}
            className={inputClass}
          />
        );

      default:
        if (isRoomNumberField(field.name)) {
          return wrap(
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={ROOM_FIELD_MAX_LENGTH}
              name={field.name}
              value={getNumericDisplayValue(formData[field.name])}
              onChange={handleChange}
              placeholder={getPlaceholder(field.name)}
              className={inputClass}
            />
          );
        }
        return wrap(
          <input
            type="text"
            name={field.name}
            value={formData[field.name] || ""}
            onChange={handleChange}
            placeholder={getPlaceholder(field.name)}
            className={inputClass}
          />
        );
    }
  };

  const renderFriendlyTimePicker = () => {
    const convertTo24Hour = (time12) => {
      if (!time12) return "";
      const match = time12.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
      if (!match) return "";
      let [, hours, minutes, ampm] = match;
      hours = parseInt(hours);
      if (ampm.toUpperCase() === "PM" && hours !== 12) hours += 12;
      else if (ampm.toUpperCase() === "AM" && hours === 12) hours = 0;
      return `${String(hours).padStart(2, "0")}:${minutes}`;
    };

    const timeInputValue = formData.Gate_Closing_Time ? formData.Gate_Closing_Time.substring(0, 5) : "";
    const presets = ["09:00 PM", "10:00 PM", "11:00 PM", "12:00 AM"];
    const fieldName = "Gate_Closing_Time";
    const isError = !!errors[fieldName];

    return (
      <div className="validation-wrapper">
        {isError && <div className="error-popper">{errors[fieldName]}</div>}

        <div className="time-picker-wrapper">
          <input
            type="time"
            value={timeInputValue}
            onChange={(e) => {
              clearError(fieldName);
              setFormData(prev => ({ ...prev, [fieldName]: e.target.value + ":00" }))
            }}
            className={`time-input ${isError ? "input-error" : ""}`}
            style={{ fontFamily: 'monospace' }}
          />
          <div className="time-presets">
            {presets.map((t) => (
              <button
                type="button"
                key={t}
                onClick={() => {
                  clearError(fieldName);
                  setFormData(prev => ({ ...prev, [fieldName]: convertTo24Hour(t) + ":00" }))
                }}
                className="time-chip"
              >
                {t}
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  };

  const renderSelectOptions = (field) => {
    switch (field.name) {
      case "Type": return <><option value="boys">Boys</option><option value="girls">Girls</option><option value="coliving">Co-living</option></>;
      case "Rent_For_Type": return <><option value="monthly">Monthly</option><option value="weekly">Weekly</option><option value="daily">Daily</option></>;
      case "Facing": return <><option value="North">North</option><option value="South">South</option><option value="East">East</option><option value="West">West</option><option value="North-East">North-East</option><option value="North-West">North-West</option><option value="South-East">South-East</option><option value="South-West">South-West</option></>;
      case "Furnishing": return <><option value="Unfurnished">Unfurnished</option><option value="Semi-furnished">Semi-furnished</option><option value="Fully furnished">Fully furnished</option></>;
      case "Water_Source": return <><option value="Corporation">Corporation</option><option value="Borewell">Borewell</option><option value="Both">Both</option></>;
      case "Washroom_Type": return <><option value="Attached">Attached</option><option value="Common">Common</option><option value="Both">Both</option></>;
      case "Sharing_Types": return <><option value="Single">Single</option><option value="Double">Double</option><option value="Triple">Triple</option></>;
      case "Parking": return <><option value="Two_Wheeler">Two Wheeler</option><option value="Four_Wheeler">Four Wheeler</option><option value="Both">Both</option><option value="Not_Available">Not Available</option></>;
      default: return null;
    }
  };

  return (
    <>
      <MasterLayout
        title="Add Details"
        onBack={() => navigate("/post-property", { state: { draftId: effectiveDraftId } })} 
        onSaveDraft={() => setShowSaveModal(true)}
        onNext={handleNext}
      >
        <form className="add-property-form" onSubmit={handleNext}>

          {/* SECTION 1: LOCATION */}
          <div className="form-section">
            <h3>Location Details</h3>
            <div className="form-grid">
              <div className="form-field">
                <label>Address {renderAsterisk("Address_Line_1", locationData.Address_Line_1)}</label>
                <div className="validation-wrapper">
                  {errors.Address_Line_1 && <div className="error-popper">{errors.Address_Line_1}</div>}
                  <input type="text" name="Address_Line_1" value={locationData.Address_Line_1} onChange={handleLocationChange} placeholder={getPlaceholder("Address_Line_1")} className={errors.Address_Line_1 ? "input-error" : ""} />
                </div>
              </div>

              <div className="form-field">
                <label>Locality / Area {renderAsterisk("Address_Line_2", locationData.Address_Line_2)}</label>
                <input type="text" name="Address_Line_2" value={locationData.Address_Line_2} onChange={handleLocationChange} placeholder={getPlaceholder("Address_Line_2")} />
              </div>

              <div className="form-field">
                <label>City {renderAsterisk("City", locationData.City)}</label>
                <div className="validation-wrapper">
                  {errors.City && <div className="error-popper">{errors.City}</div>}
                  <input type="text" name="City" value={locationData.City} onChange={handleLocationChange} placeholder={getPlaceholder("City")} className={errors.City ? "input-error" : ""} />
                </div>
              </div>

              <div className="form-field">
                <label>Pin Code {renderAsterisk("Pin_Code", locationData.Pin_Code)}</label>
                <div className="validation-wrapper">
                  {errors.Pin_Code && <div className="error-popper">{errors.Pin_Code}</div>}
                  <input type="text" inputMode="numeric" pattern="[0-9]*" maxLength={PIN_CODE_MAX_LENGTH} name="Pin_Code" value={locationData.Pin_Code} onChange={handleLocationChange} placeholder={getPlaceholder("Pin_Code")} className={errors.Pin_Code ? "input-error" : ""} />
                </div>
              </div>

              <div className="form-field">
                <label>State</label>
                  <input type="text" name="State" value={locationData.State} readOnly className="readonly-field" />
              </div>

              <div className="form-field">
                <label>Country</label>
                <input type="text" name="Country" value={locationData.Country} readOnly className="readonly-field" />
              </div>
            </div>
          </div>

          {/* SECTION 2: DYNAMIC DETAILS */}
          <div className="form-section">
            <h3>Property Details</h3>
            <div className="form-grid">
              {fields.map((field) => (
                <div key={field.name} className="form-field">
                  <label>
                    {getFriendlyLabel(field.name)}
                    {renderAsterisk(field.name, formData[field.name])}
                  </label>
                  {field.name === "Gate_Closing_Time" ? renderFriendlyTimePicker() : renderFieldInput(field)}
                </div>
              ))}
            </div>
          </div>
        </form>
      </MasterLayout>
      <ConfirmModal
        open={showSaveModal}
        title="Save as Draft?"
        message="Your property will be saved in draft. You can continue by clicking on your user profile."
        onCancel={() => setShowSaveModal(false)}
        onConfirm={onSaveConfirm}
        confirmText="OK"
        confirmClass="primary"
      />
    </>
  );
};

export default AddProperty;
