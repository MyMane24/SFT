import React, { useEffect, useState, useCallback, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useDraft } from "../context/DraftContext";
import { saveDraft, publishDraft } from "../services/DraftService";
import { toast } from "react-toastify";
import { loadGoogleMaps } from "../constants/loadGoogleMaps";
import frontageImg from "../assets/Frontage.png";
import "../styles/PostProperty.css";
import areas from "../data/areas";

const STEPS = [
  { num: 1, title: "Step 1", desc: "Basic Info" },
  { num: 2, title: "Step 2", desc: "Basic Configuration" },
  { num: 3, title: "Step 3", desc: "Media & Highlights" },
  { num: 4, title: "Step 4", desc: "Detailed Configuration" },
  { num: 5, title: "Step 5", desc: "Description" },
  { num: 6, title: "Step 6", desc: "Review & Submit" },
];

const FACING_OPTIONS = ["North", "South", "East", "West", "North-East", "North-West", "South-East", "South-West"];
const FURNISHING_OPTIONS = ["Unfurnished", "Semi-Furnished", "Furnished"];
const WATER_SOURCE_OPTIONS = ["N/A", "BWSSB / Municipal", "Borewell", "Both", "Tanker"];
const ELECTRICITY_OPTIONS = ["N/A", "24×7", "Generator Backup", "Solar"];
const ELECTRICITY_VALUES = { "N/A": "na", "24×7": "24x7", "Generator Backup": "generator-backup", "Solar": "solar" };
const AGE_OPTIONS = ["2026", "2025", "2024", "2023", "2022", "2021", "2020"];
const POSSESSION_OPTIONS = ["Ready to Move", "Under Construction"];
const PARKING_COUNT = ["0", "1", "2", "3", "4"];
const BALCONY_OPTIONS = ["Connected", "Individual", "Room-Attached", "None"];
const TENANT_PREF_OPTIONS = ["Anyone", "Family", "Bachelors", "Students", "Working Professionals"];
const FOOD_PREF_OPTIONS = ["Pure Veg", "No Preference"];
const OWNERSHIP_OPTIONS = ["Free Hold", "Leasehold", "Power of Attorney"];
const TRANSACTION_OPTIONS = ["Resale", "New Booking"];
const HIGHLIGHT_OPTIONS = ["Pet Friendly", "Gated Community", "Smart Home", "Never Occupied"];
const ADDITIONAL_SPACE_OPTIONS = ["Pooja Room", "Study Room", "Dining Hall", "Store Room", "Servant Room"];
const PG_TYPE_OPTIONS = ["Boys", "Girls", "Anyone", "Co-Living"];
const PG_FOOD_OPTIONS = ["Yes", "No", "Optional"];
const PG_MEAL_OPTIONS = ["Breakfast", "Lunch", "Dinner"];
const PG_BATHROOM_OPTIONS = ["Attached", "Common"];
const AMENITIES_LIST = [
  "24×7 Security", "CCTV", "Entertainment Zone", "Swimming Pool", "Gym",
  "Park / Garden", "Lift", "Clubhouse", "Community Hall", "Lobby",
  "Lawn", "Power Backup", "Fire Safety", "Hot Water", "Laundry",
  "TV Cable", "Gas Pipeline", "Drinking Water", "WiFi", "AC",
  "Temple", "Street Light", "Compound Wall",
  "Cafeteria", "Smoking Zone", "Common Dining Hall", "Cleaning Services", "Fire Exit",
];
const PG_AMENITIES_LIST = [
  "Gym", "Laundry", "Hot Water", "Drinking Water", "AC", "WiFi", "TV",
  "Lift", "Security", "Power Backup", "CCTV",
  "Electric Stove", "Washing Machine", "Cupboard",
];
const INDEPENDENT_HOUSE_AMENITIES = [
  "Power Backup", "Park", "CCTV", "Lawn", "Security", "Swimming Pool",
  "WiFi", "Lift", "Gas Pipeline", "AC", "TV Cable", "Fire Safety",
  "Drinking Water", "Hot Water", "Laundry", "Community Hall", "Lobby", "Gym",
];
const COMMERCIAL_AMENITIES = [
  "Lift", "Power Backup", "CCTV", "Security", "Wi-Fi", "AC", "Fire Safety",
  "Lobby", "Drinking Water", "Cleaning Services", "Smoking Zone",
  "Cafeteria", "Common Dining Area",
];
const LAND_AMENITIES = [
  "Water Connection", "Electricity Connection", "Road Access", "Boundary Wall",
  "Level Plot", "Corner Plot", "Wide Road Frontage", "Gated Community",
  "Street Light", "Compound Wall",
];
const COMMERCIAL_LAND_AMENITIES = [
  "Street Lights", "Drainage", "UnderGround Drainage", "CCTV",
  "Security", "Level Plot", "Gated Community",
];
const SUITABLE_BUSINESS_OPTIONS = [
  "IT / Tech", "Academy / Coaching", "Backend Office", "Retail",
  "Clinic / Medical", "Restaurant / Café", "Gym / Fitness", "Other",
];
const WATER_SOURCE_VALUES = {
  "N/A": "na",
  "BWSSB / Municipal": "bwssb",
  "Borewell": "borewell",
  "Both": "both",
  "Tanker": "tanker",
};
const SUITABLE_BUSINESS_VALUES = {
  "IT / Tech": "it",
  "Academy / Coaching": "academy",
  "Backend Office": "backend-office",
  "Retail": "retail",
  "Clinic / Medical": "clinic",
  "Restaurant / Café": "restaurant",
  "Gym / Fitness": "gym",
  "Other": "other",
};
const BUILDING_TYPES = ["residential", "commercial", "agricultural"];
const PROPERTY_TYPE_OPTIONS = [
  { value: "apartment", label: "Apartment", btypes: ["residential"] },
  { value: "villa", label: "Villa", btypes: ["agricultural"] },
  { value: "plot", label: "Plot", btypes: ["residential", "agricultural"] },
  { value: "builder-floor", label: "Builder Floor", btypes: ["agricultural"] },
  { value: "independent-house", label: "Independent House", btypes: ["residential", "agricultural"] },
  { value: "pg", label: "PG", btypes: ["residential"], ltypes: ["rent"] },
  { value: "office-space", label: "Office Space", btypes: ["commercial"] },
  { value: "shop", label: "Shop", btypes: ["commercial"] },
  { value: "land", label: "Land", btypes: ["commercial"] },
  { value: "warehouse", label: "Warehouse", btypes: ["commercial"] },
  { value: "industrial-plot", label: "Industrial Plot", btypes: ["commercial"] },
];
const LISTING_TYPES = ["sale", "rent", "lease"];
const CITIES = ["belagavi", "hubballi"];
const cityKey = (c) => c === "hubballi" ? "Hubballi" : "Belagavi";

const fmtBHK = (v) => {
  if (!v) return "";
  const map = { "single-room": "Single Room", "1rk": "1 RK", "6-plus": "6+ BHK" };
  return map[v] || (v + " BHK");
};

