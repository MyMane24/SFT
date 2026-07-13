export const PROPERTY_TYPE_LABELS = {
  apartment: "Apartment",
  "independent-house": "Independent House",
  villa: "Villa",
  "builder-floor": "Builder Floor",
  pg: "PG",
  shop: "Shop",
  "office-space": "Office Space",
  land: "Land",
  plot: "Plot",
  warehouse: "Warehouse",
  "industrial-plot": "Industrial Plot",
  house: "House",
  flat: "Flat",
};

export const BUILDING_TYPE_LABELS = {
  residential: "Residential",
  commercial: "Commercial",
  agricultural: "Agricultural",
};

export function getPropertyTypeLabel(prop) {
  if (!prop) return "Property";
  const pt = prop.property_Type ?? prop.Property_Type ?? prop.propertyTypeName ?? prop.PropertyTypeName;
  return PROPERTY_TYPE_LABELS[pt] || pt || "Property";
}

export function getPropertyTitle(prop, details) {
  if (!prop) return "";
  const type = getPropertyTypeLabel(prop);
  const listing = ({ 1: "Rent", 2: "Lease", 3: "Sale" }[prop.listing_Type_Id ?? prop.Listing_Type_Id] || "");
  const listingStr = prop.listingTypeName ?? listing;
  const bhk = details?.bhk ?? details?.BHK ?? details?.config ?? details?.Config;
  if (bhk) return `${bhk} ${type} for ${listingStr}`;
  if (details?.built_Up_Area) return `${details.built_Up_Area} sqft ${type} for ${listingStr}`;
  if (details?.type) return `${details.type} ${type} for ${listingStr}`;
  return `${type} for ${listingStr}`;
}

export function getFeatureConfig(propType) {
  const configs = {
    apartment: {
      highlights: [
        { key: "bhk", label: "BHK", value: (d) => d?.bhk },
        { key: "carpetArea", label: "Carpet Area", value: (d) => d?.carpetArea ? `${d.carpetArea} sqft` : null },
        { key: "builtupArea", label: "Built-up Area", value: (d) => d?.builtupArea ? `${d.builtupArea} sqft` : null },
        { key: "bathrooms", label: "Bathrooms", value: (d) => d?.bathrooms },
        { key: "furnishing", label: "Furnishing", value: (d) => d?.furnishing },
        { key: "possessionStatus", label: "Possession", value: (d) => d?.possessionStatus },
        { key: "parking", label: "Covered Parking", value: (d) => d?.coveredParking },
        { key: "age", label: "Age", value: (d) => d?.age ? `${d.age} years` : null },
        { key: "floorNo", label: "Floor", value: (d) => d?.floorNo && d?.totalFloors ? `${d.floorNo}/${d.totalFloors}` : d?.floorNo },
        { key: "facing", label: "Facing", value: (d) => d?.facing },
        { key: "balcony", label: "Balcony", value: (d) => d?.balcony && d.balcony !== "none" ? d.balcony : null },
        { key: "transactionType", label: "Transaction", value: (d) => d?.transactionType },
        { key: "ownershipType", label: "Ownership", value: (d) => d?.ownershipType },
      ],
      all: [
        { key: "superBuiltupArea", label: "Super Built-up", value: (d) => d?.superBuiltupArea ? `${d.superBuiltupArea} sqft` : null },
        { key: "openParking", label: "Open Parking", value: (d) => d?.openParking },
        { key: "powerBackup", label: "Power Backup", value: (d) => d?.powerBackup },
        { key: "view", label: "View", value: (d) => d?.view },
        { key: "roadWidth", label: "Road Width", value: (d) => d?.roadWidth ? `${d.roadWidth} ${d.roadUnit || "feet"}` : null },
        { key: "waterSource", label: "Water Source", value: (d) => d?.waterSource },
        { key: "electricitySupply", label: "Electricity", value: (d) => d?.electricitySupply },
        { key: "flooring", label: "Flooring", value: (d) => d?.flooring },
        { key: "apartmentName", label: "Project", value: (d) => d?.apartmentName },
        { key: "builderName", label: "Builder", value: (d) => d?.builderName },
        { key: "unitNo", label: "Unit No", value: (d) => d?.unitNo },
        { key: "tower", label: "Tower", value: (d) => d?.tower },
      ],
    },
    "independent-house": { highlights: [], all: [] },
    villa: { highlights: [], all: [] },
    "builder-floor": { highlights: [], all: [] },
    pg: {
      highlights: [
        { key: "pgType", label: "Type", value: (d) => d?.pgType },
        { key: "pgSharing", label: "Sharing", value: (d) => d?.pgSharing },
        { key: "pgFood", label: "Food", value: (d) => d?.pgFood },
        { key: "bathrooms", label: "Bathrooms", value: (d) => d?.bathrooms },
        { key: "pgBathroom", label: "Bathroom Type", value: (d) => d?.pgBathroom },
        { key: "pgGateClosingTime", label: "Gate Closing", value: (d) => d?.pgGateClosingTime },
      ],
      all: [
        { key: "pgMeals", label: "Meals", value: (d) => d?.pgMeals?.join(", ") },
        { key: "pgParking", label: "Parking", value: (d) => d?.pgParking?.join(", ") },
        { key: "tenantPreference", label: "Tenant", value: (d) => d?.tenantPreference },
        { key: "foodPreference", label: "Food Preference", value: (d) => d?.foodPreference },
        { key: "lockInPeriod", label: "Lock-in", value: (d) => d?.lockInPeriod ? `${d.lockInPeriod} months` : null },
      ],
    },
    shop: { highlights: [], all: [] },
    "office-space": { highlights: [], all: [] },
    land: {
      highlights: [
        { key: "plotSize", label: "Plot Size", value: (d) => d?.plotSize || (d?.plotLength && d?.plotWidth ? `${d.plotLength}x${d.plotWidth}` : null) },
        { key: "commercialArea", label: "Area", value: (d) => d?.commercialArea ? `${d.commercialArea} ${d.commercialAreaUnit || "sqft"}` : null },
        { key: "possessionStatus", label: "Possession", value: (d) => d?.possessionStatus },
      ],
      all: [
        { key: "roadWidth", label: "Road Width", value: (d) => d?.roadWidth ? `${d.roadWidth} ${d.roadUnit || "feet"}` : null },
        { key: "electricitySupply", label: "Electricity", value: (d) => d?.electricitySupply },
        { key: "waterSource", label: "Water Source", value: (d) => d?.waterSource },
      ],
    },
    plot: { highlights: [], all: [] },
    warehouse: { highlights: [], all: [] },
    "industrial-plot": { highlights: [], all: [] },
  };
  return configs[propType] || { highlights: [], all: [] };
}
