import React, { useRef, useEffect } from "react";
import { AlertCircle, CheckCircle, X, ArrowRight } from "lucide-react";
import { CompletionResult } from "../../utils/completionEngine";

interface CRSSubmitDialogProps {
  completion: CompletionResult;
  onConfirm: () => void;
  onCancel: () => void;
  onEditField?: (sectionId: string) => void;
}

export function CRSSubmitDialog({ completion, onConfirm, onCancel, onEditField }: CRSSubmitDialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    cancelRef.current?.focus();

    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        onCancel();
      }
      if (e.key === "Enter" && completion.isReady) {
        e.preventDefault();
        onConfirm();
      }
    }

    document.addEventListener("keydown", handleKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleKey);
      document.body.style.overflow = "";
    };
  }, [onCancel, onConfirm, completion.isReady]);

  const missingMandatoryFields = completion.sections.flatMap((s) =>
    s.fields.filter((f) => f.required && f.status === "missing")
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="submit-dialog-title"
    >
      <div className="absolute inset-0 bg-black/40" onClick={onCancel} aria-hidden="true" />
      <div
        ref={dialogRef}
        className="relative bg-white rounded-xl shadow-2xl border border-gray-200 w-full max-w-md mx-4 overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
          <h3 id="submit-dialog-title" className="text-lg font-bold text-gray-900">
            Confirm Submission
          </h3>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close dialog"
            className="p-1.5 rounded-lg hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-orange-400/40 transition-colors"
          >
            <X size={20} className="text-gray-400" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-5 space-y-4">
          {/* Percentage + bar */}
          <div className="flex items-center justify-center gap-4">
            <span className={`text-3xl font-bold ${completion.isReady ? "text-emerald-600" : "text-amber-600"}`}>
              {completion.percentage}%
            </span>
            <div className="w-40 h-2.5 bg-gray-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${completion.isReady ? "bg-emerald-500" : "bg-orange-500"}`}
                style={{ width: `${completion.percentage}%` }}
              />
            </div>
          </div>

          {/* Stats grid */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-gray-50 rounded-lg px-4 py-3 text-center">
              <p className="text-sm text-gray-500">Mandatory</p>
              <p className="text-lg font-semibold text-gray-900">{completion.mandatory.completed}/{completion.mandatory.total}</p>
            </div>
            <div className="bg-gray-50 rounded-lg px-4 py-3 text-center">
              <p className="text-sm text-gray-500">Optional</p>
              <p className="text-lg font-semibold text-gray-900">{completion.optional.completed}/{completion.optional.total}</p>
            </div>
          </div>

          {/* Block reasons */}
          {!completion.isReady && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg px-4 py-4 space-y-2">
              <p className="text-sm font-semibold text-amber-700">
                Cannot submit
              </p>
              {completion.blockReasons.map((reason, i) => (
                <p key={i} className="text-sm text-amber-600 flex items-center gap-1.5">
                  <AlertCircle size={14} aria-hidden="true" />
                  {reason}
                </p>
              ))}
              {missingMandatoryFields.length > 0 && (
                <div className="pt-2 border-t border-amber-200/50">
                  <p className="text-xs font-medium text-amber-600 mb-2">Missing mandatory fields:</p>
                  <div className="flex flex-wrap gap-1.5">
                    {missingMandatoryFields.map((f) => {
                      const sectionId = completion.sections.find((s) =>
                        s.fields.some((sf) => sf.key === f.key)
                      )?.id;
                      return (
                        <button
                          key={f.key}
                          type="button"
                          onClick={() => sectionId && onEditField?.(sectionId)}
                          aria-label={`Go to ${f.label}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium bg-amber-100 text-amber-700 hover:bg-amber-200 focus:outline-none focus:ring-2 focus:ring-amber-400/40 transition-colors"
                        >
                          <ArrowRight size={12} aria-hidden="true" />
                          {f.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-100 bg-gray-50/50">
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            aria-label="Cancel submission"
            className="px-5 py-2.5 text-[15px] font-medium text-gray-700 border border-gray-300 rounded-xl hover:bg-gray-50 hover:border-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-400/40 transition-colors"
          >
            Cancel
          </button>
          <button
            ref={confirmRef}
            type="button"
            onClick={onConfirm}
            disabled={!completion.isReady}
            aria-disabled={!completion.isReady}
            aria-label={completion.isReady ? "Confirm and submit" : "Cannot submit, incomplete fields"}
            className="inline-flex items-center gap-2 px-6 py-2.5 text-[15px] font-medium rounded-xl transition-colors focus:outline-none focus:ring-2 focus:ring-offset-1 disabled:cursor-not-allowed min-h-[44px]"
            style={
              completion.isReady
                ? { backgroundColor: "#10b981", color: "white" }
                : { backgroundColor: "#d1d5db", color: "#9ca3af" }
            }
          >
            {completion.isReady ? (
              <>
                <CheckCircle size={18} aria-hidden="true" />
                Submit Lead
              </>
            ) : (
              "Cannot Submit"
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
