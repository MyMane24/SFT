import React from "react";
import { Check } from "lucide-react";

export interface SelectableOption {
  value: string;
  label: string;
  description?: string;
  icon?: React.ReactNode;
  color?: string;
}

interface SelectableCardGroupProps {
  label?: string;
  description?: string;
  options: SelectableOption[];
  value: string | null;
  onChange: (value: string) => void;
  error?: string;
  required?: boolean;
  layout?: "grid" | "row";
  size?: "lg" | "md" | "sm";
}

const SIZE_STYLES = {
  lg: "p-6 min-h-[120px]",
  md: "p-5 min-h-[100px]",
  sm: "p-4 min-h-[80px]",
};

export function SelectableCardGroup({
  label,
  description,
  options,
  value,
  onChange,
  error,
  required = false,
  layout = "grid",
  size = "md",
}: SelectableCardGroupProps) {
  return (
    <div className="flex flex-col gap-4">
      {label && (
        <div className="flex items-baseline gap-2">
          <span className="text-[15px] font-medium text-gray-900">{label}</span>
          {required && <span className="text-xs text-red-500">*</span>}
          {description && <span className="text-xs text-gray-400">({description})</span>}
        </div>
      )}
      <div
        className={
          layout === "grid"
            ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
            : "flex flex-wrap gap-4"
        }
      >
        {options.map((opt) => {
          const selected = value === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onChange(opt.value)}
              className={`relative flex flex-col items-center justify-center text-center rounded-xl border-2 transition-all duration-200 cursor-pointer ${
                SIZE_STYLES[size]
              } ${
                selected
                  ? "border-orange-400 bg-orange-50/80 shadow-md ring-1 ring-orange-200"
                  : "border-gray-200 bg-white hover:border-orange-300 hover:shadow-sm hover:-translate-y-0.5"
              } ${opt.color || ""}`}
            >
              {selected && (
                <div className="absolute top-3 right-3 w-6 h-6 rounded-full bg-orange-500 flex items-center justify-center">
                  <Check size={14} className="text-white" />
                </div>
              )}
              {opt.icon && (
                <div className={`mb-2 ${selected ? "text-orange-600" : "text-gray-400"}`}>
                  {opt.icon}
                </div>
              )}
              <span
                className={`text-[15px] font-semibold ${
                  selected ? "text-orange-700" : "text-gray-800"
                }`}
              >
                {opt.label}
              </span>
              {opt.description && (
                <span className="text-xs text-gray-400 mt-1 leading-tight">
                  {opt.description}
                </span>
              )}
            </button>
          );
        })}
      </div>
      {error && <span className="text-sm text-red-600">{error}</span>}
    </div>
  );
}
