import { Search, ChevronDown } from "lucide-react";

export function LeadFilterBar() {
  return (
    <div className="bg-white rounded-lg border border-gray-200 shadow-sm px-4 py-3">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-xs">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search leads..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-gray-300 rounded-lg bg-gray-50 focus:outline-none focus:ring-1 focus:ring-orange-400 focus:border-orange-400"
            readOnly
          />
        </div>

        <select
          className="text-sm border border-gray-300 rounded-lg bg-gray-50 px-3 py-2 text-gray-500 cursor-not-allowed"
          disabled
        >
          <option>Touchpoint</option>
        </select>

        <select
          className="text-sm border border-gray-300 rounded-lg bg-gray-50 px-3 py-2 text-gray-500 cursor-not-allowed"
          disabled
        >
          <option>Sort By</option>
        </select>

        <select
          className="text-sm border border-gray-300 rounded-lg bg-gray-50 px-3 py-2 text-gray-500 cursor-not-allowed"
          disabled
        >
          <option>Assigned FE</option>
        </select>

        <div className="relative">
          <input
            type="text"
            placeholder="Date Range"
            className="text-sm border border-gray-300 rounded-lg bg-gray-50 px-3 py-2 text-gray-500 w-32 cursor-not-allowed"
            readOnly
          />
          <ChevronDown size={14} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
        </div>

        <select
          className="text-sm border border-gray-300 rounded-lg bg-gray-50 px-3 py-2 text-gray-500 cursor-not-allowed"
          disabled
        >
          <option>Lead Stage</option>
        </select>
      </div>
    </div>
  );
}
