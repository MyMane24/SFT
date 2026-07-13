import React, { useEffect, useState } from "react";
import { toast } from "react-toastify";
import MasterLayout from "../components/Layout/MasterLayout";
import ConfirmModal from "../Modal/ConfirmModal"
import ManeLoader from "../Modal/ManeLoader";
import { useNavigate, useLocation, useParams } from 'react-router-dom';
import "../styles/PreferencesPage.css";
import { useDraft } from "../context/DraftContext";
import { saveDraft, getDraft } from "../services/DraftService";

const normalizeToken = (value) =>
  String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");

const normalizePropertyTypeValue = (value) => {
  const normalized = normalizeToken(value);
  if (normalized === "1") return "house_flat";
  if (normalized === "2") return "shop";
  if (normalized === "3") return "commercial_land";
  if (normalized === "4") return "pg";
  if (normalized === "house" || normalized === "flat" || normalized === "house_flat_details") return "house_flat";
  if (normalized === "commercial") return "commercial_land";
  return normalized;
};

const normalizeListingTypeValue = (value) => {
  const normalized = normalizeToken(value);
  if (normalized === "1") return "rent";
  if (normalized === "2") return "lease";
  if (normalized === "3") return "sale";
  return normalized;
};
const getPreferenceId = (pref) => pref.PreferenceId ?? pref.preferenceId;
const getPreferenceCategory = (pref) => {
  const raw = pref?.category ?? pref?.Category ?? pref?.categoryName ?? pref?.CategoryName;
  const normalized = normalizeToken(raw);
  if (normalized === "0" || normalized === "tenant") return "Tenant";
  if (normalized === "1" || normalized === "food") return "Food";
  return "";
};

