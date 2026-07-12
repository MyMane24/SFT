import React, { useRef, useEffect } from "react";
import { ArrowLeft, ArrowRight, Save, CheckCircle } from "lucide-react";
import { Card } from "../ui/Card";
import { StepIndicator } from "../form/StepIndicator";

interface WizardLayoutProps {
  title: string;
  subtitle?: string;
  currentStep: number;
  totalSteps: number;
  children: React.ReactNode;
  onNext?: () => void;
  onPrevious?: () => void;
  onSaveDraft?: () => void;
  disableNext?: boolean;
  disablePrevious?: boolean;
  nextLabel?: string;
  stepLabels?: string[];
  nextDisabledReason?: string;
}

export function WizardLayout({
  title,
  subtitle,
  currentStep,
  totalSteps,
  children,
  onNext,
  onPrevious,
  onSaveDraft,
  disableNext = false,
  disablePrevious = false,
  nextLabel = "Next",
  stepLabels,
  nextDisabledReason,
}: WizardLayoutProps) {
  const isFirstStep = currentStep === 1;
  const isLastStep = currentStep === totalSteps;
  const nextBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (stepLabels) {
      const el = document.querySelector(`[data-step="${currentStep}"]`);
      (el as HTMLElement)?.focus?.();
    }
  }, [currentStep, stepLabels]);

  return (
    <div className="space-y-6" role="region" aria-label={title}>
      <StepIndicator currentStep={currentStep} totalSteps={totalSteps} />

      {stepLabels && (
        <div
          className="flex justify-between -mt-4 px-0.5 text-sm font-medium"
          role="tablist"
          aria-label="Steps"
        >
          {stepLabels.map((label, i) => {
            const stepNum = i + 1;
            const isComplete = stepNum < currentStep;
            const isActive = stepNum === currentStep;
            return (
              <span
                key={i}
                role="tab"
                aria-selected={isActive}
                aria-current={isActive ? "step" : undefined}
                data-step={stepNum}
                tabIndex={-1}
                className={`transition-colors ${
                  isComplete ? "text-orange-600" : isActive ? "text-gray-900 font-semibold" : "text-gray-400"
                }`}
              >
                {label}
              </span>
            );
          })}
        </div>
      )}

      <Card title={title} description={subtitle}>
        <div className="min-h-[200px] animate-fadeIn">
          {children}
        </div>
      </Card>

      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white px-7 py-5 rounded-xl border border-gray-200 shadow-sm">
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <button
            type="button"
            onClick={onPrevious}
            disabled={isFirstStep || disablePrevious}
            aria-disabled={isFirstStep || disablePrevious}
            aria-label="Previous step"
            className="inline-flex items-center gap-2 px-6 py-3.5 text-[15px] font-medium text-gray-700 border border-gray-300 rounded-xl hover:bg-gray-50 hover:border-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-400/40 disabled:opacity-40 disabled:cursor-not-allowed transition-colors min-h-[50px]"
          >
            <ArrowLeft size={18} aria-hidden="true" />
            Previous
          </button>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          {onSaveDraft && (
            <button
              type="button"
              onClick={onSaveDraft}
              aria-label="Save as draft"
              className="inline-flex items-center gap-2 px-6 py-3.5 text-[15px] font-medium text-gray-600 border border-gray-300 rounded-xl hover:bg-gray-50 hover:border-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-400/40 transition-colors min-h-[50px]"
            >
              <Save size={18} aria-hidden="true" />
              Save Draft
            </button>
          )}
          <div className="flex flex-col items-end gap-0.5">
            <button
              ref={nextBtnRef}
              type="button"
              onClick={onNext}
              disabled={disableNext}
              aria-disabled={disableNext}
              aria-label={isLastStep ? "Submit form" : "Next step"}
              className={`
                inline-flex items-center gap-2 px-8 py-3.5 text-[15px] font-medium rounded-xl transition-colors min-h-[50px]
                focus:outline-none focus:ring-2 focus:ring-offset-1
                ${disableNext
                  ? "bg-gray-200 text-gray-400 cursor-not-allowed focus:ring-gray-300"
                  : isLastStep
                    ? "bg-emerald-500 text-white hover:bg-emerald-600 focus:ring-emerald-400/50 shadow-sm"
                    : "bg-orange-500 text-white hover:bg-orange-600 focus:ring-orange-400/50 shadow-sm"
                }
              `}
            >
              {isLastStep && !disableNext && <CheckCircle size={18} aria-hidden="true" />}
              {isLastStep ? null : nextLabel}
              {!isLastStep && !disableNext && <ArrowRight size={18} aria-hidden="true" />}
              {isLastStep ? nextLabel : null}
            </button>
            {disableNext && nextDisabledReason && (
              <p className="text-xs text-gray-400 whitespace-nowrap" role="alert">
                {nextDisabledReason}
              </p>
            )}
          </div>
        </div>
      </div>

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(4px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .animate-fadeIn { animation: fadeIn 0.25s ease-out; }
      `}</style>
    </div>
  );
}
