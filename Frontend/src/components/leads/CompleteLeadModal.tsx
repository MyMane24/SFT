import { useState } from "react";
import { X } from "lucide-react";

interface CompleteLeadModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: (stage: string, notes: string) => void;
}

const OPTIONS = [
  { value: "Paid", label: "Paid", desc: "Customer completed payment successfully.", color: "bg-emerald-500" },
  { value: "Closed", label: "Closed", desc: "Lead completed successfully without payment pending.", color: "bg-gray-500" },
  { value: "Lost", label: "Lost", desc: "Lead could not be converted.", color: "bg-red-500" },
];

export function CompleteLeadModal({ open, onClose, onConfirm }: CompleteLeadModalProps) {
  const [selected, setSelected] = useState("");
  const [notes, setNotes] = useState("");

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    onConfirm(selected, notes);
    setSelected("");
    setNotes("");
  };

  const handleClose = () => {
    setSelected("");
    setNotes("");
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/40" onClick={handleClose} />
      <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-lg mx-4 overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Complete Lead</h2>
            <p className="text-sm text-gray-500 mt-0.5">Select how this lead was completed.</p>
          </div>
          <button onClick={handleClose} className="p-1 rounded-lg hover:bg-gray-100 text-gray-400 transition-colors">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="px-6 py-5 space-y-3">
            {OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setSelected(opt.value)}
                className={`w-full text-left p-4 rounded-lg border-2 transition-all duration-200 ${
                  selected === opt.value
                    ? "border-orange-400 bg-orange-50 shadow-sm"
                    : "border-gray-200 hover:border-gray-300 hover:bg-gray-50"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-3 h-3 rounded-full ${opt.color}`} />
                  <div>
                    <p className="font-semibold text-gray-900">{opt.label}</p>
                    <p className="text-sm text-gray-600 mt-0.5">{opt.desc}</p>
                  </div>
                </div>
              </button>
            ))}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Completion Notes</label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Add optional completion notes..."
                rows={3}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg resize-none focus:outline-none focus:ring-1 focus:ring-orange-400 focus:border-orange-400"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 px-6 py-4 bg-gray-50 border-t border-gray-200">
            <button
              type="button"
              onClick={handleClose}
              className="px-4 py-2 text-sm font-medium text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-100 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!selected}
              className={`px-4 py-2 text-sm font-medium text-white rounded-lg transition-colors ${
                selected
                  ? "bg-orange-500 hover:bg-orange-600"
                  : "bg-gray-300 cursor-not-allowed"
              }`}
            >
              Move to Completed Leads
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
