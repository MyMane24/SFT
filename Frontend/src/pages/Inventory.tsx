import React, { useState, useMemo, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Building2, ChevronDown, ChevronUp, X, Filter, Compass, User, Phone, Trophy, Layers, Target, Loader2 } from "lucide-react";
import { INVENTORY_UNITS, InventoryUnit } from "../data/inventoryUnits";
import { useAuth } from "../hooks/useAuth";
import { apiService } from "../services/api";

const STATUS_STYLES: Record<string, { bg: string; text: string; border: string }> = {
  available: { bg: "bg-emerald-50", text: "text-emerald-700", border: "border-emerald-200" },
  pending: { bg: "bg-amber-50", text: "text-amber-700", border: "border-amber-200" },
  sold: { bg: "bg-red-100", text: "text-red-800", border: "border-red-300" },
};

const UNIT_TYPE_BADGE: Record<string, { bg: string; text: string }> = {
  "SHOP": { bg: "bg-purple-50", text: "text-purple-700" },
  "2 BHK": { bg: "bg-blue-50", text: "text-blue-700" },
  "3 BHK": { bg: "bg-orange-50", text: "text-[#F76A25]" },
  "4 BHK": { bg: "bg-rose-50", text: "text-rose-700" },
};

function getTower(unit: InventoryUnit): string {
  return unit.unitNo.charAt(0);
}

