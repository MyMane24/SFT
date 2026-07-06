import React, { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useCity } from "../context/CityContext";
import areas from "../data/areas";
import "../styles/SearchBar.css";

const PROPERTY_TYPES = ["All", "Houses", "Shops", "PGs", "Commercial"];

const SearchBar = () => {
  const navigate = useNavigate();
  const { selectedCity } = useCity();
  const [activeTab, setActiveTab] = useState("All");
  const [location, setLocation] = useState("");
  const [propertyType, setPropertyType] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [typeDropdownOpen, setTypeDropdownOpen] = useState(false);
  const locationRef = useRef(null);
  const suggestionRef = useRef(null);
  const typeDropdownRef = useRef(null);

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    if (tab === "For Sale" && propertyType === "PGs") {
      setPropertyType("");
    }
  };

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (
        suggestionRef.current &&
        !suggestionRef.current.contains(e.target) &&
        locationRef.current &&
        !locationRef.current.contains(e.target)
      ) {
        setShowSuggestions(false);
      }
      if (
        typeDropdownRef.current &&
        !typeDropdownRef.current.contains(e.target)
      ) {
        setTypeDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const query = location.trim().toLowerCase();
    if (query.length < 3) {
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }
    const cityAreas = areas[selectedCity] || [];
    const allAreas = selectedCity === "All Cities"
      ? Object.values(areas).flat()
      : cityAreas;
    const filtered = allAreas
      .filter((a) => a.toLowerCase().includes(query))
      .sort((a, b) => {
        const aStarts = a.toLowerCase().startsWith(query) ? 0 : 1;
        const bStarts = b.toLowerCase().startsWith(query) ? 0 : 1;
        return aStarts - bStarts;
      })
      .slice(0, 4);
    setSuggestions(filtered);
    setShowSuggestions(filtered.length > 0);
  }, [location, selectedCity]);

  const handleSuggestionClick = (area) => {
    setLocation(area);
    setShowSuggestions(false);
  };

  const handleSearch = () => {
    const params = new URLSearchParams();
    if (location.trim()) params.set("q", location.trim());
    if (activeTab === "For Sale") params.set("listing", "Sale");
    if (activeTab === "For Rent") params.set("listing", "Rent");
    if (propertyType) params.set("type", propertyType);
    navigate(`/search-results?${params.toString()}`);
  };

  const availableTypes =
    activeTab === "For Sale"
      ? PROPERTY_TYPES.filter((t) => t !== "PGs")
      : PROPERTY_TYPES;

  return (
    <div className="search-widget">
      <div className="sw-desktop-search">
        <div className="tabs">
          {["All", "For Sale", "For Rent"].map((tab) => (
            <button
              key={tab}
              type="button"
              className={`tab ${activeTab === tab ? "active" : "inactive"}`}
              onClick={() => handleTabChange(tab)}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="search-bar-body">
          <div className="input-group location-group" ref={locationRef}>
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" width="20" height="20">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.243-4.243a8 8 0 1111.314 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            <input
              type="text"
              placeholder="Search by area or locality..."
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              onFocus={() => {
                if (suggestions.length > 0) setShowSuggestions(true);
              }}
            />
            {showSuggestions && (
              <div className="search-suggestions" ref={suggestionRef}>
                {suggestions.map((area) => (
                  <div
                    key={area}
                    className="search-suggestion-item"
                    onClick={() => handleSuggestionClick(area)}
                  >
                    <svg
                      width="14" height="14" viewBox="0 0 24 24"
                      fill="none" stroke="currentColor" strokeWidth="2"
                      strokeLinecap="round" strokeLinejoin="round"
                    >
                      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                      <circle cx="12" cy="10" r="3" />
                    </svg>
                    <span>{area}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="divider"></div>

          <div className="input-group type-group">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" width="20" height="20">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
            </svg>
            <div className="custom-select" ref={typeDropdownRef}>
              <div
                className="custom-select-trigger"
                onClick={() => setTypeDropdownOpen((prev) => !prev)}
              >
                <span className={propertyType ? "selected" : "placeholder"}>
                  {propertyType || "Select Property Type"}
                </span>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              </div>
              {typeDropdownOpen && (
                <div className="custom-select-menu">
                  {availableTypes.map((type) => (
                    <div
                      key={type}
                      className={`custom-select-item ${propertyType === type ? "active" : ""}`}
                      onClick={() => {
                        setPropertyType(type);
                        setTypeDropdownOpen(false);
                      }}
                    >
                      {type}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <button type="button" className="search-btn" onClick={handleSearch}>
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
            Search
          </button>
        </div>
      </div>

      <button
        type="button"
        className="sw-mobile-search"
        onClick={() => navigate("/mobile-search")}
        aria-label="Open mobile search filters"
      >
        <span className="sw-mobile-search-pill">
          <i className="fa fa-map-marker-alt" aria-hidden="true"></i>
          <span className="sw-mobile-search-label">Search Properties</span>
          <span className="sw-mobile-search-btn" aria-hidden="true">
            <svg viewBox="0 0 24 24" className="sw-mobile-search-icon" fill="none">
              <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="2.2" />
              <path d="M16.2 16.2L20 20" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
          </span>
        </span>
      </button>
    </div>
  );
};

export default SearchBar;
