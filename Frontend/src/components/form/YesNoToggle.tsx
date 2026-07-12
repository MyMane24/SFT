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
      {label && <span className="text-[15px] font-medium text-gray-900">{label}</span>}
      <div className="flex gap-3">
        <button
          type="button"
          onClick={() => onChange(true)}
          className={`inline-flex items-center gap-2 px-6 py-3 rounded-xl text-[15px] font-medium border transition-all min-h-[50px] ${
            value
              ? "bg-green-50 text-green-700 border-green-300 shadow-sm"
              : "bg-white text-gray-500 border-gray-200 hover:border-gray-300"
          }`}
        >
          <Check size={16} />
          {yesLabel}
        </button>
        <button
          type="button"
          onClick={() => onChange(false)}
          className={`inline-flex items-center gap-2 px-6 py-3 rounded-xl text-[15px] font-medium border transition-all min-h-[50px] ${
            !value
              ? "bg-red-50 text-red-700 border-red-300 shadow-sm"
              : "bg-white text-gray-500 border-gray-200 hover:border-gray-300"
          }`}
        >
          <X size={16} />
          {noLabel}
        </button>
      </div>
    </div>
  );
}
