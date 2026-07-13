import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import FilterModal from "../Modal/FilterModal";
import GuestLoginModal from "../Modal/GuestLoginModal";
import { useCity } from "../context/CityContext";
import { formatPriceIndian } from "../utils/formatNumber";
import { getRecentlyViewedProperties } from "../utils/recentlyViewedProperties";
import { MOCK_PROPERTIES } from "../constants/mockProperties";
import { mapCrmProperty } from "../utils/mapCrmProperty";
import "../styles/SearchResults.css";

const API_BASE = "/api";
const PAGE_SIZE = 12;

const LISTING_TYPE_ID_TO_LABEL = {
  1: "Rent",
  2: "Lease",
  3: "Sale",
};

const PROPERTY_TYPE_LABELS = {
  1: "House",
  2: "Shop",
  3: "Commercial Land",
  4: "PG",
};

const PROPERTY_TYPE_FILTER_TO_ID = {
  "Houses and Flats": 1,
  Shops: 2,
  "Commercial Land": 3,
  PGs: 4,
};

const DEFAULT_PRICE_RANGE = { min: 0, max: 10000000 };

const EMPTY_FILTERS = {
  locations: [],
  propertyTypes: [],
  listingTypes: [],
  bhkTypes: [],
  negotiableOnly: false,
  priceRange: DEFAULT_PRICE_RANGE,
};

const PLACEHOLDER_IMAGE =
  "data:image/svg+xml;charset=UTF-8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='1280' height='960' viewBox='0 0 1280 960'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' x2='1' y1='0' y2='1'%3E%3Cstop offset='0%25' stop-color='%23f8fafc'/%3E%3Cstop offset='100%25' stop-color='%23e2e8f0'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='1280' height='960' fill='url(%23g)'/%3E%3Cpath d='M280 650l180-170 120 110 160-150 260 240H280z' fill='%23cbd5e1'/%3E%3Ccircle cx='520' cy='340' r='70' fill='%23cbd5e1'/%3E%3Ctext x='50%25' y='58%25' text-anchor='middle' font-family='Arial, sans-serif' font-size='44' fill='%2394a3b8'%3ENo image available%3C/text%3E%3C/svg%3E";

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
    .toLowerCase()
    .replace(/(\d)\s*bhk/g, "$1 bhk")
    .replace(/\s+/g, " ");

const normalizeListingTypeLabel = (value) => {
  const normalized = normalizeText(value);
  if (normalized === "1" || normalized === "rent") return "Rent";
  if (normalized === "2" || normalized === "lease") return "Lease";
  if (normalized === "3" || normalized === "sale" || normalized === "buy") return "Sale";
  return "";
};

const getListingTypeLabel = (prop) => {
  const id = Number(
    prop?.listing_Type_Id ??
      prop?.listingTypeId ??
      prop?.Listing_Type_Id ??
      prop?.listingType?.id ??
      prop?.ListingType?.Id
  );
  if (LISTING_TYPE_ID_TO_LABEL[id]) return LISTING_TYPE_ID_TO_LABEL[id];

  return (
    normalizeListingTypeLabel(
      prop?.listingType?.name ??
        prop?.ListingType?.Name ??
        prop?.listingType ??
        prop?.ListingType
    ) || "Rent"
  );
};

const getPropertyType = (prop) => PROPERTY_TYPE_LABELS[Number(prop?.property_Type_Id)] || "Property";

const getBhkBucketFromConfig = (prop) => {
  const supplied = String(prop?.bhkLabel ?? prop?.BhkLabel ?? "").trim();
  if (supplied) return supplied;

  const raw = String(prop?.config ?? prop?.Config ?? "").trim().toUpperCase();
  if (!raw) return "";
  if (raw.includes("RK")) return "RK";

  const match = raw.match(/(\d+)/);
  if (!match) return "";

  const count = Number(match[1]);
  if (Number.isNaN(count)) return "";
  if (count === 3) return "3 BHK";
  if (count >= 4) return "3+ BHK";
  return `${count} BHK`;
};

