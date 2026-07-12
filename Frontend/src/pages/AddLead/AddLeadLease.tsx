import React from "react";
import { useNavigate } from "react-router-dom";
import { CRSWizard } from "../../components/crsWizard/CRSWizard";
import { useLeadWizard } from "../../contexts/LeadWizardContext";
import { DraftSavedIndicator, useDraftIndicator } from "../../components/form/DraftIndicator";

export default function AddLeadLease() {
  const navigate = useNavigate();
  const { updateField, reset } = useLeadWizard();
  const { show: draftVisible, notify: notifyDraft } = useDraftIndicator();

  function handleSaveDraft(values: Record<string, any>) {
    for (const [key, value] of Object.entries(values)) {
      updateField(key, value);
    }
    notifyDraft();
  }

  function handleComplete(values: Record<string, any>) {
    console.log("Lease Lead created with values:", values);
    reset();
  }

  return (
    <div className="space-y-4">
      <DraftSavedIndicator visible={draftVisible} />
      <nav className="flex items-center gap-2 text-sm text-gray-500 flex-wrap">
        <button onClick={() => navigate("/dashboard")} className="hover:text-orange-600 transition-colors">Dashboard</button>
        <span>&gt;</span>
        <button onClick={() => navigate("/add-lead")} className="hover:text-orange-600 transition-colors">Add Lead</button>
        <span>&gt;</span>
        <span className="text-gray-900 font-medium">Lease Lead</span>
      </nav>

      <CRSWizard
        title="Lease Lead"
        onComplete={handleComplete}
        onSaveDraft={handleSaveDraft}
        initialValues={{ requirementType: "lease" }}
        lockedFields={["requirementType"]}
      />
    </div>
  );
}
