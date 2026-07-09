import React from "react";
import { Check } from "lucide-react";

interface StepIndicatorProps {
  currentStep: number;
  totalSteps: number;
}

export function StepIndicator({ currentStep, totalSteps }: StepIndicatorProps) {
  return (
    <div className="flex items-center gap-2">
      {Array.from({ length: totalSteps }, (_, i) => i + 1).map((step, idx) => {
        const isComplete = step < currentStep;
        const isActive = step === currentStep;
        const isLast = idx === totalSteps - 1;

        return (
          <React.Fragment key={step}>
            <div className="flex items-center gap-2">
              <div
                className={`flex items-center justify-center w-8 h-8 rounded-full text-sm font-semibold transition-all ${
                  isComplete
                    ? "bg-orange-500 text-white"
                    : isActive
                    ? "bg-orange-500 text-white ring-2 ring-orange-200 ring-offset-1"
                    : "bg-gray-100 text-gray-400"
                }`}
              >
                {isComplete ? <Check size={16} /> : step}
              </div>
              {!isLast && (
                <div
                  className={`w-8 h-0.5 sm:w-12 ${
                    isComplete ? "bg-orange-400" : "bg-gray-200"
                  }`}
                />
              )}
            </div>
          </React.Fragment>
        );
      })}
    </div>
  );
}
