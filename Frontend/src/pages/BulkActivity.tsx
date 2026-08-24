import { useState, useEffect, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search, X, CheckCircle, Send, ChevronLeft, ChevronRight,
  Filter, MessageCircle, AlertTriangle, Loader2, ArrowLeft,
} from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { apiService } from "../services/api";
import {
  WHATSAPP_TEMPLATES,
  getTemplateByName,
  resolveTemplateParams,
  WhatsAppTemplate,
} from "../config/whatsappTemplates";

interface LeadRow {
  id: number;
  leadNumber: string;
  name: string;
  mobileNumber: string;
  email: string;
  city: string;
  status: number;
  quality: number | null;
  leadType: number;
  requirementType: number;
  sourceChannel: string;
  budget: number | null;
  apartmentType: string;
  createdAt: string;
  wizardData: string | null;
  assignedToUser: { fullName: string } | null;
}

const STATUS_LABELS: Record<number, string> = {
  1: "New Lead", 2: "Contacted", 3: "Interested",
  4: "Site Visit Scheduled", 5: "Visit Completed", 6: "Negotiation",
};
const STATUS_COLORS: Record<number, string> = {
  1: "bg-blue-50 text-blue-700", 2: "bg-cyan-50 text-cyan-700",
  3: "bg-green-50 text-green-700", 4: "bg-purple-50 text-purple-700",
  5: "bg-teal-50 text-teal-700", 6: "bg-orange-50 text-orange-700",
};
const QUALITY_LABELS: Record<number, string> = { 1: "Cold", 2: "Warm", 3: "Hot" };
const QUALITY_COLORS: Record<number, string> = {
  1: "bg-blue-50 text-blue-600", 2: "bg-amber-50 text-amber-600", 3: "bg-red-50 text-red-600",
};
const LEAD_TYPE_LABELS: Record<number, string> = { 1: "Owner", 2: "Buyer", 3: "Tenant" };
const REQ_TYPE_LABELS: Record<number, string> = { 1: "Rental", 2: "Purchase", 3: "Commercial" };

const PAGE_SIZE = 20;

type FilterState = {
  search: string;
  status: string;
  quality: string;
  city: string;
  bhk: string;
  sourceChannel: string;
  leadType: string;
  requirementType: string;
  tower: string;
  floor: string;
  moveIn: string;
  occupation: string;
};

const EMPTY_FILTERS: FilterState = {
  search: "", status: "", quality: "", city: "", bhk: "",
  sourceChannel: "", leadType: "", requirementType: "",
  tower: "", floor: "", moveIn: "", occupation: "",
};

function parseWizardData(raw: string | null): Record<string, any> {
  if (!raw) return {};
  try { return JSON.parse(raw); } catch { return {}; }
}

