import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { CRSWizard } from "../../components/crsWizard/CRSWizard";
import { useLeadWizard } from "../../contexts/LeadWizardContext";
import { DraftSavedIndicator, useDraftIndicator } from "../../components/form/DraftIndicator";
import { useAuth } from "../../hooks/useAuth";
import { apiService } from "../../services/api";
import { mapWizardToLeadRequest } from "../../utils/mapWizardToLead";

export default function AddLeadBuyer() {
  const navigate = useNavigate();
  const { token } = useAuth();
  const { updateField, reset } = useLeadWizard();
  const { show: draftVisible, notify: notifyDraft } = useDraftIndicator();
  const [error, setError] = useState<string | null>(null);

  function handleSaveDraft(values: Record<string, any>) {
    for (const [key, value] of Object.entries(values)) {
      updateField(key, value);
    }
    notifyDraft();
  }

  async function handleComplete(values: Record<string, any>) {
    if (!token) return;
    setError(null);
    try {
      const payload = mapWizardToLeadRequest(values, 2); // LeadType.Buyer = 2
      await apiService.createLead(token, payload);
      reset();
    } catch (err: any) {
      const msg = String(err?.message ?? err);
      if (msg.includes("409") || msg.includes("duplicate")) {
        setError("A lead with this mobile number already exists.");
      } else {
        setError("Failed to create lead. Please try again.");
      }
    }
  }

  return (
    <div className="space-y-4">
      <DraftSavedIndicator visible={draftVisible} />
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
          {error}
          <button onClick={() => setError(null)} className="ml-2 font-bold hover:text-red-900">&times;</button>
        </div>
      )}
      <nav className="flex items-center gap-2 text-sm text-gray-500 flex-wrap">
        <button onClick={() => navigate("/dashboard")} className="hover:text-orange-600 transition-colors">Dashboard</button>
        <span>&gt;</span>
        <button onClick={() => navigate("/add-lead")} className="hover:text-orange-600 transition-colors">Add Lead</button>
        <span>&gt;</span>
        <span className="text-gray-900 font-medium">Buyer Lead</span>
      </nav>

      <CRSWizard
        title="Buyer Lead"
        onComplete={handleComplete}
        onSaveDraft={handleSaveDraft}
        fieldOptionsOverrides={{
          requirementType: [
            { value: "buy", label: "Buy" },
            { value: "rent", label: "Rent" },
          ],
        }}
      />
    </div>
  );
}
