import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { formatPriceIndian } from "../utils/formatNumber";
import { loadGoogleMaps } from "../constants/loadGoogleMaps";
import FilterModal from "../Modal/FilterModal";
import { useCity } from "../context/CityContext";
import { MOCK_PROPERTIES } from "../constants/mockProperties";
import "../styles/MapSearch.css";

const API_BASE = "/api";
const DEFAULT_CENTER = { lat: 12.9716, lng: 77.5946 };

const LISTING_TYPE_ID_TO_LABEL = { 1: "Rent", 2: "Lease", 3: "Sale" };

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

const getListingTypeLabel = (prop) => {
  const id = Number(prop?.listing_Type_Id ?? prop?.listingTypeId ?? prop?.Listing_Type_Id);
  return LISTING_TYPE_ID_TO_LABEL[id] || "Rent";
};

const getPropertyType = (prop) => ({ 1: "House", 2: "Shop", 3: "Commercial Land", 4: "PG" }[prop?.property_Type_Id] || "Property");

const PROPERTY_TYPE_LABEL_TO_ID = { House: 1, Shop: 2, "Commercial Land": 3, PG: 4 };

const getTitle = (prop) => {
  if (prop?.detailData?.Title) return prop.detailData.Title;
  if (prop?.title && prop.title !== "Untitled") return prop.title;
  const type = getPropertyType(prop);
  const listing = getListingTypeLabel(prop);
  if (prop?.property_Type_Id === 1 && prop?.detailData?.config) return `${prop.detailData.config}BHK ${type} for ${listing}`;
  return `${type} for ${listing}`;
};

const getAddress = (prop) => prop?.address_Line_2 || prop?.locationData?.city || "Location not specified";

const getPriceText = (prop) => {
  const pricingObj = Array.isArray(prop?.pricing) ? prop.pricing[0] : prop?.pricing;
  if (!pricingObj) return "Price on request";
  const listing = getListingTypeLabel(prop).toLowerCase();

  if (listing === "lease") {
    const lease = pickNumericField(pricingObj, "lease_Amount", "Lease_Amount", "leaseAmount", "amount", "Amount");
    return formatPriceIndian(lease);
  }

  if (listing === "sale") {
    const sale = pickNumericField(pricingObj, "sale_Price", "Sale_Price", "salePrice", "amount", "Amount");
    return formatPriceIndian(sale);
  }

  const rent = pickNumericField(pricingObj, "rent", "Rent", "amount", "Amount");
  return `${formatPriceIndian(rent)}`;
};

const getPriceValue = (prop) => {
  const pricingObj = Array.isArray(prop?.pricing) ? prop.pricing[0] : prop?.pricing;
  if (!pricingObj) return 0;
  const listing = getListingTypeLabel(prop).toLowerCase();

  if (listing === "lease") {
    return pickNumericField(pricingObj, "lease_Amount", "Lease_Amount", "leaseAmount", "amount", "Amount");
  }

  if (listing === "sale") {
    return pickNumericField(pricingObj, "sale_Price", "Sale_Price", "salePrice", "amount", "Amount");
  }

  return pickNumericField(pricingObj, "rent", "Rent", "amount", "Amount");
};

const isNegotiable = (prop) => {
  const pricingObj = Array.isArray(prop?.pricing) ? prop.pricing[0] : prop?.pricing;
  return !!(pricingObj?.is_Negotiable || pricingObj?.isNegotiable || pricingObj?.Is_Negotiable);
};

const isApprovedProperty = (prop) => {
  const status = prop?.status ?? prop?.Status;

  if (status === 1 || status === "1" || status === true) {
    return true;
  }

  if (typeof status === "string") {
    return status.trim().toLowerCase() === "approved";
  }

  return false;
};

const getBhkBucket = (prop) => {
  const config = String(prop?.detailData?.config ?? prop?.config ?? "").trim();
  if (!config) return "";
  const normalized = config.toLowerCase();
  return normalized.includes("bhk") ? config : `${config} BHK`;
};

const getMapCoordinates = (prop) => {
  const source = prop?.gMapsLocation || prop?.locationData || {};
  const lat = Number(source.latitude ?? source.Latitude ?? source.lat ?? source.Lat);
  const lng = Number(source.longitude ?? source.Longitude ?? source.lng ?? source.Lng);
  return Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null;
};

