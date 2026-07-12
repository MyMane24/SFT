import React, { useState, useRef, useEffect } from "react";
import { Search } from "lucide-react";

interface AutocompleteInputProps {
  label?: string;
  suggestions: string[];
  value?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  error?: string;
}

export function AutocompleteInput({ label, suggestions, value = "", onChange, placeholder = "Type...", error }: AutocompleteInputProps) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState(value);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const filtered = suggestions.filter((s) => s.toLowerCase().includes(input.toLowerCase()));

  return (
    <div className="flex flex-col gap-2" ref={ref}>
      {label && <span className="text-[15px] font-medium text-gray-900">{label}</span>}
      <div className="relative">
        <div className="relative">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={input}
            onChange={(e) => { setInput(e.target.value); setOpen(true); onChange?.(e.target.value); }}
            onFocus={() => setOpen(true)}
            placeholder={placeholder}
            className="w-full pl-11 pr-4 py-3 text-base border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent text-gray-900 placeholder:text-[15px] placeholder-gray-400 min-h-[52px]"
          />
        </div>
        {open && filtered.length > 0 && (
          <div className="absolute z-50 mt-1 w-full bg-white border border-gray-200 rounded-xl shadow-lg max-h-60 overflow-y-auto">
            {filtered.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => { setInput(s); setOpen(false); onChange?.(s); }}
                className="w-full text-left px-4 py-3 text-sm hover:bg-orange-50 transition-colors text-gray-700"
              >
                {s}
              </button>
            ))}
          </div>
        )}
      </div>
      {error && <span className="text-sm text-red-600">{error}</span>}
    </div>
  );
}
