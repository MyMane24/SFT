import React from "react";

interface FormLabelProps {
  label: string;
  required?: boolean;
  hint?: string;
}

export function FormLabel({ label, required = false, hint }: FormLabelProps) {
  return (
    <div className="flex items-baseline gap-2">
      <span className="text-[15px] font-medium text-gray-900">
        {label}
        {required && <span className="text-red-500 ml-0.5">*</span>}
      </span>
      {hint && <span className="text-xs text-gray-400">({hint})</span>}
    </div>
  );
}
