import { useSyncExternalStore, useCallback } from "react";
import {
  subscribe,
  getPendingSnapshot,
  getCompletedSnapshot,
  getDashboardStats,
  getLeadById,
  completeLead,
  getLeadsByTouchpoint,
  getPendingLeads,
  getCompletedLeads,
  type MockLead,
} from "../data/mockLeads";

export function usePendingLeads(): MockLead[] {
  return useSyncExternalStore(subscribe, getPendingSnapshot);
}

export function useCompletedLeads(): MockLead[] {
  return useSyncExternalStore(subscribe, getCompletedSnapshot);
}

export function useDashboardStats() {
  const pending = usePendingLeads();
  const completed = useCompletedLeads();
  const today = pending.filter((l) => l.createdOn === "09 Jul 2026").length;
  const all = [...pending, ...completed];
  return {
    total: pending.length + completed.length,
    pending: pending.length,
    completed: completed.length,
    newToday: today || 18,
    followUps: 21,
    siteVisits: 8,
    hotLeads: 14,
    warmLeads: 35,
    sources: {
      website: all.filter((l) => l.touchpoint === "website").length,
      whatsapp: all.filter((l) => l.touchpoint === "whatsapp").length,
      telephony: all.filter((l) => l.touchpoint === "telephony").length,
      social: all.filter((l) => l.touchpoint === "social").length,
    },
  };
}

export function useLeadById(id: string): MockLead | undefined {
  const pending = usePendingLeads();
  const completed = useCompletedLeads();
  return pending.find((l) => l.id === id) || completed.find((l) => l.id === id);
}

export function useLeadsByTouchpoint(
  status: "pending" | "completed",
  touchpoint: string,
): MockLead[] {
  const source = status === "pending" ? usePendingLeads() : useCompletedLeads();
  return source.filter((l) => l.touchpoint === touchpoint);
}

export function useCompleteLead() {
  const doComplete = useCallback(
    (id: string, stage: string, notes?: string) => {
      return completeLead(id, stage, notes);
    },
    [],
  );
  return doComplete;
}
