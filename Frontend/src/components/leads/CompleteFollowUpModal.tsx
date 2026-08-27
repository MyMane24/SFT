import { useState } from "react";
import { Phone, PhoneOff } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { apiService } from "../../services/api";

interface CompleteFollowUpModalProps {
  isOpen: boolean;
  leadId: number;
  followUpId: number;
  scheduledFor: string;
  onClose: () => void;
  onComplete: () => void;
}

export function CompleteFollowUpModal({ isOpen, leadId, followUpId, scheduledFor, onClose, onComplete }: CompleteFollowUpModalProps) {
  const { token } = useAuth();
  const [outcome, setOutcome] = useState<number>(1);
  const [notes, setNotes] = useState("");
  const [rescheduleDate, setRescheduleDate] = useState("");
  const [rescheduleTime, setRescheduleTime] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function reset() {
    setOutcome(1);
    setNotes("");
    setRescheduleDate("");
    setRescheduleTime("");
  }

  function handleClose() {
    reset();
    onClose();
  }

  async function handleSubmit() {
    if (!token || submitting) return;
    if (outcome === 4 && !rescheduleDate) return;
    setSubmitting(true);
    try {
      const data: any = { outcome, notes: notes || null };
      if (outcome === 4 && rescheduleDate) {
        data.nextScheduledFor = `${rescheduleDate}T${rescheduleTime || "10:00"}:00`;
      }
      await apiService.completeFollowUp(token, leadId, followUpId, data);
      reset();
      onClose();
      onComplete();
    } catch {
      // silently fail — parent can handle via onComplete refresh
    } finally {
      setSubmitting(false);
    }
  }

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <h3 className="text-lg font-semibold text-gray-900 mb-1">Follow-up Feedback</h3>
        <p className="text-sm text-gray-500 mb-4">
          Scheduled for {new Date(scheduledFor).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}
        </p>
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-2">Did you call the lead?</label>
            <div className="grid grid-cols-2 gap-2">
              <button onClick={() => { setOutcome(1); setNotes(""); }}
                className={`flex items-center gap-2 px-3 py-3 rounded-lg border-2 text-sm font-medium transition-all ${outcome === 1 ? "border-green-400 bg-green-50 text-green-700" : "border-gray-200 text-gray-500 hover:border-gray-300"}`}>
                <Phone size={16} /> Called
              </button>
              <button onClick={() => { setOutcome(4); setNotes(""); setRescheduleDate(""); setRescheduleTime(""); }}
                className={`flex items-center gap-2 px-3 py-3 rounded-lg border-2 text-sm font-medium transition-all ${outcome === 4 ? "border-red-400 bg-red-50 text-red-700" : "border-gray-200 text-gray-500 hover:border-gray-300"}`}>
                <PhoneOff size={16} /> Not Called
              </button>
            </div>
          </div>

          {outcome === 1 && (
            <div className="bg-green-50 border border-green-200 rounded-lg p-3 space-y-2">
              <label className="text-xs font-medium text-green-700">Call Remarks</label>
              <textarea value={notes} onChange={(e) => setNotes(e.target.value)}
                placeholder="What was discussed? Client's feedback, interests, concerns..."
                className="w-full border border-green-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-400 resize-none" rows={3} />
            </div>
          )}

          {outcome === 4 && (
            <>
              <div className="bg-red-50 border border-red-200 rounded-lg p-3 space-y-2">
                <label className="text-xs font-medium text-red-700">Reason for not calling</label>
                <select value={notes} onChange={(e) => setNotes(e.target.value)}
                  className="w-full border border-red-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-400 bg-white">
                  <option value="">Select reason...</option>
                  <option value="Busy — client was busy">Busy — client was busy</option>
                  <option value="Switched Off — phone was switched off">Switched Off — phone was switched off</option>
                  <option value="Wrong Number — unable to reach">Wrong Number — unable to reach</option>
                  <option value="Not Interested — client not interested">Not Interested — client not interested</option>
                  <option value="Client Rejected — declined the offer">Client Rejected — declined the offer</option>
                  <option value="Could Not Connect — network issues">Could Not Connect — network issues</option>
                  <option value="Postponed — client asked to call later">Postponed — client asked to call later</option>
                  <option value="Other">Other</option>
                </select>
                {notes === "Other" && (
                  <textarea value={notes} onChange={(e) => setNotes(e.target.value)}
                    placeholder="Specify the reason..."
                    className="w-full border border-red-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-400 resize-none" rows={2} />
                )}
              </div>
              <div className="bg-purple-50 border border-purple-200 rounded-lg p-3 space-y-2">
                <label className="text-xs font-medium text-purple-700">Reschedule to:</label>
                <div className="grid grid-cols-2 gap-2">
                  <input type="date" value={rescheduleDate} onChange={(e) => setRescheduleDate(e.target.value)}
                    min={new Date().toISOString().slice(0, 10)}
                    className="border border-purple-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400" />
                  <input type="time" value={rescheduleTime} onChange={(e) => setRescheduleTime(e.target.value)}
                    className="border border-purple-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400" />
                </div>
              </div>
            </>
          )}

          <div className="flex gap-2 pt-2">
            <button onClick={handleClose}
              className="flex-1 px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors">Cancel</button>
            <button onClick={handleSubmit} disabled={submitting || (outcome === 4 && !rescheduleDate)}
              className="flex-1 px-4 py-2 text-sm font-medium text-white bg-blue-500 rounded-lg hover:bg-blue-600 disabled:opacity-50 transition-colors">
              {submitting ? "Submitting..." : "Submit Feedback"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
