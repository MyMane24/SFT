import React, { useMemo } from "react";
import { Building2, ParkingSquare, Maximize2, ChevronDown, ChevronUp, Package, Compass } from "lucide-react";
import { filterInventory, FilteredInventory } from "../../utils/inventoryFilter";
import { InventoryUnit } from "../../data/inventoryUnits";

interface InventorySidebarProps {
  values: Record<string, any>;
}

const UNIT_TYPE_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  "2 BHK": { bg: "bg-blue-50", text: "text-blue-700", border: "border-blue-200" },
  "3 BHK": { bg: "bg-emerald-50", text: "text-emerald-700", border: "border-emerald-200" },
  "4 BHK": { bg: "bg-purple-50", text: "text-purple-700", border: "border-purple-200" },
  SHOP: { bg: "bg-amber-50", text: "text-amber-700", border: "border-amber-200" },
};

function UnitCard({ unit }: { unit: InventoryUnit }) {
  const colors = UNIT_TYPE_COLORS[unit.unitType] ?? { bg: "bg-gray-50", text: "text-gray-700", border: "border-gray-200" };

  return (
    <div className={`flex items-center gap-3 px-3 py-2 rounded-lg border ${colors.border} ${colors.bg} hover:shadow-sm transition-shadow`}>
      <div className="flex flex-col items-center min-w-[44px]">
        <span className={`text-[13px] font-bold ${colors.text}`}>{unit.unitNo}</span>
        <span className="text-[10px] text-gray-400 font-medium">F{unit.floorNo}</span>
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <span className={`text-[11px] font-semibold px-1.5 py-0.5 rounded ${colors.bg} ${colors.text} border ${colors.border}`}>
            {unit.unitType}
          </span>
        </div>
        <div className="flex items-center gap-2 mt-0.5 text-[11px] text-gray-500">
          <span className="flex items-center gap-0.5">
            <Maximize2 size={10} />
            {unit.carpetArea} sqft
          </span>
          {unit.facing && (
            <span className="flex items-center gap-0.5">
              <Compass size={10} />
              {unit.facing}
            </span>
          )}
          {unit.parkingLots > 0 && unit.parkingLots < 10 && (
            <span className="flex items-center gap-0.5">
              <ParkingSquare size={10} />
              {unit.parkingLots}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export function InventorySidebar({ values }: InventorySidebarProps) {
  const [collapsed, setCollapsed] = React.useState(false);
  const [showAll, setShowAll] = React.useState(false);

  const result: FilteredInventory = useMemo(() => filterInventory(values), [values]);
  const displayUnits = showAll ? result.units : result.units.slice(0, 12);
  const hasMore = result.units.length > 12;

  const hasFilters = values.propertyCategory || values.bhkConfiguration || values.requiredTower || values.floorPreference || values.facingPreference;

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden flex flex-col" style={{ height: "fit-content", maxHeight: "calc(100vh - 120px)", position: "sticky", top: "80px" }}>
      {/* Header */}
      <button
        type="button"
        onClick={() => setCollapsed(!collapsed)}
        className="flex items-center justify-between w-full px-4 py-3 bg-gray-50 border-b border-gray-200 hover:bg-gray-100 transition-colors"
      >
        <div className="flex items-center gap-2">
          <Building2 size={16} className="text-blue-600" />
          <span className="text-[13px] font-semibold text-gray-900">Matching Units</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[12px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">
            {result.available}
          </span>
          {collapsed ? <ChevronDown size={14} className="text-gray-400" /> : <ChevronUp size={14} className="text-gray-400" />}
        </div>
      </button>

      {!collapsed && (
        <div className="flex flex-col min-h-0 overflow-hidden">
          {/* Filter summary */}
          {hasFilters && (
            <div className="px-4 py-2 border-b border-gray-100 bg-blue-50/50">
              <div className="flex flex-wrap gap-1.5">
                {result.available < result.total && (
                  <span className="text-[11px] text-gray-500">
                    {result.available} of {result.total} available
                  </span>
                )}
                {result.available === result.total && (
                  <span className="text-[11px] text-gray-500">
                    {result.total} units available
                  </span>
                )}
              </div>
            </div>
          )}

          {!hasFilters && (
            <div className="px-4 py-2 border-b border-gray-100">
              <span className="text-[11px] text-gray-400">
                Fill Property details to filter units
              </span>
            </div>
          )}

          {/* Unit list */}
          <div className="flex-1 overflow-y-auto px-3 py-2 space-y-1.5">
            {displayUnits.length === 0 ? (
              <div className="flex flex-col items-center py-6 text-gray-400">
                <Package size={24} className="mb-2 opacity-50" />
                <span className="text-[12px] font-medium">No matching units</span>
                <span className="text-[11px]">Try adjusting filters</span>
              </div>
            ) : (
              displayUnits.map((unit) => (
                <UnitCard key={unit.slNo} unit={unit} />
              ))
            )}
          </div>

          {/* Show more */}
          {hasMore && !showAll && (
            <button
              type="button"
              onClick={() => setShowAll(true)}
              className="w-full px-4 py-2 text-[12px] font-medium text-blue-600 hover:bg-blue-50 border-t border-gray-100 transition-colors"
            >
              Show all {result.units.length} units
            </button>
          )}
          {showAll && hasMore && (
            <button
              type="button"
              onClick={() => setShowAll(false)}
              className="w-full px-4 py-2 text-[12px] font-medium text-gray-500 hover:bg-gray-50 border-t border-gray-100 transition-colors"
            >
              Show less
            </button>
          )}
        </div>
      )}
    </div>
  );
}
