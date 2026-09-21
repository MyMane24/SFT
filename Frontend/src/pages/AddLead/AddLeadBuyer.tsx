import React, { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate, useSearchParams, useLocation } from "react-router-dom";
import { CRSWizard } from "../../components/crsWizard/CRSWizard";
import { useLeadWizard } from "../../contexts/LeadWizardContext";
import { DraftSavedIndicator, useDraftIndicator } from "../../components/form/DraftIndicator";
import { useAuth } from "../../hooks/useAuth";
import { apiService } from "../../services/api";
import { mapWizardToLeadRequest } from "../../utils/mapWizardToLead";

const DRAFT_STORAGE_KEY = "crm_current_draft_id";

export default function AddLeadBuyer() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { token } = useAuth();
  const { updateField, reset } = useLeadWizard();
  const { show: draftVisible, notify: notifyDraft } = useDraftIndicator();
  const [error, setError] = useState<string | null>(null);
  const [initialValues, setInitialValues] = useState<Record<string, any>>({});
  const [initialStep, setInitialStep] = useState(1);
  const [loaded, setLoaded] = useState(false);
  const [createdLeadId, setCreatedLeadId] = useState<number | null>(null);
  const [createdLeadNumber, setCreatedLeadNumber] = useState<string | null>(null);
  const [showDraftDialog, setShowDraftDialog] = useState(false);
  const [draftInfo, setDraftInfo] = useState<{ name: string; mobile: string } | null>(null);
  const [wizardKey, setWizardKey] = useState(0);
  const draftIdRef = useRef<number | null>(null);
  const whatsappPhoneRef = useRef<string | null>(null);
  const qualificationLeadIdRef = useRef<number | null>(null);

  const draftParam = searchParams.get("draft");

  useEffect(() => {
    if (!token || loaded) return;

    const waData = (location.state as any)?.whatsappData;
    if (waData) {
      whatsappPhoneRef.current = waData.phone;
      const firstMsg = waData.firstMessageTime ? new Date(waData.firstMessageTime) : null;
      const dateStr = firstMsg ? firstMsg.toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10);
      setInitialValues({
        fullName: waData.name || "",
        contactNumber: waData.phone?.replace(/^91/, "") || "",
        enquiryChannel: "whatsapp",
        dateOfEnquiry: dateStr,
      });
      setLoaded(true);
      window.history.replaceState({}, document.title);
      return;
    }

    const qData = (location.state as any)?.qualificationData;
    if (qData) {
      qualificationLeadIdRef.current = qData.leadId ?? null;
      setInitialValues({
        fullName: qData.name || "",
        contactNumber: qData.mobileNumber || "",
        whatsappNumber: qData.mobileNumber || "",
        emailAddress: qData.email || "",
        currentResidenceArea: qData.city || "",
        enquiryChannel: qData.sourceChannel || "walkin",
        dateOfEnquiry: new Date().toISOString().slice(0, 10),
      });
      setLoaded(true);
      window.history.replaceState({}, document.title);
      return;
    }

    const idToLoad = draftParam ? parseInt(draftParam, 10) : parseInt(localStorage.getItem(DRAFT_STORAGE_KEY) || "", 10);

    if (!idToLoad || isNaN(idToLoad)) { setLoaded(true); return; }

    apiService.getLeadDraft(token, idToLoad).then((data: any) => {
      if (data && data.data) {
        if (draftParam) {
          setInitialValues(data.data);
          setInitialStep(data.currentStep || 1);
          draftIdRef.current = data.draftId ?? idToLoad;
          localStorage.setItem(DRAFT_STORAGE_KEY, String(draftIdRef.current));
          setLoaded(true);
        } else {
          setDraftInfo({ name: data.data.fullName || data.name || "Unnamed", mobile: data.data.contactNumber || data.mobileNumber || "" });
          draftIdRef.current = data.draftId ?? idToLoad;
          setInitialValues(data.data);
          setInitialStep(data.currentStep || 1);
          setShowDraftDialog(true);
          setLoaded(true);
        }
      } else {
        setLoaded(true);
      }
    }).catch(() => {
      localStorage.removeItem(DRAFT_STORAGE_KEY);
      setLoaded(true);
    });
  }, [token, draftParam, loaded, location.state]);

  function handleContinueDraft() {
    setShowDraftDialog(false);
  }

  function handleStartNew() {
    setShowDraftDialog(false);
    setInitialValues({});
    setInitialStep(1);
    draftIdRef.current = null;
    localStorage.removeItem(DRAFT_STORAGE_KEY);
    setWizardKey((k) => k + 1);
  }

  const handleSaveDraft = useCallback((values: Record<string, any>, currentStep: number) => {
    if (!token) return;
    const name = values.fullName || "";
    const mobile = values.contactNumber || "";

    if (!name.trim() && !mobile.trim()) return;

    apiService.saveLeadDraft(token, {
      draftId: draftIdRef.current ?? undefined,
      name: name.trim() || "Unnamed",
      mobileNumber: mobile.trim() || "0000000000",
      currentStep,
      data: values,
    }).then((res: any) => {
      if (res?.draftId) {
        draftIdRef.current = res.draftId;
        localStorage.setItem(DRAFT_STORAGE_KEY, String(res.draftId));
      }
      notifyDraft();
    }).catch((err) => {
      console.error("Failed to save draft", err);
    });
  }, [token, notifyDraft]);

  async function handleComplete(values: Record<string, any>): Promise<number | null> {
    if (!token) return null;
    setError(null);
    try {
      const payload = mapWizardToLeadRequest(values, 2);
      if (qualificationLeadIdRef.current) payload.isImported = true;
      const res = await apiService.createLead(token, payload);
      const leadId = (res as any)?.id ?? (res as any)?.data?.id;
      const leadNumber = (res as any)?.leadNumber ?? (res as any)?.data?.leadNumber;
      if (leadId) setCreatedLeadId(leadId);
      if (leadNumber) setCreatedLeadNumber(leadNumber);

      // Always clear draft — both backend and localStorage
      localStorage.removeItem(DRAFT_STORAGE_KEY);
      if (draftIdRef.current) {
        apiService.deleteLeadDraft(token, draftIdRef.current).catch((err) => {
          console.error("Failed to delete draft after submit", err);
        });
        draftIdRef.current = null;
      }

      // Auto-remove WhatsApp conversation if created from WhatsApp
      if (whatsappPhoneRef.current) {
        apiService.completeWhatsAppConversation(token, whatsappPhoneRef.current).catch((err) => {
          console.error("Failed to complete WhatsApp conversation", err);
        });
        whatsappPhoneRef.current = null;
      }

      // Delete old unqualified stub lead if created from qualification queue
      if (qualificationLeadIdRef.current) {
        apiService.deleteLead(token, qualificationLeadIdRef.current).catch((err) => {
          console.error("Failed to delete old qualification lead", err);
        });
        qualificationLeadIdRef.current = null;
      }

      reset();
      return leadId || null;
    } catch (err: any) {
      setError("Failed to create lead. Please try again.");
      return null;
    }
  }

  return (
    <div className="space-y-4">
      <DraftSavedIndicator visible={draftVisible} />

      {showDraftDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-2xl shadow-2xl border border-gray-200 p-6 w-[380px] max-w-[90vw]">
            <h3 className="text-lg font-semibold text-gray-900 mb-1">Draft Found</h3>
            <p className="text-sm text-gray-500 mb-1">
              You have a saved draft for <span className="font-medium text-gray-700">{draftInfo?.name || "Unnamed"}</span>
              {draftInfo?.mobile && <span className="text-gray-400"> ({draftInfo.mobile})</span>}
            </p>
            <p className="text-sm text-gray-400 mb-5">Would you like to continue where you left off?</p>
            <div className="flex gap-3">
              <button onClick={handleStartNew}
                className="flex-1 px-4 py-2.5 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-xl transition-colors">
                Add New
              </button>
              <button onClick={handleContinueDraft}
                className="flex-1 px-4 py-2.5 text-sm font-medium text-white bg-blue-500 hover:bg-blue-600 rounded-xl transition-colors">
                Continue Draft
              </button>
            </div>
          </div>
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
          {error}
          <button onClick={() => setError(null)} className="ml-2 font-bold hover:text-red-900">&times;</button>
        </div>
      )}
      <nav className="flex items-center gap-2 text-sm text-gray-500 flex-wrap">
        <button onClick={() => navigate("/dashboard")} className="hover:text-blue-600 transition-colors">Dashboard</button>
        <span>&gt;</span>
        <button onClick={() => navigate("/add-lead")} className="hover:text-blue-600 transition-colors">Add Lead</button>
        <span>&gt;</span>
        <span className="text-gray-900 font-medium">Buyer Lead</span>
        {draftParam && (
          <>
            <span>&gt;</span>
            <span className="text-orange-600 font-medium">Resuming Draft</span>
          </>
        )}
      </nav>

      <CRSWizard
        key={wizardKey}
        title="Buyer Lead"
        onComplete={handleComplete}
        onSaveDraft={handleSaveDraft}
        initialValues={initialValues}
        initialStep={initialStep}
        createdLeadId={createdLeadId}
        createdLeadNumber={createdLeadNumber}
        fieldOptionsOverrides={{}}
      />
    </div>
  );
}
