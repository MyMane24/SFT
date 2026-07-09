import React from "react";
import { ArrowLeft, Save } from "lucide-react";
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
}: WizardLayoutProps) {
  const isFirstStep = currentStep === 1;
  const isLastStep = currentStep === totalSteps;

  return (
    <div className="space-y-6">
      <StepIndicator currentStep={currentStep} totalSteps={totalSteps} />

      <Card title={title} description={subtitle}>
        <div className="min-h-[200px] animate-fadeIn">
          {children}
        </div>
      </Card>

      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white px-6 py-4 rounded-lg border border-gray-200 shadow-sm">
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <button
            onClick={onPrevious}
            disabled={isFirstStep || disablePrevious}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <ArrowLeft size={16} />
            Previous
          </button>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          {onSaveDraft && (
            <button
              onClick={onSaveDraft}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <Save size={16} />
              Save Draft
            </button>
          )}
          <button
            onClick={onNext}
            disabled={disableNext}
            className="inline-flex items-center gap-1.5 px-6 py-2 text-sm font-medium text-white bg-orange-500 rounded-lg hover:bg-orange-600 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
          >
            {isLastStep ? "Create Lead" : nextLabel}
          </button>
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
