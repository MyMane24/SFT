import { useEffect, useState } from "react";
import "../../styles/AdminDrafts.css";

export default function DraftViewModal({ draft, onClose }) {
  if (!draft) return null;

  const d = draft.data || {};

  const [amenities, setAmenities] = useState([]);
  const [preferences, setPreferences] = useState([]);
  const [ownerData, setOwnerData] = useState(draft.ownerData || null);

  const show = (v) => v !== null && v !== undefined && v !== "";
  const getVal = (obj, key) => {
    if (!obj) return null;
    return obj[key] ?? obj[key.charAt(0).toUpperCase() + key.slice(1)] ?? null;
  };
  const getOwnerField = (obj, keys = []) => {
    if (!obj) return null;
    for (const key of keys) {
      const val = getVal(obj, key);
      if (show(val)) return val;
      const snake = key.replace(/[A-Z]/g, (m) => `_${m.toLowerCase()}`);
      if (show(obj[snake])) return obj[snake];
      const pascal = snake.charAt(0).toUpperCase() + snake.slice(1);
      if (show(obj[pascal])) return obj[pascal];
    }
    return null;
  };
  const propertyTypeName = String(draft.propertyTypeName || draft.propertyType || d.propertyTypeName || d.propertyType || "").toLowerCase();
  const propertyTypeId = draft.propertyTypeId || draft.property_Type_Id || d.propertyTypeId || d.property_Type_Id;
  const isPg = propertyTypeName === "pg" || propertyTypeId === 4;
  const isCommercial = propertyTypeId === 3 || propertyTypeName.includes("commercial") || propertyTypeName.includes("land");
  const isShop = propertyTypeId === 2 || propertyTypeName.includes("shop");
  const isHouse = propertyTypeId === 1 || propertyTypeName.includes("house") || propertyTypeName.includes("flat");
  const listingTypeName = String(draft.listingTypeName || draft.listingType || d.listingTypeName || d.listingType || "").toLowerCase();
  const listingTypeId = draft.listingTypeId || draft.listing_Type_Id || d.listingTypeId || d.listing_Type_Id;
  const listingType = listingTypeId === 2 ? "lease" : listingTypeId === 3 ? "sale" : listingTypeId === 1 ? "rent" : listingTypeName;

  const INFO_LABELS = {
    area: "Area",
    builtUpArea: "Built-up Area",
    bedrooms: "Bedrooms",
    bathrooms: "Bathrooms",
    floor: "Floor",
    facing: "Facing",
    furnishing: "Furnishing",
    parking: "Parking",
    waterSource: "Water Source",
    water: "Water",
    lockInPeriod: "Lock-in Period",
    availableFrom: "Available From",
    yearBuilt: "Year Built",
    config: "Configuration",
    dimensions: "Dimensions",
    length: "Length",
    width: "Width",
    electricity: "Electricity",
    pgType: "PG Type",
    rentForType: "Rent For Type",
    sharingTypes: "Sharing Types",
    washroomType: "Washroom Type",
    foodIncluded: "Food Included",
    gateClosingTime: "Gate Closing Time",
    leaseDuration: "Lease Duration",
  };

  const formatValue = (key, value) => {
    if (key === "availableFrom") return fmtDate(value);
    if (key === "yearBuilt") return new Date(value).getFullYear();
    if (key === "lockInPeriod") return `${value} ${isCommercial ? "months" : "years"}`;
    if (key === "electricity") return value ? "Available" : "Not Available";
    if (key === "foodIncluded") return value ? "Yes" : "No";
    if (key === "water") return value ? "Available" : "Not Available";
    if (key === "parking") return value ? "Available" : "Not Available";
    if (key === "area" || key === "builtUpArea") return `${value} sq.ft`;
    if (key === "length" || key === "width") return `${value} ft`;
    if (key === "leaseDuration") return `${value} months`;
    return value;
  };

  const detailFieldConfig = (() => {
    if (isPg) {
      return ["pgType", "rentForType", "sharingTypes", "washroomType", "foodIncluded", "gateClosingTime", "availableFrom"];
    }
    if (isCommercial) {
      return ["area", "dimensions", "length", "width", "facing", "water", "electricity", "lockInPeriod", "availableFrom"];
    }
    if (isShop) {
      return ["builtUpArea", "floor", "bathrooms", "facing", "parking", "lockInPeriod", "yearBuilt", "availableFrom"];
    }
    if (isHouse) {
      return ["config", "bedrooms", "bathrooms", "builtUpArea", "floor", "facing", "furnishing", "parking", "waterSource", "lockInPeriod", "yearBuilt", "availableFrom"];
    }
    return [];
  })();

  const pricingFieldConfig = (() => {
    if (listingType === "sale") return ["salePrice"];
    if (listingType === "lease") return ["leaseAmount", "leaseDuration", "deposit"];
    return ["rent", "deposit"];
  })();

  const resolveFieldValue = (key) => {
    const map = {
      area: getVal(d, "area") ?? getVal(d, "Area"),
      builtUpArea: getVal(d, "builtUpArea") ?? getVal(d, "built_up_area") ?? getVal(d, "Built_Up_Area"),
      bedrooms: getVal(d, "bedrooms") ?? getVal(d, "Bedrooms"),
      bathrooms: getVal(d, "bathrooms") ?? getVal(d, "Bathrooms"),
      floor: getVal(d, "floor") ?? getVal(d, "Floor"),
      facing: getVal(d, "facing") ?? getVal(d, "Facing"),
      furnishing: getVal(d, "furnishing") ?? getVal(d, "Furnishing"),
      parking: getVal(d, "parking") ?? getVal(d, "Parking"),
      waterSource: getVal(d, "waterSource") ?? getVal(d, "water_source") ?? getVal(d, "WaterSource") ?? getVal(d, "Water_Source"),
      water: getVal(d, "water") ?? getVal(d, "Water"),
      lockInPeriod: getVal(d, "lockInPeriod") ?? getVal(d, "lock_in_period") ?? getVal(d, "LockInPeriod") ?? getVal(d, "Lock_In_Period"),
      availableFrom: getVal(d, "availableFrom") ?? getVal(d, "available_from") ?? getVal(d, "AvailableFrom") ?? getVal(d, "Available_From"),
      yearBuilt: getVal(d, "yearBuilt") ?? getVal(d, "year_built") ?? getVal(d, "YearBuilt") ?? getVal(d, "Year_Built"),
      config: getVal(d, "config") ?? getVal(d, "Config"),
      length: getVal(d, "length") ?? getVal(d, "Length"),
      width: getVal(d, "width") ?? getVal(d, "Width"),
      dimensions: getVal(d, "dimensions") ?? getVal(d, "Dimensions"),
      electricity: getVal(d, "electricity") ?? getVal(d, "Electricity"),
      pgType: getVal(d, "pgType") ?? getVal(d, "PgType") ?? getVal(d, "type") ?? getVal(d, "Type"),
      rentForType: getVal(d, "rentForType") ?? getVal(d, "rent_for_type") ?? getVal(d, "Rent_For_Type"),
      sharingTypes: getVal(d, "sharingTypes") ?? getVal(d, "sharing_types") ?? getVal(d, "SharingTypes") ?? getVal(d, "Sharing_Types"),
      washroomType: getVal(d, "washroomType") ?? getVal(d, "washroom_type") ?? getVal(d, "WashroomType") ?? getVal(d, "Washroom_Type"),
      foodIncluded: getVal(d, "foodIncluded") ?? getVal(d, "food_included") ?? getVal(d, "FoodIncluded") ?? getVal(d, "Food_Included"),
      gateClosingTime: getVal(d, "gateClosingTime") ?? getVal(d, "gate_closing_time") ?? getVal(d, "GateClosingTime") ?? getVal(d, "Gate_Closing_Time"),
      rent: getVal(d, "rent") ?? getVal(d, "Rent"),
      deposit: getVal(d, "deposit") ?? getVal(d, "Deposit"),
      salePrice: getVal(d, "salePrice") ?? getVal(d, "sale_price") ?? getVal(d, "SalePrice"),
      leaseAmount: getVal(d, "leaseAmount") ?? getVal(d, "lease_amount") ?? getVal(d, "LeaseAmount"),
      leaseDuration: getVal(d, "leaseDuration") ?? getVal(d, "lease_duration") ?? getVal(d, "Lease_Duration"),
    };
    return map[key];
  };

  // Load master data
  useEffect(() => {
    fetch("/api/amenities")
      .then(res => res.json())
      .then(setAmenities);

    fetch("/api/preferences")
      .then(res => res.json())
      .then(setPreferences);
  }, []);

  useEffect(() => {
    setOwnerData(draft.ownerData || null);
    if (!draft.ownerId || draft.ownerData) return;
    let active = true;
    fetch(`/api/Users/${draft.ownerId}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data) setOwnerData(data);
      })
      .catch(() => null);
    return () => {
      active = false;
    };
  }, [draft]);
  const resolveAmenityNames = (ids = [], amenities = []) => {
    return ids
      .map(id => amenities.find(a => a.id === id)?.name)
      .filter(Boolean);
  };

  const resolvePreferenceNames = (ids = [], preferences = []) => {
    return ids
      .map(id => preferences.find(p => p.preferenceId === id)?.value)
      .filter(Boolean);
  };

  return (
    <div className="draft-modal-backdrop">
      <div className="draft-modal">

        {/* HEADER */}
        <header className="draft-modal-header">
          <div>
            <h3>Draft #{draft.draftId || draft.id || ""}</h3>
            <div className="draft-meta">
              <span className="pill">{draft.propertyTypeName || draft.propertyType}</span>
              <span className="pill outline">{draft.listingTypeName || draft.listingType}</span>
              <span className="step-pill">
                {String(draft.currentStep || "").toLowerCase().includes("step")
                  ? draft.currentStep
                  : `Step ${draft.currentStep}`}
              </span>
            </div>
          </div>
          <button className="close-btn" onClick={onClose}>✕</button>
        </header>

        <Section title="Draft Summary">
          <div className="summary-grid">
            <Info label="Draft ID" value={draft.draftId || draft.id || "N/A"} />
            <Info label="Owner ID" value={draft.ownerId || "N/A"} />
            <Info
              label="Owner Name"
              value={(() => {
                const first = getOwnerField(ownerData, ["firstname", "firstName"]) || "";
                const last = getOwnerField(ownerData, ["lastname", "lastName"]) || "";
                const name = `${first} ${last}`.trim();
                return name || "Unknown";
              })()}
            />
            <Info label="Owner Phone" value={getOwnerField(ownerData, ["phone", "phoneNumber", "mobile", "contactNumber"]) || "N/A"} />
            <Info label="Owner Email" value={getOwnerField(ownerData, ["email"]) || "N/A"} />
            <Info label="Last Updated" value={draft.updatedAt ? fmtDate(draft.updatedAt) : "N/A"} />
          </div>
        </Section>

        {/* TITLE */}
        <Section title="Title & Description">
          <p className="title">{d.Title}</p>
          <p className="muted">{d.Description}</p>
        </Section>

        {/* PRICING */}
        <Section title="Pricing">
          <Grid>
            {pricingFieldConfig.map((key) => {
              const val = resolveFieldValue(key);
              if (!show(val)) return null;
              const label =
                key === "rent" ? "Rent" :
                key === "deposit" ? "Deposit" :
                key === "salePrice" ? "Sale Price" :
                key === "leaseAmount" ? "Lease Amount" :
                key === "isNegotiable" ? "Negotiable" : key;
              const display =
                key === "isNegotiable" ? (val ? "Yes" : "No") :
                key === "rent" || key === "deposit" || key === "salePrice" || key === "leaseAmount" ? `₹${val}` :
                val;
              return <Info key={key} label={label} value={display} />;
            })}
          </Grid>
        </Section>

        {/* PROPERTY DETAILS */}
        <Section title="Property Details">
          <Grid>
            {detailFieldConfig.map((key) => {
              const val = resolveFieldValue(key);
              if (!show(val)) return null;
              const label = INFO_LABELS[key] || key;
              return <Info key={key} label={label} value={formatValue(key, val)} />;
            })}
          </Grid>
        </Section>

        {/* LOCATION */}
        <Section title="Location">
          {show(d.FullMapAddress) && <p className="muted">{d.FullMapAddress}</p>}
        </Section>

        {/* AMENITIES */}
        {d.AmenityIds?.length > 0 && (
          <Section title="Amenities">
            {resolveAmenityNames(d.AmenityIds, amenities).length > 0 ? (
              <ChipGroup
                items={resolveAmenityNames(d.AmenityIds, amenities)}
              />
            ) : (
              <p className="muted">No amenities mapped</p>
            )}
          </Section>
        )}


        {/* PREFERENCES */}
        {d.PreferenceIds?.length > 0 && (
          <Section title="Tenant Preferences">
            {resolvePreferenceNames(d.PreferenceIds, preferences).length > 0 ? (
              <ChipGroup
                items={resolvePreferenceNames(d.PreferenceIds, preferences)}
                secondary
              />
            ) : (
              <p className="muted">No preferences mapped</p>
            )}
          </Section>
        )}

        {/* FOOTER */}
        <footer className="draft-modal-footer">
          <button onClick={onClose}>Close</button>
        </footer>
      </div>
    </div>
  );
}

/* ===== Helper Components ===== */

const Section = ({ title, children }) => (
  <section className="draft-section">
    <h4>{title}</h4>
    {children}
  </section>
);

const Grid = ({ children }) => (
  <div className="grid-2">{children}</div>
);

const Info = ({ label, value }) => (
  <div>
    <label>{label}</label>
    <span>{value}</span>
  </div>
);

const ChipGroup = ({ items = [], secondary }) => (
  <div className="chip-group">
    {items.map((x, i) => (
      <span key={i} className={`chip ${secondary ? "secondary" : ""}`}>
        {x}
      </span>
    ))}
  </div>
);

const fmtDate = (d) => new Date(d).toLocaleDateString();
