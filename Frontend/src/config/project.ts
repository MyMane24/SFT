export const PROJECT = {
  name: "S F Towers",
  fullName: "Shree Fakkireshwar Towers",
  tagline: "Luxury Living in the Heart of Hubballi",
  developer: "New Homes Group",

  location: {
    address: "RS No. 555A/1+556A+556A/3, Rajiv Nagar, Daneshwari Nagar, Unkal Village, Vidyanagar, Hubballi",
    city: "Hubballi",
    state: "Karnataka",
    mapUrl: "https://www.google.com/maps/place/S+F+Towers/@15.364181593787299,75.10806066286392,17z",
  },

  contact: {
    phone: "+91 9187571041–45",
    branchOffice: "Empire Square, Shirur Park, Hubballi",
  },

  structure: {
    floors: "G+6",
    totalApartments: 160,
    blocks: ["A", "B", "C", "D", "E"],
    landArea: "~2 acres",
  },

  apartmentTypes: [
    { type: "2BHK", label: "2 BHK", description: "Ideal for young families & professionals" },
    { type: "3BHK", label: "3 BHK", description: "Spacious homes for growing families" },
    { type: "4BHK", label: "4 BHK", description: "Luxury residences with separate servant room" },
  ],

  sections: [
    { id: "commercial", label: "Commercial", floor: "Ground Floor", description: "Premium ground-floor retail & office spaces" },
    { id: "residential", label: "Residential", floors: "1st–6th Floor", description: "160 luxury apartments" },
  ],

  amenities: [
    "Signature Clubhouse",
    "Swimming Pool",
    "Gym",
    "Spa & Sauna",
    "Jacuzzi",
    "Yoga & Meditation Area",
    "Indoor Games",
    "Kids Play Area",
    "Multi-purpose Hall",
    "Co-working & Reading Space",
    "Landscaped Gardens",
    "Walking Track",
    "Senior Citizen Sit-out Area",
  ],

  specifications: [
    "Earthquake-resistant RCC structure",
    "100% Vastu-compliant homes",
    "Contemporary architecture",
    "High ceilings",
    "Premium vitrified flooring",
    "Modular kitchen provision",
    "UPVC/Aluminium windows",
    "Toughened glass balconies",
    "Branded sanitary fittings",
    "Concealed copper wiring",
    "Power backup for lifts, common areas & flats",
    "Automatic passenger lifts",
    "Rainwater harvesting",
    "Borewell + overhead water storage",
  ],

  usp: [
    "One of the longest residential buildings in Hubballi",
    "Modern luxury with nature-inspired architecture",
    "Spacious Vastu-compliant homes",
    "Premium clubhouse and lifestyle amenities",
    "Commercial spaces integrated with residential project",
    "Excellent connectivity to educational institutions, healthcare, and city conveniences",
  ],
} as const;

export type ApartmentType = "2BHK" | "3BHK" | "4BHK";

export const APARTMENT_TYPE_LABELS: Record<ApartmentType, string> = {
  "2BHK": "2 BHK",
  "3BHK": "3 BHK",
  "4BHK": "4 BHK",
};
