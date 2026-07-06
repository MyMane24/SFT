import React, { useState, useEffect } from "react";
import { formatPriceCompact } from "../utils/formatNumber";
import "../styles/FilterModal.css";

const FilterModal = ({ isOpen, onClose, onApply, options, currentFilters, variant = "modal", selectedCity, matchCount }) => {
  // Local state for the modal (isolated from Home)
  const [localFilters, setLocalFilters] = useState(currentFilters);
  const [areaSearchQuery, setAreaSearchQuery] = useState("");
  const [suggestedAreas, setSuggestedAreas] = useState([]);

  // Sync local state when modal opens or parent filters change
  useEffect(() => {
    if (isOpen) {
      setLocalFilters(currentFilters);
    }
  }, [isOpen, currentFilters]);

  // Handle Area Search Suggestions
  useEffect(() => {
    if (areaSearchQuery.trim() === "") {
      setSuggestedAreas([]);
    } else {
      const filtered = (options.locations || []).filter((l) =>
        l.toLowerCase().includes(areaSearchQuery.toLowerCase())
      );
      setSuggestedAreas(filtered);
    }
  }, [areaSearchQuery, options.locations]);

  const addAreaToFilter = (area) => {
    if (!localFilters.locations.includes(area)) {
      setLocalFilters((prev) => ({
        ...prev,
        locations: [...prev.locations, area],
      }));
    }
    setAreaSearchQuery("");
    setSuggestedAreas([]);
  };

  const removeArea = (area) => {
    setLocalFilters((prev) => ({
      ...prev,
      locations: prev.locations.filter((a) => a !== area),
    }));
  };

  const handleFilterChange = (type, value) => {
    if (type === "priceRange") {
      setLocalFilters((prev) => ({ ...prev, priceRange: value }));
    } else if (type === "negotiableOnly") {
      setLocalFilters((prev) => ({ ...prev, negotiableOnly: value }));
    } else {
      setLocalFilters((prev) => {
        const current = prev[type];
        return {
          ...prev,
          [type]: current.includes(value)
            ? current.filter((i) => i !== value)
            : [...current, value],
        };
      });
    }
  };

  const formatPrice = (price) => {
    return formatPriceCompact(price);
  };

  // Check if changes were made compared to what is currently applied in Home
  const hasChanges = () => {
    const sortArr = (arr) => [...arr].sort();
    
    const locationsMatch = JSON.stringify(sortArr(localFilters.locations)) === JSON.stringify(sortArr(currentFilters.locations));
    const typesMatch = JSON.stringify(sortArr(localFilters.propertyTypes)) === JSON.stringify(sortArr(currentFilters.propertyTypes));
    const listingTypesMatch = JSON.stringify(sortArr(localFilters.listingTypes || [])) === JSON.stringify(sortArr(currentFilters.listingTypes || []));
    const bhkMatch = JSON.stringify(sortArr(localFilters.bhkTypes)) === JSON.stringify(sortArr(currentFilters.bhkTypes));
    const priceMatch = localFilters.priceRange.min === currentFilters.priceRange.min && localFilters.priceRange.max === currentFilters.priceRange.max;
    const negotiableMatch = (localFilters.negotiableOnly || false) === (currentFilters.negotiableOnly || false);

    return !(locationsMatch && typesMatch && listingTypesMatch && bhkMatch && priceMatch && negotiableMatch);
  };

  const activeFilterCount = () => {
    let count = 0;
    if (localFilters.locations.length > 0) count++;
    if (localFilters.propertyTypes.length > 0) count++;
    if (localFilters.bhkTypes.length > 0) count++;
    if ((localFilters.listingTypes || []).length > 0) count++;
    if (localFilters.negotiableOnly) count++;
    const isPriceDefault = localFilters.priceRange.min === options.priceRange.min && localFilters.priceRange.max === options.priceRange.max;
    if (!isPriceDefault) count++;
    return count;
  };

  const getResetFilters = () => ({
    locations: [],
    propertyTypes: [],
    listingTypes: [],
    bhkTypes: [],
    negotiableOnly: false,
    priceRange: options.priceRange, // Reset to default bounds
  });

  const handleReset = () => {
    const resetFilters = getResetFilters();
    setLocalFilters(resetFilters);
    setAreaSearchQuery("");
    setSuggestedAreas([]);
    onApply(resetFilters);
  };

  const handleApply = () => {
    onApply(localFilters);
    onClose();
  };

  // Price Slider Gradient Calculation
  const min = options.priceRange.min || 0;
  const max = options.priceRange.max || 10000000;
  const currentMax = localFilters.priceRange.max;
  const percentage = max > min ? ((currentMax - min) / (max - min)) * 100 : 0;
  const isInline = variant === "inline";

  const pricePresets = [
    { label: `Under ${formatPrice(2000000)}`, min, max: 2000000 },
    { label: `${formatPrice(2000000)} — ${formatPrice(5000000)}`, min: 2000000, max: 5000000 },
    { label: `${formatPrice(5000000)} — ${formatPrice(10000000)}`, min: 5000000, max: 10000000 },
    { label: `Above ${formatPrice(10000000)}`, min: 10000000, max },
  ];

  if (!isOpen && !isInline) return null;

  return (
    <div className={isInline ? "filter-modal-overlay filter-modal-inline" : "filter-modal-overlay"}>
      <div className="filter-modal">
        <div className="filter-modal-header">
          <h2>
            {selectedCity && selectedCity !== "All Cities" ? `Filters — Properties in ${selectedCity}` : "Filters"}
            {activeFilterCount() > 0 && <span className="filter-badge">{activeFilterCount()} active</span>}
          </h2>
          <div className="filter-header-actions">
            <button className="reset-btn" onClick={handleReset}>Reset</button>
            <button
              className="apply-btn"
              onClick={handleApply}
              disabled={areaSearchQuery.trim().length > 0 || !hasChanges()}
            >
              Apply Filters
            </button>
            <button className="close-btn" onClick={onClose}>x</button>
          </div>
        </div>

        <div className="filter-sections">
          {/* --- Area Search --- */}
          <div className="filter-section">
            <h3>Search Areas</h3>
            <div className="area-search-container">
              <span className="area-search-icon">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8"/>
                  <line x1="21" y1="21" x2="16.65" y2="16.65"/>
                </svg>
              </span>
              <input
                type="text"
                placeholder="Type to search areas..."
                value={areaSearchQuery}
                onChange={(e) => setAreaSearchQuery(e.target.value)}
                className="area-search-input"
              />
              {suggestedAreas.length > 0 && (
                <div className="area-suggestions">
                  {suggestedAreas.map((area) => (
                    <div key={area} className="area-suggestion-item" onClick={() => addAreaToFilter(area)}>
                      {area}
                    </div>
                  ))}
                </div>
              )}
            </div>
            {localFilters.locations.length > 0 && (
              <div className="selected-areas-box">
                <div className="selected-areas-list">
                  {localFilters.locations.map((area) => (
                    <div key={area} className="selected-area-chip">
                      {area}
                      <button type="button" className="remove-area-btn" onClick={() => removeArea(area)}>x</button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* --- Property Types --- */}
          <div className="filter-section">
            <h3>Property Types</h3>
            <div className="filter-options">
              {options.propertyTypes.map((type) => (
                <label key={type} className="filter-option">
                  <input
                    type="checkbox"
                    checked={localFilters.propertyTypes.includes(type)}
                    onChange={() => handleFilterChange("propertyTypes", type)}
                  />
                  <span>{type}</span>
                </label>
              ))}
            </div>
          </div>

          {/* --- BHK Types --- */}
          <div className="filter-section">
            <h3>BHK Types</h3>
            <div className="filter-options">
              {options.bhkTypes.map((bhk) => (
                <label key={bhk} className="filter-option">
                  <input
                    type="checkbox"
                    checked={localFilters.bhkTypes.includes(bhk)}
                    onChange={() => handleFilterChange("bhkTypes", bhk)}
                  />
                  <span>{bhk}</span>
                </label>
              ))}
            </div>
          </div>

          {/* --- Listing Types --- */}
          <div className="filter-section">
            <h3>Listing Types</h3>
            <div className="filter-options">
              {(options.listingTypes || []).map((listingType) => (
                <label key={listingType} className="filter-option">
                  <input
                    type="checkbox"
                    checked={(localFilters.listingTypes || []).includes(listingType)}
                    onChange={() => handleFilterChange("listingTypes", listingType)}
                  />
                  <span>{listingType}</span>
                </label>
              ))}
            </div>
          </div>

          {/* --- Negotiable --- */}
          <div className="filter-section">
            <h3>Pricing</h3>
            <div className="filter-options">
              <label className="filter-option">
                <input
                  type="checkbox"
                  checked={!!localFilters.negotiableOnly}
                  onChange={(e) => handleFilterChange("negotiableOnly", e.target.checked)}
                />
                <span>Negotiable Only</span>
              </label>
            </div>
          </div>

          {/* --- Price Range --- */}
          <div className="filter-section">
            <h3>Price Range</h3>
            <div className="price-range">
              <input
                type="range"
                min={min}
                max={max}
                value={currentMax}
                onChange={(e) =>
                  handleFilterChange("priceRange", {
                    ...localFilters.priceRange,
                    max: parseInt(e.target.value),
                  })
                }
                className="price-slider"
                style={{
                  background: `linear-gradient(to right, #ff7e5f 0%, #ff7e5f ${percentage}%, #e0e0e0 ${percentage}%, #e0e0e0 100%)`,
                }}
              />
              <div className="price-labels">
                <span>{formatPrice(localFilters.priceRange.min)}</span>
                <span>{formatPrice(localFilters.priceRange.max)}</span>
              </div>
              <div className="price-presets">
                {pricePresets.map((p) => (
                  <button
                    key={p.label}
                    className={`price-preset-btn${localFilters.priceRange.min === p.min && localFilters.priceRange.max === p.max ? ' active' : ''}`}
                    onClick={() => handleFilterChange("priceRange", { min: p.min, max: p.max })}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {matchCount !== undefined && (
          <div className="filter-actions-sticky">
            <span className="match-count">{matchCount} propert{matchCount === 1 ? 'y' : 'ies'} match</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default FilterModal;
