import { useState, useEffect, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search, X, CheckCircle, Send, ChevronLeft, ChevronRight,
  Filter, MessageCircle, AlertTriangle, Loader2, ArrowLeft,
  Users, CheckSquare, Square, RotateCcw, Trash2, FileDown,
} from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { apiService } from "../services/api";
import { normalizeStatus } from "../utils/normalizeStatus";
import {
  WHATSAPP_TEMPLATES,
  getTemplateByName,
} from "../config/whatsappTemplates";
import { generateBulkLeadsPdf } from "../utils/generateBulkLeadsPdf";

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
  isImported?: boolean;
}

const STATUS_LABELS: Record<number, string> = {
  1: "New Lead", 2: "Contacted", 3: "Interested",
  4: "Site Visit Scheduled", 5: "Visit Completed", 6: "Negotiation",
  11: "Unqualified",
};
const STATUS_DOT: Record<number, string> = {
  1: "bg-blue-500", 2: "bg-cyan-500", 3: "bg-green-500",
  4: "bg-purple-500", 5: "bg-teal-500", 6: "bg-orange-500",
  11: "bg-gray-400",
};
const STATUS_BG: Record<number, string> = {
  1: "bg-blue-50 text-blue-700 ring-1 ring-blue-200/60",
  2: "bg-cyan-50 text-cyan-700 ring-1 ring-cyan-200/60",
  3: "bg-green-50 text-green-700 ring-1 ring-green-200/60",
  4: "bg-purple-50 text-purple-700 ring-1 ring-purple-200/60",
  5: "bg-teal-50 text-teal-700 ring-1 ring-teal-200/60",
  6: "bg-orange-50 text-orange-700 ring-1 ring-orange-200/60",
  11: "bg-gray-50 text-gray-500 ring-1 ring-gray-200/60",
};
const QUALITY_LABELS: Record<number, string> = { 1: "Cold", 2: "Warm", 3: "Hot" };
const QUALITY_BG: Record<number, string> = {
  1: "bg-slate-100 text-slate-600",
  2: "bg-amber-50 text-amber-700",
  3: "bg-red-50 text-red-600",
};

function numKey(val: unknown): number { return normalizeStatus(val); }
const QUALITY_MAP: Record<string, number> = { Cold: 1, Warm: 2, Hot: 3 };

function toNum(val: unknown, map: Record<string, number>): number {
  if (typeof val === "number") return val;
  if (typeof val === "string") return map[val] ?? -1;
  return -1;
}

const PAGE_SIZE = 20;

type FilterState = {
  search: string;
  status: string[];
  quality: string[];
  visitStatus: string[];
  city: string;
  bhk: string[];
  sourceChannel: string[];
  tower: string[];
  floor: string[];
  moveIn: string[];
  occupation: string[];
  dateMode: string;
  dateFrom: string;
  dateTo: string;
};

const EMPTY_FILTERS: FilterState = {
  search: "", status: [], quality: [], visitStatus: [], city: "",
  bhk: [], sourceChannel: [], tower: [], floor: [], moveIn: [], occupation: [],
  dateMode: "", dateFrom: "", dateTo: "",
};

function parseWizardData(raw: string | null): Record<string, any> {
  if (!raw) return {};
  try { return JSON.parse(raw); } catch { return {}; }
}

