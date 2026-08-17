import { useState, useEffect, useCallback } from "react";
import { CalendarCheck, MapPin, Phone, Clock, CheckCircle, Ban, Play, X, Building2, Navigation, MessageCircle, Star } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { apiService } from "../services/api";
import { VisitFeedbackModal } from "../components/leads/VisitFeedbackModal";

const IST_TZ = "Asia/Kolkata";

const STATUS_COLORS: Record<string, string> = {
  Assigned: "bg-blue-100 text-blue-700 border-blue-200",
  Scheduled: "bg-blue-100 text-blue-700 border-blue-200",
  InProgress: "bg-yellow-100 text-yellow-700 border-yellow-200",
  Completed: "bg-green-100 text-green-700 border-green-200",
  Cancelled: "bg-gray-100 text-gray-500 border-gray-200 line-through",
};

const REACTION_COLORS: Record<string, string> = {
  "Ready to Buy": "bg-green-100 text-green-700",
  "Positive": "bg-emerald-100 text-emerald-700",
  "Neutral": "bg-gray-100 text-gray-700",
  "Deferred": "bg-amber-100 text-amber-700",
  "Not Interested": "bg-red-100 text-red-700",
  "No Answer": "bg-gray-100 text-gray-600",
};

function waLink(mobile: string): string {
  const digits = (mobile || "").replace(/\D/g, "");
  const full = digits.length === 10 ? "91" + digits : digits;
  return `https://wa.me/${full}`;
}

const VISIT_MAP_LINK = "https://maps.app.goo.gl/yRRVRW6nAAmeAyu56";

function fmtDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", {
    weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: IST_TZ,
  });
}

function fmtTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-IN", {
    hour: "2-digit", minute: "2-digit", hour12: true, timeZone: IST_TZ,
  });
}

function istDateKey(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", {
    year: "numeric", month: "2-digit", day: "2-digit", timeZone: IST_TZ,
  });
}

function StatCard({ label, value, accent }: { label: string; value: number; accent: string }) {
  return (
    <div className="bg-white rounded-lg border border-gray-200 px-4 py-3 shadow-sm">
      <p className="text-xs text-gray-500">{label}</p>
      <p className={`text-2xl font-bold ${accent}`}>{value}</p>
    </div>
  );
}

