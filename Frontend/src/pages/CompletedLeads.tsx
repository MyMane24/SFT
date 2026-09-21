import { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Globe, MessageCircle, Phone, Share2, Footprints, Eye, Trash2, CheckCircle, X, Search, Clock } from "lucide-react";
import { Card } from "../components/ui/Card";
import { useAuth } from "../hooks/useAuth";
import { apiService } from "../services/api";
import { normalizeStatus } from "../utils/normalizeStatus";
import { INVENTORY_UNITS } from "../data/inventoryUnits";

type Row = {
  id: number | string;
  leadNumber: string;
  leadName: string;
  phone: string;
  stage: string;
  stageValue: number;
  sourceChannel: string;
  assignedFE: string;
  createdOn: string;
  budget: string;
  location: string;
  flatNo?: string;
  isInventoryOnly?: boolean;
  inventorySlNo?: number;
  isImported?: boolean;
};

const STAGE_LABELS: Record<number, string> = { 8: "Paid", 9: "Closed", 10: "Lost" };

const STAGE_COLORS: Record<number, string> = {
  8: "bg-emerald-50 text-emerald-700",
  9: "bg-gray-100 text-gray-700",
  10: "bg-red-50 text-red-700",
};

type SourceKey = "all" | "website" | "whatsapp" | "phone" | "social" | "walkin";

const SOURCE_TABS: { key: SourceKey; label: string; icon: React.ReactNode; activeColor: string }[] = [
  { key: "all", label: "All Leads", icon: null, activeColor: "bg-gray-900 text-white" },
  { key: "website", label: "Website", icon: <Globe size={14} />, activeColor: "bg-blue-600 text-white" },
  { key: "whatsapp", label: "WhatsApp", icon: <MessageCircle size={14} />, activeColor: "bg-green-600 text-white" },
  { key: "phone", label: "Phone Calls", icon: <Phone size={14} />, activeColor: "bg-orange-600 text-white" },
  { key: "social", label: "Social Media", icon: <Share2 size={14} />, activeColor: "bg-purple-600 text-white" },
  { key: "walkin", label: "Walk-in", icon: <Footprints size={14} />, activeColor: "bg-amber-600 text-white" },
];

function mapSourceChannel(sc: string): SourceKey {
  const s = (sc || "").toLowerCase();
  if (s === "website") return "website";
  if (s === "whatsapp") return "whatsapp";
  if (s === "call" || s === "telephony" || s === "phone") return "phone";
  if (s === "instagram" || s === "facebook" || s === "social" || s === "meta") return "social";
  if (s === "walkin" || s === "walk-in" || s === "past_walkin") return "walkin";
  return "phone";
}

