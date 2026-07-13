import React from 'react';
import "../styles/Wishlist.css";

const LISTING_TYPE_ID_TO_LABEL = {
  1: "Rent",
  2: "Lease",
  3: "Sale",
};

const normalizeListingTypeLabel = (value) => {
  if (value === null || value === undefined) return "";
  const normalized = String(value).trim().toLowerCase();
  if (normalized === "1") return "Rent";
  if (normalized === "2") return "Lease";
  if (normalized === "3") return "Sale";
  if (normalized === "rent") return "Rent";
  if (normalized === "lease") return "Lease";
  if (normalized === "sale") return "Sale";
  return "";
};

const getListingType = (prop) => {
  const listingTypeId = Number(
    prop?.listing_Type_Id ??
    prop?.listingType_Id ??
    prop?.listingTypeId ??
    prop?.Listing_Type_Id ??
    prop?.ListingType_Id ??
    prop?.ListingTypeId ??
    prop?.listingType?.id ??
    prop?.listingType?.Id ??
    prop?.ListingType?.id ??
    prop?.ListingType?.Id
  );

  const fromId = LISTING_TYPE_ID_TO_LABEL[listingTypeId];
  if (fromId) return fromId;

  const rawType =
    prop?.listingType?.name ??
    prop?.listingType?.Name ??
    prop?.ListingType?.name ??
    prop?.ListingType?.Name ??
    prop?.listingType ??
    prop?.ListingType ??
    prop?.listing_Type ??
    prop?.Listing_Type;

  return normalizeListingTypeLabel(rawType) || "Rent";
};

const getPropertyType = (prop) => ({ 1: "House", 2: "Shop", 3: "Commercial Land", 4: "PG" }[prop.property_Type_Id] || "Property");

const pickNumericField = (source, ...keys) => {
  if (!source) return 0;
  for (const key of keys) {
    const value = source[key];
    if (value !== undefined && value !== null && value !== "") {
      const num = Number(value);
      if (!Number.isNaN(num)) return num;
    }
  }
  return 0;
};

const getTitle = (prop) => {
    if (prop.detailData?.Title) return prop.detailData.Title;
    if (prop.title && prop.title !== "Untitled") return prop.title;

    const propertyType = getPropertyType(prop);
    const listingType = getListingType(prop);

    if (prop.detailData) {
      if (prop.property_Type_Id === 1 && prop.detailData.config) return `${prop.detailData.config}BHK ${propertyType} for ${listingType}`;
      if (prop.property_Type_Id === 2 && prop.detailData.built_Up_Area) return `${prop.detailData.built_Up_Area} sqft ${propertyType} for ${listingType}`;
      if (prop.property_Type_Id === 3 && prop.detailData.area) return `${prop.detailData.area} sqft ${propertyType} for ${listingType}`;
      if (prop.property_Type_Id === 4 && prop.detailData.type) return `${prop.detailData.type} PG for ${listingType}`;
    }
    return `${propertyType} for ${listingType}`;
};

const getPriceText = (prop) => {
  const pricingObj = Array.isArray(prop.pricing) ? prop.pricing[0] : prop.pricing;
  if (!pricingObj) return { mainPrice: "N/A", deposit: "" };
  
  const listingType = getListingType(prop).toLowerCase();

  if (listingType === "rent" || listingType === "pg") {
    const rent = pickNumericField(pricingObj, "rent", "Rent");
    const deposit = pickNumericField(pricingObj, "deposit", "Deposit");
    return {
      mainPrice: `₹${rent.toLocaleString("en-IN")}/m`,
      deposit: deposit > 0 ? `Dep: ₹${deposit.toLocaleString("en-IN")}` : ""
    };
  }

  if (listingType === "lease") {
    const leaseAmount = pickNumericField(
      pricingObj,
      "lease_Amount",
      "Lease_Amount",
      "leaseAmount",
      "LeaseAmount",
      "amount",
      "Amount"
    );
    const leaseDuration = pickNumericField(
      pricingObj,
      "lease_Duration",
      "Lease_Duration",
      "leaseDuration",
      "LeaseDuration"
    );
    return {
      mainPrice: `₹${leaseAmount.toLocaleString("en-IN")}`,
      deposit: leaseDuration > 0 ? `Duration: ${leaseDuration} months` : ""
    };
  }

  const salePrice = pickNumericField(
    pricingObj,
    "sale_Price",
    "Sale_Price",
    "salePrice",
    "SalePrice",
    "amount",
    "Amount"
  );
  return {
    mainPrice: `₹${salePrice.toLocaleString("en-IN")}`,
    deposit: ""
  };
};

const getAddress = (prop) => prop.address_Line_2 || "Location not specified";

const isPropertyNegotiable = (prop) => {
  const pricingObj = Array.isArray(prop.pricing) ? prop.pricing[0] : prop.pricing;
  const rawValue =
    pricingObj?.is_negotiable ??
    pricingObj?.is_Negotiable ??
    pricingObj?.Is_Negotiable ??
    pricingObj?.isNegotiable ??
    pricingObj?.IsNegotiable;

  if (typeof rawValue === "boolean") return rawValue;
  if (typeof rawValue === "number") return rawValue === 1;
  if (typeof rawValue === "string") {
    return ["true", "1", "yes", "y"].includes(rawValue.trim().toLowerCase());
  }
  return false;
};

const formatValue = (value, suffix = "") => {
  if (value === null || value === undefined || value === "") return null;
  return `${value}${suffix}`;
};