export default function PreferencesPage({ onClose }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { propertyId } = useParams();

  const { draftId, saveDraftId } = useDraft();
  const stateDraftId = location.state?.draftId;
  
  // FIX: Priority Swap
  const effectiveDraftId = stateDraftId || draftId;
  
  const isDraftMode = !propertyId || propertyId === "0";

  const [showSaveModal, setShowSaveModal] = useState(false);

  const [loading, setLoading] = useState(true);
  const [preferences, setPreferences] = useState([]);
  const [amenities, setAmenities] = useState([]);
  const [selectedPreferenceIds, setSelectedPreferenceIds] = useState(new Set());
  const [selectedAmenityIds, setSelectedAmenityIds] = useState(new Set());
  
  const [fullDraftData, setFullDraftData] = useState({});
  const [postingConfig, setPostingConfig] = useState({
    propertyType: location.state?.propertyType || "",
    listingType: location.state?.status || ""
  });

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        // Load Lookups
        const [prefsRes, amensRes] = await Promise.all([
          fetch('/api/Preferences'),
          fetch('/api/Amenities')
        ]);
        
        if (prefsRes.ok) {
            const prefs = await prefsRes.json();
            setPreferences(prefs);
        }
        if (amensRes.ok) {
            const amens = await amensRes.json();
            setAmenities(amens);
        }

        // Load Selections
        if (isDraftMode && effectiveDraftId) {
          if (stateDraftId && stateDraftId !== draftId) saveDraftId(stateDraftId);

          const draft = await getDraft(effectiveDraftId);
          if (draft) {
             // --- SECURITY FIX START ---
             const storedUser = localStorage.getItem("user") || localStorage.getItem("currentUser");
             let currentUserId = null;
             if (storedUser) {
                 try {
                     const parsed = JSON.parse(storedUser);
                     currentUserId = parsed.Id || parsed.id || parsed.user_Id || parsed.userId; 
                 } catch(e) {}
             }

             const trustedOwnerId = location.state?.ownerId;
             const expectedOwnerId = trustedOwnerId || currentUserId;

             if (expectedOwnerId && draft.ownerId && String(draft.ownerId) !== String(expectedOwnerId)) {
                 console.warn("Draft ownership mismatch (Step 4).");
                 saveDraftId(null);
                 localStorage.removeItem("draftId");
                 localStorage.removeItem("draftOwnerId");
                 navigate("/post-property");
                 return;
             }
             // --- SECURITY FIX END ---

             if (draft.data) {
                setFullDraftData(draft.data);
                setPostingConfig({
                  propertyType: draft.propertyTypeName ?? draft.data.propertyTypeName ?? draft.data.PropertyTypeName ?? "",
                  listingType: draft.listingTypeName ?? draft.data.listingTypeName ?? draft.data.ListingTypeName ?? ""
                });

                const storedPrefs = draft.data.preferenceIds || draft.data.PreferenceIds;
                const storedAmens = draft.data.amenityIds || draft.data.AmenityIds;

                if (storedPrefs) setSelectedPreferenceIds(new Set(storedPrefs));
                if (storedAmens) setSelectedAmenityIds(new Set(storedAmens));
             }
          }
        } else if (propertyId && !isDraftMode) {
            // Edit Mode
            const [propPrefsRes, propAmensRes, propertyRes] = await Promise.all([
              fetch(`/api/PropertyPreferences/${propertyId}`),
              fetch(`/api/PropertyAmenities/${propertyId}`),
              fetch(`/api/Properties/${propertyId}`)
            ]);

            if (propPrefsRes.ok) {
              const propPrefs = await propPrefsRes.json();
              setSelectedPreferenceIds(new Set(propPrefs.map(pp => pp.preferenceId ?? pp.PreferenceId)));
            }
            if (propAmensRes.ok) {
              const propAmens = await propAmensRes.json();
              setSelectedAmenityIds(new Set(propAmens.map(pa => pa.amenity_Id ?? pa.AmenityId)));
            }

            if (propertyRes.ok) {
              const property = await propertyRes.json();
              setPostingConfig({
                propertyType:
                  property.propertyTypeName ??
                  property.property_Type ??
                  property.propertyType ??
                  property.property_Type_Id ??
                  property.propertyTypeId ??
                  "",
                listingType:
                  property.listingTypeName ??
                  property.listing_Type ??
                  property.listingType ??
                  property.listing_Type_Id ??
                  property.listingTypeId ??
                  ""
              });
            }
        }
      } catch (e) {
        console.error(e);
        if (e.status === 403 || e.status === 404) {
            saveDraftId(null);
            localStorage.removeItem("draftId");
            localStorage.removeItem("draftOwnerId");
            navigate("/post-property");
            return;
        }
        toast.error("Failed to load data.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [propertyId, effectiveDraftId, isDraftMode]);

  const selectSinglePreference = (category, prefId) => {
    if (prefId === null || prefId === undefined) return;
    setSelectedPreferenceIds(prev => {
      const next = new Set(prev);

      preferences.forEach((pref) => {
        if (getPreferenceCategory(pref) !== category) return;
        const id = getPreferenceId(pref);
        if (id === null || id === undefined) return;
        next.delete(id);
      });

      next.add(prefId);
      return next;
    });
  };

  const toggleAmenity = (amenId) => {
    setSelectedAmenityIds(prev => {
      const next = new Set(prev);
      if (next.has(amenId)) next.delete(amenId); else next.add(amenId);
      return next;
    });
  };

  const groupPrefs = preferences.reduce((acc, p) => {
    const catName = getPreferenceCategory(p);
    if (!catName) return acc;
    acc[catName] = acc[catName] || [];
    acc[catName].push(p);
    return acc;
  }, {});

  const normalizedPropertyType = normalizePropertyTypeValue(
    postingConfig.propertyType ??
    fullDraftData.propertyTypeName ??
    fullDraftData.PropertyTypeName ??
    location.state?.propertyType ??
    ""
  );

  const normalizedListingType = normalizeListingTypeValue(
    postingConfig.listingType ??
    fullDraftData.listingTypeName ??
    fullDraftData.ListingTypeName ??
    location.state?.status ??
    ""
  );

  const shouldShowTenantFoodSections = (() => {
    if (normalizedListingType === "sale") return false;
    if (!["rent", "lease"].includes(normalizedListingType)) return false;
    if (["house_flat", "shop", "commercial_land"].includes(normalizedPropertyType)) return true;
    if (normalizedPropertyType === "pg") return normalizedListingType === "rent";
    return false;
  })();

  useEffect(() => {
    if (!preferences.length) return;
    setSelectedPreferenceIds((prev) => {
      const next = new Set(prev);

      ["Tenant", "Food"].forEach((category) => {
        let hasSelected = false;
        preferences.forEach((pref) => {
          if (getPreferenceCategory(pref) !== category) return;
          const id = getPreferenceId(pref);
          if (id === null || id === undefined || !next.has(id)) return;
          if (!hasSelected) {
            hasSelected = true;
            return;
          }
          next.delete(id);
        });
      });

      return next.size === prev.size ? prev : next;
    });
  }, [preferences]);

  useEffect(() => {
    if (shouldShowTenantFoodSections) return;
    setSelectedPreferenceIds((prev) => {
      const next = new Set(prev);
      preferences.forEach((pref) => {
        const category = getPreferenceCategory(pref);
        if (category !== "Tenant" && category !== "Food") return;
        const id = getPreferenceId(pref);
        if (id === null || id === undefined) return;
        next.delete(id);
      });
      return next.size === prev.size ? prev : next;
    });
  }, [shouldShowTenantFoodSections, preferences]);

  const preferenceIdsToSave = Array.from(selectedPreferenceIds).filter((id) => {
    if (shouldShowTenantFoodSections) return true;
    const pref = preferences.find((item) => String(getPreferenceId(item)) === String(id));
    const category = pref ? getPreferenceCategory(pref) : "";
    return category !== "Tenant" && category !== "Food";
  });

  const handleSave = async ({ isNext = false } = {}) => {
    if (isDraftMode) {
    if (!effectiveDraftId) {
      toast.error("Session lost. Please start over.");
      return false;
    }
      try {
        const payload = {
            draftId: effectiveDraftId,
            currentStep: "4",
            data: {
                ...fullDraftData,
                preferenceIds: preferenceIdsToSave,
                amenityIds: Array.from(selectedAmenityIds)
            }
        };
        
        // Pass ownership explicitly
        const userId = localStorage.getItem("draftOwnerId"); 
        if (userId) payload.ownerId = Number(userId);

        const result = await saveDraft(payload);
        if (result && result.draftId) {
            saveDraftId(result.draftId);
            if (isNext) {
              navigate("/addphotos", { state: { draftId: result.draftId, entityType: "property" } });
            } else {
              toast.success("Draft saved successfully!");
            }
            return true; 
        }
      } catch (err) {
        console.error("Failed to save draft:", err);
        if (err.status === 403) {
          toast.error("Session conflict: You cannot edit this draft. Please start over.");
          saveDraftId(null);
          localStorage.removeItem("draftId");
          localStorage.removeItem("draftOwnerId");
          navigate("/post-property");
          return false;
        }
        toast.error(err.message || "Failed to save progress.");
        return false;
      }
    } else {
       // Edit Mode
      if (!propertyId) return toast.error('No property id provided.');
       try {
         const prefsPayload = preferenceIdsToSave.map(id => ({ property_Id: Number(propertyId), preferenceId: id }));
         const amensPayload = Array.from(selectedAmenityIds).map(id => ({ property_Id: Number(propertyId), amenity_Id: id }));

         await Promise.all([
           fetch('/api/PropertyPreferences/bulk', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(prefsPayload) }),
           fetch('/api/PropertyAmenities/bulk', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(amensPayload) })
         ]);
         
          if (isNext) navigate("/addphotos", { state: { entityType: "property", entityId: propertyId } });
          else toast.success("Saved successfully!");
          return true;
        } catch (e) { 
           toast.error(e.message || "Failed to save preferences.");
            return false;
        }
    }
  };

  const onSaveConfirm = async () => {
    const success = await handleSave({ isNext: false });
    setShowSaveModal(false);
    if (success) {
        navigate("/home");
    }
  };

  // Helper Component
  const SelectionCard = ({ label, isSelected, onClick, selectionType = "checkbox" }) => (
    <div 
        className={`selection-card ${isSelected ? 'active' : ''}`} 
        onClick={onClick}
        role={selectionType}
        aria-checked={isSelected}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onClick();
          }
        }}
    >
        <span className="card-label">{label}</span>
        <div className="card-check">
            {isSelected && <span className="check-icon">✓</span>}
        </div>
    </div>
  );

  return (
    <>
      <MasterLayout
        title="Preferences"
        onBack={() => isDraftMode
          ? navigate("/gmaps", { state: { draftId: effectiveDraftId } })
          : navigate(-1)
        } 
        onSaveDraft={() => setShowSaveModal(true)}
        onNext={() => handleSave({ isNext: true })}
      >
        <div className="preferences-container">
          {loading ? (
            <ManeLoader />
          ) : (
            <>
              {/* Tenant Preferences */}
              {shouldShowTenantFoodSections && groupPrefs["Tenant"] && (
                <div className="pref-section">
                  <h3 className="section-header"><span className="header-icon">👥</span> Preferred Tenants</h3>
                  <div className="cards-grid">
                    {groupPrefs["Tenant"].map(item => (
                      <SelectionCard 
                          key={getPreferenceId(item)}
                          label={item.Value ?? item.value}
                          isSelected={selectedPreferenceIds.has(getPreferenceId(item))}
                          onClick={() => selectSinglePreference("Tenant", getPreferenceId(item))}
                          selectionType="radio"
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Food Preferences */}
              {shouldShowTenantFoodSections && groupPrefs["Food"] && (
                <div className="pref-section">
                  <h3 className="section-header"><span className="header-icon">🥗</span> Food Habits</h3>
                  <div className="cards-grid">
                    {groupPrefs["Food"].map(item => (
                      <SelectionCard 
                          key={getPreferenceId(item)}
                          label={item.Value ?? item.value}
                          isSelected={selectedPreferenceIds.has(getPreferenceId(item))}
                          onClick={() => selectSinglePreference("Food", getPreferenceId(item))}
                          selectionType="radio"
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Amenities */}
              <div className="pref-section">
                <h3 className="section-header"><span className="header-icon">✨</span> Amenities</h3>
                <div className="cards-grid">
                  {amenities.map(a => (
                    <SelectionCard 
                      key={a.Id ?? a.id}
                      label={a.Name ?? a.name}
                      isSelected={selectedAmenityIds.has(a.Id ?? a.id)}
                      onClick={() => toggleAmenity(a.Id ?? a.id)}
                    />
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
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
}
