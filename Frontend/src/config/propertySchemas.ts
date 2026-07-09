export type FieldType = "number" | "text" | "chips" | "cards" | "select" | "autocomplete" | "yesno" | "textarea";

export interface FieldOption {
  value: string;
  label: string;
}

export interface FieldConfig {
  key: string;
  label: string;
  type: FieldType;
  required?: boolean;
  options?: FieldOption[];
  unit?: string;
  placeholder?: string;
  defaultValue?: any;
  visibleIf?: (values: Record<string, any>) => boolean;
  reviewGroup?: string;
  displayOrder?: number;
  formatter?: (value: any) => string | any;
  allowUndisclosed?: boolean;
}

export interface SectionSchema {
  id: string;
  label: string;
  description?: string;
  fields: FieldConfig[];
}

export const AREA_FIELDS: FieldConfig[] = [
  { key: "carpetArea", label: "Carpet Area", type: "number", unit: "Sq. Ft.", required: true, visibleIf: (v) => v.propertyCategory !== "land" },
  { key: "builtUpArea", label: "Built-up Area", type: "number", unit: "Sq. Ft.", visibleIf: (v) => v.propertyCategory !== "land" },
  { key: "superBuiltUpArea", label: "Super Built-up Area", type: "number", unit: "Sq. Ft.", visibleIf: (v) => v.propertyCategory !== "land" },
  { key: "plotArea", label: "Plot Area", type: "number", unit: "Sq. Ft.", required: true, visibleIf: (v) => v.propertyCategory === "land" },
  { key: "areaUnit", label: "Unit", type: "select", options: [{ value: "sqft", label: "Sq. Ft." }, { value: "sqm", label: "Sq. Mtrs." }, { value: "acres", label: "Acres" }, { value: "guntha", label: "Guntha" }, { value: "sqyds", label: "Sq. Yds." }], defaultValue: "sqft" },
];

export const ROOM_CONFIG_FIELDS: FieldConfig[] = [
  { key: "bedrooms", label: "Bedrooms", type: "chips", options: [{ value: "1", label: "1" }, { value: "2", label: "2" }, { value: "3", label: "3" }, { value: "4", label: "4" }, { value: "5plus", label: "5+" }] },
  { key: "bathrooms", label: "Bathrooms", type: "chips", options: [{ value: "1", label: "1" }, { value: "2", label: "2" }, { value: "3", label: "3" }, { value: "4plus", label: "4+" }] },
  { key: "balconies", label: "Balconies", type: "chips", options: [{ value: "0", label: "0" }, { value: "1", label: "1" }, { value: "2", label: "2" }, { value: "3plus", label: "3+" }] },
  { key: "livingRooms", label: "Living Rooms", type: "chips", options: [{ value: "0", label: "0" }, { value: "1", label: "1" }, { value: "2plus", label: "2+" }] },
  { key: "kitchen", label: "Kitchen", type: "chips", options: [{ value: "1", label: "1" }, { value: "2", label: "2" }] },
  { key: "poojaRoom", label: "Pooja Room", type: "yesno" },
  { key: "storeRoom", label: "Store Room", type: "yesno" },
  { key: "servantRoom", label: "Servant Room", type: "yesno" },
  { key: "studyRoom", label: "Study Room", type: "yesno" },
];

export const PARKING_FIELDS: FieldConfig[] = [
  { key: "coveredParking", label: "Covered Parking", type: "chips", options: [{ value: "0", label: "0" }, { value: "1", label: "1" }, { value: "2", label: "2" }, { value: "3plus", label: "3+" }], },
  { key: "openParking", label: "Open Parking", type: "chips", options: [{ value: "0", label: "0" }, { value: "1", label: "1" }, { value: "2", label: "2" }, { value: "3plus", label: "3+" }], },
  { key: "visitorParking", label: "Visitor Parking", type: "chips", options: [{ value: "0", label: "0" }, { value: "1", label: "1" }, { value: "2plus", label: "2+" }], },
  { key: "bikeParking", label: "Bike Parking", type: "chips", options: [{ value: "0", label: "0" }, { value: "1", label: "1" }, { value: "2plus", label: "2+" }], },
];

export const UTILITIES_FIELDS: FieldConfig[] = [
  { key: "waterSource", label: "Water Source", type: "select", options: [{ value: "municipal", label: "Municipal" }, { value: "borewell", label: "Borewell" }, { value: "both", label: "Both" }], },
  { key: "electricity", label: "Electricity", type: "select", options: [{ value: "single_phase", label: "Single Phase" }, { value: "three_phase", label: "Three Phase" }, { value: "both", label: "Both" }], },
  { key: "powerBackup", label: "Power Backup", type: "yesno" },
  { key: "gasPipeline", label: "Gas Pipeline", type: "yesno" },
  { key: "internet", label: "Internet", type: "yesno" },
];

