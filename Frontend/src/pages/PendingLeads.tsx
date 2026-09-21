import { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Globe, MessageCircle, Phone, Share2, Footprints, Eye, Trash2, CheckCircle, X, Search, MapPin, User, Clock, ArrowRight } from "lucide-react";
import { Card } from "../components/ui/Card";
import { useAuth } from "../hooks/useAuth";
import { apiService } from "../services/api";
import { normalizeStatus } from "../utils/normalizeStatus";
import WhatsAppChat from "./WhatsAppChat";

type CombinedRow = {
  id: number | string;
  source: "lead" | "requirement" | "whatsapp";
  sourceChannel: string;
  leadNumber: string;
  leadName: string;
  phone: string;
  email: string;
  stage: string;
  stageValue: number;
  touchpoint: string;
  assignedFE: string;
  createdOn: string;
  budget: string;
  location: string;
  requirementType?: string;
  bhk?: string;
  followUp?: string;
  rawData?: any;
};

const STAGE_LABELS: Record<number, string> = {
  1: "New Lead", 2: "Contacted", 3: "Interested",
  4: "Site Visit Scheduled", 5: "Visit Completed",
  6: "Negotiation", 11: "Unqualified",
};

const STAGE_COLORS: Record<number, string> = {
  1: "bg-blue-50 text-blue-700", 2: "bg-cyan-50 text-cyan-700",
  3: "bg-green-50 text-green-700", 4: "bg-purple-50 text-purple-700",
  5: "bg-teal-50 text-teal-700", 6: "bg-orange-50 text-orange-700",
  11: "bg-gray-100 text-gray-500",
};

type SourceKey = "all" | "website" | "whatsapp" | "phone" | "social" | "walkin";

const SOURCE_TABS: { key: SourceKey; label: string; icon: React.ReactNode; color: string; activeColor: string }[] = [
  { key: "all", label: "All Leads", icon: null, color: "text-gray-600", activeColor: "bg-gray-900 text-white" },
  { key: "website", label: "Website", icon: <Globe size={14} />, color: "text-blue-600", activeColor: "bg-blue-600 text-white" },
  { key: "whatsapp", label: "WhatsApp", icon: <MessageCircle size={14} />, color: "text-green-600", activeColor: "bg-green-600 text-white" },
  { key: "phone", label: "Phone Calls", icon: <Phone size={14} />, color: "text-orange-600", activeColor: "bg-orange-600 text-white" },
  { key: "social", label: "Social Media", icon: <Share2 size={14} />, color: "text-purple-600", activeColor: "bg-purple-600 text-white" },
  { key: "walkin", label: "Walk-in", icon: <Footprints size={14} />, color: "text-amber-600", activeColor: "bg-amber-600 text-white" },
];

function mapSourceChannelToCategory(sc: string): SourceKey {
  const s = (sc || "").toLowerCase();
  if (s === "website") return "website";
  if (s === "whatsapp") return "whatsapp";
  if (s === "call" || s === "telephony" || s === "phone") return "phone";
  if (s === "instagram" || s === "facebook" || s === "social" || s === "meta") return "social";
  if (s === "walkin" || s === "walk-in" || s === "past_walkin") return "walkin";
  return "phone";
}

