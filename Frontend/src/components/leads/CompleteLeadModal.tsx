import { useState, useMemo } from "react";
import { X, Search, Compass } from "lucide-react";

interface CompleteLeadModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: (stage: string, notes: string, selectedFlatSlNo?: number) => void;
  inventoryUnits?: { slNo: number; unitNo: string; unitType: string; status: string; floorNo?: number; carpetArea?: number; facing?: string }[];
  leadWizardData?: Record<string, any> | null;
}

const OPTIONS = [
  { value: "Closed", label: "Closed", desc: "Lead completed successfully.", color: "bg-gray-500" },
  { value: "Lost", label: "Lost", desc: "Lead could not be converted.", color: "bg-red-500" },
];

const UNIT_TYPE_BADGE: Record<string, { bg: string; text: string }> = {
  "SHOP": { bg: "bg-purple-50", text: "text-purple-700" },
  "2 BHK": { bg: "bg-blue-50", text: "text-blue-700" },
  "3 BHK": { bg: "bg-orange-50", text: "text-[#F76A25]" },
  "4 BHK": { bg: "bg-rose-50", text: "text-rose-700" },
};

const FLOOR_TO_NUM: Record<string, number> = {
  ground: 0, "1st": 1, "2nd": 2, "3rd": 3, "4th": 4, "5th": 5, "6th": 6,
};

const BHK_MAP: Record<string, string> = {
  "2bhk": "2 BHK", "3bhk": "3 BHK", "4bhk": "4 BHK",
};