const getFallbackCoordinates = (prop, index, center) => {
  const idSeed = Number(prop?.id) || index + 1;
  const angle = ((idSeed * 137.508) % 360) * (Math.PI / 180);
  const radius = 0.006 + ((idSeed % 9) * 0.0035);
  return {
    lat: center.lat + Math.cos(angle) * radius,
    lng: center.lng + Math.sin(angle) * radius,
  };
};

const fetchPropertyDetails = async (prop) => {
  const endpoints = { 1: "HouseFlatDetails", 2: "ShopDetails", 3: "CommercialLandDetails", 4: "PgDetails" };
  const endpoint = endpoints[prop.property_Type_Id];
  if (!endpoint) return { address_Line_2: "Area not available", locationData: null, gMapsLocation: null, detailData: null };

  try {
    const res = await fetch(`${API_BASE}/${endpoint}/${prop.id}`);
    if (!res.ok) return { address_Line_2: "Area not available", locationData: null, gMapsLocation: null, detailData: null };

    const detail = await res.json();
    let locationData = null;
    let gMapsLocation = null;
    let addr = "Area not specified";

    if (detail.location_Id) {
      const locRes = await fetch(`${API_BASE}/Locations/${detail.location_Id}`).catch(() => ({ ok: false }));
      if (locRes.ok) {
        locationData = await locRes.json();
        addr = locationData.address_Line_2 || locationData.city || addr;
      }

      const gMapsRes = await fetch(`${API_BASE}/GMaps?locationId=${detail.location_Id}`).catch(() => ({ ok: false }));
      if (gMapsRes.ok) {
        const data = await gMapsRes.json();
        gMapsLocation = Array.isArray(data)
          ? data.find((gm) => Number(gm.locationId ?? gm.location_Id) === Number(detail.location_Id)) || null
          : data;
      }
    }

    return { address_Line_2: addr, locationData, gMapsLocation, detailData: detail };
  } catch {
    return { address_Line_2: "Area not available", locationData: null, gMapsLocation: null, detailData: null };
  }
};

const createPriceMarker = ({ google, map, item, onPreview }) => {
  class PriceMarker extends google.maps.OverlayView {
    onAdd() {
      this.div = document.createElement("button");
      this.div.type = "button";
      this.div.className = `map-price-marker ${item.isApproximate ? "approx" : "exact"}`;
      this.div.setAttribute("aria-label", getTitle(item.prop));
      this.div.innerHTML = '<i class="fa fa-map-marker-alt" aria-hidden="true"></i>';
      this.div.addEventListener("mouseenter", () => onPreview(item));
      this.div.addEventListener("focus", () => onPreview(item));
      this.div.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        document.querySelectorAll(".map-price-marker.is-active").forEach((el) => el.classList.remove("is-active"));
        this.div.classList.add("is-active");
        onPreview(item);
      });
      this.div.addEventListener("touchstart", () => onPreview(item), { passive: true });
      this.getPanes().overlayMouseTarget.appendChild(this.div);
    }

    draw() {
      const point = this.getProjection().fromLatLngToDivPixel(
        new google.maps.LatLng(item.coords.lat, item.coords.lng)
      );
      if (!point || !this.div) return;
      this.div.style.left = `${point.x}px`;
      this.div.style.top = `${point.y}px`;
    }

    onRemove() {
      if (this.div?.parentNode) this.div.parentNode.removeChild(this.div);
      this.div = null;
    }
  }

  const marker = new PriceMarker();
  marker.setMap(map);
  return marker;
};

