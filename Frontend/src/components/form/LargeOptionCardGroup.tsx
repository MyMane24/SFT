import React from "react";
import { CheckCircle } from "lucide-react";

export interface LargeOption {
  value: string;
  label: string;
  description?: string;
  icon?: React.ReactNode;
}

interface LargeOptionCardGroupProps {
  options: LargeOption[];
  value: string | null;
  onChange: (value: string) => void;
  locked?: boolean;
  error?: string;
  required?: boolean;
}

export function LargeOptionCardGroup({ options, value, onChange, locked, error, required }: LargeOptionCardGroupProps) {
  if (locked && value) {
    const selected = options.find((o) => o.value === value);
    if (!selected) return null;

    return (
      <div>
        <div className="max-w-sm">
          <div className="flex items-center gap-5 p-6 rounded-xl border-2 border-orange-300 bg-orange-50 opacity-80 select-none">
            <span className="flex-shrink-0 w-12 h-12 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center">
              {selected.icon}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[15px] font-bold text-gray-900">{selected.label}</p>
              {selected.description && (
                <p className="text-sm text-gray-500 mt-0.5">{selected.description}</p>
              )}
            </div>
            <CheckCircle size={18} className="text-orange-500 flex-shrink-0" />
          </div>
        </div>
        {error && <p className="text-xs text-red-600 mt-1">{error}</p>}
      </div>
    );
  }

  const isSingleColumn = options.length <= 2;

  return (
    <div>
      <div className={`grid gap-3 ${isSingleColumn ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1 sm:grid-cols-3"}`}>
        {options.map((opt) => {
          const isSelected = value === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onChange(opt.value)}
              aria-pressed={isSelected}
              className={`
                flex items-center gap-5 p-6 rounded-xl border-2 text-left transition-all duration-200 cursor-pointer min-h-[100px]
                focus:outline-none focus:ring-2 focus:ring-orange-400/40
                ${isSelected
                  ? "border-orange-500 bg-orange-50 shadow-sm"
                  : "border-gray-200 bg-white hover:border-gray-300 hover:shadow-sm hover:-translate-y-0.5"
                }
              `}
            >
              <span className={`flex-shrink-0 w-12 h-12 rounded-xl flex items-center justify-center transition-colors ${
                isSelected ? "bg-orange-100 text-orange-600" : "bg-gray-100 text-gray-400"
              }`}>
                {opt.icon}
              </span>
              <div className="min-w-0 flex-1">
                <p className={`text-[15px] font-bold transition-colors ${isSelected ? "text-gray-900" : "text-gray-700"}`}>
                  {opt.label}
                </p>
                {opt.description && (
                  <p className={`text-sm mt-0.5 transition-colors ${isSelected ? "text-gray-600" : "text-gray-400"}`}>
                    {opt.description}
                  </p>
                )}
              </div>
              {isSelected && (
                <CheckCircle size={18} className="text-orange-500 flex-shrink-0" />
              )}
            </button>
          );
        })}
      </div>
      {error && <p className="text-xs text-red-600 mt-1">{error}</p>}
    </div>
  );
}
