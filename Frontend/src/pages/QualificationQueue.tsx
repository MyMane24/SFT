import { useState, useEffect, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft, Phone, Search, ChevronLeft, ChevronRight,
  CheckCircle, User, Upload, Clock, Trash2, Trash,
} from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { apiService } from "../services/api";

interface UnqualifiedLead {
  id: number;
  leadNumber: string;
  name: string;
  mobileNumber: string;
  email?: string;
  city?: string;
  budget?: number | null;
  sourceChannel?: string;
  createdAt: string;
}

const accentBg = "bg-[#367EC1]";
const accentBgHover = "hover:bg-[#2d6aa3]";
const accentText = "text-[#367EC1]";

function isMobileDevice() {
  return /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
}

export default function QualificationQueue() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [leads, setLeads] = useState<UnqualifiedLead[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const pageSize = 20;

  const [callModal, setCallModal] = useState<{ name: string; mobileNumber: string } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [confirmBulkOpen, setConfirmBulkOpen] = useState(false);
  const [bulkDeleting, setBulkDeleting] = useState(false);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const loadLeads = useCallback(async (signal?: AbortSignal) => {
    if (!token) return;
    setLoading(true);
    try {
      const data = await apiService.getLeads(token, { search, status: "Unqualified", page: String(page), pageSize: String(pageSize) }, { signal });
      if (Array.isArray(data)) {
        setLeads(data);
        setTotalCount(data.length);
      } else {
        setLeads(data.items || data.leads || []);
        setTotalCount(data.totalCount || data.total || 0);
      }
      setSelectedIds(new Set());
    } catch {
      setLeads([]);
    } finally {
      setLoading(false);
    }
  }, [token, search, page]);

  useEffect(() => {
    const ctrl = new AbortController();
    loadLeads(ctrl.signal);
    return () => ctrl.abort();
  }, [loadLeads]);

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  const allOnPageSelected = leads.length > 0 && leads.every((l) => selectedIds.has(l.id));

  function toggleSelect(id: number) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleSelectAllPage() {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allOnPageSelected) {
        leads.forEach((l) => next.delete(l.id));
      } else {
        leads.forEach((l) => next.add(l.id));
      }
      return next;
    });
  }

  function clearSelection() {
    setSelectedIds(new Set());
  }

  const handleBulkDelete = async () => {
    if (!token || bulkDeleting || selectedIds.size === 0) return;
    setConfirmBulkOpen(false);
    setBulkDeleting(true);
    const ids = Array.from(selectedIds);
    try {
      await apiService.bulkDeleteLeads(token, ids);
      setLeads((prev) => prev.filter((l) => !selectedIds.has(l.id)));
      setTotalCount((prev) => Math.max(0, prev - selectedIds.size));
      setSelectedIds(new Set());
      showToast(`${ids.length} lead${ids.length !== 1 ? "s" : ""} deleted`);
    } catch {
      showToast("Failed to delete leads");
    } finally {
      setBulkDeleting(false);
    }
  };

  const handleQualify = (lead: UnqualifiedLead) => {
    navigate("/add-lead/buyer", {
      state: {
        qualificationData: {
          leadId: lead.id,
          name: lead.name,
          mobileNumber: lead.mobileNumber,
          email: lead.email || "",
          city: lead.city || "",
          sourceChannel: lead.sourceChannel || "bulk_import",
        },
      },
    });
  };

  const handleDelete = async (lead: UnqualifiedLead) => {
    if (!token || deletingId) return;
    if (!window.confirm(`Delete "${lead.name}"? This cannot be undone.`)) return;
    setDeletingId(lead.id);
    try {
      await apiService.deleteLead(token, lead.id);
      setLeads((prev) => prev.filter((l) => l.id !== lead.id));
      setTotalCount((prev) => Math.max(0, prev - 1));
      showToast("Lead deleted");
    } catch {
      showToast("Failed to delete lead");
    } finally {
      setDeletingId(null);
    }
  };

  const timeSince = (dateStr: string) => {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link to="/leads" className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
              <ArrowLeft size={20} className="text-gray-600" />
            </Link>
            <div>
              <h1 className="text-xl font-bold text-gray-900">Qualification Queue</h1>
              <p className="text-sm text-gray-500">
                {totalCount} lead{totalCount !== 1 ? "s" : ""} waiting to be qualified
              </p>
            </div>
          </div>
          <Link
            to="/import-leads"
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold text-white ${accentBg} ${accentBgHover} transition-colors`}
          >
            <Upload size={16} />
            Import Leads
          </Link>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-6 py-6">
        {/* Search Bar */}
        <div className="relative mb-6">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search by name or phone..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-[#367EC1] focus:border-[#367EC1] outline-none"
          />
        </div>

        {/* Bulk selection bar */}
        {leads.length > 0 && (
          <div className="flex items-center gap-3 mb-4 px-1">
            <label className="flex items-center gap-2 cursor-pointer select-none text-sm text-gray-600">
              <input
                type="checkbox"
                checked={allOnPageSelected}
                onChange={toggleSelectAllPage}
                className="w-4 h-4 rounded border-gray-300 text-[#367EC1] focus:ring-[#367EC1]"
              />
              Select all on page ({leads.length})
            </label>
            {selectedIds.size > 0 && (
              <>
                <span className="text-sm text-gray-500">
                  {selectedIds.size} selected
                </span>
                <button
                  onClick={clearSelection}
                  className="text-xs font-medium text-gray-400 hover:text-gray-600 transition-colors"
                >
                  Clear
                </button>
                <button
                  onClick={() => setConfirmBulkOpen(true)}
                  disabled={bulkDeleting}
                  className="ml-auto inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors disabled:opacity-60"
                >
                  {bulkDeleting ? (
                    <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin inline-block" />
                  ) : (
                    <Trash size={14} />
                  )}
                  Delete Selected
                </button>
              </>
            )}
          </div>
        )}

        {/* Lead Cards */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <span className="w-8 h-8 border-2 border-[#367EC1] border-t-transparent rounded-full animate-spin" />
          </div>
        ) : leads.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-xl border border-gray-200">
            <CheckCircle size={48} className="mx-auto mb-4 text-green-400" />
            <p className="text-lg font-semibold text-gray-700">All caught up!</p>
            <p className="text-sm text-gray-500 mt-1">No unqualified leads in the queue</p>
            <Link
              to="/import-leads"
              className={`inline-flex items-center gap-2 mt-4 px-4 py-2 rounded-lg text-sm font-semibold text-white ${accentBg} ${accentBgHover}`}
            >
              <Upload size={16} />
              Import More Leads
            </Link>
          </div>
        ) : (
          <div className="grid gap-3">
            {leads.map((lead) => (
              <div
                key={lead.id}
                className="bg-white rounded-xl border border-gray-200 p-4 flex items-center justify-between hover:shadow-sm transition-shadow"
              >
                <div className="flex items-center gap-4">
                  <input
                    type="checkbox"
                    checked={selectedIds.has(lead.id)}
                    onChange={() => toggleSelect(lead.id)}
                    aria-label={`Select ${lead.name}`}
                    className="w-4 h-4 rounded border-gray-300 text-[#367EC1] focus:ring-[#367EC1] shrink-0"
                  />
                  <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                    <User size={18} className="text-[#367EC1]" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-gray-900">{lead.name}</span>
                      <span className="text-xs text-gray-400">{lead.leadNumber}</span>
                    </div>
                    <div className="flex items-center gap-3 text-sm text-gray-500 mt-0.5">
                      <span className="flex items-center gap-1">
                        <Phone size={12} /> {lead.mobileNumber}
                      </span>
                      {lead.sourceChannel && (
                        <span className="px-1.5 py-0.5 bg-gray-100 rounded text-xs">
                          {lead.sourceChannel}
                        </span>
                      )}
                      <span className="flex items-center gap-1">
                        <Clock size={12} /> {timeSince(lead.createdAt)}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      if (isMobileDevice()) {
                        window.location.href = `tel:${lead.mobileNumber}`;
                      } else {
                        setCallModal({ name: lead.name, mobileNumber: lead.mobileNumber });
                      }
                    }}
                    className="px-3 py-1.5 text-xs font-medium border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
                  >
                    Call
                  </button>
                  <button
                    onClick={() => handleQualify(lead)}
                    className={`px-3 py-1.5 text-xs font-semibold text-white rounded-lg ${accentBg} ${accentBgHover} transition-colors`}
                  >
                    Qualify
                  </button>
                  <button
                    onClick={() => handleDelete(lead)}
                    disabled={deletingId === lead.id}
                    className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-40"
                    title="Delete lead"
                  >
                    {deletingId === lead.id ? (
                      <span className="w-3.5 h-3.5 border-2 border-red-400 border-t-transparent rounded-full animate-spin inline-block" />
                    ) : (
                      <Trash2 size={14} />
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-4 mt-6">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="p-2 rounded-lg border border-gray-300 disabled:opacity-40 hover:bg-gray-50"
            >
              <ChevronLeft size={18} />
            </button>
            <span className="text-sm text-gray-600">
              Page {page} of {totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="p-2 rounded-lg border border-gray-300 disabled:opacity-40 hover:bg-gray-50"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        )}
      </div>

      {/* Call Modal (Desktop) */}
      {callModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-sm shadow-xl text-center">
            <div className="px-6 pt-6 pb-4">
              <div className="w-16 h-16 rounded-full bg-blue-100 flex items-center justify-center mx-auto mb-4">
                <Phone size={28} className="text-[#367EC1]" />
              </div>
              <p className="text-sm text-gray-500 mb-1">{callModal.name}</p>
              <p className="text-5xl font-mono font-bold text-gray-900 tracking-wider select-all">
                {callModal.mobileNumber}
              </p>
            </div>
            <div className="px-6 pb-6 flex gap-3">
              <button
                onClick={() => {
                  navigator.clipboard.writeText(callModal.mobileNumber);
                  showToast("Number copied!");
                }}
                className="flex-1 px-4 py-3 rounded-xl text-sm font-semibold border border-gray-300 text-gray-700 hover:bg-gray-50 transition-colors"
              >
                Copy Number
              </button>
              <a
                href={`tel:${callModal.mobileNumber}`}
                className={`flex-1 px-4 py-3 rounded-xl text-sm font-semibold text-white text-center ${accentBg} ${accentBgHover} transition-colors`}
              >
                Call
              </a>
            </div>
            <button
              onClick={() => setCallModal(null)}
              className="w-full py-3 border-t border-gray-100 text-sm font-medium text-gray-500 hover:bg-gray-50 rounded-b-2xl transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Bulk Delete Confirmation */}
      {confirmBulkOpen && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-sm shadow-xl text-center">
            <div className="px-6 pt-6 pb-4">
              <div className="w-14 h-14 rounded-full bg-red-100 flex items-center justify-center mx-auto mb-4">
                <Trash2 size={26} className="text-red-600" />
              </div>
              <h3 className="text-lg font-bold text-gray-900">Delete {selectedIds.size} leads?</h3>
              <p className="text-sm text-gray-500 mt-2">
                This will permanently remove the {selectedIds.size} selected lead
                {selectedIds.size !== 1 ? "s" : ""} from the qualification queue. This cannot be undone.
              </p>
            </div>
            <div className="px-6 pb-6 flex gap-3">
              <button
                onClick={() => setConfirmBulkOpen(false)}
                className="flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold border border-gray-300 text-gray-700 hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleBulkDelete}
                className="flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-red-600 hover:bg-red-700 transition-colors"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-6 right-6 bg-gray-900 text-white px-4 py-3 rounded-lg shadow-lg text-sm font-medium z-50">
          {toast}
        </div>
      )}
    </div>
  );
}