function UnitCard({ unit, leadCount, onSelect, showFloor = false }: {
  unit: InventoryUnit;
  leadCount: number;
  onSelect: (unit: InventoryUnit) => void;
  showFloor?: boolean;
}) {
  const st = STATUS_STYLES[unit.status];
  return (
    <button
      onClick={() => onSelect(unit)}
      className={`p-3 rounded-xl text-left border transition-all hover:shadow-md relative ${st.bg} ${st.border}`}
    >
      {leadCount > 0 && (
        <span className="absolute top-1 right-1 text-[10px] font-bold text-blue-600">
          {leadCount}
        </span>
      )}
      <div className="flex items-center justify-between mb-1.5">
        <span className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded ${UNIT_TYPE_BADGE[unit.unitType]?.bg} ${UNIT_TYPE_BADGE[unit.unitType]?.text}`}>
          {unit.unitType}
        </span>
        {unit.status === "sold" && (
          <span className="text-[10px] font-bold text-red-600">SOLD</span>
        )}
      </div>
      <p className="font-bold text-sm" style={{ color: "#367EC1" }}>{unit.unitNo}</p>
      <p className="text-[11px] text-gray-400 mt-0.5">{unit.carpetArea} sqft</p>
      {showFloor && <p className="text-[11px] text-gray-400">Floor {unit.floorNo}</p>}
      {unit.facing && (
        <p className="text-[11px] text-gray-400 flex items-center gap-0.5 mt-0.5">
          <Compass size={10} />
          {unit.facing}
        </p>
      )}
      {unit.status === "sold" && unit.buyerName && (
        <p className="text-[11px] text-red-700 font-medium mt-1 truncate" title={unit.buyerName}>
          {unit.buyerName}
        </p>
      )}
      {unit.status === "pending" && unit.buyerName && (
        <p className="text-[11px] text-amber-700 font-medium mt-1 truncate" title={unit.buyerName}>
          {unit.buyerName}
        </p>
      )}
    </button>
  );
}

export default function Inventory() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [units, setUnits] = useState<InventoryUnit[]>(INVENTORY_UNITS);
  const [expandedFloors, setExpandedFloors] = useState<Set<number>>(new Set([0]));
  const [expandedTowers, setExpandedTowers] = useState<Set<string>>(new Set(["A"]));
  const [viewMode, setViewMode] = useState<"floor" | "tower">("floor");
  const [selectedUnit, setSelectedUnit] = useState<InventoryUnit | null>(null);
  const [filterType, setFilterType] = useState<string>("all");
  const [showMostEnquired, setShowMostEnquired] = useState(false);
  const [leads, setLeads] = useState<any[]>([]);
  const [isUpdating, setIsUpdating] = useState<number | null>(null);

  const [soldModalSlNo, setSoldModalSlNo] = useState<number | null>(null);
  const [soldModalStatus, setSoldModalStatus] = useState<"sold" | "pending">("sold");
  const [buyerName, setBuyerName] = useState("");
  const [buyerPhone, setBuyerPhone] = useState("");
  const [leadSearch, setLeadSearch] = useState("");
  const [selectedLeadId, setSelectedLeadId] = useState<number | null>(null);
  const [confirmModal, setConfirmModal] = useState<{ slNo: number; fromStatus: string; toStatus: string } | null>(null);

  useEffect(() => {
    if (!token) return;
    apiService.getInventoryUnits(token).then((apiUnits: any[]) => {
      if (!apiUnits || apiUnits.length === 0) return;
      const statusMap = new Map(apiUnits.map((u) => [u.slNo, u]));
      setUnits((prev) =>
        prev.map((u) => {
          const apiU = statusMap.get(u.slNo);
          return apiU ? { ...u, status: apiU.status, buyerName: apiU.buyerName, buyerPhone: apiU.buyerPhone } : u;
        }),
      );
    }).catch((err) => {
      console.error("Failed to fetch inventory from API, using local data", err);
    });
  }, [token]);

  useEffect(() => {
    if (!token) return;
    apiService.getLeads(token).then(setLeads).catch((err) => {
      console.error("Failed to fetch leads for inventory", err);
    });
  }, [token]);

  const stats = useMemo(() => {
    const total = units.length;
    const available = units.filter((u) => u.status === "available").length;
    const pending = units.filter((u) => u.status === "pending").length;
    const sold = units.filter((u) => u.status === "sold").length;
    return { total, available, pending, sold };
  }, [units]);

  const unitTypes = useMemo(() => [...new Set(units.map((u) => u.unitType))].sort(), [units]);

  const groupedByFloor = useMemo(() => {
    const map: Record<number, InventoryUnit[]> = {};
    units.forEach((u) => {
      if (!map[u.floorNo]) map[u.floorNo] = [];
      map[u.floorNo].push(u);
    });
    return map;
  }, [units]);

  const filteredFloors = useMemo(() => {
    const result: Record<number, InventoryUnit[]> = {};
    Object.entries(groupedByFloor).forEach(([floor, floorUnits]) => {
      const filtered = filterType === "all" ? floorUnits : floorUnits.filter((u) => u.unitType === filterType);
      if (filtered.length > 0) result[Number(floor)] = filtered;
    });
    return result;
  }, [groupedByFloor, filterType]);

  const groupedByTower = useMemo(() => {
    const map: Record<string, InventoryUnit[]> = {};
    units.forEach((u) => {
      const tower = getTower(u);
      if (!map[tower]) map[tower] = [];
      map[tower].push(u);
    });
    return map;
  }, [units]);

  const filteredTowers = useMemo(() => {
    const result: Record<string, InventoryUnit[]> = {};
    Object.entries(groupedByTower).forEach(([tower, towerUnits]) => {
      const filtered = filterType === "all" ? towerUnits : towerUnits.filter((u) => u.unitType === filterType);
      if (filtered.length > 0) result[tower] = filtered;
    });
    return result;
  }, [groupedByTower, filterType]);

  function toggleFloor(floor: number) {
    setExpandedFloors((prev) => {
      const next = new Set(prev);
      if (next.has(floor)) next.delete(floor);
      else next.add(floor);
      return next;
    });
  }

  function toggleTower(tower: string) {
    setExpandedTowers((prev) => {
      const next = new Set(prev);
      if (next.has(tower)) next.delete(tower);
      else next.add(tower);
      return next;
    });
  }

  async function doStatusChange(slNo: number, newStatus: "available" | "pending" | "sold", buyerNameVal?: string, buyerPhoneVal?: string) {
    if (!token || isUpdating !== null) return;
    setIsUpdating(slNo);
    try {
      const updated = await apiService.updateInventoryUnitStatus(token, slNo, newStatus, buyerNameVal, buyerPhoneVal) as any;
      setUnits((prev) => prev.map((u) =>
        u.slNo === slNo ? { ...u, status: newStatus, buyerName: updated.buyerName, buyerPhone: updated.buyerPhone } : u,
      ));
      if (selectedUnit?.slNo === slNo) {
        setSelectedUnit((prev) =>
          prev ? { ...prev, status: newStatus, buyerName: updated.buyerName, buyerPhone: updated.buyerPhone } : null,
        );
      }
    } catch (err) {
      console.error("Failed to update unit status", err);
    } finally {
      setIsUpdating(null);
    }
  }

  function handleStatusChange(slNo: number, newStatus: "available" | "pending" | "sold") {
    const unit = units.find((u) => u.slNo === slNo);
    if (!unit || unit.status === newStatus) return;
    if (newStatus === "sold" || newStatus === "pending") {
      setSoldModalSlNo(slNo);
      setSoldModalStatus(newStatus);
      setBuyerName("");
      setBuyerPhone("");
      setLeadSearch("");
      setSelectedLeadId(null);
      return;
    }
    setConfirmModal({ slNo, fromStatus: unit.status, toStatus: newStatus });
  }

  async function handleConfirmStatusChange() {
    if (!confirmModal) return;
    await doStatusChange(confirmModal.slNo, confirmModal.toStatus as any);
    setConfirmModal(null);
  }

  async function handleConfirmSold() {
    if (soldModalSlNo === null) return;
    await doStatusChange(soldModalSlNo, soldModalStatus, buyerName, buyerPhone);
    if (token) {
      if (selectedLeadId) {
        try {
          await apiService.updateLeadStatus(token, selectedLeadId, 9, soldModalSlNo);
          setLeads((prev) => prev.map((l) => l.id === selectedLeadId ? { ...l, status: "Closed", inventorySlNo: soldModalSlNo } : l));
        } catch (err) {
          console.error("Failed to update lead status", err);
        }
      } else {
        try {
          const created = await apiService.createLead(token, {
            name: buyerName,
            mobileNumber: buyerPhone,
            email: null,
            city: null,
            budget: null,
            requirementType: 2,
            leadType: 2,
            quality: null,
            sourceChannel: "manual",
            notes: null,
            wizardData: null,
          });
          if (created?.id) {
            await apiService.updateLeadStatus(token, created.id, 9, soldModalSlNo);
          }        } catch (err) {
          console.error("Failed to create lead from manual buyer", err);
        }
      }
    }
    setSoldModalSlNo(null);
    setSelectedLeadId(null);
    setLeadSearch("");
  }

  const floors = Object.keys(filteredFloors).map(Number).sort((a, b) => b - a);
  const towers = Object.keys(filteredTowers).sort();

  const FLOOR_TO_NUM: Record<string, number> = {
    ground: 0, "1st": 1, "2nd": 2, "3rd": 3, "4th": 4, "5th": 5, "6th": 6,
  };
  const BHK_MAP: Record<string, string> = {
    "2bhk": "2 BHK", "3bhk": "3 BHK", "4bhk": "4 BHK",
  };

  function isConvertedLead(lead: any): boolean {
    const status = (lead.status ?? "").toLowerCase();
    const source = (lead.sourceChannel ?? "").toLowerCase();
    return status !== "unqualified" && source !== "bulk_import";
  }

  function isLeadInterested(lead: any, unit: InventoryUnit): boolean {
    if (!lead.wizardData) return false;
    try {
      const wiz = JSON.parse(lead.wizardData);
      const unitTower = unit.unitNo.charAt(0);
      const towerOk = !wiz.requiredTower || wiz.requiredTower === "any" || wiz.requiredTower === unitTower;
      const floorNum = wiz.floorPreference ? FLOOR_TO_NUM[wiz.floorPreference] ?? -999 : null;
      const floorOk = floorNum === null || floorNum === unit.floorNo;
      const leadBhk = BHK_MAP[wiz.bhkConfiguration] ?? wiz.bhkConfiguration;
      const typeOk = !wiz.bhkConfiguration || leadBhk === unit.unitType;
      const facingOk = !wiz.facingPreference || wiz.facingPreference === "any" || wiz.facingPreference === unit.facing?.toLowerCase();
      return towerOk && floorOk && typeOk && facingOk;
    } catch { return false; }
  }

  const leadCounts = useMemo(() => {
    const counts: Record<number, number> = {};
    units.forEach((u) => { counts[u.slNo] = 0; });
    leads.forEach((lead) => {
      if (!isConvertedLead(lead)) return;
      if (!lead.wizardData) return;
      try { JSON.parse(lead.wizardData); } catch { return; }
      units.forEach((u) => { if (isLeadInterested(lead, u)) counts[u.slNo]++; });
    });
    return counts;
  }, [units, leads]);

  const interestedLeads = useMemo(() => {
    if (!selectedUnit) return [];
    return leads.filter((lead) => isConvertedLead(lead) && isLeadInterested(lead, selectedUnit));
  }, [selectedUnit, leads]);

  const eligibleLeads = useMemo(() => {
    return leads.filter((l) => {
      const status = Number(l.status ?? 0);
      return status !== 11 && status !== 9;
    });
  }, [leads]);

  const filteredLeads = useMemo(() => {
    if (!leadSearch.trim()) return eligibleLeads;
    const q = leadSearch.toLowerCase();
    return eligibleLeads.filter((l) =>
      (l.name ?? "").toLowerCase().includes(q) ||
      (l.mobileNumber ?? "").includes(q) ||
      (l.leadNumber ?? "").toLowerCase().includes(q)
    );
  }, [eligibleLeads, leadSearch]);

  const demandInsights = useMemo(() => {
    const towerCounts: Record<string, number> = {};
    const floorCounts: Record<number, number> = {};
    const facingCounts: Record<string, number> = {};
    units.forEach((u) => {
      const tower = u.unitNo.charAt(0);
      towerCounts[tower] = (towerCounts[tower] || 0) + leadCounts[u.slNo];
      floorCounts[u.floorNo] = (floorCounts[u.floorNo] || 0) + leadCounts[u.slNo];
      if (u.facing) facingCounts[u.facing] = (facingCounts[u.facing] || 0) + leadCounts[u.slNo];
    });
    const topTower = Object.entries(towerCounts).sort((a, b) => b[1] - a[1])[0];
    const topFloor = Object.entries(floorCounts).sort((a, b) => b[1] - a[1])[0];
    const topFacing = Object.entries(facingCounts).sort((a, b) => b[1] - a[1])[0];
    return {
      tower: topTower ? { label: `Tower ${topTower[0]}`, count: topTower[1] } : { label: "—", count: 0 },
      floor: topFloor ? { label: `Floor ${topFloor[0]}`, count: topFloor[1] } : { label: "—", count: 0 },
      facing: topFacing ? { label: topFacing[0], count: topFacing[1] } : { label: "—", count: 0 },
    };
  }, [units, leadCounts]);

  const topEnquiredUnits = useMemo(() => {
    return [...units]
      .filter((u) => leadCounts[u.slNo] > 0)
      .sort((a, b) => leadCounts[b.slNo] - leadCounts[a.slNo])
      .slice(0, 20);
  }, [units, leadCounts]);

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: "#367EC1" }}>Project Inventory</h1>
          <p className="text-sm text-gray-500 mt-1">S F Towers — Unit availability overview</p>
        </div>
        <div className="flex items-center bg-gray-100 rounded-xl p-1 gap-1">
          <button
            onClick={() => setViewMode("floor")}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors"
            style={{
              backgroundColor: viewMode === "floor" ? "#367EC1" : "transparent",
              color: viewMode === "floor" ? "white" : "#6B7280",
            }}
          >
            <Layers size={14} />
            Floor-wise
          </button>
          <button
            onClick={() => setViewMode("tower")}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors"
            style={{
              backgroundColor: viewMode === "tower" ? "#F76A25" : "transparent",
              color: viewMode === "tower" ? "white" : "#6B7280",
            }}
          >
            <Building2 size={14} />
            Tower-wise
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: "Total Units", value: stats.total, color: "#367EC1" },
          { label: "Available", value: stats.available, color: "#2E7D32" },
          { label: "Pending", value: stats.pending, color: "#D97706" },
          { label: "Sold", value: stats.sold, color: "#DC2626" },
        ].map((s) => (
          <div key={s.label} className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
            <p className="text-sm text-gray-500">{s.label}</p>
            <p className="text-2xl font-bold mt-1" style={{ color: s.color }}>{s.value}</p>
          </div>
        ))}
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        <Filter size={14} className="text-gray-400" />
        <button
          onClick={() => setFilterType("all")}
          className="px-3 py-1.5 rounded-lg text-sm font-medium transition-colors"
          style={{
            backgroundColor: filterType === "all" ? "#367EC1" : "white",
            color: filterType === "all" ? "white" : "#6B7280",
          }}
        >
          All ({units.length})
        </button>
        {unitTypes.map((t) => (
          <button
            key={t}
            onClick={() => { setFilterType(t); setShowMostEnquired(false); }}
            className="px-3 py-1.5 rounded-lg text-sm font-medium transition-colors"
            style={{
              backgroundColor: filterType === t && !showMostEnquired ? "#F76A25" : "white",
              color: filterType === t && !showMostEnquired ? "white" : "#6B7280",
            }}
          >
            {t} ({units.filter((u) => u.unitType === t).length})
          </button>
        ))}
        <div className="w-px h-5 bg-gray-200 mx-1" />
        <button
          onClick={() => { setShowMostEnquired((prev) => !prev); setFilterType("all"); }}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors"
          style={{
            backgroundColor: showMostEnquired ? "#D97706" : "white",
            color: showMostEnquired ? "white" : "#6B7280",
          }}
        >
          <Trophy size={14} />
          Most Enquired
        </button>
      </div>

      {showMostEnquired ? (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-blue-50">
                <Building2 size={20} className="text-[#367EC1]" />
              </div>
              <div>
                <p className="text-[11px] text-gray-400 uppercase tracking-wide font-medium">Most Popular Tower</p>
                <p className="text-lg font-bold text-gray-900">{demandInsights.tower.label}</p>
                <p className="text-[11px] text-blue-600 font-medium">{demandInsights.tower.count} enquiries</p>
              </div>
            </div>
            <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-orange-50">
                <Layers size={20} className="text-[#F76A25]" />
              </div>
              <div>
                <p className="text-[11px] text-gray-400 uppercase tracking-wide font-medium">Most Popular Floor</p>
                <p className="text-lg font-bold text-gray-900">{demandInsights.floor.label}</p>
                <p className="text-[11px] text-orange-600 font-medium">{demandInsights.floor.count} enquiries</p>
              </div>
            </div>
            <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-emerald-50">
                <Compass size={20} className="text-emerald-600" />
              </div>
              <div>
                <p className="text-[11px] text-gray-400 uppercase tracking-wide font-medium">Most Popular Facing</p>
                <p className="text-lg font-bold text-gray-900">{demandInsights.facing.label}</p>
                <p className="text-[11px] text-emerald-600 font-medium">{demandInsights.facing.count} enquiries</p>
              </div>
            </div>
          </div>

          <h2 className="text-sm font-semibold text-gray-700">Top {topEnquiredUnits.length} Enquired Units</h2>
          {topEnquiredUnits.length === 0 ? (
            <div className="bg-white rounded-xl p-8 shadow-sm border border-gray-100 text-center">
              <Trophy size={32} className="mx-auto text-gray-300 mb-2" />
              <p className="text-sm text-gray-400">No enquiries yet</p>
              <p className="text-xs text-gray-300 mt-1">Leads will appear here once submitted</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
              {topEnquiredUnits.map((unit, idx) => {
                const st = STATUS_STYLES[unit.status];
                return (
                  <button
                    key={unit.slNo}
                    onClick={() => setSelectedUnit(unit)}
                    className={`p-3 rounded-xl text-left border transition-all hover:shadow-md relative ${st.bg} ${st.border}`}
                  >
                    <span className="absolute top-1.5 left-1.5 w-5 h-5 rounded-full bg-gray-900 text-white text-[10px] font-bold flex items-center justify-center">
                      {idx + 1}
                    </span>
                    <span className="absolute top-1.5 right-1 text-[11px] font-bold text-blue-600">
                      {leadCounts[unit.slNo]}
                    </span>
                    <div className="mt-3 mb-1.5">
                      <span className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded ${UNIT_TYPE_BADGE[unit.unitType]?.bg} ${UNIT_TYPE_BADGE[unit.unitType]?.text}`}>
                        {unit.unitType}
                      </span>
                      {unit.status === "sold" && (
                        <span className="ml-1 text-[10px] font-bold text-red-600">SOLD</span>
                      )}
                    </div>
                    <p className="font-bold text-sm" style={{ color: "#367EC1" }}>{unit.unitNo}</p>
                    <p className="text-[11px] text-gray-400 mt-0.5">Floor {unit.floorNo}</p>
                    <p className="text-[11px] text-gray-400">{unit.carpetArea} sqft</p>
                    {unit.facing && (
                      <p className="text-[11px] text-gray-400 flex items-center gap-0.5 mt-0.5">
                        <Compass size={10} />
                        {unit.facing}
                      </p>
                    )}
                    {unit.status === "sold" && unit.buyerName && (
                      <p className="text-[11px] text-red-700 font-medium mt-1 truncate" title={unit.buyerName}>
                        {unit.buyerName}
                      </p>
                    )}
                    {unit.status === "pending" && unit.buyerName && (
                      <p className="text-[11px] text-amber-700 font-medium mt-1 truncate" title={unit.buyerName}>
                        {unit.buyerName}
                      </p>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      ) : viewMode === "floor" ? (
      <div className="space-y-3">
        {floors.map((floor) => {
          const floorUnits = filteredFloors[floor];
          const isExpanded = expandedFloors.has(floor);
          const floorStats = {
            total: floorUnits.length,
            available: floorUnits.filter((u) => u.status === "available").length,
            pending: floorUnits.filter((u) => u.status === "pending").length,
            sold: floorUnits.filter((u) => u.status === "sold").length,
          };

          return (
            <div key={floor} className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
              <button
                onClick={() => toggleFloor(floor)}
                className="w-full flex items-center justify-between px-5 py-4 hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ backgroundColor: "#367EC1" }}>
                    <Building2 size={18} className="text-white" />
                  </div>
                  <div className="text-left">
                    <p className="font-semibold" style={{ color: "#367EC1" }}>Floor {floor}</p>
                    <p className="text-xs text-gray-500">{floorUnits.length} units</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="hidden sm:flex items-center gap-3 text-xs font-medium">
                    <span className="flex items-center gap-1 text-emerald-700">{floorStats.available} available</span>
                    <span className="flex items-center gap-1 text-amber-700">{floorStats.pending} pending</span>
                    <span className="flex items-center gap-1 text-red-800">{floorStats.sold} sold</span>
                  </div>
                  {isExpanded ? <ChevronUp size={18} className="text-gray-400" /> : <ChevronDown size={18} className="text-gray-400" />}
                </div>
              </button>

              {isExpanded && (
                <div className="px-5 pb-5 border-t border-gray-100 pt-4">
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                    {floorUnits.map((unit) => {
                      const st = STATUS_STYLES[unit.status];
                      return (
                        <button
                          key={unit.slNo}
                          onClick={() => setSelectedUnit(unit)}
                          className={`p-3 rounded-xl text-left border transition-all hover:shadow-md relative ${st.bg} ${st.border}`}
                        >
                          {leadCounts[unit.slNo] > 0 && (
                            <span className="absolute top-1 right-1 text-[10px] font-bold text-blue-600">
                              {leadCounts[unit.slNo]}
                            </span>
                          )}
                    <div className="flex items-center justify-between mb-1.5">
                      <span className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded ${UNIT_TYPE_BADGE[unit.unitType]?.bg} ${UNIT_TYPE_BADGE[unit.unitType]?.text}`}>
                        {unit.unitType}
                      </span>
                      {unit.status === "sold" && (
                        <span className="text-[10px] font-bold text-red-600">SOLD</span>
                      )}
                    </div>
                    <p className="font-bold text-sm" style={{ color: "#367EC1" }}>{unit.unitNo}</p>
                    <p className="text-[11px] text-gray-400 mt-0.5">{unit.carpetArea} sqft</p>
                    {unit.facing && (
                      <p className="text-[11px] text-gray-400 flex items-center gap-0.5 mt-0.5">
                        <Compass size={10} />
                        {unit.facing}
                      </p>
                    )}
                    {unit.status === "sold" && unit.buyerName && (
                      <p className="text-[11px] text-red-700 font-medium mt-1 truncate" title={unit.buyerName}>
                        {unit.buyerName}
                      </p>
                    )}
                    {unit.status === "pending" && unit.buyerName && (
                      <p className="text-[11px] text-amber-700 font-medium mt-1 truncate" title={unit.buyerName}>
                        {unit.buyerName}
                      </p>
                    )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
      ) : (
      <div className="space-y-3">
        {towers.map((tower) => {
          const towerUnits = filteredTowers[tower];
          const isExpanded = expandedTowers.has(tower);
          const towerStats = {
            total: towerUnits.length,
            available: towerUnits.filter((u) => u.status === "available").length,
            pending: towerUnits.filter((u) => u.status === "pending").length,
            sold: towerUnits.filter((u) => u.status === "sold").length,
          };
          const byFloor: Record<number, InventoryUnit[]> = {};
          towerUnits.forEach((u) => {
            if (!byFloor[u.floorNo]) byFloor[u.floorNo] = [];
            byFloor[u.floorNo].push(u);
          });
          const towerFloors = Object.keys(byFloor).map(Number).sort((a, b) => b - a);

          return (
            <div key={tower} className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
              <button
                onClick={() => toggleTower(tower)}
                className="w-full flex items-center justify-between px-5 py-4 hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ backgroundColor: "#F76A25" }}>
                    <Building2 size={18} className="text-white" />
                  </div>
                  <div className="text-left">
                    <p className="font-semibold" style={{ color: "#367EC1" }}>Tower {tower}</p>
                    <p className="text-xs text-gray-500">{towerUnits.length} units</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="hidden sm:flex items-center gap-3 text-xs font-medium">
                    <span className="flex items-center gap-1 text-emerald-700">{towerStats.available} available</span>
                    <span className="flex items-center gap-1 text-amber-700">{towerStats.pending} pending</span>
                    <span className="flex items-center gap-1 text-red-800">{towerStats.sold} sold</span>
                  </div>
                  {isExpanded ? <ChevronUp size={18} className="text-gray-400" /> : <ChevronDown size={18} className="text-gray-400" />}
                </div>
              </button>

              {isExpanded && (
                <div className="px-5 pb-5 border-t border-gray-100 pt-4 space-y-4">
                  {towerFloors.map((floor) => (
                    <div key={floor}>
                      <p className="text-xs font-semibold text-gray-500 mb-2">Floor {floor}</p>
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                        {byFloor[floor].map((unit) => {
                          const st = STATUS_STYLES[unit.status];
                          return (
                            <button
                              key={unit.slNo}
                              onClick={() => setSelectedUnit(unit)}
                              className={`p-3 rounded-xl text-left border transition-all hover:shadow-md relative ${st.bg} ${st.border}`}
                            >
                              {leadCounts[unit.slNo] > 0 && (
                                <span className="absolute top-1 right-1 text-[10px] font-bold text-blue-600">
                                  {leadCounts[unit.slNo]}
                                </span>
                              )}
                              <div className="flex items-center justify-between mb-1.5">
                                <span className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded ${UNIT_TYPE_BADGE[unit.unitType]?.bg} ${UNIT_TYPE_BADGE[unit.unitType]?.text}`}>
                                  {unit.unitType}
                                </span>
                                {unit.status === "sold" && (
                                  <span className="text-[10px] font-bold text-red-600">SOLD</span>
                                )}
                              </div>
                              <p className="font-bold text-sm" style={{ color: "#367EC1" }}>{unit.unitNo}</p>
                              <p className="text-[11px] text-gray-400 mt-0.5">{unit.carpetArea} sqft</p>
                              {unit.facing && (
                                <p className="text-[11px] text-gray-400 flex items-center gap-0.5 mt-0.5">
                                  <Compass size={10} />
                                  {unit.facing}
                                </p>
                              )}
                              {unit.status === "sold" && unit.buyerName && (
                                <p className="text-[11px] text-red-700 font-medium mt-1 truncate" title={unit.buyerName}>
                                  {unit.buyerName}
                                </p>
                              )}
                              {unit.status === "pending" && unit.buyerName && (
                                <p className="text-[11px] text-amber-700 font-medium mt-1 truncate" title={unit.buyerName}>
                                  {unit.buyerName}
                                </p>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
      )}

      {selectedUnit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
          <div
            className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto"
            style={{ boxShadow: "0 20px 60px rgba(0,0,0,0.15)" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-5 border-b border-gray-100">
              <div>
                <h2 className="text-lg font-bold" style={{ color: "#367EC1" }}>Unit {selectedUnit.unitNo}</h2>
                <p className="text-sm text-gray-500">Floor {selectedUnit.floorNo} — {selectedUnit.unitType}</p>
              </div>
              <button onClick={() => setSelectedUnit(null)} className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-gray-100 transition-colors">
                <X size={18} className="text-gray-400" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div>
                <p className="text-sm text-gray-500 mb-2">Status</p>
                <div className="flex gap-2">
                    {(["available", "pending", "sold"] as const).map((s) => {
                    const isActive = selectedUnit.status === s;
                    const isLoading = isUpdating === selectedUnit.slNo;
                    return (
                      <button
                        key={s}
                        disabled={isLoading}
                        onClick={() => handleStatusChange(selectedUnit.slNo, s)}
                        className="px-3 py-1.5 rounded-lg text-sm font-medium capitalize transition-colors disabled:opacity-50"
                        style={{
                          backgroundColor: isActive ? (s === "available" ? "#2E7D32" : s === "pending" ? "#D97706" : "#DC2626") : "#F3F4F6",
                          color: isActive ? "white" : "#6B7280",
                        }}
                      >
                        {isLoading ? "Updating..." : s}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {[
                  { label: "Unit Type", value: selectedUnit.unitType },
                  { label: "Facing", value: selectedUnit.facing },
                  { label: "Carpet Area", value: `${selectedUnit.carpetArea} sqft` },
                  { label: "Parking Lots", value: selectedUnit.parkingLots.toString() },
                ].map((item) => (
                  <div key={item.label} className="bg-gray-50 rounded-lg p-3">
                    <p className="text-[11px] text-gray-400 uppercase tracking-wide font-medium">{item.label}</p>
                    <p className="text-sm font-semibold text-gray-900 mt-1">{item.value}</p>
                  </div>
                ))}
              </div>

              {selectedUnit.status === "sold" && selectedUnit.buyerName && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                  <p className="text-[11px] text-red-500 uppercase tracking-wide font-medium">Sold To</p>
                  <p className="text-sm font-semibold text-gray-900 mt-1">{selectedUnit.buyerName}</p>
                  {selectedUnit.buyerPhone && (
                    <p className="text-xs text-gray-500 mt-0.5">{selectedUnit.buyerPhone}</p>
                  )}
                </div>
              )}

              {selectedUnit.status === "pending" && selectedUnit.buyerName && (
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
                  <p className="text-[11px] text-amber-500 uppercase tracking-wide font-medium">Pending With</p>
                  <p className="text-sm font-semibold text-gray-900 mt-1">{selectedUnit.buyerName}</p>
                  {selectedUnit.buyerPhone && (
                    <p className="text-xs text-gray-500 mt-0.5">{selectedUnit.buyerPhone}</p>
                  )}
                </div>
              )}

              <div>
                <p className="text-sm font-semibold text-gray-700 mb-2">
                  Interested Leads ({interestedLeads.length})
                </p>
                {interestedLeads.length === 0 ? (
                  <p className="text-xs text-gray-400">No leads interested in this unit yet.</p>
                ) : (
                  <div className="space-y-2">
                    {interestedLeads.map((lead) => (
                      <button
                        key={lead.id}
                        onClick={() => { setSelectedUnit(null); navigate(`/lead/${lead.id}`); }}
                        className="w-full flex items-center justify-between bg-blue-50 rounded-lg px-3 py-2 hover:bg-blue-100 transition-colors text-left"
                      >
                        <div className="flex items-center gap-2">
                          <User size={14} className="text-blue-600" />
                          <div>
                            <p className="text-sm font-medium text-gray-900">{lead.name}</p>
                            <p className="text-[11px] text-gray-500 flex items-center gap-1">
                              <Phone size={10} /> {lead.mobileNumber}
                            </p>
                          </div>
                        </div>
                        <span className="text-[10px] text-blue-600 font-medium">{lead.leadNumber}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {soldModalSlNo !== null && (() => {
        const isPending = soldModalStatus === "pending";
        const modalColor = isPending ? "#D97706" : "#DC2626";
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
            <div
              className="bg-white rounded-2xl max-w-sm w-full"
              style={{ boxShadow: "0 20px 60px rgba(0,0,0,0.15)" }}
            >
              <div className="flex items-center justify-between p-5 border-b border-gray-100">
                <h2 className="text-lg font-bold" style={{ color: modalColor }}>{isPending ? "Mark as Pending" : "Mark as Sold"}</h2>
                <button onClick={() => setSoldModalSlNo(null)} className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-gray-100 transition-colors">
                  <X size={18} className="text-gray-400" />
                </button>
              </div>
              <div className="p-5 space-y-4">
                <p className="text-sm text-gray-600">{isPending ? "Enter the buyer details for this pending unit." : "Enter the buyer details for this unit."}</p>
                <div>
                  <label className="text-xs font-medium text-gray-500 mb-1 block">Select Lead (optional)</label>
                  <input
                    type="text"
                    value={leadSearch}
                    onChange={(e) => { setLeadSearch(e.target.value); setSelectedLeadId(null); }}
                    placeholder="Search by name, phone, or lead number..."
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none transition-colors focus:border-amber-400"
                  />
                  {leadSearch && !selectedLeadId && (
                    <div className="mt-1 max-h-32 overflow-y-auto border border-gray-200 rounded-lg">
                      {filteredLeads.length === 0 ? (
                        <p className="px-3 py-2 text-xs text-gray-400">No matching leads</p>
                      ) : (
                        filteredLeads.map((l) => (
                          <button key={l.id} type="button"
                            onClick={() => {
                              setSelectedLeadId(l.id);
                              setBuyerName(l.name);
                              setBuyerPhone(l.mobileNumber);
                              setLeadSearch(l.name);
                            }}
                            className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50 border-b last:border-0"
                          >
                            <p className="font-medium text-gray-900">{l.name}</p>
                            <p className="text-[11px] text-gray-500">{l.mobileNumber} · {l.leadNumber}</p>
                          </button>
                        ))
                      )}
                    </div>
                  )}
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-500 mb-1 block">Buyer Name *</label>
                  <input
                    type="text"
                    value={buyerName}
                    onChange={(e) => setBuyerName(e.target.value)}
                    placeholder="Full name"
                    className={`w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none transition-colors focus:border-${isPending ? "amber" : "red"}-400`}
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-500 mb-1 block">Buyer Phone *</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={buyerPhone}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\D/g, "").slice(0, 10);
                      setBuyerPhone(val);
                    }}
                    placeholder="10-digit mobile number"
                    maxLength={10}
                    className={`w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none transition-colors focus:border-${isPending ? "amber" : "red"}-400`}
                  />
                </div>
                <div className="flex gap-2 pt-2">
                  <button
                    onClick={() => setSoldModalSlNo(null)}
                    className="flex-1 px-4 py-2 rounded-lg text-sm font-medium border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleConfirmSold}
                    disabled={!buyerName.trim() || buyerPhone.length !== 10 || isUpdating !== null}
                    className="flex-1 px-4 py-2 rounded-lg text-sm font-medium text-white disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
                    style={{ backgroundColor: modalColor }}
                  >
                    {isUpdating !== null ? <Loader2 size={16} className="animate-spin" /> : null}
                    Confirm {isPending ? "Pending" : "Sold"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
      {confirmModal && (() => {
        const unit = units.find((u) => u.slNo === confirmModal.slNo);
        const toColor = confirmModal.toStatus === "available" ? "#2E7D32" : confirmModal.toStatus === "pending" ? "#D97706" : "#DC2626";
        const toBg = confirmModal.toStatus === "available" ? "bg-emerald-50" : confirmModal.toStatus === "pending" ? "bg-amber-50" : "bg-red-50";
        const toBorder = confirmModal.toStatus === "available" ? "border-emerald-200" : confirmModal.toStatus === "pending" ? "border-amber-200" : "border-red-200";
        const isDowngrade = confirmModal.fromStatus === "sold";
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
            <div className="bg-white rounded-2xl max-w-sm w-full" style={{ boxShadow: "0 20px 60px rgba(0,0,0,0.15)" }}>
              <div className="flex items-center justify-between p-5 border-b border-gray-100">
                <h2 className="text-lg font-bold" style={{ color: toColor }}>Change Status</h2>
                <button onClick={() => setConfirmModal(null)} className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-gray-100 transition-colors">
                  <X size={18} className="text-gray-400" />
                </button>
              </div>
              <div className="p-5 space-y-4">
                {unit && (
                  <div className={`${toBg} border ${toBorder} rounded-lg p-3 text-center`}>
                    <p className="text-sm font-bold" style={{ color: "#367EC1" }}>{unit.unitNo}</p>
                    <p className="text-[11px] text-gray-500">Floor {unit.floorNo} — {unit.unitType} — {unit.carpetArea} sqft</p>
                  </div>
                )}
                <div className="flex items-center justify-center gap-3 text-sm">
                  <span className="px-3 py-1 rounded-lg font-medium capitalize" style={{ backgroundColor: "#F3F4F6", color: "#6B7280" }}>
                    {confirmModal.fromStatus}
                  </span>
                  <span className="text-gray-400">→</span>
                  <span className="px-3 py-1 rounded-lg font-medium capitalize text-white" style={{ backgroundColor: toColor }}>
                    {confirmModal.toStatus}
                  </span>
                </div>
                {isDowngrade && (
                  <p className="text-xs text-center text-amber-600 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                    This will un-mark the unit as sold. The buyer details will be removed.
                  </p>
                )}
                <p className="text-sm text-center text-gray-500">
                  Are you sure you want to change this unit's status?
                </p>
                <div className="flex gap-2 pt-2">
                  <button
                    onClick={() => setConfirmModal(null)}
                    className="flex-1 px-4 py-2 rounded-lg text-sm font-medium border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleConfirmStatusChange}
                    disabled={isUpdating !== null}
                    className="flex-1 px-4 py-2 rounded-lg text-sm font-medium text-white disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
                    style={{ backgroundColor: toColor }}
                  >
                    {isUpdating !== null ? <Loader2 size={16} className="animate-spin" /> : null}
                    Confirm
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