const PostProperty = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { draftId, saveDraftId, clearDraft } = useDraft();

  const [currentStep, setCurrentStep] = useState(1);
  const [ownerId, setOwnerId] = useState(null);
  const [ownerName, setOwnerName] = useState("");
  const [ownerPhone, setOwnerPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [published, setPublished] = useState(false);
  const [errors, setErrors] = useState({});

  // Step 1: Basic Info
  const [listingType, setListingType] = useState("");
  const [buildingType, setBuildingType] = useState("");
  const [propertyType, setPropertyType] = useState("");
  const [city, setCity] = useState("");
  const [locality, setLocality] = useState("");
  const [bhk, setBhk] = useState("");
  const [plotSize, setPlotSize] = useState("");
  const [plotLength, setPlotLength] = useState("");
  const [plotWidth, setPlotWidth] = useState("");
  const [plotAreaUnit, setPlotAreaUnit] = useState("sqft");
  const [plotLengthFrontage, setPlotLengthFrontage] = useState(true);
  const [plotWidthFrontage, setPlotWidthFrontage] = useState(false);
  const [showFrontageInfo, setShowFrontageInfo] = useState(false);
  const [carpetArea, setCarpetArea] = useState("");
  const [builtupArea, setBuiltupArea] = useState("");
  const [superBuiltupArea, setSuperBuiltupArea] = useState("");
  const [commercialArea, setCommercialArea] = useState("");
  const [commercialAreaUnit, setCommercialAreaUnit] = useState("sqft");
  const [commercialCarpetArea, setCommercialCarpetArea] = useState("");
  const [commercialCarpetUnit, setCommercialCarpetUnit] = useState("sqft");
  const [price, setPrice] = useState("");
  const [rentPerSqft, setRentPerSqft] = useState("");
  const [priceType, setPriceType] = useState("");
  const [priceNegotiable, setPriceNegotiable] = useState("");
  const [additionalCharges, setAdditionalCharges] = useState([{ chargeName: "", frequency: "One Time", unit: "Total Amount", amount: "" }]);
  const [deposit, setDeposit] = useState("");
  const [depositNegotiable, setDepositNegotiable] = useState("");

  // Step 2: Basic Configuration
  const [possession, setPossession] = useState("");
  const [age, setAge] = useState("");
  const [bedrooms, setBedrooms] = useState("");
  const [bathrooms, setBathrooms] = useState("");
  const [coveredParking, setCoveredParking] = useState("");
  const [openParking, setOpenParking] = useState("");
  const [floorOption, setFloorOption] = useState("");
  const [balcony, setBalcony] = useState("");
  const [lockInPeriod, setLockInPeriod] = useState("");
  const [tenantPref, setTenantPref] = useState("");
  const [foodPref, setFoodPref] = useState("");
  const [commercialBusinessType, setCommercialBusinessType] = useState("");
  const [commercialCoveredParking, setCommercialCoveredParking] = useState("");
  const [commercialCoveredParkingOther, setCommercialCoveredParkingOther] = useState("");
  const [commercialOpenParking, setCommercialOpenParking] = useState("");
  const [commercialOpenParkingOther, setCommercialOpenParkingOther] = useState("");
  const [commercialWashroom, setCommercialWashroom] = useState("");
  const [commercialStoreroom, setCommercialStoreroom] = useState("");
  const [pgType, setPgType] = useState("");
  const [pgSharingTypes, setPgSharingTypes] = useState([]);
  const [pgOtherCount, setPgOtherCount] = useState("");
  const [pgPricing, setPgPricing] = useState({});
  const [pgFood, setPgFood] = useState("");
  const [pgMeals, setPgMeals] = useState([]);
  const [pgMealsNA, setPgMealsNA] = useState(false);
  const [pgMealCharges, setPgMealCharges] = useState({});
  const [pgMealIncluded, setPgMealIncluded] = useState({});
  const [pgGateTime, setPgGateTime] = useState("");
  const [pgBathroom, setPgBathroom] = useState("");
  const [pgBathroomSharing, setPgBathroomSharing] = useState("");
  const [mattressProvided, setMattressProvided] = useState("");
  const [cleaningProvided, setCleaningProvided] = useState("");
  const [studyTableProvided, setStudyTableProvided] = useState("");
  const [pgRules, setPgRules] = useState("");
  const [pgParking, setPgParking] = useState([]);
  const [pgParkingNA, setPgParkingNA] = useState(false);
  const [pgAmenities, setPgAmenities] = useState([]);

  // Step 3: Media & Highlights
  const [images, setImages] = useState([]);
  const [coverIndex, setCoverIndex] = useState(0);
  const [videoFile, setVideoFile] = useState(null);
  const [flooring, setFlooring] = useState("");
  const [tower, setTower] = useState("");
  const [unitNo, setUnitNo] = useState("");
  const [unitPrivate, setUnitPrivate] = useState(false);
  const [ownership, setOwnership] = useState("");
  const [highlights, setHighlights] = useState([]);
  const [apartmentName, setApartmentName] = useState("");
  const [isPenthouse, setIsPenthouse] = useState(false);
  const [builderName, setBuilderName] = useState("");
  const [additionalSpaces, setAdditionalSpaces] = useState([]);
  const [floorPlanFile, setFloorPlanFile] = useState(null);

  // Step 4: Detailed Configuration
  const [furnishing, setFurnishing] = useState("");
  const [powerBackup, setPowerBackup] = useState("");
  const [facing, setFacing] = useState([]);
  const [floorNo, setFloorNo] = useState("");
  const [totalFloors, setTotalFloors] = useState("");
  const [transactionType, setTransactionType] = useState("");
  const [roadWidth, setRoadWidth] = useState("");
  const [roadUnit, setRoadUnit] = useState("feet");
  const [frontage1Width, setFrontage1Width] = useState("");
  const [frontage2Width, setFrontage2Width] = useState("");
  const [amenities, setAmenities] = useState([]);
  const [suitableBusiness, setSuitableBusiness] = useState([]);
  const [waterSource, setWaterSource] = useState("");
  const [electricitySupply, setElectricitySupply] = useState("");

  // Commercial Land/Plot fields
  const [commercialLandSuitable, setCommercialLandSuitable] = useState("");
  const [commercialLandType, setCommercialLandType] = useState("");
  const [commercialLandSharing, setCommercialLandSharing] = useState("");
  const [fencingAvailable, setFencingAvailable] = useState("");
  const [compoundWall, setCompoundWall] = useState("");

  // Step 5: Description
  const [oneLiner, setOneLiner] = useState("");
  const [description, setDescription] = useState("");

  const [failedSteps, setFailedSteps] = useState([]);
  const [aiDescriptions, setAiDescriptions] = useState([]);

  const generateSamples = useCallback(() => {
    const bhkLabel = fmtBHK(bhk) || "2 BHK";
    const fmtType = (t) => t === "pg" ? "PG" : t ? t.replace(/-/g, " ") : "apartment";
    const furnishingLabel = furnishing ? furnishing.replace(/-/g, " ") : "furnished";
    const cityName = city === "belagavi" ? "Belagavi" : "Hubballi";
    const samples = [
      `This ${bhkLabel} ${furnishingLabel} ${fmtType(propertyType)} in ${cityName} offers a perfect blend of comfort and convenience. With spacious rooms, modern amenities, and a prime location, it's an ideal home for families.`,
      `Discover luxury living at its finest with this ${bhkLabel} ${fmtType(propertyType)} in ${cityName}. The property boasts ${furnishingLabel} interiors with premium fittings and ample natural light.`,
      `A must-see ${bhkLabel} ${furnishingLabel} ${fmtType(propertyType)} in the heart of ${cityName}. Well-ventilated rooms, modern kitchen, and excellent connectivity make this a great investment.`,
    ];
    return samples;
  }, [bhk, furnishing, propertyType, city]);
  const [showWalkthrough, setShowWalkthrough] = useState(false);
  const [showMapPicker, setShowMapPicker] = useState(false);
  const [showLocalityList, setShowLocalityList] = useState(false);

  // Google Maps
  const [mapLoaded, setMapLoaded] = useState(false);
  const [selectedLat, setSelectedLat] = useState(null);
  const [selectedLng, setSelectedLng] = useState(null);
  const [mapAddress, setMapAddress] = useState("");
  const [mapLocationName, setMapLocationName] = useState("");
  const mapInstanceRef = useRef(null);
  const mapMarkerRef = useRef(null);
  const mapContainerRef = useRef(null);
  const geocoderRef = useRef(null);

  const fileInputRef = useRef(null);
  const walkthroughRef = useRef(null);
  const videoInputRef = useRef(null);
  const floorPlanInputRef = useRef(null);
  const editorRef = useRef(null);

  const effectiveDraftId = location.state?.draftId || draftId;
  const isRentOrLease = listingType === "rent" || listingType === "lease";
  const isPg = propertyType === "pg";
  const isPlot = buildingType === "commercial" || propertyType === "land" || propertyType === "plot";
  const isCommercialAreaType = buildingType === "commercial" && (propertyType === "office-space" || propertyType === "shop");
  const isRentalResidential = listingType === "rent" && buildingType === "residential" && (propertyType === "independent-house" || propertyType === "apartment");
  const isLand = propertyType === "land" || propertyType === "plot" || propertyType === "warehouse" || propertyType === "industrial-plot";
  const isDualRent = (isCommercialAreaType && listingType === "rent") || (isLand && isRentOrLease);

  // Auto-select property type when building/listing type changes
  useEffect(() => {
    if (buildingType === "agricultural") {
      setPropertyType("");
      return;
    }
    const visible = PROPERTY_TYPE_OPTIONS.filter(pt =>
      pt.btypes.includes(buildingType) && (!pt.ltypes || pt.ltypes.includes(listingType))
    );
    if (visible.length > 0 && !visible.some(pt => pt.value === propertyType)) {
      setPropertyType(visible[0].value);
    }
  }, [buildingType, listingType]);

  // Owner ID
  useEffect(() => {
    if (location.state?.ownerId) {
      setOwnerId(location.state.ownerId);
    } else {
      const storedUser = localStorage.getItem("user") || localStorage.getItem("currentUser");
      if (storedUser) {
        try {
          const parsed = JSON.parse(storedUser);
          setOwnerId(parsed.Id || parsed.id || parsed.user_Id || parsed.userId);
        } catch (error) {
          void error;
        }
      }
    }
  }, [location.state]);

  // Sync description state → contentEditable when changed externally (AI/voice)
  useEffect(() => {
    if (editorRef.current && document.activeElement !== editorRef.current) {
      editorRef.current.innerHTML = description || "";
    }
  }, [description]);

  // Beforeunload warning
  useEffect(() => {
    const handleBeforeUnload = (e) => {
      const hasData = locality || price || oneLiner || carpetArea || builtupArea || superBuiltupArea || commercialArea || commercialCarpetArea || images.length;
      if (hasData) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [locality, price, oneLiner, carpetArea, builtupArea, superBuiltupArea, commercialArea, commercialCarpetArea, images]);

  // Auto-check penthouse when floor equals total floors
  useEffect(() => {
    if (floorNo && totalFloors && Number(floorNo) === Number(totalFloors)) {
      setIsPenthouse(true);
    }
  }, [floorNo, totalFloors]);

  // Sync rentPerSqft when price or area changes (for draft restore)
  useEffect(() => {
    if (!isDualRent) return;
    const area = isLand ? (parseFloat(plotLength || 0) * parseFloat(plotWidth || 0)) : parseFloat(commercialArea || commercialCarpetArea);
    const priceNum = parseInt(String(price || "").replace(/[^0-9]/g, ""), 10);
    if (priceNum && area && area > 0) {
      const calc = Math.round(priceNum / area);
      setRentPerSqft(prev => String(calc));
    }
  }, [commercialArea, commercialCarpetArea, plotLength, plotWidth, isLand, isDualRent]);

  useEffect(() => {
    if (propertyType && city) {
      const samples = generateSamples();
      setAiDescriptions(samples.slice(0, 2));
    }
  }, [generateSamples, propertyType, city]);

  const execFormat = (cmd) => {
    if (editorRef.current) {
      editorRef.current.focus();
      document.execCommand(cmd, false, null);
      setDescription(editorRef.current.innerHTML);
    }
  };

  const startVoiceInput = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast.error("Voice input is not supported in this browser. Try Chrome or Edge.");
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = "en-US";
    recognition.interimResults = false;
    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setDescription(prev => (prev ? prev + " " : "") + transcript);
    };
    recognition.onerror = () => {
      toast.error("Voice input failed. Please try again.");
    };
    recognition.start();
  };

  const getDraftPayload = useCallback(() => {
    const d = {
      ownerName,
      ownerPhone,
      listingType,
      buildingType,
      propertyTypeName: propertyType,
      listingTypeName: listingType,
      city,
      locality,
      BHK: bhk,
      plotSize,
      plotLength: plotLength ? Number(plotLength) : null,
      plotWidth: plotWidth ? Number(plotWidth) : null,
      plotAreaUnit,
      plotLengthFrontage,
      plotWidthFrontage,
      carpetArea: carpetArea ? Number(carpetArea) : null,
      builtupArea: builtupArea ? Number(builtupArea) : null,
      superBuiltupArea: superBuiltupArea ? Number(superBuiltupArea) : null,
      commercialArea: commercialArea ? Number(commercialArea) : null,
      commercialAreaUnit,
      commercialCarpetArea: commercialCarpetArea ? Number(commercialCarpetArea) : null,
      commercialCarpetUnit,
      salePrice: listingType === "sale" && price ? Number(price) : null,
      rent: listingType === "rent" && price ? Number(price) : null,
      leaseAmount: listingType === "lease" && price ? Number(price) : null,
      deposit: deposit ? Number(deposit) : null,
      priceType,
      priceNegotiable,
      depositNegotiable,
      isNegotiable: priceNegotiable === "yes",
      rentType: isDualRent ? (price && rentPerSqft ? "per_sqft" : "total") : null,
      rentPerSqft: isDualRent && rentPerSqft ? Number(rentPerSqft) : null,
      possession,
      age,
      bedrooms: bedrooms ? Number(bedrooms) : null,
      bathrooms: bathrooms ? Number(bathrooms) : null,
      coveredParking: coveredParking ? Number(coveredParking) : null,
      openParking: openParking ? Number(openParking) : null,
      balcony,
      floorOption,
      commercialBusinessType: isCommercialAreaType ? commercialBusinessType : null,
      commercialWashroom: isCommercialAreaType && commercialWashroom && commercialWashroom !== "N/A" ? Number(commercialWashroom) : null,
      commercialCoveredParking: isCommercialAreaType && commercialCoveredParking && commercialCoveredParking !== "N/A" ? (commercialCoveredParking === "other" ? 0 : Number(commercialCoveredParking)) : null,
      commercialOpenParking: isCommercialAreaType && commercialOpenParking && commercialOpenParking !== "N/A" ? (commercialOpenParking === "other" ? 0 : Number(commercialOpenParking)) : null,
      commercialStoreroom: isCommercialAreaType && commercialStoreroom ? commercialStoreroom === "yes" : null,
      lockInPeriod: lockInPeriod ? Number(lockInPeriod) : null,
      tenantPref,
      foodPref,
      pgType,
      pgSharingTypes,
      pgPricing,
      pgFood,
      pgMeals,
      pgMealCharges,
      pgMealIncluded,
      pgBathroomSharing,
      pgGateTime,
      pgBathroom,
      pgParking,
      pgAmenities,
      pgParkingNA,
      mattressProvided,
      cleaningProvided,
      studyTableProvided,
      pgRules,
      flooring,
      tower,
      unitNo,
      unitPrivate,
      ownership,
      highlights,
      apartmentName,
      isPenthouse,
      builderName,
      additionalSpaces,
      images: images.map((img, idx) => ({
        tag: img.tag,
        name: img.file?.name || null,
        isCover: idx === coverIndex,
      })),
      floorPlanUrl: floorPlanFile?.name || null,
      videoUrl: videoFile?.name || null,
      furnishing,
      powerBackup,
      facing: facing.length ? facing.join(",") : "",
      floorNo: floorNo ? Number(floorNo) : null,
      totalFloors: totalFloors ? Number(totalFloors) : null,
      transactionType,
      roadWidth: roadWidth ? Number(roadWidth) : null,
      roadUnit,
      frontage1Width: frontage1Width ? Number(frontage1Width) : null,
      frontage2Width: frontage2Width ? Number(frontage2Width) : null,
      amenities,
      suitableBusiness,
      waterSource,
      electricitySupply,
      commercialLandSuitable,
      commercialLandType,
      commercialLandSharing,
      fencingAvailable,
      compoundWall,
      oneLiner,
      description,
      additionalCharges,
      latitude: selectedLat,
      longitude: selectedLng,
      locationName: mapLocationName || "Property Location",
      fullMapAddress: mapAddress,
    };
    return d;
  }, [
    ownerName, ownerPhone, listingType, buildingType, propertyType, city, locality,
    bhk, plotSize, plotLength, plotWidth, plotAreaUnit, plotLengthFrontage, plotWidthFrontage, carpetArea, builtupArea, superBuiltupArea,
    commercialArea, commercialAreaUnit, commercialCarpetArea, commercialCarpetUnit,
    price, priceType, priceNegotiable, deposit, depositNegotiable,
    possession, age, bedrooms, bathrooms, coveredParking, openParking, balcony, floorOption,
    lockInPeriod, tenantPref, foodPref, pgType, pgSharingTypes, pgPricing, pgFood, pgMeals,
    pgGateTime, pgBathroom, pgParking, pgAmenities,
    flooring, tower, unitNo, unitPrivate, ownership, highlights, apartmentName,
    isPenthouse, builderName, additionalSpaces, images, coverIndex, floorPlanFile, videoFile,
    furnishing, powerBackup, facing, floorNo, totalFloors,
    transactionType, roadWidth, roadUnit, frontage1Width, frontage2Width, amenities, suitableBusiness,
    waterSource, electricitySupply, commercialLandSuitable, commercialLandType, commercialLandSharing, fencingAvailable, compoundWall,
    oneLiner, description, additionalCharges,
    selectedLat, selectedLng, mapLocationName, mapAddress,
  ]);

  const validateStep = (step) => {
    const errs = {};
    if (step === 1) {
      if (!ownerName.trim()) errs.ownerName = true;
      if (!ownerPhone || ownerPhone.length < 10) errs.ownerPhone = true;
      if (!listingType) errs.listingType = true;
      if (!buildingType) errs.buildingType = true;
      if (buildingType !== "agricultural" && !propertyType) errs.propertyType = true;
      if (!city) errs.city = true;
      if (!locality) errs.locality = true;
      if (isCommercialAreaType) {
        if (!commercialArea || Number(commercialArea) <= 0) errs.commercialArea = true;
        if (!commercialCarpetArea || Number(commercialCarpetArea) <= 0) errs.commercialCarpetArea = true;
      } else if (isPlot) {
        if (!plotLength || !plotWidth || Number(plotLength) <= 0 || Number(plotWidth) <= 0) errs.plotSize = true;
        if (!plotLengthFrontage && !plotWidthFrontage) errs.plotFrontage = true;
      } else if (isPg) {
        if (!pgType) errs.pgType = true;
        if (pgSharingTypes.length === 0) errs.pgSharingTypes = true;
      } else {
        if (!bhk) errs.bhk = true;
      }
      if (!isPlot && !isCommercialAreaType && !isPg) {
        if (!carpetArea) errs.carpetArea = true;
        if (!builtupArea) errs.builtupArea = true;
      }
      if (!isPg) {
        if (!price) errs.price = true;
        if (!priceType) errs.priceType = true;
        if (priceType === "base-price") {
          const hasInvalid = additionalCharges.some((r) => !r.chargeName || !r.amount || (r.chargeName === "other" && !r.customName));
          if (hasInvalid) errs.additionalCharges = true;
        }
        if (isRentOrLease) {
          if (!deposit) errs.deposit = true;
        }
      } else {
        const hasMissingPricing = pgSharingTypes.some((st) => {
          const p = pgPricing[st];
          return !p || !p.rent || !p.deposit;
        });
        if (hasMissingPricing) errs.pgPricing = true;
      }
      if (!priceNegotiable) errs.priceNegotiable = true;
      if (isRentOrLease) {
        if (!depositNegotiable) errs.depositNegotiable = true;
      }
      if (!selectedLat) errs.selectedLat = true;
    } else if (step === 2) {
      if (!possession) errs.possession = true;
      if (!isPg && !isLand) {
        if (!age) errs.age = true;
      }
      if (isCommercialAreaType) {
        if (!commercialBusinessType) errs.commercialBusinessType = true;
        if (!floorOption) errs.floorOption = true;
        if (floorOption === "number") {
          if (!floorNo) errs.floorNo = true;
          if (!totalFloors) errs.totalFloors = true;
          if (floorNo && totalFloors && Number(floorNo) > Number(totalFloors)) errs.floorNo = true;
        }
        if (!commercialWashroom) errs.commercialWashroom = true;
        if (!commercialCoveredParking) errs.commercialCoveredParking = true;
        if (commercialCoveredParking === "other" && (!commercialCoveredParkingOther || !Number(commercialCoveredParkingOther))) errs.commercialCoveredParking = true;
        if (!commercialOpenParking) errs.commercialOpenParking = true;
        if (commercialOpenParking === "other" && (!commercialOpenParkingOther || !Number(commercialOpenParkingOther))) errs.commercialOpenParking = true;
        if (!balcony) errs.balcony = true;
        if (isRentOrLease && !lockInPeriod) errs.lockInPeriod = true;
      } else {
        if (!isLand && !bedrooms) errs.bedrooms = true;
        if (!isPg && !isLand) {
          if (!bathrooms) errs.bathrooms = true;
        }
        if (!isPg && !isLand && (coveredParking === "" || coveredParking === undefined)) errs.coveredParking = true;
        if (!isPg && !isLand && (openParking === "" || openParking === undefined)) errs.openParking = true;
        if (!isPg) {
          if (isRentalResidential && propertyType === "apartment") {
            if (!isPenthouse && !floorNo) errs.floorNo = true;
            if (!totalFloors) errs.totalFloors = true;
            if (!isPenthouse && floorNo && totalFloors && Number(floorNo) > Number(totalFloors)) errs.floorNo = true;
          } else {
            if (!isLand && !floorOption) errs.floorOption = true;
            if (floorOption === "number") {
              if (!floorNo) errs.floorNo = true;
              if (!totalFloors) errs.totalFloors = true;
            }
          }
        }
        if (isPg) {
          if (!floorOption) errs.floorOption = true;
          if (floorOption === "number") {
            if (!floorNo) errs.floorNo = true;
            if (!totalFloors) errs.totalFloors = true;
            if (floorNo && totalFloors && Number(floorNo) > Number(totalFloors)) errs.floorNo = true;
          }
        }
        if (!isPg && !isLand) {
          if (!balcony) errs.balcony = true;
        }
        if (!isPg) {
          if (!facing.length) errs.facing = true;
        }
        if (isLand && buildingType === "commercial") {
          if (!commercialLandSuitable) errs.commercialLandSuitable = true;
          if (!commercialLandType) errs.commercialLandType = true;
          if (!commercialLandSharing) errs.commercialLandSharing = true;
          if (!fencingAvailable) errs.fencingAvailable = true;
          if (!compoundWall) errs.compoundWall = true;
        }
        if (isRentOrLease) {
          if (!isPg) {
            if (!lockInPeriod) errs.lockInPeriod = true;
          }
          if (!isLand && !tenantPref) errs.tenantPref = true;
          if (!isPg && !isLand) {
            if (!foodPref) errs.foodPref = true;
          }
        }
        if (isPg) {
          if (!mattressProvided) errs.mattressProvided = true;
          if (!cleaningProvided) errs.cleaningProvided = true;
          if (!studyTableProvided) errs.studyTableProvided = true;
          if (!pgGateTime) errs.pgGateTime = true;
          if (!pgBathroom) errs.pgBathroom = true;
          if (pgBathroom === "common" && !pgBathroomSharing) errs.pgBathroomSharing = true;
          if (!pgParkingNA && (!pgParking || pgParking.length === 0)) errs.pgParking = true;
          if (!pgMealsNA && pgMeals.length === 0) errs.pgMeals = true;
          if (pgMeals.length > 0) {
            const missingCharge = pgMeals.some((m) => !pgMealIncluded[m] && !pgMealCharges[m]);
            if (missingCharge) errs.pgMealCharges = true;
          }
        }
      }
    } else if (step === 3) {
      if (images.length < 5) errs.images = true;
      if (        (isRentalResidential || isPg || isCommercialAreaType || isLand || buildingType === "residential") && amenities.length === 0) errs.amenities = true;
    } else if (step === 4) {
      if (!isLand && !furnishing) errs.furnishing = true;
      if (buildingType === "residential" || isLand) {
        const cornerPlot = isLand && plotLengthFrontage && plotWidthFrontage;
        if (cornerPlot && facing.length >= 2) {
          if (!frontage1Width) errs.frontage1Width = true;
          if (!frontage2Width) errs.frontage2Width = true;
        } else if (cornerPlot || isLand) {
          if (!roadWidth) errs.roadWidth = true;
        }
        if (!waterSource) errs.waterSource = true;
        if (!electricitySupply) errs.electricitySupply = true;
      }
    } else if (step === 5) {
      if (!oneLiner.trim()) errs.oneLiner = true;
    }
    setErrors(errs);
    return Object.keys(errs);
  };

  const goToStep = (step) => {
    setCurrentStep(step);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const ERROR_LABELS = {
    ownerName: "Owner name", ownerPhone: "Owner phone", listingType: "Listing type",
    buildingType: "Building type", propertyType: "Property type", city: "City",
    locality: "Locality", commercialArea: "Commercial area", commercialCarpetArea: "Carpet area",
    plotSize: "Plot size", plotFrontage: "Frontage", pgType: "PG type", pgSharingTypes: "Sharing type", pgPricing: "PG pricing", bhk: "BHK",
    carpetArea: "Carpet area", builtupArea: "Built-up area", price: "Price",
    priceType: "Price type", priceNegotiable: "Price negotiable", additionalCharges: "Additional charges",
    deposit: "Deposit", depositNegotiable: "Deposit negotiable", selectedLat: "Location",
    possession: "Possession status", age: "Age of property", bedrooms: "Bedrooms",
    bathrooms: "Bathrooms", coveredParking: "Covered parking", openParking: "Open parking",
    floorNo: "Floor number", totalFloors: "Total floors", floorOption: "Floor option",
    balcony: "Balcony", facing: "Facing", lockInPeriod: "Lock-in period",
    tenantPref: "Tenant preference", foodPref: "Food preference", images: "Images",
    amenities: "Amenities", furnishing: "Furnishing", roadWidth: "Road width",
    pgMeals: "Meals provided", pgParking: "Parking", pgMealCharges: "Meal charges",
    mattressProvided: "Mattress", cleaningProvided: "Cleaning", studyTableProvided: "Study table",
    pgGateTime: "Gate closing time", pgBathroom: "Bathroom", pgBathroomSharing: "Bathroom sharing",
    waterSource: "Water source", electricitySupply: "Electricity supply", oneLiner: "One-line description",
    commercialBusinessType: "Suitable business", commercialWashroom: "Washroom",
    commercialCoveredParking: "Covered parking", commercialOpenParking: "Open parking",
    commercialLandSuitable: "Suitable for", commercialLandType: "Land type", commercialLandSharing: "Sharing allowed",
    fencingAvailable: "Fencing", compoundWall: "Compound wall",
    frontage1Width: "Frontage 1 road width", frontage2Width: "Frontage 2 road width",
  };

  const handleNext = () => {
    const errs = validateStep(currentStep);
    const errKeys = Object.keys(errs);
    if (errKeys.length > 0) {
      setFailedSteps(prev => prev.includes(currentStep) ? prev : [...prev, currentStep]);
      const labels = errKeys.map(k => ERROR_LABELS[k] || k);
      toast.error("Fill all required fields: " + labels.join(", "));
      return;
    }
    setFailedSteps(prev => prev.filter(s => s !== currentStep));
    const nextStep = isPg && currentStep === 3 ? 5 : currentStep + 1;
    if (nextStep <= 6) goToStep(nextStep);
  };

  const handlePrev = () => {
    if (currentStep > 1) {
      const prevStep = isPg && currentStep === 5 ? 3 : currentStep - 1;
      goToStep(prevStep);
    }
  };

  const handleSaveAndExit = async () => {
    if (!ownerId) {
      toast.error("Please log in first.");
      return;
    }
    setLoading(true);
    try {
      const payload = {
        draftId: effectiveDraftId || null,
        ownerId,
        currentStep: String(currentStep),
        data: getDraftPayload(),
      };
      const res = await saveDraft(payload);
      if (res?.draftId) saveDraftId(res.draftId);
      toast.success("Draft saved!");
      navigate("/home");
    } catch (err) {
      toast.error(err.message || "Failed to save draft.");
    } finally {
      setLoading(false);
    }
  };

  const uploadFile = async (file, propertyId, mediaType, isPrimary) => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("propertyId", propertyId);
    formData.append("mediaType", mediaType);
    if (isPrimary) formData.append("isPrimary", "true");
    const res = await fetch("/api/Media/upload", {
      method: "POST",
      body: formData,
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(text || "Upload failed");
    }
    return res.json();
  };

  const handlePublish = async () => {
    const errs = validateStep(currentStep);
    const errKeys = Object.keys(errs);
    if (errKeys.length > 0) {
      toast.error("Missing: " + errKeys.join(", "));
      return;
    }
    if (images.length < 5) {
      toast.error("Please upload at least 5 photos.");
      return;
    }
    setPublishing(true);
    try {
      const payload = {
        draftId: effectiveDraftId || null,
        ownerId,
        currentStep: String(currentStep),
        data: getDraftPayload(),
      };
      const saveRes = await saveDraft(payload);
      const finalDraftId = saveRes?.draftId || effectiveDraftId;
      if (finalDraftId) saveDraftId(finalDraftId);
      const publishRes = await publishDraft(finalDraftId);
      if (publishRes?.propertyId) {
        const propertyId = publishRes.propertyId;
        const uploads = images.map((img, idx) =>
          uploadFile(img.file, propertyId, "image", idx === coverIndex)
        );
        if (videoFile) {
          uploads.push(uploadFile(videoFile, propertyId, "video", false));
        }
        if (floorPlanFile) {
          const mime = floorPlanFile.type;
          const mediaType = mime === "application/pdf" ? "pdf" : "image";
          uploads.push(uploadFile(floorPlanFile, propertyId, mediaType, false));
        }
        await Promise.all(uploads);
        setPublished(true);
        clearDraft();
        toast.success("Property published successfully!");
      }
    } catch (err) {
      toast.error(err.message || "Publishing failed.");
    } finally {
      setPublishing(false);
    }
  };

  // ============================================
  // Google Maps: load API & init map
  // ============================================
  useEffect(() => {
    if (!showMapPicker || !mapContainerRef.current) return;
    if (mapInstanceRef.current) {
      mapInstanceRef.current = null;
      mapMarkerRef.current = null;
    }
    loadGoogleMaps()
      .then(() => {
        if (!mapContainerRef.current) return;
        geocoderRef.current = new window.google.maps.Geocoder();
        const cityCoords = city === "hubballi" ? { lat: 15.3647, lng: 75.1240 } : { lat: 15.8497, lng: 74.4977 };
        const instance = new window.google.maps.Map(mapContainerRef.current, {
          center: cityCoords,
          zoom: 13,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: false,
          zoomControl: true,
        });
        instance.addListener("click", (e) => placeMapMarker(e.latLng));
        mapInstanceRef.current = instance;
        setMapLoaded(true);
        if (locality) {
          geocoderRef.current.geocode({ address: `${locality}, ${city === "hubballi" ? "Hubballi" : "Belagavi"}` }, (results, status) => {
            if (status === "OK" && results[0]) {
              instance.setCenter(results[0].geometry.location);
              instance.setZoom(15);
            }
          });
        }
      })
      .catch(() => {});
    return () => {
      mapInstanceRef.current = null;
      mapMarkerRef.current = null;
    };
  }, [showMapPicker]);

  // Restore marker when lat/lng already set (e.g. from draft)
  useEffect(() => {
    if (!mapLoaded || !selectedLat || !selectedLng || !mapInstanceRef.current) return;
    const latLng = new window.google.maps.LatLng(selectedLat, selectedLng);
    mapInstanceRef.current.setCenter(latLng);
    mapInstanceRef.current.setZoom(16);
    placeMapMarker(latLng);
  }, [mapLoaded, selectedLat, selectedLng]);

  const reverseGeocode = (latLng) => {
    if (!geocoderRef.current) return;
    geocoderRef.current.geocode({ location: latLng }, (results, status) => {
      if (status === "OK" && results[0]) {
        setMapAddress(results[0].formatted_address);
      }
    });
  };

  const placeMapMarker = (latLng) => {
    if (mapMarkerRef.current) mapMarkerRef.current.setMap(null);
    const marker = new window.google.maps.Marker({
      map: mapInstanceRef.current,
      position: latLng,
      draggable: true,
      animation: window.google.maps.Animation.DROP,
    });
    marker.addListener("dragend", () => {
      const pos = marker.getPosition();
      setSelectedLat(pos.lat());
      setSelectedLng(pos.lng());
      reverseGeocode(pos);
    });
    mapMarkerRef.current = marker;
    setSelectedLat(latLng.lat());
    setSelectedLng(latLng.lng());
    reverseGeocode(latLng);
  };

  const getCurrencyDisplay = (val) => {
    if (!val) return "";
    const n = parseInt(String(val).replace(/[^0-9]/g, ""), 10);
    if (!n || isNaN(n)) return "";
    const s = n.toString();
    const last3 = s.slice(-3);
    const rest = s.slice(0, -3);
    const formatted = rest ? rest.replace(/\B(?=(\d{2})+(?!\d))/g, ",") + "," + last3 : last3;
    return "₹" + formatted;
  };

  const handleImageUpload = (e) => {
    const files = Array.from(e.target.files);
    const newImages = files.map((f) => ({ file: f, url: URL.createObjectURL(f), tag: "exterior-view" }));
    setImages((prev) => {
      const updated = [...prev, ...newImages];
      if (updated.length > 12) {
        toast.warning("You can upload a maximum of 12 images");
        return prev;
      }
      return updated;
    });
    e.target.value = "";
  };

  const handleVideoUpload = (e) => {
    const f = e.target.files[0];
    if (f) {
      if (videoFile) {
        toast.warning("You can only upload one video");
        e.target.value = "";
        return;
      }
      setVideoFile(f);
    }
    e.target.value = "";
  };

  const handleFloorPlanUpload = (e) => {
    const f = e.target.files[0];
    if (f) setFloorPlanFile(f);
    e.target.value = "";
  };

  const toggleCheckbox = (arr, val, setter) => {
    setter(arr.includes(val) ? arr.filter((v) => v !== val) : [...arr, val]);
  };

  const pill = (name, value, label, current, onChange, cls) => (
    <span className="prop-wrap" key={name + value}>
      <input type="radio" name={name} id={name + value} value={value} checked={current === value} onChange={() => onChange(value)} />
      <label htmlFor={name + value} className={`pill-label${cls ? " " + cls : ""}`}>{label}</label>
    </span>
  );

  const facingPill = (value, label) => {
    const isCorner = isPlot && plotLengthFrontage && plotWidthFrontage;
    const isSelected = facing.includes(value);
    const handleChange = () => {
      if (isCorner) {
        if (isSelected) {
          setFacing(facing.filter(v => v !== value));
        } else if (facing.length < 2) {
          setFacing([...facing, value]);
        }
      } else {
        setFacing([value]);
      }
    };
    return (
      <span key={"facing-" + value} className={`pill-label${isSelected ? " active-pill" : ""}`} onClick={handleChange} style={{ cursor: "pointer", userSelect: "none" }}>
        {label}
      </span>
    );
  };

  const checkboxPill = (value, label, arr, setter) => (
    <span className="prop-wrap" key={value}>
      <input type="checkbox" id={"cb-" + value} checked={arr.includes(value)} onChange={() => toggleCheckbox(arr, value, setter)} />
      <label htmlFor={"cb-" + value} className="pill-label">{label}</label>
    </span>
  );

  const renderPriceInput = (id, val, onChange, placeholder, errName) => (
    <div className={`price-input-wrap ${errors[errName || id] ? "error" : ""}`}>
      <span className="currency-prefix">₹</span>
      <input type="text" inputMode="numeric" id={id} value={val}
        onChange={(e) => onChange(e.target.value.replace(/[^0-9]/g, ""))}
        placeholder={placeholder} className={errors[errName || id] ? "error" : ""} />
    </div>
  );

  const renderFieldRow = (label, content, className = "") => (
    <div className={`field-row ${className}`.trim()}>
      <label className="group-label field-label">{label}</label>
      <div className="field-control">{content}</div>
    </div>
  );

  const renderStep1 = () => (
    <div className="step-inner">
      <div className="section-header">
        <p>Step 1</p>
        <h2>Basic Info</h2>
      </div>

      <div className="owner-card">
        <label className="group-label">Owner Details *</label>
        <div className="owner-fields">
          <div className="owner-field">
            <input type="text" id="ownerName" value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)} placeholder="Enter your name"
              className={errors.ownerName ? "error" : ""} />
            <div className={`error-msg ${errors.ownerName ? "visible" : ""}`} role="alert">Please enter owner name</div>
          </div>
          <div className="owner-field">
            <input type="tel" id="ownerPhone" value={ownerPhone}
              onChange={(e) => setOwnerPhone(e.target.value.replace(/[^0-9]/g, ""))} placeholder="Enter phone number"
              className={errors.ownerPhone ? "error" : ""} />
            <div className={`error-msg ${errors.ownerPhone ? "visible" : ""}`} role="alert">Please enter owner phone number</div>
          </div>
        </div>
      </div>

      {renderFieldRow(
        "Listing Type *",
        <>
          <div className="pill-group">
            {LISTING_TYPES.map((t) => pill("listingType", t, t.charAt(0).toUpperCase() + t.slice(1), listingType, setListingType))}
          </div>
          <div className={`error-msg ${errors.listingType ? "visible" : ""}`} role="alert">Please select a listing type</div>
        </>
      )}

      {renderFieldRow(
        "Building Type *",
        <>
          <div className="pill-group">
            {BUILDING_TYPES.map((t) => pill("buildingType", t, t.charAt(0).toUpperCase() + t.slice(1), buildingType, setBuildingType))}
          </div>
          <div className={`error-msg ${errors.buildingType ? "visible" : ""}`} role="alert">Please select a building type</div>
        </>
      )}

      {buildingType !== "agricultural" && renderFieldRow(
        "Property Type *",
        <>
          <div className="pill-group" id="propertyTypeGroup">
            {PROPERTY_TYPE_OPTIONS.filter(pt => {
              const base = pt.btypes.includes(buildingType) && (!pt.ltypes || pt.ltypes.includes(listingType));
              if (!base) return false;
              if (listingType === "rent" && buildingType === "residential" && pt.value === "plot") return false;
              return true;
            }).map((pt) =>
              pill("propertyType", pt.value, pt.label, propertyType, (v) => { setPropertyType(v); setBhk(""); setPlotSize(""); })
            )}
          </div>
          <div className={`error-msg ${errors.propertyType ? "visible" : ""}`} role="alert">Please select a property type</div>
          {propertyType === "apartment" && (
            <label className="penthouse-checkbox" style={{ marginTop: 10, display: "block", fontSize: 13 }}>
              <input type="checkbox" checked={isPenthouse} onChange={(e) => setIsPenthouse(e.target.checked)} /> This is a Penthouse
            </label>
          )}
        </>
      )}

      {isPg && (
        <div style={{ marginBottom: 24 }}>
          <div className="form-group">
            <label className="group-label">PG Type *</label>
            <div className="pill-group">
              {PG_TYPE_OPTIONS.map((o) => pill("pgType", o.toLowerCase(), o, pgType, setPgType))}
            </div>
            <div className={`error-msg ${errors.pgType ? "visible" : ""}`} role="alert">Please select PG type</div>
          </div>
            <div className="form-group" style={{ marginTop: 20 }}>
              <label className="group-label">Sharing Type *</label>
              <div className="pill-group" style={{ flexWrap: "wrap", alignItems: "center" }}>
                {["1", "2", "3", "4"].map((v) => {
                  const label = v === "1" ? "Single" : v === "2" ? "Double" : v === "3" ? "Triple" : "4-Sharing";
                  return checkboxPill(v, label, pgSharingTypes, setPgSharingTypes);
                })}
                <input
                  type="number"
                  min={5}
                  placeholder="Other"
                  value={pgOtherCount}
                  onChange={(e) => {
                    const val = e.target.value;
                    setPgOtherCount(val);
                    const existing = pgSharingTypes.filter(s => !s.startsWith("other-"));
                    if (val) {
                      setPgSharingTypes([...existing, "other-" + val]);
                    } else {
                      setPgSharingTypes(existing);
                    }
                  }}
                  style={{ maxWidth: 100, height: 38, padding: "0 10px", fontSize: 13, border: "1px solid var(--border)", borderRadius: 6, outline: "none" }}
                  onWheel={(e) => e.target.blur()}
                />
              </div>
              <div className={`error-msg ${errors.pgSharingTypes ? "visible" : ""}`} role="alert">Please select at least one sharing type</div>
            </div>

          {pgSharingTypes.length > 0 && (
            <div className="pg-pricing-section">
              <label className="group-label">Rent & Deposit per Person</label>
              <div className="pg-pricing-grid">
                {pgSharingTypes.map((st) => {
                  const label = st.startsWith("other-") ? st.replace("other-", "") + "-Sharing" : st === "1" ? "Single" : st === "2" ? "Double" : st === "3" ? "Triple" : "4-Sharing";
                  const p = pgPricing[st] || { rent: "", deposit: "" };
                  return (
                    <div key={st} className="pg-pricing-row">
                      <span className="pg-label">{label}</span>
                      <div className="pg-inputs">
                        <div className="pg-input-wrap">
                          <input type="number" className="pg-input" placeholder="Rent/person" value={p.rent}
                            onChange={(e) => setPgPricing(prev => ({ ...prev, [st]: { ...prev[st], rent: e.target.value, deposit: prev[st]?.deposit || "" } }))}
                            onWheel={(e) => e.target.blur()} />
                        </div>
                        <div className="pg-input-wrap">
                          <input type="number" className="pg-input" placeholder="Deposit/person" value={p.deposit}
                            onChange={(e) => setPgPricing(prev => ({ ...prev, [st]: { ...prev[st], deposit: e.target.value, rent: prev[st]?.rent || "" } }))}
                            onWheel={(e) => e.target.blur()} />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
          <div className={`error-msg ${errors.pgPricing ? "visible" : ""}`} role="alert">Please enter rent & deposit for each sharing type</div>
        </div>
      )}

      {renderFieldRow(
        "City *",
        <>
          <div className="pill-group">
            {CITIES.map((c) => pill("city", c, c.charAt(0).toUpperCase() + c.slice(1), city, setCity))}
          </div>
          <div className={`error-msg ${errors.city ? "visible" : ""}`} role="alert">Please select a city</div>
        </>
      )}

      {renderFieldRow(
        "Locality / Society *",
        <>
          <div className="locality-wrap">
            <input type="text" id="locality" value={locality}
              onChange={(e) => { setLocality(e.target.value); setShowLocalityList(true); }}
              onFocus={() => setShowLocalityList(true)}
              onBlur={() => setTimeout(() => setShowLocalityList(false), 200)}
              placeholder="Enter locality or society name" className={errors.locality ? "error" : ""} autoComplete="off" />
            {showLocalityList && city && locality.length >= 2 && (
              <div className="locality-list">
                {(areas[cityKey(city)] || []).filter((l) => l.toLowerCase().includes(locality.toLowerCase())).map((l) => (
                  <div key={l} className="locality-item" onMouseDown={() => { setLocality(l); setShowLocalityList(false); }}>{l}</div>
                ))}
              </div>
            )}
          </div>
          <div className={`error-msg ${errors.locality ? "visible" : ""}`} role="alert">Please enter a locality</div>
          <div className="locate-btn-wrap">
            <button type="button" className={`locate-btn ${errors.selectedLat ? "error" : ""}`} onClick={() => setShowMapPicker(true)} style={selectedLat && !errors.selectedLat ? { borderColor: "var(--success)", color: "var(--success)" } : {}}>
              {selectedLat ? "✅ Location saved" : "📍 Point your location"}
            </button>
            <div className={`error-msg ${errors.selectedLat ? "visible" : ""}`} role="alert">Please pin the property location</div>
          </div>
        </>
      )}

      {isCommercialAreaType ? (
        <>
          {renderFieldRow(
            "Built-up Area *",
            <>
              <div className="area-unit-row">
                <input type="number" value={commercialArea} onChange={(e) => setCommercialArea(e.target.value)}
                  placeholder="Enter area" className={errors.commercialArea ? "error" : ""} />
                <select value={commercialAreaUnit} onChange={(e) => setCommercialAreaUnit(e.target.value)}>
                  <option value="sqft">sq.ft</option>
                  <option value="sqmt">sq.mt</option>
                </select>
              </div>
              <div className={`error-msg ${errors.commercialArea ? "visible" : ""}`} role="alert">Please enter the built-up area</div>
            </>
          )}
          {renderFieldRow(
            "Carpet Area *",
            <>
              <div className="area-unit-row">
                <input type="number" value={commercialCarpetArea} onChange={(e) => setCommercialCarpetArea(e.target.value)}
                  placeholder="Enter carpet area" className={errors.commercialCarpetArea ? "error" : ""} />
                <select value={commercialCarpetUnit} onChange={(e) => setCommercialCarpetUnit(e.target.value)}>
                  <option value="sqft">sq.ft</option>
                  <option value="sqmt">sq.mt</option>
                </select>
              </div>
              <div className={`error-msg ${errors.commercialCarpetArea ? "visible" : ""}`} role="alert">Please enter the carpet area</div>
            </>
          )}
        </>
      ) : isPlot ? (
        renderFieldRow(
          "Area *",
          <>
            <div style={{ display: "flex", alignItems: "flex-start", gap: 8 }}>
              <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
                <input type="number" value={plotLength} onChange={(e) => setPlotLength(e.target.value)} placeholder="Length" onWheel={(e) => e.target.blur()} />
                <span
                  onClick={() => setPlotLengthFrontage(!plotLengthFrontage)}
                  style={{ fontSize: 11, marginTop: 4, cursor: "pointer", userSelect: "none", display: "inline-flex", alignItems: "center", gap: 6, padding: "4px 10px", borderRadius: 6, border: plotLengthFrontage ? "1.5px solid #367EC1" : "1.5px solid #ccc", background: plotLengthFrontage ? "#E8F1FA" : "#fff", color: plotLengthFrontage ? "#367EC1" : "#888", fontWeight: plotLengthFrontage ? 600 : 400, transition: "all 0.15s", alignSelf: "flex-start" }}
                >
                  Frontage
                </span>
              </div>
              <span style={{ fontSize: 18, fontWeight: 600, color: "#666", marginTop: 6 }}>×</span>
              <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
                <input type="number" value={plotWidth} onChange={(e) => setPlotWidth(e.target.value)} placeholder="Width" onWheel={(e) => e.target.blur()} />
                <span
                  onClick={() => setPlotWidthFrontage(!plotWidthFrontage)}
                  style={{ fontSize: 11, marginTop: 4, cursor: "pointer", userSelect: "none", display: "inline-flex", alignItems: "center", gap: 6, padding: "4px 10px", borderRadius: 6, border: plotWidthFrontage ? "1.5px solid #367EC1" : "1.5px solid #ccc", background: plotWidthFrontage ? "#E8F1FA" : "#fff", color: plotWidthFrontage ? "#367EC1" : "#888", fontWeight: plotWidthFrontage ? 600 : 400, transition: "all 0.15s", alignSelf: "flex-start" }}
                >
                  Frontage
                </span>
              </div>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4, marginTop: 0 }}>
                <select value={plotAreaUnit} onChange={(e) => setPlotAreaUnit(e.target.value)} style={{ maxWidth: 80 }}>
                  <option value="sqft">Sq.ft</option>
                  <option value="sqmt">Sq.mt</option>
                </select>
                <div style={{ display: "flex", alignItems: "center", gap: 4, whiteSpace: "nowrap" }}>
                  <span
                    onClick={() => setShowFrontageInfo(true)}
                    style={{ cursor: "pointer", userSelect: "none", display: "inline-flex", alignItems: "center", justifyContent: "center", width: 18, height: 18, borderRadius: "50%", border: "1.5px solid #367EC1", color: "#367EC1", fontWeight: 700, fontSize: 11, background: "#fff", transition: "all 0.15s", flexShrink: 0 }}
                  >?</span>
                  <span onClick={() => setShowFrontageInfo(true)} style={{ fontSize: 11, color: "#367EC1", cursor: "pointer", userSelect: "none" }}>What's The Frontage</span>
                </div>
              </div>
            </div>
            {plotLength && plotWidth && plotLengthFrontage && plotWidthFrontage && (
              <div style={{ fontSize: 13, color: "#F76A25", fontWeight: 700, marginTop: 6, textAlign: "left" }}>
                ╔ It's a Corner Plot
              </div>
            )}
            {plotLength && plotWidth && (
              <div style={{ fontSize: 13, color: "#367EC1", fontWeight: 600, marginTop: 6, textAlign: "right" }}>
                Total Area: {Number(plotLength) * Number(plotWidth)} {plotAreaUnit === "sqmt" ? "Sq.mt" : "Sq.ft"}
              </div>
            )}
            <div className={`error-msg ${errors.plotFrontage ? "visible" : ""}`} role="alert">Please select at least one frontage</div>
            <div className={`error-msg ${errors.plotSize ? "visible" : ""}`} role="alert">Please enter length & width</div>
          </>
        )
      ) : isPg ? null : (
        renderFieldRow(
          "BHK Type *",
          <>
            <div className="pill-group">
              {["single-room", "1rk", "1", "2", "3", "4", "5", "6", "6-plus"].map((b) =>
                pill("bhk", b, fmtBHK(b), bhk, setBhk)
              )}
            </div>
            <div className={`error-msg ${errors.bhk ? "visible" : ""}`} role="alert">Please select BHK type</div>
          </>
        )
      )}

      {!isPlot && !isCommercialAreaType && !isPg && (
        renderFieldRow(
          "Area (sq.ft) *",
          <>
            <div className="area-fields">
              <div className="area-item">
                <label htmlFor="carpetArea">Carpet</label>
                <input type="number" id="carpetArea" value={carpetArea} onChange={(e) => setCarpetArea(e.target.value)} placeholder="---" className={errors.carpetArea ? "error" : ""} onWheel={(e) => e.target.blur()} />
                <div className="unit">sq.ft</div>
              </div>
              <div className="area-item">
                <label htmlFor="builtupArea">Built-up</label>
                <input type="number" id="builtupArea" value={builtupArea} onChange={(e) => setBuiltupArea(e.target.value)} placeholder="---" className={errors.builtupArea ? "error" : ""} onWheel={(e) => e.target.blur()} />
                <div className="unit">sq.ft</div>
              </div>
            </div>
            <div className={`error-msg ${errors.carpetArea ? "visible" : ""}`} role="alert">Please enter carpet area</div>
            <div className={`error-msg ${errors.builtupArea ? "visible" : ""}`} role="alert">Please enter built-up area</div>
          </>
        )
      )}

      {!isPg && isDualRent ? (
        <div className="rent-pricing-section">
          <div className="form-field">
            <label className="field-label">Rent <span className="required">*</span></label>
            <div className="commercial-rent-row">
              <div className="commercial-rent-field">
                <label className="field-sublabel">Total Rent</label>
                <div className="price-input-wrap">
                  <span className="currency-prefix">₹</span>
                  <input type="text" inputMode="numeric" value={price}
                    onChange={(e) => {
                      const val = e.target.value.replace(/[^0-9]/g, "");
                      setPrice(val);
                      const area = isDualRent && isLand ? (parseFloat(plotLength || 0) * parseFloat(plotWidth || 0)) : parseFloat(commercialArea || commercialCarpetArea);
                      if (val && area && area > 0) {
                        setRentPerSqft(String(Math.round(parseInt(val, 10) / area)));
                      } else if (!val) {
                        setRentPerSqft("");
                      }
                    }}
                    placeholder="e.g. 50000" />
                </div>
              </div>
              <div className="commercial-rent-field">
                <label className="field-sublabel">Rent per Sq.Ft</label>
                <div className="price-input-wrap">
                  <span className="currency-prefix">₹</span>
                  <input type="text" inputMode="numeric" value={rentPerSqft}
                    onChange={(e) => {
                      const val = e.target.value.replace(/[^0-9.]/g, "");
                      setRentPerSqft(val);
                      const area = isDualRent && isLand ? (parseFloat(plotLength || 0) * parseFloat(plotWidth || 0)) : parseFloat(commercialArea || commercialCarpetArea);
                      if (val && area && area > 0) {
                        setPrice(String(Math.round(parseFloat(val) * area)));
                      } else if (!val) {
                        setPrice("");
                      }
                    }}
                    placeholder="e.g. 50" />
                </div>
              </div>
            </div>
            <div className="price-format-hint">{(() => {
              const raw = String(price || "").replace(/[^0-9]/g, "");
              const num = parseInt(raw, 10);
              if (!num || isNaN(num)) return "";
              const area = isDualRent && isLand ? (parseFloat(plotLength || 0) * parseFloat(plotWidth || 0)) : parseFloat(commercialArea || commercialCarpetArea);
              let text = "₹" + Number(num).toLocaleString("en-IN") + "/mo";
              if (area && area > 0) {
                text += " · ₹" + Math.round(num / area).toLocaleString("en-IN") + "/sq.ft";
              }
              return text;
            })()}</div>
            <div className={`error-msg ${errors.price ? "visible" : ""}`} role="alert">Please enter a valid price</div>
          </div>
          <div className="pill-group mt-15">
            {pill("priceType", "all-inclusive", "All Inclusive", priceType, setPriceType, "min-w-160")}
            {pill("priceType", "base-price", "Base Price", priceType, setPriceType, "min-w-160")}
          </div>
          <div className={`error-msg ${errors.priceType ? "visible" : ""}`} role="alert">Please select a price type</div>
          {priceType === "base-price" && (
            <div className={`additional-pricing ${errors.additionalCharges ? "has-error" : ""}`}>
              <div className="pricing-header">
                <h4>Additional Pricing Details</h4>
                <button type="button" className="add-row-btn" onClick={() => setAdditionalCharges([...additionalCharges, { chargeName: "", frequency: "One Time", unit: "Total Amount", amount: "" }])}>+ Add</button>
              </div>
              <div className={`table-container ${errors.additionalCharges ? "error" : ""}`}>
                <table className="pricing-table">
                  <thead>
                    <tr>
                      <th style={{ width: "30%" }}>Charge Name</th>
                      <th style={{ width: "25%" }}>Frequency</th>
                      <th style={{ width: "25%" }}>Unit</th>
                      <th style={{ width: "20%" }}>Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {additionalCharges.map((row, i) => (
                      <tr key={i}>
                        <td>
                          {row.chargeName === "other" ? (
                            <input type="text" className="form-control" placeholder="Specify charge name" value={row.customName || ""} onChange={(e) => { const u = [...additionalCharges]; u[i].customName = e.target.value; setAdditionalCharges(u); }} />
                          ) : (
                            <select className="form-control" value={row.chargeName} onChange={(e) => { const u = [...additionalCharges]; u[i].chargeName = e.target.value; setAdditionalCharges(u); }}>
                              <option value="">Select</option>
                              <option value="maintenance">Maintenance Charges</option>
                              <option value="ifms">IFMS Charges</option>
                              <option value="parking">Parking Charges</option>
                              <option value="clubhouse">Club House Charges</option>
                              <option value="water">Water Charges</option>
                              <option value="electricity">Electricity Charges</option>
                              <option value="property-tax">Property Tax</option>
                              <option value="other">Other</option>
                            </select>
                          )}
                        </td>
                        <td>
                          <select className="form-control" value={row.frequency} onChange={(e) => { const u = [...additionalCharges]; u[i].frequency = e.target.value; setAdditionalCharges(u); }}>
                            <option value="One Time">One Time</option>
                            <option value="Monthly">Monthly</option>
                            <option value="Yearly">Yearly</option>
                            <option value="Quarterly">Quarterly</option>
                          </select>
                        </td>
                        <td>
                          <select className="form-control" value={row.unit} onChange={(e) => { const u = [...additionalCharges]; u[i].unit = e.target.value; setAdditionalCharges(u); }}>
                            <option value="Total Amount">Total Amount</option>
                            <option value="Per Sq.Ft">Per Sq.Ft</option>
                            <option value="Percentage">Percentage</option>
                          </select>
                        </td>
                        <td>
                          <div className="charge-amount-cell">
                            <input type="text" className="form-control" placeholder="Enter Value" value={row.amount} onChange={(e) => { const u = [...additionalCharges]; u[i].amount = e.target.value; setAdditionalCharges(u); }} />
                            <button className="remove-charge-btn" onClick={() => setAdditionalCharges(additionalCharges.filter((_, idx) => idx !== i))}>✕</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {additionalCharges.length === 0 && <tr><td colSpan={4} className="empty-row">No additional charges added yet</td></tr>}
                  </tbody>
                </table>
              </div>
              <div className={`error-msg ${errors.additionalCharges ? "visible" : ""}`} role="alert">Please fill in all charge details</div>
            </div>
          )}
        </div>
      ) : (
        renderFieldRow(
          listingType === "rent" ? "Rent *" : listingType === "lease" ? "Lease Amount *" : "Price *",
        <>
          {renderPriceInput("price", price, setPrice, "e.g. 2500000")}
          <div className="price-format-hint">{(() => {
            const raw = String(price || "").replace(/[^0-9]/g, "");
            const num = parseInt(raw, 10);
            if (!num || isNaN(num)) return "";
            let area, areaLabel;
            if (isLand && plotLength && plotWidth) { area = parseFloat(plotLength) * parseFloat(plotWidth); areaLabel = plotAreaUnit === "sqmt" ? "sq.mt" : "sq.ft"; }
            else if (superBuiltupArea) { area = parseFloat(superBuiltupArea); areaLabel = "super built-up"; }
            else if (builtupArea) { area = parseFloat(builtupArea); areaLabel = "built-up"; }
            else if (carpetArea) { area = parseFloat(carpetArea); areaLabel = "carpet"; }
            let text = "₹" + Number(num).toLocaleString("en-IN");
            if (area && area > 0) {
              text += " · ₹" + Math.round(num / area).toLocaleString("en-IN") + "/" + areaLabel;
            }
            return text;
          })()}</div>
          <div className="pill-group mt-15">
            {pill("priceType", "all-inclusive", "All Inclusive", priceType, setPriceType, "min-w-160")}
            {pill("priceType", "base-price", "Base Price", priceType, setPriceType, "min-w-160")}
          </div>
          <div className={`error-msg ${errors.priceType ? "visible" : ""}`} role="alert">Please select a price type</div>
          {priceType === "base-price" && (
            <div className={`additional-pricing ${errors.additionalCharges ? "has-error" : ""}`}>
              <div className="pricing-header">
                <h4>Additional Pricing Details</h4>
                <button type="button" className="add-row-btn" onClick={() => setAdditionalCharges([...additionalCharges, { chargeName: "", frequency: "One Time", unit: "Total Amount", amount: "" }])}>+ Add</button>
              </div>
              <div className={`table-container ${errors.additionalCharges ? "error" : ""}`}>
                <table className="pricing-table">
                  <thead>
                    <tr>
                      <th style={{ width: "30%" }}>Charge Name</th>
                      <th style={{ width: "25%" }}>Frequency</th>
                      <th style={{ width: "25%" }}>Unit</th>
                      <th style={{ width: "20%" }}>Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {additionalCharges.map((row, i) => (
                      <tr key={i}>
                        <td>
                          {row.chargeName === "other" ? (
                            <input type="text" className="form-control" placeholder="Specify charge name" value={row.customName || ""} onChange={(e) => { const u = [...additionalCharges]; u[i].customName = e.target.value; setAdditionalCharges(u); }} />
                          ) : (
                            <select className="form-control" value={row.chargeName} onChange={(e) => { const u = [...additionalCharges]; u[i].chargeName = e.target.value; setAdditionalCharges(u); }}>
                              <option value="">Select</option>
                              <option value="maintenance">Maintenance Charges</option>
                              <option value="ifms">IFMS Charges</option>
                              <option value="parking">Parking Charges</option>
                              <option value="clubhouse">Club House Charges</option>
                              <option value="water">Water Charges</option>
                              <option value="electricity">Electricity Charges</option>
                              <option value="property-tax">Property Tax</option>
                              <option value="other">Other</option>
                            </select>
                          )}
                        </td>
                        <td>
                          <select className="form-control" value={row.frequency} onChange={(e) => { const u = [...additionalCharges]; u[i].frequency = e.target.value; setAdditionalCharges(u); }}>
                            <option value="One Time">One Time</option>
                            <option value="Monthly">Monthly</option>
                            <option value="Yearly">Yearly</option>
                            <option value="Quarterly">Quarterly</option>
                          </select>
                        </td>
                        <td>
                          <select className="form-control" value={row.unit} onChange={(e) => { const u = [...additionalCharges]; u[i].unit = e.target.value; setAdditionalCharges(u); }}>
                            <option value="Total Amount">Total Amount</option>
                            <option value="Per Sq.Ft">Per Sq.Ft</option>
                            <option value="Percentage">Percentage</option>
                          </select>
                        </td>
                        <td>
                          <div className="charge-amount-cell">
                            <input type="text" className="form-control" placeholder="Enter Value" value={row.amount} onChange={(e) => { const u = [...additionalCharges]; u[i].amount = e.target.value; setAdditionalCharges(u); }} />
                            <button className="remove-charge-btn" onClick={() => setAdditionalCharges(additionalCharges.filter((_, idx) => idx !== i))}>✕</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {additionalCharges.length === 0 && <tr><td colSpan={4} className="empty-row">No additional charges added yet</td></tr>}
                  </tbody>
                </table>
              </div>
              <div className={`error-msg ${errors.additionalCharges ? "visible" : ""}`} role="alert">Please fill in all charge details</div>
            </div>
          )}
          <div className={`error-msg ${errors.price ? "visible" : ""}`} role="alert">Please enter a valid price</div>
        </>
      ))}

      {renderFieldRow(
        isPg ? "Rent Negotiable?" : "Price Negotiable?",
        <>
          <div className="pill-group">
            {pill("priceNegotiable", "yes", "Yes", priceNegotiable, setPriceNegotiable)}
            {pill("priceNegotiable", "no", "No", priceNegotiable, setPriceNegotiable)}
          </div>
          <div className={`error-msg ${errors.priceNegotiable ? "visible" : ""}`} role="alert">Please select yes or no</div>
        </>
      )}

      {isRentOrLease && !isPg && (
        renderFieldRow(
          "Deposit Amount *",
          <>
            {renderPriceInput("deposit", deposit, setDeposit, "e.g. 50000")}
            <div className={`error-msg ${errors.deposit ? "visible" : ""}`} role="alert">Please enter deposit amount</div>
            <div className="pill-group mt-15">
              {pill("depositNegotiable", "yes", "Negotiable", depositNegotiable, setDepositNegotiable)}
              {pill("depositNegotiable", "no", "Fixed", depositNegotiable, setDepositNegotiable)}
            </div>
            <div className={`error-msg ${errors.depositNegotiable ? "visible" : ""}`} role="alert">Please select negotiable or fixed</div>
          </>
        )
      )}

      {isPg && isRentOrLease && (
        renderFieldRow(
          "Deposit Negotiable",
          <>
            <div className="pill-group">
              {pill("depositNegotiable", "yes", "Negotiable", depositNegotiable, setDepositNegotiable)}
              {pill("depositNegotiable", "no", "Fixed", depositNegotiable, setDepositNegotiable)}
            </div>
            <div className={`error-msg ${errors.depositNegotiable ? "visible" : ""}`} role="alert">Please select negotiable or fixed</div>
          </>
        )
      )}

      {showMapPicker && (
        <div className="map-modal-overlay" onClick={() => setShowMapPicker(false)}>
          <div className="map-modal" onClick={(e) => e.stopPropagation()}>
            <div className="map-modal-header">
              <h3>Point Your Location</h3>
              <p>Click on the map to drop a pin at the exact property location. Drag the pin to adjust.</p>
            </div>
            <div className="map-wrapper" style={{ height: 360, borderRadius: 8, overflow: "hidden", border: "1px solid #e0e0e0" }}>
              <div ref={mapContainerRef} className="map-canvas" style={{ width: "100%", height: "100%" }} />
              {!selectedLat && (
                <div className="map-overlay-hint" style={{ bottom: 16, position: "absolute", left: "50%", transform: "translateX(-50%)", background: "rgba(255,255,255,0.9)", padding: "6px 14px", borderRadius: 16, fontSize: 12, fontWeight: 600, color: "#333", boxShadow: "0 2px 8px rgba(0,0,0,0.15)", pointerEvents: "none", whiteSpace: "nowrap" }}>
                  👇 Click on the map to pin the location
                </div>
              )}
            </div>
            <div className="map-modal-footer">
              <button type="button" className="btn btn-prev" onClick={() => setShowMapPicker(false)}>Cancel</button>
              <button type="button" className="btn btn-next" onClick={() => setShowMapPicker(false)} disabled={!selectedLat}>Done</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  const renderStep2 = () => (
    <div className="step2-content step-inner">
      <div className="section-header">
        <p>Step 2</p>
        <h2>Basic Configuration</h2>
      </div>

      <div className="form-group">
        <label className="group-label">Possession Status *</label>
        <div className="pill-group">
          {POSSESSION_OPTIONS.map((o) => pill("possession", o.toLowerCase().replace(/ /g, "-"), o, possession, setPossession))}
        </div>
        <div className={`error-msg ${errors.possession ? "visible" : ""}`} role="alert">Please select possession status</div>
      </div>

      {!isPg && !isLand && (
        <div className="form-group">
          <label className="group-label" style={{ whiteSpace: "nowrap" }}>Year Built *</label>
          <div className="input-wrapper" style={{ display: "flex", justifyContent: "flex-end" }}>
            <div className="input-row" style={{ width: "auto" }}>
              <input
                type="text"
                placeholder="e.g. 2015"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                style={{ maxWidth: 200, minWidth: 120 }}
              />
            </div>
          </div>
          <div className={`error-msg ${errors.age ? "visible" : ""}`} role="alert">Please enter year built</div>
        </div>
      )}

      {!isLand && !isCommercialAreaType && (
        <div className="form-group">
          <label className="group-label">{isPg ? "Beds *" : "Bedroom *"}</label>
          <div className="pill-group">
            {["N/A", "1", "2", "3", "4"].map((v) => pill("bedroom", v, v, bedrooms, setBedrooms))}
          </div>
          <div className={`error-msg ${errors.bedrooms ? "visible" : ""}`} role="alert">Please select number of bedrooms</div>
        </div>
      )}

      {isPg && (
        <>
        <div className="form-group">
          <label className="group-label">Mattress Provided? *</label>
          <div className="pill-group">
            {["Yes", "No"].map((o) => pill("mattressProvided", o.toLowerCase(), o, mattressProvided, setMattressProvided))}
          </div>
          <div className={`error-msg ${errors.mattressProvided ? "visible" : ""}`} role="alert">Please select yes or no</div>
        </div>

        <div className="form-group">
          <label className="group-label">Cleaning Provided? *</label>
          <div className="pill-group">
            {["Yes", "No"].map((o) => pill("cleaningProvided", o.toLowerCase(), o, cleaningProvided, setCleaningProvided))}
          </div>
          <div className={`error-msg ${errors.cleaningProvided ? "visible" : ""}`} role="alert">Please select yes or no</div>
        </div>

        <div className="form-group">
          <label className="group-label">Study Table Provided? *</label>
          <div className="pill-group">
            {["Yes", "No"].map((o) => pill("studyTableProvided", o.toLowerCase(), o, studyTableProvided, setStudyTableProvided))}
          </div>
          <div className={`error-msg ${errors.studyTableProvided ? "visible" : ""}`} role="alert">Please select yes or no</div>
        </div>

        <div className="form-group">
          <label className="group-label">Floor *</label>
          <div className="pill-group" style={{ marginBottom: floorOption === "number" ? 12 : 0 }}>
            {["Ground Floor", "Floor Number"].map((v) => pill("floorOption", v === "Ground Floor" ? "ground" : "number", v, floorOption, setFloorOption))}
          </div>
          {floorOption === "number" && (
            <div className="grid-2 form-group display-grid" style={{ marginBottom: 0 }}>
              <div>
                <input type="number" value={floorNo} onChange={(e) => setFloorNo(e.target.value)} placeholder="Floor number" onWheel={(e) => e.target.blur()} />
                <div className={`error-msg ${errors.floorNo ? "visible" : ""}`} role="alert">Please enter floor number</div>
              </div>
              <div>
                <input type="number" value={totalFloors} onChange={(e) => setTotalFloors(e.target.value)} placeholder="Total floors" onWheel={(e) => e.target.blur()} />
                <div className={`error-msg ${errors.totalFloors ? "visible" : ""}`} role="alert">Please enter total floors</div>
              </div>
            </div>
          )}
          <div className={`error-msg ${errors.floorOption ? "visible" : ""}`} role="alert">Please select floor</div>
        </div>
        </>
      )}

      {isCommercialAreaType && (
        <>
          <div className="form-group">
            <label className="group-label">Suitable Business *</label>
            <div className="pill-group">
              {["IT", "Academics", "Backend", "Office", "Other"].map((v) => pill("commercialBusinessType", v.toLowerCase(), v, commercialBusinessType, setCommercialBusinessType))}
            </div>
            <div className={`error-msg ${errors.commercialBusinessType ? "visible" : ""}`} role="alert">Please select suitable business</div>
          </div>

          <div className="form-group">
            <label className="group-label">Floor *</label>
            <div className="pill-group" style={{ marginBottom: floorOption === "number" ? 12 : 0 }}>
              {["Ground Floor", "Floor Number"].map((v) => pill("floorOption", v === "Ground Floor" ? "ground" : "number", v, floorOption, setFloorOption))}
            </div>
            {floorOption === "number" && (
              <div className="grid-2 form-group display-grid" style={{ marginBottom: 0 }}>
                <div>
                  <input type="number" value={floorNo} onChange={(e) => setFloorNo(e.target.value)} placeholder="Floor number" onWheel={(e) => e.target.blur()} />
                  <div className={`error-msg ${errors.floorNo ? "visible" : ""}`} role="alert">Please enter floor number</div>
                </div>
                <div>
                  <input type="number" value={totalFloors} onChange={(e) => setTotalFloors(e.target.value)} placeholder="Total floors" onWheel={(e) => e.target.blur()} />
                  <div className={`error-msg ${errors.totalFloors ? "visible" : ""}`} role="alert">Please enter total floors</div>
                </div>
              </div>
            )}
            <div className={`error-msg ${errors.floorOption ? "visible" : ""}`} role="alert">Please select floor</div>
          </div>

          <div className="form-group">
            <label className="group-label">Washroom *</label>
            <div className="pill-group">
              {["N/A", "1", "2", "3", "4"].map((v) => pill("commercialWashroom", v, v, commercialWashroom, setCommercialWashroom))}
            </div>
            <div className={`error-msg ${errors.commercialWashroom ? "visible" : ""}`} role="alert">Please select number of washrooms</div>
          </div>

          <div className="form-group">
            <label className="group-label">Covered Parking *</label>
            <div className="pill-group">
              {["N/A", "1", "2", "3"].map((v) => pill("commercialCoveredParking", v, v, commercialCoveredParking, setCommercialCoveredParking))}
              <span
                className={`pill-label${commercialCoveredParking === "other" ? " active-pill" : ""}`}
                onClick={() => { setCommercialCoveredParking("other"); }}
                style={{ cursor: "pointer", userSelect: "none" }}
              >Other</span>
            </div>
            {commercialCoveredParking === "other" && (
              <input type="number" value={commercialCoveredParkingOther} onChange={(e) => setCommercialCoveredParkingOther(e.target.value)}
                placeholder="Other" style={{ marginTop: 8, maxWidth: 120 }}
                onWheel={(e) => e.target.blur()} />
            )}
            <div className={`error-msg ${errors.commercialCoveredParking ? "visible" : ""}`} role="alert">Please select covered parking</div>
          </div>

          <div className="form-group">
            <label className="group-label">Open/Uncovered Parking *</label>
            <div className="pill-group">
              {["N/A", "1", "2", "3"].map((v) => pill("commercialOpenParking", v, v, commercialOpenParking, setCommercialOpenParking))}
              <span
                className={`pill-label${commercialOpenParking === "other" ? " active-pill" : ""}`}
                onClick={() => { setCommercialOpenParking("other"); }}
                style={{ cursor: "pointer", userSelect: "none" }}
              >Other</span>
            </div>
            {commercialOpenParking === "other" && (
              <input type="number" value={commercialOpenParkingOther} onChange={(e) => setCommercialOpenParkingOther(e.target.value)}
                placeholder="Other" style={{ marginTop: 8, maxWidth: 120 }}
                onWheel={(e) => e.target.blur()} />
            )}
            <div className={`error-msg ${errors.commercialOpenParking ? "visible" : ""}`} role="alert">Please select open parking</div>
          </div>

          <div className="form-group">
            <label className="group-label">Storeroom</label>
            <div className="pill-group">
              {["Yes", "No"].map((v) => pill("commercialStoreroom", v.toLowerCase(), v, commercialStoreroom, setCommercialStoreroom))}
            </div>
          </div>
        </>
      )}

      {!isCommercialAreaType && !isLand && (isRentalResidential && propertyType === "apartment" ? (
        <>
          <div className="grid-2 form-group display-grid">
            {!isPenthouse && (
              <div>
                <label className="group-label">Floor Number *</label>
                <input type="number" value={floorNo} onChange={(e) => setFloorNo(e.target.value)} placeholder="e.g. 3" onWheel={(e) => e.target.blur()} />
                <div className={`error-msg ${errors.floorNo ? "visible" : ""}`} role="alert">{floorNo && totalFloors && Number(floorNo) > Number(totalFloors) ? "Floor cannot exceed total floors" : "Please enter floor number"}</div>
              </div>
            )}
            <div>
              <label className="group-label">Total Floors *</label>
              <input type="number" value={totalFloors} onChange={(e) => setTotalFloors(e.target.value)} placeholder="e.g. 10" onWheel={(e) => e.target.blur()} />
              <div className={`error-msg ${errors.totalFloors ? "visible" : ""}`} role="alert">Please enter total floors</div>
            </div>
          </div>
        </>
      ) : (
        <div className="form-group">
          <label className="group-label">Floor *</label>
          <div className="pill-group">
            {["Ground", "1", "2", "Duplex"].map((v) => pill("floorOption", v.toLowerCase(), v, floorOption, setFloorOption))}
          </div>
          <div className={`error-msg ${errors.floorOption ? "visible" : ""}`} role="alert">Please select floor</div>
        </div>
      ))}

      {!isPg && !isCommercialAreaType && !isLand && (
        <div className="form-group">
          <label className="group-label">Bathroom *</label>
          <div className="pill-group">
            {["N/A", "1", "2", "3", "4"].map((v) => pill("bathroom", v, v, bathrooms, setBathrooms))}
          </div>
          <div className={`error-msg ${errors.bathrooms ? "visible" : ""}`} role="alert">Please select number of bathrooms</div>
        </div>
      )}

      {!isPg && !isCommercialAreaType && !isLand && (
        <>
          <div className="form-group">
            <label className="group-label">Covered Parking *</label>
            <div className="pill-group">
              {PARKING_COUNT.map((v) => pill("coveredParking", v, v === "0" ? "N/A" : v, coveredParking, setCoveredParking))}
            </div>
            <div className={`error-msg ${errors.coveredParking ? "visible" : ""}`} role="alert">Please select covered parking</div>
          </div>
          <div className="form-group">
            <label className="group-label">Open/Uncovered Parking *</label>
            <div className="pill-group">
              {PARKING_COUNT.map((v) => pill("openParking", v, v === "0" ? "N/A" : v, openParking, setOpenParking))}
            </div>
            <div className={`error-msg ${errors.openParking ? "visible" : ""}`} role="alert">Please select open parking</div>
          </div>
        </>
      )}

      {!isPg && !isLand && (
        <div className="form-group">
          <label className="group-label">Balcony *</label>
          <div className="pill-group">
            {BALCONY_OPTIONS.map((o) => pill("balcony", o.toLowerCase().replace(/ /g, "-"), o, balcony, setBalcony))}
          </div>
          <div className={`error-msg ${errors.balcony ? "visible" : ""}`} role="alert">Please select balcony type</div>
        </div>
      )}

      {!isPg && !isCommercialAreaType && (
        <div className="form-group">
          <label className="group-label">Facing *</label>
          <div className="facing-grid">
            {FACING_OPTIONS.map((o) => facingPill(o.toLowerCase().replace(/ /g, "-"), o))}
          </div>
          <div className={`error-msg ${errors.facing ? "visible" : ""}`} role="alert">Please select facing</div>
        </div>
      )}

      {isLand && buildingType === "commercial" && (
        <>
          <div className="form-group">
            <label className="group-label">Suitable For *</label>
            <div className="pill-group">
              {["Business", "Logistics", "Educational", "Other"].map((o) => pill("commercialLandSuitable", o.toLowerCase(), o, commercialLandSuitable, setCommercialLandSuitable))}
            </div>
            <div className={`error-msg ${errors.commercialLandSuitable ? "visible" : ""}`} role="alert">Please select suitable use</div>
          </div>
          <div className="form-group">
            <label className="group-label">Land Type *</label>
            <div className="pill-group">
              {["Agricultural", "NA"].map((o) => pill("commercialLandType", o.toLowerCase(), o, commercialLandType, setCommercialLandType))}
            </div>
            <div className={`error-msg ${errors.commercialLandType ? "visible" : ""}`} role="alert">Please select land type</div>
          </div>
          <div className="form-group">
            <label className="group-label">Sharing Allowed *</label>
            <div className="pill-group">
              {["Yes", "No"].map((o) => pill("commercialLandSharing", o.toLowerCase(), o, commercialLandSharing, setCommercialLandSharing))}
            </div>
            <div className={`error-msg ${errors.commercialLandSharing ? "visible" : ""}`} role="alert">Please select sharing allowed</div>
          </div>
          <div className="form-group">
            <label className="group-label">Fencing *</label>
            <div className="pill-group">
              {["Yes", "No"].map((o) => pill("fencingAvailable", o.toLowerCase(), o, fencingAvailable, setFencingAvailable))}
            </div>
            <div className={`error-msg ${errors.fencingAvailable ? "visible" : ""}`} role="alert">Please select fencing</div>
          </div>
          <div className="form-group">
            <label className="group-label">Compound Wall *</label>
            <div className="pill-group">
              {["Yes", "No"].map((o) => pill("compoundWall", o.toLowerCase(), o, compoundWall, setCompoundWall))}
            </div>
            <div className={`error-msg ${errors.compoundWall ? "visible" : ""}`} role="alert">Please select compound wall</div>
          </div>
        </>
      )}

      {isRentOrLease && (
        <>
          {!isPg && (
            <div className="form-group">
              <label className="group-label" htmlFor="lockInPeriod">Lock-in Period (months) *</label>
              <input type="number" id="lockInPeriod" value={lockInPeriod}
                onChange={(e) => setLockInPeriod(e.target.value)} placeholder="e.g. 6" className={errors.lockInPeriod ? "error" : ""}
                onWheel={(e) => e.target.blur()} />
              <div className={`error-msg ${errors.lockInPeriod ? "visible" : ""}`} role="alert">Please enter lock-in period</div>
            </div>
          )}

          {!isCommercialAreaType && !isLand && (
            <div className="form-group">
              <label className="group-label">Tenant Preference *</label>
              <div className="pill-group">
                {TENANT_PREF_OPTIONS.filter((o) => !isPg || (o !== "Family" && o !== "Bachelors")).map((o) => pill("tenantPref", o.toLowerCase().replace(/ /g, "-"), o, tenantPref, setTenantPref))}
              </div>
              <div className={`error-msg ${errors.tenantPref ? "visible" : ""}`} role="alert">Please select tenant preference</div>
            </div>
          )}

          {isPg && (
            <>
              <div className="form-group">
                <label className="group-label">Meals Provided</label>
                <div className="pill-group">
                  <span className="prop-wrap">
                    <span
                      className={`pill-label${pgMealsNA ? " active-pill" : ""}`}
                      onClick={() => { setPgMeals([]); setPgMealCharges({}); setPgMealsNA(true); }}
                      style={{ cursor: "pointer", userSelect: "none" }}
                    >
                      N/A
                    </span>
                  </span>
                  {["Breakfast", "Lunch", "Dinner"].map((m) => (
                    <span
                      key={m}
                      className={`pill-label${pgMeals.includes(m) ? " active-pill" : ""}`}
                      onClick={() => {
                        setPgMealsNA(false);
                        if (pgMeals.includes(m)) {
                          setPgMeals(pgMeals.filter((x) => x !== m));
                        } else {
                          setPgMeals([...pgMeals, m]);
                        }
                      }}
                      style={{ cursor: "pointer", userSelect: "none" }}
                    >
                      {m}
                    </span>
                  ))}
                </div>
                <div className={`error-msg ${errors.pgMeals ? "visible" : ""}`} role="alert">Please select meals provided</div>
                <div className={`error-msg ${errors.pgMealCharges ? "visible" : ""}`} role="alert">Please enter charges for all selected meals</div>
              </div>

              {pgMeals.length > 0 && pgMeals.map((m) => (
                <div className="form-group" key={m}>
                  <label className="group-label">{m} {pgMealIncluded[m] ? "" : "*"}</label>
                  <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    {!pgMealIncluded[m] && (
                      <input type="text" value={pgMealCharges[m] || ""} onChange={(e) => setPgMealCharges({...pgMealCharges, [m]: e.target.value})} placeholder="e.g. 500" style={{ maxWidth: 150 }} />
                    )}
                    <label style={{ fontSize: 13, display: "flex", alignItems: "center", gap: 4, cursor: "pointer", whiteSpace: "nowrap" }}>
                      <input type="checkbox" checked={!!pgMealIncluded[m]} onChange={(e) => setPgMealIncluded({...pgMealIncluded, [m]: e.target.checked ? true : undefined})} />
                      Included in rent
                    </label>
                  </div>
                </div>
              ))}
            </>
          )}

          {!isCommercialAreaType && !isLand && (
            <div className="form-group">
              <label className="group-label">Food Preference *</label>
              <div className="pill-group">
                {FOOD_PREF_OPTIONS.map((o) => pill("foodPref", o.toLowerCase().replace(/ /g, "-"), o, foodPref, setFoodPref))}
              </div>
              <div className={`error-msg ${errors.foodPref ? "visible" : ""}`} role="alert">Please select food preference</div>
            </div>
          )}
        </>
      )}

      {isPg && (
        <>
          <div className="form-group">
            <label className="group-label" htmlFor="pgGateTime">Gate Closing Time *</label>
            <div className="input-wrapper" style={{ display: "flex", justifyContent: "flex-end" }}>
              <div className="input-row" style={{ width: "auto" }}>
              <input
                type="number"
                min={1}
                max={12}
                placeholder="HH"
                value={(() => {
                  if (!pgGateTime) return "";
                  const hn = parseInt(pgGateTime.split(":")[0], 10);
                  if (hn === 0) return 12;
                  return hn > 12 ? hn - 12 : hn;
                })()}
                onChange={(e) => {
                  let val = e.target.value;
                  if (!val) { setPgGateTime(""); return; }
                  const h12 = Math.max(1, Math.min(12, parseInt(val, 10) || 12));
                  const m = pgGateTime ? pgGateTime.split(":")[1] || "00" : "00";
                  const hn = parseInt(pgGateTime?.split(":")[0] || "0", 10);
                  const isPm = hn >= 12;
                  const h24 = isPm ? (h12 % 12) + 12 : h12 % 12;
                  setPgGateTime(`${String(h24).padStart(2, "0")}:${m}`);
                }}
                style={{ maxWidth: 100, textAlign: "center" }}
              />
              <span style={{ fontSize: 16, fontWeight: 600 }}>:</span>
              <input
                type="number"
                min={0}
                max={59}
                placeholder="MM"
                value={pgGateTime ? pgGateTime.split(":")[1] || "" : ""}
                onChange={(e) => {
                  let val = e.target.value;
                  if (!val) { setPgGateTime(""); return; }
                  const m = String(Math.min(59, Math.max(0, parseInt(val, 10) || 0))).padStart(2, "0");
                  const h = pgGateTime ? pgGateTime.split(":")[0] : "00";
                  setPgGateTime(`${h}:${m}`);
                }}
                style={{ maxWidth: 100, textAlign: "center" }}
              />
              <div className="pill-group" style={{ margin: 0, display: "inline-flex", marginLeft: 8, verticalAlign: "middle" }}>
                {["AM", "PM"].map((ampm) => {
                  const hn = pgGateTime ? parseInt(pgGateTime.split(":")[0], 10) : -1;
                  const isActive = ampm === "AM" ? (hn >= 0 && hn < 12) || hn === -1 : hn >= 12;
                  return (
                    <span className="prop-wrap" key={ampm}>
                      <span
                        className={`pill-label${isActive ? " active-pill" : ""}`}
                        onClick={() => {
                          if (!pgGateTime) { setPgGateTime("12:00"); return; }
                          const [h, rest] = pgGateTime.split(":");
                          const m = rest?.slice(0, 2) || "00";
                          const hn2 = parseInt(h, 10);
                          if (ampm === "PM" && hn2 < 12) setPgGateTime(`${String(hn2 + 12).padStart(2, "0")}:${m}`);
                          else if (ampm === "AM" && hn2 >= 12) setPgGateTime(`${String(hn2 === 12 ? 0 : hn2 - 12).padStart(2, "0")}:${m}`);
                        }}
                        style={{ cursor: "pointer", userSelect: "none" }}
                      >
                        {ampm}
                      </span>
                    </span>
                  );
                })}
              </div>
              </div>
            </div>
            <div className={`error-msg ${errors.pgGateTime ? "visible" : ""}`} role="alert">Please enter gate closing time</div>
          </div>

          <div className="form-group">
            <label className="group-label">Bathroom Type *</label>
            <div className="pill-group">
              {PG_BATHROOM_OPTIONS.map((o) => pill("pgBathroom", o.toLowerCase(), o, pgBathroom, setPgBathroom))}
            </div>
            <div className={`error-msg ${errors.pgBathroom ? "visible" : ""}`} role="alert">Please select bathroom type</div>
          </div>

          {pgBathroom === "common" && (
            <div className="form-group">
              <label className="group-label">Persons Per Bathroom *</label>
              <input type="number" min={1} value={pgBathroomSharing} onChange={(e) => setPgBathroomSharing(e.target.value)} placeholder="e.g. 4" onWheel={(e) => e.target.blur()} style={{ maxWidth: 120 }} />
              <div className={`error-msg ${errors.pgBathroomSharing ? "visible" : ""}`} role="alert">Please enter number of persons per bathroom</div>
            </div>
          )}

          <div className="form-group">
            <label className="group-label">Parking Available *</label>
            <div className="pill-group">
              <span className={`pill-label${pgParkingNA ? " active-pill" : ""}`} onClick={() => { setPgParking([]); setPgParkingNA(true); }} style={{ cursor: "pointer", userSelect: "none" }}>N/A</span>
              {["Two-Wheeler", "Four-Wheeler"].map((v) => (
                <span key={v} className={`pill-label${pgParking.includes(v) ? " active-pill" : ""}`} onClick={() => { setPgParkingNA(false); setPgParking(prev => prev.includes(v) ? prev.filter(x => x !== v) : [...prev, v]); }} style={{ cursor: "pointer", userSelect: "none" }}>{v}</span>
              ))}
            </div>
            <div className={`error-msg ${errors.pgParking ? "visible" : ""}`} role="alert">Please select at least one parking type</div>
          </div>

          <div className="form-group">
            <label className="group-label">PG Rules</label>
            <textarea
              rows={3}
              placeholder="e.g. No smoking, No visitors after 10 PM, etc."
              value={pgRules}
              onChange={(e) => setPgRules(e.target.value)}
              style={{ width: "100%", resize: "vertical", padding: 12, fontSize: 13, border: "1px solid var(--border)", borderRadius: 6, outline: "none", fontFamily: "inherit" }}
            />
          </div>
        </>
      )}
    </div>
  );

  const renderStep3 = () => (
    <div className="step-inner">
      <div className="section-header">
        <p>Step 3</p>
        <h2>Media & Highlights</h2>
      </div>

      <div className="upload-block" onClick={() => fileInputRef.current?.click()}>
        <strong>Upload Image</strong>
        <p className="text-muted-sm mt-5">At least 5 images required</p>
        <input ref={fileInputRef} type="file" accept="image/*" multiple hidden onChange={handleImageUpload} />
      </div>

      {images.length > 0 && (
        <div className="form-group">
          <label className="group-label">Uploaded Images</label>
          <div className="image-grid">
            {images.map((img, idx) => (
              <div className="image-card" key={idx}>
                <img className="preview" src={img.url} alt={`Property ${idx + 1}`} />
                <div className="image-card-footer">
                  <select value={img.tag} onChange={(e) => {
                    const updated = [...images];
                    updated[idx].tag = e.target.value;
                    setImages(updated);
                  }}>
                    <option value="exterior-view">Exterior View</option>
                    <option value="interior">Interior</option>
                    <option value="kitchen">Kitchen</option>
                    <option value="bedroom">Bedroom</option>
                    <option value="bathroom">Bathroom</option>
                    <option value="living-room">Living Room</option>
                    <option value="balcony">Balcony</option>
                    <option value="gym">Gym</option>
                    <option value="pool">Pool</option>
                    <option value="other">Other</option>
                  </select>
                  <label><input type="radio" name="coverImage" checked={coverIndex === idx} onChange={() => setCoverIndex(idx)} /> Set as Cover</label>
                  <button className="remove-img-btn" onClick={() => setImages(images.filter((_, i) => i !== idx))}>✕</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="upload-block" onClick={() => videoInputRef.current?.click()}>
        <strong>Upload Video</strong>
        <p className="text-muted-sm mt-5">Listings with videos convert 35% more</p>
        <input ref={videoInputRef} type="file" accept="video/*" hidden onChange={handleVideoUpload} />
      </div>
      {videoFile && <div className="text-muted fs-13 mb-20">Video: {videoFile.name}</div>}

      {isLand && buildingType === "commercial" ? (
        <div className="amenities-box">
          <label className="group-label" style={{ marginBottom: 12, display: "block" }}>Amenities *</label>
          <div className="pill-group">
            {COMMERCIAL_LAND_AMENITIES.map((a) => checkboxPill(a.toLowerCase().replace(/[^a-z0-9]+/g, "-"), a, amenities, setAmenities))}
          </div>
          <div className={`error-msg ${errors.amenities ? "visible" : ""}`} role="alert">Please select at least one amenity</div>
        </div>
      ) : isLand ? (
        <div className="amenities-box">
          <label className="group-label" style={{ marginBottom: 12, display: "block" }}>Amenities *</label>
          <div className="pill-group">
            {LAND_AMENITIES.map((a) => checkboxPill(a.toLowerCase().replace(/[^a-z0-9]+/g, "-"), a, amenities, setAmenities))}
          </div>
          <div className={`error-msg ${errors.amenities ? "visible" : ""}`} role="alert">Please select at least one amenity</div>
        </div>
      ) : isPg ? (
        <div className="amenities-box">
          <label className="group-label" style={{ marginBottom: 12, display: "block" }}>Amenities *</label>
          <div className="pill-group">
            {PG_AMENITIES_LIST.map((a) => checkboxPill(a.toLowerCase().replace(/[^a-z0-9]+/g, "-"), a, amenities, setAmenities))}
          </div>
          <div className={`error-msg ${errors.amenities ? "visible" : ""}`} role="alert">Please select at least one amenity</div>
        </div>
      ) : buildingType === "residential" && !isPg && (
        <div className="amenities-box">
          <label className="group-label" style={{ marginBottom: 12, display: "block" }}>Amenities *</label>
          <div className="pill-group">
            {INDEPENDENT_HOUSE_AMENITIES.map((a) => checkboxPill(a.toLowerCase().replace(/[^a-z0-9]+/g, "-"), a, amenities, setAmenities))}
          </div>
          <div className={`error-msg ${errors.amenities ? "visible" : ""}`} role="alert">Please select at least one amenity</div>
        </div>
      )}

      {isCommercialAreaType ? (
        <div className="amenities-box">
          <label className="group-label" style={{ marginBottom: 12, display: "block" }}>Amenities *</label>
          <div className="pill-group">
            {COMMERCIAL_AMENITIES.map((a) => checkboxPill(a.toLowerCase().replace(/[^a-z0-9]+/g, "-"), a, amenities, setAmenities))}
          </div>
          <div className={`error-msg ${errors.amenities ? "visible" : ""}`} role="alert">Please select at least one amenity</div>
        </div>
      ) : !isPg && !isRentalResidential && !isLand && (
        <>
          <div className="grid-2 form-group display-grid">
            <div><label className="group-label">Flooring</label>
              <input type="text" value={flooring} onChange={(e) => setFlooring(e.target.value)} placeholder="e.g. Marble, Tile" /></div>
            <div><label className="group-label">Tower/Block</label>
              <input type="text" value={tower} onChange={(e) => setTower(e.target.value)} placeholder="Enter tower/block" /></div>
          </div>

          <div className="form-group">
            <label className="group-label">Unit No</label>
            <input type="text" value={unitNo} onChange={(e) => setUnitNo(e.target.value)} placeholder="Enter unit number" />
            <label className="fs-13 mt-8 text-muted" style={{ display: "block" }}>
              <input type="checkbox" checked={unitPrivate} onChange={(e) => setUnitPrivate(e.target.checked)} /> Keep it private
            </label>
          </div>

          <div className="form-group">
            <label className="group-label">Ownership Type</label>
            <div className="pill-group">
              {OWNERSHIP_OPTIONS.map((o) => pill("ownership", o.toLowerCase().replace(/ /g, "-"), o, ownership, setOwnership))}
            </div>
          </div>

          <div className="form-group">
            <label className="group-label">Property Highlights</label>
            <div className="pill-group">
              {HIGHLIGHT_OPTIONS.map((h) => checkboxPill(h.toLowerCase().replace(/ /g, "-"), h, highlights, setHighlights))}
            </div>
          </div>

          {(propertyType === "apartment" || propertyType === "independent-house" || propertyType === "villa" || propertyType === "builder-floor") && (
            <>
              <div className="form-group">
                <label className="group-label" htmlFor="apartmentName">Apartment / Society Name</label>
                <input type="text" id="apartmentName" value={apartmentName} onChange={(e) => setApartmentName(e.target.value)} placeholder="e.g. Green Valley Residency" />
              </div>
              {propertyType === "apartment" && (
                <div className="form-group">
                  <label className="group-label"><input type="checkbox" checked={isPenthouse} onChange={(e) => setIsPenthouse(e.target.checked)} /> This is a Penthouse</label>
                </div>
              )}
              <div className="form-group">
                <label className="group-label" htmlFor="builderName">Builder Name</label>
                <input type="text" id="builderName" value={builderName} onChange={(e) => setBuilderName(e.target.value)} placeholder="e.g. Prestige Group" />
              </div>
            </>
          )}

          {propertyType !== "plot" && propertyType !== "land" && propertyType !== "warehouse" && propertyType !== "industrial-plot" && (
            <div className="form-group">
              <label className="group-label">Additional Spaces</label>
              <div className="pill-group">
                {ADDITIONAL_SPACE_OPTIONS.map((s) => checkboxPill(s.toLowerCase().replace(/ /g, "-"), s, additionalSpaces, setAdditionalSpaces))}
              </div>
            </div>
          )}

          {propertyType !== "land" && propertyType !== "warehouse" && propertyType !== "industrial-plot" && (
            <div className="form-group">
              <label className="group-label">Floor Plan</label>
              <div className="upload-block" onClick={() => floorPlanInputRef.current?.click()}>
                <strong>Upload Floor Plan</strong>
                <p className="text-muted-sm mt-5">PNG, JPG or PDF accepted</p>
                <input ref={floorPlanInputRef} type="file" accept="image/*,.pdf" hidden onChange={handleFloorPlanUpload} />
              </div>
              {floorPlanFile && <div className="text-muted fs-13 mt-5">Floor Plan: {floorPlanFile.name}</div>}
            </div>
          )}
        </>
      )}
    </div>
  );

  const renderStep4 = () => (
    <div className="step-inner step4-content">
      <div className="section-header">
        <p>Step 4</p>
        <h2>Detailed Configuration</h2>
      </div>

      {!isLand && (
      <div className="form-group">
        <label className="group-label">Furnishing Status *</label>
        <div className="pill-group">
          {FURNISHING_OPTIONS.map((o) => pill("furnishing", o.toLowerCase().replace(/ /g, "-"), o, furnishing, setFurnishing))}
        </div>
        <div className={`error-msg ${errors.furnishing ? "visible" : ""}`} role="alert">Please select furnishing status</div>
      </div>
      )}

      {isLand && plotLengthFrontage && plotWidthFrontage && facing.length >= 2 ? (
        <div className="form-group">
          <label className="group-label">Connecting Road Width *</label>
          <div className="frontage-road-row">
            <input type="number" value={frontage1Width} onChange={(e) => setFrontage1Width(e.target.value)} placeholder={facing[0].replace(/-/g, " ").replace(/\b\w/g, c => c.toUpperCase()) + " Side Road Width"} className={errors.frontage1Width ? "error" : ""} onWheel={(e) => e.target.blur()} />
            <select value={roadUnit} onChange={(e) => setRoadUnit(e.target.value)} style={{ maxWidth: 80 }}>
              <option value="feet">Feet</option>
              <option value="meters">Meters</option>
            </select>
          </div>
          <div className="frontage-road-row">
            <input type="number" value={frontage2Width} onChange={(e) => setFrontage2Width(e.target.value)} placeholder={facing[1].replace(/-/g, " ").replace(/\b\w/g, c => c.toUpperCase()) + " Side Road Width"} className={errors.frontage2Width ? "error" : ""} onWheel={(e) => e.target.blur()} />
            <select value={roadUnit} onChange={(e) => setRoadUnit(e.target.value)} style={{ maxWidth: 80 }}>
              <option value="feet">Feet</option>
              <option value="meters">Meters</option>
            </select>
          </div>
          <div className={`error-msg ${errors.frontage1Width || errors.frontage2Width ? "visible" : ""}`} role="alert">Please enter both frontage road widths</div>
        </div>
      ) : isLand || buildingType === "residential" ? (
      <div className="form-group">
        <label className="group-label">Connecting Road Width *</label>
        <div className="road-width-row">
          <input type="number" value={roadWidth} onChange={(e) => setRoadWidth(e.target.value)} placeholder="Width" className={errors.roadWidth ? "error" : ""} onWheel={(e) => e.target.blur()} />
          <select value={roadUnit} onChange={(e) => setRoadUnit(e.target.value)} style={{ maxWidth: 100 }}>
            <option value="feet">Feet</option>
            <option value="meters">Meters</option>
          </select>
        </div>
        <div className={`error-msg ${errors.roadWidth ? "visible" : ""}`} role="alert">Please enter connecting road width</div>
      </div>
      ) : null}

      <div className="form-group">
        <label className="group-label">Water Source *</label>
        <div className="pill-group">
          {WATER_SOURCE_OPTIONS.map((o) => pill("waterSource", WATER_SOURCE_VALUES[o], o, waterSource, setWaterSource))}
        </div>
        <div className={`error-msg ${errors.waterSource ? "visible" : ""}`} role="alert">Please select water source</div>
      </div>

      <div className="form-group">
        <label className="group-label">Electricity Supply *</label>
        <div className="pill-group">
          {ELECTRICITY_OPTIONS.map((o) => pill("electricitySupply", ELECTRICITY_VALUES[o], o, electricitySupply, setElectricitySupply))}
        </div>
        <div className={`error-msg ${errors.electricitySupply ? "visible" : ""}`} role="alert">Please select electricity supply</div>
      </div>

      {!isCommercialAreaType && !isLand && (
          <div className="form-group">
            <label className="group-label">Power Back-up</label>
            <div className="pill-group">
              {pill("powerBackup", "none", "No Back-up", powerBackup, setPowerBackup)}
              {pill("powerBackup", "available", "Available", powerBackup, setPowerBackup)}
            </div>
          </div>
          )}

          {!isCommercialAreaType && !isLand && (
          <div className="grid-2 form-group display-grid">
            <div>
              <label className="group-label">Floor Number</label>
              <input type="number" value={floorNo} onChange={(e) => setFloorNo(e.target.value)} placeholder="Floor no." />
            </div>
            <div>
              <label className="group-label">Total Floor Count</label>
              <input type="number" value={totalFloors} onChange={(e) => setTotalFloors(e.target.value)} placeholder="Total floors" />
            </div>
          </div>
          )}

          {!isCommercialAreaType && !(isLand && buildingType === "commercial") && (
          <div className="form-group">
            <label className="group-label">Transaction Type</label>
            <div className="pill-group">
              {TRANSACTION_OPTIONS.map((o) => pill("transactionType", o.toLowerCase().replace(/ /g, "-"), o, transactionType, setTransactionType))}
            </div>
          </div>
          )}

          {!isCommercialAreaType && !isLand && (
          <div className="amenities-box">
            <label className="group-label" style={{ marginBottom: 12, display: "block" }}>Amenities</label>
            <div className="pill-group">
            {COMMERCIAL_AMENITIES.map((a) => checkboxPill(a.toLowerCase().replace(/[^a-z0-9]+/g, "-"), a, amenities, setAmenities))}
            </div>
          </div>
          )}
    </div>
  );

  const renderStep5 = () => (
    <div className="step-inner">
      <div className="section-header">
        <p>Step 5</p>
        <h2>Description</h2>
      </div>

      <div className="desc-row">
        <label className="desc-label">One Line<br />Description *</label>
        <div className="input-wrapper">
          <div className="input-row">
            <input type="text" id="oneLiner" value={oneLiner} onChange={(e) => setOneLiner(e.target.value)}
              placeholder="Enter a one-line description" className={errors.oneLiner ? "error" : ""} maxLength={100} />
            <div className="char-counter">{oneLiner.length}/100 characters</div>
          </div>
          <div className={`error-msg ${errors.oneLiner ? "visible" : ""}`} role="alert">Please enter a one-line description</div>
        </div>
      </div>

      <div className="desc-row">
        <label className="desc-label">Property<br />Description</label>
        <div className="editor-container">
          <div className="editor-toolbar">
            <span className="toolbar-label">Paragraph</span>
            <button type="button" onClick={() => execFormat("bold")}><strong>B</strong></button>
            <button type="button" onClick={() => execFormat("italic")}><em>I</em></button>
            <button type="button" onClick={() => execFormat("underline")}><u>U</u></button>
          </div>
          <div ref={editorRef} className="editor-textarea" contentEditable suppressContentEditableWarning
            onInput={() => { if (editorRef.current) setDescription(editorRef.current.innerHTML); }} />
        </div>
      </div>

      <div className="ai-options">
        <h3>Sample Description Options</h3>
        {aiDescriptions.length > 0 ? aiDescriptions.map((desc, i) => (
          <div className="ai-card" key={i}>
            <p>{desc}</p>
            <button type="button" className="use-desc-btn" onClick={() => { setDescription(desc); }}>Use This Description</button>
          </div>
        )) : (
          <>
            <div className="ai-card ai-skeleton"><div className="skeleton-line skeleton-line--long" /><div className="skeleton-line skeleton-line--short" /></div>
            <div className="ai-card ai-skeleton"><div className="skeleton-line skeleton-line--long" /><div className="skeleton-line skeleton-line--short" /></div>
          </>
        )}
        <button type="button" className="btn btn-generate" onClick={() => {
          const samples = generateSamples();
          const shuffled = [...samples].sort(() => Math.random() - 0.5);
          setAiDescriptions(shuffled.slice(0, 2));
        }}>✨ Generate More Options</button>
      </div>
    </div>
  );

  const renderStep6 = () => {
    const safe = (val, fallback) => (val && val !== "" ? val : fallback);
    const hasVal = (v) => v !== null && v !== undefined && v !== "" && v !== "-" && v !== "None";
    const fmtList = (arr) => arr && arr.length ? arr.map((s) => s.replace(/-/g, " ")).join(", ") : "None";
    const fmtPriceVal = (p) => p ? "₹" + Number(p).toLocaleString("en-IN") : "-";

    const rows = [
      ["Listing Type", listingType === "rent" ? "Rent" : listingType === "lease" ? "Lease" : "Sale"],
      ["Building Type", buildingType === "commercial" ? "Commercial" : buildingType === "agricultural" ? "Agricultural" : "Residential"],
      ["Property Type", propertyType === "pg" ? "PG" : propertyType ? propertyType.replace(/-/g, " ") : "-"],
      ...(isPg ? [["PG Type", pgType ? pgType.charAt(0).toUpperCase() + pgType.slice(1) : "-"]] : []),
      ["Owner Name", safe(ownerName, "-")],
      ["Owner Phone", safe(ownerPhone, "-")],
      ["City", city === "belagavi" ? "Belagavi" : "Hubballi"],
      ["Locality", safe(locality, "-")],
      isCommercialAreaType
        ? ["Built-up Area", (commercialArea || "-") + " " + commercialAreaUnit + (commercialCarpetArea ? " | Carpet: " + commercialCarpetArea + " " + commercialCarpetUnit : "")]
        : isPlot
        ? ["Area", (plotLength || "?") + " × " + (plotWidth || "?") + " " + (plotAreaUnit === "sqmt" ? "sq.mt" : "sq.ft") + (plotLengthFrontage && plotWidthFrontage ? " (Corner Plot)" : plotLengthFrontage ? " (L Frontage)" : plotWidthFrontage ? " (W Frontage)" : "")]
        : isPg ? ["Sharing", pgSharingTypes.map(s => s.startsWith("other-") ? s.replace("other-", "") + "-Sharing" : ({"1":"Single","2":"Double","3":"Triple","4":"4-Sharing"})[s] || s).join(", ") || "-"] : ["BHK", fmtBHK(bhk)],
      ...(isPg && pgSharingTypes.length > 0 ? pgSharingTypes.map(st => {
        const label = st.startsWith("other-") ? st.replace("other-", "") + "-Sharing" : ({"1":"Single","2":"Double","3":"Triple","4":"4-Sharing"})[st] || st;
        const p = pgPricing[st] || {};
        return ["Rent (" + label + ")", p.rent ? "₹" + Number(p.rent).toLocaleString("en-IN") + "/person" : "-"];
      }) : []),
      ...(isPg && pgSharingTypes.length > 0 ? pgSharingTypes.map(st => {
        const label = st.startsWith("other-") ? st.replace("other-", "") + "-Sharing" : ({"1":"Single","2":"Double","3":"Triple","4":"4-Sharing"})[st] || st;
        const p = pgPricing[st] || {};
        return p.deposit ? ["Deposit (" + label + ")", "₹" + Number(p.deposit).toLocaleString("en-IN")] : null;
      }).filter(Boolean) : []),
      ...(isPg ? [
        ["Food Preference", pgFood ? pgFood.charAt(0).toUpperCase() + pgFood.slice(1) : "-"],
        ["Meals Provided", pgMealsNA ? "N/A" : pgMeals.length ? pgMeals.join(", ") : "-"],
        ...(pgMeals.length > 0 ? pgMeals.map(m => [`  ${m} Charge`, pgMealIncluded[m] ? "Included in rent" : pgMealCharges[m] ? "₹" + pgMealCharges[m] : "-"]) : []),
        ["Bathroom", pgBathroom ? pgBathroom.charAt(0).toUpperCase() + pgBathroom.slice(1) : "-"],
        ...(pgBathroom === "common" && pgBathroomSharing ? [[`  Sharing (${pgBathroomSharing})`, pgBathroomSharing.charAt(0).toUpperCase() + pgBathroomSharing.slice(1)]] : []),
        ["Parking", pgParkingNA ? "N/A" : pgParking.length ? pgParking.join(", ") : "-"],
        ["Gate Time", pgGateTime ? pgGateTime + " hrs" : "-"],
        ["Mattress Provided", mattressProvided ? mattressProvided.charAt(0).toUpperCase() + mattressProvided.slice(1) : "-"],
        ["Cleaning Provided", cleaningProvided ? cleaningProvided.charAt(0).toUpperCase() + cleaningProvided.slice(1) : "-"],
        ["Study Table Provided", studyTableProvided ? studyTableProvided.charAt(0).toUpperCase() + studyTableProvided.slice(1) : "-"],
        ["Rules", safe(pgRules, "-")],
        ["PG Amenities", fmtList(pgAmenities)],
      ] : []),
      (carpetArea || builtupArea || superBuiltupArea)
        ? ["Area", [carpetArea ? "Carpet: " + carpetArea : "", builtupArea ? "Built-up: " + builtupArea : "", superBuiltupArea ? "Super: " + superBuiltupArea : ""].filter(Boolean).join(", ") + " sq.ft"]
        : null,
      ["Price", fmtPriceVal(price)],
      ["Price Type", priceType === "base-price" ? "Base Price" : "All Inclusive"],
      priceNegotiable ? ["Price Negotiable", priceNegotiable === "yes" ? "Yes" : "No"] : null,
      isCommercialAreaType
        ? ["Suitable Business", commercialBusinessType ? commercialBusinessType.charAt(0).toUpperCase() + commercialBusinessType.slice(1) : "-"]
        : null,
      isCommercialAreaType
        ? ["Washroom", commercialWashroom || "N/A"]
        : null,
      isCommercialAreaType
        ? ["Covered Parking", commercialCoveredParking === "other" ? (commercialCoveredParkingOther || "-") : commercialCoveredParking || "-"]
        : null,
      isCommercialAreaType
        ? ["Open Parking", commercialOpenParking === "other" ? (commercialOpenParkingOther || "-") : commercialOpenParking || "-"]
        : null,
      isCommercialAreaType && commercialStoreroom
        ? ["Storeroom", commercialStoreroom === "yes" ? "Yes" : "No"]
        : null,
      ["Possession", possession === "under-construction" ? "Under Construction" : "Ready To Move"],
      !isLand ? ["Year Built", safe(age, "-")] : null,
      ...((isLand || isCommercialAreaType) ? [] : [["Bedrooms", safe(bedrooms, "-")]]),
      ...((isLand || isCommercialAreaType) ? [] : [["Bathrooms", safe(bathrooms, "-")]]),
      ...((isLand || isCommercialAreaType) ? [] : [["Covered Parking", coveredParking === "0" ? "N/A" : coveredParking]]),
      ...((isLand || isCommercialAreaType) ? [] : [["Open Parking", openParking === "0" ? "N/A" : openParking]]),
      !isLand ? ["Balcony", safe(balcony, "-")] : null,
      !isLand ? (isCommercialAreaType
        ? ["Floor", floorOption === "ground" ? "Ground Floor" : floorOption === "number" ? (floorNo + "/" + (totalFloors || "?")) : "-"]
        : ["Floor", floorOption ? floorOption.charAt(0).toUpperCase() + floorOption.slice(1) : "-"]) : null,
      ["Flooring", safe(flooring, "-")],
      ["Tower/Block", safe(tower, "-")],
      ["Unit No", safe(unitNo, "-")],
      ["Ownership", ownership ? ownership.replace(/-/g, " ") : "-"],
      ["Highlights", fmtList(highlights)],
      !isLand ? ["Furnishing", furnishing ? furnishing.replace(/-/g, " ") : "-"] : null,
      !isLand && powerBackup ? ["Power Backup", powerBackup === "available" ? "Available" : "No Back-up"] : null,
      !isCommercialAreaType && !(isLand && buildingType === "commercial") ? ["Facing", facing.length ? facing.map(f => f.replace(/-/g, " ")).join(", ") : "-"] : null,
      isLand && buildingType === "commercial" ? ["Suitable For", safe(commercialLandSuitable, "-")] : null,
      isLand && buildingType === "commercial" ? ["Land Type", commercialLandType === "na" ? "N/A" : commercialLandType ? commercialLandType.charAt(0).toUpperCase() + commercialLandType.slice(1) : "-"] : null,
      isLand && buildingType === "commercial" ? ["Sharing Allowed", commercialLandSharing ? commercialLandSharing.charAt(0).toUpperCase() + commercialLandSharing.slice(1) : "-"] : null,
      isLand && buildingType === "commercial" ? ["Fencing", fencingAvailable ? fencingAvailable.charAt(0).toUpperCase() + fencingAvailable.slice(1) : "-"] : null,
      isLand && buildingType === "commercial" ? ["Compound Wall", compoundWall ? compoundWall.charAt(0).toUpperCase() + compoundWall.slice(1) : "-"] : null,
      !isLand && floorNo && !isCommercialAreaType ? ["Floor", floorNo + "/" + (totalFloors || "?")] : null,
      transactionType && !(isLand && buildingType === "commercial") ? ["Transaction Type", transactionType === "new-booking" ? "New Booking" : "Resale"] : null,
      isLand && plotLengthFrontage && plotWidthFrontage && facing.length >= 2
        ? ["Road Width", (facing[0].replace(/-/g, " ").replace(/\b\w/g, c => c.toUpperCase()) || "F1") + ": " + (frontage1Width || "?") + " " + roadUnit + ", " + (facing[1].replace(/-/g, " ").replace(/\b\w/g, c => c.toUpperCase()) || "F2") + ": " + (frontage2Width || "?") + " " + roadUnit]
        : ["Road Width", roadWidth ? roadWidth + " " + roadUnit : "-"],
      ["Amenities", fmtList(amenities)],
      !isCommercialAreaType && suitableBusiness.length ? ["Suitable For", fmtList(suitableBusiness)] : null,
      isRentOrLease && deposit ? ["Deposit", fmtPriceVal(deposit) + " (" + (depositNegotiable === "yes" ? "Negotiable" : "Fixed") + ")"] : null,
      priceType === "base-price" && additionalCharges.length ? ["Additional Charges", additionalCharges.map((r) => (r.chargeName === "other" ? r.customName : r.chargeName) + " - ₹" + r.amount + (r.frequency ? "/" + r.frequency : "")).join(", ")] : null,
      isRentOrLease && lockInPeriod ? ["Lock-in Period", lockInPeriod + " months"] : null,
      isRentOrLease && !isPg && !isLand && !isCommercialAreaType ? ["Tenant Preference", safe(tenantPref, "-")] : null,
      isRentOrLease && !isPg && !isLand && !isCommercialAreaType ? ["Food Preference", safe(foodPref, "-")] : null,
      ["Water Source", safe(waterSource, "-")],
      ["Electricity", safe(electricitySupply, "-")],
      ["One-Liner", safe(oneLiner, "-")],
      description ? ["Description", <span key="desc" dangerouslySetInnerHTML={{ __html: description }} />] : null,
      apartmentName ? ["Apartment Name", safe(apartmentName, "-")] : null,
      isPenthouse ? ["Penthouse", "Yes"] : null,
      builderName ? ["Builder Name", safe(builderName, "-")] : null,
      additionalSpaces.length ? ["Additional Spaces", fmtList(additionalSpaces)] : null,
      images.length ? ["Images", <div className="review-images" key="imgs">{images.map((img, i) => <img key={i} src={img.url} alt={`img ${i + 1}`} />)}</div>] : null,
      videoFile ? ["Video", videoFile.name] : null,
    ].filter(r => r && (typeof r[1] === "object" || hasVal(r[1])));

    return (
      <div className="step-inner">
        <div className="section-header">
          <p>Review</p>
          <h2>Review & Submit</h2>
        </div>
        <div className="form-card">
          <table className="review-table">
            <tbody>
              {rows.map(([label, value], i) => (
                <tr key={i}>
                  <td>{label}</td>
                  <td>{value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const walkthroughSteps = [
    {
      step: 1,
      title: "Basic Info",
      desc: "Select your city, locality, and property type. Start with the broad category (Residential/Commercial/Agricultural) and then choose the specific property type.",
    },
    {
      step: 2,
      title: "Property Details",
      desc: "Enter size, BHK, floor count, furnishing status, and age of your property. These details help buyers find exactly what they're looking for.",
    },
    {
      step: 3,
      title: "Pricing",
      desc: "Set your expected price, decide if it's negotiable, and choose between base price or all-inclusive pricing.",
    },
    {
      step: 4,
      title: "Features & Amenities",
      desc: "Highlight what makes your property special — from power backup and parking to amenities like pool, gym, and garden.",
    },
    {
      step: 5,
      title: "Description",
      desc: "Write a compelling description or use our AI sample generator. You can also use voice input for a quick description.",
    },
    {
      step: 6,
      title: "Review & Submit",
      desc: "Double-check all your details before submitting. You can go back to any step to make changes.",
    },
  ];

  const progressPercent = ((currentStep - 1) / 5) * 100;

  return (
    <div className="ppv2-container">
      <div className="navbar">
        <div className="logo">
          <span style={{ fontSize: 20, fontWeight: 700, letterSpacing: "-0.04em" }}>
            <span style={{ color: "#367EC1" }}>my</span>
            <span style={{ color: "#F76A25" }}>mane</span>
          </span>
        </div>
        <div>{listingType ? (listingType === "sale" ? "Sell" : listingType === "rent" ? "Rent" : "Lease") : "Sell or Rent"} Property</div>
        <button className="walkthrough-btn" type="button" onClick={() => setShowWalkthrough(!showWalkthrough)} title="How it works">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 015.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
          <span>How it works</span>
        </button>
      </div>

      <div className="main-container">
        <aside className="sidebar">
          <button className="sidebar-header" onClick={() => navigate("/home")}>
            <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18"></path>
            </svg>
            Back to Home
          </button>

          <div className="stepper">
            {(isPg ? STEPS.filter(s => s.num !== 4).map((s, i) => ({ ...s, displayNum: i + 1 })) : STEPS.map(s => ({ ...s, displayNum: s.num }))).map((s) => (
              <div key={s.displayNum}
                className={`nav-step ${currentStep === s.num ? "active" : currentStep > s.num ? "completed" : ""} ${failedSteps.includes(s.num) ? "has-error" : ""}`}
                tabIndex={0} role="button"
                onClick={() => currentStep > s.num && goToStep(s.num)}
                onKeyDown={(e) => { if ((e.key === "Enter" || e.key === " ") && currentStep > s.num) { e.preventDefault(); goToStep(s.num); } }}>
                <div className="step-circle">
                  {currentStep > s.num ? (
                    <svg style={{ width: 14, height: 14 }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7"></path>
                    </svg>
                  ) : s.displayNum}
                </div>
                <div className="step-text">
                  <span className="step-label">{s.title}</span>
                  <span className="step-title">{s.desc}</span>
                </div>
              </div>
            ))}
          </div>
        </aside>

        <main className="form-content">
          <div className={`step-section ${currentStep === 1 ? "active" : ""}`}>{renderStep1()}</div>
          <div className={`step-section ${currentStep === 2 ? "active" : ""}`}>{renderStep2()}</div>
          <div className={`step-section ${currentStep === 3 ? "active" : ""}`}>{renderStep3()}</div>
          {!isPg && <div className={`step-section ${currentStep === 4 ? "active" : ""}`}>{renderStep4()}</div>}
          <div className={`step-section ${currentStep === 5 ? "active" : ""}`}>{renderStep5()}</div>
          <div className={`step-section ${currentStep === 6 ? "active" : ""}`}>{renderStep6()}</div>

          <div className="form-footer">
            {currentStep === 1 ? (
              <div style={{ display: "flex", width: "100%", justifyContent: "flex-end" }}>
                <button type="button" className="btn btn-next" onClick={handleNext}>
                  Next
                  <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 5l7 7-7 7"/></svg>
                </button>
              </div>
            ) : (
              <>
                <div>
                  <button type="button" className="btn btn-prev" onClick={handlePrev}>
                    <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 19l-7-7 7-7"/></svg>
                    Previous
                  </button>
                </div>
                <div style={{ display: "flex", gap: 12 }}>
                  <button type="button" className="btn btn-save" onClick={handleSaveAndExit} disabled={loading}>
                    <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4"/></svg>
                    {loading ? "Saving..." : "Save Draft"}
                  </button>
                  {currentStep < 6 ? (
                    <button type="button" className="btn btn-next" onClick={handleNext}>
                      Next
                      <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 5l7 7-7 7"/></svg>
                    </button>
                  ) : (
                    <button type="button" className="btn btn-submit" onClick={handlePublish} disabled={publishing || published}>
                      {publishing ? "Publishing..." : published ? "Published ✓" : "Submit Listing"}
                      {!publishing && !published && <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 12h14m-7-7l7 7-7 7"/></svg>}
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </main>
      </div>

      {showWalkthrough && (
        <div className="walkthrough-overlay" ref={walkthroughRef} onClick={() => setShowWalkthrough(false)}>
          <div className="walkthrough-modal" onClick={(e) => e.stopPropagation()}>
            <div className="walkthrough-header">
              <h2>How it works</h2>
              <p>Complete these 6 steps to list your property</p>
            </div>
            <div className="walkthrough-steps">
              {walkthroughSteps.map((s) => (
                <div className={`walkthrough-step ${currentStep === s.step ? "current" : currentStep > s.step ? "done" : ""}`} key={s.step}>
                  <div className="ws-number">{currentStep > s.step ? "✓" : s.step}</div>
                  <div className="ws-content">
                    <strong>{s.title}</strong>
                    <p>{s.desc}</p>
                  </div>
                </div>
              ))}
            </div>
            <button type="button" className="btn btn-next" onClick={() => setShowWalkthrough(false)} style={{ marginTop: 16, alignSelf: "flex-end" }}>Got it</button>
          </div>
        </div>
      )}

      {published && (
        <div className="publish-overlay success-mode">
          <div className="success-card">
            <div className="success-icon-wrapper">
              <svg className="checkmark" viewBox="0 0 52 52">
                <circle className="checkmark-circle" cx="26" cy="26" r="25" fill="none" />
                <path className="checkmark-check" fill="none" d="M14.1 27.2l7.1 7.2 16.7-16.8" />
              </svg>
            </div>
            <h2>Submitted Successfully!</h2>
            <div className="status-box">
              <span className="status-label">Status:</span>
              <span className="status-value pending">Pending Approval</span>
            </div>
            <p>Your property has been submitted. It will be visible once approved.</p>
            <button className="finish-btn" onClick={() => navigate("/home")}>Go to Home</button>
          </div>
        </div>
      )}

      {showFrontageInfo && (
        <div className="walkthrough-overlay" onClick={() => setShowFrontageInfo(false)} style={{ display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999 }}>
          <div onClick={(e) => e.stopPropagation()} style={{ position: "relative", maxWidth: "90vw", maxHeight: "90vh" }}>
            <button onClick={() => setShowFrontageInfo(false)} style={{ position: "absolute", top: -40, right: 0, background: "none", border: "none", color: "#fff", fontSize: 28, cursor: "pointer" }}>✕</button>
            <img src={frontageImg} alt="Frontage" style={{ maxWidth: "70vw", maxHeight: "70vh", borderRadius: 8, boxShadow: "0 8px 40px rgba(0,0,0,0.3)" }} />
          </div>
        </div>
      )}
    </div>
  );
};

export default PostProperty;
