const LISTING_TYPE_MAP = {
  apartment: 1, flat: 1, villa: 1, house: 1, rowhouse: 1, "row house": 1,
  shop: 2, commercial: 2, office: 2, showroom: 2,
  plot: 3, land: 3, "commercial land": 3,
  pg: 4, "paying guest": 4, coliving: 4,
};

export function mapCrmProperty(p) {
  const typeLower = (p.type || "").toLowerCase();
  const propertyTypeId = LISTING_TYPE_MAP[typeLower] || 1;
  const bedrooms = p.bedrooms || 0;
  const config = bedrooms > 0 ? String(bedrooms) : "";

  return {
    id: p.id,
    title: `${bedrooms ? bedrooms + " BHK " : ""}${p.type || "Property"} in ${p.locality || "N/A"}`,
    property_Type_Id: propertyTypeId,
    listing_Type_Id: 3,
    status: p.isPublished ? 1 : 0,
    address_Line_2: p.locality || "",
    image: "/assets/no-image.jpg",
    created_At: p.createdAt,
    pricing: [{ sale_Price: p.price, is_negotiable: true }],
    locationData: {
      address_Line_1: p.exactAddress || p.locality || "",
      address_Line_2: p.locality || "",
      city: p.locality || "",
      state: "",
      pin_Code: "",
      country: "India",
    },
    gMapsLocation: {
      latitude: p.latitude || 0,
      longitude: p.longitude || 0,
    },
    detailData: {
      Title: `${bedrooms ? bedrooms + " BHK " : ""}${p.type || "Property"}`,
      config,
      bedrooms,
      bathrooms: bedrooms || 1,
      built_Up_Area: p.areaSqFt || 0,
      carpet_Area: p.areaSqFt ? Math.round(p.areaSqFt * 0.85) : 0,
      facing: "",
      floor: null,
      furnishing: "",
      parking: "",
      water_Source: "",
      description: p.description || "",
    },
    amenities: [],
    preferences: [],
    media: [],
  };
}
