import React from "react";
import { Check } from "lucide-react";

interface StepIndicatorProps {
  currentStep: number;
  totalSteps: number;
}

export function StepIndicator({ currentStep, totalSteps }: StepIndicatorProps) {
  return (
    <div className="flex items-center gap-3">
      {Array.from({ length: totalSteps }, (_, i) => i + 1).map((step, idx) => {
        const isComplete = step < currentStep;
        const isActive = step === currentStep;
        const isLast = idx === totalSteps - 1;

        return (
          <React.Fragment key={step}>
            <div className="flex items-center gap-3">
              <div
                className={`flex items-center justify-center w-10 h-10 rounded-full text-[15px] font-semibold transition-all ${
                  isComplete
                    ? "bg-orange-500 text-white"
                    : isActive
                    ? "bg-orange-500 text-white ring-2 ring-orange-200 ring-offset-1"
                    : "bg-gray-100 text-gray-400"
                }`}
              >
                {isComplete ? <Check size={18} /> : step}
              </div>
              {!isLast && (
                <div
                  className={`w-10 h-0.5 sm:w-14 ${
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