export function CompleteLeadModal({ open, onClose, onConfirm, inventoryUnits = [], leadWizardData }: CompleteLeadModalProps) {
  const [selected, setSelected] = useState("");
  const [notes, setNotes] = useState("");
  const [flatSearch, setFlatSearch] = useState("");
  const [selectedFlatSlNo, setSelectedFlatSlNo] = useState<number | null>(null);
  const [filterType, setFilterType] = useState<string>("all");

  const interestedFlats = useMemo(() => {
    if (!leadWizardData) return inventoryUnits.filter((u) => u.status === "available");
    const wiz = leadWizardData;
    const unitTower = wiz.requiredTower;
    const floorPref = wiz.floorPreference ? FLOOR_TO_NUM[wiz.floorPreference] ?? null : null;
    const bhkPref = wiz.bhkConfiguration ? (BHK_MAP[wiz.bhkConfiguration] ?? wiz.bhkConfiguration) : null;
    const facingPref = wiz.facingPreference;

    return inventoryUnits.filter((u) => {
      if (u.status !== "available") return false;
      const tower = u.unitNo.charAt(0);
      const towerOk = !unitTower || unitTower === "any" || unitTower === tower;
      const floorOk = floorPref === null || floorPref === u.floorNo;
      const typeOk = !bhkPref || bhkPref === u.unitType;
      const facingOk = !facingPref || facingPref === "any" || facingPref === u.facing?.toLowerCase();
      return towerOk && floorOk && typeOk && facingOk;
    });
  }, [inventoryUnits, leadWizardData]);

  const unitTypes = useMemo(() => [...new Set(interestedFlats.map((u) => u.unitType))].sort(), [interestedFlats]);

  const filteredFlats = useMemo(() => {
    let result = interestedFlats;
    if (filterType !== "all") {
      result = result.filter((u) => u.unitType === filterType);
    }
    if (flatSearch.trim()) {
      const q = flatSearch.toLowerCase();
      result = result.filter((f) =>
        f.unitNo.toLowerCase().includes(q) ||
        f.unitType.toLowerCase().includes(q) ||
        String(f.slNo).includes(q)
      );
    }
    return result;
  }, [interestedFlats, flatSearch, filterType]);

  const groupedByFloor = useMemo(() => {
    const map: Record<number, typeof filteredFlats> = {};
    filteredFlats.forEach((u) => {
      const floor = u.floorNo ?? 0;
      if (!map[floor]) map[floor] = [];
      map[floor].push(u);
    });
    return map;
  }, [filteredFlats]);

  const floors = Object.keys(groupedByFloor).map(Number).sort((a, b) => b - a);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    if (selected === "Closed" && !selectedFlatSlNo) return;
    onConfirm(selected, notes, selectedFlatSlNo ?? undefined);
    setSelected("");
    setNotes("");
    setFlatSearch("");
    setSelectedFlatSlNo(null);
    setFilterType("all");
  };

  const handleClose = () => {
    setSelected("");
    setNotes("");
    setFlatSearch("");
    setSelectedFlatSlNo(null);
    setFilterType("all");
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/40" />
      <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-2xl mx-4 max-h-[90vh] overflow-hidden flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 shrink-0">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Complete Lead</h2>
            <p className="text-sm text-gray-500 mt-0.5">Select how this lead was completed.</p>
          </div>
          <button onClick={handleClose} className="p-1 rounded-lg hover:bg-gray-100 text-gray-400 transition-colors">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col min-h-0 flex-1">
          <div className="px-6 py-5 space-y-4 overflow-y-auto flex-1">
            {OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  setSelected(opt.value);
                  if (opt.value !== "Closed") {
                    setSelectedFlatSlNo(null);
                    setFlatSearch("");
                  }
                }}
                className={`w-full text-left p-4 rounded-lg border-2 transition-all duration-200 ${
                  selected === opt.value
                    ? "border-blue-400 bg-blue-50 shadow-sm"
                    : "border-gray-200 hover:border-gray-300 hover:bg-gray-50"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-3 h-3 rounded-full ${opt.color}`} />
                  <div>
                    <p className="font-semibold text-gray-900">{opt.label}</p>
                    <p className="text-sm text-gray-600 mt-0.5">{opt.desc}</p>
                  </div>
                </div>
              </button>
            ))}

            {selected === "Closed" && (
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Select Flat *</label>

                {interestedFlats.length > 0 && (
                  <div className="relative mb-3">
                    <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      type="text"
                      value={flatSearch}
                      onChange={(e) => { setFlatSearch(e.target.value); setSelectedFlatSlNo(null); }}
                      placeholder="Search by unit number, type..."
                      className="w-full pl-9 pr-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-400 focus:border-blue-400"
                    />
                  </div>
                )}

                {interestedFlats.length > 0 && unitTypes.length > 1 && (
                  <div className="flex items-center gap-1.5 mb-3 flex-wrap">
                    <button
                      type="button"
                      onClick={() => { setFilterType("all"); setSelectedFlatSlNo(null); }}
                      className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                        filterType === "all" ? "bg-blue-500 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                      }`}
                    >
                      All ({interestedFlats.length})
                    </button>
                    {unitTypes.map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => { setFilterType(t); setSelectedFlatSlNo(null); }}
                        className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                          filterType === t ? "bg-[#F76A25] text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                        }`}
                      >
                        {t} ({interestedFlats.filter((u) => u.unitType === t).length})
                      </button>
                    ))}
                  </div>
                )}

                {selectedFlatSlNo && (
                  <div className="mb-3 bg-blue-50 border border-blue-200 rounded-lg px-3 py-2 flex items-center justify-between">
                    <span className="text-xs text-blue-700 font-medium">
                      Selected: {interestedFlats.find((f) => f.slNo === selectedFlatSlNo)?.unitNo} — will be marked as sold
                    </span>
                    <button type="button" onClick={() => setSelectedFlatSlNo(null)} className="text-blue-400 hover:text-blue-600">
                      <X size={14} />
                    </button>
                  </div>
                )}

                <div className="max-h-56 overflow-y-auto border border-gray-200 rounded-lg divide-y divide-gray-100">
                  {floors.length === 0 ? (
                    <p className="px-4 py-6 text-sm text-gray-400 text-center">No matching flats found for this lead's preferences</p>
                  ) : (
                    floors.map((floor) => (
                      <div key={floor}>
                        <p className="px-3 py-1.5 text-[11px] font-semibold text-gray-400 uppercase tracking-wider bg-gray-50">Floor {floor}</p>
                        <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5 p-2">
                          {groupedByFloor[floor].map((f) => {
                            const isSelected = selectedFlatSlNo === f.slNo;
                            const badge = UNIT_TYPE_BADGE[f.unitType];
                            return (
                              <button
                                key={f.slNo}
                                type="button"
                                onClick={() => setSelectedFlatSlNo(f.slNo)}
                                className={`p-2 rounded-lg text-left border transition-all ${
                                  isSelected
                                    ? "border-blue-400 bg-blue-50 ring-1 ring-blue-300 shadow-sm"
                                    : "border-gray-200 hover:border-gray-300 hover:bg-gray-50"
                                }`}
                              >
                                <span className={`text-[9px] font-bold uppercase px-1 py-0.5 rounded ${badge?.bg ?? "bg-gray-100"} ${badge?.text ?? "text-gray-600"}`}>
                                  {f.unitType}
                                </span>
                                <p className="text-xs font-bold text-[#367EC1] mt-1">{f.unitNo}</p>
                                {f.carpetArea && <p className="text-[10px] text-gray-400">{f.carpetArea} sqft</p>}
                                {f.facing && (
                                  <p className="text-[10px] text-gray-400 flex items-center gap-0.5 mt-0.5">
                                    <Compass size={8} /> {f.facing}
                                  </p>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Completion Notes</label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Add optional completion notes..."
                rows={3}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg resize-none focus:outline-none focus:ring-1 focus:ring-blue-400 focus:border-blue-400"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 px-6 py-4 bg-gray-50 border-t border-gray-200 shrink-0">
            <button
              type="button"
              onClick={handleClose}
              className="px-4 py-2 text-sm font-medium text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-100 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!selected || (selected === "Closed" && !selectedFlatSlNo)}
              className={`px-4 py-2 text-sm font-medium text-white rounded-lg transition-colors ${
                selected && (selected !== "Closed" || selectedFlatSlNo)
                   ? "bg-blue-500 hover:bg-blue-600"
                  : "bg-gray-300 cursor-not-allowed"
              }`}
            >
              Move to Completed Leads
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