const getGuestDetails = (prop) => {
  const detailData = prop.detailData || {};
  const details = [];

  if (prop.property_Type_Id === 1) {
    const config = detailData.config || prop.config;
    if (config) details.push(`BHK: ${config}`);
    const beds = formatValue(detailData.bedrooms);
    const baths = formatValue(detailData.bathrooms);
    if (beds || baths) details.push(`Bed/Bath: ${beds || "-"} / ${baths || "-"}`);
    const area = formatValue(detailData.built_Up_Area, " sqft");
    if (area) details.push(`Built-up: ${area}`);
    const facing = formatValue(detailData.facing);
    if (facing) details.push(`Facing: ${facing}`);
    const furnishing = formatValue(detailData.furnishing);
    if (furnishing) details.push(`Furnishing: ${furnishing}`);
  } else if (prop.property_Type_Id === 2) {
    const area = formatValue(detailData.built_Up_Area, " sqft");
    if (area) details.push(`Built-up: ${area}`);
    const baths = formatValue(detailData.bathrooms);
    if (baths) details.push(`Bathrooms: ${baths}`);
    const floor = formatValue(detailData.floor);
    if (floor) details.push(`Floor: ${floor}`);
    const facing = formatValue(detailData.facing);
    if (facing) details.push(`Facing: ${facing}`);
  } else if (prop.property_Type_Id === 3) {
    const area = formatValue(detailData.area, " sqft");
    if (area) details.push(`Area: ${area}`);
    const length = formatValue(detailData.length, " ft");
    const width = formatValue(detailData.width, " ft");
    if (length || width) details.push(`Size: ${length || "-"} x ${width || "-"}`);
    const facing = formatValue(detailData.facing);
    if (facing) details.push(`Facing: ${facing}`);
    if (detailData.electricity !== undefined && detailData.electricity !== null) {
      details.push(`Electricity: ${detailData.electricity ? "Yes" : "No"}`);
    }
  } else if (prop.property_Type_Id === 4) {
    const type = formatValue(detailData.type);
    if (type) details.push(`Type: ${type}`);
    const sharing = formatValue(detailData.sharing_Types);
    if (sharing) details.push(`Sharing: ${sharing}`);
    const washroom = formatValue(detailData.washroom_Type);
    if (washroom) details.push(`Washroom: ${washroom}`);
    if (detailData.food_Included !== undefined && detailData.food_Included !== null) {
      details.push(`Food: ${detailData.food_Included ? "Included" : "No"}`);
    }
  }

  if (details.length === 0) {
    details.push("More details available on the property page.");
  }

  return details.slice(0, 4);
};

const getAvailabilityText = (prop) => {
  const raw = prop.detailData?.available_From;
  if (!raw) return "Availability: N/A";
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return "Availability: N/A";
  return `Available: ${date.toLocaleDateString('en-IN')}`;
};

const Wishlist = ({ properties, wishlist, toggleWishlist, onCardClick }) => {
  return (
    <div className="wishlist-container">
      {properties.length === 0 ? (
        <div className="no-properties">No properties in your wishlist matching your search.</div>
      ) : (
        <div className="wishlist-grid">
          {properties.map((prop) => {
            const priceInfo = getPriceText(prop);
            const isWishlisted = wishlist.has(prop.id);
            const isNegotiable = isPropertyNegotiable(prop);
            
            return (
              <div className="property-card" key={prop.id} onClick={() => onCardClick(prop.id)}>
                <div className="property-card-inner">
                  <div className="property-card-front">
                    <div className="image-wrapper">
                      <img 
                        src={prop.image} 
                        alt={getTitle(prop)} 
                        className="property-img" 
                        loading="lazy"
                        decoding="async"
                        onError={(e) => { e.target.src = "/assets/no-image.jpg"; }} 
                      />
                      {isNegotiable && <span className="negotiable-pill">Negotiable</span>}
                      <button 
                        className={`wishlist-btn ${isWishlisted ? 'wishlisted' : ''}`} 
                        onClick={(e) => { 
                          e.stopPropagation(); 
                          toggleWishlist(prop.id); 
                        }}
                      >
                        {isWishlisted ? '♥' : '♡'}
                      </button>
                    </div>
                    <div className="propertyinfo">
                      <div className="property-card-main-row">
                        <h3 className="propertytitle">{getTitle(prop)}</h3>
                        <p className="mainprice">{priceInfo.mainPrice}</p>
                      </div>
                      <div className="property-card-sub-row">
                        <p className="propertylocation">{getAddress(prop)}</p>
                        {priceInfo.deposit && <p className="deposit-text">{priceInfo.deposit}</p>}
                      </div>
                    </div>
                  </div>
                  <div className="property-card-back">
                    <div className="propertyinfo">
                      <h3 className="propertytitle">Property Details</h3>
                      <p className="propertylocation">{getAddress(prop)}</p>
                      <div className="guest-info-strip">
                        <span className="guest-chip">{getListingType(prop)}</span>
                        <span className="guest-chip">{priceInfo.mainPrice}</span>
                        {priceInfo.deposit && <span className="guest-chip">{priceInfo.deposit}</span>}
                        {isNegotiable && <span className="guest-chip negotiable">Negotiable</span>}
                        <span className="guest-chip">{getAvailabilityText(prop)}</span>
                      </div>
                      <ul className="guest-details">
                        {getGuestDetails(prop).map((line, i) => (
                          <li key={i}>{line}</li>
                        ))}
                      </ul>
                      <div className="guest-actions">
                        <button className="guest-view-more" onClick={(e) => { e.stopPropagation(); onCardClick(prop.id); }}>
                          View More
                        </button>
                      </div>
                      <div className="guest-lock-row">
                        <span className="guest-lock-chip">Photos</span>
                        <span className="guest-lock-chip">Contact</span>
                        <span className="guest-lock-chip">Map</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Wishlist;
