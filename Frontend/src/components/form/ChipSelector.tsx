import React from "react";
import { Check } from "lucide-react";

export interface ChipOption {
  value: string;
  label: string;
  icon?: React.ReactNode;
}

interface ChipSelectorProps {
  label?: string;
  options: ChipOption[];
  value?: string[];
  onChange?: (values: string[]) => void;
  multiple?: boolean;
  error?: string;
  disabledValues?: string[];
}

export function ChipSelector({ label, options, value = [], onChange, multiple = false, error, disabledValues = [] }: ChipSelectorProps) {
  function toggle(val: string) {
    if (disabledValues.includes(val)) return;
    if (multiple) {
      const next = value.includes(val) ? value.filter((v) => v !== val) : [...value, val];
      onChange?.(next);
    } else {
      onChange?.(value.includes(val) ? [] : [val]);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      {label && <span className="text-[15px] font-medium text-gray-900">{label}</span>}
      <div className="flex flex-wrap gap-3">
        {options.map((opt) => {
          const selected = value.includes(opt.value);
          const disabled = disabledValues.includes(opt.value);
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => toggle(opt.value)}
              disabled={disabled}
              className={`inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-[15px] font-medium border transition-all min-h-[44px] ${
                selected
                  ? "bg-orange-50 text-orange-700 border-orange-300 shadow-sm"
                  : disabled
                    ? "bg-gray-50 text-gray-300 border-gray-100 cursor-not-allowed"
                    : "bg-white text-gray-600 border-gray-200 hover:border-orange-300 hover:text-orange-600"
              }`}
            >
              {selected && <Check size={16} />}
              {opt.icon && <span className="flex-shrink-0">{opt.icon}</span>}
              {opt.label}
            </button>
          );
        })}
      </div>
      {error && <span className="text-sm text-red-600">{error}</span>}
    </div>
  );
}
