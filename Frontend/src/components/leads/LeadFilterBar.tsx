import { Search, X } from "lucide-react";

export interface FilterValues {
  search: string;
  stage: string;
  sortBy: string;
  assignedFE: string;
}

interface LeadFilterBarProps {
  filters: FilterValues;
  onChange: (filters: FilterValues) => void;
  stageOptions?: string[];
  feOptions?: string[];
  sortOptions?: { label: string; value: string }[];
}

export function LeadFilterBar({
  filters,
  onChange,
  stageOptions = [],
  feOptions = [],
  sortOptions = [
    { label: "Newest First", value: "newest" },
    { label: "Oldest First", value: "oldest" },
    { label: "Name A-Z", value: "name_asc" },
    { label: "Name Z-A", value: "name_desc" },
  ],
}: LeadFilterBarProps) {
  const update = (patch: Partial<FilterValues>) => {
    onChange({ ...filters, ...patch });
  };

  const hasFilters = filters.search || filters.stage || filters.sortBy || filters.assignedFE;

  return (
    <div className="bg-white rounded-lg border border-gray-200 shadow-sm px-4 py-3">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-xs">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={filters.search}
            onChange={(e) => update({ search: e.target.value })}
            placeholder="Search by name, phone, or ID..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-gray-300 rounded-lg bg-gray-50 focus:outline-none focus:ring-1 focus:ring-blue-400 focus:border-blue-400 transition-colors"
          />
        </div>

        <select
          value={filters.stage}
          onChange={(e) => update({ stage: e.target.value })}
          className="text-sm border border-gray-300 rounded-lg bg-gray-50 px-3 py-2 text-gray-700 focus:outline-none focus:ring-1 focus:ring-blue-400 cursor-pointer"
        >
          <option value="">All Stages</option>
          {stageOptions.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>

        <select
          value={filters.assignedFE}
          onChange={(e) => update({ assignedFE: e.target.value })}
          className="text-sm border border-gray-300 rounded-lg bg-gray-50 px-3 py-2 text-gray-700 focus:outline-none focus:ring-1 focus:ring-blue-400 cursor-pointer"
        >
          <option value="">All Team</option>
          {feOptions.map((fe) => (
            <option key={fe} value={fe}>{fe}</option>
          ))}
        </select>

        <select
          value={filters.sortBy}
          onChange={(e) => update({ sortBy: e.target.value })}
          className="text-sm border border-gray-300 rounded-lg bg-gray-50 px-3 py-2 text-gray-700 focus:outline-none focus:ring-1 focus:ring-blue-400 cursor-pointer"
        >
          {sortOptions.map((opt) => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>

        {hasFilters && (
          <button
            onClick={() => onChange({ search: "", stage: "", sortBy: "", assignedFE: "" })}
            className="flex items-center gap-1 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 rounded-lg transition-colors"
          >
            <X size={14} />
            Clear
          </button>
        )}
      </div>
    </div>
  );
}
