import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { formatPriceIndian } from "../utils/formatNumber";
import { getRecentlyViewedPropertyIds } from "../utils/recentlyViewedProperties";
import { loadGoogleMaps } from "../constants/loadGoogleMaps";
import "../styles/Home.css";
import HomeMasterLayout from "../components/Layout/HomeMasterLayout";
import SearchBar from "../components/SearchBar";
import FilterModal from "../Modal/FilterModal";
import GuestLoginModal from "../Modal/GuestLoginModal";
import ManeLoader from "../Modal/ManeLoader";
import { useCity } from "../context/CityContext";
import Wishlist from "../components/Wishlist";
import Notifications from "../components/Notifications";
import Profile from "../components/Profile";
import { NotificationService } from "../services/NotificationService"; 
import { homePageCache } from "../utils/homePageCache";
import { MOCK_PROPERTIES } from "../constants/mockProperties";
import { mapCrmProperty } from "../utils/mapCrmProperty";
import heroBg from "../assets/hero_bg.png";
import kalpavrukshalogo from "../assets/kalpavruksha.png";

const API_BASE = "/api";
const DEFAULT_MAP_CENTER = { lat: 12.9716, lng: 77.5946 };
const TAB_PATHS = {
  explore: "/home/",
  profile: "/profile/",
  wishlist: "/wishlist/",
  notifications: "/notifications/",
};

const PATH_TABS = {
  "/home": "explore",
  "/profile": "profile",
  "/wishlist": "wishlist",
  "/notifications": "notifications",
};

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

const getListingTypeLabelFromProp = (prop) => {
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

const normalizeText = (value) =>
  String(value ?? "")
    .trim()
    .toLowerCase();

const normalizePathname = (pathname = "") =>
  pathname.length > 1 && pathname.endsWith("/")
    ? pathname.slice(0, -1)
    : pathname;

const getTabFromPathname = (pathname) =>
  PATH_TABS[normalizePathname(pathname)] || "explore";

const getPathForTab = (tab) => TAB_PATHS[tab] || TAB_PATHS.explore;

const getFilterPriceForProperty = (prop) => {
  const pricingObj = Array.isArray(prop?.pricing) ? prop.pricing[0] : prop?.pricing;
  if (!pricingObj) return 0;

  const listing = getListingTypeLabelFromProp(prop).toLowerCase();
  if (listing === "lease") {
    return pickNumericField(
      pricingObj,
      "lease_Amount",
      "Lease_Amount",
      "leaseAmount",
      "LeaseAmount",
      "amount",
      "Amount"
    );
  }
  if (listing === "sale") {
    return pickNumericField(
      pricingObj,
      "sale_Price",
      "Sale_Price",
      "salePrice",
      "SalePrice",
      "amount",
      "Amount"
    );
  }
  return pickNumericField(
    pricingObj,
    "rent",
    "Rent",
    "amount",
    "Amount"
  );
};

const isPropertyNegotiable = (prop) => {
  const pricingObj = Array.isArray(prop?.pricing) ? prop.pricing[0] : prop?.pricing;
  const rawValue =
    pricingObj?.is_negotiable ??
    pricingObj?.is_Negotiable ??
    pricingObj?.Is_Negotiable ??
    pricingObj?.isNegotiable ??
    pricingObj?.IsNegotiable;
  if (typeof rawValue === "boolean") return rawValue;
  if (typeof rawValue === "number") return rawValue === 1;
  if (typeof rawValue === "string") {
    const normalized = rawValue.trim().toLowerCase();
    return normalized === "true" || normalized === "1" || normalized === "yes";
  }
  return false;
};

const isApprovedProperty = (prop) => {
  const status = prop?.status ?? prop?.Status;

  if (status === 1 || status === "1" || status === true) {
    return true;
  }

  if (typeof status === "string") {
    const s = status.trim().toLowerCase();
    return s === "approved" || s === "published" || s === "verified";
  }

  return false;
};

const Home = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const queryParams = useMemo(() => new URLSearchParams(location.search), [location.search]);
  const pathnameTab = useMemo(() => getTabFromPathname(location.pathname), [location.pathname]);

  // --- Data State ---
  const [properties, setProperties] = useState([]);
  const [filteredProperties, setFilteredProperties] = useState([]);
  const [loading, setLoading] = useState(true);

  const { selectedCity } = useCity();

  // --- User & Auth State ---
  const [currentUser, setCurrentUser] = useState(null);
  const [showLoginPrompt, setShowLoginPrompt] = useState(false);
  const [flippedCardId, setFlippedCardId] = useState(null);

  // --- Wishlist & Notifications State ---
  const [wishlist, setWishlist] = useState(new Set());
  const [notificationCount, setNotificationCount] = useState(0); // <--- NEW STATE
  const [featuredPropertiesFromApi, setFeaturedPropertiesFromApi] = useState([]);
  const [expandedSections, setExpandedSections] = useState(new Set());
  const sectionRowRefs = useRef({});
  const rowListenerRefs = useRef(new Map());
  const rowRefCallbacks = useRef(new Map());
  const [, setRowEnds] = useState({});
  const [isMobileView, setIsMobileView] = useState(false);
  const [recentlyViewedIds, setRecentlyViewedIds] = useState([]);
  const [mobileExploreView, setMobileExploreView] = useState("list");
  const [isMapReady, setIsMapReady] = useState(false);
  const [mapError, setMapError] = useState("");
  const [userMapCenter, setUserMapCenter] = useState(DEFAULT_MAP_CENTER);
  const [hasUserMapLocation, setHasUserMapLocation] = useState(false);
  const mapCanvasRef = useRef(null);
  const exploreMapRef = useRef(null);
  const mapMarkersRef = useRef([]);
  const infoWindowRef = useRef(null);

  // --- Navigation & UI State ---
  const [activeTab, setActiveTab] = useState(pathnameTab);
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedFilter, setSelectedFilter] = useState("All");
  const [launchPopupFeature, setLaunchPopupFeature] = useState(null);
  const [hoveredFeatured, setHoveredFeatured] = useState(null);
  const [featuredCategory, setFeaturedCategory] = useState("All");

  // --- Derived counts for action cards ---
  const buyCount = useMemo(() => {
    return properties.reduce((acc, p) => {
      try {
        const label = getListingTypeLabelFromProp(p).toLowerCase();
        return acc + (label === "sale" ? 1 : 0);
      } catch { return acc; }
    }, 0);
  }, [properties]);

  const rentCount = useMemo(() => {
    return properties.reduce((acc, p) => {
      try {
        const label = getListingTypeLabelFromProp(p).toLowerCase();
        return acc + (label === "rent" ? 1 : 0);
      } catch { return acc; }
    }, 0);
  }, [properties]);

  const leaseCount = useMemo(() => {
    return properties.reduce((acc, p) => {
      try {
        const label = getListingTypeLabelFromProp(p).toLowerCase();
        return acc + (label === "lease" ? 1 : 0);
      } catch { return acc; }
    }, 0);
  }, [properties]);

  // --- Advanced Filter State ---
  const [filtersApplied, setFiltersApplied] = useState(false);
  const [filters, setFilters] = useState({
    locations: [],
    propertyTypes: [],
    listingTypes: [],
    bhkTypes: [],
    negotiableOnly: false,
    priceRange: { min: 0, max: 10000000 }
  });
  const [filterOptions, setFilterOptions] = useState({
    locations: [],
    propertyTypes: [],
    listingTypes: ["Rent", "Lease", "Sale"],
    bhkTypes: [],
    priceRange: { min: 0, max: 10000000 }
  });

  const AREA_GROUP_LIMIT = 5;
  const MIN_GROUP_COUNT = 4;

  const routeContext = useMemo(() => {
    const listingType = normalizeListingTypeLabel(queryParams.get("listing"));
    const area = queryParams.get("area")?.trim() || "";
    const city = queryParams.get("city")?.trim() || "";
    const feature = queryParams.get("feature")?.trim() || "";
    const q = queryParams.get("q")?.trim() || "";
    const displaySearch = q || area || city || feature || "";

    return {
      area,
      city,
      feature,
      listingType,
      searchText: q,
      displaySearch,
    };
  }, [queryParams]);

  // --- 1. Auth & Initial Load ---
  useEffect(() => {
      const cached = homePageCache.get();
    if (cached?.properties?.length) {
      setProperties(cached.properties);
      setFilteredProperties(cached.properties);
      if (cached.filterOptions) setFilterOptions(cached.filterOptions);
      setNotificationCount(cached.notificationCount ?? 0);
      setLoading(false);
    }

    const checkUserLogin = () => {
      const userData = localStorage.getItem('currentUser');
      if (userData) {
        const user = JSON.parse(userData);
        setCurrentUser(user);
        fetchNotificationCount(user.id || user.Id || user.user_Id);
      }
    };
    checkUserLogin();
    fetchProperties();
    fetchFeaturedProperties();
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(max-width: 767px)");
    const update = () => setIsMobileView(mq.matches);
    update();
    if (mq.addEventListener) mq.addEventListener("change", update);
    else mq.addListener(update);
    return () => {
      if (mq.removeEventListener) mq.removeEventListener("change", update);
      else mq.removeListener(update);
    };
  }, []);

  useEffect(() => {
    if (isMobileView) return;
    setMobileExploreView("list");
  }, [isMobileView]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const syncRecentlyViewed = () => {
      setRecentlyViewedIds(getRecentlyViewedPropertyIds());
    };

    syncRecentlyViewed();
    window.addEventListener("focus", syncRecentlyViewed);
    window.addEventListener("storage", syncRecentlyViewed);
    window.addEventListener("mymane:recently-viewed-updated", syncRecentlyViewed);

    return () => {
      window.removeEventListener("focus", syncRecentlyViewed);
      window.removeEventListener("storage", syncRecentlyViewed);
      window.removeEventListener("mymane:recently-viewed-updated", syncRecentlyViewed);
    };
  }, []);

  useEffect(() => {
    if (location.state?.activeTab) {
      navigate(getPathForTab(location.state.activeTab), { replace: true });
    }
  }, [location.state, navigate]);

  useEffect(() => {
    setActiveTab(pathnameTab);
  }, [pathnameTab]);

  useEffect(() => {
    setSearchQuery(routeContext.displaySearch);
  }, [routeContext.displaySearch]);

  useEffect(() => {
    if (!currentUser && (activeTab === "wishlist" || activeTab === "notifications")) {
      setShowLoginPrompt(true);
    } else if (currentUser) {
      setShowLoginPrompt(false);
    }
  }, [activeTab, currentUser]);

  const requireLogin = () => {
    if (!currentUser) {
      setShowLoginPrompt(true);
      return false;
    }
    return true;
  };

  const getUserId = () => currentUser?.Id ?? currentUser?.id ?? currentUser?.user_Id ?? null;

  // --- Helper: Fetch Notification Count ---
  const fetchNotificationCount = async (userId) => {
    if(!userId) return;
    const data = await NotificationService.getAll(userId);
    const unread = data.filter(n => !n.is_Read).length;
    setNotificationCount(unread);
    homePageCache.set({ notificationCount: unread });
  };
