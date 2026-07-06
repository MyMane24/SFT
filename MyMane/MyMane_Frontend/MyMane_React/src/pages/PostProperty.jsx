import React, { useEffect, useState } from "react";
import MasterLayout from "../components/Layout/MasterLayout";
import "../styles/MasterLayout.css";
import "../styles/PostProperty.css";
import { useNavigate, useLocation } from "react-router-dom";
import { useDraft } from "../context/DraftContext";
import { toast } from "react-toastify";
import { saveDraft, getDraft } from "../services/DraftService";

const PostProperty = () => {
  const [propertyTypes, setPropertyTypes] = useState([]);
  const [listingTypes, setListingTypes] = useState([]);
  const [selectedPropertyType, setSelectedPropertyType] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");
  
  const [ownerId, setOwnerId] = useState(null);

  const [fullDraftData, setFullDraftData] = useState({});

  const [pricing, setPricing] = useState({
    rent: "",
    deposit: "",
    lease_amount: "",
    lease_duration: "",
    sale_price: "",
    negotiable: false
  });
  
  const [errors, setErrors] = useState({});
  const { draftId, saveDraftId } = useDraft();
  const navigate = useNavigate();
  const location = useLocation();
  
  const stateDraftId = location.state?.draftId;
  
  // FIX: Prioritize Navigation State (from Profile) over Context
  // This ensures "Continue Draft" loads the specific ID clicked, not a stale cached one.
  const effectiveDraftId = stateDraftId || draftId;

  // --- Helper to safely get data regardless of Case ---
  const getVal = (obj, key) => {
    if (!obj) return null;
    return obj[key] ?? obj[key.charAt(0).toUpperCase() + key.slice(1)] ?? null;
  };

  // --- Effects ---

  // 1. Capture Owner ID
  useEffect(() => {
    // Priority: Navigation State > LocalStorage
    if (location.state?.ownerId) {
        setOwnerId(location.state.ownerId);
    } else {
        const storedUser = localStorage.getItem("user") || localStorage.getItem("currentUser");
        if (storedUser) {
            try {
                const parsed = JSON.parse(storedUser);
                const id = parsed.Id || parsed.id || parsed.user_Id || parsed.userId; 
                setOwnerId(id);
            } catch (e) { console.error("Error parsing user from storage", e); }
        }
    }
  }, [location.state]);

  // 2. Sync draftId from navigation state into Context
  useEffect(() => {
    if (stateDraftId && stateDraftId !== draftId) {
      saveDraftId(stateDraftId);
    }
  }, [stateDraftId, draftId, saveDraftId]);

  // 3. Auto-reset negotiable logic
  useEffect(() => {
    if (!pricing) return;
    const requiredFilled =
      (selectedStatus === "rent" && pricing.deposit && pricing.rent) ||
      (selectedStatus === "lease" && pricing.lease_amount && pricing.lease_duration) ||
      (selectedStatus === "buy" && pricing.sale_price);

    if (!requiredFilled && pricing.negotiable) {
      setPricing((prev) => ({ ...prev, negotiable: false }));
    }
  }, [selectedStatus, pricing.rent, pricing.deposit, pricing.lease_amount, pricing.lease_duration, pricing.sale_price]); 

  // 4. Fetch Dropdowns
  useEffect(() => {
    fetch("/api/PropertyType").then((res) => res.json()).then(setPropertyTypes).catch(() => {});
    fetch("/api/ListingType").then((res) => res.json()).then(setListingTypes).catch(() => {});
  }, []);

  // 5. Load Draft Data
  useEffect(() => {
    // A. Explicit Reset requested (Create New)
    if (location.state?.resetDraft) {
      saveDraftId(null);
      setFullDraftData({});
      setSelectedPropertyType("");
      setSelectedStatus("");
      setPricing({
        rent: "", deposit: "", lease_amount: "", lease_duration: "", sale_price: "", negotiable: false
      });
      // Do not return early, allow component to render in "New" state
      // Just clear history state to prevent loops
      window.history.replaceState({}, document.title);
      return; 
    }

    // B. Load existing draft
    if (effectiveDraftId) {
      getDraft(effectiveDraftId).then((draft) => {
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

          // Use the ownerId passed from navigation if available (trusted), else session
          const trustedOwnerId = location.state?.ownerId;
          const expectedOwnerId = trustedOwnerId || currentUserId;

          if (expectedOwnerId && draft.ownerId && String(draft.ownerId) !== String(expectedOwnerId)) {
              console.warn("Draft ownership mismatch (Step 1). Clearing state.");
              saveDraftId(null); 
              localStorage.removeItem("draftId");
              localStorage.removeItem("draftOwnerId");
              // Do not navigate, just let the form reset to empty
              return; 
          }
          // -------------------------------------

          setFullDraftData(draft.data || {});

          const pType = draft.propertyTypeName || getVal(draft, 'propertyTypeName') || (draft.data && getVal(draft.data, 'propertyTypeName'));
          const lType = draft.listingTypeName || getVal(draft, 'listingTypeName') || (draft.data && getVal(draft.data, 'listingTypeName'));

          if (pType) setSelectedPropertyType(pType);
          if (lType) setSelectedStatus(lType);
          
          if (draft.data) {
            const d = draft.data;
            setPricing({
              rent: getVal(d, 'rent') || "",
              deposit: getVal(d, 'deposit') || "",
              lease_amount: getVal(d, 'leaseAmount') || "",
              lease_duration: getVal(d, 'leaseDuration') || "",
              sale_price: getVal(d, 'salePrice') || "",
              negotiable: getVal(d, 'isNegotiable') ?? false
            });
          }
        }
      }).catch((err) => {
          console.error("Failed to load draft", err);
          // If draft not found (404), allow user to start fresh
          if(err.status === 404) {
             saveDraftId(null);
          }
      });
    }
  }, [effectiveDraftId, location.state]);

  // --- Handlers ---

  const clearError = (field) => {
    setErrors((prev) => {
      const newErrors = { ...prev };
      delete newErrors[field]; 
      return newErrors;
    });
  };

  const handlePropertyTypeChange = (value) => {
    setSelectedPropertyType(value);
    clearError("propertyType");
    if (value.toLowerCase() === "pg") setSelectedStatus("rent");
    else setSelectedStatus("");
    
    setPricing({
        rent: "", deposit: "", lease_amount: "", lease_duration: "", sale_price: "", negotiable: false
    });
  };

  const handleStatusChange = (value) => {
    setSelectedStatus(value);
    clearError("status");
    setPricing({
        rent: "", deposit: "", lease_amount: "", lease_duration: "", sale_price: "", negotiable: false
    });
  };

  const handlePricingChange = (field, value) => {
    setPricing((prev) => ({ ...prev, [field]: value }));
    if (value) clearError(field);
  };

  const isStatusDisabled = () => !selectedPropertyType || selectedPropertyType.toLowerCase() === "pg";

  const prepareDraftPayload = (idOverride) => {
    const finalDraftId = idOverride !== undefined ? idOverride : effectiveDraftId;
    const baseData = { ...fullDraftData };

    return {
      draftId: finalDraftId || null,
      ownerId: ownerId || 0,
      currentStep: "1",
      data: {
        ...baseData,
        propertyTypeName: selectedPropertyType,
        listingTypeName: selectedStatus,
        rent: pricing.rent ? Number(pricing.rent) : null,
        deposit: pricing.deposit ? Number(pricing.deposit) : null,
        leaseAmount: pricing.lease_amount ? Number(pricing.lease_amount) : null,
        leaseDuration: pricing.lease_duration ? Number(pricing.lease_duration) : null,
        salePrice: pricing.sale_price ? Number(pricing.sale_price) : null,
        isNegotiable: pricing.negotiable || false
      }
    };
  };

  const validateForm = () => {
    const newErrors = {};
    let isValid = true;

    if (!selectedPropertyType) {
      newErrors.propertyType = "Property Type is required";
      isValid = false;
    }
    if (!selectedStatus && selectedPropertyType) {
      newErrors.status = "Status is required";
      isValid = false;
    }

    if (selectedStatus === "rent") {
      if (!pricing.deposit) { newErrors.deposit = "Deposit is required"; isValid = false; }
      if (!pricing.rent) { newErrors.rent = "Rent is required"; isValid = false; }
    }
    else if (selectedStatus === "lease") {
      if (!pricing.lease_amount) { newErrors.lease_amount = "Amount is required"; isValid = false; }
      if (!pricing.lease_duration) { newErrors.lease_duration = "Duration is required"; isValid = false; }
    }
    else if (selectedStatus === "buy") {
      if (!pricing.sale_price) { newErrors.sale_price = "Price is required"; isValid = false; }
    }

    setErrors(newErrors);
    return isValid;
  };

  const handleNext = () => {
    if (!validateForm()) {
      console.log("Validation failed", errors);
      return;
    }

    if (!ownerId) {
      toast.error("User session invalid. Please log in again.");
      return;
    }

    // Resolve draft ID at Runtime
    let runtimeDraftId = draftId;
    
    // Explicit New Draft (Reset)
    if (location.state?.resetDraft) {
        runtimeDraftId = null;
    } 
    // Fallback if not resetting
    else if (!runtimeDraftId) {
        runtimeDraftId = location.state?.draftId;
        if (!runtimeDraftId) {
            const stored = localStorage.getItem("draftId");
            if (stored) runtimeDraftId = Number(stored);
        }
    }

    const payload = prepareDraftPayload(runtimeDraftId);

    saveDraft(payload)
      .then((data) => {
        if (data.draftId) {
          saveDraftId(data.draftId);
          navigate("/addproperty", {
            state: {
              draftId: data.draftId,
              currentStep: "1",
              propertyType: selectedPropertyType,
              status: selectedStatus,
            },
          });
        }
      })
      .catch((err) => {
          console.error(err);
          // Handle Session Conflict (403)
           if (err.status === 403) {
             toast.error("Session Conflict: You cannot modify this draft. A new one will be created.");
             saveDraftId(null);
             localStorage.removeItem("draftId");
             localStorage.removeItem("draftOwnerId");
             // Retry with null ID or just stay on page for user to click next again
          } else {
             toast.error(err.message || "Error saving progress.");
          }
      });
  };

  return (
    <MasterLayout
      title="Post Property"
      onClose={() => navigate("/home/")} 
      onNext={handleNext}
    >
      <div className="post-property-main-wrapper">
        <div className="post-property-container">
          
          <div className="form-row">
            {/* PROPERTY TYPE */}
            <div className="form-col">
              <label className="label">
                Property Type 
                {!selectedPropertyType && <span style={{color:'red'}}> *</span>}
              </label>
              <div className="validation-wrapper">
                {errors.propertyType && <div className="error-popper">{errors.propertyType}</div>}
                <div className="dropdown-wrapper">
                  <select
                    className={`dropdown ${errors.propertyType ? 'input-error' : ''}`}
                    value={selectedPropertyType}
                    onChange={(e) => handlePropertyTypeChange(e.target.value)}
                  >
                    <option value="">Select Property Type</option>
                     {propertyTypes.map((type) => (
                        <option key={type.id} value={type.name}>{type.name.charAt(0).toUpperCase() + type.name.slice(1)}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* PROPERTY STATUS */}
            <div className="form-col">
              <label className="label">
                Property Status
                {!selectedStatus && <span style={{color:'red'}}> *</span>}
              </label>
              <div className="validation-wrapper">
                {errors.status && <div className="error-popper">{errors.status}</div>}
                <div className="dropdown-wrapper">
                  <select
                    className={`dropdown ${errors.status ? 'input-error' : ''}`}
                    value={selectedStatus}
                    onChange={(e) => handleStatusChange(e.target.value)}
                    disabled={isStatusDisabled()}
                  >
                    <option value="">Select Property Status</option>
                    {listingTypes.map((status) => (
                      <option key={status.id} value={status.name}>{status.name}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>

          {!selectedStatus && (
            <div className="benefits-section">
              <h4 className="benefits-header">Why Post with MyMane?</h4>
              <div className="benefits-grid">
                <div className="benefit-card">
                  <span className="benefit-icon">⚡</span>
                  <h5>Fast Closure</h5>
                  <p>80% of properties are rented within 7 days.</p>
                </div>
                <div className="benefit-card">
                  <span className="benefit-icon">🛡️</span>
                  <h5>Verified Tenants</h5>
                  <p>We screen every lead so you don't have to.</p>
                </div>
                <div className="benefit-card">
                  <span className="benefit-icon">💰</span>
                  <h5>Zero Brokerage</h5>
                  <p>Save money by connecting directly with seekers.</p>
                </div>
              </div>
            </div>
          )}

          {selectedStatus && (
            <div className="pricing-section">
              <h3 className="pricing-title">Pricing Details</h3>

              {/* RENT */}
              {selectedStatus === "rent" && (
                <div className="form-row">
                  <div className="form-col">
                    <label className="label">
                      Deposit
                      {!pricing.deposit && <span style={{color:'red'}}> *</span>}
                    </label>
                    <div className="validation-wrapper">
                      {errors.deposit && <div className="error-popper">{errors.deposit}</div>}
                      <div className="input-with-unit">
                        <input
                          type="number"
                          min="0"
                          className={`input-field ${errors.deposit ? 'input-error' : ''}`}
                          value={pricing.deposit}
                          onChange={(e) => handlePricingChange("deposit", e.target.value)}
                        />
                        <span className="unit">₹</span>
                      </div>
                    </div>
                  </div>
                  <div className="form-col">
                    <label className="label">
                      Rent
                      {!pricing.rent && <span style={{color:'red'}}> *</span>}
                    </label>
                    <div className="validation-wrapper">
                      {errors.rent && <div className="error-popper">{errors.rent}</div>}
                      <div className="input-with-unit">
                        <input
                          type="number"
                          min="0"
                          className={`input-field ${errors.rent ? 'input-error' : ''}`}
                          value={pricing.rent}
                          onChange={(e) => handlePricingChange("rent", e.target.value)}
                        />
                        <span className="unit">₹</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* LEASE */}
              {selectedStatus === "lease" && (
                <div className="form-row">
                  <div className="form-col">
                    <label className="label">
                      Lease Amount
                      {!pricing.lease_amount && <span style={{color:'red'}}> *</span>}
                    </label>
                    <div className="validation-wrapper">
                      {errors.lease_amount && <div className="error-popper">{errors.lease_amount}</div>}
                      <div className="input-with-unit">
                        <input
                          type="number"
                          min="0"
                          className={`input-field ${errors.lease_amount ? 'input-error' : ''}`}
                          value={pricing.lease_amount}
                          onChange={(e) => handlePricingChange("lease_amount", e.target.value)}
                        />
                        <span className="unit">₹</span>
                      </div>
                    </div>
                  </div>
                  <div className="form-col">
                    <label className="label">
                      Duration
                      {!pricing.lease_duration && <span style={{color:'red'}}> *</span>}
                    </label>
                    <div className="validation-wrapper">
                      {errors.lease_duration && <div className="error-popper">{errors.lease_duration}</div>}
                      <div className="input-with-unit">
                        <input
                          type="number"
                          min="0"
                          className={`input-field ${errors.lease_duration ? 'input-error' : ''}`}
                          value={pricing.lease_duration}
                          onChange={(e) => handlePricingChange("lease_duration", e.target.value)}
                        />
                        <span className="unit">Months</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* SALE */}
              {selectedStatus === "buy" && (
                <div className="form-row">
                  <div className="form-col">
                    <label className="label">
                      Price
                      {!pricing.sale_price && <span style={{color:'red'}}> *</span>}
                    </label>
                    <div className="validation-wrapper">
                      {errors.sale_price && <div className="error-popper">{errors.sale_price}</div>}
                      <div className="input-with-unit">
                        <input
                          type="number"
                          min="0"
                          className={`input-field ${errors.sale_price ? 'input-error' : ''}`}
                          value={pricing.sale_price}
                          onChange={(e) => handlePricingChange("sale_price", e.target.value)}
                        />
                        <span className="unit">₹</span>
                      </div>
                    </div>
                  </div>
                  <div className="form-col"></div>
                </div>
              )}

              <div className="form-field checkbox-field">
                <label>
                  <input
                    type="checkbox"
                    checked={pricing.negotiable}
                    disabled={Object.keys(errors).length > 0} 
                    onChange={(e) => handlePricingChange("negotiable", e.target.checked)}
                  />
                  Negotiable
                </label>
              </div>

            </div>
          )}
        </div>
      </div>
    </MasterLayout>
  );
};

export default PostProperty;
