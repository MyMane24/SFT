import React, { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  FileText, Search, PlayCircle, Trash2, Clock, User, Phone,
} from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { apiService } from "../../services/api";

interface LeadDraft {
  id: number;
  name: string;
  mobileNumber: string;
  currentStep: number;
  updatedAt: string;
}

const STEP_LABELS: Record<number, string> = {
  1: "Customer Info",
  2: "Requirement & Qualification",
  3: "Review",
};

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export function DraftsSection() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [drafts, setDrafts] = useState<LeadDraft[]>([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState<number | null>(null);

  const loadDrafts = useCallback(async (term?: string) => {
    if (!token) return;
    setLoading(true);
    try {
      const data: any = await apiService.getLeadDrafts(token, { search: term || undefined, pageSize: 20 });
      setDrafts(data.drafts ?? []);
      setTotal(data.total ?? 0);
    } catch {
      setDrafts([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadDrafts();
  }, [loadDrafts]);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setSearch(searchInput);
    loadDrafts(searchInput);
  }

  function handleResume(draftId: number) {
    navigate(`/add-lead/buyer?draft=${draftId}`);
  }

  async function handleDelete(id: number) {
    if (!token || !confirm("Delete this draft?")) return;
    setDeleting(id);
    try {
      await apiService.deleteLeadDraft(token, id);
      setDrafts((prev) => prev.filter((d) => d.id !== id));
      setTotal((t) => t - 1);
    } catch {
    } finally {
      setDeleting(null);
    }
  }

  return (
    <div className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-100">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <FileText size={18} className="text-orange-500" />
            <h3 className="text-base font-semibold text-gray-900">Lead Drafts</h3>
            {total > 0 && (
              <span className="text-xs font-medium text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full">
                {total}
              </span>
            )}
          </div>
          {total > 3 && (
            <button
              onClick={() => navigate("/leads")}
              className="text-xs font-medium text-blue-600 hover:text-blue-700 transition-colors"
            >
              View All
            </button>
          )}
        </div>

        <form onSubmit={handleSearch} className="flex gap-2">
          <div className="relative flex-1">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by name or number..."
              className="w-full pl-8 pr-3 py-2 text-sm border border-gray-200 rounded-lg bg-gray-50 focus:outline-none focus:ring-2 focus:ring-orange-300 focus:border-transparent transition"
            />
          </div>
          <button
            type="submit"
            className="px-3 py-2 text-sm font-medium text-white bg-orange-500 rounded-lg hover:bg-orange-600 transition-colors"
          >
            Search
          </button>
        </form>
      </div>

      <div className="divide-y divide-gray-100">
        {loading ? (
          <div className="px-6 py-8 text-center">
            <div className="h-5 w-5 border-2 border-orange-300 border-t-orange-600 rounded-full animate-spin mx-auto" />
            <p className="text-sm text-gray-500 mt-2">Loading drafts...</p>
          </div>
        ) : drafts.length === 0 ? (
          <div className="px-6 py-8 text-center">
            <FileText size={32} className="mx-auto text-gray-300 mb-2" />
            <p className="text-sm text-gray-500">
              {search ? "No drafts match your search" : "No drafts saved yet"}
            </p>
            <p className="text-xs text-gray-400 mt-1">
              Drafts are saved automatically while adding a lead
            </p>
          </div>
        ) : (
          drafts.map((draft) => (
            <div key={draft.id} className="px-6 py-3 hover:bg-gray-50 transition-colors group">
              <div className="flex items-center justify-between">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <User size={14} className="text-gray-400 shrink-0" />
                    <span className="text-sm font-medium text-gray-900 truncate">
                      {draft.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 mt-1">
                    <div className="flex items-center gap-1">
                      <Phone size={11} className="text-gray-400" />
                      <span className="text-xs text-gray-500 font-mono">{draft.mobileNumber}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Clock size={11} className="text-gray-400" />
                      <span className="text-xs text-gray-500">{timeAgo(draft.updatedAt)}</span>
                    </div>
                    <span className="text-[10px] font-medium text-orange-600 bg-orange-50 px-1.5 py-0.5 rounded">
                      Step {draft.currentStep}: {STEP_LABELS[draft.currentStep] ?? "Unknown"}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={() => handleResume(draft.id)}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-orange-500 rounded-lg hover:bg-orange-600 transition-colors"
                  >
                    <PlayCircle size={13} />
                    Resume
                  </button>
                  <button
                    onClick={() => handleDelete(draft.id)}
                    disabled={deleting === draft.id}
                    className="p-1.5 text-gray-400 hover:text-red-500 rounded-lg hover:bg-red-50 transition-colors disabled:opacity-50"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
