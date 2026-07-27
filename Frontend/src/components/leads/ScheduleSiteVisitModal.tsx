import { useState, useEffect } from "react";
import { X, CalendarCheck, MapPin, Clock, User, Building } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { apiService } from "../../services/api";
import { PROJECT, ApartmentType, APARTMENT_TYPE_LABELS } from "../../config/project";

interface Props {
  open: boolean;
  onClose: () => void;
  leadId: number;
  leadName: string;
  assignedToUserId?: number | null;
  onScheduled?: () => void;
}

const DURATION_OPTIONS = [
  { label: "30 min", value: 30 },
  { label: "1 hour", value: 60 },
  { label: "1.5 hours", value: 90 },
  { label: "2 hours", value: 120 },
];

export function ScheduleSiteVisitModal({ open, onClose, leadId, leadName, assignedToUserId, onScheduled }: Props) {
  const { token } = useAuth();
  const [fieldAssociates, setFieldAssociates] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [selectedAssociate, setSelectedAssociate] = useState<number>(assignedToUserId || 0);
  const [selectedDate, setSelectedDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split("T")[0];
  });
  const [selectedHour, setSelectedHour] = useState<number | null>(null);
  const [duration, setDuration] = useState(60);
  const [meetingPoint, setMeetingPoint] = useState<string>(PROJECT.location.address);
  const [remarks, setRemarks] = useState("");
  const [apartmentType, setApartmentType] = useState<ApartmentType>("2BHK");
  const [availability, setAvailability] = useState<any[]>([]);
  const [checkingAvailability, setCheckingAvailability] = useState(false);

  useEffect(() => {
    if (!open || !token) return;
    const controller = new AbortController();
    setLoading(true);
    apiService.getUsers(token, { signal: controller.signal }).then((res: any) => {
      if (controller.signal.aborted) return;
      const users = Array.isArray(res) ? res : Array.isArray(res?.data) ? res.data : Array.isArray(res?.value) ? res.value : [];
      setFieldAssociates(users.filter((u: any) => u.roleName === "CRS" && u.isActive));
    }).catch((err) => {
      console.error("Failed to load field executives:", err);
    }).finally(() => setLoading(false));
    return () => controller.abort();
  }, [open, token]);

  useEffect(() => {
    if (!open) {
      setSelectedAssociate(assignedToUserId || 0);
      setSelectedHour(null);
      setDuration(60);
      setMeetingPoint(PROJECT.location.address);
      setRemarks("");
      setApartmentType("2BHK");
      setError(null);
      setToast(null);
    }
  }, [open, assignedToUserId]);

  useEffect(() => {
    if (!token || !selectedAssociate || !selectedDate) {
      setAvailability([]);
      return;
    }
    const controller = new AbortController();
    setCheckingAvailability(true);
    apiService.getSiteVisitAvailability(token, {
      fieldAssociateId: selectedAssociate.toString(),
      date: selectedDate,
    }).then((res: any) => {
      if (!controller.signal.aborted) { setAvailability(res.slots || []); setSelectedHour(null); }
    }).catch(() => setAvailability([])).finally(() => setCheckingAvailability(false));
    return () => controller.abort();
  }, [token, selectedAssociate, selectedDate]);

  const handleSchedule = async () => {
    if (!token || !selectedAssociate || selectedHour === null || !meetingPoint.trim()) {
      setError("Please fill all required fields.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const scheduledAt = new Date(`${selectedDate}T${String(selectedHour).padStart(2, "0")}:00:00`);
      await apiService.assignSiteVisit(token, {
        leadId,
        fieldAssociateId: selectedAssociate,
        scheduledAt: scheduledAt.toISOString(),
        meetingPoint: meetingPoint.trim(),
        remarks: `[${apartmentType}] ${remarks.trim()}`.trim() || null,
        durationMinutes: duration,
      });
      setToast("Site visit scheduled successfully!");
      setTimeout(() => {
        onScheduled?.();
        onClose();
      }, 1200);
    } catch (e: any) {
      setError(e.message || "Failed to schedule visit.");
    } finally {
      setSaving(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <div className="flex items-center gap-2">
            <CalendarCheck size={20} className="text-orange-500" />
            <h2 className="text-lg font-semibold text-gray-900">Schedule Site Visit</h2>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-gray-100 text-gray-500"><X size={18} /></button>
        </div>

        <div className="px-6 py-4 space-y-4">
          <div className="bg-orange-50 border border-orange-200 rounded-lg px-4 py-3">
            <p className="text-sm text-gray-600">Lead: <span className="font-medium text-gray-900">{leadName}</span></p>
            <p className="text-xs text-gray-500 mt-0.5">Site: <span className="font-medium text-orange-700">{PROJECT.name}</span></p>
          </div>

          {toast && (
            <div className="bg-green-50 border border-green-200 text-green-700 text-sm px-4 py-2 rounded-lg">{toast}</div>
          )}
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-2 rounded-lg">{error}</div>
          )}

          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="w-5 h-5 border-2 border-gray-300 border-t-orange-500 rounded-full animate-spin" />
            </div>
          ) : (
            <>
              <div>
                <label className="flex items-center gap-1.5 text-xs font-medium text-gray-500 uppercase tracking-wider mb-1.5">
                  <User size={14} /> Field Executive *
                </label>
                <select
                  value={selectedAssociate}
                  onChange={e => setSelectedAssociate(Number(e.target.value))}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                >
                  <option value={0}>Select executive...</option>
                  {fieldAssociates.map((fa: any) => (
                    <option key={fa.id} value={fa.id}>{fa.fullName}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="flex items-center gap-1.5 text-xs font-medium text-gray-500 uppercase tracking-wider mb-1.5">
                  <Clock size={14} /> Date *
                </label>
                <input
                  type="date"
                  value={selectedDate}
                  min={new Date().toISOString().split("T")[0]}
                  onChange={e => setSelectedDate(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>

              {selectedAssociate > 0 && selectedDate && (
                <div>
                  <label className="flex items-center gap-1.5 text-xs font-medium text-gray-500 uppercase tracking-wider mb-1.5">
                    <Clock size={14} /> Time Slot *
                  </label>
                  {checkingAvailability ? (
                    <div className="flex items-center gap-2 py-3 text-sm text-gray-500">
                      <div className="w-4 h-4 border-2 border-gray-300 border-t-orange-500 rounded-full animate-spin" />
                      Checking availability...
                    </div>
                  ) : (
                    <div className="grid grid-cols-3 gap-2">
                      {availability.map((slot: any) => (
                        <button
                          key={slot.hour}
                          disabled={!slot.available}
                          onClick={() => setSelectedHour(slot.hour)}
                          className={`px-3 py-2 rounded-lg text-sm font-medium border transition-colors ${
                            selectedHour === slot.hour
                              ? "bg-orange-500 text-white border-orange-500"
                              : slot.available
                                ? "bg-white text-gray-700 border-gray-200 hover:border-orange-300 hover:bg-orange-50"
                                : "bg-gray-50 text-gray-400 border-gray-100 cursor-not-allowed line-through"
                          }`}
                        >
                          {slot.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div>
                <label className="flex items-center gap-1.5 text-xs font-medium text-gray-500 uppercase tracking-wider mb-1.5">
                  <Clock size={14} /> Duration
                </label>
                <div className="flex gap-2">
                  {DURATION_OPTIONS.map(opt => (
                    <button
                      key={opt.value}
                      onClick={() => setDuration(opt.value)}
                      className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors ${
                        duration === opt.value
                          ? "bg-orange-500 text-white border-orange-500"
                          : "bg-white text-gray-700 border-gray-200 hover:border-orange-300"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="flex items-center gap-1.5 text-xs font-medium text-gray-500 uppercase tracking-wider mb-1.5">
                  <Building size={14} /> Apartment Type *
                </label>
                <div className="flex gap-2">
                  {PROJECT.apartmentTypes.map(t => (
                    <button
                      key={t.type}
                      onClick={() => setApartmentType(t.type)}
                      className={`flex-1 px-3 py-2 rounded-lg text-sm font-medium border transition-colors ${
                        apartmentType === t.type
                          ? "bg-orange-500 text-white border-orange-500"
                          : "bg-white text-gray-700 border-gray-200 hover:border-orange-300"
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="flex items-center gap-1.5 text-xs font-medium text-gray-500 uppercase tracking-wider mb-1.5">
                  <MapPin size={14} /> Meeting Point *
                </label>
                <textarea
                  value={meetingPoint}
                  onChange={e => setMeetingPoint(e.target.value)}
                  placeholder={`${PROJECT.name} site entrance...`}
                  rows={2}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 resize-none"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1.5 block">Remarks</label>
                <textarea
                  value={remarks}
                  onChange={e => setRemarks(e.target.value)}
                  placeholder="Optional notes..."
                  rows={2}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 resize-none"
                />
              </div>
            </>
          )}
        </div>

        <div className="px-6 py-4 border-t border-gray-200 flex justify-end gap-3">
          <button onClick={onClose} className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors">
            Cancel
          </button>
          <button
            onClick={handleSchedule}
            disabled={saving || loading || !selectedAssociate || selectedHour === null || !meetingPoint.trim()}
            className="px-5 py-2 text-sm font-medium text-white bg-orange-500 rounded-lg hover:bg-orange-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {saving ? "Scheduling..." : "Schedule Visit"}
          </button>
        </div>
      </div>
    </div>
  );
}
