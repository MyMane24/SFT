import React, { useState, useRef, useEffect } from "react";
import { Check, ChevronDown, X } from "lucide-react";

interface ChipSelectorProps {
  label?: string;
  options: { value: string; label: string }[];
  value?: string[];
  onChange?: (values: string[]) => void;
  multiple?: boolean;
  error?: string;
}

export function ChipSelector({ label, options, value = [], onChange, multiple = false, error }: ChipSelectorProps) {
  function toggle(val: string) {
    if (multiple) {
      const next = value.includes(val) ? value.filter((v) => v !== val) : [...value, val];
      onChange?.(next);
    } else {
      onChange?.(value.includes(val) ? [] : [val]);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      {label && <span className="text-sm font-medium text-gray-900">{label}</span>}
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => {
          const selected = value.includes(opt.value);
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => toggle(opt.value)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium border transition-all ${
                selected
                  ? "bg-orange-50 text-orange-700 border-orange-300 shadow-sm"
                  : "bg-white text-gray-600 border-gray-200 hover:border-orange-300 hover:text-orange-600"
              }`}
            >
              {selected && <Check size={14} />}
              {opt.label}
            </button>
          );
        })}
      </div>
      {error && <span className="text-sm text-red-600">{error}</span>}
    </div>
  );
}
