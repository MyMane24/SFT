import React from "react";

interface SectionCardProps {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export function SectionCard({ title, description, icon, children, className = "" }: SectionCardProps) {
  return (
    <div className={`bg-white rounded-xl border border-gray-200/80 shadow-sm ${className}`}>
      <div className="flex items-center gap-2 px-4 py-2 border-b border-gray-100 bg-gray-50/60 rounded-t-xl">
        {icon && <span className="text-orange-400 flex-shrink-0">{icon}</span>}
        <div>
          <h4 className="text-[13px] font-semibold text-gray-800 leading-tight">{title}</h4>
          {description && <p className="text-[11px] text-gray-400 mt-0.5 leading-tight">{description}</p>}
        </div>
      </div>
      <div className="px-4 py-3.5 space-y-3">
        {children}
      </div>
    </div>
  );
}