function safeStr(val: unknown): string {
  if (val === null || val === undefined) return "";
  if (typeof val === "object" && "area" in val && "unit" in val) {
    const obj = val as { area: string; unit: string };
    return obj.area ? `${obj.area} ${obj.unit}` : "";
  }
  return String(val);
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

  const [selectedTemplate, setSelectedTemplate] = useState<string>("");
  const [templateParams, setTemplateParams] = useState<Record<string, string>>({});

  const [sending, setSending] = useState(false);
  const [sendResult, setSendResult] = useState<{ sent: number; failed: number; total: number; results: any[] } | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [showImportedOnly, setShowImportedOnly] = useState(false);

  const today = new Date();
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

  function handleDateFromChange(v: string) {
    if (v && filters.dateTo && v > filters.dateTo) return;
    updateFilter("dateFrom", v);
  }

  function handleDateToChange(v: string) {
    if (v && v > todayStr) return;
    if (v && filters.dateFrom && v < filters.dateFrom) return;
    updateFilter("dateTo", v);
  }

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

  const leadsWithWizard = useMemo(() => {
    return leads.map((l) => ({ ...l, _wizard: parseWizardData(l.wizardData) }));
  }, [leads]);

  const importedRows = useMemo(() => leadsWithWizard.filter((l) => l.isImported), [leadsWithWizard]);

  const filtered = useMemo(() => {
    return leadsWithWizard.filter((l) => {
      if (showImportedOnly && !l.isImported) return false;
      if (filters.search) {
        const q = filters.search.toLowerCase();
        if (!l.name.toLowerCase().includes(q) && !l.mobileNumber.includes(q) && !(l.leadNumber || "").toLowerCase().includes(q)) return false;
      }
      if (filters.dateMode) {
        const createdAt = l.createdAt ? new Date(l.createdAt) : null;
        if (!createdAt || isNaN(createdAt.getTime())) return false;
        const today = new Date();
        const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
        const startOfYesterday = new Date(startOfToday.getTime() - 86400000);
        if (filters.dateMode === "today") {
          if (createdAt < startOfToday) return false;
        } else if (filters.dateMode === "yesterday") {
          if (createdAt < startOfYesterday || createdAt >= startOfToday) return false;
        } else if (filters.dateMode === "range") {
          if (filters.dateFrom) {
            const from = new Date(filters.dateFrom + "T00:00:00");
            if (!isNaN(from.getTime()) && createdAt < from) return false;
          }
          if (filters.dateTo) {
            const to = new Date(filters.dateTo + "T23:59:59.999");
            if (!isNaN(to.getTime()) && createdAt > to) return false;
          }
        }
      }
      if (filters.status.length > 0) {
        const lsk = normalizeStatus(l.status);
        const matched = filters.status.some((s) => s === "completed" ? [8, 9, 10].includes(lsk) : s === String(lsk));
        if (!matched) return false;
      }
      if (filters.quality.length > 0 && !filters.quality.includes(String(toNum(l.quality, QUALITY_MAP)))) return false;
      if (filters.visitStatus.length > 0 && !filters.visitStatus.includes(l._wizard.visitStatus)) return false;
      if (filters.city && !(l.city || "").toLowerCase().includes(filters.city.toLowerCase())) return false;
      if (filters.sourceChannel.length > 0 && !filters.sourceChannel.includes(l.sourceChannel?.toLowerCase() ?? "")) return false;
      if (filters.bhk.length > 0 && !filters.bhk.includes(safeStr(l._wizard.bhkConfiguration))) return false;
      if (filters.tower.length > 0 && !filters.tower.includes(l._wizard.requiredTower)) return false;
      if (filters.floor.length > 0 && !filters.floor.includes(l._wizard.floorPreference)) return false;
      if (filters.moveIn.length > 0 && !filters.moveIn.includes(l._wizard.expectedMoveInDate)) return false;
      if (filters.occupation.length > 0 && !filters.occupation.includes(l._wizard.occupationType)) return false;
      return true;
    });
  }, [leadsWithWizard, filters, showImportedOnly]);

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const cities = useMemo(() => {
    return Array.from(new Set(leads.map((l) => l.city).filter(Boolean))).sort();
  }, [leads]);

  const allVisibleSelected = paged.length > 0 && paged.every((l) => selectedIds.has(l.id));
  const someSelected = paged.some((l) => selectedIds.has(l.id));

  function toggleSelectAll() {
    if (allVisibleSelected) {
      setSelectedIds((prev) => { const n = new Set(prev); paged.forEach((l) => n.delete(l.id)); return n; });
    } else {
      setSelectedIds((prev) => { const n = new Set(prev); paged.forEach((l) => n.add(l.id)); return n; });
    }
  }

  function toggleSelect(id: number) {
    setSelectedIds((prev) => { const n = new Set(prev); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  }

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

    const allParams: Record<string, string> = {};
    template.params.forEach((p) => {
      if (p.type === "auto") {
        allParams[p.key] = "{{lead_name}}";
      } else {
        allParams[p.key] = templateParams[p.key] ?? p.defaultValue ?? "";
      }
    });

    try {
      const res = await apiService.bulkSendTemplate(token, Array.from(selectedIds), template.name, allParams);
      setSendResult(res as any);
    } catch {
      setSendResult({ sent: 0, failed: selectedIds.size, total: selectedIds.size, results: [] });
    } finally {
      setSending(false);
    }
  }

  async function confirmBulkDelete() {
    if (!token || selectedIds.size === 0) return;
    setConfirmDeleteOpen(false);
    setDeleting(true);
    try {
      await apiService.bulkDeleteLeads(token, Array.from(selectedIds));
      setLeads((prev) => prev.filter((l) => !selectedIds.has(l.id)));
      setSelectedIds(new Set());
      setToast("Leads deleted successfully");
      setTimeout(() => setToast(null), 3000);
    } catch (err: any) {
      setToast(err?.message || "Failed to delete leads");
      setTimeout(() => setToast(null), 3000);
    } finally {
      setDeleting(false);
    }
  }

  async function handleDownloadPdf() {
    const leadsToExport = selectedIds.size > 0
      ? filtered.filter((l) => selectedIds.has(l.id))
      : [];
    if (leadsToExport.length === 0) return;
    setDownloadingPdf(true);
    try {
      const result = await generateBulkLeadsPdf(leadsToExport as any, activeFilterChips);
      const a = document.createElement("a");
      a.href = result.url;
      a.download = result.fileName;
      a.click();
      setTimeout(() => URL.revokeObjectURL(result.url), 5000);
      setToast(`PDF downloaded — ${leadsToExport.length} leads`);
      setTimeout(() => setToast(null), 3000);
    } catch {
      setToast("Failed to generate PDF");
      setTimeout(() => setToast(null), 3000);
    } finally {
      setDownloadingPdf(false);
    }
  }

  function updateFilter<K extends keyof FilterState>(key: K, value: FilterState[K]) {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPage(1);
  }

  function toggleArrayFilter(key: "status" | "quality" | "visitStatus" | "bhk" | "sourceChannel" | "tower" | "floor" | "moveIn" | "occupation", val: string) {
    setFilters((prev) => {
      const arr = prev[key] as string[];
      const next = arr.includes(val) ? arr.filter((v) => v !== val) : [...arr, val];
      return { ...prev, [key]: next };
    });
    setPage(1);
  }

  function resetFilters() { setFilters(EMPTY_FILTERS); setPage(1); }

const activeFilterCount = Object.entries(filters).reduce((sum, [k, v]) => {
  if (k === "dateFrom" || k === "dateTo") return sum;
  if (Array.isArray(v)) return sum + v.length;
  return sum + (v ? 1 : 0);
}, 0);

  const CHIP_LABELS: Record<string, Record<string, string>> = {
    status: { ...STATUS_LABELS, completed: "Completed" } as any,
    quality: { "1": "Cold", "2": "Warm", "3": "Hot" },
    visitStatus: { scheduled: "Schedule", visit: "Site Visit", visited: "Visited", not_required: "Not Required" },
    bhk: { "2bhk": "2 BHK", "3bhk": "3 BHK", "4bhk": "4 BHK" },
    sourceChannel: { website: "Website", whatsapp: "WhatsApp", call: "Phone", instagram: "Instagram", facebook: "Facebook", walkin: "Walk-in", past_walkin: "Past Walk-in", bulk_import: "Bulk Import" },
    tower: { A: "Tower A", B: "Tower B", C: "Tower C", D: "Tower D", E: "Tower E", any: "Any" },
    floor: { ground: "Ground", "1st": "1st", "2nd": "2nd", "3rd": "3rd", "4th": "4th", "5th": "5th", "6th": "6th", any: "Any" },
    moveIn: { immediate: "Immediate", within_1month: "Within 1 month", "1_3months": "1-3 months", "3plus_months": "3+ months" },
    occupation: { working_professional: "Working Professional", business: "Business", other: "Other" },
  };

  const activeFilterChips = useMemo(() => {
    const chips: { key: string; group: string; label: string }[] = [];
    if (filters.search) chips.push({ key: "search", group: "search", label: `"${filters.search}"` });
    if (filters.dateMode === "today") chips.push({ key: "dateMode:today", group: "date", label: "Today" });
    else if (filters.dateMode === "yesterday") chips.push({ key: "dateMode:yesterday", group: "date", label: "Yesterday" });
    else if (filters.dateMode === "range") chips.push({ key: "dateMode:range", group: "date", label: `${filters.dateFrom || "…"} → ${filters.dateTo || "…"}` });
    (Object.keys(CHIP_LABELS) as (keyof typeof CHIP_LABELS)[]).forEach((group) => {
      const arr = (filters as any)[group] as string[];
      const labels = CHIP_LABELS[group];
      arr.forEach((v) => chips.push({ key: `${group}:${v}`, group, label: labels[v] || v }));
    });
    return chips;
  }, [filters]);

  return (
    <div className="min-h-[calc(100vh-4rem)] flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-bold text-gray-900">Bulk Activity</h1>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-green-100 text-green-700 ring-1 ring-green-200/60">
              WhatsApp
            </span>
          </div>
          <p className="text-[13px] text-gray-400 mt-0.5">Filter leads & send WhatsApp templates in bulk</p>
        </div>
        <button onClick={() => navigate("/dashboard")} className="text-[13px] text-gray-400 hover:text-gray-600 flex items-center gap-1 transition-colors">
          <ArrowLeft size={14} /> Back
        </button>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-3 gap-3 mb-4">
        <div className="bg-white rounded-xl border border-gray-200/80 px-4 py-3 flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-blue-50 flex items-center justify-center">
            <Users size={18} className="text-blue-500" />
          </div>
          <div>
            <p className="text-[11px] text-gray-400 font-medium uppercase tracking-wide">Total Leads</p>
            <p className="text-lg font-bold text-gray-900 leading-tight">{leads.length}</p>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-gray-200/80 px-4 py-3 flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-indigo-50 flex items-center justify-center">
            <Filter size={18} className="text-indigo-500" />
          </div>
          <div>
            <p className="text-[11px] text-gray-400 font-medium uppercase tracking-wide">Filtered</p>
            <p className="text-lg font-bold text-gray-900 leading-tight">{filtered.length}</p>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-gray-200/80 px-4 py-3 flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-green-50 flex items-center justify-center">
            <CheckSquare size={18} className="text-green-500" />
          </div>
          <div>
            <p className="text-[11px] text-gray-400 font-medium uppercase tracking-wide">Selected</p>
            <p className="text-lg font-bold text-gray-900 leading-tight">{selectedIds.size}</p>
          </div>
        </div>
      </div>

      {/* Filter Toggle + Active Chips */}
      <div className="flex items-center gap-2 flex-wrap mb-3">
        <button
          onClick={() => setShowFilters(!showFilters)}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[13px] font-medium transition-all ${
            showFilters
              ? "bg-blue-600 text-white shadow-sm"
              : "bg-white text-gray-600 border border-gray-200 hover:border-gray-300"
          }`}
        >
          <Filter size={13} />
          Filters
          {activeFilterCount > 0 && (
            <span className="ml-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-white/20">
              {activeFilterCount}
            </span>
          )}
        </button>

        {activeFilterChips.map((chip) => (
          <button
            key={chip.key}
            onClick={() => {
              if (chip.group === "search") { updateFilter("search", ""); return; }
              if (chip.group === "date") { updateFilter("dateMode", ""); updateFilter("dateFrom", ""); updateFilter("dateTo", ""); return; }
              toggleArrayFilter(chip.group as any, chip.key.split(":")[1]);
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[12px] font-medium bg-blue-50 text-blue-700 hover:bg-blue-100 transition-colors"
          >
            {chip.label}
            <X size={11} />
          </button>
        ))}

        {activeFilterCount > 0 && (
          <button onClick={resetFilters} className="text-[12px] text-gray-400 hover:text-red-500 transition-colors flex items-center gap-1">
            <RotateCcw size={11} /> Clear all
          </button>
        )}

        <label className="flex items-center gap-2 text-[13px] text-gray-600 cursor-pointer select-none ml-2">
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

      {/* Filter Panel */}
      {showFilters && (
        <div className="bg-white rounded-xl border border-gray-200/80 mb-3 overflow-hidden">
          {/* Search row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 border-b border-gray-100">
            <div>
              <label className="block text-[10px] font-semibold text-gray-400 uppercase tracking-wide mb-1.5">Search</label>
              <div className="relative">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-300" />
                <input
                  value={filters.search}
                  onChange={(e) => updateFilter("search", e.target.value)}
                  placeholder="Name, phone, ID..."
                  className="w-full bg-gray-50 border border-gray-200 rounded-lg pl-9 pr-8 py-2 text-[13px] focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 focus:bg-white outline-none transition-all placeholder:text-gray-300"
                />
                {filters.search && (
                  <button onClick={() => updateFilter("search", "")} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-300 hover:text-gray-500">
                    <X size={14} />
                  </button>
                )}
              </div>
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-gray-400 uppercase tracking-wide mb-1.5">City</label>
              <input
                list="bulk-cities"
                value={filters.city}
                onChange={(e) => { setFilters((p) => ({ ...p, city: e.target.value })); setPage(1); }}
                placeholder="Any city"
                className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-[13px] focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 focus:bg-white outline-none transition-all placeholder:text-gray-300"
              />
              <datalist id="bulk-cities">
                {cities.map((c) => <option key={c} value={c} />)}
              </datalist>
            </div>
          </div>

          {/* Date range row */}
          <div className="flex flex-wrap items-end gap-x-8 gap-y-3 p-4 border-b border-gray-100">
            <div>
              <label className="block text-[10px] font-semibold text-gray-400 uppercase tracking-wide mb-2">Date Range</label>
              <div className="flex flex-wrap items-center gap-1.5">
                {[["today", "Today"], ["yesterday", "Yesterday"]].map(([k, v]) => {
                  const active = filters.dateMode === k;
                  return (
                    <button key={k} onClick={() => updateFilter("dateMode", active ? "" : k)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[12px] font-medium transition-all ${active ? "bg-blue-600 text-white shadow-sm" : "bg-gray-50 text-gray-500 border border-gray-200 hover:border-blue-300 hover:text-blue-600"}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${active ? "bg-white/80" : "bg-gray-400"}`} />
                      {v}
                    </button>
                  );
                })}
                <button onClick={() => updateFilter("dateMode", "range")}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[12px] font-medium transition-all ${filters.dateMode === "range" ? "bg-blue-600 text-white shadow-sm" : "bg-gray-50 text-gray-500 border border-gray-200 hover:border-blue-300 hover:text-blue-600"}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${filters.dateMode === "range" ? "bg-white/80" : "bg-gray-400"}`} />
                  Custom range
                </button>
              </div>
            </div>
            {(filters.dateMode === "range" || filters.dateFrom || filters.dateTo) && (
              <div className="flex items-center gap-2 pb-0.5">
                <input
                  type="date"
                  value={filters.dateFrom}
                  max={filters.dateTo && filters.dateTo < todayStr ? filters.dateTo : todayStr}
                  onChange={(e) => handleDateFromChange(e.target.value)}
                  className="bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-[13px] focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none transition-all"
                />
                <span className="text-gray-400 text-[12px]">to</span>
                <input
                  type="date"
                  value={filters.dateTo}
                  max={todayStr}
                  min={filters.dateFrom || undefined}
                  onChange={(e) => handleDateToChange(e.target.value)}
                  className="bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-[13px] focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none transition-all"
                />
                {(filters.dateFrom || filters.dateTo) && (
                  <button onClick={() => { updateFilter("dateFrom", ""); updateFilter("dateTo", ""); }}
                    className="p-1.5 rounded-lg text-gray-300 hover:text-red-500 hover:bg-red-50 transition-all" title="Clear date range">
                    <X size={15} />
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Filter groups */}
          <div className="flex flex-wrap items-start gap-x-8 gap-y-4 p-4">
            {/* Status */}
            <div className="min-w-[150px]">
              <label className="block text-[10px] font-semibold text-gray-400 uppercase tracking-wide mb-2">Status</label>
              <div className="flex flex-wrap gap-1.5">
                {Object.entries(STATUS_LABELS).map(([k, v]) => {
                  const active = filters.status.includes(k);
                  return (
                    <button key={k} onClick={() => toggleArrayFilter("status", k)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[12px] font-medium transition-all ${active ? "bg-blue-600 text-white shadow-sm" : "bg-gray-50 text-gray-500 border border-gray-200 hover:border-blue-300 hover:text-blue-600"}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${active ? "bg-white/80" : STATUS_DOT[Number(k)] || "bg-gray-300"}`} />
                      {v}
                    </button>
                  );
                })}
                <button onClick={() => toggleArrayFilter("status", "completed")}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[12px] font-medium transition-all ${filters.status.includes("completed") ? "bg-blue-600 text-white shadow-sm" : "bg-gray-50 text-gray-500 border border-gray-200 hover:border-blue-300 hover:text-blue-600"}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${filters.status.includes("completed") ? "bg-white/80" : "bg-emerald-500"}`} />
                  Completed
                </button>
              </div>
            </div>

            {/* Quality */}
            <div className="min-w-[150px]">
              <label className="block text-[10px] font-semibold text-gray-400 uppercase tracking-wide mb-2">Quality</label>
              <div className="flex flex-wrap gap-1.5">
                {[["1", "Cold", "❄️"], ["2", "Warm", "⚡"], ["3", "Hot", "🔥"]].map(([k, v, icon]) => {
                  const active = filters.quality.includes(k);
                  return (
                    <button key={k} onClick={() => toggleArrayFilter("quality", k)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[12px] font-medium transition-all ${active ? "bg-blue-600 text-white shadow-sm" : "bg-gray-50 text-gray-500 border border-gray-200 hover:border-blue-300 hover:text-blue-600"}`}>
                      {icon} {v}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Visit Status */}
            <div className="min-w-[150px]">
              <label className="block text-[10px] font-semibold text-gray-400 uppercase tracking-wide mb-2">Visit Status</label>
              <div className="flex flex-wrap gap-1.5">
                {[["scheduled", "Schedule"], ["visit", "Site Visit"], ["visited", "Visited"], ["not_required", "Not Required"]].map(([k, v]) => {
                  const active = filters.visitStatus.includes(k);
                  return (
                    <button key={k} onClick={() => toggleArrayFilter("visitStatus", k)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[12px] font-medium transition-all ${active ? "bg-blue-600 text-white shadow-sm" : "bg-gray-50 text-gray-500 border border-gray-200 hover:border-blue-300 hover:text-blue-600"}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${active ? "bg-white/80" : k === "scheduled" ? "bg-purple-500" : k === "visit" ? "bg-teal-500" : "bg-gray-400"}`} />
                      {v}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Source */}
            <div className="min-w-[150px]">
              <label className="block text-[10px] font-semibold text-gray-400 uppercase tracking-wide mb-2">Source</label>
              <div className="flex flex-wrap gap-1.5">
                {[["website", "Website"], ["whatsapp", "WhatsApp"], ["call", "Phone"], ["instagram", "Instagram"], ["facebook", "Facebook"], ["walkin", "Walk-in"], ["past_walkin", "Past Walk-in"], ["bulk_import", "Import"]].map(([k, v]) => {
                  const active = filters.sourceChannel.includes(k);
                  return (
                    <button key={k} onClick={() => toggleArrayFilter("sourceChannel", k)}
                      className={`inline-flex items-center px-2.5 py-1 rounded-lg text-[12px] font-medium transition-all ${active ? "bg-blue-600 text-white shadow-sm" : "bg-gray-50 text-gray-500 border border-gray-200 hover:border-blue-300 hover:text-blue-600"}`}>
                      {v}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* BHK */}
            <div className="min-w-[150px]">
              <label className="block text-[10px] font-semibold text-gray-400 uppercase tracking-wide mb-2">BHK</label>
              <div className="flex flex-wrap gap-1.5">
                {[["2bhk", "2 BHK"], ["3bhk", "3 BHK"], ["4bhk", "4 BHK"]].map(([k, v]) => {
                  const active = filters.bhk.includes(k);
                  return (
                    <button key={k} onClick={() => toggleArrayFilter("bhk", k)}
                      className={`inline-flex items-center px-2.5 py-1 rounded-lg text-[12px] font-medium transition-all ${active ? "bg-blue-600 text-white shadow-sm" : "bg-gray-50 text-gray-500 border border-gray-200 hover:border-blue-300 hover:text-blue-600"}`}>
                      {v}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Tower */}
            <div className="min-w-[150px]">
              <label className="block text-[10px] font-semibold text-gray-400 uppercase tracking-wide mb-2">Tower</label>
              <div className="flex flex-wrap gap-1.5">
                {[["A", "A"], ["B", "B"], ["C", "C"], ["D", "D"], ["E", "E"], ["any", "Any"]].map(([k, v]) => {
                  const active = filters.tower.includes(k);
                  return (
                    <button key={k} onClick={() => toggleArrayFilter("tower", k)}
                      className={`inline-flex items-center px-2.5 py-1 rounded-lg text-[12px] font-medium transition-all ${active ? "bg-blue-600 text-white shadow-sm" : "bg-gray-50 text-gray-500 border border-gray-200 hover:border-blue-300 hover:text-blue-600"}`}>
                      {v}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Move-In */}
            <div className="min-w-[150px]">
              <label className="block text-[10px] font-semibold text-gray-400 uppercase tracking-wide mb-2">Move-In</label>
              <div className="flex flex-wrap gap-1.5">
                {[["immediate", "Immediate"], ["within_1month", "1 Month"], ["1_3months", "1-3 Mo"], ["3plus_months", "3+ Mo"]].map(([k, v]) => {
                  const active = filters.moveIn.includes(k);
                  return (
                    <button key={k} onClick={() => toggleArrayFilter("moveIn", k)}
                      className={`inline-flex items-center px-2.5 py-1 rounded-lg text-[12px] font-medium transition-all ${active ? "bg-blue-600 text-white shadow-sm" : "bg-gray-50 text-gray-500 border border-gray-200 hover:border-blue-300 hover:text-blue-600"}`}>
                      {v}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Floor */}
            <div className="min-w-[150px]">
              <label className="block text-[10px] font-semibold text-gray-400 uppercase tracking-wide mb-2">Floor</label>
              <div className="flex flex-wrap gap-1.5">
                {[["ground", "G"], ["1st", "1st"], ["2nd", "2nd"], ["3rd", "3rd"], ["4th", "4th"], ["5th", "5th"], ["6th", "6th"], ["any", "Any"]].map(([k, v]) => {
                  const active = filters.floor.includes(k);
                  return (
                    <button key={k} onClick={() => toggleArrayFilter("floor", k)}
                      className={`inline-flex items-center px-2.5 py-1 rounded-lg text-[12px] font-medium transition-all ${active ? "bg-blue-600 text-white shadow-sm" : "bg-gray-50 text-gray-500 border border-gray-200 hover:border-blue-300 hover:text-blue-600"}`}>
                      {v}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Occupation */}
            <div className="min-w-[150px]">
              <label className="block text-[10px] font-semibold text-gray-400 uppercase tracking-wide mb-2">Occupation</label>
              <div className="flex flex-wrap gap-1.5">
                {[["working_professional", "Working"], ["business", "Business"], ["doctor", "Doctor"], ["engineer", "Engineer"], ["lawyer", "Lawyer"], ["govt_employee", "Govt"], ["it_sector", "IT"], ["other", "Other"]].map(([k, v]) => {
                  const active = filters.occupation.includes(k);
                  return (
                    <button key={k} onClick={() => toggleArrayFilter("occupation", k)}
                      className={`inline-flex items-center px-2.5 py-1 rounded-lg text-[12px] font-medium transition-all ${active ? "bg-blue-600 text-white shadow-sm" : "bg-gray-50 text-gray-500 border border-gray-200 hover:border-blue-300 hover:text-blue-600"}`}>
                      {v}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Selection Bar */}
      {filtered.length > 0 && (
        <div className="flex items-center gap-4 text-[13px] mb-2 px-0.5">
          <label className="flex items-center gap-2 cursor-pointer select-none group">
            <input
              type="checkbox"
              checked={allVisibleSelected}
              ref={(el) => { if (el) el.indeterminate = someSelected && !allVisibleSelected; }}
              onChange={toggleSelectAll}
              className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
            />
            <span className="text-gray-500 group-hover:text-gray-700 transition-colors">
              Page ({paged.length})
            </span>
          </label>
          <button onClick={() => { setSelectedIds(new Set(filtered.map((l) => l.id))); }} className="text-blue-500 hover:text-blue-700 font-medium transition-colors">
            Select all {filtered.length}
          </button>
          {selectedIds.size > 0 && (
            <button onClick={() => setSelectedIds(new Set())} className="text-gray-400 hover:text-red-500 transition-colors">
              Clear
            </button>
          )}
          <span className="text-gray-300">|</span>
          <span className="text-gray-400">
            {filtered.length} lead{filtered.length !== 1 ? "s" : ""} found
          </span>
        </div>
      )}

      {/* Lead Table */}
      <div className="bg-white rounded-xl border border-gray-200/80 overflow-hidden flex-1">
        <div className="overflow-x-auto">
          <table className="w-full text-[13px]">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="w-10 px-4 py-3"></th>
                <th className="text-left px-4 py-3 text-[11px] font-semibold text-gray-400 uppercase tracking-wider">ID</th>
                <th className="text-left px-4 py-3 text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Name</th>
                <th className="text-left px-4 py-3 text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Phone</th>
                <th className="text-left px-4 py-3 text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Status</th>
                <th className="text-left px-4 py-3 text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Quality</th>
                <th className="text-left px-4 py-3 text-[11px] font-semibold text-gray-400 uppercase tracking-wider">City</th>
                <th className="text-left px-4 py-3 text-[11px] font-semibold text-gray-400 uppercase tracking-wider">BHK</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {loading ? (
                <tr><td colSpan={8} className="px-4 py-24 text-center">
                  <div className="flex flex-col items-center gap-3">
                    <Loader2 size={24} className="animate-spin text-blue-500" />
                    <span className="text-[13px] text-gray-400">Loading leads...</span>
                  </div>
                </td></tr>
              ) : paged.length === 0 ? (
                <tr><td colSpan={8} className="px-4 py-24 text-center">
                  <div className="flex flex-col items-center gap-2">
                    <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center">
                      <Search size={20} className="text-gray-300" />
                    </div>
                    <span className="text-[13px] text-gray-400">No leads match your filters</span>
                    {activeFilterCount > 0 && (
                      <button onClick={resetFilters} className="text-[12px] text-blue-500 hover:text-blue-700 mt-1">
                        Clear filters
                      </button>
                    )}
                  </div>
                </td></tr>
              ) : paged.map((l) => {
                const w = parseWizardData(l.wizardData);
                const isSelected = selectedIds.has(l.id);
                const sk = numKey(l.status);
                const qk = toNum(l.quality, QUALITY_MAP);
                return (
                  <tr
                    key={l.id}
                    onClick={() => toggleSelect(l.id)}
                    className={`cursor-pointer transition-all ${
                      isSelected
                        ? "bg-blue-50/50"
                        : "hover:bg-gray-50/80"
                    }`}
                  >
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelect(l.id)}
                        onClick={(e) => e.stopPropagation()}
                        className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-[12px] text-gray-400 font-mono bg-gray-50 px-1.5 py-0.5 rounded">{l.leadNumber}</span>
                    </td>
                    <td className="px-4 py-3 font-medium text-gray-900 flex items-center gap-1.5">
                      {l.name}
                      {l.isImported && (
                        <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold bg-amber-100 text-amber-700 ring-1 ring-amber-200/60">
                          Past visit
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-gray-500 font-mono text-[12px]">{l.mobileNumber}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold ${STATUS_BG[sk] || "bg-gray-100 text-gray-600"}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${STATUS_DOT[sk] || "bg-gray-400"}`} />
                        {STATUS_LABELS[sk] || String(l.status)}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {l.quality != null ? (
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${QUALITY_BG[qk] || "bg-gray-100 text-gray-500"}`}>
                          {qk === 3 ? "🔥" : qk === 2 ? "⚡" : ""} {QUALITY_LABELS[qk] || String(l.quality)}
                        </span>
                      ) : <span className="text-gray-300">—</span>}
                    </td>
                    <td className="px-4 py-3 text-gray-500 text-[12px]">{l.city || "—"}</td>
                    <td className="px-4 py-3 text-gray-500 text-[12px]">{safeStr(w.bhkConfiguration) || "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100">
            <span className="text-[12px] text-gray-400">
              Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, filtered.length)} of {filtered.length}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="p-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
              >
                <ChevronLeft size={16} className="text-gray-500" />
              </button>
              {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                let pageNum: number;
                if (totalPages <= 5) {
                  pageNum = i + 1;
                } else if (page <= 3) {
                  pageNum = i + 1;
                } else if (page >= totalPages - 2) {
                  pageNum = totalPages - 4 + i;
                } else {
                  pageNum = page - 2 + i;
                }
                return (
                  <button
                    key={pageNum}
                    onClick={() => setPage(pageNum)}
                    className={`w-8 h-8 rounded-lg text-[13px] font-medium transition-all ${
                      page === pageNum
                        ? "bg-blue-600 text-white shadow-sm"
                        : "text-gray-500 hover:bg-gray-50"
                    }`}
                  >
                    {pageNum}
                  </button>
                );
              })}
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                className="p-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
              >
                <ChevronRight size={16} className="text-gray-500" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Send Results */}
      {sendResult && (
        <div
          style={{ animation: "popIn 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275)" }}
          className={`fixed top-4 left-1/2 -translate-x-1/2 z-[60] rounded-xl border p-4 shadow-lg max-w-md w-full ${
          sendResult.failed > 0
            ? "bg-amber-50 border-amber-200"
            : "bg-green-50 border-green-200"
        }`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              {sendResult.failed > 0 ? (
                <AlertTriangle size={18} className="text-amber-500" />
              ) : (
                <CheckCircle size={18} className="text-green-500" />
              )}
              <span className="font-semibold text-sm text-gray-800">
                {sendResult.sent} sent, {sendResult.failed} failed out of {sendResult.total}
              </span>
            </div>
            <button onClick={() => setSendResult(null)} className="text-gray-400 hover:text-gray-600 transition-colors">
              <X size={16} />
            </button>
          </div>
          {sendResult.results.filter((r: any) => r.status === "failed").length > 0 && (
            <div className="text-[12px] text-amber-700 space-y-0.5 mt-2.5 pl-7">
              {sendResult.results.filter((r: any) => r.status === "failed").map((r: any, i: number) => (
                <div key={i}>{r.leadName}: {r.error}</div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Sticky Action Bar */}
      {filtered.length > 0 && (
        <div className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-sm border-t border-gray-200/80 shadow-[0_-4px_20px_rgba(0,0,0,0.06)]">
          <div className="max-w-7xl mx-auto px-6 py-3 flex items-center gap-5">
            <div className="flex-1 min-w-0">
              {selectedIds.size > 0 ? (
                <div className="flex items-center gap-3">
                  <div className="flex-1 max-w-xs">
                    <select
                      value={selectedTemplate}
                      onChange={(e) => { setSelectedTemplate(e.target.value); setTemplateParams({}); }}
                      className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-[13px] focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none transition-all appearance-none"
                    >
                      <option value="">Select template...</option>
                      {WHATSAPP_TEMPLATES.map((t) => (
                        <option key={t.name} value={t.name}>{t.label}</option>
                      ))}
                    </select>
                  </div>
                  {template && template.params.filter((p) => p.type !== "auto").length > 0 && (
                    <div className="flex items-center gap-2">
                      {template.params.filter((p) => p.type !== "auto").map((p) => (
                        <input
                          key={p.key}
                          type={p.type === "datetime" ? "datetime-local" : "text"}
                          value={templateParams[p.key] ?? p.defaultValue ?? ""}
                          onChange={(e) => setTemplateParams((prev) => ({ ...prev, [p.key]: e.target.value }))}
                          placeholder={p.label}
                          className="bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-[13px] focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none w-48 transition-all"
                        />
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex items-center gap-2 text-[13px] text-gray-400">
                  <FileDown size={14} />
                  <span>Download filtered leads as PDF</span>
                </div>
              )}
              {selectedIds.size > 0 && template && (
                <p className="text-[11px] text-gray-400 mt-1 ml-0.5">{template.description}</p>
              )}
            </div>

            <div className="flex items-center gap-3 shrink-0">
              {selectedIds.size > 0 && (
                <div className="flex items-center gap-2 px-3 py-1.5 bg-gray-50 rounded-lg">
                  <MessageCircle size={14} className="text-green-500" />
                  <span className="text-[13px] font-semibold text-gray-700">{selectedIds.size}</span>
                  <span className="text-[12px] text-gray-400">lead{selectedIds.size !== 1 ? "s" : ""}</span>
                </div>
              )}
              <button
                onClick={handleDownloadPdf}
                disabled={downloadingPdf || selectedIds.size === 0}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-[13px] font-semibold border border-blue-200 text-blue-600 hover:bg-blue-50 hover:border-blue-300 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {downloadingPdf ? (
                  <><Loader2 size={14} className="animate-spin" /> Generating...</>
                ) : (
                  <><FileDown size={14} /> Download PDF</>
                )}
              </button>
              {selectedIds.size > 0 && (
                <>
                  <button
                    onClick={() => setConfirmDeleteOpen(true)}
                    disabled={deleting}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-[13px] font-semibold border border-red-200 text-red-600 hover:bg-red-50 hover:border-red-300 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    {deleting ? (
                      <><Loader2 size={14} className="animate-spin" /> Deleting...</>
                    ) : (
                      <><Trash2 size={14} /> Delete</>
                    )}
                  </button>
                  <button
                    onClick={handleSend}
                    disabled={!template || sending}
                    className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-[13px] font-semibold text-white transition-all ${
                      !template || sending
                        ? "bg-gray-200 text-gray-400 cursor-not-allowed"
                        : "bg-green-600 hover:bg-green-700 shadow-sm hover:shadow"
                    }`}
                  >
                    {sending ? (
                      <><Loader2 size={14} className="animate-spin" /> Sending...</>
                    ) : (
                      <><Send size={14} /> Send</>
                    )}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Confirm Dialog */}
      {confirmOpen && template && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-green-50 flex items-center justify-center">
                  <Send size={18} className="text-green-600" />
                </div>
                <div>
                  <h3 className="text-[15px] font-bold text-gray-900">Confirm Bulk Send</h3>
                  <p className="text-[12px] text-gray-400">Review before sending</p>
                </div>
              </div>
              <p className="text-[13px] text-gray-600 mb-4">
                Send <span className="font-semibold text-gray-800">{template.label}</span> to{" "}
                <span className="font-semibold text-gray-800">{selectedIds.size} lead{selectedIds.size !== 1 ? "s" : ""}</span>?
              </p>
              {template.params.filter((p) => p.type !== "auto").length > 0 && (
                <div className="bg-gray-50 rounded-xl p-3.5 space-y-2 text-[13px] mb-4">
                  {template.params.filter((p) => p.type !== "auto").map((p) => (
                    <div key={p.key} className="flex justify-between items-center">
                      <span className="text-gray-400">{p.label}</span>
                      <span className="font-medium text-gray-700">{templateParams[p.key] ?? p.defaultValue}</span>
                    </div>
                  ))}
                </div>
              )}
              <div className="flex items-start gap-2 bg-amber-50 rounded-lg px-3 py-2.5">
                <AlertTriangle size={14} className="text-amber-500 mt-0.5 shrink-0" />
                <p className="text-[12px] text-amber-700">
                  Each lead will receive the message separately. This may take a few minutes.
                </p>
              </div>
            </div>
            <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-end gap-2.5">
              <button onClick={() => setConfirmOpen(false)}
                className="px-4 py-2 text-[13px] font-medium text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
                Cancel
              </button>
              <button onClick={confirmSend}
                className="px-5 py-2 rounded-lg text-[13px] font-semibold text-white bg-green-600 hover:bg-green-700 shadow-sm transition-all">
                Send to {selectedIds.size} lead{selectedIds.size !== 1 ? "s" : ""}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Delete Dialog */}
      {confirmDeleteOpen && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-red-50 flex items-center justify-center">
                  <Trash2 size={18} className="text-red-600" />
                </div>
                <div>
                  <h3 className="text-[15px] font-bold text-gray-900">Delete Leads</h3>
                  <p className="text-[12px] text-gray-400">This action cannot be undone</p>
                </div>
              </div>
              <p className="text-[13px] text-gray-600">
                Permanently delete <span className="font-semibold text-gray-800">{selectedIds.size} lead{selectedIds.size !== 1 ? "s" : ""}</span> and all their associated data?
              </p>
            </div>
            <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-end gap-2.5">
              <button onClick={() => setConfirmDeleteOpen(false)}
                className="px-4 py-2 text-[13px] font-medium text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
                Cancel
              </button>
              <button onClick={confirmBulkDelete}
                className="px-5 py-2 rounded-lg text-[13px] font-semibold text-white bg-red-600 hover:bg-red-700 shadow-sm transition-all">
                Delete {selectedIds.size} lead{selectedIds.size !== 1 ? "s" : ""}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Spacer for sticky bar */}
      {filtered.length > 0 && <div className="h-20" />}

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-[60] bg-gray-900 text-white px-4 py-3 rounded-lg shadow-lg text-sm font-medium">
          {toast}
        </div>
      )}
    </div>
  );
}