export const AMENITIES_FIELDS: FieldConfig[] = [
  { key: "lift", label: "Lift", type: "yesno" },
  { key: "gym", label: "Gym", type: "yesno" },
  { key: "swimmingPool", label: "Swimming Pool", type: "yesno" },
  { key: "clubhouse", label: "Clubhouse", type: "yesno" },
  { key: "security", label: "Security", type: "yesno" },
  { key: "cctv", label: "CCTV", type: "yesno" },
  { key: "childrenPark", label: "Children's Park", type: "yesno" },
  { key: "garden", label: "Garden", type: "yesno" },
  { key: "rainWaterHarvesting", label: "Rain Water Harvesting", type: "yesno" },
  { key: "evCharging", label: "EV Charging", type: "yesno" },
  { key: "visitorParking", label: "Visitor Parking", type: "yesno" },
];

export const PROPERTY_DETAILS_FIELDS: FieldConfig[] = [
  { key: "propertyAge", label: "Property Age", type: "select", options: [{ value: "new", label: "New" }, { value: "0_5", label: "0-5 Years" }, { value: "5_10", label: "5-10 Years" }, { value: "10plus", label: "10+ Years" }], },
  { key: "floorNumber", label: "Floor Number", type: "number", unit: "Floor", visibleIf: (v) => v.propertyType === "apartment" || v.propertyType === "studio" || v.propertyType === "penthouse" },
  { key: "totalFloors", label: "Total Floors", type: "number", unit: "Floors", visibleIf: (v) => v.propertyType === "apartment" || v.propertyType === "studio" || v.propertyType === "penthouse" },
  { key: "facing", label: "Facing", type: "select", options: [{ value: "north", label: "North" }, { value: "south", label: "South" }, { value: "east", label: "East" }, { value: "west", label: "West" }, { value: "north_east", label: "North-East" }, { value: "north_west", label: "North-West" }, { value: "south_east", label: "South-East" }, { value: "south_west", label: "South-West" }], },
  { key: "roadWidth", label: "Road Width", type: "number", unit: "Feet" },
  { key: "constructionStatus", label: "Construction Status", type: "select", options: [{ value: "ready", label: "Ready to Move" }, { value: "under_construction", label: "Under Construction" }], },
  { key: "furnishing", label: "Furnishing", type: "select", options: [{ value: "fully", label: "Fully Furnished" }, { value: "semi", label: "Semi Furnished" }, { value: "unfurnished", label: "Unfurnished" }], },
  { key: "possession", label: "Possession", type: "select", options: [{ value: "immediate", label: "Immediate" }, { value: "1month", label: "Within 1 Month" }, { value: "3months", label: "Within 3 Months" }, { value: "6months", label: "Within 6 Months" }], },
];

export const PLOT_FIELDS: FieldConfig[] = [
  { key: "plotArea", label: "Plot Area", type: "number", unit: "Sq. Ft.", required: true },
  { key: "areaUnit", label: "Unit", type: "select", options: [{ value: "sqft", label: "Sq. Ft." }, { value: "sqm", label: "Sq. Mtrs." }, { value: "acres", label: "Acres" }, { value: "guntha", label: "Guntha" }, { value: "sqyds", label: "Sq. Yds." }], defaultValue: "sqft" },
  { key: "plotLength", label: "Plot Length", type: "number", unit: "Feet" },
  { key: "plotWidth", label: "Plot Width", type: "number", unit: "Feet" },
  { key: "roadWidth", label: "Road Width", type: "number", unit: "Feet" },
  { key: "facing", label: "Facing", type: "select", options: [{ value: "north", label: "North" }, { value: "south", label: "South" }, { value: "east", label: "East" }, { value: "west", label: "West" }, { value: "north_east", label: "North-East" }, { value: "north_west", label: "North-West" }, { value: "south_east", label: "South-East" }, { value: "south_west", label: "South-West" }], },
  { key: "boundary", label: "Boundary Wall", type: "yesno" },
];

