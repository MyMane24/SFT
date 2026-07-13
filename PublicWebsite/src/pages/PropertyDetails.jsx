import React, { useEffect, useState, useRef, useCallback } from "react";
import { toast } from "react-toastify";
import { useParams, useNavigate } from "react-router-dom";
import { formatPriceIndian } from "../utils/formatNumber";
import { addRecentlyViewedProperty } from "../utils/recentlyViewedProperties";
import "../styles/PropertyDetails.css";
import ConfirmModal from "../Modal/ConfirmModal";
import ManeLoader from "../Modal/ManeLoader";
import { MOCK_PROPERTIES } from "../constants/mockProperties";

const API_BASE = "/api";
const WHATSAPP_NUMBER = "8277100727";
const CONTACT_EMAIL = "enquiry@mymane.com";
const CONTACT_SUBJECT = "MyMane Property Enquiry";

const PropertyDetails = ({ isAdmin = false }) => {
  const { id } = useParams();
  const navigate = useNavigate();

  useEffect(() => {
    const user = JSON.parse(localStorage.getItem("currentUser") || "null");
    if (!user) {
      navigate("/login", { replace: true });
    }
  }, [navigate]);

  // --- STATE MANAGEMENT ---
  const [property, setProperty] = useState(null);
  const [details, setDetails] = useState(null);
  const [pricing, setPricing] = useState(null);
  const [visibility, setVisibility] = useState(null);
  const [editVisibility, setEditVisibility] = useState(null);
  const [savingVisibility, setSavingVisibility] = useState(false);
  const [amenities, setAmenities] = useState([]);
  const [preferences, setPreferences] = useState([]);
  const [media, setMedia] = useState([]);
  const [location, setLocation] = useState(null);
  const [gMapsLocation, setGMapsLocation] = useState(null);
  const [additionalCharges, setAdditionalCharges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [isMobileView, setIsMobileView] = useState(() => {
    if (typeof window === "undefined") return false;
    return window.matchMedia("(max-width: 767px)").matches;
  });
  const [wishlisted, setWishlisted] = useState(false);
  const [isGalleryOpen, setIsGalleryOpen] = useState(false);
  const [savedItemId, setSavedItemId] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [exactCoordinates, setExactCoordinates] = useState(null);
  const [googleMapsLoaded, setGoogleMapsLoaded] = useState(false);
  const [showAllFeatures, setShowAllFeatures] = useState(false);
  const [showAllAmenities, setShowAllAmenities] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [adminRejectReason, setAdminRejectReason] = useState("");
  const [showAdminDetails, setShowAdminDetails] = useState(false);
  const [showContactModal, setShowContactModal] = useState(false);
  const [mobileContactActionsOpen, setMobileContactActionsOpen] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [editDetails, setEditDetails] = useState(null);
  const [editPricing, setEditPricing] = useState(null);
  const [editLocation, setEditLocation] = useState(null);
  const [editAmenities, setEditAmenities] = useState([]);
  const [editPreferences, setEditPreferences] = useState([]);
  const [allAmenities, setAllAmenities] = useState([]);
  const [allPreferences, setAllPreferences] = useState([]);
  const [saveLoading, setSaveLoading] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [mediaUploadType, setMediaUploadType] = useState("image");
  const [mediaUploading, setMediaUploading] = useState(false);

  const ownerId = property?.owner_Id ?? property?.ownerId ?? property?.Owner_Id ?? property?.OwnerId;
  const uid = currentUser?.id ?? currentUser?.Id ?? currentUser?.user_Id ?? currentUser?.userId;
  const isOwner = ownerId && uid && ownerId === uid;
  const canViewExactLocation = isOwner || isAdmin;
  const configKey = ({
    1: 1, 2: 2, 3: 3, 4: 4, 5: 1, 6: 3
  })[property?.property_Type_Id] ?? (
    ({ "independent-house": 1, "apartment": 1, "villa": 1, "builder-floor": 1, "pg": 4, "shop": 2, "office-space": 2, "land": 3, "plot": 3, "warehouse": 3, "industrial-plot": 3 })[property?.property_Type] ?? 1
  );

  const mapInstanceRef = useRef(null);
  const mapInitializedRef = useRef(false);
  const mobileGalleryTouchRef = useRef({ startX: 0, startY: 0, active: false, ignoreClickUntil: 0 });
  const mobileThumbsRef = useRef(null);
  const prevActiveImageIndexRef = useRef(0);
  
  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(max-width: 767px)");
    const onChange = (e) => setIsMobileView(e.matches);
    setIsMobileView(mq.matches);
    if (mq.addEventListener) mq.addEventListener("change", onChange);
    else mq.addListener(onChange);
    return () => {
      if (mq.removeEventListener) mq.removeEventListener("change", onChange);
      else mq.removeListener(onChange);
    };
  }, []);


  // --- CONFIGURATION CONSTANTS ---
  const FEATURE_ICON_MAP = {
    bedrooms: "/icons/features/bedroom.gif",
    bathrooms: "/icons/features/bathroom.gif",
    built_Up_Area: "/icons/features/andalusia.gif",
    floor: "/icons/features/stairs.gif",
    year_Built: "/icons/features/chinese-new-year.gif",
    facing: "/icons/features/compass.gif",
    furnishing: "/icons/features/living-room.gif",
    water_Source: "/icons/features/tap.gif",
    lock_In_Period: "/icons/features/speedometer.gif",
    carpet: "/icons/features/carpet.gif",
    config: "/icons/features/blueprint.gif",
    parking: "/icons/features/parking.gif",
    available_From: "/icons/features/deadline.gif",
    area: "/icons/features/andalusia.gif",
    length: "/icons/features/lenght.png",
    width: "/icons/features/width.gif",
    electricity: "/icons/features/electricity.gif",
    type: "/icons/features/gender-dysphoria.gif",
    sharing_Types: "/icons/features/studies.gif",
    food_Preference: "/icons/features/food-delivery.gif",
    washroom_Type: "/icons/features/shower.gif",
    gate_Closing_Time: "/icons/features/closed.gif",
    possession_Status: "/icons/features/deal.gif",
    tenant_Preference: "/icons/features/decision-making.gif",
    balcony: "/icons/features/gallery.gif",
    road_Width: "/icons/features/road-marking.gif",
    age: "/icons/features/upcoming.gif",
    cleaningProvided: "/icons/features/broom.gif",
    mattressProvided: "/icons/features/pillow.gif",
    studyTableProvided: "/icons/features/work-desk.gif",
    pgMeals: "/icons/features/vegan-food.gif",
    washroom_Sharing: "/icons/features/refer.gif",
    pgParking: "/icons/features/parking.gif",
    floorOption: "/icons/features/tatami.gif",
    total_Floors: "/icons/features/ten.gif",
    view: "/icons/features/gallery.gif",
    transaction_Type: "/icons/features/deal.gif",
    corner_Plot: "/icons/features/corner-selection.gif",
    commercial_Land_Suitable: "/icons/features/selective.gif",
    commercial_Land_Type: "/icons/features/spain-map.gif",
    commercial_Land_Sharing: "/icons/features/refer.gif",
    fencing_Available: "/icons/features/fence.gif",
    compound_Wall: "/icons/features/wall.gif",
  };

  const FEATURE_CONFIG = {
    1: { // House / Flat
      highlights: [
        { key: "config", label: "Configuration" },
        { key: "bedrooms", label: "Bedrooms" },
        { key: "bathrooms", label: "Bathrooms" },
        { key: "built_Up_Area", label: "Area", unit: "sq ft" },
      ],
      all: [
        { key: "floor", label: "Floor No." },
        { key: "carpet", label: "Carpet Area", unit: "sq ft" },
        { key: "age", label: "Age" },
        { key: "furnishing", label: "Furnishing" },
        { key: "parking", label: "Parking" },
        { key: "balcony", label: "Balcony" },
        { key: "facing", label: "Facing" },
        { key: "water_Source", label: "Water Source" },
        { key: "electricity", label: "Electricity Supply" },
        { key: "road_Width", label: "Road Width", unit: "ft" },
        { key: "lock_In_Period", label: "Lock-in Period", unit: "Yrs" },
        { key: "tenant_Preference", label: "Tenant Preference" },
        { key: "food_Preference", label: "Food Preference" },
        { key: "possession_Status", label: "Possession Status" },
        { key: "year_Built", label: "Year Built" },
        { key: "available_From", label: "Available From" }
      ]
    },
     3: { // Commercial Land
          highlights: [
            { key: "area", label: "Plot Area" },
            { key: "length", label: "Length", unit: "ft" },
            { key: "width", label: "Width", unit: "ft" },
          ],
          all: [
            { key: "corner_Plot", label: "Frontage" },
            { key: "facing", label: "Facing" },
            { key: "road_Width", label: "Road Width", unit: "ft" },
            { key: "commercial_Land_Suitable", label: "Suitable For" },
            { key: "commercial_Land_Type", label: "Land Type" },
            { key: "commercial_Land_Sharing", label: "Sharing Allowed" },
            { key: "fencing_Available", label: "Fencing" },
            { key: "compound_Wall", label: "Compound Wall" },
            { key: "electricity", label: "Electricity" },
            { key: "water_Source", label: "Water Source" },
            { key: "possession_Status", label: "Possession" },
            { key: "year_Built", label: "Year Built" },
            { key: "lock_In_Period", label: "Lock-in Period", unit: "months" },
            { key: "available_From", label: "Available From" }
          ]
        },
    4: { // PG
      highlights: [
        { key: "type", label: "PG Type" },
        { key: "sharing_Types", label: "Sharing" },
        { key: "food_Included", label: "Food Preference" },
        { key: "mattressProvided", label: "Mattress" },
        { key: "cleaningProvided", label: "Cleaning" },
        { key: "studyTableProvided", label: "Study Table" },
      ],
      all: [
        { key: "pgMeals", label: "Meals Provided" },
        { key: "washroom_Type", label: "Washroom" },
        { key: "washroom_Sharing", label: "Bathroom Sharing" },
        { key: "pgParking", label: "Parking" },
        { key: "gate_Closing_Time", label: "Gate Closing" },
        { key: "floorOption", label: "Floor" },
        { key: "total_Floors", label: "Total Floors" },
        { key: "lock_In_Period", label: "Lock-in Period", unit: "months" },
        { key: "tenant_Preference", label: "Tenant Preference" },
        { key: "food_Preference", label: "Food Preference" },
        { key: "available_From", label: "Available From" }
      ]
    },
    2: { // Shop / Commercial Office
      highlights: [
        { key: "built_Up_Area", label: "Area", unit: "sq ft" },
        { key: "floor", label: "Floor" },
        { key: "carpet", label: "Carpet Area", unit: "sq ft" },
        { key: "furnishing", label: "Furnishing" },
        { key: "facing", label: "Facing" },
        { key: "suitable_Business", label: "Suitable For" },
      ],
      all: [
        { key: "bathrooms", label: "Washroom" },
        { key: "parking", label: "Parking" },
        { key: "covered_Parking", label: "Covered Parking" },
        { key: "open_Parking", label: "Open Parking" },
        { key: "storeroom", label: "Storeroom" },
        { key: "possession_Status", label: "Possession" },
        { key: "electricity", label: "Electricity Supply" },
        { key: "water_Source", label: "Water Source" },
        { key: "road_Width", label: "Road Width", unit: "ft" },
        { key: "lock_In_Period", label: "Lock-in Period" },
        { key: "balcony", label: "Balcony" },
        { key: "power_Backup", label: "Power Back-up" },
        { key: "view", label: "View" },
        { key: "transaction_Type", label: "Transaction Type" },
        { key: "total_Floors", label: "Total Floors" },
        { key: "year_Built", label: "Year Built" },
        { key: "available_From", label: "Available From" }
      ]
    }
  };

  // --- DATA FETCHING ---
  const fetchPropertyData = useCallback(async () => {
    try {
      setLoading(true);

      // Try unified endpoint first (handles both unified PropertyDetail and legacy details)
      try {
        const unifiedRes = await fetch(`${API_BASE}/propertydetails/${id}`);
        const rawText = await unifiedRes.text();
        console.log('UNIFIED RESPONSE STATUS:', unifiedRes.status, 'BODY:', rawText.substring(0, 500));
        if (!unifiedRes.ok) {
          console.log('Unified endpoint failed, falling back to legacy');
          throw new Error('Unified endpoint failed');
        }
        const unified = JSON.parse(rawText);
        setProperty(unified.property);
        const d = unified.details;
        console.log('HAS DETAILS:', !!d, 'DETAILS KEYS:', d ? Object.keys(d) : 'null');
        if (d) {
          d.bedrooms = d.bHK ?? d.bhk ?? d.BHK;
          d.built_Up_Area = d.commercial_Area ?? d.Commercial_Area ?? d.commercialArea ?? d.builtup_Area ?? d.Builtup_Area;
          d.floor = d.floor_No ?? d.Floor_No;
          d.parking = [d.covered_Parking ?? d.Covered_Parking, d.open_Parking ?? d.Open_Parking].filter(v => v != null && v > 0).length > 0 ? `Covered: ${d.covered_Parking ?? d.Covered_Parking ?? 0}, Open: ${d.open_Parking ?? d.Open_Parking ?? 0}` : null;
          d.carpet = d.commercial_Carpet_Area ?? d.Commercial_Carpet_Area ?? d.commercialCarpetArea ?? d.carpet_Area ?? d.carpetArea ?? d.Carpet_Area;
          d.config = d.bHK ?? d.bhk ?? d.BHK;
          d.electricity = d.electricity_Supply ?? d.Electricity_Supply;
          d.water_Source = d.water_Source ?? d.Water_Source;
          d.road_Width = d.road_Width ?? d.Road_Width;
          d.possession_Status = d.possession_Status ?? d.Possession_Status ?? d.possession ?? d.Possession;
          d.year_Built = d.year_Built ?? d.Year_Built ?? d.age ?? d.Age;
          d.view = d.view ?? d.View;
          d.transaction_Type = d.transaction_Type ?? d.Transaction_Type;
          d.plot_Area_Unit = d.plot_Area_Unit ?? d.Plot_Area_Unit ?? d.plotAreaUnit;
          d.plot_Length_Frontage = d.plot_Length_Frontage ?? d.Plot_Length_Frontage ?? d.plotLengthFrontage;
          d.plot_Width_Frontage = d.plot_Width_Frontage ?? d.Plot_Width_Frontage ?? d.plotWidthFrontage;
          d.frontage1_Road_Width = d.frontage1_Road_Width ?? d.Frontage1_Road_Width;
          d.frontage2_Road_Width = d.frontage2_Road_Width ?? d.Frontage2_Road_Width;
          if (d.frontage1_Road_Width || d.frontage2_Road_Width) {
            const faces = d.facing ? d.facing.split(",").map(f => f.trim().replace(/-/g, " ").replace(/\b\w/g, c => c.toUpperCase())) : [];
            d.road_Width = (faces[0] || "F1") + ": " + (d.frontage1_Road_Width || "?") + " ft, " + (faces[1] || "F2") + ": " + (d.frontage2_Road_Width || "?") + " ft";
          }
          d.plot_Length = d.plot_Length ?? d.Plot_Length ?? d.plotLength;
          d.plot_Width = d.plot_Width ?? d.Plot_Width ?? d.plotWidth;
          d.area = d.plot_Length && d.plot_Width ? (d.plot_Length * d.plot_Width) + " " + (d.plot_Area_Unit === "sqmt" ? "sq.mt" : "sq.ft") : null;
          d.length = d.plot_Length;
          d.width = d.plot_Width;
          d.corner_Plot = d.plot_Length_Frontage && d.plot_Width_Frontage ? "Yes (Corner Plot)" : null;
          d.commercial_Land_Suitable = d.commercial_Land_Suitable ?? d.Commercial_Land_Suitable ?? d.commercialLandSuitable;
          d.commercial_Land_Type = d.commercial_Land_Type ?? d.Commercial_Land_Type ?? d.commercialLandType;
          d.commercial_Land_Sharing = d.commercial_Land_Sharing ?? d.Commercial_Land_Sharing ?? d.commercialLandSharing;
          d.fencing_Available = d.fencing_Available ?? d.Fencing_Available ?? d.fencingAvailable;
          d.compound_Wall = d.compound_Wall ?? d.Compound_Wall ?? d.compoundWall;
          d.lock_In_Period = d.lock_In_Period ?? d.Lock_In_Period;
          d.facing = d.facing ?? d.Facing;
          d.suitable_Business = d.suitable_Business ? d.suitable_Business.split(",").map(s => s.trim()).filter(Boolean) : [];
          d.type = d.pG_Type;
          d.food_Included = d.pG_Food;
          d.washroom_Type = d.pG_Bathroom;
          d.washroom_Sharing = d.pG_Bathroom_Sharing;
          d.gate_Closing_Time = d.pG_Gate_Closing_Time;
          d.pgMeals = d.pG_Meals ? d.pG_Meals.split(",").map(s => s.trim()).filter(Boolean) : [];
          d.pgMealCharges = d.pG_Meal_Charges ? (() => { try { return JSON.parse(d.pG_Meal_Charges); } catch(e) { return {}; } })() : {};
          d.pgMealIncluded = d.pG_Meal_Included ? (() => { try { return JSON.parse(d.pG_Meal_Included); } catch(e) { return {}; } })() : {};
          d.pgParking = d.pG_Parking ? d.pG_Parking.split(",").map(s => s.trim()).filter(Boolean) : [];
          d.pgAmenities = d.pG_Amenities ? d.pG_Amenities.split(",").map(s => s.trim()).filter(Boolean) : [];
          d.mattressProvided = d.mattress_Provided;
          d.cleaningProvided = d.cleaning_Provided;
          d.studyTableProvided = d.study_Table_Provided;
          d.pgRules = d.pG_Rules;
          d.floorOption = d.floor_Option === "number" ? (d.floor_No ? `Floor ${d.floor_No}` : "Numbered") : d.floor_Option === "ground" ? "Ground Floor" : d.floor_Option;
          d.sharing_Types = d.pG_Pricing ? (() => { try { return Object.keys(JSON.parse(d.pG_Pricing)).map(s => ({ "1":"Single","2":"Double","3":"Triple","4":"4-Sharing" })[s] || s).join(", "); } catch(e) { return "-"; } })() : (d.pG_Sharing ? ({ "1":"Single","2":"Double","3":"Triple","4":"4-Sharing" })[String(d.pG_Sharing)] || String(d.pG_Sharing) : "-");
          if (d.pG_Pricing) {
            try {
              d.pgPricing = JSON.parse(d.pG_Pricing);
              Object.values(d.pgPricing).forEach(p => {
                if (p.Rent !== undefined) { p.rent = p.Rent; }
                if (p.Deposit !== undefined) { p.deposit = p.Deposit; }
              });
            } catch(e) { d.pgPricing = null; }
          }
          setDetails(d);
        }
        setVisibility(unified.visibility || null);
        setPricing(unified.pricing);
        setAmenities(unified.amenities || []);
        setPreferences(unified.preferences || []);
        setMedia(unified.media || []);
        setAdditionalCharges(unified.additionalCharges || []);
        setLocation(unified.location);
        if (d?.location_Id ?? d?.Location_Id) {
          await fetchGMapsLocation(d.location_Id ?? d?.Location_Id);
        }
        return;
      } catch (e) {
        console.log('Unified endpoint error:', e.message);
      }

      // Fallback to legacy individual endpoints
      const propertyRes = await fetch(`${API_BASE}/Properties/${id}`);
      if (!propertyRes.ok) throw new Error("Property not found");
      const propertyData = await propertyRes.json();
      setProperty(propertyData);

      const detailEndpoints = { 1: 'HouseFlatDetails', 2: 'ShopDetails', 3: 'CommercialLandDetails', 4: 'PgDetails' };
      const endpoint = detailEndpoints[propertyData.property_Type_Id];
      if (endpoint) {
        const detailsRes = await fetch(`${API_BASE}/${endpoint}/${id}`);
        if (detailsRes.ok) {
          const detailsData = await detailsRes.json();
          detailsData.carpet = detailsData.carpet_Area ?? detailsData.Carpet_Area ?? detailsData.carpetArea;
          detailsData.bedrooms = detailsData.bhk ?? detailsData.config ?? detailsData.BHK;
          detailsData.built_Up_Area = detailsData.builtup_Area ?? detailsData.built_Up_Area ?? detailsData.Builtup_Area;
          detailsData.floor = detailsData.floor_No ?? detailsData.floor ?? detailsData.Floor_No;
          detailsData.parking = [detailsData.covered_Parking ?? detailsData.Covered_Parking, detailsData.open_Parking ?? detailsData.Open_Parking].filter(v => v != null && v > 0).length > 0 ? `Covered: ${detailsData.covered_Parking ?? detailsData.Covered_Parking ?? 0}, Open: ${detailsData.open_Parking ?? detailsData.Open_Parking ?? 0}` : null;
          detailsData.config = detailsData.bhk ?? detailsData.config ?? detailsData.BHK;
          detailsData.electricity = detailsData.electricity_Supply ?? detailsData.Electricity_Supply;
          setDetails(detailsData);
          if (detailsData.location_Id) {
            try {
              const locationRes = await fetch(`${API_BASE}/Locations/${detailsData.location_Id}`);
              if (locationRes.ok) {
                const locationData = await locationRes.json();
                setLocation(locationData);
                await fetchGMapsLocation(detailsData.location_Id);
              }
            } catch (e) { console.error(e); }
          }
        }
      }

      const pricingRes = await fetch(`${API_BASE}/PropertyPricing/${id}`);
      if (pricingRes.ok) setPricing(await pricingRes.json());

      const amenitiesRes = await fetch(`${API_BASE}/PropertyAmenities/${id}`);
      if (amenitiesRes.ok) setAmenities(await amenitiesRes.json());

      const preferencesRes = await fetch(`${API_BASE}/PropertyPreferences/${id}`);
      if (preferencesRes.ok) setPreferences(await preferencesRes.json());

      const mediaRes = await fetch(`${API_BASE}/Media?property_Id=${id}`);
      if (mediaRes.ok) {
        const mediaData = await mediaRes.json();
        setMedia(mediaData.filter(m => m.property_Id === parseInt(id)));
      }
    } catch (error) {
      console.error("API fetch failed, loading fallback mock data:", error);
      const mockProp = MOCK_PROPERTIES.find(p => String(p.id) === String(id));
      if (mockProp) {
        setProperty(mockProp);
        const detailsData = { ...mockProp.detailData };
        detailsData.carpet = detailsData.Carpet_Area ?? detailsData.carpet_Area ?? detailsData.carpetArea;
        setDetails(detailsData);
        const pricingObj = Array.isArray(mockProp.pricing) ? mockProp.pricing[0] : mockProp.pricing;
        setPricing(pricingObj);
        setAmenities(mockProp.amenities || []);
        setPreferences(mockProp.preferences || []);
        setMedia(mockProp.media || [{ url: mockProp.image }]);
        setLocation(mockProp.locationData);
        if (mockProp.gMapsLocation) {
          setGMapsLocation(mockProp.gMapsLocation);
          setExactCoordinates({ lat: mockProp.gMapsLocation.latitude, lng: mockProp.gMapsLocation.longitude });
        }
      } else {
        toast.error("Property not found");
      }
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (id) fetchPropertyData();
  }, [id, fetchPropertyData]);

  useEffect(() => {
    const propertyId = property?.id ?? property?.Id;
    if (!propertyId) return;
    const primImage = Array.isArray(media) ? media.find(m => m.is_Primary)?.url || media[0]?.url : null;
    const locStr = location?.address_Line_2 || location?.address_Line_1 || location?.city || "";
    let priceStr = "";
    if (pricing) {
      const pt = property?.property_Type_Id ?? property?.Property_Type_Id;
      const lt = property?.listing_Type_Id ?? property?.Listing_Type_Id;
      if (lt === 3 && pricing.sale_Price) priceStr = formatPriceIndian(pricing.sale_Price);
      else if (lt === 2 && pricing.lease_Amount) priceStr = formatPriceIndian(pricing.lease_Amount);
      else if (pricing.rent) priceStr = formatPriceIndian(pricing.rent) + "/mo";
    }
    addRecentlyViewedProperty(propertyId, {
      image: primImage || "",
      title: property?.Title || property?.title || details?.Title || details?.title || getPropertyTitle(),
      price: priceStr,
      location: locStr,
    });
  }, [property, details, pricing, location, media]);

  const fetchGMapsLocation = async (locationId) => {
    try {
      const response = await fetch(`${API_BASE}/GMaps?locationId=${locationId}`);
      if (response.ok) {
        const gMapsData = await response.json();
        if (Array.isArray(gMapsData)) {
          const matching = gMapsData.find(gm => gm.locationId === locationId);
          if (matching) { setGMapsLocation(matching); setExactCoordinates({ lat: matching.latitude, lng: matching.longitude }); }
        } else if (gMapsData.locationId === locationId) {
          setGMapsLocation(gMapsData); setExactCoordinates({ lat: gMapsData.latitude, lng: gMapsData.longitude });
        }
      }
    } catch (e) { console.error(e); }
  };

  // --- MAP LOGIC ---
  useEffect(() => {
    const loadGoogleMaps = () => {
      if (window.google && window.google.maps) { setGoogleMapsLoaded(true); return; }
      if (document.querySelector('script[src*="maps.googleapis.com"]')) return;
      const script = document.createElement('script');
      script.src = `https://maps.googleapis.com/maps/api/js?key=AIzaSyCXKK_9pfkZRQraB7HvadoCk_lDbsRcHys&libraries=places&loading=async`;
      script.async = true; script.defer = true;
      script.onload = () => setTimeout(() => { if (window.google) setGoogleMapsLoaded(true); }, 100);
      document.head.appendChild(script);
    };
    loadGoogleMaps();
  }, []);

  useEffect(() => {
    if (googleMapsLoaded && (exactCoordinates || location) && !mapInitializedRef.current) {
      setTimeout(initializeMap, 300);
    }
  }, [googleMapsLoaded, exactCoordinates, location]);

  const initializeMap = useCallback(() => {
    if (mapInstanceRef.current) mapInstanceRef.current = null;
    const mapContainer = document.getElementById('property-map');
    if (!mapContainer) return;

    try {
      if (canViewExactLocation && exactCoordinates?.lat && exactCoordinates?.lng) {
        createMapWithExactLocation(exactCoordinates);
      } else if (location) {
        const geocoder = new window.google.maps.Geocoder();
        geocoder.geocode({ address: getDisplayAddress() }, (results, status) => {
          if (status === 'OK' && results[0]) {
            createMapWithExactLocation({ lat: results[0].geometry.location.lat(), lng: results[0].geometry.location.lng() }, false);
          } else createFallbackMap();
        });
      } else createFallbackMap();
    } catch (e) { createFallbackMap(); }
  }, [exactCoordinates, location, canViewExactLocation]);

  const createMapWithExactLocation = useCallback((coords, isExact = true) => {
    const mapContainer = document.getElementById('property-map');
    if (!mapContainer) return;
    const mapLocation = new window.google.maps.LatLng(coords.lat, coords.lng);
    const map = new window.google.maps.Map(mapContainer, {
      zoom: isExact ? 16 : 14, center: mapLocation, mapTypeControl: false, streetViewControl: true, fullscreenControl: true,
      styles: [{ featureType: "poi", elementType: "labels", stylers: [{ visibility: "on" }] }]
    });
    mapInstanceRef.current = map; mapInitializedRef.current = true;
    
    new window.google.maps.Marker({
      position: mapLocation, map: map, animation: window.google.maps.Animation.DROP,
      icon: { url: isExact ? 'http://maps.google.com/mapfiles/ms/icons/blue-dot.png' : 'http://maps.google.com/mapfiles/ms/icons/red-dot.png', scaledSize: new window.google.maps.Size(40, 40) }
    });
    setMapLoaded(true);
  }, []);

  const createFallbackMap = useCallback(() => {
    const mapContainer = document.getElementById('property-map');
    if (!mapContainer) return;
    const map = new window.google.maps.Map(mapContainer, { zoom: 10, center: { lat: 20.5937, lng: 78.9629 }, mapTypeControl: false });
    mapInstanceRef.current = map; mapInitializedRef.current = true; setMapLoaded(true);
  }, []);

  // --- WISHLIST LOGIC ---
  useEffect(() => {
    const u = localStorage.getItem('currentUser');
    if (u) setCurrentUser(JSON.parse(u));
  }, []);

  useEffect(() => {
    if (!property || !details) return;
    if (editMode) return;

    setEditDetails({ ...(details || {}), description: details?.description || property?.description, title: property?.title ?? property?.Title ?? details?.Title ?? "" });
    const priceObj = Array.isArray(pricing) ? pricing[0] : pricing;
    setEditPricing(priceObj || {});
    setEditLocation(location || {});

    const amenityIds = (amenities || [])
      .map(a => a.id ?? a.Id ?? a.amenity_Id ?? a.amenityId ?? a.Amenity_Id ?? a.AmenityId)
      .filter(Boolean);
    setEditAmenities(amenityIds);

    const preferenceIds = (preferences || [])
      .map(p => p.preferenceId ?? p.PreferenceId ?? p.preference_Id ?? p.Preference_Id)
      .filter(Boolean);
    setEditPreferences(preferenceIds);
  }, [property, details, pricing, location, amenities, preferences, editMode]);

  useEffect(() => {
    if (!editMode) return;
    const loadEditLists = async () => {
      try {
        const [amenitiesRes, preferencesRes] = await Promise.all([
          fetch(`${API_BASE}/Amenities`),
          fetch(`${API_BASE}/Preferences`)
        ]);
        if (amenitiesRes.ok) setAllAmenities(await amenitiesRes.json());
        if (preferencesRes.ok) {
          const prefsRaw = await preferencesRes.json();
          const normalized = (prefsRaw || []).map((p) => ({
            ...p,
            category: p.category ?? p.Category ?? "Other",
            value: p.value ?? p.Value ?? p.preferenceName ?? p.PreferenceName
          }));
          setAllPreferences(normalized);
        }
      } catch (e) {
        console.error(e);
      }
    };
    loadEditLists();
  }, [editMode]);

  useEffect(() => {
    const loadRejectionReason = async () => {
      if (!property || !currentUser) return;
      const ownerId = property.owner_Id ?? property.ownerId ?? property.Owner_Id ?? property.OwnerId;
      const uid = currentUser?.id ?? currentUser?.Id ?? currentUser?.user_Id ?? currentUser?.userId;
      if (!ownerId || !uid || ownerId !== uid) return;

      const statusRaw = property?.status ?? property?.Status ?? property?.property_Status ?? property?.propertyStatus;
      const status = normalizeStatus(statusRaw);
      if (status !== "rejected") { setRejectionReason(""); return; }

      try {
        const res = await fetch(`${API_BASE}/Notifications/${uid}`);
        if (!res.ok) return;
        const data = await res.json();
        const propIdNum = Number(property.id);
        const matches = (Array.isArray(data) ? data : [])
          .filter(n => Number(n.reference_Id ?? n.referenceId) === propIdNum)
          .filter(n => String(n.title || "").toLowerCase().includes("rejected"));

        if (matches.length === 0) return;

        const getTime = (n) => new Date(n.created_At || n.createdAt || n.Created_At || n.CreatedAt || 0).getTime();
        const latest = matches.sort((a, b) => getTime(b) - getTime(a))[0];
        const msg = latest?.message || "";
        const match = msg.match(/reason:\s*(.*)$/i);
        const reason = (match ? match[1] : msg).trim();
        if (reason) setRejectionReason(reason);
      } catch (e) { console.error(e); }
    };
    loadRejectionReason();
  }, [property, currentUser]);

  useEffect(() => {
    const loadSaved = async () => {
      const uid = currentUser?.id || currentUser?.Id || currentUser?.user_Id;
      if (!uid) return;
      try {
        const res = await fetch(`${API_BASE}/SavedItems`);
        if (res.ok) {
          const items = await res.json();
          const saved = items.find(i => (i.user_Id === uid || i.userId === uid) && (i.property_Id === parseInt(id) || i.propertyId === parseInt(id)));
          if (saved) { setWishlisted(true); setSavedItemId(saved.id || saved.Id || saved.ID); }
        }
      } catch (e) { console.error(e); }
    };
    if (id && currentUser) loadSaved();
  }, [id, currentUser]);

  const toggleWishlist = async () => {
    const uid = currentUser?.id || currentUser?.Id || currentUser?.user_Id;
    if (!uid) { navigate('/login'); return; }
    try {
      if (!wishlisted) {
        const res = await fetch(`${API_BASE}/SavedItems`, { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ user_Id: uid, property_Id: parseInt(id) }) });
        if (res.ok) { setWishlisted(true); const data = await res.json(); setSavedItemId(data.id || data.Id); }
      } else {
        if (savedItemId) await fetch(`${API_BASE}/SavedItems/${savedItemId}`, { method: 'DELETE' });
        else await fetch(`${API_BASE}/SavedItems/byUserProperty/${uid}/${id}`, { method: 'DELETE' });
        setWishlisted(false); setSavedItemId(null);
      }
    } catch (e) { console.error(e); }
  };

  // --- SHARE LOGIC ---
  const handleShare = async () => {
    const shareText = "Found something interesting on MyMane. Photos, key details, map view, and contact options are available on the listing.";
    const shareData = {
      title: "MyMane Property Listing",
      text: shareText,
      url: window.location.href,
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch (err) {
        console.error("Error sharing:", err);
      }
    } else {
      // Fallback: Copy to clipboard
      try {
        await navigator.clipboard.writeText(`${shareText}\n${window.location.href}`);
        toast.success("Link copied to clipboard!");
      } catch (err) {
        console.error("Failed to copy:", err);
        toast.error("Could not copy link. Please copy the URL from the browser bar.");
      }
    }
  };

  // --- HELPERS ---
  const BOOLEAN_FIELDS = new Set(["food_Included", "electricity"]);
  const SELECT_OPTIONS = {
    type: [
      { value: "boys", label: "Boys" },
      { value: "girls", label: "Girls" },
      { value: "coliving", label: "Co-living" }
    ],
    rent_For_Type: [
      { value: "monthly", label: "Monthly" },
      { value: "weekly", label: "Weekly" },
      { value: "daily", label: "Daily" }
    ],
    facing: [
      { value: "North", label: "North" },
      { value: "South", label: "South" },
      { value: "East", label: "East" },
      { value: "West", label: "West" },
      { value: "North-East", label: "North-East" },
      { value: "North-West", label: "North-West" },
      { value: "South-East", label: "South-East" },
      { value: "South-West", label: "South-West" }
    ],
    furnishing: [
      { value: "Unfurnished", label: "Unfurnished" },
      { value: "Semi-furnished", label: "Semi-furnished" },
      { value: "Fully furnished", label: "Fully furnished" }
    ],
    water_Source: [
      { value: "Corporation", label: "Corporation" },
      { value: "Borewell", label: "Borewell" },
      { value: "Both", label: "Both" }
    ],
    washroom_Type: [
      { value: "Attached", label: "Attached" },
      { value: "Common", label: "Common" },
      { value: "Both", label: "Both" }
    ],
    sharing_Types: [
      { value: "Single", label: "Single" },
      { value: "Double", label: "Double" },
      { value: "Triple", label: "Triple" }
    ],
    parking: [
      { value: "Two_Wheeler", label: "Two Wheeler" },
      { value: "Four_Wheeler", label: "Four Wheeler" },
      { value: "Both", label: "Both" },
      { value: "Not_Available", label: "Not Available" }
    ]
  };

  const normalizePgType = (val) => {
    if (val === 0 || val === "0") return "boys";
    if (val === 1 || val === "1") return "girls";
    if (val === 2 || val === "2") return "coliving";
    if (typeof val === "string") {
      const v = val.toLowerCase();
      if (v.includes("boy")) return "boys";
      if (v.includes("girl")) return "girls";
      if (v.includes("co")) return "coliving";
    }
    return val || "";
  };

  const toPgTypeEnum = (val) => {
    if (val === "boys") return 0;
    if (val === "girls") return 1;
    if (val === "coliving") return 2;
    return val;
  };

  const updateEditDetails = (key, value) => {
    setEditDetails((prev) => ({ ...(prev || {}), [key]: value }));
  };

  const updateEditPricing = (key, value) => {
    setEditPricing((prev) => ({ ...(prev || {}), [key]: value }));
  };

  const updateEditLocation = (key, value) => {
    setEditLocation((prev) => ({ ...(prev || {}), [key]: value }));
  };

  const toggleAmenity = (id) => {
    setEditAmenities((prev) => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const togglePreference = (id) => {
    setEditPreferences((prev) => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const groupByCategory = (items, categoryKey) => {
    const grouped = {};
    (items || []).forEach((item) => {
      const category = item[categoryKey] || "Other";
      if (!grouped[category]) grouped[category] = [];
      grouped[category].push(item);
    });
    return grouped;
  };

  const toPropertyStatusValue = (val) => {
    if (val === undefined || val === null || val === "") return 0;
    if (typeof val === "number") return val;
    const lower = String(val).toLowerCase();
    if (lower.includes("approve")) return 1;
    if (lower.includes("reject")) return 2;
    if (lower.includes("sold")) return 3;
    if (lower.includes("pend")) return 0;
    return 0;
  };

  const logContactOwner = async () => {
    try {
      const uid = currentUser?.id ?? currentUser?.Id ?? currentUser?.user_Id ?? currentUser?.userId;
      await fetch(`${API_BASE}/activities/log`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "contact_owner",
          userId: uid || null,
          propertyId: id ? Number(id) : null
        })
      });
    } catch (e) {
      console.error("Failed to log contact owner", e);
    }
  };

  const openContactModal = () => {
    logContactOwner();
    setMobileContactActionsOpen(false);
    setShowContactModal(true);
  };
  const closeContactModal = () => setShowContactModal(false);
  const toggleMobileContactActions = () => {
    setMobileContactActionsOpen((isOpen) => {
      if (!isOpen) logContactOwner();
      return !isOpen;
    });
  };

  const buildPropertyPayload = (nextStatus) => ({
    Id: parseInt(id),
    Owner_Id: ownerId ?? property?.owner_Id ?? property?.Owner_Id,
    Property_Type_Id: property?.property_Type_Id ?? property?.Property_Type_Id,
    Listing_Type_Id: property?.listing_Type_Id ?? property?.Listing_Type_Id,
    Status: toPropertyStatusValue(nextStatus ?? (property?.status ?? property?.Status ?? "Pending")),
    Created_At: property?.created_At ?? property?.Created_At ?? property?.createdAt ?? property?.CreatedAt,
    Title: editDetails?.title ?? editDetails?.Title ?? property?.Title ?? property?.title,
    Description: editDetails?.description ?? editDetails?.Description ?? property?.Description ?? property?.description
  });

  const ensureOwnerPendingStatus = async () => {
    if (!shouldResetStatus || status === "pending") return;
    const propertyId = parseInt(id);
    const payload = buildPropertyPayload("Pending");
    const res = await fetch(`${API_BASE}/Properties/${propertyId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error("Failed to reset status");
  };

  const getPropertyType = () => ({ 1: "House/Flat", 2: "Shop", 3: "Commercial Land", 4: "PG" }[property?.property_Type_Id] || "Property");
  const getListingType = () => ({ 1: "Rent", 2: "Lease", 3: "Sale" }[property?.listing_Type_Id] || "Rent");
  const getPropertyTitle = () => {
    if (property?.Title) return property.Title;
    if (property?.title) return property.title;
    if (details?.Title) return details.Title;
    if (details?.title) return details.title;
    if (!property || !details) return getPropertyType();
    if (property.property_Type_Id === 1) return `${details.config || ''}BHK ${getPropertyType()} for ${getListingType()}`;
    return `${getPropertyType()} for ${getListingType()}`;
  };
  const getPropertyUrl = () => {
    if (typeof window === "undefined") return `/property/${id}`;
    return `${window.location.origin}/property/${id}`;
  };
  const getContactMessage = () => `Hi MyMane, I am interested in this property listing: ${getPropertyUrl()}`;
  const getWhatsAppHref = () => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(getContactMessage())}`;
  const getMailHref = () =>
    `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(CONTACT_SUBJECT)}&body=${encodeURIComponent(getContactMessage())}`;
  const getOutlookHref = () =>
    `https://outlook.office.com/mail/deeplink/compose?to=${encodeURIComponent(CONTACT_EMAIL)}&subject=${encodeURIComponent(CONTACT_SUBJECT)}&body=${encodeURIComponent(getContactMessage())}`;
  const getOwnerAddress = () => location
    ? [location.address_Line_1, location.address_Line_2, location.city, location.state, location.pin_Code]
        .filter(Boolean).join(", ")
    : "Location not available";
  const getPublicAddress = () => location
    ? [location.address_Line_2, location.city, location.state, location.pin_Code]
        .filter(Boolean).join(", ")
    : "Location not available";
  const getDisplayAddress = () => (canViewExactLocation ? getOwnerAddress() : getPublicAddress());
  const getShortAddress = () => location ? (location.address_Line_2 || location.address_Line_1 || location.city || "Location not specified") : "Location not available";
  const isFieldVisible = (key) => {
    if (isAdmin || !visibility) return true;
    return visibility.includes(key);
  };
  const visibleHighlights = (FEATURE_CONFIG[configKey]?.highlights || []).filter(i => isFieldVisible(i.key));
  const visibleAll = (FEATURE_CONFIG[configKey]?.all || []).filter(i => isFieldVisible(i.key));
  const hasExactCoordinates = () => exactCoordinates && exactCoordinates.lat && exactCoordinates.lng;
  const getPriceDisplay = () => {
    const priceObj = Array.isArray(pricing) ? pricing[0] : pricing;
    if (!priceObj) return { mainPrice: "₹ Call for Price", details: [] };
    const type = getListingType().toLowerCase();
    const priceDetails = [];
    const pickNumber = (...keys) => {
      for (const key of keys) {
        const value = priceObj?.[key];
        if (value !== undefined && value !== null && value !== "") {
          const num = Number(value);
          if (!Number.isNaN(num)) return num;
        }
      }
      return null;
    };

    if (type === "rent" || type === "pg") {
      const rent = pickNumber("rent", "Rent");
      const deposit = pickNumber("deposit", "Deposit");
      const maintenance = pickNumber("maintenance", "Maintenance");
      if (deposit !== null) priceDetails.push(`Deposit: ${formatPriceIndian(deposit)}`);
      if (maintenance !== null) priceDetails.push(`Maintenance: ${formatPriceIndian(maintenance)}`);
      if ((property?.property_Type === "pg" || property?.property_Type_Id === 4) && details?.pgPricing) {
        const rents = Object.values(details.pgPricing).map(p => Number(p.rent ?? p.Rent)).filter(r => !Number.isNaN(r));
        if (rents.length > 0) {
          const lowest = Math.min(...rents);
          return { mainPrice: `Starting from ${formatPriceIndian(lowest)}/person`, details: priceDetails };
        }
      }
      const rentPerSqft = pickNumber("rent_Per_Sqft", "Rent_Per_Sqft", "rentPerSqft", "RentPerSqft");
      if (rentPerSqft !== null) {
        priceDetails.push(`₹${Math.round(rentPerSqft).toLocaleString("en-IN")}/sq.ft`);
      }
      return { mainPrice: `${formatPriceIndian(rent ?? 0)}/mo`, details: priceDetails };
    }

    if (type === "lease") {
      const leaseAmount = pickNumber("lease_Amount", "Lease_Amount", "leaseAmount", "LeaseAmount", "amount", "Amount");
      const leaseDuration = pickNumber("lease_Duration", "Lease_Duration", "leaseDuration", "LeaseDuration");
      if (leaseDuration !== null) priceDetails.push(`Duration: ${leaseDuration} months`);
      return { mainPrice: formatPriceIndian(leaseAmount ?? 0), details: priceDetails };
    }

    if (type === "sale") {
      const salePrice = pickNumber("sale_Price", "Sale_Price", "salePrice", "SalePrice");
      return { mainPrice: formatPriceIndian(salePrice ?? 0), details: priceDetails };
    }

    const amount = pickNumber("amount", "Amount");
    return { mainPrice: formatPriceIndian(amount ?? 0), details: priceDetails };
  };
  const getGroupedPreferences = () => {
    const g = {};
    preferences.forEach(p => {
      const cat = p.category ?? p.Category;
      const val = p.value ?? p.Value ?? p.preferenceName ?? p.PreferenceName;
      if (!cat || !val) return;
      if (!g[cat]) g[cat] = [];
      g[cat].push(val);
    });
    return g;
  };
  const normalizeStatus = (s) => {
    if (!s) return "pending";
    const lower = String(s).toLowerCase();
    if (lower.includes("approve")) return "approved";
    if (lower.includes("reject")) return "rejected";
    if (lower.includes("sold")) return "sold";
    if (lower.includes("pend")) return "pending";
    return lower;
  };
  const statusRaw = property?.status ?? property?.Status ?? property?.property_Status ?? property?.propertyStatus;
  const status = normalizeStatus(statusRaw);
  const statusMessage = {
    approved: "This listing is live.",
    rejected: "This listing has been rejected.",
    sold: "This listing is marked as sold."
  }[status] || "";

  const canApprove = status === "pending" || status === "rejected";
  const canReject = status === "pending" || status === "approved";
  const canSell = status === "approved";
  const images = media.length ? media.map(m => m.url) : ["/assets/no-image.jpg"];
  const priceInfo = getPriceDisplay();
  const pricingObj = Array.isArray(pricing) ? pricing[0] : pricing;
  const isNegotiable =
    pricingObj?.is_negotiable === true ||
    pricingObj?.is_Negotiable === true ||
    pricingObj?.Is_Negotiable === true;
  const isDepositNegotiable =
    pricingObj?.isDepositNegotiable === true ||
    pricingObj?.is_Deposit_Negotiable === true ||
    pricingObj?.Is_Deposit_Negotiable === true;
  const listingTypeLower = getListingType().toLowerCase();
  const isEditable = (isAdmin || isOwner) && status !== "sold";
  const shouldResetStatus = isOwner && (status === "approved" || status === "rejected");
  const collageCountClass = `count-${Math.min(images.length, 4)}`;
  const collageImages = images.slice(0, 4);

  useEffect(() => {
    setActiveImageIndex((idx) => {
      const max = images.length - 1;
      if (max < 0) return 0;
      return idx > max ? 0 : idx;
    });
  }, [images.length]);

  useEffect(() => {
    if (!isMobileView) return;
    if (!images.length || images.length <= 1) return;
    const container = mobileThumbsRef.current;
    if (!container) return;

    const max = images.length - 1;
    const prevIdx = prevActiveImageIndexRef.current;
    prevActiveImageIndexRef.current = activeImageIndex;

    if (activeImageIndex === 0 && prevIdx === max) {
      container.scrollTo({ left: 0, behavior: "smooth" });
      return;
    }
    if (activeImageIndex === max && prevIdx === 0) {
      container.scrollTo({ left: container.scrollWidth, behavior: "smooth" });
      return;
    }

    const thumb = container.querySelector(`[data-thumb-idx="${activeImageIndex}"]`);
    if (!thumb) return;

    const targetLeft =
      thumb.offsetLeft - Math.max(0, (container.clientWidth - thumb.clientWidth) / 2);
    container.scrollTo({ left: targetLeft, behavior: "smooth" });
  }, [activeImageIndex, images.length, isMobileView]);

  const openAdminReject = () => {
    setAdminRejectReason("");
    setShowRejectModal(true);
  };

  const confirmAdminReject = async () => {
    const reason = adminRejectReason.trim();
    if (!reason) { toast.error("Please enter a rejection reason"); return; }
    await fetch(`${API_BASE}/admin/properties/${id}/reject`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason })
    });
    setShowRejectModal(false);
    setAdminRejectReason("");
    window.location.reload();
  };

  const handleMediaUpload = async (files) => {
    if (!isEditable || status === "sold") return;
    if (!files || files.length === 0) return;
    setMediaUploading(true);
    setSaveError("");
    try {
      if (shouldResetStatus) await ensureOwnerPendingStatus();
      const propertyId = parseInt(id);

      for (const file of files) {
        const form = new FormData();
        form.append("File", file);
        form.append("PropertyId", propertyId);
        form.append("MediaType", mediaUploadType);

        const res = await fetch(`${API_BASE}/Media/upload`, {
          method: "POST",
          body: form
        });
        if (!res.ok) throw new Error("Upload failed");
      }
      await fetchPropertyData();
    } catch (e) {
      console.error(e);
      setSaveError("Failed to upload media. Please try again.");
    } finally {
      setMediaUploading(false);
    }
  };

  const handleMediaDelete = async (mediaId) => {
    if (!isEditable || status === "sold") return;
    setMediaUploading(true);
    setSaveError("");
    try {
      if (shouldResetStatus) await ensureOwnerPendingStatus();
      const res = await fetch(`${API_BASE}/Media/${mediaId}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Delete failed");
      await fetchPropertyData();
    } catch (e) {
      console.error(e);
      setSaveError("Failed to delete media. Please try again.");
    } finally {
      setMediaUploading(false);
    }
  };

  const CURRENT_YEAR = new Date().getFullYear();

  const extractYear = (value) => {
    if (value === null || value === undefined || value === "") return "";
    const s = String(value).trim();
    const m = s.match(/^(\d{4})/);
    if (m) return m[1];
    const d = new Date(value);
    if (!Number.isNaN(d.getTime())) return String(d.getFullYear());
    return "";
  };

  const renderDetailInput = (item) => {
    const key = item.key;
    const label = item.label;
    if (!editDetails) return null;

    const selectOptions = SELECT_OPTIONS[key];
    const isBoolean = BOOLEAN_FIELDS.has(key);
    const isDate = key === "available_From";
    const isYearBuilt = key === "year_Built";
    const isTime = key === "gate_Closing_Time";
    const isNumber = ["bedrooms", "bathrooms", "built_Up_Area", "floor", "area", "length", "width", "lock_In_Period"].includes(key);

    let value = editDetails[key] ?? "";
    if (key === "type") value = normalizePgType(value);

    if (isDate && value) value = String(value).split("T")[0];
    if (isYearBuilt && value) value = extractYear(value);
    if (isTime && value) value = String(value).substring(0, 5);

    if (selectOptions) {
      return (
        <label key={key} className="pd-edit-field">
          <span className="pd-edit-label">{label}</span>
          <select
            value={value}
            onChange={(e) => updateEditDetails(key, e.target.value)}
          >
            <option value="">Select {label}</option>
            {selectOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </label>
      );
    }

    if (isBoolean) {
      return (
        <label key={key} className="pd-edit-field">
          <span className="pd-edit-label">{label}</span>
          <select
            value={value === true ? "true" : value === false ? "false" : ""}
            onChange={(e) => updateEditDetails(key, e.target.value === "true")}
          >
            <option value="">Select {label}</option>
            <option value="true">Yes</option>
            <option value="false">No</option>
          </select>
        </label>
      );
    }

    return (
      <label key={key} className="pd-edit-field">
        <span className="pd-edit-label">{label}</span>
        <input
          type={isDate ? "date" : isTime ? "time" : isYearBuilt ? "number" : isNumber ? "number" : "text"}
          value={value}
          onChange={(e) => {
            if (isTime) updateEditDetails(key, e.target.value ? `${e.target.value}:00` : "");
            else if (isYearBuilt) {
              const nextYear = String(e.target.value ?? "").replace(/[^\d]/g, "").slice(0, 4);
              updateEditDetails(key, nextYear ? `${nextYear}-01-01` : "");
            } else {
              updateEditDetails(key, isNumber ? (e.target.value === "" ? "" : Number(e.target.value)) : e.target.value);
            }
          }}
          min={isYearBuilt ? 1800 : undefined}
          max={isYearBuilt ? CURRENT_YEAR : undefined}
          inputMode={isYearBuilt ? "numeric" : undefined}
        />
      </label>
    );
  };

  const saveEdits = async () => {
    if (!isEditable || !editDetails) return;
    if (status === "sold") {
      setSaveError("Sold properties cannot be edited.");
      return;
    }

    setSaveLoading(true);
    setSaveError("");
    try {
      const propertyId = parseInt(id);
      const listingStatus = shouldResetStatus ? "Pending" : (property?.status ?? property?.Status ?? "Pending");
      const locationId = editLocation?.id ?? editLocation?.Id ?? details?.location_Id ?? details?.Location_Id;
      const detailEndpoints = { 1: 'HouseFlatDetails', 2: 'ShopDetails', 3: 'CommercialLandDetails', 4: 'propertydetails' };
      const endpoint = detailEndpoints[property?.property_Type_Id];

      const propertyPayload = buildPropertyPayload(listingStatus);

      const detailPayload = {
        ...(editDetails || {}),
        property_Id: propertyId,
        location_Id: locationId
      };
      if (detailPayload.type !== undefined) detailPayload.type = toPgTypeEnum(detailPayload.type);
      if (detailPayload.Type !== undefined) detailPayload.Type = toPgTypeEnum(detailPayload.Type);
      if (detailPayload.pgPricing !== undefined && typeof detailPayload.pgPricing === "object") {
        detailPayload.pG_Pricing = JSON.stringify(detailPayload.pgPricing);
        delete detailPayload.pgPricing;
      }
      if (detailPayload.pgMealCharges !== undefined && typeof detailPayload.pgMealCharges === "object" && !detailPayload.pG_Meal_Charges) {
        detailPayload.pG_Meal_Charges = JSON.stringify(detailPayload.pgMealCharges);
        delete detailPayload.pgMealCharges;
      }
      if (detailPayload.pgMealIncluded !== undefined && typeof detailPayload.pgMealIncluded === "object" && !detailPayload.pG_Meal_Included) {
        detailPayload.pG_Meal_Included = JSON.stringify(detailPayload.pgMealIncluded);
        delete detailPayload.pgMealIncluded;
      }
      if (detailPayload.pgMeals !== undefined && Array.isArray(detailPayload.pgMeals) && !detailPayload.pG_Meals) {
        detailPayload.pG_Meals = detailPayload.pgMeals.join(",");
        delete detailPayload.pgMeals;
      }
      if (detailPayload.pgParking !== undefined && Array.isArray(detailPayload.pgParking) && !detailPayload.pG_Parking) {
        detailPayload.pG_Parking = detailPayload.pgParking.join(",");
        delete detailPayload.pgParking;
      }
      if (detailPayload.pgAmenities !== undefined && Array.isArray(detailPayload.pgAmenities) && !detailPayload.pG_Amenities) {
        detailPayload.pG_Amenities = detailPayload.pgAmenities.join(",");
        delete detailPayload.pgAmenities;
      }

      const pricingPayload = {
        ...(editPricing || {}),
        property_Id: propertyId
      };

      const locationPayload = locationId ? {
        ...(editLocation || {}),
        id: locationId
      } : null;

      const putJson = async (url, body) => {
        const res = await fetch(url, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body)
        });
        if (!res.ok) {
          const errText = await res.text().catch(() => "");
          throw new Error(errText || "Update failed");
        }
      };

      await putJson(`${API_BASE}/Properties/${propertyId}`, propertyPayload);
      if (endpoint) await putJson(`${API_BASE}/${endpoint}/${propertyId}`, detailPayload);
      await putJson(`${API_BASE}/PropertyPricing/${propertyId}`, pricingPayload);
      if (locationPayload) await putJson(`${API_BASE}/Locations/${locationId}`, locationPayload);

      const safeDelete = async (url) => {
        const res = await fetch(url, { method: "DELETE" });
        if (!res.ok && res.status !== 404) throw new Error("Delete failed");
      };

      await safeDelete(`${API_BASE}/PropertyAmenities/byProperty/${propertyId}`);
      if (editAmenities.length > 0) {
        const amenitiesPayload = editAmenities.map((aid) => ({ property_Id: propertyId, amenity_Id: aid }));
        const res = await fetch(`${API_BASE}/PropertyAmenities/bulk`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(amenitiesPayload)
        });
        if (!res.ok) throw new Error("Amenities update failed");
      }

      await safeDelete(`${API_BASE}/PropertyPreferences/byProperty/${propertyId}`);
      if (editPreferences.length > 0) {
        const prefPayload = editPreferences.map((pid) => ({ property_Id: propertyId, preferenceId: pid }));
        const res = await fetch(`${API_BASE}/PropertyPreferences/bulk`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(prefPayload)
        });
        if (!res.ok) throw new Error("Preferences update failed");
      }

      setEditMode(false);
      await fetchPropertyData();
    } catch (e) {
      console.error(e);
      setSaveError("Failed to save changes. Please try again.");
    } finally {
      setSaveLoading(false);
    }
  };

  // --- GALLERY HANDLERS ---
  const openGallery = (index) => {
    setActiveImageIndex(index);
    setIsGalleryOpen(true);
  };

  const closeGallery = () => {
    setIsGalleryOpen(false);
  };

  const nextImage = () => {
    const newIndex = activeImageIndex === images.length - 1 ? 0 : activeImageIndex + 1;
    setActiveImageIndex(newIndex);
  };

  const prevImage = () => {
    const newIndex = activeImageIndex === 0 ? images.length - 1 : activeImageIndex - 1;
    setActiveImageIndex(newIndex);
  };

  useEffect(() => {
    if (!isGalleryOpen) return;
    const handleKey = (e) => {
      if (e.key === "Escape") closeGallery();
      if (e.key === "ArrowRight") nextImage();
      if (e.key === "ArrowLeft") prevImage();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [isGalleryOpen, nextImage, prevImage]);

  const formatFeatureValue = (val) => {
    if (typeof val !== "string") return val;
    const known = { "na": "N/A", "ac": "AC", "tv": "TV", "cctv": "CCTV", "wifi": "WiFi", "pg": "PG" };
    return val.split(/[\s_-]+/).map(w => {
      const low = w.toLowerCase();
      if (known[low]) return known[low];
      return low.charAt(0).toUpperCase() + low.slice(1);
    }).join(" ");
  };

  const FeatureRow = ({ item, data }) => {
    // support alternative field names for carpet area
    let value = data[item.key];
    if (item.key === 'config' || item.key === 'bathrooms' || item.key === 'age') console.log(`FeatureRow ${item.key}:`, value, 'from data keys:', Object.keys(data));
    if (item.key === 'carpet' && value == null) {
      value = data.Carpet_Area ?? data.carpet_Area ?? data.carpetArea;
    }
    // strip time from date strings for Year Built / Available From
    if (typeof value === 'string' && (item.key === 'year_Built' || item.key === 'available_From')) {
      const idx = value.indexOf('T');
      if (idx !== -1) value = value.substring(0, idx);
    }
    if (item.key === 'year_Built') {
      const y = extractYear(value);
      if (y) value = y;
    }
    if (item.key === 'gate_Closing_Time' && typeof value === 'string') {
      const parts = value.split(':');
      if (parts.length >= 2) {
        const h = parseInt(parts[0], 10);
        const m = parts[1];
        const ampm = h >= 12 ? 'PM' : 'AM';
        const h12 = h % 12 || 12;
        value = `${h12}:${m} ${ampm}`;
      }
    }
    if (value === undefined || value === null || value === "") return null;
    const displayVal = typeof value === "boolean" ? (value ? "Yes" : "No") : Array.isArray(value) ? value.map(v => formatFeatureValue(v)).join(", ") : formatFeatureValue(value);
    return (
      <div className="pd-feature-row">
        <div className="pd-row-left">
          <div className="pd-row-icon-wrapper">
            {FEATURE_ICON_MAP[item.key] ? (
              <img src={FEATURE_ICON_MAP[item.key]} className="pd-row-icon-img" alt={item.label} />
            ) : (
              <i className="fas fa-check-circle"></i>
            )}
          </div>
          <span className="pd-row-label">{item.label}</span>
        </div>
        <span className={`pd-row-val${displayVal === "Yes" ? " yes" : displayVal === "No" ? " no" : ""}`}>
          {displayVal} {item.unit}
        </span>
      </div>
    );
  };

  if (loading) return <ManeLoader />;
  if (!property) return <div className="pd-error"><h2>Property Not Found</h2><button onClick={() => navigate(-1)}>Go Back</button></div>;

  return (
    <div className={`pd-page ${editMode ? "edit-mode" : ""}`}>
      <header className="pd-header">
        <nav className="pd-nav">
          <div className="pd-nav-inner">
            <button className="pd-nav-btn" onClick={() => navigate(-1)}><i className="fas fa-arrow-left"></i></button>
            <span className="pd-nav-title">{getPropertyTitle()}</span>
            <div className="pd-nav-actions">
              {isEditable && (
                <button className="pd-nav-btn" onClick={() => setEditMode((v) => !v)} title={editMode ? "Cancel Edit" : "Edit Listing"}>
                  <i className={`fas ${editMode ? "fa-times" : "fa-edit"}`}></i>
                </button>
              )}
              {/* --- ADDED SHARE CLICK HANDLER HERE --- */}
              <button className="pd-nav-btn" onClick={handleShare}>
                <i className="fas fa-share-alt"></i>
              </button>
              
              <button className={`pd-nav-btn ${wishlisted ? 'active' : ''}`} onClick={toggleWishlist}>
                <i className={`${wishlisted ? 'fas' : 'far'} fa-heart`}></i>
              </button>
            </div>
          </div>
        </nav>
      </header>

      <div className="pd-content-scroll">
        <div className="pd-grid-layout">
        <div className="pd-main-content">
          
          {!editMode && (
            <>
              {/* GALLERY SECTION */}
              <div className="pd-gallery-section">
                {isMobileView ? (
                  <div className="pd-gallery-mobile">
                    <button
                      type="button"
                      className="pd-gallery-mobile-main"
                      onClick={() => {
                        if (Date.now() < (mobileGalleryTouchRef.current.ignoreClickUntil || 0)) return;
                        if (!images.length) return;
                        setActiveImageIndex((idx) => (idx + 1) % images.length);
                      }}
                      onTouchStart={(e) => {
                        const t = e.touches && e.touches[0];
                        if (!t) return;
                        mobileGalleryTouchRef.current.startX = t.clientX;
                        mobileGalleryTouchRef.current.startY = t.clientY;
                        mobileGalleryTouchRef.current.active = true;
                      }}
                      onTouchEnd={(e) => {
                        if (!mobileGalleryTouchRef.current.active) return;
                        mobileGalleryTouchRef.current.active = false;
                        const t = e.changedTouches && e.changedTouches[0];
                        if (!t || images.length <= 1) return;
                        const dx = t.clientX - mobileGalleryTouchRef.current.startX;
                        const dy = t.clientY - mobileGalleryTouchRef.current.startY;
                        if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)) return;
                        mobileGalleryTouchRef.current.ignoreClickUntil = Date.now() + 400;
                        setActiveImageIndex((idx) => {
                          if (dx < 0) return (idx + 1) % images.length;
                          return (idx - 1 + images.length) % images.length;
                        });
                      }}
                      aria-label="Property photo carousel"
                    >
                      <div
                        className="pd-gallery-mobile-track"
                        style={{ transform: `translateX(-${activeImageIndex * 100}%)` }}
                      >
                        {images.map((src, idx) => (
                          <div className="pd-gallery-mobile-slide" key={`${src}-${idx}`}>
                            <img
                              src={src}
                              alt={`Property ${idx + 1}`}
                              onError={(e) => e.target.src = "/assets/no-image.jpg"}
                            />
                          </div>
                        ))}
                      </div>
                      <div className="pd-gallery-mobile-counter">
                        {activeImageIndex + 1} / {images.length}
                      </div>
                    </button>

                    <div className="pd-gallery-mobile-thumbs" ref={mobileThumbsRef} aria-label="All photos">
                      {images.map((src, idx) => (
                        <button
                          type="button"
                          key={`${src}-thumb-${idx}`}
                          data-thumb-idx={idx}
                          className={`pd-gallery-thumb ${idx === activeImageIndex ? "active" : ""}`}
                          onClick={() => setActiveImageIndex(idx)}
                          aria-label={`Show photo ${idx + 1}`}
                        >
                          <img src={src} alt="" onError={(e) => e.target.src = "/assets/no-image.jpg"} />
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className={`pd-gallery-collage ${collageCountClass}`}>
                    {collageImages.map((img, idx) => {
                      const isViewMore = images.length > 4 && idx === 3;
                      return (
                        <button
                          type="button"
                          key={idx}
                          className={`pd-collage-item ${idx === 0 ? "main" : ""} ${isViewMore ? "view-more" : ""}`}
                          onClick={() => openGallery(idx)}
                          aria-label={isViewMore ? "View more photos" : `Open image ${idx + 1}`}
                        >
                          <img src={img} alt={`Property ${idx + 1}`} onError={(e) => e.target.src = "/assets/no-image.jpg"} />
                          {isViewMore && (
                            <span className="pd-collage-view-more">
                              View more +{images.length - 4}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}

          {isGalleryOpen && (
            <div className="pd-gallery-modal" onClick={closeGallery}>
              <div className="pd-gallery-modal-inner" onClick={(e) => e.stopPropagation()}>
                <button type="button" className="pd-gallery-close" onClick={closeGallery} aria-label="Close gallery">
                  <i className="fas fa-times"></i>
                </button>
                {images.length > 1 && (
                  <>
                    <button type="button" className="pd-gallery-nav left" onClick={prevImage} aria-label="Previous image">
                      <i className="fas fa-chevron-left"></i>
                    </button>
                    <button type="button" className="pd-gallery-nav right" onClick={nextImage} aria-label="Next image">
                      <i className="fas fa-chevron-right"></i>
                    </button>
                  </>
                )}
                <img
                  src={images[activeImageIndex]}
                  className="pd-gallery-modal-img"
                  alt={`Property ${activeImageIndex + 1}`}
                  onError={(e) => e.target.src = "/assets/no-image.jpg"}
                />
                <div className="pd-gallery-counter">
                  {activeImageIndex + 1} / {images.length}
                </div>
              </div>
            </div>
          )}

          <div className="pd-card pd-mobile-summary">
            <h1 className="pd-heading">{getPropertyTitle()}</h1>
            <div className="pd-sub-row">
              <span className="pd-loc-pill"><i className="fas fa-map-marker-alt"></i> {getShortAddress()}</span>
              {hasExactCoordinates() && <span className="pd-verified-pill"><i className="fas fa-check-circle"></i> Verified</span>}
            </div>
            <div className="pd-price-mobile">
              {priceInfo.mainPrice}
              {isNegotiable && <span className="pd-negotiable-badge">Negotiable</span>}
            </div>
          </div>

          {editMode && (
            <div className="pd-card pd-edit-card">
              <h3 className="pd-card-title">Edit Listing</h3>
              {shouldResetStatus && (
                <p className="pd-edit-note">Editing will reset this listing to Pending for admin review.</p>
              )}
              {saveError && <p className="pd-edit-error">{saveError}</p>}

              <div className="pd-edit-grid">
                <label className="pd-edit-field">
                  <span className="pd-edit-label">One Line Description</span>
                  <input
                    type="text"
                    value={editDetails?.title ?? editDetails?.Title ?? ""}
                    onChange={(e) => updateEditDetails("title", e.target.value)}
                  />
                </label>

                <label className="pd-edit-field">
                  <span className="pd-edit-label">Description</span>
                  <textarea
                    rows={4}
                    value={editDetails?.description ?? editDetails?.Description ?? ""}
                    onChange={(e) => updateEditDetails("description", e.target.value)}
                  />
                </label>
              </div>

              <div className="pd-edit-section">
                <h4>Location</h4>
                <div className="pd-edit-grid">
                  <label className="pd-edit-field">
                    <span className="pd-edit-label">Address Line 1</span>
                    <input
                      type="text"
                      value={editLocation?.address_Line_1 ?? editLocation?.Address_Line_1 ?? ""}
                      onChange={(e) => updateEditLocation("address_Line_1", e.target.value)}
                    />
                  </label>
                  <label className="pd-edit-field">
                    <span className="pd-edit-label">Address Line 2</span>
                    <input
                      type="text"
                      value={editLocation?.address_Line_2 ?? editLocation?.Address_Line_2 ?? ""}
                      onChange={(e) => updateEditLocation("address_Line_2", e.target.value)}
                    />
                  </label>
                  <label className="pd-edit-field">
                    <span className="pd-edit-label">City</span>
                    <input
                      type="text"
                      value={editLocation?.city ?? editLocation?.City ?? ""}
                      onChange={(e) => updateEditLocation("city", e.target.value)}
                    />
                  </label>
                  <label className="pd-edit-field">
                    <span className="pd-edit-label">State</span>
                    <input
                      type="text"
                      value={editLocation?.state ?? editLocation?.State ?? ""}
                      onChange={(e) => updateEditLocation("state", e.target.value)}
                    />
                  </label>
                  <label className="pd-edit-field">
                    <span className="pd-edit-label">Pin Code</span>
                    <input
                      type="text"
                      value={editLocation?.pin_Code ?? editLocation?.Pin_Code ?? ""}
                      onChange={(e) => updateEditLocation("pin_Code", e.target.value)}
                    />
                  </label>
                  <label className="pd-edit-field">
                    <span className="pd-edit-label">Country</span>
                    <input
                      type="text"
                      value={editLocation?.country ?? editLocation?.Country ?? "India"}
                      onChange={(e) => updateEditLocation("country", e.target.value)}
                    />
                  </label>
                </div>
              </div>

              <div className="pd-edit-section">
                <h4>Pricing</h4>
                <div className="pd-edit-grid">
                  {(listingTypeLower.includes("rent") || listingTypeLower.includes("pg")) && (
                    <>
                      <label className="pd-edit-field">
                        <span className="pd-edit-label">Rent</span>
                        <input
                          type="number"
                          value={editPricing?.rent ?? editPricing?.Rent ?? ""}
                          onChange={(e) => updateEditPricing("rent", e.target.value === "" ? "" : Number(e.target.value))}
                        />
                      </label>
                      <label className="pd-edit-field">
                        <span className="pd-edit-label">Deposit</span>
                        <input
                          type="number"
                          value={editPricing?.deposit ?? editPricing?.Deposit ?? ""}
                          onChange={(e) => updateEditPricing("deposit", e.target.value === "" ? "" : Number(e.target.value))}
                        />
                      </label>
                    </>
                  )}
                  {listingTypeLower.includes("lease") && (
                    <>
                      <label className="pd-edit-field">
                        <span className="pd-edit-label">Lease Amount</span>
                        <input
                          type="number"
                          value={editPricing?.lease_Amount ?? editPricing?.Lease_Amount ?? ""}
                          onChange={(e) => updateEditPricing("lease_Amount", e.target.value === "" ? "" : Number(e.target.value))}
                        />
                      </label>
                      <label className="pd-edit-field">
                        <span className="pd-edit-label">Lease Duration (months)</span>
                        <input
                          type="number"
                          value={editPricing?.lease_Duration ?? editPricing?.Lease_Duration ?? ""}
                          onChange={(e) => updateEditPricing("lease_Duration", e.target.value === "" ? "" : Number(e.target.value))}
                        />
                      </label>
                    </>
                  )}
                  {listingTypeLower.includes("sale") && (
                    <label className="pd-edit-field">
                      <span className="pd-edit-label">Sale Price</span>
                      <input
                        type="number"
                        value={editPricing?.sale_Price ?? editPricing?.Sale_Price ?? ""}
                        onChange={(e) => updateEditPricing("sale_Price", e.target.value === "" ? "" : Number(e.target.value))}
                      />
                    </label>
                  )}
                  <label className="pd-edit-field">
                    <span className="pd-edit-label">Negotiable</span>
                    <select
                      value={editPricing?.is_negotiable === true ? "true" : editPricing?.is_negotiable === false ? "false" : ""}
                      onChange={(e) => updateEditPricing("is_negotiable", e.target.value === "true")}
                    >
                      <option value="">Select</option>
                      <option value="true">Yes</option>
                      <option value="false">No</option>
                    </select>
                  </label>
                </div>
              </div>

              {(configKey === 4 || property?.property_Type === "pg") && editDetails?.pgPricing && (
                <div className="pd-edit-section">
                  <h4>Pricing per Person</h4>
                  <div className="pd-edit-grid">
                    {Object.entries(editDetails.pgPricing).map(([st, pr]) => {
                      const label = ({ "1":"Single","2":"Double","3":"Triple","4":"4-Sharing" })[st] || st;
                      return (
                        <div key={st} className="pd-edit-pg-pricing">
                          <h5>{label}</h5>
                          <div className="pd-edit-pg-pricing-row">
                            <label className="pd-edit-field">
                              <span className="pd-edit-label">Rent</span>
                              <input
                                type="number"
                                value={pr.rent ?? pr.Rent ?? ""}
                                onChange={(e) => {
                                  const newPricing = { ...(editDetails.pgPricing || {}) };
                                  newPricing[st] = { ...(newPricing[st] || {}), rent: e.target.value === "" ? "" : Number(e.target.value) };
                                  updateEditDetails("pgPricing", newPricing);
                                }}
                              />
                            </label>
                            <label className="pd-edit-field">
                              <span className="pd-edit-label">Deposit</span>
                              <input
                                type="number"
                                value={pr.deposit ?? pr.Deposit ?? ""}
                                onChange={(e) => {
                                  const newPricing = { ...(editDetails.pgPricing || {}) };
                                  newPricing[st] = { ...(newPricing[st] || {}), deposit: e.target.value === "" ? "" : Number(e.target.value) };
                                  updateEditDetails("pgPricing", newPricing);
                                }}
                              />
                            </label>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {FEATURE_CONFIG[configKey] && (
                <div className="pd-edit-section">
                  <h4>Property Details</h4>
                  <div className="pd-edit-grid">
                    {[
                      ...(FEATURE_CONFIG[configKey]?.highlights || []),
                      ...(FEATURE_CONFIG[configKey]?.all || [])
                    ].map((item) => renderDetailInput(item))}
                  </div>
                </div>
              )}

              {(configKey === 4 || property?.property_Type === "pg") && (
                <div className="pd-edit-section">
                  <h4>PG Rules</h4>
                  <div className="pd-edit-grid">
                    <label className="pd-edit-field">
                      <span className="pd-edit-label">PG Rules</span>
                      <textarea
                        rows={3}
                        value={editDetails?.pgRules ?? editDetails?.PgRules ?? ""}
                        onChange={(e) => updateEditDetails("pgRules", e.target.value)}
                        placeholder="Enter PG rules..."
                      />
                    </label>
                  </div>
                </div>
              )}

              <div className="pd-edit-section">
                <h4>Amenities</h4>
                <div className="pd-edit-grid">
                  {allAmenities.map((a) => {
                    const aid = a.id ?? a.Id;
                    const name = a.name ?? a.Name ?? "Amenity";
                    return (
                      <label key={aid} className="pd-edit-field">
                        <input
                          type="checkbox"
                          checked={editAmenities.includes(aid)}
                          onChange={() => toggleAmenity(aid)}
                        />
                        <span className="pd-edit-label">{name}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="pd-edit-section">
                <h4>Media</h4>
                <div className="pd-edit-grid">
                  <label className="pd-edit-field">
                    <span className="pd-edit-label">Media Type</span>
                    <select value={mediaUploadType} onChange={(e) => setMediaUploadType(e.target.value)}>
                      <option value="image">Image</option>
                      <option value="video">Video</option>
                      <option value="virtual_tour">Virtual Tour</option>
                    </select>
                  </label>
                  <label className="pd-edit-field">
                    <span className="pd-edit-label">Upload Files</span>
                    <input
                      type="file"
                      multiple
                      accept={mediaUploadType === "image" ? "image/*" : "video/*"}
                      onChange={(e) => handleMediaUpload(e.target.files)}
                      disabled={mediaUploading}
                    />
                  </label>
                </div>
                <div className="pd-edit-media-grid">
                  {(media || []).map((m) => (
                    <div key={m.id || m.Id} className="pd-edit-media-item">
                      {String(m.media_Type ?? m.Media_Type).toLowerCase().includes("video") ? (
                        <video src={m.url} controls className="pd-edit-media-thumb"></video>
                      ) : (
                        <img src={m.url} alt="Media" className="pd-edit-media-thumb" />
                      )}
                      <button
                        className="pd-btn danger"
                        type="button"
                        onClick={() => handleMediaDelete(m.id || m.Id)}
                        disabled={mediaUploading}
                      >
                        Delete
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pd-edit-section">
                <h4>Preferences</h4>
                {Object.entries(groupByCategory(allPreferences, "category")).map(([cat, prefs]) => (
                  <div key={cat} className="pd-edit-pref-group">
                    <h5>{cat}</h5>
                    <div className="pd-edit-grid">
                      {prefs.map((p) => {
                        const pid = p.preferenceId ?? p.PreferenceId ?? p.id ?? p.Id;
                        const label = p.value ?? p.Value ?? "Preference";
                        return (
                          <label key={pid} className="pd-edit-field">
                            <input
                              type="checkbox"
                              checked={editPreferences.includes(pid)}
                              onChange={() => togglePreference(pid)}
                            />
                            <span className="pd-edit-label">{label}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              <div className="pd-edit-actions">
                <button className="pd-btn secondary" onClick={() => setEditMode(false)} disabled={saveLoading}>
                  Cancel
                </button>
                <button className="pd-btn primary" onClick={saveEdits} disabled={saveLoading}>
                  {saveLoading ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </div>
          )}

          {!editMode && (
            <>
              {isFieldVisible("pricing") && (configKey === 4 || property?.property_Type === "pg") && details?.pgPricing && Object.keys(details.pgPricing).length > 0 && (
                <div className="pd-card">
                  <h3 className="pd-card-title">Pricing per Person</h3>
                  <table className="pd-table">
                    <thead>
                      <tr>
                        <th>Sharing</th>
                        <th>Rent</th>
                        <th>Deposit</th>
                      </tr>
                    </thead>
                    <tbody>
                      {Object.entries(details.pgPricing).map(([st, pr]) => {
                        const label = ({ "1":"Single","2":"Double","3":"Triple","4":"4-Sharing" })[st] || st;
                        const rent = pr.rent ?? pr.Rent;
                        const deposit = pr.deposit ?? pr.Deposit;
                        return (
                          <tr key={st}>
                            <td className="pd-cell-label">{label}</td>
                            <td>{rent ? <span className="pd-price-badge">₹{Number(rent).toLocaleString("en-IN")}/mo</span> : <span className="pd-cell-muted">-</span>}</td>
                            <td>{deposit ? <span className="pd-price-badge highlight">₹{Number(deposit).toLocaleString("en-IN")}</span> : <span className="pd-cell-muted">-</span>}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
              {isFieldVisible("meals") && (configKey === 4 || property?.property_Type === "pg") && details?.pgMeals && details.pgMeals.length > 0 && (
                <div className="pd-card">
                  <h3 className="pd-card-title">Meals</h3>
                  <table className="pd-table">
                    <thead>
                      <tr>
                        <th>Meal</th>
                        <th>Charge</th>
                      </tr>
                    </thead>
                    <tbody>
                      {details.pgMeals.map(m => (
                        <tr key={m}>
                          <td className="pd-cell-label">{m}</td>
                          <td>
                            {details.pgMealIncluded?.[m] ? <span className="pd-cell-included">✓ Included in rent</span> : details.pgMealCharges?.[m] ? <span className="pd-price-badge">₹{Number(details.pgMealCharges[m]).toLocaleString("en-IN")}</span> : <span className="pd-cell-muted">-</span>}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {details && (visibleHighlights.length > 0 || visibleAll.length > 0) && (
                <div className="pd-card">
                  <h3 className="pd-card-title">Overview</h3>
                  <div className="pd-details-list">
                    {visibleHighlights.map((item) => (
                      <FeatureRow key={item.key} item={item} data={details} />
                    ))}
                    {visibleAll.length > 0 && (
                    <div className={`pd-more-details ${showAllFeatures ? 'open' : ''}`}>
                      {visibleAll.map((item) => (
                        <FeatureRow key={item.key} item={item} data={details} />
                      ))}
                    </div>
                    )}
                  </div>
                  {visibleAll.length > 0 && (
                  <button className="pd-show-more-btn" onClick={() => setShowAllFeatures(!showAllFeatures)}>
                    {showAllFeatures ? "View Less" : "View More Details"} <i className={`fas fa-chevron-${showAllFeatures ? 'up' : 'down'}`}></i>
                  </button>
                  )}
                </div>
              )}

              {(configKey === 4 || property?.property_Type === "pg") && details?.pgRules && isFieldVisible("pgRules") && (
                <div className="pd-card">
                  <h3 className="pd-card-title">PG Rules</h3>
                  <p style={{ margin: 0, fontSize: '0.9rem', lineHeight: 1.7, color: 'var(--pd-text)' }}>{details.pgRules}</p>
                </div>
              )}

              {isOwner && status === "rejected" && rejectionReason && (
                <div className="pd-card pd-reject-card">
                  <h3 className="pd-card-title">Rejection Reason</h3>
                  <p className="pd-reject-text">{rejectionReason}</p>
                </div>
              )}

              {isFieldVisible("amenities") && amenities.length > 0 && (
                <div className="pd-card">
                  <h3 className="pd-card-title">Amenities</h3>
                  <div className="pd-amenities-wrap">
                    {amenities.slice(0, showAllAmenities ? amenities.length : 8).map((a, ai) => (
                      <span key={a.id ?? a.Id ?? a.amenity_Id ?? ai} className="pd-amenity-tag">
                        <i className="fas fa-check-circle"></i> {a.name ?? a.Name ?? a.amenityName}
                      </span>
                    ))}
                  </div>
                  {amenities.length > 8 && (
                    <button className="pd-show-more-btn" onClick={() => setShowAllAmenities(!showAllAmenities)}>
                      {showAllAmenities ? "Show Less" : `+${amenities.length - 8} More Amenities`}
                    </button>
                  )}
                </div>
              )}

              {isFieldVisible("additionalCharges") && additionalCharges.length > 0 && (
                <div className="pd-card">
                  <h3 className="pd-card-title">Additional Charges</h3>
                  <div className="pd-additional-charges">
                    <table className="pd-table">
                      <thead>
                        <tr>
                          <th>Charge</th>
                          <th>Frequency</th>
                          <th>Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {additionalCharges.map((c, i) => (
                          <tr key={i}>
                            <td className="pd-cell-label">{c.charge_Name || c.Charge_Name}</td>
                            <td><span className="pd-cell-muted">{c.frequency || c.Frequency}</span></td>
                            <td><span className="pd-price-badge highlight">₹{Number(c.amount || c.Amount || 0).toLocaleString('en-IN')}</span></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {isFieldVisible("description") && (details?.description || details?.additional_Details || property?.description) && (
                <div className="pd-card">
                  <h3 className="pd-card-title">Description</h3>
                  <p className="pd-desc-text" dangerouslySetInnerHTML={{ __html: details?.description || details?.additional_Details || property?.description }} />
                </div>
              )}

              {isFieldVisible("location") && location && (
                <div className="pd-card">
                  <h3 className="pd-card-title">Location</h3>
                  <p className="pd-address-text"><i className="fas fa-map-pin"></i> {getDisplayAddress()}</p>
                  <div id="property-map" className={`pd-map-container ${mapLoaded ? 'loaded' : ''}`}></div>
                  <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(getDisplayAddress())}`} target="_blank" rel="noreferrer" className="pd-map-link-btn">
                    Open in Google Maps <i className="fas fa-external-link-alt"></i>
                  </a>
                </div>
              )}

              {isFieldVisible("preferences") && Object.keys(getGroupedPreferences()).length > 0 && (
                <div className="pd-card">
                  <h3 className="pd-card-title">Preferences</h3>
                  {Object.entries(getGroupedPreferences()).map(([cat, prefs]) => (
                    <div key={cat} className="pd-pref-group">
                      <h4>{cat}</h4>
                      <div className="pd-pref-list">
                        {prefs.map((p, i) => (
                          <span key={i} className={`pd-pref-badge ${p.toLowerCase().includes("no") ? 'negative' : 'positive'}`}>
                            {p}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        <aside className="pd-sidebar">
          <div className="pd-sidebar-card">
            <h2 className="pd-sidebar-title">{getPropertyTitle()}</h2>
            <div className="pd-sidebar-loc"><i className="fas fa-map-marker-alt"></i> {getShortAddress()}</div>
            <div className="pd-sidebar-price">
              <div className="pd-sidebar-price-top">
                <span className="pd-sidebar-main-price">{priceInfo.mainPrice}</span>
                {isNegotiable && <span className="pd-negotiable-badge">Negotiable</span>}
              </div>
              {priceInfo.details.length > 0 && (
                <div className="pd-sidebar-price-details">
                  {priceInfo.details.map((detail, index) => (
                    <span key={`${detail}-${index}`} className="pd-sidebar-deposit">{detail}{detail.includes("Deposit") && isDepositNegotiable ? " (Negotiable)" : ""}</span>
                  ))}
                </div>
              )}
            </div>
            <div className="pd-owner-mini">
               <div className="pd-owner-avatar">{getPropertyType().charAt(0)}</div>
               <div className="pd-owner-info">
                 <span className="pd-owner-label">Hosted by</span>
                 <span className="pd-owner-name">Property Owner</span>
               </div>
            </div>
            <div className="pd-action-stack">
              <button className="pd-btn primary" onClick={openContactModal}>
                Contact Owner
              </button>
              <a
                className="pd-btn secondary"
                href={getWhatsAppHref()}
                target="_blank"
                rel="noreferrer"
              >
                <i className="fab fa-whatsapp"></i> Chat on WhatsApp
              </a>
            </div>
            {isAdmin && (
              <div className="pd-admin-box">
                <h4>Admin Actions</h4>
                <div className="pd-admin-btns">
                  <button
                    className="pd-btn success"
                    disabled={!canApprove}
                    onClick={async () => { await fetch(`/api/admin/properties/${id}/approve`, {method:'PUT'}); toast.success('Approved'); }}
                  >
                    Approve
                  </button>
                  <button
                    className="pd-btn danger"
                    disabled={!canReject}
                    onClick={openAdminReject}
                  >
                    Reject
                  </button>
                  <button
                    className="pd-btn secondary"
                    disabled={!canSell}
                    onClick={async () => { await fetch(`/api/admin/properties/${id}/sold`, {method:'PUT'}); toast.success('Marked as Sold'); }}
                  >
                    Mark Sold
                  </button>
              </div>
              <div style={{marginTop:10, padding:'8px 0', borderTop:'1px solid #e0e0e0', fontSize:13}}>
                <div><strong>Owner:</strong> {property?.owner_Name ?? property?.Owner_Name ?? property?.ownerName ?? "-"}</div>
                <div><strong>Phone:</strong> {property?.owner_Phone ?? property?.Owner_Phone ?? property?.ownerPhone ?? "-"}</div>
              </div>
              <button className="pd-btn secondary" style={{marginTop:6, width:'100%'}} onClick={() => setShowAdminDetails(!showAdminDetails)}>
                {showAdminDetails ? "Hide Details" : "Show Details"}
              </button>
              {showAdminDetails && (
                <div className="pd-admin-details" style={{marginTop:8, padding:12, background:'#f9f9f9', borderRadius:8, fontSize:13}}>
                  <div><strong>Listing Type:</strong> {property?.listing_Type_Id === 1 ? "Rent" : property?.listing_Type_Id === 2 ? "Lease" : property?.listing_Type_Id === 3 ? "Sale" : property?.Listing_Type ?? "-"}</div>
                  <div><strong>Building Type:</strong> {property?.building_Type ?? property?.Building_Type ?? "-"}</div>
                  <div><strong>PG Type:</strong> {details?.type ?? details?.pG_Type ?? "-"}</div>
                </div>
              )}
              <button className="pd-btn secondary" style={{marginTop:8, width:'100%'}} onClick={() => {
                setEditVisibility(visibility ? [...visibility] : []);
              }}>
                Manage Field Visibility
              </button>
              {editVisibility !== null && (
                <div className="pd-admin-details" style={{marginTop:8, padding:12, background:'#f9f9f9', borderRadius:8, fontSize:13}}>
                  <div style={{fontWeight:600, marginBottom:8}}>Toggle fields shown to public:</div>
                  {(() => {
                    const sectionLabels = { pricing:"Pricing per Person", meals:"Meals", amenities:"Amenities", additionalCharges:"Additional Charges", description:"Description", location:"Location", preferences:"Preferences", pgRules:"PG Rules" };
                    const allFields = [
                      ...Object.entries(sectionLabels).map(([k,v]) => ({key:k,label:v})),
                      ...(FEATURE_CONFIG[configKey]?.highlights || []),
                      ...(FEATURE_CONFIG[configKey]?.all || [])
                    ];
                    return allFields.map(f => (
                      <label key={f.key} style={{display:'flex', alignItems:'center', gap:6, marginBottom:4, cursor:'pointer'}}>
                        <input type="checkbox" checked={!editVisibility.length || editVisibility.includes(f.key)}
                          onChange={() => {
                            setEditVisibility(prev => {
                              if (!prev.length || prev.includes(f.key)) return prev.filter(k => k !== f.key);
                              return [...prev, f.key];
                            });
                          }} />
                        {f.label || f.key}
                      </label>
                    ));
                  })()}
                  <div style={{display:'flex', gap:8, marginTop:8}}>
                    <button className="pd-btn primary" style={{flex:1, padding:'6px 12px', fontSize:12}} disabled={savingVisibility}
                      onClick={async () => {
                        setSavingVisibility(true);
                        try {
                          const allKeys = [
                            "pricing","meals","amenities","additionalCharges","description","location","preferences","pgRules",
                            ...(FEATURE_CONFIG[configKey]?.highlights || []).map(i => i.key),
                            ...(FEATURE_CONFIG[configKey]?.all || []).map(i => i.key)
                          ];
                          const visible = editVisibility.length === 0 ? allKeys : editVisibility;
                          const res = await fetch(`${API_BASE}/admin/properties/${id}/visibility`, {
                            method: 'PUT',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ visibleFields: visible })
                          });
                          if (res.ok) {
                            setVisibility(visible);
                            toast.success('Visibility updated');
                          } else {
                            toast.error('Failed to update visibility');
                          }
                        } catch(e) {
                          toast.error('Error updating visibility');
                        }
                        setSavingVisibility(false);
                        setEditVisibility(null);
                      }}>
                      {savingVisibility ? 'Saving...' : 'Save'}
                    </button>
                    <button className="pd-btn secondary" style={{padding:'6px 12px', fontSize:12}} onClick={() => setEditVisibility(null)}>Cancel</button>
                  </div>
                </div>
              )}
              {statusMessage && <p className="pd-admin-status-msg">{statusMessage}</p>}
            </div>
          )}
        </div>
        </aside>
      </div>
      </div>

      <div className="pd-mobile-footer">
        <div className="pd-footer-info">
          <span className="pd-footer-label">Price</span>
          <span className="pd-footer-price">
            {priceInfo.mainPrice}
            {isNegotiable && <span className="pd-negotiable-badge">Negotiable</span>}
          </span>
        </div>
        <div className={`pd-footer-contact ${mobileContactActionsOpen ? "open" : ""}`}>
          <div className="pd-footer-contact-menu" aria-hidden={!mobileContactActionsOpen}>
            <a
              className="pd-footer-contact-action whatsapp"
              href={getWhatsAppHref()}
              target="_blank"
              rel="noreferrer"
              aria-label="Contact on WhatsApp"
              title="WhatsApp"
              onClick={() => setMobileContactActionsOpen(false)}
            >
              <i className="fab fa-whatsapp"></i>
            </a>
            <a
              className="pd-footer-contact-action call"
              href={`tel:${WHATSAPP_NUMBER}`}
              aria-label="Call owner"
              title="Call"
              onClick={() => setMobileContactActionsOpen(false)}
            >
              <i className="fas fa-phone"></i>
            </a>
            <a
              className="pd-footer-contact-action gmail"
              href={getMailHref()}
              aria-label="Send Gmail enquiry"
              title="Gmail"
              onClick={() => setMobileContactActionsOpen(false)}
            >
              <i className="fas fa-envelope"></i>
            </a>
            <a
              className="pd-footer-contact-action outlook"
              href={getOutlookHref()}
              target="_blank"
              rel="noreferrer"
              aria-label="Send Outlook enquiry"
              title="Outlook"
              onClick={() => setMobileContactActionsOpen(false)}
            >
              <i className="fas fa-envelope-open-text"></i>
            </a>
          </div>
          <button
            className="pd-footer-contact-toggle"
            type="button"
            onClick={toggleMobileContactActions}
            aria-label={mobileContactActionsOpen ? "Close contact options" : "Open contact options"}
            aria-expanded={mobileContactActionsOpen}
          >
            <i className={`fas ${mobileContactActionsOpen ? "fa-times" : "fa-address-book"}`}></i>
          </button>
        </div>
      </div>

      <ConfirmModal
        open={showRejectModal}
        title="Reject Property"
        message="Please enter the reason for rejection."
        onCancel={() => setShowRejectModal(false)}
        onConfirm={confirmAdminReject}
        confirmText="Reject"
        confirmClass="danger"
        cancelText="Cancel"
      >
        <textarea
          className="modal-input"
          placeholder="Write the reason..."
          value={adminRejectReason}
          onChange={(e) => setAdminRejectReason(e.target.value)}
        />
      </ConfirmModal>

      {showContactModal && (
        <div className="modal-backdrop" onClick={closeContactModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>Contact Owner</h3>
            <p>Choose how you want to reach out.</p>
            <div className="pd-contact-options">
              <a
                className="pd-btn secondary"
                href={getWhatsAppHref()}
                target="_blank"
                rel="noreferrer"
              >
                <i className="fab fa-whatsapp"></i> WhatsApp
              </a>
              <a className="pd-btn secondary" href={`tel:${WHATSAPP_NUMBER}`}>
                <i className="fas fa-phone"></i> Call
              </a>
              <a className="pd-btn secondary" href={getMailHref()}>
                <i className="fas fa-envelope"></i> Open in Gmail
              </a>
              <a
                className="pd-btn secondary"
                href={getOutlookHref()}
                target="_blank"
                rel="noreferrer"
              >
                <i className="fas fa-envelope"></i> Open in Outlook
              </a>
            </div>
            <div className="modal-actions">
              <button className="btn ghost" onClick={closeContactModal}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PropertyDetails;
