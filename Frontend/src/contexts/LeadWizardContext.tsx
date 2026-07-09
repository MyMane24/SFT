import React, { createContext, useContext, useReducer, useCallback } from "react";

export type LeadType = "buyer" | "seller" | "rental" | null;

interface LeadWizardState {
  leadType: LeadType;
  currentStep: number;
  draftData: Record<string, any>;
}

type WizardAction =
  | { type: "SET_LEAD_TYPE"; payload: LeadType }
  | { type: "SET_STEP"; payload: number }
  | { type: "NEXT_STEP" }
  | { type: "PREVIOUS_STEP" }
  | { type: "UPDATE_FIELD"; payload: { key: string; value: any } }
  | { type: "RESET" };

interface LeadWizardContextValue {
  state: LeadWizardState;
  setLeadType: (t: LeadType) => void;
  setStep: (s: number) => void;
  nextStep: () => void;
  previousStep: () => void;
  updateField: (key: string, value: any) => void;
  reset: () => void;
}

const initialState: LeadWizardState = {
  leadType: null,
  currentStep: 1,
  draftData: {},
};

function wizardReducer(state: LeadWizardState, action: WizardAction): LeadWizardState {
  switch (action.type) {
    case "SET_LEAD_TYPE":
      return { ...state, leadType: action.payload, currentStep: 1, draftData: {} };
    case "SET_STEP":
      return { ...state, currentStep: action.payload };
    case "NEXT_STEP":
      return { ...state, currentStep: state.currentStep + 1 };
    case "PREVIOUS_STEP":
      return { ...state, currentStep: Math.max(1, state.currentStep - 1) };
    case "UPDATE_FIELD":
      return {
        ...state,
        draftData: { ...state.draftData, [action.payload.key]: action.payload.value },
      };
    case "RESET":
      return initialState;
    default:
      return state;
  }
}

const LeadWizardContext = createContext<LeadWizardContextValue | undefined>(undefined);

export function LeadWizardProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(wizardReducer, initialState);

  const setLeadType = useCallback((t: LeadType) => dispatch({ type: "SET_LEAD_TYPE", payload: t }), []);
  const setStep = useCallback((s: number) => dispatch({ type: "SET_STEP", payload: s }), []);
  const nextStep = useCallback(() => dispatch({ type: "NEXT_STEP" }), []);
  const previousStep = useCallback(() => dispatch({ type: "PREVIOUS_STEP" }), []);
  const updateField = useCallback((key: string, value: any) => dispatch({ type: "UPDATE_FIELD", payload: { key, value } }), []);
  const reset = useCallback(() => dispatch({ type: "RESET" }), []);

  return (
    <LeadWizardContext.Provider value={{ state, setLeadType, setStep, nextStep, previousStep, updateField, reset }}>
      {children}
    </LeadWizardContext.Provider>
  );
}

export function useLeadWizard() {
  const ctx = useContext(LeadWizardContext);
  if (!ctx) throw new Error("useLeadWizard must be used within LeadWizardProvider");
  return ctx;
}
