import { apiService } from "../services/api";

export async function updateLeadStage(leadId: string, stage: string): Promise<void> {
  const token = localStorage.getItem("token");
  if (!token) return;
  const stageMap: Record<string, number> = {
    "New Lead": 1, "Contacted": 2, "Interested": 3,
    "Site Visit Scheduled": 4, "Visit Completed": 5,
    "Negotiation": 6, "Payment Pending": 7,
    "Paid": 8, "Closed": 9, "Lost": 10,
  };
  const status = stageMap[stage] || 1;
  await apiService.updateLeadStatus(token, Number(leadId), status);
}