// --- 2. Data Fetching ---
  const fetchProperties = async () => {
    try {
      const res = await fetch(`${API_BASE}/Properties`);
      if (!res.ok) throw new Error("Failed to fetch");
      const data = await res.json();

      const isCrmFormat = data.length > 0 && data[0].propertyCode !== undefined;
      const rawProperties = isCrmFormat ? data.map(mapCrmProperty) : data;
      const approvedProperties = rawProperties.filter(isApprovedProperty);
      
      const enriched = await Promise.all(approvedProperties.map(async (prop) => {
        try {
          const [pricingRes, mediaRes, detailsRes] = await Promise.all([
            fetch(`${API_BASE}/PropertyPricing/${prop.id}`).catch(() => ({ ok: false })),
            fetch(`${API_BASE}/Media/property/${prop.id}/cover`).catch(() => ({ ok: false })),
            fetchPropertyDetails(prop)
          ]);

          const pricing = pricingRes.ok ? await pricingRes.json() : null;
          const coverMedia = mediaRes.ok ? await mediaRes.json() : null;
          const image = coverMedia?.url || "/assets/no-image.jpg";

          return {
            ...prop, pricing, media: coverMedia ? [coverMedia] : [], image,
            address_Line_2: detailsRes.address_Line_2,
            locationData: detailsRes.locationData,
            gMapsLocation: detailsRes.gMapsLocation,
            detailData: detailsRes.detailData,
            config: detailsRes.config,
            amenities: detailsRes.amenities,
            preferences: detailsRes.preferences
          };
        } catch { return prop; }
      }));
      if (enriched && enriched.length > 0) {
        setProperties(enriched);
        setFilteredProperties(enriched);
        fetchFilterOptions(enriched);
        cacheData(enriched);
      } else {
        setProperties(MOCK_PROPERTIES);
        setFilteredProperties(MOCK_PROPERTIES);
        fetchFilterOptions(MOCK_PROPERTIES);
        cacheData(MOCK_PROPERTIES);
      }
    } catch (e) {
      console.error(e);
      setProperties(MOCK_PROPERTIES);
      setFilteredProperties(MOCK_PROPERTIES);
      fetchFilterOptions(MOCK_PROPERTIES);
      cacheData(MOCK_PROPERTIES);
    } finally {
      setTimeout(() => setLoading(false), 1000); 
    }
  };

  const fetchFeaturedProperties = async () => {
    try {
      const res = await fetch(`${API_BASE}/Properties/featured`);
      if (!res.ok) return;
      const data = await res.json();
      const enriched = await enrichProperties(data);
      setFeaturedPropertiesFromApi(enriched || []);
    } catch (e) {
      console.error("Failed to fetch featured properties", e);
    }
  };

  const enrichProperties = async (props) => {
    if (!props || props.length === 0) return [];
    const enriched = await Promise.all(props.map(async (prop) => {
      try {
        const [pricingRes, mediaRes, detailsRes] = await Promise.all([
          fetch(`${API_BASE}/PropertyPricing/${prop.id}`).catch(() => ({ ok: false })),
          fetch(`${API_BASE}/Media/property/${prop.id}/cover`).catch(() => ({ ok: false })),
          fetchPropertyDetails(prop)
        ]);
        const pricing = pricingRes.ok ? await pricingRes.json() : null;
        const coverMedia = mediaRes.ok ? await mediaRes.json() : null;
        const image = coverMedia?.url || "/assets/no-image.jpg";
        return {
          ...prop, pricing, media: coverMedia ? [coverMedia] : [], image,
          address_Line_2: detailsRes.address_Line_2,
          locationData: detailsRes.locationData,
          gMapsLocation: detailsRes.gMapsLocation,
          detailData: detailsRes.detailData,
          config: detailsRes.config,
          amenities: detailsRes.amenities,
          preferences: detailsRes.preferences
        };
      } catch { return prop; }
    }));
    return enriched;
  };

  const cacheData = (propsToCache) => {
    let user = null;
    try {
      const raw = localStorage.getItem('currentUser');
      if (raw) user = JSON.parse(raw);
    } catch { /* empty */ }
    homePageCache.set({
      properties: propsToCache,
      currentUser: user,
    });
  };

  const fetchPropertyDetails = async (prop) => {
    const endpoints = { 1: 'HouseFlatDetails', 2: 'ShopDetails', 3: 'CommercialLandDetails', 4: 'PgDetails' };
    const endpoint = endpoints[prop.property_Type_Id];
    if (!endpoint) return { address_Line_2: "Area not available", locationData: null, gMapsLocation: null, detailData: null };

    try {
      const res = await fetch(`${API_BASE}/${endpoint}/${prop.id}`);
      if (res.ok) {
        const detail = await res.json();
        let addr = "Area not specified";
        let locationData = null;
        let gMapsLocation = null;
        if (detail.location_Id) {
          const locRes = await fetch(`${API_BASE}/Locations/${detail.location_Id}`);
          if (locRes.ok) {
            locationData = await locRes.json();
            addr = locationData.address_Line_2;
          }

          const gMapsRes = await fetch(`${API_BASE}/GMaps?locationId=${detail.location_Id}`).catch(() => ({ ok: false }));
          if (gMapsRes.ok) {
            const gMapsData = await gMapsRes.json();
            gMapsLocation = Array.isArray(gMapsData)
              ? gMapsData.find((gm) => Number(gm.locationId ?? gm.location_Id) === Number(detail.location_Id)) || null
              : gMapsData;
          }
        }
        const [amenitiesRes, preferencesRes] = await Promise.all([
          fetch(`${API_BASE}/PropertyAmenities/${prop.id}`).catch(() => ({ ok: false })),
          fetch(`${API_BASE}/PropertyPreferences/${prop.id}`).catch(() => ({ ok: false }))
        ]);

        const amenities = amenitiesRes.ok ? await amenitiesRes.json() : [];
        const preferences = preferencesRes.ok ? await preferencesRes.json() : [];

        return {
          address_Line_2: addr,
          locationData,
          gMapsLocation,
          detailData: detail,
          config: detail.config,
          amenities,
          preferences
        };
      }
    } catch { /* empty */ }
    return {
      address_Line_2: "Area not available",
      locationData: null,
      gMapsLocation: null,
      detailData: null,
      amenities: [],
      preferences: []
    };
  };

  // --- Filter Options Logic ---
  const getBhkBucketFromConfig = (configValue) => {
    const raw = String(configValue ?? "").trim().toUpperCase();
    if (!raw) return null;
    if (raw.includes("RK")) return "RK";

    const match = raw.match(/(\d+)/);
    if (!match) return null;

    const count = Number(match[1]);
    if (Number.isNaN(count)) return null;
    if (count === 3) return "3 BHK";
    if (count >= 4) return "3+ BHK";
    return `${count} BHK`;
  };

  const fetchFilterOptions = async () => {
    try {
      const [locRes, typeRes, rangeRes] = await Promise.all([
        fetch(`${API_BASE}/Locations`).catch(() => ({ ok: false })),
        fetch(`${API_BASE}/PropertyType`).catch(() => ({ ok: false })),
        fetch(`${API_BASE}/PropertyPricing/range`).catch(() => ({ ok: false }))
      ]);

      const locations = locRes.ok ? Array.from(new Set((await locRes.json()).map(l => l.address_Line_2?.trim()).filter(Boolean))) : [];
      const types = typeRes.ok ? (await typeRes.json()).map(t => {
        const map = { 'house_flat': 'Houses and Flats', 'shop': 'Shops', 'commercial_land': 'Commercial Land', 'pg': 'PGs' };
        return map[t.name] || t.name;
      }) : [];
      const priceRange = rangeRes.ok ? await rangeRes.json() : { min: 0, max: 10000000 };

      const bhkTypes = ['RK', '1 BHK', '2 BHK', '3 BHK', '3+ BHK'];

      const listingTypes = ["Rent", "Lease", "Sale"];
      const filterData = { locations, propertyTypes: types, listingTypes, bhkTypes, priceRange };
      setFilterOptions(filterData);
      setFilters(prev => ({ ...prev, priceRange }));
      homePageCache.set({ filterOptions: filterData });
    } catch (e) { console.error("Filter options error", e); }
  };

  const handleApplyFilters = (newFilters) => {
    setFilters(newFilters);
    const isDefault = 
        newFilters.locations.length === 0 && 
        newFilters.propertyTypes.length === 0 && 
        newFilters.listingTypes.length === 0 &&
        newFilters.bhkTypes.length === 0 &&
        !newFilters.negotiableOnly &&
        newFilters.priceRange.max === filterOptions.priceRange.max;
    
    setFiltersApplied(!isDefault);
    setShowFilterModal(false);
  };

  // --- 3. Wishlist Logic ---
  const refreshWishlist = useCallback(async () => {
    const userId = getUserId();
    if (!userId) return;
    try {
      const res = await fetch(`${API_BASE}/SavedItems`);
      if (!res.ok) return;
      const items = await res.json();
      const userItems = items.filter(i => i.user_Id === userId && i.property_Id);
      setWishlist(new Set(userItems.map(i => i.property_Id)));
    } catch (err) { console.error(err); }
  }, [currentUser]);

  useEffect(() => {
    refreshWishlist();
  }, [refreshWishlist]);

  useEffect(() => {
    if (!currentUser) return;
    const handleFocus = () => refreshWishlist();
    const handleVisibility = () => {
      if (document.visibilityState === "visible") refreshWishlist();
    };
    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleVisibility);
    const intervalId = setInterval(refreshWishlist, 30000);
    return () => {
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleVisibility);
      clearInterval(intervalId);
    };
  }, [currentUser, refreshWishlist]);

  const toggleWishlist = async (propertyId) => {
    if (!requireLogin()) return;
    const userId = getUserId();
    const isSaved = wishlist.has(propertyId);
    try {
      if (!isSaved) {
        const res = await fetch(`${API_BASE}/SavedItems`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ user_Id: userId, property_Id: propertyId })
        });
        if (res.ok || res.status === 409) setWishlist(prev => new Set(prev).add(propertyId));
      } else {
        await fetch(`${API_BASE}/SavedItems/byUserProperty/${userId}/${propertyId}`, { method: 'DELETE' });
        setWishlist(prev => { const next = new Set(prev); next.delete(propertyId); return next; });
      }
    } catch (e) { console.error("Wishlist error", e); }
  };

  // --- 4. Filtering Engine ---
  const handleTabChange = (tab) => {
    if ((tab === "wishlist" || tab === "notifications") && !requireLogin()) return;
    const nextPath = getPathForTab(tab);
    if (normalizePathname(location.pathname) !== normalizePathname(nextPath)) {
      navigate(nextPath);
      return;
    }
    setActiveTab(tab);
  };

  const handleFilterClick = () => {
    setShowFilterModal(true);
  };

  useEffect(() => {
    let result = properties;
    if (activeTab === "wishlist") {
      result = result.filter((p) => wishlist.has(p.id));
    } else {
      if (searchQuery) {
        const q = normalizeText(searchQuery);
        result = result.filter(p => {
          const searchable = [
            getTitle(p),
            getPropertyType(p),
            getAddress(p),
            p.locationData?.city,
            ...(p.amenities || []).map((a) => a.amenityName ?? a.AmenityName),
            ...(p.preferences || []).map((pref) => pref.preferenceName ?? pref.PreferenceName),
          ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();
          return searchable.includes(q);
        });
      }
      if (selectedFilter !== "All") {
        const typeMap = { "House": 1, "Shop": 2, "Commercial Land": 3, "PG": 4 };
        const targetType = typeMap[selectedFilter];
        result = result.filter(p => Number(p.property_Type_Id) === targetType);
      }
      if (filtersApplied) {
        if (filters.locations.length > 0) result = result.filter(p => filters.locations.some(l => p.address_Line_2?.includes(l)));
        if (filters.propertyTypes.length > 0) {
          const map = { 'Houses and Flats': 1, 'Shops': 2, 'Commercial Land': 3, 'PGs': 4 };
          result = result.filter(p => filters.propertyTypes.some(t => map[t] === Number(p.property_Type_Id)));
        }
        if (filters.listingTypes.length > 0) {
          const selectedListingTypes = new Set(
            filters.listingTypes.map((t) => normalizeListingTypeLabel(t)).filter(Boolean)
          );
          result = result.filter((p) => selectedListingTypes.has(getListingTypeLabelFromProp(p)));
        }
        if (filters.bhkTypes.length > 0) {
          result = result.filter(p => {
            const conf = p.config || p.detailData?.config;
            const bucket = getBhkBucketFromConfig(conf);
            return bucket && filters.bhkTypes.includes(bucket);
          });
        }
        if (filters.negotiableOnly) {
          result = result.filter((p) => isPropertyNegotiable(p));
        }
        result = result.filter(p => {
          const price = getFilterPriceForProperty(p);
          return price >= filters.priceRange.min && price <= filters.priceRange.max;
        });
      }
    }
    if (routeContext.listingType) {
      result = result.filter((p) => getListingTypeLabelFromProp(p) === routeContext.listingType);
    }
    if (routeContext.area) {
      const routeArea = normalizeText(routeContext.area);
      result = result.filter((p) => normalizeText(p.address_Line_2).includes(routeArea));
    }
    if (routeContext.city) {
      const routeCity = normalizeText(routeContext.city);
      result = result.filter((p) => normalizeText(p.locationData?.city).includes(routeCity));
    }
    if (routeContext.feature) {
      const routeFeature = normalizeText(routeContext.feature);
      result = result.filter((p) => {
        const featureText = [
          ...(p.amenities || []).map((a) => a.amenityName ?? a.AmenityName),
          ...(p.preferences || []).map((pref) => pref.preferenceName ?? pref.PreferenceName),
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        return featureText.includes(routeFeature);
      });
    }
    if (selectedCity !== "All Cities") {
      const city = selectedCity.toLowerCase();
      result = result.filter(p => {
        const loc = p.locationData || {};
        const propCity = (loc.city || loc.City || p.city || p.City || "").toLowerCase();
        return propCity.includes(city);
      });
    }
    setFilteredProperties(result);
  }, [properties, activeTab, wishlist, searchQuery, selectedFilter, filters, filtersApplied, routeContext, selectedCity]);

  // --- 5. Helpers ---
  const getPropertyType = (prop) => ({ 1: "House", 2: "Shop", 3: "Commercial Land", 4: "PG" }[prop.property_Type_Id] || "Property");
  const getListingType = (prop) => getListingTypeLabelFromProp(prop);
  const getTitle = (prop) => {
    if (prop.detailData?.Title) return prop.detailData.Title;
    if (prop.title && prop.title !== "Untitled") return prop.title;
    const type = getPropertyType(prop);
    const listing = getListingType(prop);
    if (prop.detailData) {
      if (prop.property_Type_Id === 1 && prop.detailData.config) return `${prop.detailData.config}BHK ${type} for ${listing}`;
      if (prop.property_Type_Id === 2 && prop.detailData.built_Up_Area) return `${prop.detailData.built_Up_Area} sqft ${type} for ${listing}`;
      if (prop.property_Type_Id === 3 && prop.detailData.area) return `${prop.detailData.area} sqft ${type} for ${listing}`;
      if (prop.property_Type_Id === 4 && prop.detailData.type) return `${prop.detailData.type} PG for ${listing}`;
    }
    return `${type} for ${listing}`;
  };
  const getPriceText = (prop) => {
    const pricingObj = Array.isArray(prop.pricing) ? prop.pricing[0] : prop.pricing;
    if (!pricingObj) return { mainPrice: "N/A", deposit: "" };
    const listing = getListingType(prop).toLowerCase();

    if (listing === "rent" || listing === "pg") {
      const rent = pickNumericField(pricingObj, "rent", "Rent");
      const deposit = pickNumericField(pricingObj, "deposit", "Deposit");
      return {
        mainPrice: `${formatPriceIndian(rent)}/m`,
        deposit: deposit > 0 ? `Dep: ${formatPriceIndian(deposit)}` : ""
      };
    }

    if (listing === "lease") {
      const leaseAmount = pickNumericField(pricingObj, "lease_Amount", "Lease_Amount", "leaseAmount", "LeaseAmount", "amount", "Amount");
      const leaseDuration = pickNumericField(pricingObj, "lease_Duration", "Lease_Duration", "leaseDuration", "LeaseDuration");
      return {
        mainPrice: formatPriceIndian(leaseAmount),
        deposit: leaseDuration > 0 ? `Duration: ${leaseDuration} months` : ""
      };
    }

    const salePrice = pickNumericField(pricingObj, "sale_Price", "Sale_Price", "salePrice", "SalePrice", "amount", "Amount");
    return { mainPrice: formatPriceIndian(salePrice), deposit: "" };
  };
  const getAddress = (prop) => prop.address_Line_2 || "Location not specified";
  const getMapCoordinates = (prop) => {
    const source = prop?.gMapsLocation || prop?.locationData || {};
    const lat = Number(
      source.latitude ??
      source.Latitude ??
      source.lat ??
      source.Lat
    );
    const lng = Number(
      source.longitude ??
      source.Longitude ??
      source.lng ??
      source.Lng
    );

    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      return { lat, lng };
    }

    return null;
  };
  const getFallbackMapCoordinates = (prop, index = 0) => {
    const idSeed = Number(prop?.id) || index + 1;
    const angle = ((idSeed * 137.508) % 360) * (Math.PI / 180);
    const radius = 0.006 + ((idSeed % 7) * 0.003);

    return {
      lat: userMapCenter.lat + Math.cos(angle) * radius,
      lng: userMapCenter.lng + Math.sin(angle) * radius,
    };
  };
  const getAreaGroups = (props) => {
    const map = new Map();
    props.forEach((prop) => {
      const area = prop.address_Line_2?.trim();
      if (!area) return;
      if (!map.has(area)) map.set(area, []);
      map.get(area).push(prop);
    });
    return map;
  };

  const getAvailabilityText = (prop) => {
    const raw = prop.detailData?.available_From;
    if (!raw) return "Availability: N/A";
    const date = new Date(raw);
    if (Number.isNaN(date.getTime())) return "Availability: N/A";
    return `Available: ${date.toLocaleDateString('en-IN')}`;
  };

  const formatValue = (value, suffix = "") => {
    if (value === null || value === undefined || value === "") return null;
    return `${value}${suffix}`;
  };

  const getGuestDetails = (prop) => {
    const d = prop.detailData || {};
    const details = [];
    if (prop.property_Type_Id === 1) {
      const config = d.config || prop.config;
      if (config) details.push(`BHK: ${config}`);
      const beds = formatValue(d.bedrooms);
      const baths = formatValue(d.bathrooms);
      if (beds || baths) details.push(`Bed/Bath: ${beds || "-"} / ${baths || "-"}`);
      const area = formatValue(d.built_Up_Area, " sqft");
      if (area) details.push(`Built-up: ${area}`);
      const facing = formatValue(d.facing);
      if (facing) details.push(`Facing: ${facing}`);
      const furnishing = formatValue(d.furnishing);
      if (furnishing) details.push(`Furnishing: ${furnishing}`);
    } else if (prop.property_Type_Id === 2) {
      const area = formatValue(d.built_Up_Area, " sqft");
      if (area) details.push(`Built-up: ${area}`);
      const baths = formatValue(d.bathrooms);
      if (baths) details.push(`Bathrooms: ${baths}`);
      const floor = formatValue(d.floor);
      if (floor) details.push(`Floor: ${floor}`);
      const facing = formatValue(d.facing);
      if (facing) details.push(`Facing: ${facing}`);
    } else if (prop.property_Type_Id === 3) {
      const area = formatValue(d.area, " sqft");
      if (area) details.push(`Area: ${area}`);
      const length = formatValue(d.length, " ft");
      const width = formatValue(d.width, " ft");
      if (length || width) details.push(`Size: ${length || "-"} x ${width || "-"}`);
      const facing = formatValue(d.facing);
      if (facing) details.push(`Facing: ${facing}`);
      if (d.electricity !== undefined && d.electricity !== null) {
        details.push(`Electricity: ${d.electricity ? "Yes" : "No"}`);
      }
    } else if (prop.property_Type_Id === 4) {
      const type = formatValue(d.type);
      if (type) details.push(`Type: ${type}`);
      const sharing = formatValue(d.sharing_Types);
      if (sharing) details.push(`Sharing: ${sharing}`);
      const washroom = formatValue(d.washroom_Type);
      if (washroom) details.push(`Washroom: ${washroom}`);
      if (d.food_Included !== undefined && d.food_Included !== null) {
        details.push(`Food: ${d.food_Included ? "Included" : "No"}`);
      }
    }
    if (details.length === 0) {
      details.push("More details available after login.");
    }
    return details.slice(0, 4);
  };

  const handlePropertyCardClick = (prop) => {
    if (currentUser) {
      navigate(`/property/${prop.id}`);
      return;
    }
    setFlippedCardId(prev => (prev === prop.id ? null : prop.id));
  };

  const handleGuestViewMore = (e) => {
    e.stopPropagation();
    setShowLoginPrompt(true);
  };

  const handleProtectedNav = (propId) => {
    if (currentUser) {
      navigate(`/property/${propId}`);
    } else {
      setShowLoginPrompt(true);
    }
  };

  const isSectionExpanded = (key) => expandedSections.has(key);
  const toggleSectionExpanded = (key) => {
    setExpandedSections(prev => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };
  const getSizeClass = (count) => {
    if (count <= 4) return "cards-large";
    if (count <= 8) return "cards-medium";
    return "cards-small";
  };
  const updateRowEnds = useCallback((key, el) => {
    if (!el) return;
    const hasOverflow = el.scrollWidth > el.clientWidth + 2;
    const start = !hasOverflow || el.scrollLeft <= 2;
    const end = !hasOverflow || el.scrollLeft + el.clientWidth >= el.scrollWidth - 2;
    setRowEnds(prev => {
      const cur = prev[key];
      if (cur && cur.start === start && cur.end === end && cur.hasOverflow === hasOverflow) return prev;
      return { ...prev, [key]: { start, end, hasOverflow } };
    });
  }, []);

  const setRowEl = useCallback((key, el) => {
    const existing = rowListenerRefs.current.get(key);
    if (existing?.el && existing.onScroll) {
      existing.el.removeEventListener('scroll', existing.onScroll);
    }

    if (!el) {
      rowListenerRefs.current.delete(key);
      delete sectionRowRefs.current[key];
      return;
    }

    sectionRowRefs.current[key] = el;
    const onScroll = () => updateRowEnds(key, el);
    el.addEventListener('scroll', onScroll, { passive: true });
    rowListenerRefs.current.set(key, { el, onScroll });
    updateRowEnds(key, el);
  }, [updateRowEnds]);

  const getRowRef = useCallback((key) => {
    const existing = rowRefCallbacks.current.get(key);
    if (existing) return existing;
    const cb = (el) => setRowEl(key, el);
    rowRefCallbacks.current.set(key, cb);
    return cb;
  }, [setRowEl]);

  useEffect(() => {
    const onResize = () => {
      rowListenerRefs.current.forEach(({ el }, key) => updateRowEnds(key, el));
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [updateRowEnds]);

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      rowListenerRefs.current.forEach(({ el }, key) => updateRowEnds(key, el));
    });
    return () => cancelAnimationFrame(raf);
  }, [filteredProperties, expandedSections, updateRowEnds]);

  const mapProperties = useMemo(
    () => filteredProperties.map((prop, index) => {
      const exactCoords = getMapCoordinates(prop);
      return {
        prop,
        coords: exactCoords || getFallbackMapCoordinates(prop, index),
        isApproximate: !exactCoords,
      };
    }),
    [filteredProperties, userMapCenter]
  );

  useEffect(() => {
    if (!isMobileView || activeTab !== "explore" || mobileExploreView !== "map") return;

    let cancelled = false;
    setMapError("");
    loadGoogleMaps()
      .then(() => {
        if (cancelled) return;
        setIsMapReady(true);
      })
      .catch(() => {
        if (cancelled) return;
        setMapError("Map could not load right now.");
      });

    return () => {
      cancelled = true;
    };
  }, [activeTab, isMobileView, mobileExploreView]);

  useEffect(() => {
    if (!isMobileView || activeTab !== "explore" || mobileExploreView !== "map") return;
    if (!navigator.geolocation) return;

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setUserMapCenter({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
        setHasUserMapLocation(true);
      },
      () => {
        setUserMapCenter(DEFAULT_MAP_CENTER);
        setHasUserMapLocation(false);
      },
      { enableHighAccuracy: false, maximumAge: 300000, timeout: 5000 }
    );
  }, [activeTab, isMobileView, mobileExploreView]);

  useEffect(() => {
    if (!isMapReady || !mapCanvasRef.current || mobileExploreView !== "map" || !window.google?.maps) return;

    if (!exploreMapRef.current) {
      exploreMapRef.current = new window.google.maps.Map(mapCanvasRef.current, {
        center: userMapCenter,
        zoom: 11,
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: false,
        clickableIcons: false,
      });
      infoWindowRef.current = new window.google.maps.InfoWindow();
    }

    const map = exploreMapRef.current;
    mapMarkersRef.current.forEach((marker) => marker.setMap(null));
    mapMarkersRef.current = [];

    const bounds = new window.google.maps.LatLngBounds();

    if (hasUserMapLocation) {
      const userMarker = new window.google.maps.Marker({
        map,
        position: userMapCenter,
        title: "Your location",
        icon: {
          path: window.google.maps.SymbolPath.CIRCLE,
          scale: 8,
          fillColor: "#2563eb",
          fillOpacity: 1,
          strokeColor: "#ffffff",
          strokeWeight: 3,
        },
        zIndex: 10,
      });
      mapMarkersRef.current.push(userMarker);
      bounds.extend(userMapCenter);
    }

    mapProperties.forEach(({ prop, coords, isApproximate }) => {
      const marker = new window.google.maps.Marker({
        map,
        position: coords,
        title: getTitle(prop),
        animation: window.google.maps.Animation.DROP,
        icon: {
          path: window.google.maps.SymbolPath.CIRCLE,
          scale: 9,
          fillColor: isApproximate ? "#F76A25" : "#16a34a",
          fillOpacity: 0.95,
          strokeColor: "#ffffff",
          strokeWeight: 3,
        },
      });

      const openMarkerInfo = () => {
        const price = getPriceText(prop);
        const content = document.createElement("div");
        content.className = "map-info-card";
        const title = document.createElement("strong");
        title.textContent = getTitle(prop);
        const priceText = document.createElement("span");
        priceText.textContent = price.mainPrice;
        const address = document.createElement("small");
        address.textContent = getAddress(prop);
        const note = document.createElement("small");
        note.textContent = isApproximate ? "Approx. nearby preview" : "Exact map pin";
        note.className = "map-info-note";
        content.append(title, priceText, address, note);
        infoWindowRef.current?.setContent(content);
        infoWindowRef.current?.open({ anchor: marker, map });
      };

      marker.addListener("mouseover", openMarkerInfo);
      marker.addListener("mouseout", () => infoWindowRef.current?.close());

      marker.addListener("click", () => {
        navigate(`/property/${prop.id}`);
      });

      mapMarkersRef.current.push(marker);
      bounds.extend(coords);
    });

    if (mapProperties.length === 1) {
      map.setCenter(mapProperties[0].coords);
      map.setZoom(15);
    } else if (mapProperties.length > 1) {
      map.fitBounds(bounds, 56);
    } else {
      map.setCenter(userMapCenter);
      map.setZoom(hasUserMapLocation ? 13 : 11);
    }
  }, [getAddress, getPriceText, getTitle, hasUserMapLocation, isMapReady, mapProperties, mobileExploreView, navigate, userMapCenter]);

  // Horizontal rows use native swipe scrolling (see Home.css).
  const renderPropertyCard = (prop) => {
    const price = getPriceText(prop);
    const isWishlisted = wishlist.has(prop.id);
    const isNegotiable = isPropertyNegotiable(prop);
    return (
      <div
        className={`property-card ${!currentUser && flippedCardId === prop.id ? "flipped" : ""}`}
        key={prop.id}
        role="button"
        tabIndex={0}
        aria-label={getTitle(prop)}
        onClick={() => handlePropertyCardClick(prop)}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handlePropertyCardClick(prop); } }}
      >
        <div className="property-card-inner">
          <div className="property-card-front">
            <div className="image-wrapper">
              <img src={prop.image} alt={getTitle(prop)} className="property-img" onError={(e) => e.target.src = "/assets/no-image.jpg"} />
              {isNegotiable && <span className="negotiable-pill">Negotiable</span>}
              <button
                type="button"
                className={`wishlist-btn ${isWishlisted ? 'wishlisted' : ''}`}
                onClick={(e) => { e.stopPropagation(); toggleWishlist(prop.id); }}
                aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
                aria-pressed={isWishlisted}
              >
                {isWishlisted ? '♥' : '♡'}
              </button>
            </div>
            <div className="propertyinfo">
              <div className="property-card-main-row">
                <h3 className="propertytitle">{getTitle(prop)}</h3>
                <p className="mainprice">{price.mainPrice}</p>
              </div>
              <div className="property-card-sub-row">
                <p className="propertylocation">{getAddress(prop)}</p>
                {price.deposit && <p className="deposit-text">{price.deposit}</p>}
              </div>
            </div>
          </div>
          <div className="property-card-back">
            <div className="propertyinfo">
              <h3 className="propertytitle">Property Details</h3>
              <p className="propertylocation">{getAddress(prop)}</p>
              <div className="guest-info-strip">
                <span className="guest-chip">{getListingType(prop)}</span>
                <span className="guest-chip">{price.mainPrice}</span>
                {price.deposit && <span className="guest-chip">{price.deposit}</span>}
                {isNegotiable && <span className="guest-chip negotiable">Negotiable</span>}
                <span className="guest-chip">{getAvailabilityText(prop)}</span>
              </div>
              <ul className="guest-details">
                {getGuestDetails(prop).map((line, i) => (
                  <li key={i}>{line}</li>
                ))}
              </ul>
              <div className="guest-actions">
                <button className="guest-view-more" onClick={handleGuestViewMore}>View More</button>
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
  };

  const formatPriceVerified = (prop) => {
    const pricingObj = Array.isArray(prop.pricing) ? prop.pricing[0] : prop.pricing;
    if (!pricingObj) return "₹ Call Price";
    
    const listing = getListingTypeLabelFromProp(prop).toLowerCase();
    let value = 0;
    if (listing === "rent" || listing === "pg") {
      value = pickNumericField(pricingObj, "rent", "Rent");
      if (value >= 10000000) return `₹${(value / 10000000).toFixed(1)} Cr`;
      if (value >= 100000) return `₹${(value / 100000).toFixed(0)} L`;
      return `${formatPriceIndian(value)}/mo`;
    }
    if (listing === "lease") {
      value = pickNumericField(pricingObj, "lease_Amount", "Lease_Amount", "leaseAmount");
      if (value >= 10000000) return `₹${(value / 10000000).toFixed(1)} Cr`;
      if (value >= 100000) return `₹${(value / 100000).toFixed(0)} L`;
      return formatPriceIndian(value);
    }
    // Sale
    value = pickNumericField(pricingObj, "sale_Price", "Sale_Price", "salePrice");
    if (value >= 10000000) return `₹${(value / 10000000).toFixed(1)} Cr`;
    if (value >= 100000) return `₹${(value / 100000).toFixed(0)} L`;
    return formatPriceIndian(value);
  };

  const renderVerifiedFeaturedCard = (prop) => {
    const price = getPriceText(prop);
    const title = getTitle(prop);
    const address = getAddress(prop);
    const listingType = getListingType(prop);
    const badgeLabel = listingType === "Rent" ? "FOR RENT" : listingType === "Sale" ? "FOR SALE" : "FEATURED";
    const config = prop.detailData?.config || "";
    const baths = prop.detailData?.bathrooms || 0;
    const area = prop.detailData?.built_Up_Area || prop.detailData?.area || 0;

    return (
      <article
        className="featured-card"
        key={`verified-featured-${prop.id}`}
        onClick={() => handleProtectedNav(prop.id)}
      >
        <div className="featured-card-image-wrapper">
          <img src={prop.image} alt={title} className="featured-card-img" onError={(e) => e.target.src = "/assets/no-image.jpg"} />
          <div className="featured-card-badge">{badgeLabel}</div>
        </div>

        <div className="featured-card-body">
          <div className="featured-card-header">
            <div className="featured-card-title">{title}</div>
            <div className="featured-card-price">{price.mainPrice}</div>
          </div>
          <div className="featured-card-address">
            <i className="fa fa-map-marker-alt"></i> {address}
          </div>
          <div className="featured-card-divider"></div>
          <div className="featured-card-features">
            <div className="featured-card-feature">
              <i className="fa fa-bed"></i>
              <span>{prop.detailData?.bedrooms ? `${prop.detailData.bedrooms} Beds` : config}</span>
            </div>
            <div className="featured-card-feature-divider"></div>
            <div className="featured-card-feature">
              <i className="fa fa-bath"></i>
              <span>{baths} Baths</span>
            </div>
            <div className="featured-card-feature-divider"></div>
            <div className="featured-card-feature">
              <i className="fa fa-vector-square"></i>
              <span>{area} sqft</span>
            </div>
          </div>
        </div>
      </article>
    );
  };

  const renderRecentlyViewedCard = (prop) => {
    const price = getPriceText(prop);
    return (
      <button
        type="button"
        className="recent-view-card"
        key={`recent-view-${prop.id}`}
        onClick={() => handlePropertyCardClick(prop)}
      >
        <img
          src={prop.image || "/assets/no-image.jpg"}
          alt={getTitle(prop)}
          className="recent-view-img"
          onError={(e) => { e.target.src = "/assets/no-image.jpg"; }}
        />
        <span className="recent-view-info">
          <span className="recent-view-title">{getTitle(prop)}</span>
          <span className="recent-view-meta">
            <span>{price.mainPrice}</span>
            <span>{getAddress(prop)}</span>
          </span>
        </span>
      </button>
    );
  };

  const renderExploreMapView = () => (
    <section className="mobile-map-view" aria-label="Property map view">
      <div className="mobile-map-shell">
        <div ref={mapCanvasRef} className="mobile-map-canvas" />
        {!isMapReady && !mapError && (
          <div className="mobile-map-state">Loading map...</div>
        )}
        {mapError && (
          <div className="mobile-map-state">{mapError}</div>
        )}
        {isMapReady && mapProperties.length === 0 && (
          <div className="mobile-map-state">No mapped properties found for this search.</div>
        )}
      </div>

      {mapProperties.length > 0 && (
        <div className="mobile-map-results" aria-label="Mapped properties">
          {mapProperties.slice(0, 10).map(({ prop }) => renderRecentlyViewedCard(prop))}
        </div>
      )}
    </section>
  );

  const renderScrollableRow = (key, items, sizeClass) => {
    const expanded = isSectionExpanded(key);

    return (
      <>
        <div className={`section-row-shell ${expanded ? "expanded" : ""}`}>

          <div
            className={`section-grid ${expanded ? "masonry" : "grid-wrapped"} ${sizeClass}`}
            ref={!expanded ? getRowRef(key) : null}
          >
            {(expanded ? items : items.slice(0, 8)).map(renderPropertyCard)}
          </div>

          {!expanded && items.length > 8 && (
            <div className="view-more-container">
              <button className="view-more-btn" onClick={() => toggleSectionExpanded(key)}>
                View More
              </button>
            </div>
          )}

          {expanded && (
            <div className="view-more-container">
              <button className="view-more-btn secondary" onClick={() => toggleSectionExpanded(key)}>
                Show Less
              </button>
            </div>
          )}

        </div>

      </>
    );
  };

  const recentlyViewedProperties = useMemo(() => {
    if (recentlyViewedIds.length === 0 || filteredProperties.length === 0) return [];
    const byId = new Map(filteredProperties.map((prop) => [Number(prop.id), prop]));
    return recentlyViewedIds
      .map((propertyId) => byId.get(Number(propertyId)))
      .filter(Boolean)
      .slice(0, isMobileView ? 6 : 8);
  }, [isMobileView, filteredProperties, recentlyViewedIds]);

  const featuredProperties = useMemo(() => {
    if (featuredPropertiesFromApi.length > 0) return featuredPropertiesFromApi.slice(0, 3);
    return filteredProperties.slice(0, 3);
  }, [featuredPropertiesFromApi, filteredProperties]);

  const displayedFeaturedListings = useMemo(() => {
    let list = featuredPropertiesFromApi.length > 0 ? featuredPropertiesFromApi : filteredProperties;
    if (featuredCategory === "Residential") {
      list = list.filter(p => p.property_Type_Id === 1 || p.property_Type_Id === 4);
    } else if (featuredCategory === "Commercial") {
      list = list.filter(p => p.property_Type_Id === 2 || p.property_Type_Id === 3);
    }
    return list.slice(0, 3);
  }, [featuredPropertiesFromApi, filteredProperties, featuredCategory]);

  const isFiltering = !!searchQuery || selectedFilter !== "All" || filtersApplied;
  const minGroupCount = isFiltering ? 1 : MIN_GROUP_COUNT;

  const areaSections = useMemo(() => {
    const map = getAreaGroups(filteredProperties);
    return Array.from(map.entries())
      .sort((a, b) => b[1].length - a[1].length)
      .slice(0, AREA_GROUP_LIMIT);
  }, [filteredProperties]);

  const scrollToSearch = () => {
    const searchEl = document.querySelector('.hero-search-wrapper') || document.querySelector('.hero-section');
    if (searchEl) {
      searchEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else {
      const scrollEl = document.querySelector('.layout-scroll');
      if (scrollEl) {
        scrollEl.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
  };

  // --- Hero slideshow ---
  const slides = [
    {
      image: heroBg,
      title: "The Key is Closer Than You Think",
      subtitle: "Find agents, residences, and properties around you with luxury",
      component: <SearchBar />,
    },
    {
      image: kalpavrukshalogo,
      title: "Own Your Piece of Nature at Kalpavruksha",
      subtitle: "Premium residential project — explore your dream home",
      component: <SearchBar />,
    },
  ];

  const [currentSlide, setCurrentSlide] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 3000);
    return () => clearInterval(id);
  }, []);

  // --- RENDER ---
  return (
    <HomeMasterLayout
      searchQuery={searchQuery}
      setSearchQuery={setSearchQuery}
      onFilterClick={handleFilterClick}
      isFilterApplied={filtersApplied}
      activeTab={activeTab}
      onTabChange={handleTabChange}
      wishlistCount={wishlist.size}
      notificationCount={notificationCount} // <--- PASS COUNT PROP
      currentUser={currentUser}
    >
      {/* Category Filter Buttons (Specific to Home/Explore) */}
      {/* Category Filter Icons (Mobile Style) */}
      {activeTab === "wishlist" && (
        <div className="category-nav">
          {[
            { id: "All", label: "All", icon: "fa-border-all" },
            { id: "House", label: "Houses", icon: "fa-home" },
            { id: "Shop", label: "Shops", icon: "fa-store" },
            { id: "PG", label: "PGs", icon: "fa-bed" },
            { id: "Commercial Land", label: "Commercial", icon: "fa-briefcase" },
          ].map((cat) => (
            <button 
              key={cat.id} 
              className={`category-item ${selectedFilter === cat.id ? "active" : ""}`} 
              onClick={() => setSelectedFilter(cat.id)}
            >
              <div className="category-icon">
                <i className={`fa ${cat.icon}`}></i>
              </div>
              <span className="category-label">{cat.label}</span>
            </button>
          ))}
        </div>
      )}

      {/* Mobile view toggle removed per request — map feature temporarily hidden on mobile */}

      {/* Main Content Area */}
      <main className={`main-content ${activeTab === "explore" ? "explore-mode" : ""}`}>
        {/* Tab 1: Explore */}
        {activeTab === "explore" && (
          <div className="groups-vertical-container">
            {/* HERO SECTION */}
            <div className="hero-section">
              {slides.map((slide, i) => (
                <div
                  key={i}
                  className={`hero-bg-layer${i === currentSlide ? " active" : ""}`}
                  style={{ backgroundImage: `url(${slide.image})` }}
                />
              ))}
              <div className="hero-background-overlay" />
              <div className="hero-content-wrapper">
                <h1 className="hero-title">{slides[currentSlide].title}</h1>
                <p className="hero-subtitle">{slides[currentSlide].subtitle}</p>
                {slides[currentSlide].component}
              </div>
              {currentSlide === 1 && (
                <a className="hero-cta-btn" href="/projects/kalpavruksha/kalpavruksha.html" target="_blank" rel="noopener noreferrer">
                  Explore Project
                </a>
              )}
            </div>

            <div className="explore-content-inner">
              {/* ACTION CARDS ROW */}
              <div className="action-cards-shell">
                <div className="action-cards-grid">
                  <div className="action-card" role="group" aria-label="Buy properties" onClick={() => {
                    const loc = selectedCity !== "All Cities" ? selectedCity : "";
                    navigate(`/search-results?listing=Sale&q=${encodeURIComponent(loc)}`);
                  }}>
                    <svg className="action-card-icon" viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
                      <polyline points="9 22 9 12 15 12 15 22"></polyline>
                    </svg>
                    <h3 className="action-card-title">Buy</h3>
                    <p className="action-card-subtitle">{buyCount.toLocaleString()} listings</p>
                  </div>

                  <div className="action-card" role="group" aria-label="Rent properties" onClick={() => {
                    const loc = selectedCity !== "All Cities" ? selectedCity : "";
                    navigate(`/search-results?listing=Rent&q=${encodeURIComponent(loc)}`);
                  }}>
                    <svg className="action-card-icon" viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"></path>
                    </svg>
                    <h3 className="action-card-title">Rent</h3>
                    <p className="action-card-subtitle">{rentCount.toLocaleString()} listings</p>
                  </div>

                  <div className="action-card" role="group" aria-label="Lease commercial spaces" onClick={() => {
                    const loc = selectedCity !== "All Cities" ? selectedCity : "";
                    navigate(`/search-results?listing=Lease&q=${encodeURIComponent(loc)}`);
                  }}>
                    <svg className="action-card-icon" viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="2" y="2" width="20" height="20" rx="2" ry="2"></rect>
                      <path d="M7 22V4h10v18"></path>
                      <path d="M12 7h.01"></path>
                      <path d="M12 11h.01"></path>
                      <path d="M12 15h.01"></path>
                      <path d="M17 11h.01"></path>
                      <path d="M17 15h.01"></path>
                    </svg>
                    <h3 className="action-card-title">Lease</h3>
                    <p className="action-card-subtitle">{leaseCount.toLocaleString()} listings</p>
                  </div>

                  <div className="action-card" role="group" aria-label="Invest" onClick={() => setLaunchPopupFeature("Invest")}>
                    <svg className="action-card-icon" viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"></polyline>
                      <polyline points="17 6 23 6 23 12"></polyline>
                    </svg>
                    <h3 className="action-card-title">Invest</h3>
                    <p className="action-card-subtitle">Grow wealth</p>
                  </div>
                </div>
              </div>

              <div className="home-services-section">
                <h2 className="home-services-heading">Our Services</h2>
                <div className="home-services-grid">
                  <div className="home-service-card card-properties" onClick={() => {
                    const loc = selectedCity !== "All Cities" ? selectedCity : "";
                    navigate(`/search-results?q=${encodeURIComponent(loc)}`);
                  }}>
                    <div className="home-service-image"></div>
                    <div className="home-service-overlay"></div>
                    <div className="home-service-content">
                      <div className="home-service-icon-box">
                        <svg className="home-service-icon" viewBox="0 0 24 24" aria-hidden="true">
                          <path d="M3 21V9l9-6 9 6v12"></path>
                          <path d="M9 21V12h6v9"></path>
                        </svg>
                      </div>
                      <span className="home-service-title">Properties</span>
                      <span className="home-service-tagline">Find your dream home</span>
                    </div>
                  </div>

                  <div className="home-service-card card-documentation" onClick={() => setLaunchPopupFeature("Documentation")}>
                    <div className="home-service-image"></div>
                    <div className="home-service-overlay"></div>
                    <div className="home-service-content">
                      <div className="home-service-icon-box">
                        <svg className="home-service-icon" viewBox="0 0 24 24" aria-hidden="true">
                          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                          <polyline points="14 2 14 8 20 8"></polyline>
                          <line x1="8" y1="13" x2="16" y2="13"></line>
                          <line x1="8" y1="17" x2="12" y2="17"></line>
                        </svg>
                      </div>
                      <span className="home-service-title">Documentation</span>
                      <span className="home-service-tagline">Hassle-free paperwork</span>
                    </div>
                  </div>

                  <div className="home-service-card card-other" onClick={() => setLaunchPopupFeature("Other Services")}>
                    <div className="home-service-image"></div>
                    <div className="home-service-overlay"></div>
                    <div className="home-service-content">
                      <div className="home-service-icon-box">
                        <svg className="home-service-icon" viewBox="0 0 24 24" aria-hidden="true">
                          <rect x="4" y="4" width="6" height="6" rx="1"></rect>
                          <rect x="14" y="4" width="6" height="6" rx="1"></rect>
                          <rect x="14" y="14" width="6" height="6" rx="1"></rect>
                          <rect x="4" y="14" width="6" height="6" rx="1"></rect>
                        </svg>
                      </div>
                      <span className="home-service-title">Other services</span>
                      <span className="home-service-tagline">More solutions await</span>
                    </div>
                  </div>

                  <div className="home-service-card home-service-card-dashed card-post" onClick={() => navigate("/post-property")}>
                    <div className="home-service-image"></div>
                    <div className="home-service-overlay"></div>
                    <div className="home-service-content">
                      <div className="home-service-icon-box">
                        <svg className="home-service-icon" viewBox="0 0 24 24" aria-hidden="true">
                          <line x1="12" y1="5" x2="12" y2="19"></line>
                          <line x1="5" y1="12" x2="19" y2="12"></line>
                        </svg>
                      </div>
                      <span className="home-service-title">Post property</span>
                      <span className="home-service-tagline">List with ease</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="property-sections">
                {loading ? (
              <ManeLoader />
            ) : (
              isMobileView && mobileExploreView === "map" ? renderExploreMapView() :
              filteredProperties.length === 0 ? <div className="no-properties">No properties found.</div> : (
                <>
                  {recentlyViewedProperties.length > 0 && (
                    <section className="property-section recently-viewed-section" aria-label="Recently viewed homes">
                      <div className="section-header">
                        <h2 className="section-title">Recently Viewed</h2>
                        <span className="section-meta">Pick up where you left off</span>
                      </div>
                      <div className="recent-view-row">
                        {recentlyViewedProperties.map(renderRecentlyViewedCard)}
                      </div>
                    </section>
                  )}

                  {isFiltering ? (
                    <section className="property-section">
                      <div className="section-header">
                        <h2 className="section-title">Results</h2>
                        <span className="section-meta">{filteredProperties.length} properties</span>
                      </div>
                      <div className="section-grid masonry">
                        {filteredProperties.map(renderPropertyCard)}
                      </div>
                    </section>
                  ) : (
                  <>
                  {/* FEATURED PROPERTIES CAROUSEL */}
                  {featuredProperties.length > 0 && (
                    <div className="featured-carousel-section">
                      <div className="featured-header">
                        <h2 className="featured-section-title">Featured Properties</h2>
                      </div>

                      <div className="featured-carousel-container">
                        {featuredProperties.map((prop, idx) => {
                          const isActive = hoveredFeatured === null ? idx === 1 : hoveredFeatured === idx;
                          const price = getPriceText(prop);
                          const title = getTitle(prop);
                          const address = getAddress(prop);
                          const listingType = getListingType(prop);
                          const badgeLabel = listingType === "Rent" ? "FOR RENT" : listingType === "Sale" ? "FOR SALE" : "FEATURED";
                          const bedrooms = prop.detailData?.bedrooms;
                          const config = prop.detailData?.config || "";
                          const baths = prop.detailData?.bathrooms || 0;
                          const area = prop.detailData?.built_Up_Area || prop.detailData?.area || 0;

                          return (
                            <div
                              key={prop.id}
                              className={`featured-card ${isActive ? 'active' : 'inactive'}`}
                              onClick={() => handleProtectedNav(prop.id)}
                              onMouseEnter={() => setHoveredFeatured(idx)}
                              onMouseLeave={() => setHoveredFeatured(null)}
                            >
                              <div className="featured-card-image-wrapper">
                                <img src={prop.image} alt={title} className="featured-card-img" onError={(e) => e.target.src = "/assets/no-image.jpg"} />
                                <div className="featured-card-badge">{badgeLabel}</div>
                              </div>

                              <div className="featured-card-body">
                                <div className="featured-card-header">
                                  <div className="featured-card-title">{title}</div>
                                  <div className="featured-card-price">{price.mainPrice}</div>
                                </div>
                                <div className="featured-card-address">
                                  <i className="fa fa-map-marker-alt"></i> {address}
                                </div>
                                <div className="featured-card-divider"></div>
                                <div className="featured-card-features">
                                  <div className="featured-card-feature">
                                    <i className="fa fa-bed"></i>
                                    <span>{bedrooms ? `${bedrooms} Beds` : config}</span>
                                  </div>
                                  <div className="featured-card-feature-divider"></div>
                                  <div className="featured-card-feature">
                                    <i className="fa fa-bath"></i>
                                    <span>{baths} Baths</span>
                                  </div>
                                  <div className="featured-card-feature-divider"></div>
                                  <div className="featured-card-feature">
                                    <i className="fa fa-vector-square"></i>
                                    <span>{area} sqft</span>
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <div className="featured-carousel-footer">
                        <button className="featured-view-all" onClick={() => navigate("/search-results")}>
                          View All Properties
                          <i className="fa fa-arrow-right"></i>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* HOW MYMANE WORKS — TIMELINE */}
                  <section className="how-it-works-section">
                    <div className="how-it-works-header">
                      <h2 className="how-it-works-title">How MyMane Works</h2>
                      <p className="how-it-works-subtitle">A seamless, data-backed journey to your next premium asset.</p>
                    </div>

                    <div className="timeline-container">
                      <div className="timeline-line"></div>

                      <div className="timeline-item">
                        <div className="timeline-icon-circle">
                          <i className="fa fa-award timeline-icon"></i>
                        </div>
                        <div className="timeline-content">
                          <span className="timeline-step-label">Step 1 — Curation First</span>
                          <h3 className="timeline-headline">Verified Listings Only</h3>
                          <p className="timeline-desc">
                            We verify RERA compliance, clear titles, and builder track records — no ghost listings.
                          </p>
                        </div>
                      </div>

                      <div className="timeline-item">
                        <div className="timeline-icon-circle">
                          <i className="fa fa-file-alt timeline-icon"></i>
                        </div>
                        <div className="timeline-content">
                          <span className="timeline-step-label">Step 2 — Seamless Process</span>
                          <h3 className="timeline-headline">Tech That Handles the Paperwork</h3>
                          <p className="timeline-desc">
                            Agreements, NOCs and eSign checklists are generated and managed within the platform.
                          </p>
                        </div>
                      </div>

                      <div className="timeline-item">
                        <div className="timeline-icon-circle">
                          <i className="fa fa-chart-line timeline-icon"></i>
                        </div>
                        <div className="timeline-content">
                          <span className="timeline-step-label">Step 3 — Asset Growth</span>
                          <h3 className="timeline-headline">Know What You're Buying Into</h3>
                          <p className="timeline-desc">
                            Listings include locality growth, price trends and fair-value estimates to back your decision.
                          </p>
                        </div>
                      </div>

                      <div className="timeline-item">
                        <div className="timeline-icon-circle">
                          <i className="fa fa-headset timeline-icon"></i>
                        </div>
                        <div className="timeline-content">
                          <span className="timeline-step-label">Step 4 — Dedicated Support</span>
                          <h3 className="timeline-headline">From Search to Keys</h3>
                          <p className="timeline-desc">
                            From selection to closing, our team supports you until you get the keys.
                          </p>
                        </div>
                      </div>

                      <div className="timeline-item">
                        <div className="timeline-icon-circle">
                          <i className="fa fa-comments timeline-icon"></i>
                        </div>
                        <div className="timeline-content">
                          <span className="timeline-step-label">Step 5 — Expert Advice</span>
                          <h3 className="timeline-headline">Get answers quickly</h3>
                          <p className="timeline-desc">
                            Property experts are available to answer questions and guide you.
                          </p>
                        </div>
                      </div>
                    </div>
                  </section>

                  {/* VERIFIED FEATURED LISTINGS TABS GRID */}
                  <section className="verified-listings-section">
                    <div className="verified-listings-header">
                      <div className="verified-listings-title-group">
                        <div className="verified-title-accent"></div>
                        <h2 className="verified-listings-title">Verified Featured Listings</h2>
                      </div>

                      <div className="verified-listings-tabs">
                        {["All", "Residential", "Commercial"].map((tab) => (
                          <button
                            key={tab}
                            type="button"
                            className={`verified-tab-btn ${featuredCategory === tab ? "active" : ""}`}
                            onClick={() => setFeaturedCategory(tab)}
                          >
                            {tab}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="verified-listings-grid">
                      {displayedFeaturedListings.map(renderVerifiedFeaturedCard)}
                    </div>
                  </section>

                  {areaSections.filter(([, props]) => props.length >= minGroupCount).map(([area, props]) => {
                    const key = `area:${area}`;
                    const areaSizeClass = getSizeClass(props.length);
                    return (
                      <section className="property-section" key={area}>
                        <div className="section-header">
                          <h2 className="section-title">Properties Available in {area}</h2>
                        </div>
                        {renderScrollableRow(key, props, areaSizeClass, `Properties Available in ${area}`)}
                      </section>
                    );
                  })}
                  </>
                  )}
                </>
              )
            )}
          </div>

          {/* PREMIUM CTA BANNER */}
          <section className="orange-cta-banner">
            <div className="cta-particles">
              <div className="cta-particle cta-particle-1"></div>
              <div className="cta-particle cta-particle-2"></div>
              <div className="cta-particle cta-particle-3"></div>
              <div className="cta-particle cta-particle-4"></div>
              <div className="cta-particle cta-particle-5"></div>
            </div>
            <div className="cta-content">
              <h2 className="cta-title">Your Next Deal <span className="text-glow">Starts Here.</span></h2>
              <p className="cta-subtitle">
                Join 1,200+ buyers who found and closed their property on MyMane.
              </p>
              <button className="cta-btn" onClick={() => {
                const loc = selectedCity !== "All Cities" ? selectedCity : "";
                navigate(`/search-results?q=${encodeURIComponent(loc)}`);
              }}>
                Start Your Search
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M14 5l7 7m0 0l-7 7m7-7H3"></path>
                </svg>
              </button>
            </div>
          </section>

        </div>
        </div>
        )}
        {/* Tab 2: Wishlist */}
        {activeTab === "wishlist" && (
          <div className="tab-scroll-container">
            <Wishlist
              properties={filteredProperties}
              wishlist={wishlist}
              toggleWishlist={toggleWishlist}
              onCardClick={(id) => handleProtectedNav(id)}
            />
          </div>
        )}

        {/* Tab 3: Notifications */}
        {activeTab === "notifications" && (
          <div className="tab-scroll-container">
            <Notifications 
                userId={getUserId()} 
                refreshCounts={setNotificationCount} 
            />
          </div>
        )}

        {/* Tab 4: Profile */}
        {activeTab === "profile" && (
          <Profile
            currentUser={currentUser}
            triggerLogin={() => navigate('/login')}
            changeMainTab={handleTabChange} 
          />
        )}
      </main>

      {/* LAUNCHING SOON POPUP */}
      {launchPopupFeature && (
        <div className="launch-modal-overlay" onClick={() => setLaunchPopupFeature(null)}>
          <div className="launch-modal-container" onClick={(e) => e.stopPropagation()}>
            <div className="launch-modal-icon">
              <i className="fa-solid fa-rocket"></i>
            </div>
            <h3 className="launch-modal-title">Launching Soon</h3>
            <p className="launch-modal-message">
              The {launchPopupFeature} feature is coming soon! Stay tuned for updates.
            </p>
            <button className="launch-modal-btn" onClick={() => setLaunchPopupFeature(null)}>
              Got it!
            </button>
          </div>
        </div>
      )}

      {/* REUSABLE GUEST LOGIN MODAL */}
      <GuestLoginModal
        isOpen={showLoginPrompt}
        onClose={() => {
          setShowLoginPrompt(false);
          if (!currentUser && (activeTab === "wishlist" || activeTab === "notifications")) {
            navigate("/home/", { replace: true });
          }
        }}
        title="Login Required"
        message="Please login to continue and access all features."
      />

      <FilterModal 
        isOpen={showFilterModal}
        onClose={() => setShowFilterModal(false)}
        onApply={handleApplyFilters}
        options={filterOptions}
        currentFilters={filters}
        selectedCity={selectedCity}
        matchCount={filteredProperties.length}
      />
    </HomeMasterLayout>
  );
};

export default Home;

