const MapSearch = () => {
  const navigate = useNavigate();
  const { selectedCity } = useCity();
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const overlaysRef = useRef([]);
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [mapReady, setMapReady] = useState(false);
  const [center, setCenter] = useState(DEFAULT_CENTER);
  const [hasUserLocation, setHasUserLocation] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [sheetMode, setSheetMode] = useState("peek");
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [filtersApplied, setFiltersApplied] = useState(false);
  const [filters, setFilters] = useState({
    locations: [],
    propertyTypes: [],
    listingTypes: [],
    bhkTypes: [],
    negotiableOnly: false,
    priceRange: { min: 0, max: 10000000 },
  });
  const touchStartYRef = useRef(0);

  useEffect(() => {
    let cancelled = false;
    const fetchProperties = async () => {
      try {
        const res = await fetch(`${API_BASE}/Properties`);
        if (!res.ok) throw new Error("Failed to fetch properties");
        const data = await res.json();
        const approvedProperties = (data || []).filter(isApprovedProperty);
        const enriched = await Promise.all(approvedProperties.slice(0, 40).map(async (prop) => {
          const [pricingRes, mediaRes, details] = await Promise.all([
            fetch(`${API_BASE}/PropertyPricing/${prop.id}`).catch(() => ({ ok: false })),
            fetch(`${API_BASE}/Media/property/${prop.id}/cover`).catch(() => ({ ok: false })),
            fetchPropertyDetails(prop),
          ]);
          const pricing = pricingRes.ok ? await pricingRes.json() : null;
          const cover = mediaRes.ok ? await mediaRes.json() : null;
          return {
            ...prop,
            ...details,
            pricing,
            image: cover?.url || "/assets/no-image.jpg",
          };
        }));
        if (!cancelled) {
          if (enriched.length > 0) {
            setProperties(enriched);
          } else {
            setProperties(MOCK_PROPERTIES);
          }
        }
      } catch {
        if (!cancelled) setProperties(MOCK_PROPERTIES);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchProperties();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setCenter({ lat: position.coords.latitude, lng: position.coords.longitude });
        setHasUserLocation(true);
      },
      () => {
        setCenter(DEFAULT_CENTER);
        setHasUserLocation(false);
      },
      { enableHighAccuracy: false, maximumAge: 300000, timeout: 5000 }
    );
  }, []);

  const filterOptions = useMemo(() => {
    const locations = [...new Set(properties.map(getAddress).filter(Boolean))].sort();
    const propertyTypes = [...new Set(properties.map(getPropertyType).filter(Boolean))].sort();
    const bhkTypes = [...new Set(properties.map(getBhkBucket).filter(Boolean))].sort();
    const maxPrice = Math.max(10000000, ...properties.map(getPriceValue));

    return {
      locations,
      propertyTypes,
      listingTypes: ["Rent", "Lease", "Sale"],
      bhkTypes,
      priceRange: { min: 0, max: maxPrice },
    };
  }, [properties]);

  const filteredProperties = useMemo(() => {
    let result = properties;

    if (selectedCity !== "All Cities") {
      const city = selectedCity.toLowerCase();
      result = result.filter(p => {
        const loc = p.locationData || {};
        const propCity = (loc.city || loc.City || p.city || p.City || "").toLowerCase();
        return propCity.includes(city);
      });
    }

    if (!filtersApplied) return result;

    return result.filter((prop) => {
      if (filters.locations.length > 0 && !filters.locations.some((area) => getAddress(prop).includes(area))) {
        return false;
      }

      if (filters.propertyTypes.length > 0 && !filters.propertyTypes.some((type) => PROPERTY_TYPE_LABEL_TO_ID[type] === Number(prop.property_Type_Id))) {
        return false;
      }

      if (filters.listingTypes.length > 0 && !filters.listingTypes.includes(getListingTypeLabel(prop))) {
        return false;
      }

      if (filters.bhkTypes.length > 0 && !filters.bhkTypes.includes(getBhkBucket(prop))) {
        return false;
      }

      if (filters.negotiableOnly && !isNegotiable(prop)) {
        return false;
      }

      const price = getPriceValue(prop);
      return price >= filters.priceRange.min && price <= filters.priceRange.max;
    });
  }, [filters, filtersApplied, properties, selectedCity]);

  const mapItems = useMemo(() => filteredProperties.map((prop, index) => {
    const exact = getMapCoordinates(prop);
    return {
      prop,
      coords: exact || getFallbackCoordinates(prop, index, center),
      isApproximate: !exact,
    };
  }), [center, filteredProperties]);

  const handleApplyFilters = (nextFilters) => {
    setFilters(nextFilters);
    setFiltersApplied(
      nextFilters.locations.length > 0 ||
      nextFilters.propertyTypes.length > 0 ||
      (nextFilters.listingTypes || []).length > 0 ||
      nextFilters.bhkTypes.length > 0 ||
      !!nextFilters.negotiableOnly ||
      nextFilters.priceRange.min !== filterOptions.priceRange.min ||
      nextFilters.priceRange.max !== filterOptions.priceRange.max
    );
    setSelectedItem(null);
    setSheetMode("peek");
  };

  const openProperty = useCallback((item) => {
    const user = JSON.parse(localStorage.getItem("currentUser") || "null");
    if (user) { navigate(`/property/${item.prop.id}`); }
    else { navigate("/login"); }
  }, [navigate]);

  const previewProperty = useCallback((item) => {
    setSelectedItem(item);
    setSheetMode("card");
  }, []);

  useEffect(() => {
    let cancelled = false;
    loadGoogleMaps().then(() => {
      if (!cancelled) setMapReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!mapReady || !mapRef.current || !window.google?.maps) return;
    if (!mapInstanceRef.current) {
      mapInstanceRef.current = new window.google.maps.Map(mapRef.current, {
        center,
        zoom: hasUserLocation ? 13 : 11,
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: false,
        clickableIcons: false,
        gestureHandling: "greedy",
      });
    }

    const map = mapInstanceRef.current;
    overlaysRef.current.forEach((overlay) => overlay.setMap(null));
    overlaysRef.current = [];

    const bounds = new window.google.maps.LatLngBounds();
    if (hasUserLocation) bounds.extend(center);

    mapItems.forEach((item) => {
      bounds.extend(item.coords);
      overlaysRef.current.push(createPriceMarker({
        google: window.google,
        map,
        item,
        onPreview: previewProperty,
      }));
    });

    if (mapItems.length > 1) map.fitBounds(bounds, 44);
    else map.setCenter(center);
  }, [center, hasUserLocation, mapItems, mapReady, openProperty, previewProperty]);

  const handleSheetTouchEnd = (event) => {
    const delta = touchStartYRef.current - event.changedTouches[0].clientY;
    if (delta > 40) setSheetMode("list");
    if (delta < -40) setSheetMode(selectedItem ? "card" : "peek");
  };

  const renderCard = (item, compact = false) => (
    <button
      type="button"
      className={`map-result-card ${compact ? "compact" : ""}`}
      key={item.prop.id}
      onClick={() => openProperty(item)}
    >
      <div className="map-result-image-wrap">
        <img src={item.prop.image} alt={getTitle(item.prop)} onError={(e) => { e.target.src = "/assets/no-image.jpg"; }} />
        {item.isApproximate && <span className="map-result-pill">Nearby preview</span>}
      </div>
      <div className="map-result-body">
        <div className="map-result-title-row">
          <h3>{getTitle(item.prop)}</h3>
        </div>
        <p>{getPropertyType(item.prop)} in {getAddress(item.prop)}</p>
        <strong>{getPriceText(item.prop)}</strong>
      </div>
    </button>
  );

  return (
    <div className="map-search-page">
      <header className="map-search-header">
        <button type="button" className="map-header-icon" onClick={() => navigate(-1)} aria-label="Back">
          <i className="fa fa-arrow-left"></i>
        </button>
        <div className="map-header-pill">
          <strong>Homes in map area</strong>
          <span>{loading ? "Loading..." : `${mapItems.length} properties nearby`}</span>
        </div>
        <button
          type="button"
          className={`map-header-icon ${filtersApplied ? "active" : ""}`}
          onClick={() => setShowFilterModal(true)}
          aria-label="Filters"
        >
          <i className="fa fa-sliders-h"></i>
        </button>
      </header>

      <main className="map-search-canvas-wrap">
        <div ref={mapRef} className="map-search-canvas" />
        {!mapReady && <div className="map-search-state">Loading map...</div>}
      </main>

      <section
        className={`map-bottom-sheet ${sheetMode}`}
        onTouchStart={(event) => { touchStartYRef.current = event.touches[0].clientY; }}
        onTouchEnd={handleSheetTouchEnd}
      >
        <button type="button" className="sheet-handle" onClick={() => setSheetMode(sheetMode === "list" ? "peek" : "list")} aria-label="Toggle results"></button>

        {sheetMode === "peek" && (
          <button type="button" className="sheet-peek-title" onClick={() => setSheetMode("list")}>
            {loading ? "Loading homes" : `${mapItems.length} homes`}
          </button>
        )}

        {sheetMode === "card" && selectedItem && (
          <div className="sheet-selected-card">
            <button type="button" className="sheet-close-btn" onClick={() => setSheetMode("peek")} aria-label="Close preview">
              <i className="fa fa-times"></i>
            </button>
            {renderCard(selectedItem)}
          </div>
        )}

        {sheetMode === "list" && (
          <div className="sheet-list">
            <h2>{mapItems.length} homes</h2>
            {mapItems.map((item) => renderCard(item, true))}
          </div>
        )}
      </section>

      <FilterModal
        isOpen={showFilterModal}
        onClose={() => setShowFilterModal(false)}
        onApply={handleApplyFilters}
        options={filterOptions}
        currentFilters={filters}
        selectedCity={selectedCity}
      />
    </div>
  );
};

export default MapSearch;
