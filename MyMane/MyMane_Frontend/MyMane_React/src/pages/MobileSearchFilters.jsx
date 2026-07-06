import React, { useMemo, useState, useRef, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useCity } from "../context/CityContext";
import areas from "../data/areas";
import "../styles/MobileSearchFilters.css";

const DEFAULT_PRICE_RANGE = { min: 0, max: 10000000 };
const MOBILE_PRICE_MAX = 10000000; // 1 crore

const LISTING_OPTIONS = [
  { label: "Buy", value: "Sale" },
  { label: "Rent", value: "Rent" },
  { label: "Lease", value: "Lease" },
];

const PROPERTY_OPTIONS = [
  { label: "House", value: "Houses and Flats" },
  { label: "Shop", value: "Shops" },
  { label: "Commercial", value: "Commercial Land" },
  { label: "PG", value: "PGs" },
];

const BHK_OPTIONS = ["RK", "1 BHK", "2 BHK", "3 BHK", "3+ BHK"];

const getAllAreas = (city) => {
  if (city === "All Cities") return [...new Set(Object.values(areas).flat())];
  return areas[city] || [];
};

const POPULAR_AREAS = {
  "All Cities": ["Angol", "Camp Area", "Mahanthesh Nagar", "Gokul Road", "Akshay Colony"],
  Belagavi: ["Angol", "Camp Area", "Mahanthesh Nagar", "Udyambag", "Tilakwadi"],
  Hubballi: ["Gokul Road", "Akshay Colony", "Prakash Nagar", "Navanagar", "Old Hubli"],
};

const parseList = (searchParams, key) => searchParams.getAll(key).filter(Boolean);

const formatBudgetLabel = (value) => {
  if (value >= 10000000) return "1 Cr";
  if (value >= 100000) return `${Math.round(value / 100000)} L`;
  return value.toLocaleString();
};