const getTitle = (prop) => {
  if (prop?.title && prop.title !== "Untitled") return prop.title;
  if (prop?.Title && prop.Title !== "Untitled") return prop.Title;

  const type = getPropertyType(prop);
  const listing = getListingTypeLabel(prop);
  const config = prop?.config ?? prop?.Config;
  const area = prop?.built_Up_Area ?? prop?.Built_Up_Area ?? prop?.area ?? prop?.Area;

  if (Number(prop?.property_Type_Id) === 1 && config) {
    const normalizedConfig = String(config).toUpperCase().includes("BHK") ? config : `${config} BHK`;
    return `${normalizedConfig} ${type} for ${listing}`;
  }
  if (Number(prop?.property_Type_Id) === 2 && area) {
    return `${area} sqft ${type} for ${listing}`;
  }
  if (Number(prop?.property_Type_Id) === 3 && area) {
    return `${area} sqft ${type} for ${listing}`;
  }
  return `${type} for ${listing}`;
};

const getAddress = (prop) =>
  prop?.locationLabel ||
  prop?.LocationLabel ||
  prop?.address_Line_2 ||
  prop?.Address_Line_2 ||
  prop?.city ||
  prop?.City ||
  "Location not specified";

const getPriceValue = (prop) => {
  const listing = getListingTypeLabel(prop).toLowerCase();

  if (listing === "lease") {
    return pickNumericField(prop, "lease_Amount", "Lease_Amount", "leaseAmount", "LeaseAmount", "amount", "Amount");
  }
  if (listing === "sale") {
    return pickNumericField(prop, "sale_Price", "Sale_Price", "salePrice", "SalePrice", "amount", "Amount");
  }
  return pickNumericField(prop, "rent", "Rent", "amount", "Amount");
};

const getPriceText = (prop) => {
  const value = getPriceValue(prop);
  if (!value) return "Price on request";
  const suffix = getListingTypeLabel(prop) === "Rent" ? "/mo" : "";
  return `${formatPriceIndian(value)}${suffix}`;
};

const isNegotiable = (prop) => {
  const raw =
    prop?.is_Negotiable ??
    prop?.Is_Negotiable ??
    prop?.isNegotiable ??
    prop?.IsNegotiable;

  if (typeof raw === "boolean") return raw;
  if (typeof raw === "number") return raw === 1;
  return normalizeText(raw) === "true" || normalizeText(raw) === "yes" || normalizeText(raw) === "1";
};

const hasActiveFilters = (candidate, priceRange) =>
  candidate.locations.length > 0 ||
  candidate.propertyTypes.length > 0 ||
  candidate.listingTypes.length > 0 ||
  candidate.bhkTypes.length > 0 ||
  !!candidate.negotiableOnly ||
  candidate.priceRange.min !== priceRange.min ||
  candidate.priceRange.max !== priceRange.max;

const buildRequestParams = (query, filters, page, pageSize) => {
  const params = new URLSearchParams();
  if (query.trim()) params.set("q", query.trim());
  params.set("page", String(page));
  params.set("pageSize", String(pageSize));

  filters.locations.forEach((location) => params.append("locations", location));

  return params;
};

