export const MOCK_PROPERTIES = [
  {
    id: 101,
    title: "Luxe Garden Villa",
    property_Type_Id: 1, // House/Flat
    listing_Type_Id: 3, // Sale
    status: 1, // Approved
    address_Line_2: "Tilakwadi, Belagavi",
    image: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=600&q=80",
    created_At: "2026-05-28T10:00:00Z",
    pricing: [
      {
        sale_Price: 24000000,
        is_negotiable: true,
      }
    ],
    locationData: {
      id: 1,
      address_Line_1: "Tilakwadi, Belagavi",
      address_Line_2: "Tilakwadi",
      city: "Belagavi",
      state: "Karnataka",
      pin_Code: "590006",
      country: "India"
    },
    gMapsLocation: {
      id: 1,
      locationId: 1,
      latitude: 15.8497,
      longitude: 74.5074
    },
    detailData: {
      Title: "Luxe Garden Villa",
      config: "4",
      built_Up_Area: 3200,
      carpet_Area: 2800,
      bedrooms: 4,
      bathrooms: 3,
      facing: "East",
      floor: 2,
      furnishing: "Fully furnished",
      parking: "Both",
      water_Source: "Corporation",
      lock_In_Period: 11,
      year_Built: "2020-01-01T00:00:00",
      available_From: "2026-06-01T00:00:00",
      description: "A meticulously maintained villa in the heart of Tilakwadi, Belagavi. Features high-end Italian marble flooring, false ceiling, built-in wardrobes, a fully equipped modular kitchen, and excellent natural light."
    },
    amenities: [
      { id: 1, amenityId: 1, amenityName: "Swimming Pool" },
      { id: 2, amenityId: 2, amenityName: "Gym" },
      { id: 3, amenityId: 3, amenityName: "24/7 Security" },
      { id: 4, amenityId: 4, amenityName: "Clubhouse" },
      { id: 5, amenityId: 5, amenityName: "Power Backup" }
    ],
    preferences: [
      { id: 1, preferenceId: 1, preferenceName: "Family Only", category: "Tenant Type" },
      { id: 2, preferenceId: 2, preferenceName: "Veg Only", category: "Food Preference" }
    ],
    media: [
      { id: 1, property_Id: 101, url: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80" },
      { id: 2, property_Id: 101, url: "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=800&q=80" },
      { id: 3, property_Id: 101, url: "https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&w=800&q=80" }
    ]
  },
  {
    id: 102,
    title: "Skyline Premiere",
    property_Type_Id: 1, // House/Flat
    listing_Type_Id: 3, // Sale
    status: 1, // Approved
    address_Line_2: "Sadashiv Nagar, Belagavi",
    image: "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=600&q=80",
    created_At: "2026-05-27T12:00:00Z",
    pricing: [
      {
        sale_Price: 8500000,
        is_negotiable: true,
      }
    ],
    locationData: {
      id: 2,
      address_Line_1: "Sadashiv Nagar, Belagavi",
      address_Line_2: "Sadashiv Nagar",
      city: "Belagavi",
      state: "Karnataka",
      pin_Code: "590001",
      country: "India"
    },
    gMapsLocation: {
      id: 2,
      locationId: 2,
      latitude: 15.8679,
      longitude: 74.5222
    },
    detailData: {
      Title: "Skyline Premiere",
      config: "2",
      built_Up_Area: 1250,
      carpet_Area: 1100,
      bedrooms: 2,
      bathrooms: 2,
      facing: "North-East",
      floor: 4,
      furnishing: "Unfurnished",
      parking: "Both",
      water_Source: "Both",
      lock_In_Period: 0,
      year_Built: "2022-06-15T00:00:00",
      available_From: "2026-05-30T00:00:00",
      description: "Presenting a beautiful, ultra-spacious 2 BHK modern apartment in Sadashiv Nagar, Belagavi. Grand living spaces, excellent accessibility, and premium amenities."
    },
    amenities: [
      { id: 6, amenityId: 6, amenityName: "Private Lawn" },
      { id: 7, amenityId: 7, amenityName: "Clubhouse" },
      { id: 8, amenityId: 8, amenityName: "Intercom Facility" },
      { id: 9, amenityId: 9, amenityName: "Rain Water Harvesting" },
      { id: 10, amenityId: 10, amenityName: "Swimming Pool" }
    ],
    preferences: [
      { id: 3, preferenceId: 3, preferenceName: "Bachelors Allowed", category: "Tenant Type" },
      { id: 4, preferenceId: 4, preferenceName: "Pets Allowed", category: "Rules" }
    ],
    media: [
      { id: 4, property_Id: 102, url: "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=800&q=80" },
      { id: 5, property_Id: 102, url: "https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=800&q=80" }
    ]
  },
  {
    id: 103,
    title: "Heritage Row House",
    property_Type_Id: 1, // House/Flat (Row House)
    listing_Type_Id: 3, // Sale
    status: 1, // Approved
    address_Line_2: "Bhagya Nagar, Belagavi",
    image: "https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=600&q=80",
    created_At: "2026-05-26T09:00:00Z",
    pricing: [
      {
        sale_Price: 11000000,
        is_negotiable: true,
      }
    ],
    locationData: {
      id: 3,
      address_Line_1: "Bhagya Nagar, Belagavi",
      address_Line_2: "Bhagya Nagar",
      city: "Belagavi",
      state: "Karnataka",
      pin_Code: "590006",
      country: "India"
    },
    gMapsLocation: {
      id: 3,
      locationId: 3,
      latitude: 15.8455,
      longitude: 74.5122
    },
    detailData: {
      Title: "Heritage Row House",
      config: "3",
      built_Up_Area: 1800,
      carpet_Area: 1550,
      bedrooms: 3,
      bathrooms: 2,
      facing: "West",
      floor: 1,
      parking: "Both",
      lock_In_Period: 12,
      year_Built: "2018-05-01T00:00:00",
      available_From: "2026-06-15T00:00:00",
      description: "A gorgeous Heritage Row House located in Bhagya Nagar, Belagavi. Ideal for peaceful residential living with ample space, high-quality fittings, and private garden area."
    },
    amenities: [
      { id: 11, amenityId: 11, amenityName: "Power Backup" },
      { id: 12, amenityId: 12, amenityName: "CCTV Cameras" },
      { id: 13, amenityId: 13, amenityName: "Central Air Conditioning" }
    ],
    preferences: [
      { id: 5, preferenceId: 5, preferenceName: "Family Preferred", category: "Usage Policy" }
    ],
    media: [
      { id: 6, property_Id: 103, url: "https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=800&q=80" }
    ]
  },
  {
    id: 104,
    title: "Luxury Coliving Single Room PG",
    property_Type_Id: 4, // PG
    listing_Type_Id: 1, // Rent
    status: 1, // Approved
    address_Line_2: "Jayanagar, Bangalore",
    image: "https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=600&q=80",
    created_At: "2026-05-25T14:30:00Z",
    pricing: [
      {
        rent: 12000,
        deposit: 20000,
        is_negotiable: false,
      }
    ],
    locationData: {
      id: 4,
      address_Line_1: "Stanza Living Elite, 3rd Block East, Jayanagar",
      address_Line_2: "Jayanagar",
      city: "Bangalore",
      state: "Karnataka",
      pin_Code: "560011",
      country: "India"
    },
    gMapsLocation: {
      id: 4,
      locationId: 4,
      latitude: 12.9307,
      longitude: 77.5824
    },
    detailData: {
      Title: "Luxury Coliving Single Room PG",
      type: "coliving",
      sharing_Types: "Single",
      washroom_Type: "Attached",
      food_Included: true,
      gate_Closing_Time: "23:00:00",
      available_From: "2026-06-01T00:00:00",
      description: "Co-living PG with single occupancy rooms equipped with private attached bathrooms, work desks, and high-speed Wi-Fi. Package covers 3 daily nutritious meals, housekeeping, laundry services, and access to a common lounge room."
    },
    amenities: [
      { id: 14, amenityId: 14, amenityName: "Elevator" },
      { id: 15, amenityId: 15, amenityName: "CCTV Cameras" },
      { id: 16, amenityId: 16, amenityName: "Wi-Fi" },
      { id: 17, amenityId: 17, amenityName: "Lounge Area" },
      { id: 18, amenityId: 18, amenityName: "Water Purifier" }
    ],
    preferences: [
      { id: 6, preferenceId: 6, preferenceName: "Working Professionals Only", category: "Profile" },
      { id: 7, preferenceId: 7, preferenceName: "No Smoking", category: "Rules" }
    ],
    media: [
      { id: 7, property_Id: 104, url: "https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=800&q=80" },
      { id: 8, property_Id: 104, url: "https://images.unsplash.com/photo-1598928506311-c55ded91a20c?auto=format&fit=crop&w=800&q=80" }
    ]
  },
  {
    id: 105,
    title: "12,000 Sqft Industrial Plot",
    property_Type_Id: 3, // Commercial Land
    listing_Type_Id: 3, // Sale
    status: 1, // Approved
    address_Line_2: "Devanahalli, Bangalore",
    image: "https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=600&q=80",
    created_At: "2026-05-24T16:00:00Z",
    pricing: [
      {
        sale_Price: 18000000,
        is_negotiable: true,
      }
    ],
    locationData: {
      id: 5,
      address_Line_1: "Plot 42A, KIADB Aerospace Park, Devanahalli",
      address_Line_2: "Devanahalli",
      city: "Bangalore",
      state: "Karnataka",
      pin_Code: "562110",
      country: "India"
    },
    gMapsLocation: {
      id: 5,
      locationId: 5,
      latitude: 13.2386,
      longitude: 77.7121
    },
    detailData: {
      Title: "12,000 Sqft Industrial Plot",
      area: 12000,
      length: 150,
      width: 80,
      facing: "North",
      lock_In_Period: 0,
      water_Source: "Borewell",
      electricity: true,
      available_From: "2026-05-28T00:00:00",
      description: "Superb commercial plot measuring 12,000 sqft in the prestigious KIADB Aerospace Park, Devanahalli. Highly suitable for manufacturing plants, heavy equipment storage, logistics warehouses, or small corporate offices."
    },
    amenities: [
      { id: 19, amenityId: 19, amenityName: "24/7 Security" },
      { id: 20, amenityId: 20, amenityName: "Wide Access Road" },
      { id: 21, amenityId: 21, amenityName: "Fencing" }
    ],
    preferences: [
      { id: 8, preferenceId: 8, preferenceName: "Commercial Use Only", category: "Permits" }
    ],
    media: [
      { id: 9, property_Id: 105, url: "https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=800&q=80" }
    ]
  },
  {
    id: 106,
    title: "Premium 2BHK Flat for Lease",
    property_Type_Id: 1, // House/Flat
    listing_Type_Id: 2, // Lease
    status: 1, // Approved
    address_Line_2: "Indiranagar, Bangalore",
    image: "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=600&q=80",
    created_At: "2026-05-23T08:00:00Z",
    pricing: [
      {
        lease_Amount: 2500000,
        lease_Duration: 36,
        is_negotiable: false,
      }
    ],
    locationData: {
      id: 6,
      address_Line_1: "Flat 102, Shanthi Heights, 12th Main Road, Indiranagar",
      address_Line_2: "Indiranagar",
      city: "Bangalore",
      state: "Karnataka",
      pin_Code: "560038",
      country: "India"
    },
    gMapsLocation: {
      id: 6,
      locationId: 6,
      latitude: 12.9719,
      longitude: 77.6412
    },
    detailData: {
      Title: "Premium 2BHK Flat for Lease",
      config: "2",
      built_Up_Area: 1500,
      carpet_Area: 1300,
      bedrooms: 2,
      bathrooms: 2,
      facing: "South",
      floor: 1,
      furnishing: "Semi-furnished",
      parking: "Both",
      water_Source: "Corporation",
      lock_In_Period: 36,
      year_Built: "2021-09-01T00:00:00",
      available_From: "2026-06-01T00:00:00",
      description: "Modern, extremely spacious 2BHK apartment situated in Indiranagar. Comes with premium wood furnishings, air-conditioning in both bedrooms, safety grills, separate utility area, and private car parking slot."
    },
    amenities: [
      { id: 22, amenityId: 22, amenityName: "Elevator" },
      { id: 23, amenityId: 23, amenityName: "CCTV Cameras" },
      { id: 24, amenityId: 24, amenityName: "Power Backup" },
      { id: 25, amenityId: 25, amenityName: "Intercom Facility" }
    ],
    preferences: [
      { id: 9, preferenceId: 9, preferenceName: "Family/Bachelors", category: "Tenant Type" }
    ],
    media: [
      { id: 10, property_Id: 106, url: "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=800&q=80" },
      { id: 11, property_Id: 106, url: "https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=800&q=80" }
    ]
  },
  {
    id: 107,
    title: "High Footfall Retail Space Storefront",
    property_Type_Id: 2, // Shop
    listing_Type_Id: 1, // Rent
    status: 1, // Approved
    address_Line_2: "MG Road, Bangalore",
    image: "https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=600&q=80",
    created_At: "2026-05-22T10:45:00Z",
    pricing: [
      {
        rent: 65000,
        deposit: 400000,
        is_negotiable: true,
      }
    ],
    locationData: {
      id: 7,
      address_Line_1: "Shop G-5, Metro Plaza, MG Road",
      address_Line_2: "MG Road",
      city: "Bangalore",
      state: "Karnataka",
      pin_Code: "560001",
      country: "India"
    },
    gMapsLocation: {
      id: 7,
      locationId: 7,
      latitude: 12.9744,
      longitude: 77.6089
    },
    detailData: {
      Title: "High Footfall Retail Space Storefront",
      built_Up_Area: 800,
      carpet_Area: 720,
      bathrooms: 1,
      facing: "East",
      floor: 0,
      parking: "Both",
      lock_In_Period: 11,
      year_Built: "2015-03-20T00:00:00",
      available_From: "2026-06-01T00:00:00",
      description: "Spectacular storefront retail shop located in a busy market plaza on MG Road. Enjoys heavy local and tourist footfalls daily. Ready to move with pristine tiled floors, bright track lighting, and a rolling security shutter."
    },
    amenities: [
      { id: 26, amenityId: 26, amenityName: "CCTV Cameras" },
      { id: 27, amenityId: 27, amenityName: "Power Backup" },
      { id: 28, amenityId: 28, amenityName: "Fire Fighting Systems" }
    ],
    preferences: [
      { id: 10, preferenceId: 10, preferenceName: "Brand Outlets Preferred", category: "Tenant Type" }
    ],
    media: [
      { id: 12, property_Id: 107, url: "https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=800&q=80" }
    ]
  },
  {
    id: 108,
    title: "Cozy Boys Sharing PG near IISc",
    property_Type_Id: 4, // PG
    listing_Type_Id: 1, // Rent
    status: 1, // Approved
    address_Line_2: "Malleshwaram, Bangalore",
    image: "https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=600&q=80",
    created_At: "2026-05-21T11:00:00Z",
    pricing: [
      {
        rent: 8500,
        deposit: 15000,
        is_negotiable: false,
      }
    ],
    locationData: {
      id: 8,
      address_Line_1: "Sri Balaji Boys PG, 15th Cross, Malleshwaram",
      address_Line_2: "Malleshwaram",
      city: "Bangalore",
      state: "Karnataka",
      pin_Code: "560003",
      country: "India"
    },
    gMapsLocation: {
      id: 8,
      locationId: 8,
      latitude: 12.9982,
      longitude: 77.5704
    },
    detailData: {
      Title: "Cozy Boys Sharing PG near IISc",
      type: "boys",
      sharing_Types: "Double",
      washroom_Type: "Attached",
      food_Included: false,
      gate_Closing_Time: "22:30:00",
      available_From: "2026-05-29T00:00:00",
      description: "A comfortable, budget-friendly boys' sharing PG. Ideally suited for students at IISc or nearby colleges. Offers regular water supply, daily room cleaning, high-speed Wi-Fi, drinking water, and parking spaces for two-wheelers."
    },
    amenities: [
      { id: 29, amenityId: 29, amenityName: "Wi-Fi" },
      { id: 30, amenityId: 30, amenityName: "Water Purifier" },
      { id: 31, amenityId: 31, amenityName: "Two-Wheeler Parking" }
    ],
    preferences: [
      { id: 11, preferenceId: 11, preferenceName: "Students Only", category: "Profile" }
    ],
    media: [
      { id: 13, property_Id: 108, url: "https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=800&q=80" }
    ]
  }
];
