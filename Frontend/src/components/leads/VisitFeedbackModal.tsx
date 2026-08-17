import { useState } from "react";
import { X, Star, Send, MessageSquare } from "lucide-react";
import { apiService } from "../../services/api";

const REACTIONS = [
  "Ready to Buy",
  "Positive",
  "Neutral",
  "Deferred",
  "Not Interested",
  "No Answer",
];

interface Props {
  open: boolean;
  visit: any;
  token: string | null;
  completing?: boolean;
  onClose: () => void;
  onSubmitted: () => void;
}

export function VisitFeedbackModal({ open, visit, token, completing = false, onClose, onSubmitted }: Props) {
  const [reaction, setReaction] = useState(visit?.clientReaction || "");
  const [rating, setRating] = useState(visit?.clientRating || 0);
  const [feedback, setFeedback] = useState(visit?.feedback || "");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  if (!open) return null;

  const handleSubmit = async () => {
    if (!token) return;
    setError("");
    setSubmitting(true);
    try {
      if (completing) {
        await apiService.completeSiteVisit(token, visit.id, {});
      }
      await apiService.submitSiteVisitFeedback(token, visit.id, {
        reaction: reaction || null,
        feedback: feedback || null,
        rating: rating || null,
      });
      onSubmitted();
      onClose();
    } catch (err: any) {
      setError(err?.message || "Failed to submit feedback");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/40" />
      <div
        className="relative bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <h3 className="font-semibold text-gray-900 flex items-center gap-2">
            <MessageSquare size={18} className="text-blue-500" />
            {completing ? "Complete Visit & Feedback" : "Client Feedback"}
          </h3>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-gray-100"><X size={18} /></button>
        </div>

        <div className="px-6 py-4 space-y-5">
          <div>
            <p className="text-xs text-gray-500">Lead</p>
            <p className="text-sm font-medium text-gray-900">{visit?.lead?.name || "—"}</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Client Reaction</label>
            <div className="flex flex-wrap gap-2">
              {REACTIONS.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setReaction(r)}
                  className={`px-3 py-1.5 rounded-full text-sm border transition-colors ${
                    reaction === r
                      ? "bg-blue-500 text-white border-blue-500"
                      : "bg-white text-gray-700 border-gray-300 hover:border-blue-400"
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Rating <span className="text-xs text-gray-400">({rating || 0}/5)</span>
            </label>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setRating(n)}
                  className="p-1"
                >
                  <Star
                    size={26}
                    className={n <= rating ? "text-yellow-400 fill-yellow-400" : "text-gray-300"}
                  />
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Notes / Feedback</label>
            <textarea
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              rows={4}
              placeholder="What did the client say? Any follow-up required..."
              className="w-full px-4 py-2.5 rounded-lg border border-gray-200 bg-gray-50 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
            />
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-2.5">
              {error}
            </div>
          )}

          <div className="flex gap-2 justify-end">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              disabled={submitting}
              className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-blue-500 rounded-lg hover:bg-blue-600 disabled:opacity-50 transition-colors"
            >
              <Send size={14} />
              {submitting ? "Submitting..." : completing ? "Complete Visit" : "Submit Feedback"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