export default function BulkActivity() {
  const { token } = useAuth();
  const navigate = useNavigate();

  const [leads, setLeads] = useState<LeadRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<FilterState>(EMPTY_FILTERS);
  const [showFilters, setShowFilters] = useState(true);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [page, setPage] = useState(1);

  // Template state
  const [selectedTemplate, setSelectedTemplate] = useState<string>("");
  const [templateParams, setTemplateParams] = useState<Record<string, string>>({});

  // Send state
  const [sending, setSending] = useState(false);
  const [sendResult, setSendResult] = useState<{ sent: number; failed: number; total: number; results: any[] } | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const loadLeads = useCallback(async (signal?: AbortSignal) => {
    if (!token) return;
    setLoading(true);
    try {
      const data = await apiService.getLeads(token, undefined, { signal });
      setLeads(Array.isArray(data) ? data : []);
    } catch {
      setLeads([]);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    const c = new AbortController();
    loadLeads(c.signal);
    return () => c.abort();
  }, [loadLeads]);

  // Parse wizard data once for filtering
  const leadsWithWizard = useMemo(() => {
    return leads.map((l) => ({
      ...l,
      _wizard: parseWizardData(l.wizardData),
    }));
  }, [leads]);

  // Apply filters
  const filtered = useMemo(() => {
    return leadsWithWizard.filter((l) => {
      if (filters.search) {
        const q = filters.search.toLowerCase();
        if (!l.name.toLowerCase().includes(q) && !l.mobileNumber.includes(q) && !(l.leadNumber || "").toLowerCase().includes(q)) return false;
      }
      if (filters.status && l.status !== Number(filters.status)) return false;
      if (filters.quality && l.quality !== Number(filters.quality)) return false;
      if (filters.city && !(l.city || "").toLowerCase().includes(filters.city.toLowerCase())) return false;
      if (filters.sourceChannel && l.sourceChannel !== filters.sourceChannel) return false;
      if (filters.leadType && l.leadType !== Number(filters.leadType)) return false;
      if (filters.requirementType && l.requirementType !== Number(filters.requirementType)) return false;
      // WizardData-based filters
      if (filters.bhk && l._wizard.bhkConfiguration !== filters.bhk) return false;
      if (filters.tower && l._wizard.requiredTower !== filters.tower) return false;
      if (filters.floor && l._wizard.floorPreference !== filters.floor) return false;
      if (filters.moveIn && l._wizard.expectedMoveInDate !== filters.moveIn) return false;
      if (filters.occupation && l._wizard.occupationType !== filters.occupation) return false;
      return true;
    });
  }, [leadsWithWizard, filters]);

  // Pagination
  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // Unique cities for autocomplete
  const cities = useMemo(() => {
    const set = new Set(leads.map((l) => l.city).filter(Boolean));
    return Array.from(set).sort();
  }, [leads]);

  // Selection
  const allVisibleSelected = paged.length > 0 && paged.every((l) => selectedIds.has(l.id));
  const someSelected = paged.some((l) => selectedIds.has(l.id));

  function toggleSelectAll() {
    if (allVisibleSelected) {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        paged.forEach((l) => next.delete(l.id));
        return next;
      });
    } else {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        paged.forEach((l) => next.add(l.id));
        return next;
      });
    }
  }

  function toggleSelect(id: number) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function clearSelection() {
    setSelectedIds(new Set());
  }

  function selectAllFiltered() {
    setSelectedIds(new Set(filtered.map((l) => l.id)));
  }

  // Template handling
  const template = selectedTemplate ? getTemplateByName(selectedTemplate) : null;

  function handleSend() {
    if (!template || selectedIds.size === 0) return;
    setConfirmOpen(true);
  }

  async function confirmSend() {
    if (!template || !token || selectedIds.size === 0) return;
    setConfirmOpen(false);
    setSending(true);
    setSendResult(null);

    try {
      const res = await apiService.bulkSendTemplate(
        token,
        Array.from(selectedIds),
        template.name,
        templateParams
      );
      setSendResult(res as any);
    } catch (err: any) {
      setSendResult({ sent: 0, failed: selectedIds.size, total: selectedIds.size, results: [], });
    } finally {
      setSending(false);
    }
  }

  function updateFilter<K extends keyof FilterState>(key: K, value: FilterState[K]) {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPage(1);
  }

  function resetFilters() {
    setFilters(EMPTY_FILTERS);
    setPage(1);
  }

  const activeFilterCount = Object.values(filters).filter(Boolean).length;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: "#367EC1" }}>Bulk Activity</h1>
          <p className="text-sm text-gray-500 mt-1">Filter leads & send WhatsApp templates in bulk</p>
        </div>
        <button onClick={() => navigate("/dashboard")} className="text-sm text-gray-500 hover:text-gray-700 flex items-center gap-1">
          <ArrowLeft size={14} /> Dashboard
        </button>
      </div>

      {/* Filter Toggle */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => setShowFilters(!showFilters)}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-[13px] font-medium transition-all ${
            showFilters ? "bg-blue-600 text-white" : "bg-white text-gray-600 border border-gray-200 hover:border-gray-300"
          }`}
        >
          <Filter size={14} />
          Filters
          {activeFilterCount > 0 && (
            <span className="ml-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-white/20">
              {activeFilterCount}
            </span>
          )}
        </button>
        <span className="text-sm text-gray-500">
          {filtered.length} lead{filtered.length !== 1 ? "s" : ""} found
        </span>
        {selectedIds.size > 0 && (
          <span className="text-sm font-medium text-blue-600">
            {selectedIds.size} selected
          </span>
        )}
      </div>

      {/* Filter Panel */}
      {showFilters && (
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {/* Search */}
            <div className="col-span-2">
              <label className="block text-[11px] font-medium text-gray-500 uppercase tracking-wide mb-1">Search</label>
              <div className="relative">
                <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  value={filters.search}
                  onChange={(e) => updateFilter("search", e.target.value)}
                  placeholder="Name, phone, ID..."
                  className="w-full border border-gray-300 rounded-lg pl-8 pr-3 py-1.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-400 outline-none"
                />
                {filters.search && (
                  <button onClick={() => updateFilter("search", "")} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                    <X size={12} />
                  </button>
                )}
              </div>
            </div>

            {/* Status */}
            <div>
              <label className="block text-[11px] font-medium text-gray-500 uppercase tracking-wide mb-1">Status</label>
              <select value={filters.status} onChange={(e) => updateFilter("status", e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-sm focus:ring-2 focus:ring-blue-500 outline-none">
                <option value="">All</option>
                {Object.entries(STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>

            {/* Quality */}
            <div>
              <label className="block text-[11px] font-medium text-gray-500 uppercase tracking-wide mb-1">Quality</label>
              <select value={filters.quality} onChange={(e) => updateFilter("quality", e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-sm focus:ring-2 focus:ring-blue-500 outline-none">
                <option value="">All</option>
                {Object.entries(QUALITY_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>

            {/* City */}
            <div>
              <label className="block text-[11px] font-medium text-gray-500 uppercase tracking-wide mb-1">City</label>
              <input
                list="bulk-cities"
                value={filters.city}
                onChange={(e) => updateFilter("city", e.target.value)}
                placeholder="Any city"
                className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
              />
              <datalist id="bulk-cities">
                {cities.map((c) => <option key={c} value={c} />)}
              </datalist>
            </div>

            {/* BHK */}
            <div>
              <label className="block text-[11px] font-medium text-gray-500 uppercase tracking-wide mb-1">BHK Config</label>
              <select value={filters.bhk} onChange={(e) => updateFilter("bhk", e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-sm focus:ring-2 focus:ring-blue-500 outline-none">
                <option value="">All</option>
                <option value="2bhk">2 BHK</option>
                <option value="3bhk">3 BHK</option>
                <option value="4bhk">4 BHK</option>
              </select>
            </div>

            {/* Source Channel */}
            <div>
              <label className="block text-[11px] font-medium text-gray-500 uppercase tracking-wide mb-1">Source</label>
              <select value={filters.sourceChannel} onChange={(e) => updateFilter("sourceChannel", e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-sm focus:ring-2 focus:ring-blue-500 outline-none">
                <option value="">All</option>
                <option value="website">Website</option>
                <option value="whatsapp">WhatsApp</option>
                <option value="call">Phone</option>
                <option value="instagram">Instagram</option>
                <option value="facebook">Facebook</option>
                <option value="walkin">Walk-in</option>
                <option value="bulk_import">Bulk Import</option>
              </select>
            </div>

            {/* Lead Type */}
            <div>
              <label className="block text-[11px] font-medium text-gray-500 uppercase tracking-wide mb-1">Lead Type</label>
              <select value={filters.leadType} onChange={(e) => updateFilter("leadType", e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-sm focus:ring-2 focus:ring-blue-500 outline-none">
                <option value="">All</option>
                {Object.entries(LEAD_TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>

            {/* Requirement Type */}
            <div>
              <label className="block text-[11px] font-medium text-gray-500 uppercase tracking-wide mb-1">Requirement</label>
              <select value={filters.requirementType} onChange={(e) => updateFilter("requirementType", e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-sm focus:ring-2 focus:ring-blue-500 outline-none">
                <option value="">All</option>
                {Object.entries(REQ_TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>

            {/* Tower */}
            <div>
              <label className="block text-[11px] font-medium text-gray-500 uppercase tracking-wide mb-1">Tower</label>
              <select value={filters.tower} onChange={(e) => updateFilter("tower", e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-sm focus:ring-2 focus:ring-blue-500 outline-none">
                <option value="">All</option>
                <option value="A">Tower A</option>
                <option value="B">Tower B</option>
                <option value="C">Tower C</option>
                <option value="D">Tower D</option>
                <option value="E">Tower E</option>
                <option value="any">Any</option>
              </select>
            </div>

            {/* Floor */}
            <div>
              <label className="block text-[11px] font-medium text-gray-500 uppercase tracking-wide mb-1">Floor</label>
              <select value={filters.floor} onChange={(e) => updateFilter("floor", e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-sm focus:ring-2 focus:ring-blue-500 outline-none">
                <option value="">All</option>
                <option value="ground">Ground</option>
                <option value="1st">1st</option>
                <option value="2nd">2nd</option>
                <option value="3rd">3rd</option>
                <option value="4th">4th</option>
                <option value="5th">5th</option>
                <option value="6th">6th</option>
                <option value="any">Any</option>
              </select>
            </div>

            {/* Move-In */}
            <div>
              <label className="block text-[11px] font-medium text-gray-500 uppercase tracking-wide mb-1">Move-In</label>
              <select value={filters.moveIn} onChange={(e) => updateFilter("moveIn", e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-sm focus:ring-2 focus:ring-blue-500 outline-none">
                <option value="">All</option>
                <option value="immediate">Immediate</option>
                <option value="within_1month">Within 1 month</option>
                <option value="1_3months">1-3 months</option>
                <option value="3plus_months">3+ months</option>
              </select>
            </div>

            {/* Occupation */}
            <div>
              <label className="block text-[11px] font-medium text-gray-500 uppercase tracking-wide mb-1">Occupation</label>
              <select value={filters.occupation} onChange={(e) => updateFilter("occupation", e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-sm focus:ring-2 focus:ring-blue-500 outline-none">
                <option value="">All</option>
                <option value="working_professional">Working Professional</option>
                <option value="business">Business</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>

          {activeFilterCount > 0 && (
            <div className="mt-3 flex justify-end">
              <button onClick={resetFilters} className="text-xs text-gray-500 hover:text-gray-700 underline">
                Clear all filters
              </button>
            </div>
          )}
        </div>
      )}

      {/* Selection bar */}
      {filtered.length > 0 && (
        <div className="flex items-center gap-3 text-sm">
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={allVisibleSelected}
              ref={(el) => { if (el) el.indeterminate = someSelected && !allVisibleSelected; }}
              onChange={toggleSelectAll}
              className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
            />
            <span className="text-gray-600">Select page ({paged.length})</span>
          </label>
          <button onClick={selectAllFiltered} className="text-blue-600 hover:text-blue-800 text-xs font-medium">
            Select all {filtered.length}
          </button>
          {selectedIds.size > 0 && (
            <button onClick={clearSelection} className="text-gray-400 hover:text-gray-600 text-xs">
              Clear selection
            </button>
          )}
        </div>
      )}

      {/* Lead Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="w-10 px-3 py-2.5"></th>
                <th className="text-left px-3 py-2.5 text-[11px] font-semibold text-gray-500 uppercase">ID</th>
                <th className="text-left px-3 py-2.5 text-[11px] font-semibold text-gray-500 uppercase">Name</th>
                <th className="text-left px-3 py-2.5 text-[11px] font-semibold text-gray-500 uppercase">Phone</th>
                <th className="text-left px-3 py-2.5 text-[11px] font-semibold text-gray-500 uppercase">Status</th>
                <th className="text-left px-3 py-2.5 text-[11px] font-semibold text-gray-500 uppercase">Quality</th>
                <th className="text-left px-3 py-2.5 text-[11px] font-semibold text-gray-500 uppercase">City</th>
                <th className="text-left px-3 py-2.5 text-[11px] font-semibold text-gray-500 uppercase">Type</th>
                <th className="text-left px-3 py-2.5 text-[11px] font-semibold text-gray-500 uppercase">BHK</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr><td colSpan={9} className="px-4 py-20 text-center text-gray-400">
                  <div className="flex items-center justify-center gap-2"><Loader2 size={18} className="animate-spin" /> Loading leads...</div>
                </td></tr>
              ) : paged.length === 0 ? (
                <tr><td colSpan={9} className="px-4 py-20 text-center text-gray-400 text-sm">
                  No leads match your filters
                </td></tr>
              ) : paged.map((l) => {
                const w = parseWizardData(l.wizardData);
                const isSelected = selectedIds.has(l.id);
                return (
                  <tr
                    key={l.id}
                    onClick={() => toggleSelect(l.id)}
                    className={`cursor-pointer transition-colors ${isSelected ? "bg-blue-50/60" : "hover:bg-gray-50"}`}
                  >
                    <td className="px-3 py-2.5">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelect(l.id)}
                        onClick={(e) => e.stopPropagation()}
                        className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                    </td>
                    <td className="px-3 py-2.5 text-xs text-gray-500 font-mono">{l.leadNumber}</td>
                    <td className="px-3 py-2.5 font-medium text-gray-900">{l.name}</td>
                    <td className="px-3 py-2.5 text-gray-600 font-mono text-xs">{l.mobileNumber}</td>
                    <td className="px-3 py-2.5">
                      <span className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-medium ${STATUS_COLORS[l.status] || "bg-gray-100"}`}>
                        {STATUS_LABELS[l.status] || l.status}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      {l.quality ? (
                        <span className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-medium ${QUALITY_COLORS[l.quality] || ""}`}>
                          {QUALITY_LABELS[l.quality]}
                        </span>
                      ) : <span className="text-gray-400">—</span>}
                    </td>
                    <td className="px-3 py-2.5 text-gray-600 text-xs">{l.city || "—"}</td>
                    <td className="px-3 py-2.5 text-gray-600 text-xs">{LEAD_TYPE_LABELS[l.leadType] || "—"}</td>
                    <td className="px-3 py-2.5 text-gray-600 text-xs">{w.bhkConfiguration || "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-2.5 border-t border-gray-200 text-sm">
            <span className="text-gray-500">
              Page {page} of {totalPages}
            </span>
            <div className="flex items-center gap-1">
              <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1}
                className="p-1.5 rounded-lg hover:bg-gray-100 disabled:opacity-30">
                <ChevronLeft size={16} />
              </button>
              <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page >= totalPages}
                className="p-1.5 rounded-lg hover:bg-gray-100 disabled:opacity-30">
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Send Results */}
      {sendResult && (
        <div className={`rounded-xl border p-4 ${sendResult.failed > 0 ? "bg-amber-50 border-amber-200" : "bg-green-50 border-green-200"}`}>
          <div className="flex items-center gap-2 mb-2">
            {sendResult.failed > 0 ? <AlertTriangle size={18} className="text-amber-600" /> : <CheckCircle size={18} className="text-green-600" />}
            <span className="font-semibold text-sm">
              {sendResult.sent} sent, {sendResult.failed} failed out of {sendResult.total}
            </span>
          </div>
          {sendResult.results.filter((r: any) => r.status === "failed").length > 0 && (
            <div className="text-xs text-amber-700 space-y-1 mt-2">
              {sendResult.results.filter((r: any) => r.status === "failed").map((r: any, i: number) => (
                <div key={i}>• {r.leadName}: {r.error}</div>
              ))}
            </div>
          )}
          <button onClick={() => setSendResult(null)} className="text-xs text-gray-500 hover:text-gray-700 underline mt-2">Dismiss</button>
        </div>
      )}

      {/* Sticky Send Bar */}
      {selectedIds.size > 0 && (
        <div className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-gray-200 shadow-lg">
          <div className="max-w-7xl mx-auto px-4 py-3 flex items-center gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-3">
                {/* Template selector */}
                <div className="flex-1 max-w-xs">
                  <select
                    value={selectedTemplate}
                    onChange={(e) => {
                      setSelectedTemplate(e.target.value);
                      setTemplateParams({});
                    }}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                  >
                    <option value="">Select template...</option>
                    {WHATSAPP_TEMPLATES.map((t) => (
                      <option key={t.name} value={t.name}>{t.label}</option>
                    ))}
                  </select>
                </div>

                {/* Template params */}
                {template && template.params.filter((p) => p.type !== "auto").length > 0 && (
                  <div className="flex items-center gap-2">
                    {template.params.filter((p) => p.type !== "auto").map((p) => (
                      <input
                        key={p.key}
                        type={p.type === "datetime" ? "datetime-local" : "text"}
                        value={templateParams[p.key] ?? p.defaultValue ?? ""}
                        onChange={(e) => setTemplateParams((prev) => ({ ...prev, [p.key]: e.target.value }))}
                        placeholder={p.label}
                        className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none w-48"
                      />
                    ))}
                  </div>
                )}
              </div>
              {template && (
                <p className="text-[11px] text-gray-400 mt-1 ml-0.5">{template.description}</p>
              )}
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <span className="text-sm font-medium text-gray-600">
                <MessageCircle size={14} className="inline mr-1" />
                {selectedIds.size} lead{selectedIds.size !== 1 ? "s" : ""}
              </span>
              <button
                onClick={handleSend}
                disabled={!template || sending}
                className={`inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg text-sm font-semibold text-white transition-all ${
                  !template || sending
                    ? "bg-gray-300 cursor-not-allowed"
                    : "bg-green-600 hover:bg-green-700 shadow-sm"
                }`}
              >
                {sending ? (
                  <><Loader2 size={15} className="animate-spin" /> Sending...</>
                ) : (
                  <><Send size={15} /> Send Now</>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Dialog */}
      {confirmOpen && template && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-xl">
            <div className="p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-2">Confirm Bulk Send</h3>
              <p className="text-sm text-gray-600 mb-4">
                Send <span className="font-semibold">{template.label}</span> to{" "}
                <span className="font-semibold">{selectedIds.size} leads</span>?
              </p>
              {template.params.filter((p) => p.type !== "auto").length > 0 && (
                <div className="bg-gray-50 rounded-lg p-3 space-y-1.5 text-sm mb-4">
                  {template.params.filter((p) => p.type !== "auto").map((p) => (
                    <div key={p.key} className="flex justify-between">
                      <span className="text-gray-500">{p.label}</span>
                      <span className="font-medium text-gray-800">{templateParams[p.key] ?? p.defaultValue}</span>
                    </div>
                  ))}
                </div>
              )}
              <p className="text-xs text-amber-600">
                Each lead will receive the message separately. This may take a few minutes.
              </p>
            </div>
            <div className="px-6 py-4 border-t border-gray-200 flex items-center justify-end gap-3">
              <button onClick={() => setConfirmOpen(false)}
                className="px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
                Cancel
              </button>
              <button onClick={confirmSend}
                className="px-5 py-2 rounded-lg text-sm font-semibold text-white bg-green-600 hover:bg-green-700 transition-colors">
                Send to {selectedIds.size} lead{selectedIds.size !== 1 ? "s" : ""}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Spacer for sticky bar */}
      {selectedIds.size > 0 && <div className="h-20" />}
    </div>
  );
}
