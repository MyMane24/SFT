const STATUS_STRING_TO_NUMBER: Record<string, number> = {
  NewLead: 1,
  Contacted: 2,
  Interested: 3,
  SiteVisitScheduled: 4,
  VisitCompleted: 5,
  Negotiation: 6,
  PaymentPending: 7,
  Paid: 8,
  Closed: 9,
  Lost: 10,
};

export function normalizeStatus(status: any): number {
  if (typeof status === "number") return status;
  if (typeof status === "string") return STATUS_STRING_TO_NUMBER[status] ?? -1;
  return -1;
}
