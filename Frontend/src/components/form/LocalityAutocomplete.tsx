import React, { useState, useRef, useEffect, useMemo } from "react";
import { Search, MapPin, Plus, Pencil } from "lucide-react";
import { LOCALITY_DATA, CITIES, findCityForLocality } from "../../data/localities";

interface LocalityAutocompleteProps {
  label?: string;
  value?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  error?: string;
}

export function LocalityAutocomplete({
  label,
  value = "",
  onChange,
  placeholder = "Type locality...",
  error,
}: LocalityAutocompleteProps) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState(value);
  const [selectedCity, setSelectedCity] = useState<string | null>(null);
  const [isCustomCity, setIsCustomCity] = useState(false);
  const [customCityName, setCustomCityName] = useState("");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setInput(value);
    if (value && !selectedCity) {
      const found = findCityForLocality(value);
      if (found) setSelectedCity(found);
    }
  }, [value]);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const filteredLocalities = useMemo(() => {
    if (isCustomCity) return [];
    const pool = selectedCity
      ? LOCALITY_DATA[selectedCity] ?? []
      : Object.values(LOCALITY_DATA).flat();
    const q = input.toLowerCase();
    return pool.filter((l) => l.toLowerCase().includes(q));
  }, [selectedCity, input, isCustomCity]);

  const showCustom = !isCustomCity && input.trim().length > 0 && !filteredLocalities.some((l) => l.toLowerCase() === input.toLowerCase());

  return (
    <div className="flex flex-col gap-2" ref={ref}>
      {label && <span className="text-[15px] font-medium text-gray-900">{label}</span>}

      {/* City selector */}
      <div className="flex flex-wrap gap-2">
        {CITIES.map((city) => (
          <button
            key={city}
            type="button"
            onClick={() => {
              setSelectedCity(selectedCity === city ? null : city);
              setIsCustomCity(false);
              setCustomCityName("");
              setInput("");
              onChange?.("");
            }}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-[13px] font-medium border transition-all min-h-[38px] ${
              selectedCity === city
                ? "bg-orange-50 text-orange-700 border-orange-300"
                : "bg-white text-gray-500 border-gray-200 hover:border-orange-300 hover:text-orange-600"
            }`}
          >
            <MapPin size={14} aria-hidden="true" />
            {city}
          </button>
        ))}
        <button
          type="button"
          onClick={() => {
            setIsCustomCity(!isCustomCity);
            setSelectedCity(null);
            setInput("");
            setCustomCityName("");
            onChange?.("");
          }}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-[13px] font-medium border transition-all min-h-[38px] ${
            isCustomCity
              ? "bg-orange-50 text-orange-700 border-orange-300"
              : "bg-white text-gray-500 border-gray-200 hover:border-orange-300 hover:text-orange-600"
          }`}
        >
          <Pencil size={14} aria-hidden="true" />
          Custom
        </button>
        {selectedCity && (
          <button
            type="button"
            onClick={() => {
              setSelectedCity(null);
              setIsCustomCity(false);
              setCustomCityName("");
              setInput("");
              onChange?.("");
            }}
            className="text-xs text-gray-400 hover:text-gray-600 px-2"
          >
            Clear
          </button>
        )}
        {isCustomCity && (
          <button
            type="button"
            onClick={() => {
              setIsCustomCity(false);
              setCustomCityName("");
              setInput("");
              onChange?.("");
            }}
            className="text-xs text-gray-400 hover:text-gray-600 px-2"
          >
            Clear
          </button>
        )}
      </div>

      {/* Custom city input */}
      {isCustomCity && (
        <div className="flex gap-2">
          <input
            type="text"
            value={customCityName}
            onChange={(e) => setCustomCityName(e.target.value)}
            placeholder="Enter city name..."
            className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 text-gray-900"
          />
          <input
            type="text"
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              onChange?.(customCityName ? `${customCityName} - ${e.target.value}` : e.target.value);
            }}
            placeholder="Enter locality..."
            className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 text-gray-900"
          />
        </div>
      )}

      {/* Search input (only for predefined cities) */}
      {!isCustomCity && (
        <div className="relative">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              setOpen(true);
              onChange?.(e.target.value);
            }}
            onFocus={() => setOpen(true)}
            placeholder={selectedCity ? `Search in ${selectedCity}...` : placeholder}
            className="w-full pl-11 pr-4 py-3 text-base border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent text-gray-900 placeholder:text-[15px] placeholder-gray-400 min-h-[52px]"
          />
        </div>
      )}

      {/* Dropdown */}
      {open && !isCustomCity && (filteredLocalities.length > 0 || showCustom) && (
        <div className="relative z-50">
          <div className="absolute mt-1 w-full bg-white border border-gray-200 rounded-xl shadow-lg max-h-60 overflow-y-auto">
            {filteredLocalities.map((loc) => (
              <button
                key={loc}
                type="button"
                onClick={() => {
                  setInput(loc);
                  setOpen(false);
                  onChange?.(loc);
                }}
                className={`w-full text-left px-4 py-3 text-sm hover:bg-orange-50 transition-colors flex items-center gap-2 ${
                  value === loc ? "bg-orange-50 text-orange-700 font-medium" : "text-gray-700"
                }`}
              >
                <MapPin size={14} className="text-gray-400 flex-shrink-0" />
                {loc}
              </button>
            ))}
            {showCustom && (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onChange?.(input.trim());
                }}
                className="w-full text-left px-4 py-3 text-sm hover:bg-orange-50 transition-colors flex items-center gap-2 text-orange-600 border-t border-gray-100"
              >
                <Plus size={14} className="flex-shrink-0" />
                Use &ldquo;{input.trim()}&rdquo;
              </button>
            )}
          </div>
        </div>
      )}

      {error && <span className="text-sm text-red-600">{error}</span>}
    </div>
  );
}
