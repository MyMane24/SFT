import React from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { WizardLayout } from "../../components/wizard/WizardLayout";

const BUYER_STEPS = [
  { label: "Basic Information" },
  { label: "Requirements" },
  { label: "Budget" },
  { label: "Review" },
];

export default function AddLeadBuyerLegacy() {
  const navigate = useNavigate();
  const [step, setStep] = React.useState(1);

  return (
    <div className="space-y-4">
      <nav className="flex items-center gap-2 text-sm text-gray-500">
        <button onClick={() => navigate("/dashboard")} className="hover:text-orange-600 transition-colors">Dashboard</button>
        <span>&gt;</span>
        <button onClick={() => navigate("/add-lead")} className="hover:text-orange-600 transition-colors">Add Lead</button>
        <span>&gt;</span>
        <span className="text-gray-900 font-medium">Buyer Lead</span>
        <span>&gt;</span>
        <span className="text-gray-900 font-medium">{BUYER_STEPS[step - 1]?.label}</span>
      </nav>

      <WizardLayout
        title="Buyer Lead"
        subtitle={`Step ${step} of ${BUYER_STEPS.length} — ${BUYER_STEPS[step - 1]?.label}`}
        currentStep={step}
        totalSteps={BUYER_STEPS.length}
        onNext={() => step < BUYER_STEPS.length && setStep(step + 1)}
        onPrevious={() => step > 1 && setStep(step - 1)}
        onSaveDraft={() => {}}
        disableNext={false}
        disablePrevious={false}
      >
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <div className="w-16 h-16 rounded-full bg-orange-50 flex items-center justify-center mb-4">
            <span className="text-2xl font-bold text-orange-500">{step}</span>
          </div>
          <h3 className="text-lg font-semibold text-gray-900">{BUYER_STEPS[step - 1]?.label}</h3>
          <p className="text-sm text-gray-400 mt-2 max-w-sm">
            This step will be implemented later.
          </p>
        </div>
      </WizardLayout>
    </div>
  );
}
