import React from "react";
import { Check, Circle } from "lucide-react";

interface ProgressSidebarProps {
  steps: { label: string; description?: string }[];
  currentStep: number;
  onStepClick?: (step: number) => void;
}

export function ProgressSidebar({ steps, currentStep, onStepClick }: ProgressSidebarProps) {
  return (
    <div className="space-y-1">
      {steps.map((step, idx) => {
        const stepNum = idx + 1;
        const isComplete = stepNum < currentStep;
        const isActive = stepNum === currentStep;

        return (
          <button
            key={idx}
            type="button"
            disabled={!isComplete && !isActive}
            onClick={() => onStepClick?.(stepNum)}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left transition-all ${
              isActive
                ? "bg-orange-50 border border-orange-200"
                : isComplete
                ? "hover:bg-gray-50 cursor-pointer"
                : "opacity-50 cursor-default"
            }`}
          >
            <div
              className={`flex items-center justify-center w-7 h-7 rounded-full text-xs font-semibold ${
                isComplete
                  ? "bg-orange-500 text-white"
                  : isActive
                  ? "bg-orange-500 text-white ring-2 ring-orange-200"
                  : "bg-gray-100 text-gray-400"
              }`}
            >
              {isComplete ? <Check size={14} /> : stepNum}
            </div>
            <div className="min-w-0">
              <p className={`text-sm font-medium truncate ${isActive ? "text-orange-700" : "text-gray-700"}`}>
                {step.label}
              </p>
              {step.description && (
                <p className="text-xs text-gray-400 truncate">{step.description}</p>
              )}
            </div>
          </button>
        );
      })}
    </div>
  );
}
