import { useEffect, useState, useCallback } from "react";
import { apiService } from "../services/api";
import { useAuth } from "./useAuth";

interface LeadUI {
  id: number;
  leadName: string;
  phone: string;
  stage: string;
  touchpoint: string;
  assignedFE: string;
  createdOn: string;
  email: string;
  preferredContact: string;
  budget: string;
  location: string;
  propertyType: string;
  configuration: string;
  preferredArea: string;
  purpose: string;
  additionalRequirements: string;
  leadNumber: string;
  status: string;
}

const STAGE_NAMES: Record<number, string> = {
  1: "New Lead", 2: "Contacted", 3: "Interested",
  4: "Site Visit Scheduled", 5: "Visit Completed",
  6: "Negotiation", 7: "Payment Pending",
  8: "Paid", 9: "Closed", 10: "Lost",
};

const SOURCE_CHANNELS: Record<string, string> = {
  website: "website", whatsapp: "whatsapp", telephony: "telephony",
  social: "social", meta: "social", google: "website",
};

function toLeadUI(data: any): LeadUI {
  const statusNum = typeof data.status === "number" ? data.status : 1;
  const sourceKey = (data.sourceChannel || "website").toLowerCase();
  const touchpoint = SOURCE_CHANNELS[sourceKey] || "website";
  return {
    id: data.id,
    leadName: data.name || "Unknown",
    phone: data.mobileNumber || "",
    stage: STAGE_NAMES[statusNum] || "New Lead",
    touchpoint,
    assignedFE: data.assignedToUserId ? `User #${data.assignedToUserId}` : "Unassigned",
    createdOn: data.createdAt ? new Date(data.createdAt).toLocaleDateString() : "",
    email: data.email || "",
    preferredContact: data.email ? "Email" : "Phone",
    budget: data.budget ? `₹${data.budget.toLocaleString()}` : "N/A",
    location: data.city || "N/A",
    propertyType: ["House", "Flat", "PG", "Shop", "Plot", "Land"][data.requirementType - 1] || "Any",
    configuration: data.requirementType ? `${data.requirementType} BHK` : "N/A",
    preferredArea: data.city || "N/A",
    purpose: data.leadType === 1 ? "Buy" : data.leadType === 2 ? "Rent" : "N/A",
    additionalRequirements: data.notes || "None",
    leadNumber: data.leadNumber || `LEAD-${data.id}`,
    status: statusNum >= 8 ? "completed" : "pending",
  };
}

function toLeadUIs(data: any[]): LeadUI[] {
  return (Array.isArray(data) ? data : []).map(toLeadUI);
}

export function useDashboardStats() {
  const { token } = useAuth();
  const [data, setData] = useState({
    total: 0, pending: 0, completed: 0, newToday: 0,
    sources: { website: 0, whatsapp: 0, telephony: 0, social: 0 },
    followUps: 0, siteVisits: 0, hotLeads: 0, warmLeads: 0,
  });

  useEffect(() => {
    if (!token) return;
    apiService.getLeads(token).then((res: any) => {
      const leads = Array.isArray(res) ? res : [];
      const today = new Date().toDateString();
      const completed = leads.filter((l: any) => (l.status ?? 1) >= 8);
      const pendingLeads = leads.filter((l: any) => (l.status ?? 1) < 8);
      const newToday = leads.filter((l: any) =>
        l.createdAt && new Date(l.createdAt).toDateString() === today
      ).length;
      const sourceCount = (source: string) =>
        leads.filter((l: any) => {
          const ch = (l.sourceChannel || "").toLowerCase();
          return source === "social"
            ? ["social", "meta"].includes(ch)
            : source === "website"
              ? ["website", "google"].includes(ch)
              : ch === source;
        }).length;

      setData({
        total: leads.length,
        pending: pendingLeads.length,
        completed: completed.length,
        newToday,
        sources: {
          website: sourceCount("website"),
          whatsapp: sourceCount("whatsapp"),
          telephony: sourceCount("telephony"),
          social: sourceCount("social"),
        },
        followUps: pendingLeads.filter((l: any) => l.followUpDate).length,
        siteVisits: pendingLeads.filter((l: any) => l.status === 4).length,
        hotLeads: pendingLeads.filter((l: any) => (l.quality ?? 0) >= 4).length,
        warmLeads: pendingLeads.filter((l: any) => (l.quality ?? 0) === 3).length,
      });
    }).catch(() => {});
  }, [token]);

  return data;
}

function useLeadsByStatus(minStatus: number, maxStatus: number) {
  const { token } = useAuth();
  const [leads, setLeads] = useState<LeadUI[]>([]);

  const refetch = useCallback(() => {
    if (!token) return;
    apiService.getLeads(token).then((res: any) => {
      const filtered = (Array.isArray(res) ? res : [])
        .filter((l: any) => {
          const s = l.status ?? 1;
          return s >= minStatus && s <= maxStatus;
        });
      setLeads(toLeadUIs(filtered));
    }).catch(() => {});
  }, [token, minStatus, maxStatus]);

  useEffect(() => { refetch(); }, [refetch]);

  return leads;
}

export function usePendingLeads() {
  return useLeadsByStatus(1, 7);
}

export function useCompletedLeads() {
  return useLeadsByStatus(8, 10);
}

export function useLeadById(id: string) {
  const { token } = useAuth();
  const [lead, setLead] = useState<LeadUI | null>(null);

  useEffect(() => {
    if (!token || !id) return;
    const numId = Number(id);
    if (!numId) return;
    apiService.getLead(token, numId).then((res: any) => {
      if (res) setLead(toLeadUI(res));
    }).catch(() => {});
  }, [token, id]);

  return lead;
}

export function useCompleteLead() {
  const { token } = useAuth();
  return useCallback(async (id: number, stage: string) => {
    if (!token) return;
    const stageMap: Record<string, number> = {
      Paid: 8, Closed: 9, Lost: 10,
    };
    const status = stageMap[stage] || 8;
    await apiService.updateLeadStatus(token, id, status);
  }, [token]);
}