const SearchResults = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { selectedCity } = useCity();
  const routeQuery = searchParams.get("q") || "";
  const mobileRefineHref = useMemo(() => {
    const query = searchParams.toString();
    return query ? `/mobile-search?${query}` : "/mobile-search";
  }, [searchParams]);
  const [isDesktop, setIsDesktop] = useState(() => {
    if (typeof window === "undefined") return false;
    return window.matchMedia("(min-width: 1100px)").matches;
  });
  const [properties, setProperties] = useState([]);
  const [availableLocations, setAvailableLocations] = useState([]);
  const [availablePriceRange, setAvailablePriceRange] = useState(DEFAULT_PRICE_RANGE);
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [initialError, setInitialError] = useState("");
  const [loadMoreError, setLoadMoreError] = useState("");
  const [refreshSeed, setRefreshSeed] = useState(0);
  const [loadMoreRetrySeed, setLoadMoreRetrySeed] = useState(0);
  const autoLoadRef = useRef(false);

  const getInitialFilters = () => {
    const initial = { ...EMPTY_FILTERS };

    const listingTypes = searchParams.getAll("listingTypes");
    const legacyListing = searchParams.get("listing");
    const parsedListingTypes = [
      ...listingTypes.map((item) => normalizeListingTypeLabel(item)).filter(Boolean),
      legacyListing ? normalizeListingTypeLabel(legacyListing) : "",
    ].filter(Boolean);
    if (parsedListingTypes.length > 0) {
      initial.listingTypes = Array.from(new Set(parsedListingTypes));
    }

    const propertyTypes = searchParams.getAll("propertyTypes");
    const legacyType = searchParams.get("type");
    const typeMap = {
      Houses: "Houses and Flats",
      "Houses and Flats": "Houses and Flats",
      Shops: "Shops",
      Commercial: "Commercial Land",
      "Commercial Land": "Commercial Land",
      PGs: "PGs",
    };
    const parsedPropertyTypes = [
      ...propertyTypes.map((item) => typeMap[item] || "").filter(Boolean),
      legacyType ? (typeMap[legacyType] || "") : "",
    ].filter(Boolean);
    if (parsedPropertyTypes.length > 0) {
      initial.propertyTypes = Array.from(new Set(parsedPropertyTypes));
    }

    const locations = searchParams.getAll("locations").map((item) => item.trim()).filter(Boolean);
    if (locations.length > 0) {
      initial.locations = Array.from(new Set(locations));
    }

    const bhkTypes = searchParams.getAll("bhkTypes").map((item) => item.trim()).filter(Boolean);
    if (bhkTypes.length > 0) {
      initial.bhkTypes = Array.from(new Set(bhkTypes));
    }

    const negotiableOnly = searchParams.get("negotiableOnly");
    if (negotiableOnly === "true") {
      initial.negotiableOnly = true;
    }

    if (searchParams.has("minPrice")) {
      const minPrice = Number(searchParams.get("minPrice"));
      if (!Number.isNaN(minPrice) && minPrice >= 0) initial.priceRange.min = minPrice;
    }
    if (searchParams.has("maxPrice")) {
      const maxPrice = Number(searchParams.get("maxPrice"));
      if (!Number.isNaN(maxPrice) && maxPrice >= 0) initial.priceRange.max = maxPrice;
    }

    return initial;
  };

  const hasInitialFilters = () =>
    !!(
      searchParams.get("q") ||
      searchParams.get("listing") ||
      searchParams.get("type") ||
      searchParams.getAll("locations").length ||
      searchParams.getAll("propertyTypes").length ||
      searchParams.getAll("listingTypes").length ||
      searchParams.getAll("bhkTypes").length ||
      searchParams.get("negotiableOnly") === "true" ||
      searchParams.get("minPrice") ||
      searchParams.get("maxPrice")
    );

  const [filtersApplied, setFiltersApplied] = useState(hasInitialFilters());
  const [filters, setFilters] = useState(getInitialFilters);
  const [showLoginPrompt, setShowLoginPrompt] = useState(false);
  const [recentlyViewedData, setRecentlyViewedData] = useState([]);
  const sentinelRef = useRef(null);
  const lastRequestKeyRef = useRef("");
  const activeQuery = routeQuery.trim();
  const activeFilters = useMemo(
    () => (filtersApplied ? filters : EMPTY_FILTERS),
    [filters, filtersApplied]
  );

  useEffect(() => {
    if (typeof window === "undefined") return undefined;

    const mediaQuery = window.matchMedia("(min-width: 1100px)");
    const updateMatch = () => setIsDesktop(mediaQuery.matches);

    updateMatch();
    mediaQuery.addEventListener("change", updateMatch);

    return () => {
      mediaQuery.removeEventListener("change", updateMatch);
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const sync = () => setRecentlyViewedData(getRecentlyViewedProperties());

    sync();
    window.addEventListener("focus", sync);
    window.addEventListener("storage", sync);
    window.addEventListener("mymane:recently-viewed-updated", sync);

    return () => {
      window.removeEventListener("focus", sync);
      window.removeEventListener("storage", sync);
      window.removeEventListener("mymane:recently-viewed-updated", sync);
    };
  }, []);

  const requestKey = useMemo(() => {
    return JSON.stringify({
      q: normalizeText(activeQuery),
      refreshSeed,
      filters: activeFilters
        ? { locations: [...activeFilters.locations].sort() }
        : null,
    });
  }, [activeFilters, activeQuery, refreshSeed]);

  useEffect(() => {
    if (!filtersApplied) {
      setFilters((current) => ({
        ...current,
        priceRange: availablePriceRange,
      }));
    }
  }, [availablePriceRange, filtersApplied]);

  useEffect(() => {
    const isNewRequest = lastRequestKeyRef.current !== requestKey;

    if (isNewRequest) {
      lastRequestKeyRef.current = requestKey;
      setProperties([]);
      setPage(1);
      setTotalCount(0);
      setInitialError("");
      setLoadMoreError("");
      autoLoadRef.current = false;
    }

    const controller = new AbortController();
    const pageToFetch = isNewRequest ? 1 : page;

    const fetchPage = async (fetchPageNum) => {
      const isFirstPage = fetchPageNum === 1;

      try {
        if (isFirstPage) {
          setLoadingInitial(true);
        } else {
          setLoadingMore(true);
          setLoadMoreError("");
        }

        const params = buildRequestParams(activeQuery, activeFilters, fetchPageNum, PAGE_SIZE);

        const res = await fetch(`${API_BASE}/Properties/search?${params.toString()}`, {
          signal: controller.signal,
        });

        if (!res.ok) {
          throw new Error("Failed to load search results");
        }

        const data = await res.json();
        const items = Array.isArray(data?.items) ? data.items : [];

        setProperties((current) => (isFirstPage ? items : [...current, ...items]));
        setTotalCount(Number(data?.totalCount ?? 0));

        const nextLocations = Array.isArray(data?.locations) ? data.locations.filter(Boolean) : [];
        if (nextLocations.length > 0) setAvailableLocations(nextLocations);
        if (data?.priceRange) setAvailablePriceRange(data.priceRange);

        setInitialError("");
        if (!isFirstPage) setLoadMoreError("");
      } catch (error) {
        if (error?.name === "AbortError") return;

        if (isFirstPage) {
          let allProperties = [];
          try {
            const crmRes = await fetch(`${API_BASE}/Properties`);
            if (crmRes.ok) {
              const crmData = await crmRes.json();
              const isCrm = crmData.length > 0 && crmData[0].propertyCode !== undefined;
              allProperties = isCrm ? crmData.map(mapCrmProperty) : crmData;
              allProperties = allProperties.filter((p) => p.status === 1 || p.status === "1");
            }
          } catch { /* use mock */ }

          if (allProperties.length === 0) allProperties = MOCK_PROPERTIES;

          const q = (activeQuery || "").toLowerCase();
          const fallback = allProperties.filter((p) => {
            if (q) {
              const hay = [
                p.title, p.address_Line_2, p.detailData?.description,
                p.locationData?.city, p.locationData?.address_Line_2,
              ].filter(Boolean).join(" ").toLowerCase();
              if (!hay.includes(q)) return false;
            }
            return true;
          }).map((p) => ({
            ...p,
            image: p.image || p.media?.[0]?.url || PLACEHOLDER_IMAGE,
            locationLabel: p.address_Line_2 || p.locationData?.city || "",
          }));

          const start = (fetchPageNum - 1) * PAGE_SIZE;
          const pageItems = fallback.slice(start, start + PAGE_SIZE);

          setProperties(pageItems);
          setTotalCount(fallback.length);
          setInitialError("");
        } else {
          setLoadMoreError("We could not load more results. Please try again.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoadingInitial(false);
          setLoadingMore(false);
        }
      }
    };

    fetchPage(pageToFetch);

    return () => {
      controller.abort();
    };
  }, [activeQuery, loadMoreRetrySeed, page, requestKey]);

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        if (!entry?.isIntersecting) return;
        if (loadingInitial || loadingMore || loadMoreError) return;
        if (properties.length >= totalCount) return;

        setPage((current) => current + 1);
      },
      {
        rootMargin: "360px 0px",
        threshold: 0.01,
      }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [loadMoreError, loadingInitial, loadingMore, properties.length, totalCount]);

  const filterOptions = useMemo(
    () => ({
      locations: availableLocations,
      propertyTypes: ["Houses and Flats", "Shops", "Commercial Land", "PGs"],
      listingTypes: ["Rent", "Lease", "Sale"],
      bhkTypes: ["RK", "1 BHK", "2 BHK", "3 BHK", "3+ BHK"],
      priceRange: availablePriceRange,
    }),
    [availableLocations, availablePriceRange]
  );

  const getPropCity = (p) => {
    const loc = p.locationData || {};
    return (loc.city || loc.City || p.city || p.City || "").toLowerCase();
  };

  const cityFilteredProperties = useMemo(
    () => {
      if (selectedCity === "All Cities") return properties;
      const city = selectedCity.toLowerCase();
      return properties.filter(p => getPropCity(p).includes(city));
    },
    [properties, selectedCity]
  );

  const clientFilteredProperties = useMemo(() => {
    if (!filtersApplied) return cityFilteredProperties;

    return cityFilteredProperties.filter((prop) => {
      if (activeFilters.propertyTypes.length > 0) {
        const propTypeId = Number(prop?.property_Type_Id);
        const matchesPropType = activeFilters.propertyTypes.some(
          (filter) => PROPERTY_TYPE_FILTER_TO_ID[filter] === propTypeId
        );
        if (!matchesPropType) return false;
      }

      if (activeFilters.listingTypes.length > 0) {
        const listingLabel = getListingTypeLabel(prop);
        if (!activeFilters.listingTypes.includes(listingLabel)) return false;
      }

      if (activeFilters.bhkTypes.length > 0) {
        const bhk = getBhkBucketFromConfig(prop);
        if (!activeFilters.bhkTypes.includes(bhk)) return false;
      }

      if (activeFilters.negotiableOnly && !isNegotiable(prop)) return false;

      const price = getPriceValue(prop);
      if (price < activeFilters.priceRange.min || price > activeFilters.priceRange.max) return false;

      return true;
    });
  }, [cityFilteredProperties, activeFilters, filtersApplied]);

  const syncFiltersAppliedState = (nextFilters) => {
    setFiltersApplied(hasActiveFilters(nextFilters, availablePriceRange));
  };

  const handleApplyFilters = (nextFilters) => {
    setFilters(nextFilters);
    syncFiltersAppliedState(nextFilters);
  };

  const removeFilterChip = (type, value) => {
    setFilters((current) => {
      const nextFilters = {
        ...current,
        [type]: current[type].filter((item) => item !== value),
      };
      syncFiltersAppliedState(nextFilters);
      return nextFilters;
    });
  };

  const removeNegotiableFilter = () => {
    setFilters((current) => {
      const nextFilters = { ...current, negotiableOnly: false };
      syncFiltersAppliedState(nextFilters);
      return nextFilters;
    });
  };

  const retryInitialLoad = () => {
    setRefreshSeed((current) => current + 1);
    setInitialError("");
    setLoadingInitial(true);
  };

  const retryLoadMore = () => {
    setLoadMoreError("");
    setLoadMoreRetrySeed((current) => current + 1);
  };

  // Auto-load more pages when client-side filtering yields 0 results but more pages exist
  useEffect(() => {
    if (filtersApplied && clientFilteredProperties.length === 0 && properties.length > 0 && properties.length < totalCount && !loadingInitial && !loadingMore && !autoLoadRef.current) {
      autoLoadRef.current = true;
      setPage((current) => current + 1);
    }
    if (loadingMore) {
      autoLoadRef.current = true;
    }
    if (!loadingMore && !loadingInitial && clientFilteredProperties.length > 0) {
      autoLoadRef.current = false;
    }
  }, [filtersApplied, clientFilteredProperties.length, properties.length, totalCount, loadingInitial, loadingMore]);

  const displayProperties = clientFilteredProperties;
  const remainingCount = Math.max(totalCount - properties.length, 0);
  const showEmptyState = !loadingInitial && !initialError && properties.length === 0;
  const showCityEmpty = !loadingInitial && !initialError && properties.length > 0 && cityFilteredProperties.length === 0;
  const showClientFilteredEmpty = !loadingInitial && !initialError && cityFilteredProperties.length > 0 && clientFilteredProperties.length === 0;
  const showGrid = !loadingInitial && !initialError && clientFilteredProperties.length > 0;

  return (
    <div className="search-results-page">

      <section className="search-results-mobile-hero" aria-label="Search summary">
        <div className="search-results-mobile-hero-card">
          <div className="search-results-mobile-hero-top">
            <div className="search-results-mobile-hero-copy">
              <span className="search-results-mobile-kicker">Results</span>
              <h1>{activeQuery || "Browse listings"}</h1>
              
            </div>
            <button
              type="button"
              className="search-results-mobile-refine"
              onClick={() => navigate(mobileRefineHref)}
            >
              <i className="fa fa-sliders-h" aria-hidden="true"></i>
              Refine
            </button>
          </div>

          {filtersApplied && (
            <div className="search-results-mobile-filter-strip" aria-label="Applied filters">
              {filters.locations.map((filter) => (
                <button type="button" key={`mobile-location-${filter}`} onClick={() => removeFilterChip("locations", filter)}>
                  <span>{filter}</span>
                  <i className="fa fa-times" aria-hidden="true"></i>
                </button>
              ))}
              {filters.propertyTypes.map((filter) => (
                <button type="button" key={`mobile-property-${filter}`} onClick={() => removeFilterChip("propertyTypes", filter)}>
                  <span>{filter}</span>
                  <i className="fa fa-times" aria-hidden="true"></i>
                </button>
              ))}
              {filters.listingTypes.map((filter) => (
                <button type="button" key={`mobile-listing-${filter}`} onClick={() => removeFilterChip("listingTypes", filter)}>
                  <span>{filter}</span>
                  <i className="fa fa-times" aria-hidden="true"></i>
                </button>
              ))}
              {filters.bhkTypes.map((filter) => (
                <button type="button" key={`mobile-bhk-${filter}`} onClick={() => removeFilterChip("bhkTypes", filter)}>
                  <span>{filter}</span>
                  <i className="fa fa-times" aria-hidden="true"></i>
                </button>
              ))}
              {filters.negotiableOnly && (
                <button type="button" onClick={removeNegotiableFilter}>
                  <span>Negotiable</span>
                  <i className="fa fa-times" aria-hidden="true"></i>
                </button>
              )}
              {activeQuery && filters.locations.length === 0 && (
                <button type="button" onClick={() => navigate("/search-results")}>
                  <span>"{activeQuery}"</span>
                  <i className="fa fa-times" aria-hidden="true"></i>
                </button>
              )}
            </div>
          )}
        </div>
      </section>

      <div className="search-results-shell">
        <aside className="search-results-sidebar">
          <div className="search-results-sidebar-card search-results-sidebar-filters">
            <FilterModal
              isOpen={isDesktop}
              variant="inline"
              onClose={() => {}}
              onApply={handleApplyFilters}
              options={filterOptions}
              currentFilters={filters}
              selectedCity={selectedCity}
            />
          </div>
        </aside>

        <main className={`search-results-main ${showEmptyState ? "empty" : ""}`}>
          {recentlyViewedData.length > 0 && (
            <section className="sr-recent-section">
              <div className="sr-recent-header">
                <h3>Recently Viewed</h3>
                <span>Pick up where you left off</span>
              </div>
              <div className="sr-recent-row">
                {recentlyViewedData.map((item) => (
                  <button
                    type="button"
                    className="sr-recent-card"
                    key={`sr-recent-${item.id}`}
                    onClick={() => {
                      const user = localStorage.getItem("currentUser");
                      if (user) navigate(`/property/${item.id}`);
                      else setShowLoginPrompt(true);
                    }}
                  >
                    <img
                      src={item.image || "/assets/no-image.jpg"}
                      alt={item.title || "Property"}
                      className="sr-recent-img"
                      onError={(e) => { e.target.src = "/assets/no-image.jpg"; }}
                    />
                    <span className="sr-recent-info">
                      <span className="sr-recent-title">{item.title || "Property"}</span>
                      <span className="sr-recent-meta">
                        <span>{item.price || "Price on request"}</span>
                        <span>{item.location || "Location not specified"}</span>
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            </section>
          )}
          {filtersApplied && (
            <div className="search-active-filters" aria-label="Active filters">
              {filters.locations.map((filter) => (
                <button type="button" key={`location-${filter}`} onClick={() => removeFilterChip("locations", filter)}>
                  <span>{filter}</span>
                  <i className="fa fa-times" aria-hidden="true"></i>
                </button>
              ))}
              {filters.propertyTypes.map((filter) => (
                <button type="button" key={`property-${filter}`} onClick={() => removeFilterChip("propertyTypes", filter)}>
                  <span>{filter}</span>
                  <i className="fa fa-times" aria-hidden="true"></i>
                </button>
              ))}
              {filters.listingTypes.map((filter) => (
                <button type="button" key={`listing-${filter}`} onClick={() => removeFilterChip("listingTypes", filter)}>
                  <span>{filter}</span>
                  <i className="fa fa-times" aria-hidden="true"></i>
                </button>
              ))}
              {filters.bhkTypes.map((filter) => (
                <button type="button" key={`bhk-${filter}`} onClick={() => removeFilterChip("bhkTypes", filter)}>
                  <span>{filter}</span>
                  <i className="fa fa-times" aria-hidden="true"></i>
                </button>
              ))}
              {filters.negotiableOnly && (
                <button type="button" onClick={removeNegotiableFilter}>
                  <span>Negotiable</span>
                  <i className="fa fa-times" aria-hidden="true"></i>
                </button>
              )}
              {activeQuery && filters.locations.length === 0 && (
                <button type="button" onClick={() => navigate("/search-results")}>
                  <span>"{activeQuery}"</span>
                  <i className="fa fa-times" aria-hidden="true"></i>
                </button>
              )}
            </div>
          )}

          {loadingInitial && !initialError ? (
            <section className="search-results-grid search-results-grid-skeleton" aria-label="Loading properties">
              {Array.from({ length: 6 }).map((_, index) => (
                <article className="search-skeleton-card" key={`skeleton-${index}`}>
                  <div className="search-skeleton-image" />
                  <div className="search-skeleton-body">
                    <div className="search-skeleton-line search-skeleton-title" />
                    <div className="search-skeleton-line search-skeleton-price" />
                    <div className="search-skeleton-line search-skeleton-location" />
                    <div className="search-skeleton-tags">
                      <span />
                      <span />
                      <span />
                    </div>
                  </div>
                </article>
              ))}
            </section>
          ) : initialError ? (
            <section className="search-empty-state search-error-state">
              <i className="fa fa-exclamation-triangle"></i>
              <h2>Search results could not load</h2>
              <p>{initialError}</p>
              <button type="button" onClick={retryInitialLoad}>
                Try again
              </button>
            </section>
          ) : showEmptyState ? (
            <section className="search-empty-state">
              <i className="fa fa-search"></i>
              <h2>No matching properties found</h2>
              <p>Try a broader location, remove filters, or search a simpler term like 2 BHK, rent, shop, or the area name.</p>
            </section>
          ) : showCityEmpty ? (
            <section className="search-empty-state">
              <i className="fa fa-map-marker-alt"></i>
              <h2>No properties in {selectedCity}</h2>
              <p>Try selecting a different city or remove the city filter.</p>
            </section>
          ) : showClientFilteredEmpty ? (
            <section className="search-empty-state">
              <i className="fa fa-filter"></i>
              <h2>No properties match your filters</h2>
              <p>Try adjusting or removing some filters to see more results.</p>
            </section>
          ) : showGrid ? (
            <>
              <section className="search-results-grid">
                {displayProperties.map((prop) => (
                  <article className="search-property-card" key={prop.id} onClick={() => {
                    const user = JSON.parse(localStorage.getItem("currentUser") || "null");
                    if (user) { navigate(`/property/${prop.id}`); }
                    else { setShowLoginPrompt(true); }
                  }}>
                    <div className="search-card-image-wrap">
                      <img
                        src={prop.image || PLACEHOLDER_IMAGE}
                        alt={getTitle(prop)}
                        onError={(event) => {
                          event.currentTarget.src = PLACEHOLDER_IMAGE;
                        }}
                      />
                      <span className="search-card-badge">{getListingTypeLabel(prop)}</span>
                      {isNegotiable(prop) && <span className="search-card-negotiable">Negotiable</span>}
                    </div>
                    <div className="search-card-body">
                      <div className="search-card-title-row">
                        <h2>{getTitle(prop)}</h2>
                        <strong>{getPriceText(prop)}</strong>
                      </div>
                      <p className="search-card-location">
                        <i className="fa fa-map-marker-alt"></i>
                        {getAddress(prop)}
                      </p>
                      <div className="search-card-meta">
                        <span>{getPropertyType(prop)}</span>
                        <span>{getBhkBucketFromConfig(prop) || "Details available"}</span>
                        <span>{prop?.built_Up_Area || prop?.Built_Up_Area || prop?.area || prop?.Area || "Area"} sqft</span>
                      </div>
                    </div>
                  </article>
                ))}
              </section>

              <div className="search-results-sentinel-wrap">
                {loadMoreError ? (
                  <div className="search-load-error">
                    <p>{loadMoreError}</p>
                    <button type="button" onClick={retryLoadMore}>
                      Retry
                    </button>
                  </div>
                ) : loadingMore ? (
                  <div className="search-results-loading-more" aria-live="polite">
                    Loading more listings...
                  </div>
                ) : remainingCount > 0 ? (
                  <div ref={sentinelRef} className="search-results-sentinel" aria-hidden="true" />
                ) : (
                  <div className="search-results-end">
                    {selectedCity !== "All Cities" ? `${displayProperties.length} properties in ${selectedCity}` : `Showing all ${displayProperties.length} properties`}
                  </div>
                )}
              </div>
            </>
          ) : null}
        </main>

      </div>

      <GuestLoginModal
        isOpen={showLoginPrompt}
        onClose={() => setShowLoginPrompt(false)}
        title="Login Required"
        message="Please login to view property details."
      />

    </div>
  );
};

export default SearchResults;
