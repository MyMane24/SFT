import React, { useState, useRef, useEffect } from "react";
import { Users, ChevronDown } from "lucide-react";

interface OccupantsStepperProps {
  value?: string;
  onChange?: (value: string) => void;
  error?: string;
}

function parseValue(v: string | undefined): { adults: number; children: number } {
  if (!v) return { adults: 0, children: 0 };
  const parts = v.split("+");
  return {
    adults: Math.max(0, parseInt(parts[0], 10) || 0),
    children: Math.max(0, parseInt(parts[1], 10) || 0),
  };
}

function OccupantSelect({
  value,
  onChange,
  options,
  placeholder,
}: {
  value: number;
  onChange: (v: number) => void;
  options: number[];
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(-1);
  const ref = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const filtered = query ? options.filter((n) => String(n).includes(query)) : options;

  function handleSelect(n: number) {
    onChange(n);
    setQuery(String(n));
    setOpen(false);
    setActiveIndex(-1);
    inputRef.current?.focus();
  }

  function handleInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const raw = e.target.value.replace(/\D/g, "").replace(/^0+(?!$)/, "");
    setQuery(raw);
    const num = raw === "" ? 0 : parseInt(raw, 10);
    onChange(num);
    if (!open) setOpen(true);
    setActiveIndex(-1);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, filtered.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, -1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (activeIndex >= 0 && filtered[activeIndex] !== undefined) {
        handleSelect(filtered[activeIndex]);
      } else if (query) {
        const num = parseInt(query, 10);
        if (!isNaN(num)) handleSelect(num);
      }
      setOpen(false);
    } else if (e.key === "Escape") {
      setOpen(false);
      inputRef.current?.blur();
    }
  }

  const activeValue = activeIndex >= 0 ? filtered[activeIndex] : undefined;

  return (
    <div className="relative" ref={ref}>
      <div className="relative">
        <input
          ref={inputRef}
          type="text"
          inputMode="numeric"
          value={query || String(value)}
          onChange={handleInputChange}
          onFocus={(e) => { setOpen(true); e.target.select(); }}
          onBlur={() => setQuery("")}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="w-full px-4 py-2.5 pr-10 text-base border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent text-gray-900 min-h-[44px]"
        />
        <ChevronDown
          size={16}
          className={`absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none transition-transform ${open ? "rotate-180" : ""}`}
        />
      </div>
      {open && (
        <div className="absolute z-50 mt-1 w-full bg-white border border-gray-200 rounded-xl shadow-lg max-h-48 overflow-y-auto">
          {filtered.length === 0 ? (
            <p className="px-3 py-4 text-sm text-gray-400 text-center">
              {query && !options.some((o) => String(o) === query)
                ? `Use "${query}"`
                : "No options"}
            </p>
          ) : (
            filtered.map((n, i) => (
              <button
                key={n}
                type="button"
                onClick={() => handleSelect(n)}
                onMouseEnter={() => setActiveIndex(i)}
                className={`w-full text-left px-4 py-2.5 text-[15px] transition-colors ${
                  i === activeIndex ? "bg-orange-50" : ""
                } ${
                  n === value ? "bg-orange-50 text-orange-700 font-semibold" : "text-gray-700"
                }`}
              >
                {n}
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}

export function OccupantsStepper({ value, onChange, error }: OccupantsStepperProps) {
  const { adults, children } = parseValue(value);

  function handleAdults(v: number) {
    onChange?.(`${v}+${children}`);
  }

  function handleChildren(v: number) {
    onChange?.(`${adults}+${v}`);
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2 text-[15px] font-medium text-gray-900">
        <Users size={18} className="text-gray-400" aria-hidden="true" />
        Number of Occupants
      </div>
      <div className="flex flex-col gap-3 max-w-xs">
        <div className="flex items-center gap-3">
          <label className="text-[15px] font-medium text-gray-700 min-w-[65px]">
            Adults
          </label>
          <div className="flex-1 max-w-[160px]">
            <OccupantSelect
              value={adults}
              onChange={handleAdults}
              options={[1, 2, 3, 4, 5, 6, 7, 8, 9, 10]}
              placeholder="0"
            />
          </div>
        </div>
        <div className="flex items-center gap-3">
          <label className="text-[15px] font-medium text-gray-700 min-w-[65px]">
            Children
          </label>
          <div className="flex-1 max-w-[160px]">
            <OccupantSelect
              value={children}
              onChange={handleChildren}
              options={[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]}
              placeholder="0"
            />
          </div>
        </div>
      </div>
      <p className="text-xs text-gray-400">Stored as: {adults}+{children}</p>
      {error && <span className="text-sm text-red-600">{error}</span>}
    </div>
  );
}