export default function CompletedLeads() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [allRows, setAllRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState<SourceKey>("all");
  const [toast, setToast] = useState<string | null>(null);

  const loadLeads = useCallback(async (signal?: AbortSignal) => {
    if (!token) return;
    setLoading(true);
    try {
      const data = await apiService.getLeads(token, undefined, { signal });
      const inventoryData = await apiService.getInventoryUnits(token);
      if (signal?.aborted) return;

      const leadsArr = Array.isArray(data) ? data : [];
      const invArr = Array.isArray(inventoryData) ? inventoryData : [];

      const completedLeads = leadsArr.filter((l: any) => { const s = normalizeStatus(l.status); return s >= 8 && s !== 11; });

      const leadRows: Row[] = completedLeads.map((l: any) => ({
        id: l.id,
        leadNumber: l.leadNumber || "",
        leadName: l.name || "",
        phone: l.mobileNumber || "",
        stage: typeof l.status === "string" ? l.status : (STAGE_LABELS[normalizeStatus(l.status)] || `Status ${l.status}`),
        stageValue: normalizeStatus(l.status),
        sourceChannel: mapSourceChannel(l.sourceChannel || ""),
        assignedFE: l.assignedToUser?.fullName || "—",
        createdOn: l.createdAt ? new Date(l.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—",
        budget: l.budget ? `₹${Number(l.budget).toLocaleString("en-IN")}` : "—",
        location: l.city || "—",
        inventorySlNo: l.inventorySlNo ?? undefined,
        isImported: l.isImported === true,
      }));

      const linkedSlNos = new Set(leadRows.map(r => r.inventorySlNo).filter((v): v is number => v != null));
      const unitLookup = new Map(INVENTORY_UNITS.map(u => [u.slNo, u]));

      const inventoryRows: Row[] = invArr
        .filter((u: any) => u.status === "sold" && u.buyerName && !linkedSlNos.has(u.slNo))
        .map((u: any) => {
          const detail = unitLookup.get(u.slNo);
          const tower = detail?.unitNo?.charAt(0) ?? "";
          return {
            id: `inv-${u.slNo}`,
            leadNumber: detail?.unitNo || `FLAT-${u.slNo}`,
            leadName: u.buyerName,
            phone: u.buyerPhone || "—",
            stage: "Closed",
            stageValue: 9,
            sourceChannel: "walkin",
            assignedFE: "—",
            createdOn: u.updatedAt ? new Date(u.updatedAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—",
            budget: "—",
            location: "—",
            flatNo: detail ? `Wing ${tower} · Floor ${detail.floorNo} · ${detail.unitType}` : `SlNo ${u.slNo}`,
            isInventoryOnly: true,
            inventorySlNo: u.slNo,
          };
        });

      setAllRows([...leadRows, ...inventoryRows]);
    } catch { setAllRows([]); }
    finally { setLoading(false); }
  }, [token]);

  useEffect(() => {
    const controller = new AbortController();
    loadLeads(controller.signal);
    return () => controller.abort();
  }, [loadLeads]);

  const handleStageChange = () => { setToast("Status updated."); setTimeout(() => setToast(null), 2000); loadLeads(); };

  async function handleDeleteLead(id: number) {
    if (!token) return;
    if (!window.confirm("Are you sure you want to delete this lead? This action cannot be undone.")) return;
    try {
      await apiService.deleteLead(token, id);
      setToast("Lead deleted successfully");
      setTimeout(() => setToast(null), 2000);
      loadLeads();
    } catch {
      setToast("Failed to delete lead");
      setTimeout(() => setToast(null), 2000);
    }
  }

  const counts = {
    all: allRows.length,
    website: allRows.filter(r => r.sourceChannel === "website").length,
    whatsapp: allRows.filter(r => r.sourceChannel === "whatsapp").length,
    phone: allRows.filter(r => r.sourceChannel === "phone").length,
    social: allRows.filter(r => r.sourceChannel === "social").length,
    walkin: allRows.filter(r => r.sourceChannel === "walkin").length,
  };

  const filteredRows = allRows.filter(row => {
    if (activeTab !== "all" && row.sourceChannel !== activeTab) return false;
    if (search) {
      const q = search.toLowerCase();
      return row.leadName.toLowerCase().includes(q) || row.phone.includes(search) || row.leadNumber.toLowerCase().includes(q);
    }
    return true;
  });

  const getSourceIcon = (ch: string) => {
    switch (ch) {
      case "website": return <Globe size={14} className="text-blue-600" />;
      case "whatsapp": return <MessageCircle size={14} className="text-green-600" />;
      case "phone": return <Phone size={14} className="text-orange-600" />;
      case "social": return <Share2 size={14} className="text-purple-600" />;
      default: return <Globe size={14} className="text-gray-400" />;
    }
  };

  return (
    <div className="space-y-5">
      {toast && (
        <div className="fixed top-4 right-4 z-50 flex items-center gap-2 bg-green-600 text-white px-4 py-3 rounded-lg shadow-lg">
          <CheckCircle size={18} />
          <span className="text-sm font-medium">{toast}</span>
          <button onClick={() => setToast(null)} className="ml-2 hover:text-green-200"><X size={16} /></button>
        </div>
      )}

      <div>
        <h1 className="text-2xl font-bold" style={{ color: "#367EC1" }}>Completed Leads</h1>
        <p className="text-sm text-gray-500 mt-1">Leads that are paid, closed, or lost</p>
      </div>

      {/* Source Tabs */}
      <div className="flex items-center gap-2 flex-wrap">
        {SOURCE_TABS.map(tab => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-[13px] font-medium transition-all ${
                isActive ? tab.activeColor + " shadow-sm" : "bg-white text-gray-600 border border-gray-200 hover:border-gray-300"
              }`}
            >
              {tab.icon}
              {tab.label}
              <span className={`ml-0.5 px-1.5 py-0.5 rounded-full text-[11px] font-bold ${isActive ? "bg-white/20 text-white" : "bg-gray-100 text-gray-500"}`}>
                {counts[tab.key]}
              </span>
            </button>
          );
        })}
      </div>

      {/* Search + count */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            placeholder="Search by name, phone, ID..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full border border-gray-300 rounded-lg pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-400"
          />
          {search && (
            <button onClick={() => setSearch("")} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
              <X size={14} />
            </button>
          )}
        </div>
        <span className="text-sm text-gray-500">{filteredRows.length} lead{filteredRows.length !== 1 ? "s" : ""}</span>
      </div>

      {/* Table */}
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm table-fixed">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-4 py-3 w-[110px]">ID</th>
                <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-4 py-3 w-[180px]">Name</th>
                <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-4 py-3 w-[130px]">Phone</th>
                <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-4 py-3 w-[100px]">Source</th>
                <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-4 py-3 w-[120px]">Status</th>
                <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-4 py-3 w-[110px]">Created</th>
                <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-4 py-3 w-[130px]"></th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-20">
                    <div className="flex items-center justify-center gap-2 text-gray-400">
                      <div className="w-5 h-5 border-2 border-gray-300 border-t-orange-500 rounded-full animate-spin" />
                      <span>Loading leads...</span>
                    </div>
                  </td>
                </tr>
              ) : filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={7}>
                    <div className="flex flex-col items-center justify-center py-16">
                      <Clock size={40} className="text-gray-300 mb-3" />
                      <p className="text-gray-900 font-medium">No completed leads</p>
                      <p className="text-gray-400 text-sm mt-1">{activeTab !== "all" ? "No leads from this source" : "No completed leads yet"}</p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredRows.map((row) => (
                  <tr key={row.id} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                    <td className="px-4 py-3"><span className="text-xs font-mono text-gray-500">{row.leadNumber}</span></td>
                    <td className="px-4 py-3">
                      <span className="font-medium text-gray-900">{row.leadName}</span>
                      {row.isImported && (
                        <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-700">
                          Past visit
                        </span>
                      )}
                      {row.flatNo ? (
                        <span className="block text-xs text-gray-400 mt-0.5">{row.flatNo}</span>
                      ) : (
                        row.budget !== "—" && <span className="block text-xs text-gray-400 mt-0.5">{row.budget}</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-gray-700">{row.phone}</td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-600">
                        {getSourceIcon(row.sourceChannel)}
                        {SOURCE_TABS.find(t => t.key === row.sourceChannel)?.label || row.sourceChannel}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge stageValue={row.stageValue} stage={row.stage} leadId={typeof row.id === "number" ? row.id : undefined} onStageChange={handleStageChange} />
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-500">{row.createdOn}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <button onClick={() => row.isInventoryOnly ? navigate(`/inventory`) : navigate(`/lead/${row.id}`)}
                          className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-medium text-gray-500 rounded-md hover:bg-orange-50 hover:text-blue-600 transition-colors">
                          <Eye size={13} /> View
                        </button>
                        {!row.isInventoryOnly && (
                          <button onClick={() => handleDeleteLead(row.id as number)}
                            className="inline-flex items-center px-2 py-1.5 text-xs font-medium text-gray-400 rounded-md hover:bg-red-50 hover:text-red-600 transition-colors">
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

// ─── Status Badge (inline edit) ────────────────────────────
function StatusBadge({ stageValue, stage, leadId, onStageChange }: { stageValue: number; stage: string; leadId?: number; onStageChange: () => void }) {
  const { token } = useAuth();
  const [open, setOpen] = useState(false);
  const [updating, setUpdating] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const colorClass = STAGE_COLORS[stageValue] || "bg-gray-50 text-gray-600";

  const handleSelect = async (newStage: number) => {
    if (newStage === stageValue || !token || leadId == null) { setOpen(false); return; }
    setUpdating(true);
    try {
      await apiService.updateLeadStatus(token, leadId, newStage);
      onStageChange();
    } catch { /* ignore */ }
    finally { setUpdating(false); setOpen(false); }
  };

  return (
    <div className="relative inline-block" ref={ref}>
      <button onClick={() => setOpen(!open)} disabled={updating || leadId == null}
        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${colorClass} hover:ring-2 hover:ring-orange-300 transition-all cursor-pointer`}>
        {updating ? "..." : stage}
      </button>
      {open && (
        <div className="absolute z-50 top-full left-0 mt-1 w-44 bg-white border border-gray-200 rounded-lg shadow-lg py-1">
          {[8, 9, 10].map(s => (
            <button key={s} onClick={() => handleSelect(s)}
              className={`w-full text-left px-3 py-2 text-sm flex items-center gap-2 hover:bg-gray-50 transition-colors ${s === stageValue ? "font-semibold" : ""}`}>
              <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${STAGE_COLORS[s]}`}>{STAGE_LABELS[s]}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
