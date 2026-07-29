import { useState, useEffect } from "react";
import { ChevronLeft, ChevronRight, CalendarCheck, Clock, MapPin, User, Download, X, Play, CheckCircle, Ban, Plus, Phone } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { apiService } from "../services/api";
import { ScheduleSiteVisitModal } from "../components/leads/ScheduleSiteVisitModal";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const STATUS_COLORS: Record<string, string> = {
  Assigned: "bg-blue-100 text-blue-700 border-blue-200",
  Scheduled: "bg-blue-100 text-blue-700 border-blue-200",
  InProgress: "bg-yellow-100 text-yellow-700 border-yellow-200",
  Completed: "bg-green-100 text-green-700 border-green-200",
  Cancelled: "bg-gray-100 text-gray-500 border-gray-200 line-through",
};

const STATUS_DOT: Record<string, string> = {
  Assigned: "bg-blue-500",
  Scheduled: "bg-blue-500",
  InProgress: "bg-yellow-500",
  Completed: "bg-green-500",
  Cancelled: "bg-gray-400",
};

export default function SiteVisitsCalendar() {
  const { token } = useAuth();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [visits, setVisits] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedVisit, setSelectedVisit] = useState<any>(null);
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [scheduleLead, setScheduleLead] = useState<{ id: number; name: string } | null>(null);
  const [leads, setLeads] = useState<any[]>([]);
  const [leadSearch, setLeadSearch] = useState("");

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const today = new Date();

  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    setLoading(true);
    const monthStr = `${year}-${String(month + 1).padStart(2, "0")}-01`;
    apiService.getSiteVisitsCalendar(token, { month: monthStr }, { signal: controller.signal })
      .then((data: any) => { if (!controller.signal.aborted) setVisits(Array.isArray(data) ? data : []); })
      .catch(() => setVisits([]))
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, [token, year, month]);

  const getVisitsForDay = (day: number) => {
    return visits.filter(v => {
      const d = new Date(v.scheduledAt);
      return d.getUTCFullYear() === year && d.getUTCMonth() === month && d.getUTCDate() === day;
    });
  };

  const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1));
  const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1));

  const formatTime = (iso: string) => {
    const d = new Date(iso);
    return `${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}`;
  };

  const formatTimeRange = (iso: string, duration: number) => {
    const start = new Date(iso);
    const end = new Date(start.getTime() + duration * 60000);
    return `${String(start.getUTCHours()).padStart(2, "0")}:${String(start.getUTCMinutes()).padStart(2, "0")} - ${String(end.getUTCHours()).padStart(2, "0")}:${String(end.getUTCMinutes()).padStart(2, "0")}`;
  };

  const handleStartVisit = async (id: number) => {
    if (!token) return;
    try {
      await apiService.startSiteVisit(token, id);
      setVisits(prev => prev.map(v => v.id === id ? { ...v, status: "InProgress" } : v));
      setSelectedVisit((prev: any) => prev?.id === id ? { ...prev, status: "InProgress" } : prev);
      setToast("Visit started");
      setTimeout(() => setToast(null), 2000);
    } catch { /* ignore */ }
  };

  const handleCompleteVisit = async (id: number) => {
    if (!token) return;
    try {
      await apiService.completeSiteVisit(token, id, { outcome: "completed" });
      setVisits(prev => prev.map(v => v.id === id ? { ...v, status: "Completed" } : v));
      setSelectedVisit((prev: any) => prev?.id === id ? { ...prev, status: "Completed" } : prev);
      setToast("Visit completed");
      setTimeout(() => setToast(null), 2000);
    } catch { /* ignore */ }
  };

  const handleScheduleAfter = (visit: any) => {
    setSelectedVisit(null);
    setScheduleLead({ id: visit.leadId, name: visit.lead?.name || "Lead" });
  };

  const handleCancelVisit = async (id: number) => {
    if (!token) return;
    const reason = prompt("Reason for cancellation (optional):");
    try {
      await apiService.cancelSiteVisit(token, id, { cancellationReason: reason || null });
      setVisits(prev => prev.map(v => v.id === id ? { ...v, status: "Cancelled" } : v));
      setSelectedVisit((prev: any) => prev?.id === id ? { ...prev, status: "Cancelled" } : prev);
      setToast("Visit cancelled");
      setTimeout(() => setToast(null), 2000);
    } catch { /* ignore */ }
  };

  const openDaySidebar = (day: number) => {
    setSelectedDay(day);
    setSelectedVisit(null);
  };

  const openAssignModal = async () => {
    if (!token) return;
    try {
      const data = await apiService.getLeads(token);
      setLeads(Array.isArray(data) ? data : []);
    } catch { setLeads([]); }
    setLeadSearch("");
    setScheduleModalOpen(true);
  };

  const filteredLeads = leads.filter((l: any) =>
    l.name?.toLowerCase().includes(leadSearch.toLowerCase()) ||
    l.mobileNumber?.includes(leadSearch)
  );

  const isToday = (day: number) =>
    today.getFullYear() === year && today.getMonth() === month && today.getDate() === day;

  const isPastDay = (day: number) => {
    const d = new Date(year, month, day);
    d.setHours(0, 0, 0, 0);
    const t = new Date();
    t.setHours(0, 0, 0, 0);
    return d < t;
  };

  const daySidebarVisits = selectedDay !== null ? getVisitsForDay(selectedDay) : [];

  const days: (number | null)[] = [];
  for (let i = 0; i < firstDay; i++) days.push(null);
  for (let i = 1; i <= daysInMonth; i++) days.push(i);

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed top-4 right-4 z-50 flex items-center gap-2 bg-green-600 text-white px-4 py-3 rounded-lg shadow-lg">
          <CheckCircle size={18} />
          <span className="text-sm font-medium">{toast}</span>
          <button onClick={() => setToast(null)} className="ml-2 hover:text-green-200"><X size={16} /></button>
        </div>
      )}

      {/* Schedule Modal - shown when lead is selected from sidebar */}
      {scheduleLead && (
        <ScheduleSiteVisitModal
          open={true}
          onClose={() => { setScheduleLead(null); setScheduleModalOpen(false); }}
          leadId={scheduleLead.id}
          leadName={scheduleLead.name}
          onScheduled={() => {
            setScheduleLead(null);
            setScheduleModalOpen(false);
            setToast("Site visit scheduled!");
            setTimeout(() => setToast(null), 2000);
            // Refresh calendar
            const monthStr = `${year}-${String(month + 1).padStart(2, "0")}-01`;
            apiService.getSiteVisitsCalendar(token!, { month: monthStr })
              .then((data: any) => setVisits(Array.isArray(data) ? data : []))
              .catch((err) => {
                console.error("Failed to refresh calendar after scheduling", err);
              });
          }}
        />
      )}

      {/* Visit Detail Drawer */}
      {selectedVisit && (
        <div className="fixed inset-0 z-40 flex justify-end" onClick={() => setSelectedVisit(null)}>
          <div className="absolute inset-0 bg-black/30" />
          <div
            className="relative bg-white w-full max-w-md shadow-2xl overflow-y-auto animate-in slide-in-from-right"
            onClick={e => e.stopPropagation()}
          >
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between z-10">
              <h3 className="font-semibold text-gray-900">Visit Details</h3>
              <button onClick={() => setSelectedVisit(null)} className="p-1 rounded-lg hover:bg-gray-100"><X size={18} /></button>
            </div>
            <div className="px-6 py-4 space-y-4">
              <div className="flex items-center gap-2">
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium border ${STATUS_COLORS[selectedVisit.status] || "bg-gray-100 text-gray-600"}`}>
                  {selectedVisit.status}
                </span>
                <span className="text-xs text-gray-500">#{selectedVisit.id}</span>
              </div>

              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <User size={16} className="text-gray-400 mt-0.5" />
                  <div>
                    <p className="text-xs text-gray-500">Lead</p>
                    <p className="text-sm font-medium text-gray-900">{selectedVisit.lead?.name || "—"}</p>
                    <p className="text-xs text-gray-500">{selectedVisit.lead?.mobileNumber || ""}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <CalendarCheck size={16} className="text-gray-400 mt-0.5" />
                  <div>
                    <p className="text-xs text-gray-500">Time Slot</p>
                    <p className="text-sm font-medium text-gray-900">
                      {formatTimeRange(selectedVisit.scheduledAt, selectedVisit.durationMinutes || 60)} IST
                    </p>
                    <p className="text-xs text-gray-500">{selectedVisit.durationMinutes || 60} min</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <User size={16} className="text-gray-400 mt-0.5" />
                  <div>
                    <p className="text-xs text-gray-500">Field Executive</p>
                    <p className="text-sm font-medium text-gray-900">{selectedVisit.fieldAssociate?.fullName || "—"}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <MapPin size={16} className="text-gray-400 mt-0.5" />
                  <div>
                    <p className="text-xs text-gray-500">Meeting Point</p>
                    <p className="text-sm font-medium text-gray-900">{selectedVisit.meetingPoint || "—"}</p>
                  </div>
                </div>
              </div>

              {selectedVisit.siteVisitProperties?.length > 0 && (
                <div>
                  <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Properties</p>
                  <div className="space-y-1">
                    {selectedVisit.siteVisitProperties.map((svp: any) => (
                      <div key={svp.propertyId} className="bg-gray-50 rounded-lg px-3 py-2">
                        <p className="text-sm font-medium text-gray-900">{svp.property?.propertyCode}</p>
                        <p className="text-xs text-gray-500">{svp.property?.locality}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {selectedVisit.remarks && (
                <div>
                  <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Remarks</p>
                  <p className="text-sm text-gray-700 bg-gray-50 rounded-lg px-3 py-2">{selectedVisit.remarks}</p>
                </div>
              )}

              <div className="flex gap-2 pt-2">
                {(selectedVisit.status === "Assigned" || selectedVisit.status === "Scheduled" || selectedVisit.status === "InProgress") && (
                  <button
                    onClick={() => handleScheduleAfter(selectedVisit)}
                    className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-white bg-blue-500 rounded-lg hover:bg-blue-600 transition-colors"
                  >
                    <Clock size={14} /> Schedule After
                  </button>
                )}
                {selectedVisit.status !== "Completed" && selectedVisit.status !== "Cancelled" && (
                  <button
                    onClick={() => handleCancelVisit(selectedVisit.id)}
                    className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-red-600 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 transition-colors"
                  >
                    <Ban size={14} /> Cancel
                  </button>
                )}
                {selectedVisit.status !== "Completed" && selectedVisit.status !== "Cancelled" && (
                  <button
                    onClick={() => handleCompleteVisit(selectedVisit.id)}
                    className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-green-600 bg-green-50 border border-green-200 rounded-lg hover:bg-green-100 transition-colors"
                  >
                    <CheckCircle size={14} /> Completed
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Day Sidebar */}
      {selectedDay !== null && !selectedVisit && (
        <div className="fixed inset-0 z-40 flex justify-end" onClick={() => setSelectedDay(null)}>
          <div className="absolute inset-0 bg-black/30" />
          <div
            className="relative bg-white w-full max-w-md shadow-2xl overflow-y-auto animate-in slide-in-from-right"
            onClick={e => e.stopPropagation()}
          >
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between z-10">
              <div>
                <h3 className="font-semibold text-gray-900">
                  {new Date(year, month, selectedDay).toLocaleDateString("en-US", { weekday: "long", day: "numeric", month: "long" })}
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">{daySidebarVisits.length} visit{daySidebarVisits.length !== 1 ? "s" : ""} scheduled</p>
              </div>
              <button onClick={() => setSelectedDay(null)} className="p-1 rounded-lg hover:bg-gray-100"><X size={18} /></button>
            </div>

            <div className="px-6 py-4 space-y-3">
              {/* Assign Site Visit Button — only for today & future */}
              {selectedDay !== null && !isPastDay(selectedDay) && (
                <button
                  onClick={openAssignModal}
                  className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-blue-500 text-white rounded-lg font-medium hover:bg-blue-600 transition-colors"
                >
                  <Plus size={18} /> Assign Site Visit
                </button>
              )}

              {/* Lead selector (shown when scheduleModalOpen but no lead selected yet) */}
              {scheduleModalOpen && !scheduleLead && (
                <div className="border border-gray-200 rounded-lg p-3 space-y-2">
                  <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Select Lead</p>
                  <input
                    type="text"
                    value={leadSearch}
                    onChange={e => setLeadSearch(e.target.value)}
                    placeholder="Search by name or phone..."
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                    autoFocus
                  />
                  <div className="max-h-48 overflow-y-auto divide-y divide-gray-100">
                    {filteredLeads.slice(0, 20).map((l: any) => (
                      <button
                        key={l.id}
                        onClick={() => setScheduleLead({ id: l.id, name: l.name })}
                        className="w-full text-left px-3 py-2 hover:bg-orange-50 rounded transition-colors"
                      >
                        <p className="text-sm font-medium text-gray-900">{l.name}</p>
                        <p className="text-xs text-gray-500">{l.mobileNumber}</p>
                      </button>
                    ))}
                    {filteredLeads.length === 0 && (
                      <p className="text-sm text-gray-400 py-3 text-center">No leads found</p>
                    )}
                  </div>
                  <button onClick={() => setScheduleModalOpen(false)} className="w-full text-xs text-gray-500 hover:text-gray-700 py-1">Cancel</button>
                </div>
              )}

              {/* Visit list for the day */}
              {daySidebarVisits.length === 0 ? (
                <div className="flex flex-col items-center py-10 text-center">
                  <CalendarCheck size={36} className="text-gray-300 mb-3" />
                  <p className="text-gray-500 text-sm">No visits scheduled for this day.</p>
                  <p className="text-gray-400 text-xs mt-1">Click "Assign Site Visit" to schedule one.</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {daySidebarVisits
                    .sort((a: any, b: any) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime())
                    .map((v: any) => (
                    <button
                      key={v.id}
                      onClick={() => setSelectedVisit(v)}
                      className="w-full text-left p-3 rounded-lg border border-gray-200 hover:border-orange-300 hover:bg-orange-50/50 transition-colors"
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <div className="flex items-center gap-2">
                          <span className={`w-2 h-2 rounded-full ${STATUS_DOT[v.status] || "bg-gray-400"}`} />
                          <span className="text-xs font-medium text-gray-900">
                            {formatTimeRange(v.scheduledAt, v.durationMinutes || 60)} IST
                          </span>
                        </div>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium border ${STATUS_COLORS[v.status] || "bg-gray-100 text-gray-600"}`}>
                          {v.status}
                        </span>
                      </div>
                      <div className="flex items-center gap-4 text-xs text-gray-600">
                        <span className="flex items-center gap-1">
                          <User size={12} className="text-gray-400" />
                          {v.lead?.name || "—"}
                        </span>
                        <span className="flex items-center gap-1">
                          <User size={12} className="text-gray-400" />
                          {v.fieldAssociate?.fullName || "—"}
                        </span>
                      </div>
                      {v.meetingPoint && (
                        <p className="text-[11px] text-gray-400 mt-1 flex items-center gap-1">
                          <MapPin size={10} /> {v.meetingPoint}
                        </p>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Site Visits</h1>
          <p className="text-sm text-gray-500 mt-1">{visits.length} visits this month</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={prevMonth} className="p-2 rounded-lg hover:bg-gray-100 text-gray-600"><ChevronLeft size={20} /></button>
          <span className="text-lg font-semibold text-gray-900 min-w-[180px] text-center">
            {MONTH_NAMES[month]} {year}
          </span>
          <button onClick={nextMonth} className="p-2 rounded-lg hover:bg-gray-100 text-gray-600"><ChevronRight size={20} /></button>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="grid grid-cols-7 bg-gray-50 border-b border-gray-200">
          {WEEKDAYS.map(day => (
            <div key={day} className="px-2 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider text-center">
              {day}
            </div>
          ))}
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-6 h-6 border-2 border-gray-300 border-t-orange-500 rounded-full animate-spin" />
          </div>
        ) : (
          <div className="grid grid-cols-7">
            {days.map((day, i) => {
              if (day === null) return <div key={`empty-${i}`} className="min-h-[120px] bg-gray-50/50 border-b border-r border-gray-100" />;
              const dayVisits = getVisitsForDay(day);
              return (
                <button
                  key={day}
                  onClick={() => openDaySidebar(day)}
                  className={`min-h-[120px] border-b border-r border-gray-100 p-1.5 text-left hover:bg-gray-50 transition-colors cursor-pointer ${isToday(day) ? "bg-orange-50/30" : ""}`}
                >
                  <div className={`text-xs font-semibold mb-1 ${isToday(day) ? "text-orange-600" : "text-gray-700"}`}>
                    {isToday(day) ? (
                      <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-orange-500 text-white text-xs">{day}</span>
                    ) : day}
                  </div>
                  <div className="space-y-0.5">
                    {dayVisits.slice(0, 3).map((v: any) => (
                      <div
                        key={v.id}
                        onClick={e => { e.stopPropagation(); setSelectedVisit(v); }}
                        className={`w-full text-left px-1.5 py-0.5 rounded text-[10px] font-medium border truncate block transition-colors hover:opacity-80 cursor-pointer ${
                          STATUS_COLORS[v.status] || "bg-gray-100 text-gray-600 border-gray-200"
                        }`}
                      >
                        {formatTime(v.scheduledAt)} {v.lead?.name?.split(" ")[0] || "Visit"}
                      </div>
                    ))}
                    {dayVisits.length > 3 && (
                      <p className="text-[10px] text-gray-500 px-1">+{dayVisits.length - 3} more</p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