export default function PendingLeads() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [allRows, setAllRows] = useState<CombinedRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState<SourceKey>("all");
  const [toast, setToast] = useState<string | null>(null);
  const [viewReq, setViewReq] = useState<any>(null);
  const [viewWa, setViewWa] = useState<any>(null);
  const [fieldAssociates, setFieldAssociates] = useState<any[]>([]);
  const [showUnqualified, setShowUnqualified] = useState(false);
  const [showImportedOnly, setShowImportedOnly] = useState(false);

  const loadLeads = useCallback(async (signal?: AbortSignal) => {
    if (!token) return;
    setLoading(true);
    try {
      const [leadsData, reqData, waData, usersData] = await Promise.all([
        apiService.getLeads(token, undefined, { signal }).catch(() => []),
        apiService.getPropertyRequirements(token, { signal }).catch(() => []),
        apiService.getWhatsAppPendingLeads(token, { signal }).catch(() => []),
        apiService.getUsers(token, { signal }).catch(() => []),
      ]);

      const fas = (Array.isArray(usersData) ? usersData : []).filter((u: any) => u.roleName === "CRS" && u.isActive);
      setFieldAssociates(fas);

      const rows: CombinedRow[] = [];

      // DB Leads — classify by sourceChannel
      (Array.isArray(leadsData) ? leadsData : [])
        .filter((l: any) => {
          const s = normalizeStatus(l.status);
          return s >= 1 && s <= 6 || s === 11;
        })
        .forEach((l: any) => {
          const category = mapSourceChannelToCategory(l.sourceChannel || "");
          rows.push({
            id: l.id,
            source: "lead",
            sourceChannel: category,
            leadNumber: l.leadNumber || "",
            leadName: l.name || "",
            phone: l.mobileNumber || "",
            email: l.email || "",
            stage: typeof l.status === "string" ? l.status : (STAGE_LABELS[normalizeStatus(l.status)] || `Status ${l.status}`),
            stageValue: normalizeStatus(l.status),
            touchpoint: category,
            assignedFE: l.assignedToUser?.fullName || "—",
            createdOn: l.createdAt ? new Date(l.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—",
            budget: l.budget ? `₹${Number(l.budget).toLocaleString("en-IN")}` : "—",
            location: l.city || "—",
            followUp: l.followUpDate ? new Date(l.followUpDate).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : undefined,
            rawData: l,
          });
        });

      // Website Requirements → "website" bucket
      (Array.isArray(reqData) ? reqData : [])
        .filter((r: any) => !r.isFulfilled)
        .forEach((r: any) => {
          rows.push({
            id: `req-${r.id}`,
            source: "requirement",
            sourceChannel: "website",
            leadNumber: `REQ-${r.id}`,
            leadName: r.guestName || r.contactName || "Guest",
            phone: r.guestPhone || r.contactPhone || "—",
            email: "",
            stage: "New Lead",
            stageValue: 1,
            touchpoint: "website",
            assignedFE: "—",
            createdOn: r.createdAt ? new Date(r.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—",
            budget: (r.minBudget || r.maxBudget) ? `₹${Number(r.minBudget || 0).toLocaleString("en-IN")} – ₹${Number(r.maxBudget || 0).toLocaleString("en-IN")}` : "—",
            location: r.location || "—",
            requirementType: r.propertyType || "",
            bhk: r.bhk || "",
            rawData: r,
          });
        });

      // WhatsApp Conversations → "whatsapp" bucket
      (Array.isArray(waData) ? waData : []).forEach((w: any) => {
        rows.push({
          id: `wa-${w.phone}`,
          source: "whatsapp",
          sourceChannel: "whatsapp",
          leadNumber: `WA-${w.phone.slice(-4)}`,
          leadName: w.name || "WhatsApp User",
          phone: w.phone,
          email: "",
          stage: w.botStep === "idle" ? "New Conversation" : "In Progress",
          stageValue: 1,
          touchpoint: "whatsapp",
          assignedFE: "—",
          createdOn: w.firstMessageTime ? new Date(w.firstMessageTime).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—",
          budget: w.collectedBudget || "—",
          location: w.collectedLocation || "—",
          requirementType: w.collectedPropertyType || "",
          rawData: w,
        });
      });

      setAllRows(rows);
    } catch {
      setAllRows([]);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    const controller = new AbortController();
    loadLeads(controller.signal);
    return () => controller.abort();
  }, [loadLeads]);

  async function handleAssign(leadId: number | string, userId: number | null) {
    if (!token || typeof leadId !== "number") return;
    try {
      await apiService.assignLead(token, leadId, userId);
      setToast(userId ? "Lead assigned successfully" : "Lead unassigned");
      setTimeout(() => setToast(null), 2000);
      loadLeads();
    } catch {
      setToast("Failed to assign lead");
      setTimeout(() => setToast(null), 2000);
    }
  }

  async function handleConvertWhatsAppToLead(wa: any) {
    if (!token) return;
    try {
      const budgetMatch = (wa.collectedBudget || "").match(/[\d,]+/);
      const budget = budgetMatch ? Number(budgetMatch[0].replace(/,/g, "")) : null;
      const reqTypeMap: Record<string, number> = { buy: 2, purchase: 2, rent: 1, rental: 1, lease: 3, commercial: 3 };
      await apiService.createLead(token, {
        name: wa.name || "WhatsApp User",
        mobileNumber: wa.phone,
        email: null,
        city: wa.collectedLocation || null,
        budget,
        requirementType: reqTypeMap[(wa.collectedListingType || "").toLowerCase()] ?? 2,
        leadType: 1,
        sourceChannel: "whatsapp",
        notes: [
          wa.collectedPropertyType ? `Property: ${wa.collectedPropertyType}` : "",
          wa.collectedListingType ? `Listing: ${wa.collectedListingType}` : "",
          wa.collectedLocation ? `Location: ${wa.collectedLocation}` : "",
          wa.collectedBudget ? `Budget: ${wa.collectedBudget}` : "",
        ].filter(Boolean).join("\n") || null,
      });
      await apiService.completeWhatsAppConversation(token, wa.phone);
      setViewWa(null);
      setToast("Lead created from WhatsApp conversation!");
      setTimeout(() => setToast(null), 3000);
      loadLeads();
    } catch {
      setToast("Failed to create lead");
      setTimeout(() => setToast(null), 2000);
    }
  }

  async function handleDeleteLead(id: number | string) {
    if (!token || typeof id !== "number") return;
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

  async function handleDeleteWhatsApp(phone: string) {
    if (!token) return;
    if (!window.confirm("Remove this WhatsApp conversation from pending leads?")) return;
    try {
      await apiService.completeWhatsAppConversation(token, phone);
      setToast("Conversation removed");
      setTimeout(() => setToast(null), 2000);
      loadLeads();
    } catch {
      setToast("Failed to remove conversation");
      setTimeout(() => setToast(null), 2000);
    }
  }

  // Counts per category
  const qualifiedRows = allRows.filter(r => r.stageValue !== 11);
  const unqualifiedRows = allRows.filter(r => r.stageValue === 11);
  const importedRows = allRows.filter(r => (r.rawData as any)?.isImported === true);
  const visibleRows = showImportedOnly ? importedRows : (showUnqualified ? allRows : qualifiedRows);
  const counts = {
    all: visibleRows.length,
    website: visibleRows.filter(r => r.sourceChannel === "website").length,
    whatsapp: visibleRows.filter(r => r.sourceChannel === "whatsapp").length,
    phone: visibleRows.filter(r => r.sourceChannel === "phone").length,
    social: visibleRows.filter(r => r.sourceChannel === "social").length,
    walkin: visibleRows.filter(r => r.sourceChannel === "walkin").length,
  };

  // Filtered rows
  const filteredRows = visibleRows.filter(row => {
    if (activeTab !== "all" && row.sourceChannel !== activeTab) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        row.leadName.toLowerCase().includes(q) ||
        row.phone.includes(search) ||
        row.location.toLowerCase().includes(q) ||
        row.leadNumber.toLowerCase().includes(q)
      );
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
        <h1 className="text-2xl font-bold" style={{ color: "#367EC1" }}>Inbound Leads</h1>
        <p className="text-sm text-gray-500 mt-1">All leads requiring attention across every channel</p>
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
                isActive
                  ? tab.activeColor + " shadow-sm"
                  : "bg-white text-gray-600 border border-gray-200 hover:border-gray-300"
              }`}
            >
              {tab.icon}
              {tab.label}
              <span className={`ml-0.5 px-1.5 py-0.5 rounded-full text-[11px] font-bold ${
                isActive ? "bg-white/20 text-white" : "bg-gray-100 text-gray-500"
              }`}>
                {counts[tab.key]}
              </span>
            </button>
          );
        })}
      </div>

      {activeTab === "whatsapp" && allRows.filter(r => r.sourceChannel === "whatsapp" && r.source === "whatsapp").length > 0 && allRows.filter(r => r.sourceChannel === "whatsapp" && r.source === "lead").length === 0 ? (
        <WhatsAppChat />
      ) : (
        <>
          {/* Search + count */}
          <div className="flex items-center gap-3">
            <div className="relative flex-1 max-w-md">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                placeholder="Search by name, phone, location..."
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
            <span className="text-sm text-gray-500">
              {filteredRows.length} lead{filteredRows.length !== 1 ? "s" : ""}
            </span>
            <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer select-none ml-2">
              <input
                type="checkbox"
                checked={showUnqualified}
                onChange={() => setShowUnqualified(v => !v)}
                className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              Show unqualified
              {unqualifiedRows.length > 0 && (
                <span className="px-1.5 py-0.5 rounded-full text-[11px] font-bold bg-gray-100 text-gray-500">
                  {unqualifiedRows.length}
                </span>
              )}
            </label>
            <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer select-none ml-2">
              <input
                type="checkbox"
                checked={showImportedOnly}
                onChange={() => setShowImportedOnly(v => !v)}
                className="w-4 h-4 rounded border-gray-300 text-amber-600 focus:ring-amber-500"
              />
              Past walk-ins
              {importedRows.length > 0 && (
                <span className="px-1.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-700">
                  {importedRows.length}
                </span>
              )}
            </label>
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
                    <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-4 py-3 w-[110px]">Follow-up</th>
                    <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-4 py-3 w-[110px]">Created</th>
                    <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-4 py-3 w-[130px]"></th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={8} className="px-4 py-20">
                        <div className="flex items-center justify-center gap-2 text-gray-400">
                          <div className="w-5 h-5 border-2 border-gray-300 border-t-blue-500 rounded-full animate-spin" />
                          <span>Loading leads...</span>
                        </div>
                      </td>
                    </tr>
                  ) : filteredRows.length === 0 ? (
                    <tr>
                      <td colSpan={8}>
                        <div className="flex flex-col items-center justify-center py-16">
                          <Clock size={40} className="text-gray-300 mb-3" />
                          <p className="text-gray-900 font-medium">No pending leads</p>
                          <p className="text-gray-400 text-sm mt-1">
                            {activeTab !== "all" ? "No leads from this source" : "All leads are resolved"}
                          </p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredRows.map((row) => (
                      <tr key={row.id} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                        <td className="px-4 py-3">
                          <span className="text-xs font-mono text-gray-500">{row.leadNumber}</span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="font-medium text-gray-900">{row.leadName}</span>
                          {(row.rawData as any)?.isImported && (
                            <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-700">
                              Past visit
                            </span>
                          )}
                          {row.budget && row.budget !== "—" && (
                            <span className="block text-xs text-gray-400 mt-0.5">{row.budget}</span>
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
                          {row.source === "lead" ? (
                            <StatusBadge stageValue={row.stageValue} stage={row.stage} leadId={row.id} onStageChange={loadLeads} />
                          ) : (
                            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                              row.stageValue === 1 ? "bg-blue-50 text-blue-700" : "bg-gray-100 text-gray-600"
                            }`}>
                              {row.stage}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {row.followUp ? (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-blue-600">
                              <Clock size={11} className="text-blue-400" />
                              {row.followUp}
                            </span>
                          ) : (
                            <span className="text-xs text-gray-300">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-xs text-gray-500">{row.createdOn}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1">
                            {row.source === "whatsapp" ? (
                              <button
                                onClick={() => navigate("/add-lead/buyer", { state: { whatsappData: row.rawData } })}
                                className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-medium text-green-600 rounded-md hover:bg-green-50 transition-colors"
                              >
                                <CheckCircle size={13} /> Complete
                              </button>
                            ) : (
                              <>
                                <button
                                  onClick={() => {
                                    if (row.source === "requirement") setViewReq(row.rawData);
                                    else navigate(`/lead/${row.id}`);
                                  }}
                                  className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-medium text-gray-500 rounded-md hover:bg-blue-50 hover:text-blue-600 transition-colors"
                                >
                                  <Eye size={13} /> View
                                </button>
                                {typeof row.id === "number" && (
                                  <button
                                    onClick={() => navigate(`/lead/${row.id}`, { state: { openComplete: true } })}
                                    className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-medium text-green-600 rounded-md hover:bg-green-50 transition-colors"
                                  >
                                    <CheckCircle size={13} /> Complete
                                  </button>
                                )}
                              </>
                            )}
                            {(row.source === "lead" && typeof row.id === "number") || row.source === "whatsapp" ? (
                              <button
                                onClick={() => {
                                  if (row.source === "whatsapp" && row.rawData?.phone) handleDeleteWhatsApp(row.rawData.phone);
                                  else if (typeof row.id === "number") handleDeleteLead(row.id);
                                }}
                                className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-medium text-gray-400 rounded-md hover:bg-red-50 hover:text-red-600 transition-colors"
                              >
                                <Trash2 size={13} />
                              </button>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}

      {/* Requirement Detail Drawer */}
      {viewReq && (
        <RequirementDrawer req={viewReq} onClose={() => setViewReq(null)} token={token} />
      )}

      {/* WhatsApp Conversation Detail Drawer */}
      {viewWa && (
        <WhatsAppDrawer wa={viewWa} onClose={() => setViewWa(null)} onConvert={handleConvertWhatsAppToLead} />
      )}
    </div>
  );
}

// ─── Status Badge (inline edit) ────────────────────────────
function StatusBadge({ stageValue, stage, leadId, onStageChange }: { stageValue: number; stage: string; leadId: number | string; onStageChange: () => void }) {
  const { token } = useAuth();
  const [open, setOpen] = useState(false);
  const [updating, setUpdating] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const colorClass = STAGE_COLORS[stageValue] || "bg-gray-50 text-gray-600";

  const handleSelect = async (newStage: number) => {
    if (newStage === stageValue || !token || typeof leadId !== "number") { setOpen(false); return; }
    setUpdating(true);
    try {
      await apiService.updateLeadStatus(token, leadId, newStage);
      onStageChange();
    } catch { /* ignore */ }
    finally { setUpdating(false); setOpen(false); }
  };

  return (
    <div className="relative inline-block" ref={ref}>
      <button
        onClick={() => setOpen(!open)}
        disabled={updating}
        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${colorClass} hover:ring-2 hover:ring-blue-300 transition-all cursor-pointer`}
      >
        {updating ? "..." : stage}
      </button>
      {open && (
        <div className="absolute z-50 top-full left-0 mt-1 w-48 bg-white border border-gray-200 rounded-lg shadow-lg py-1">
          {Object.entries(STAGE_LABELS).map(([k, label]) => {
            const s = Number(k);
            const colorClass = STAGE_COLORS[s] || "bg-gray-50 text-gray-600";
            return (
              <button key={s} onClick={() => handleSelect(s)}
                className={`w-full text-left px-3 py-2 text-sm flex items-center gap-2 hover:bg-gray-50 transition-colors ${s === stageValue ? "font-semibold" : ""}`}>
                <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${colorClass}`}>{label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── Assign Dropdown ────────────────────────────────────────
function AssignDropdown({ currentAssigned, leadId, fieldAssociates, onAssign }: {
  currentAssigned: string; leadId: number | string; fieldAssociates: any[];
  onAssign: (leadId: number | string, userId: number | null) => void;
}) {
  return (
    <select
      value=""
      onChange={(e) => {
        const val = e.target.value;
        onAssign(leadId, val ? Number(val) : null);
        e.target.value = "";
      }}
      className="text-xs border border-gray-200 rounded-lg px-2 py-1.5 bg-white hover:border-blue-300 focus:outline-none focus:ring-1 focus:ring-blue-400 max-w-[140px]"
    >
      <option value="" disabled>{currentAssigned === "—" ? "Unassigned" : currentAssigned}</option>
      {currentAssigned !== "—" && <option value="">Unassign</option>}
      {fieldAssociates.map((fa: any) => (
        <option key={fa.id} value={fa.id}>{fa.fullName}</option>
      ))}
    </select>
  );
}

// ─── Requirement Drawer ─────────────────────────────────────
function RequirementDrawer({ req, onClose, token }: { req: any; onClose: () => void; token: string | null }) {
  const [matchingProperties, setMatchingProperties] = useState<any[]>([]);

  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    const typeMap: Record<string, string> = { 1: "House", 2: "Flat", 3: "PG", 4: "Shop", 5: "Plot", 6: "Land", 7: "Agricultural" };
    const params: Record<string, string> = {};
    const propType = typeMap[String(req.propertyType).toLowerCase()] || "";
    if (propType) params.type = propType;
    if (req.location) params.locality = req.location;
    if (req.minBudget) params.priceMin = String(req.minBudget);
    if (req.maxBudget) params.priceMax = String(req.maxBudget);
    apiService.getProperties(token, params).then((data: any) => {
      if (!controller.signal.aborted) setMatchingProperties(Array.isArray(data) ? data.slice(0, 5) : []);
    }).catch((err) => {
      console.error("Failed to fetch matching properties", err);
    });
    return () => controller.abort();
  }, [token, req]);

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/30">
      <div className="w-full max-w-lg bg-white h-full overflow-y-auto shadow-xl" onClick={e => e.stopPropagation()}>
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between z-10">
          <div>
            <h2 className="text-lg font-bold text-gray-900">Requirement #{req.id}</h2>
            <p className="text-xs text-gray-500">Submitted via Website</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-700">
            <X size={20} />
          </button>
        </div>
        <div className="p-6 space-y-5">
          <div className="bg-gray-50 rounded-lg p-3 space-y-2 text-sm">
            <div className="flex items-center gap-2"><User size={14} className="text-gray-400" /><span className="font-medium">{req.guestName || "—"}</span></div>
            <div className="flex items-center gap-2"><Phone size={14} className="text-gray-400" /><span>{req.guestPhone || "—"}</span></div>
          </div>
          <div className="bg-gray-50 rounded-lg p-3 space-y-2 text-sm">
            {req.propertyType && <div className="flex justify-between"><span className="text-gray-500">Type</span><span className="font-medium">{req.propertyType}</span></div>}
            {req.listingType && <div className="flex justify-between"><span className="text-gray-500">Listing</span><span className="font-medium">{req.listingType}</span></div>}
            {req.bhk && <div className="flex justify-between"><span className="text-gray-500">BHK</span><span className="font-medium">{req.bhk}</span></div>}
            {req.location && <div className="flex justify-between"><span className="text-gray-500">Location</span><span className="font-medium flex items-center gap-1"><MapPin size={12} />{req.location}</span></div>}
            {(req.minBudget || req.maxBudget) && <div className="flex justify-between"><span className="text-gray-500">Budget</span><span className="font-medium">₹{Number(req.minBudget || 0).toLocaleString("en-IN")} – ₹{Number(req.maxBudget || 0).toLocaleString("en-IN")}</span></div>}
          </div>
          {matchingProperties.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Matching Properties ({matchingProperties.length})</h3>
              <div className="space-y-2">
                {matchingProperties.map((p: any) => (
                  <div key={p.id} className="bg-green-50 border border-green-200 rounded-lg p-3 flex justify-between items-center">
                    <div>
                      <p className="text-sm font-medium text-gray-900">{p.locality}</p>
                      <p className="text-xs text-gray-500">{p.type} • {p.bedrooms ? `${p.bedrooms} BHK` : "—"}</p>
                    </div>
                    <span className="text-sm font-bold text-green-700">₹{Number(p.price).toLocaleString("en-IN")}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
          <button onClick={onClose} className="w-full px-4 py-2.5 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-xl transition-colors">Close</button>
        </div>
      </div>
    </div>
  );
}

// ─── WhatsApp Drawer ────────────────────────────────────────
function WhatsAppDrawer({ wa, onClose, onConvert }: { wa: any; onClose: () => void; onConvert: (wa: any) => void }) {
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/30">
      <div className="w-full max-w-lg bg-white h-full overflow-y-auto shadow-xl" onClick={e => e.stopPropagation()}>
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between z-10">
          <div>
            <h2 className="text-lg font-bold text-gray-900">{wa.name || "WhatsApp User"}</h2>
            <p className="text-xs text-gray-500">{wa.phone} • {wa.totalMessages} messages</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-700">
            <X size={20} />
          </button>
        </div>
        <div className="p-6 space-y-5">
          <div className="bg-gray-50 rounded-lg p-3 space-y-2 text-sm">
            {wa.collectedPropertyType && <div className="flex justify-between"><span className="text-gray-500">Property</span><span className="font-medium">{wa.collectedPropertyType}</span></div>}
            {wa.collectedListingType && <div className="flex justify-between"><span className="text-gray-500">Listing</span><span className="font-medium">{wa.collectedListingType}</span></div>}
            {wa.collectedLocation && <div className="flex justify-between"><span className="text-gray-500">Location</span><span className="font-medium">{wa.collectedLocation}</span></div>}
            {wa.collectedBudget && <div className="flex justify-between"><span className="text-gray-500">Budget</span><span className="font-medium">{wa.collectedBudget}</span></div>}
          </div>
          <button onClick={() => onConvert(wa)}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-green-600 rounded-lg hover:bg-green-700 transition-colors">
            <ArrowRight size={16} /> Convert to Lead
          </button>
          <button onClick={onClose} className="w-full px-4 py-2.5 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-xl transition-colors">Close</button>
        </div>
      </div>
    </div>
  );
}