export default function MySiteVisits() {
  const { token, user } = useAuth();
  const [visits, setVisits] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [feedbackVisit, setFeedbackVisit] = useState<{ visit: any; completing: boolean } | null>(null);

  const todayKey = new Date().toLocaleDateString("en-IN", {
    year: "numeric", month: "2-digit", day: "2-digit", timeZone: IST_TZ,
  });

  const loadVisits = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError("");
    try {
      const data = await apiService.getSiteVisits(token);
      const list = Array.isArray(data) ? data : Array.isArray((data as any)?.visits) ? (data as any).visits : [];
      setVisits(list);
    } catch (err: any) {
      setError(err?.message || "Failed to load your site visits");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadVisits();
  }, [loadVisits]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  };

  const handleStart = async (id: number) => {
    if (!token) return;
    setBusyId(id);
    try {
      await apiService.startSiteVisit(token, id);
      showToast("Visit started");
      loadVisits();
    } catch (err: any) {
      showToast(err?.message || "Failed to start visit");
    } finally {
      setBusyId(null);
    }
  };

  const handleCancel = async (v: any) => {
    if (!token) return;
    const reason = window.prompt("Cancellation reason:") ?? "";
    if (reason === null) return;
    setBusyId(v.id);
    try {
      await apiService.cancelSiteVisit(token, v.id, { cancellationReason: reason });
      showToast("Visit cancelled");
      loadVisits();
    } catch (err: any) {
      showToast(err?.message || "Failed to cancel visit");
    } finally {
      setBusyId(null);
    }
  };

  const now = new Date();
  const inProgress = visits.filter((v) => v.status === "InProgress");
  const upcoming = visits.filter(
    (v) => (v.status === "Assigned" || v.status === "Scheduled") && new Date(v.scheduledAt) >= now,
  );
  const todayCount = visits.filter((v) => istDateKey(v.scheduledAt) === todayKey).length;
  const completed = visits
    .filter((v) => v.status === "Completed")
    .sort((a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime())
    .slice(0, 15);

  const renderVisit = (v: any, allowActions: boolean) => {
    const isActive = v.status === "Assigned" || v.status === "Scheduled" || v.status === "InProgress";
    const busy = busyId === v.id;
    return (
      <div key={v.id} className="bg-white rounded-lg border border-gray-200 shadow-sm">
        <div className="px-4 py-3 flex flex-wrap items-start justify-between gap-2 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium border ${STATUS_COLORS[v.status] || "bg-gray-100 text-gray-600"}`}>
              {v.status}
            </span>
            <span className="text-xs text-gray-400">#{v.id}</span>
          </div>
          <div className="flex items-center gap-1.5 text-sm text-gray-700">
            <Clock size={14} className="text-gray-400" />
            <span className="font-medium">{fmtDate(v.scheduledAt)}</span>
            <span className="text-gray-400">•</span>
            <span>{fmtTime(v.scheduledAt)} – {fmtTime(new Date(new Date(v.scheduledAt).getTime() + (v.durationMinutes || 60) * 60000).toISOString())} IST</span>
          </div>
        </div>

        <div className="px-4 py-3 space-y-3">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
                <span className="text-sm font-bold text-blue-600">{(v.lead?.name || "?").charAt(0).toUpperCase()}</span>
              </span>
              <div>
                <p className="text-sm font-medium text-gray-900">{v.lead?.name || "Unknown lead"}</p>
                <p className="text-xs text-gray-500">{v.lead?.mobileNumber || "—"}</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 text-sm text-gray-700">
              <MapPin size={14} className="text-gray-400" />
              <span className="font-medium">{v.meetingPoint || "—"}</span>
            </div>
            {v.siteVisitProperties?.length > 0 && (
              <div className="flex items-center gap-1.5 text-sm text-gray-700">
                <Building2 size={14} className="text-gray-400" />
                <span>{v.siteVisitProperties.map((svp: any) => svp.property?.propertyCode || svp.propertyId).join(", ")}</span>
              </div>
            )}
          </div>

          {/* Contact & navigate */}
          <div className="flex flex-wrap gap-2">
            <a
              href={`tel:${v.lead?.mobileNumber || ""}`}
              className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-white bg-blue-500 rounded-lg hover:bg-blue-600 transition-colors"
            >
              <Phone size={14} /> Call
            </a>
            <a
              href={waLink(v.lead?.mobileNumber)}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-white bg-green-500 rounded-lg hover:bg-green-600 transition-colors"
            >
              <MessageCircle size={14} /> WhatsApp
            </a>
            <a
              href={VISIT_MAP_LINK}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-blue-50 hover:border-blue-300 transition-colors"
            >
              <Navigation size={14} /> Navigate
            </a>
            {v.status !== "Cancelled" && (
              <button
                onClick={() => setFeedbackVisit({ visit: v, completing: false })}
                className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-amber-50 hover:border-amber-300 transition-colors"
              >
                <Star size={14} /> {v.feedbackSubmittedAt ? "Edit Feedback" : "Feedback"}
              </button>
            )}
          </div>

          {v.remarks && v.remarks !== v.feedback && (
            <p className="text-xs text-gray-500 bg-gray-50 rounded-lg px-3 py-2">{v.remarks}</p>
          )}

          {v.feedbackSubmittedAt && (
            <div className="bg-blue-50 border border-blue-100 rounded-lg px-3 py-2.5 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                {v.clientReaction && (
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${REACTION_COLORS[v.clientReaction] || "bg-gray-100 text-gray-700"}`}>
                    {v.clientReaction}
                  </span>
                )}
                {v.clientRating ? (
                  <span className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star key={n} size={13} className={n <= v.clientRating ? "text-yellow-400 fill-yellow-400" : "text-gray-300"} />
                    ))}
                  </span>
                ) : null}
                <span className="text-xs text-gray-500">Submitted {fmtDate(v.feedbackSubmittedAt)}</span>
              </div>
              {v.feedback && <p className="text-xs text-gray-700">{v.feedback}</p>}
            </div>
          )}

          {allowActions && isActive && (
            <div className="flex flex-wrap gap-2 pt-1">
              {v.status === "Assigned" || v.status === "Scheduled" ? (
                <button
                  onClick={() => handleStart(v.id)}
                  disabled={busy}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-white bg-blue-500 rounded-lg hover:bg-blue-600 disabled:opacity-50 transition-colors"
                >
                  <Play size={14} /> Start
                </button>
              ) : (
                <button
                  onClick={() => setFeedbackVisit({ visit: v, completing: true })}
                  disabled={busy}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-white bg-green-500 rounded-lg hover:bg-green-600 disabled:opacity-50 transition-colors"
                >
                  <CheckCircle size={14} /> Complete
                </button>
              )}
              <button
                onClick={() => handleCancel(v)}
                disabled={busy}
                className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-red-50 hover:text-red-700 hover:border-red-200 disabled:opacity-50 transition-colors"
              >
                <Ban size={14} /> Cancel
              </button>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {toast && (
        <div className="flex items-center justify-between bg-blue-50 border border-blue-200 text-blue-800 text-sm rounded-lg px-4 py-3">
          <span>{toast}</span>
          <button onClick={() => setToast(null)} className="hover:text-blue-500"><X size={16} /></button>
        </div>
      )}

      <div>
        <h1 className="text-xl font-semibold text-blue-900">My Site Visits</h1>
        <p className="text-sm text-gray-500">Welcome, {user?.fullName || "Field Executive"}. Here are the visits assigned to you.</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Today" value={todayCount} accent="text-blue-600" />
        <StatCard label="Upcoming" value={upcoming.length} accent="text-blue-600" />
        <StatCard label="In Progress" value={inProgress.length} accent="text-yellow-600" />
        <StatCard label="Completed" value={visits.filter((v) => v.status === "Completed").length} accent="text-green-600" />
      </div>

      {loading && (
        <div className="flex items-center justify-center py-20">
          <div className="h-8 w-8 border-4 border-blue-500/30 border-t-blue-600 rounded-full animate-spin" />
        </div>
      )}

      {!loading && error && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3">{error}</div>
      )}

      {!loading && !error && visits.length === 0 && (
        <div className="bg-white rounded-lg border border-gray-200 shadow-sm py-16 text-center">
          <CalendarCheck size={40} className="mx-auto text-gray-300 mb-3" />
          <p className="text-gray-500 text-sm">No site visits assigned to you yet.</p>
        </div>
      )}

      {!loading && !error && visits.length > 0 && (
        <div className="space-y-6">
          {inProgress.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wider">In Progress</h2>
              {inProgress.map((v) => renderVisit(v, true))}
            </section>
          )}

          {upcoming.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wider">Upcoming</h2>
              {upcoming.map((v) => renderVisit(v, true))}
            </section>
          )}

          {completed.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wider">Completed</h2>
              {completed.map((v) => renderVisit(v, false))}
            </section>
          )}
        </div>
      )}

      <VisitFeedbackModal
        key={feedbackVisit?.visit?.id || "none"}
        open={!!feedbackVisit}
        visit={feedbackVisit?.visit}
        completing={feedbackVisit?.completing}
        token={token}
        onClose={() => setFeedbackVisit(null)}
        onSubmitted={() => {
          loadVisits();
          showToast(feedbackVisit?.completing ? "Visit completed" : "Feedback submitted.");
        }}
      />
    </div>
  );
}