const MobileSearchFilters = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { selectedCity } = useCity();
  const [locationSuggestions, setLocationSuggestions] = useState([]);
  const [showLocationSuggestions, setShowLocationSuggestions] = useState(false);
  const locationInputRef = useRef(null);
  const locationSuggestionRef = useRef(null);

  const initialState = useMemo(() => {
    const location = searchParams.get("q") || "";
    const locations = parseList(searchParams, "locations");
    const propertyTypes = parseList(searchParams, "propertyTypes");
    const listingTypes = parseList(searchParams, "listingTypes");
    const bhkTypes = parseList(searchParams, "bhkTypes");
    const negotiableOnly = searchParams.get("negotiableOnly") === "true";
    const minPrice = searchParams.has("minPrice") ? Number(searchParams.get("minPrice")) : DEFAULT_PRICE_RANGE.min;
    const maxPrice = searchParams.has("maxPrice") ? Number(searchParams.get("maxPrice")) : MOBILE_PRICE_MAX;

    return {
      location,
      locations,
      propertyTypes,
      listingTypes,
      bhkTypes,
      negotiableOnly,
      priceRange: {
        min: Number.isNaN(minPrice) ? DEFAULT_PRICE_RANGE.min : minPrice,
        max: Number.isNaN(maxPrice) ? MOBILE_PRICE_MAX : maxPrice,
      },
    };
  }, [searchParams]);

  const [locationQuery, setLocationQuery] = useState(initialState.location);
  const [selectedLocations, setSelectedLocations] = useState(initialState.locations);
  const [selectedPropertyTypes, setSelectedPropertyTypes] = useState(initialState.propertyTypes);
  const [selectedListingTypes, setSelectedListingTypes] = useState(initialState.listingTypes);
  const [selectedBhkTypes, setSelectedBhkTypes] = useState(initialState.bhkTypes);
  const [negotiableOnly, setNegotiableOnly] = useState(initialState.negotiableOnly);
  const [priceRange, setPriceRange] = useState(initialState.priceRange);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (
        locationSuggestionRef.current &&
        !locationSuggestionRef.current.contains(e.target) &&
        locationInputRef.current &&
        !locationInputRef.current.contains(e.target)
      ) {
        setShowLocationSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const query = locationQuery.trim().toLowerCase();
    if (query === "") {
      setLocationSuggestions([]);
      setShowLocationSuggestions(false);
      return;
    }
    const allAreas = getAllAreas(selectedCity);
    const filtered = allAreas
      .filter((a) => a.toLowerCase().includes(query))
      .sort((a, b) => {
        const aStarts = a.toLowerCase().startsWith(query) ? 0 : 1;
        const bStarts = b.toLowerCase().startsWith(query) ? 0 : 1;
        return aStarts - bStarts;
      });
    setLocationSuggestions(filtered);
    setShowLocationSuggestions(filtered.length > 0);
  }, [locationQuery, selectedCity]);

  const toggleSelection = (current, value, setter) => {
    setter(
      current.includes(value)
        ? current.filter((item) => item !== value)
        : [...current, value]
    );
  };

  const applySearch = () => {
    const params = new URLSearchParams();
    if (locationQuery.trim()) params.set("q", locationQuery.trim());
    selectedLocations.forEach((value) => params.append("locations", value));
    selectedPropertyTypes.forEach((value) => params.append("propertyTypes", value));
    selectedListingTypes.forEach((value) => params.append("listingTypes", value));
    selectedBhkTypes.forEach((value) => params.append("bhkTypes", value));
    if (negotiableOnly) params.set("negotiableOnly", "true");
    if (priceRange.min > DEFAULT_PRICE_RANGE.min) params.set("minPrice", String(priceRange.min));
    if (priceRange.max < MOBILE_PRICE_MAX) params.set("maxPrice", String(priceRange.max));

    navigate(`/search-results?${params.toString()}`);
  };

  const citySuggestions = getAllAreas(selectedCity);
  const popularAreas = POPULAR_AREAS[selectedCity] || citySuggestions.slice(0, 5);
  const budgetProgress = ((priceRange.max - DEFAULT_PRICE_RANGE.min) / (MOBILE_PRICE_MAX - DEFAULT_PRICE_RANGE.min)) * 100;

  return (
    <div className="mobile-search-page">
      <div className="mobile-search-shell">
        <header className="mobile-search-topbar">
          <button type="button" className="mobile-search-back" onClick={() => navigate(-1)} aria-label="Go back">
            <i className="fa fa-arrow-left"></i>
          </button>
          <button type="button" className="mobile-search-city-pill" onClick={() => navigate("/home")} aria-label="Current city">
            <i className="fa fa-map-marker-alt"></i>
            <span>Properties in <strong>{selectedCity}</strong></span>
          </button>
        </header>

        <main className="mobile-search-content">
          <section className="mobile-search-card">
            <div className="mobile-search-eyebrow">Premium Search</div>
            <p>Enter a location, refine the basics, and jump to results with one clean action.</p>
            <div className="mobile-search-input" ref={locationInputRef}>
              <i className="fa fa-search" aria-hidden="true"></i>
              <input
                type="text"
                value={locationQuery}
                onChange={(e) => setLocationQuery(e.target.value)}
                placeholder='Search by "Landmark"'
                aria-label="Search by location"
                onFocus={() => {
                  if (locationSuggestions.length > 0) setShowLocationSuggestions(true);
                }}
              />
              {showLocationSuggestions && (
                <div className="mobile-search-suggestions" ref={locationSuggestionRef}>
                  {locationSuggestions.map((area) => (
                    <div
                      key={area}
                      className="mobile-search-suggestion-item"
                      onClick={() => {
                        setLocationQuery(area);
                        setShowLocationSuggestions(false);
                      }}
                    >
                      <i className="fa fa-map-marker-alt"></i>
                      <span>{area}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          <section className="mobile-search-section">
            <div className="mobile-search-section-header">
              <h2>Quick Picks</h2>
            </div>
            <div className="mobile-chip-row">
              {LISTING_OPTIONS.map((option) => (
                <button
                  type="button"
                  key={option.value}
                  className={`mobile-chip ${selectedListingTypes.includes(option.value) ? "active" : ""}`}
                  onClick={() => toggleSelection(selectedListingTypes, option.value, setSelectedListingTypes)}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </section>

          <section className="mobile-search-section">
            <div className="mobile-search-section-header">
              <h2>Property Type</h2>
            </div>
            <div className="mobile-chip-row">
              {PROPERTY_OPTIONS.map((option) => (
                <button
                  type="button"
                  key={option.value}
                  className={`mobile-chip ${selectedPropertyTypes.includes(option.value) ? "active" : ""}`}
                  onClick={() => toggleSelection(selectedPropertyTypes, option.value, setSelectedPropertyTypes)}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </section>

          <section className="mobile-search-section">
            <div className="mobile-search-section-header">
              <h2>BHK</h2>
            </div>
            <div className="mobile-chip-row">
              {BHK_OPTIONS.map((option) => (
                <button
                  type="button"
                  key={option}
                  className={`mobile-chip ${selectedBhkTypes.includes(option) ? "active" : ""}`}
                  onClick={() => toggleSelection(selectedBhkTypes, option, setSelectedBhkTypes)}
                >
                  {option}
                </button>
              ))}
            </div>
          </section>

          <section className="mobile-search-section">
            <div className="mobile-search-section-header">
              <h2>Popular Areas</h2>
            </div>
            <div className="mobile-chip-row">
              {popularAreas.map((area) => (
                <button
                  type="button"
                  key={area}
                  className={`mobile-chip ${selectedLocations.includes(area) ? "active" : ""}`}
                  onClick={() => toggleSelection(selectedLocations, area, setSelectedLocations)}
                >
                  {area}
                </button>
              ))}
            </div>
          </section>

          <section className="mobile-search-section">
            <div className="mobile-search-section-header">
              <h2>More Filters</h2>
            </div>
            <label className="mobile-toggle-row">
              <span className="mobile-toggle-control">
                <input
                  type="checkbox"
                  checked={negotiableOnly}
                  onChange={(e) => setNegotiableOnly(e.target.checked)}
                />
                <span className="mobile-toggle-track" aria-hidden="true">
                  <span className="mobile-toggle-thumb" />
                </span>
              </span>
              <span>Negotiable only</span>
            </label>

            <div className="mobile-range-card">
              <div className="mobile-range-labels">
                <span>Budget</span>
                <strong>Up to {formatBudgetLabel(priceRange.max)}</strong>
              </div>
              <div className="mobile-range-slider-wrap">
                <div
                  className="mobile-range-slider-fill"
                  style={{ width: `${budgetProgress}%` }}
                  aria-hidden="true"
                />
                <input
                  type="range"
                  className="mobile-range-slider"
                  min={DEFAULT_PRICE_RANGE.min}
                  max={MOBILE_PRICE_MAX}
                  value={priceRange.max}
                  step={50000}
                  onChange={(e) =>
                    setPriceRange((current) => ({
                      ...current,
                      max: Number(e.target.value),
                    }))
                  }
                />
              </div>
              <div className="mobile-range-footer">
                <span>{formatBudgetLabel(priceRange.min)}</span>
                <span>{formatBudgetLabel(priceRange.max)}</span>
              </div>
            </div>
          </section>
        </main>

        <footer className="mobile-search-footer">
          <button type="button" className="mobile-search-cta" onClick={applySearch}>
            Search
            <i className="fa fa-arrow-right"></i>
          </button>
        </footer>
      </div>
    </div>
  );
};

export default MobileSearchFilters;
