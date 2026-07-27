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
  hideFooter?: boolean;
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
  hideFooter = false,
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
    <div className="space-y-4" role="region" aria-label={title}>
      <StepIndicator currentStep={currentStep} totalSteps={totalSteps} />

      {stepLabels && (
        <div
          className="flex justify-between -mt-2.5 px-0.5 text-[13px] font-medium"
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
                  isComplete ? "text-orange-500" : isActive ? "text-gray-900 font-semibold" : "text-gray-400"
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

      {!hideFooter && (
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white px-5 py-3.5 rounded-xl border border-gray-200/80 shadow-sm">
        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          <button
            type="button"
            onClick={onPrevious}
            disabled={isFirstStep || disablePrevious}
            aria-disabled={isFirstStep || disablePrevious}
            aria-label="Previous step"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-[13px] font-medium text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50 hover:border-gray-300 focus:outline-none focus:ring-2 focus:ring-orange-400/30 disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
          >
            <ArrowLeft size={15} aria-hidden="true" strokeWidth={2.5} />
            Previous
          </button>
        </div>

        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          {onSaveDraft && (
            <button
              type="button"
              onClick={onSaveDraft}
              aria-label="Save as draft"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-[13px] font-medium text-gray-500 border border-gray-200 rounded-lg hover:bg-gray-50 hover:border-gray-300 focus:outline-none focus:ring-2 focus:ring-orange-400/30 transition-colors"
            >
              <Save size={15} aria-hidden="true" strokeWidth={2.5} />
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
                inline-flex items-center gap-1.5 px-6 py-2.5 text-[13px] font-semibold rounded-lg transition-all min-h-[42px]
                focus:outline-none focus:ring-2 focus:ring-offset-1
                ${disableNext
                  ? "bg-gray-100 text-gray-400 cursor-not-allowed focus:ring-gray-300"
                  : isLastStep
                    ? "bg-emerald-500 text-white hover:bg-emerald-600 focus:ring-emerald-400/40 shadow-sm shadow-emerald-500/20"
                    : "bg-orange-500 text-white hover:bg-orange-600 focus:ring-orange-400/40 shadow-sm shadow-orange-500/20"
                }
              `}
            >
              {isLastStep && !disableNext && <CheckCircle size={15} aria-hidden="true" strokeWidth={2.5} />}
              {isLastStep ? null : nextLabel}
              {!isLastStep && !disableNext && <ArrowRight size={15} aria-hidden="true" strokeWidth={2.5} />}
              {isLastStep ? nextLabel : null}
            </button>
            {disableNext && nextDisabledReason && (
              <p className="text-[11px] text-gray-400 whitespace-nowrap" role="alert">
                {nextDisabledReason}
              </p>
            )}
          </div>
        </div>
      </div>
      )}

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(3px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .animate-fadeIn { animation: fadeIn 0.2s ease-out; }
      `}</style>
    </div>
  );
}