export const COMMERCIAL_FIELDS: FieldConfig[] = [
  { key: "carpetArea", label: "Carpet Area", type: "number", unit: "Sq. Ft.", required: true },
  { key: "builtUpArea", label: "Built-up Area", type: "number", unit: "Sq. Ft." },
  { key: "areaUnit", label: "Unit", type: "select", options: [{ value: "sqft", label: "Sq. Ft." }, { value: "sqm", label: "Sq. Mtrs." }], defaultValue: "sqft" },
  { key: "cabinCount", label: "Cabins", type: "chips", options: [{ value: "0", label: "0" }, { value: "1", label: "1" }, { value: "2", label: "2" }, { value: "3", label: "3" }, { value: "4", label: "4" }, { value: "5plus", label: "5+" }], visibleIf: (v) => v.propertyType === "office" },
  { key: "meetingRoomCount", label: "Meeting Rooms", type: "chips", options: [{ value: "0", label: "0" }, { value: "1", label: "1" }, { value: "2", label: "2" }, { value: "3plus", label: "3+" }], visibleIf: (v) => v.propertyType === "office" || v.propertyType === "coworking" },
  { key: "receptionArea", label: "Reception Area", type: "yesno", visibleIf: (v) => v.propertyType === "office" || v.propertyType === "coworking" },
  { key: "workstations", label: "Workstations", type: "number", unit: "Seats", visibleIf: (v) => v.propertyType === "office" || v.propertyType === "coworking" },
  { key: "powerBackup", label: "Power Backup", type: "yesno" },
  { key: "parking", label: "Parking", type: "chips", options: [{ value: "0", label: "0" }, { value: "1", label: "1" }, { value: "2", label: "2" }, { value: "3plus", label: "3+" }], },
  { key: "frontage", label: "Frontage", type: "number", unit: "Feet", visibleIf: (v) => v.propertyType === "shop" || v.propertyType === "showroom" },
  { key: "washroom", label: "Washroom", type: "yesno", visibleIf: (v) => v.propertyType === "shop" || v.propertyType === "showroom" },
  { key: "loadingDock", label: "Loading Dock", type: "yesno", visibleIf: (v) => v.propertyType === "warehouse" },
  { key: "ceilingHeight", label: "Ceiling Height", type: "number", unit: "Feet", visibleIf: (v) => v.propertyType === "warehouse" },
];

export const INDUSTRIAL_FIELDS: FieldConfig[] = [
  { key: "totalArea", label: "Total Area", type: "number", unit: "Sq. Ft.", required: true },
  { key: "builtUpArea", label: "Built-up Area", type: "number", unit: "Sq. Ft." },
  { key: "areaUnit", label: "Unit", type: "select", options: [{ value: "sqft", label: "Sq. Ft." }, { value: "sqm", label: "Sq. Mtrs." }], defaultValue: "sqft" },
  { key: "powerLoad", label: "Power Load", type: "number", unit: "kVA" },
  { key: "waterConnection", label: "Water Connection", type: "yesno" },
  { key: "loadingDock", label: "Loading Dock", type: "yesno" },
  { key: "ceilingHeight", label: "Ceiling Height", type: "number", unit: "Feet" },
  { key: "officeSpace", label: "Office Space", type: "yesno" },
  { key: "parking", label: "Parking", type: "chips", options: [{ value: "0", label: "0" }, { value: "1", label: "1" }, { value: "2", label: "2" }, { value: "3plus", label: "3+" }], },
];

export const SECTION_SCHEMAS: Record<string, SectionSchema> = {
  area: { id: "area", label: "Area", description: "Property area details", fields: AREA_FIELDS },
  roomConfig: { id: "roomConfig", label: "Room Configuration", description: "Bedrooms, bathrooms and rooms", fields: ROOM_CONFIG_FIELDS },
  parking: { id: "parking", label: "Parking", description: "Parking availability", fields: PARKING_FIELDS },
  utilities: { id: "utilities", label: "Utilities", description: "Water, electricity and other utilities", fields: UTILITIES_FIELDS },
  amenities: { id: "amenities", label: "Amenities", description: "Amenities and facilities", fields: AMENITIES_FIELDS },
  propertyDetails: { id: "propertyDetails", label: "Property Details", description: "Age, facing, furnishing and more", fields: PROPERTY_DETAILS_FIELDS },
  plot: { id: "plot", label: "Plot Details", description: "Plot dimensions and details", fields: PLOT_FIELDS },
  commercial: { id: "commercial", label: "Commercial Details", description: "Commercial property specifications", fields: COMMERCIAL_FIELDS },
  industrial: { id: "industrial", label: "Industrial Details", description: "Industrial property specifications", fields: INDUSTRIAL_FIELDS },
};
