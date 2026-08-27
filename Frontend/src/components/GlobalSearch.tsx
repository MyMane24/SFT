import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Search, User, X } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { apiService } from "../services/api";
import { normalizeStatus } from "../utils/normalizeStatus";
import { LeadStatusLabels } from "../types";

export default function GlobalSearch() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  useEffect(() => {
    if (!token || query.trim().length < 2) {
      setResults([]);
      setOpen(false);
      return;
    }
    const term = query.trim();
    const controller = new AbortController();
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const data = await apiService.getLeads(token, { search: term }, { signal: controller.signal });
        setResults(Array.isArray(data) ? data.slice(0, 10) : []);
        setOpen(true);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, token]);

  const goToLead = (lead: any) => {
    setOpen(false);
    setQuery("");
    navigate(`/lead/${lead.id}`);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelected((p) => Math.min(p + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelected((p) => Math.max(p - 1, 0));
    } else if (e.key === "Enter") {
      if (selected >= 0 && results[selected]) {
        goToLead(results[selected]);
      } else if (results.length > 0) {
        goToLead(results[0]);
      }
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  return (
    <div className="relative hidden md:block w-80" ref={containerRef}>
      <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
      <input
        value={query}
        onChange={(e) => { setQuery(e.target.value); setSelected(-1); }}
        onFocus={() => results.length > 0 && setOpen(true)}
        onKeyDown={onKeyDown}
        placeholder="Search leads (name / phone / ID)..."
        className="w-full border border-gray-200 rounded-lg pl-9 pr-8 py-2 text-sm bg-gray-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-400 transition-colors"
      />
      {query && (
        <button onClick={() => { setQuery(""); setOpen(false); }} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
          <X size={14} />
        </button>
      )}

      {open && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-xl overflow-hidden z-50">
          {loading ? (
            <div className="px-4 py-3 text-sm text-gray-400 flex items-center gap-2">
              <div className="w-4 h-4 border-2 border-gray-300 border-t-blue-500 rounded-full animate-spin" />
              Searching...
            </div>
          ) : results.length === 0 ? (
            <div className="px-4 py-3 text-sm text-gray-400">No leads found for "{query}"</div>
          ) : (
            <ul className="max-h-[320px] overflow-y-auto">
              {results.map((lead, i) => {
                const s = normalizeStatus(lead.status);
                return (
                  <li key={lead.id}>
                    <button
                      onClick={() => goToLead(lead)}
                      onMouseEnter={() => setSelected(i)}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 text-left transition-colors ${i === selected ? "bg-blue-50" : "hover:bg-blue-50/50"}`}
                    >
                      <div className="w-7 h-7 rounded-full bg-blue-100 flex items-center justify-center text-[11px] font-bold text-blue-700 shrink-0">
                        {lead.name?.charAt(0)?.toUpperCase() || "?"}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-gray-900 truncate">{lead.name}</p>
                        <p className="text-xs text-gray-500 truncate">{lead.leadNumber} · {lead.mobileNumber}</p>
                      </div>
                      <span className="text-[11px] text-gray-400 shrink-0">{LeadStatusLabels[s] || s}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
