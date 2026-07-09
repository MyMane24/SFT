import React from "react";
import { Check, X } from "lucide-react";

interface YesNoToggleProps {
  label?: string;
  value: boolean;
  onChange: (value: boolean) => void;
  yesLabel?: string;
  noLabel?: string;
}

export function YesNoToggle({ label, value, onChange, yesLabel = "Yes", noLabel = "No" }: YesNoToggleProps) {
  return (
    <div className="flex flex-col gap-2">
      {label && <span className="text-sm font-medium text-gray-900">{label}</span>}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => onChange(true)}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium border transition-all ${
            value
              ? "bg-green-50 text-green-700 border-green-300 shadow-sm"
              : "bg-white text-gray-500 border-gray-200 hover:border-gray-300"
          }`}
        >
          <Check size={14} />
          {yesLabel}
        </button>
        <button
          type="button"
          onClick={() => onChange(false)}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium border transition-all ${
            !value
              ? "bg-red-50 text-red-700 border-red-300 shadow-sm"
              : "bg-white text-gray-500 border-gray-200 hover:border-gray-300"
          }`}
        >
          <X size={14} />
          {noLabel}
        </button>
      </div>
    </div>
  );
}
