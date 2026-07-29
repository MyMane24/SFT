import { INVENTORY_UNITS, InventoryUnit } from "../data/inventoryUnits";

export interface FilteredInventory {
  total: number;
  available: number;
  units: InventoryUnit[];
  disabledOptions: {
    propertyCategory: string[];
    bhkConfiguration: string[];
    requiredTower: string[];
    floorPreference: string[];
    facingPreference: string[];
  };
}

const BHK_MAP: Record<string, string> = {
  "2bhk": "2 BHK",
  "3bhk": "3 BHK",
  "4bhk": "4 BHK",
};

const FLOOR_MAP: Record<string, number> = {
  ground: 0,
  "1st": 1,
  "2nd": 2,
  "3rd": 3,
  "4th": 4,
  "5th": 5,
  "6th": 6,
};

const ALL_PROPERTY_CATEGORIES = ["residential", "commercial"];
const ALL_BHK = ["2bhk", "3bhk", "4bhk"];
const ALL_TOWERS = ["A", "B", "C", "D", "E", "any"];
const ALL_FLOORS = ["ground", "1st", "2nd", "3rd", "4th", "5th", "6th", "any"];
const ALL_FACINGS = ["north", "south", "east", "west", "any"];

function applyFilters(units: InventoryUnit[], filters: {
  propertyCategory?: string;
  bhkConfiguration?: string;
  requiredTower?: string;
  floorPreference?: string;
  facingPreference?: string;
}): InventoryUnit[] {
  return units.filter((unit) => {
    if (filters.propertyCategory) {
      if (filters.propertyCategory === "residential" && unit.unitType === "SHOP") return false;
      if (filters.propertyCategory === "commercial" && unit.unitType !== "SHOP") return false;
    }
    if (filters.bhkConfiguration && filters.propertyCategory !== "commercial" && typeof filters.bhkConfiguration === "string") {
      const expectedType = BHK_MAP[filters.bhkConfiguration.toLowerCase()];
      if (expectedType && unit.unitType !== expectedType) return false;
    }
    if (filters.requiredTower && filters.requiredTower.toLowerCase() !== "any") {
      const unitTower = unit.unitNo.split(" ")[0];
      if (unitTower !== filters.requiredTower) return false;
    }
    if (filters.floorPreference && filters.floorPreference.toLowerCase() !== "any") {
      const expectedFloor = FLOOR_MAP[filters.floorPreference.toLowerCase()];
      if (expectedFloor !== undefined && unit.floorNo !== expectedFloor) return false;
    }
    if (filters.facingPreference && filters.facingPreference.toLowerCase() !== "any") {
      if (unit.facing.toLowerCase() !== filters.facingPreference.toLowerCase()) return false;
    }
    return true;
  });
}

function computeDisabledOptions(units: InventoryUnit[], currentFilters: {
  propertyCategory?: string;
  bhkConfiguration?: string;
  requiredTower?: string;
  floorPreference?: string;
  facingPreference?: string;
}) {
  const isEnabled = (key: keyof typeof currentFilters, opt: string) => {
    if (currentFilters[key] === opt) return true;
    return applyFilters(units, { ...currentFilters, [key]: opt }).length > 0;
  };

  const countEnabledSpecific = (key: keyof typeof currentFilters, allSpecific: string[]) => {
    return allSpecific.filter((o) => isEnabled(key, o)).length;
  };

  return {
    propertyCategory: ALL_PROPERTY_CATEGORIES.filter((o) => {
      if (o === "any") return countEnabledSpecific("propertyCategory", ALL_PROPERTY_CATEGORIES.filter((x) => x !== "any")) <= 1;
      return !isEnabled("propertyCategory", o);
    }),
    bhkConfiguration: ALL_BHK.filter((o) => {
      if (o === "any") return countEnabledSpecific("bhkConfiguration", ALL_BHK.filter((x) => x !== "any")) <= 1;
      return !isEnabled("bhkConfiguration", o);
    }),
    requiredTower: ALL_TOWERS.filter((o) => {
      if (o === "any") return countEnabledSpecific("requiredTower", ALL_TOWERS.filter((x) => x !== "any")) <= 1;
      return !isEnabled("requiredTower", o);
    }),
    floorPreference: ALL_FLOORS.filter((o) => {
      if (o === "any") return countEnabledSpecific("floorPreference", ALL_FLOORS.filter((x) => x !== "any")) <= 1;
      return !isEnabled("floorPreference", o);
    }),
    facingPreference: ALL_FACINGS.filter((o) => {
      if (o === "any") return countEnabledSpecific("facingPreference", ALL_FACINGS.filter((x) => x !== "any")) <= 1;
      return !isEnabled("facingPreference", o);
    }),
  };
}

export function filterInventory(values: Record<string, any>): FilteredInventory {
  const propertyCategory = values.propertyCategory as string | undefined;
  const bhkConfig = typeof values.bhkConfiguration === "string" ? values.bhkConfiguration as string : undefined;
  const towerPref = values.requiredTower as string | undefined;
  const floorPref = values.floorPreference as string | undefined;
  const facingPref = values.facingPreference as string | undefined;

  const availableOnly = INVENTORY_UNITS.filter((u) => u.status === "available");

  const filters = { propertyCategory, bhkConfiguration: bhkConfig, requiredTower: towerPref, floorPreference: floorPref, facingPreference: facingPref };

  // Compute which options are disabled given current selections
  const disabledOptions = computeDisabledOptions(availableOnly, filters);

  // Get units matching current filters
  let units = applyFilters(availableOnly, filters);

  // Safety net: if somehow 0 results, relax filters
  if (units.length === 0) {
    const dropOrder: (keyof typeof filters)[] = ["facingPreference", "floorPreference", "requiredTower", "bhkConfiguration"];
    for (const key of dropOrder) {
      const relaxed = { ...filters };
      relaxed[key] = undefined;
      units = applyFilters(availableOnly, relaxed);
      if (units.length > 0) break;
    }
  }
  if (units.length === 0) units = availableOnly;

  return {
    total: availableOnly.length,
    available: units.length,
    units,
    disabledOptions,
  };
}
