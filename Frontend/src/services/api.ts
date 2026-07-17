const BASE = import.meta.env.VITE_API_URL ?? "http://localhost:5080";

interface FetchOptions extends RequestInit {
  token?: string;
}

async function request<T = any>(
  path: string,
  opts: FetchOptions = {},
): Promise<T> {
  const { token, ...fetchOpts } = opts;

  const headers = new Headers((fetchOpts.headers as HeadersInit) || {});
  headers.set("Accept", "application/json");
  headers.set("Content-Type", "application/json");

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const res = await fetch(`${BASE}${path}`, {
    ...fetchOpts,
    headers,
  });

  if (!res.ok) {
    const text = await res.text();
    const errorMsg = text || `${res.status} ${res.statusText}`;
    throw new Error(errorMsg);
  }

  const contentType = res.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    return res.json();
  }
  return res.text() as Promise<T>;
}

export const apiService = {
  login: (email: string, password: string) =>
    request("/api/Auth/login", {
      method: "POST",
      body: JSON.stringify({
        email,
        password,
      }),
    }),

  // Leads
  getLeads: (token: string, params?: Record<string, string>) => {
    const qs = params ? "?" + new URLSearchParams(params).toString() : "";
    return request(`/api/Leads${qs}`, { token });
  },
  getLead: (token: string, id: number) =>
    request(`/api/Leads/${id}`, { token }),
  createLead: (token: string, data: any) =>
    request("/api/Leads", {
      method: "POST",
      token,
      body: JSON.stringify(data),
    }),
  updateLeadStatus: (token: string, id: number, status: number) =>
    request(`/api/Leads/${id}/status`, {
      method: "PATCH",
      token,
      body: JSON.stringify({ status }),
    }),
  addLeadNote: (token: string, id: number, notes: string) =>
    request(`/api/Leads/${id}/notes`, {
      method: "PATCH",
      token,
      body: JSON.stringify({ notes }),
    }),
  assignLead: (token: string, id: number, assignedToUserId: number | null) =>
    request(`/api/Leads/${id}/assign`, {
      method: "PATCH",
      token,
      body: JSON.stringify({ assignedToUserId }),
    }),
  setLeadFollowUp: (token: string, id: number, followUpDate: string | null) =>
    request(`/api/Leads/${id}/follow-up`, {
      method: "PATCH",
      token,
      body: JSON.stringify({ followUpDate }),
    }),

  // Properties
  getProperties: (token: string, params?: Record<string, string>) => {
    const qs = params ? "?" + new URLSearchParams(params).toString() : "";
    return request(`/api/Properties${qs}`, { token });
  },
  getProperty: (token: string, id: number) =>
    request(`/api/Properties/${id}`, { token }),
  getPropertyRequirements: (token: string) =>
    request(`/api/PropertyRequirements`, { token }),
  createProperty: (token: string, data: any) =>
    request("/api/Properties", {
      method: "POST",
      token,
      body: JSON.stringify(data),
    }),
  verifyProperty: (token: string, id: number) =>
    request(`/api/Properties/${id}/verify`, { method: "PATCH", token }),
  publishProperty: (token: string, id: number) =>
    request(`/api/Properties/${id}/publish`, { method: "PATCH", token }),

  // Property - new SOP features
  scheduleOfficeVisit: (
    token: string,
    id: number,
    scheduledAt: string | null,
  ) =>
    request(`/api/Properties/${id}/office-visit`, {
      method: "PATCH",
      token,
      body: JSON.stringify({ scheduledAt }),
    }),
  completeOfficeVisit: (token: string, id: number) =>
    request(`/api/Properties/${id}/office-visit/complete`, {
      method: "PATCH",
      token,
    }),
  setListingFee: (token: string, id: number, listingFee: number) =>
    request(`/api/Properties/${id}/listing-fee`, {
      method: "PATCH",
      token,
      body: JSON.stringify({ listingFee }),
    }),
  markFeePaid: (token: string, id: number, paymentDate: string) =>
    request(`/api/Properties/${id}/listing-fee/pay`, {
      method: "PATCH",
      token,
      body: JSON.stringify({ paymentDate }),
    }),
  setCrystalClearTitle: (
    token: string,
    id: number,
    isCrystalClearTitle: boolean,
  ) =>
    request(`/api/Properties/${id}/crystal-clear-title`, {
      method: "PATCH",
      token,
      body: JSON.stringify({ isCrystalClearTitle }),
    }),

  // Property Evaluations (14-Parameter Framework)
  getEvaluations: (token: string, params?: Record<string, string>) => {
    const qs = params ? "?" + new URLSearchParams(params).toString() : "";
    return request(`/api/property-evaluations${qs}`, { token });
  },
  getEvaluation: (token: string, id: number) =>
    request(`/api/property-evaluations/${id}`, { token }),
  createEvaluation: (token: string, data: any) =>
    request("/api/property-evaluations", {
      method: "POST",
      token,
      body: JSON.stringify(data),
    }),
  reviewEvaluation: (token: string, id: number, data: any) =>
    request(`/api/property-evaluations/${id}/review`, {
      method: "PATCH",
      token,
      body: JSON.stringify(data),
    }),

  // Document Submissions
  getDocumentSubmissions: (token: string, params?: Record<string, string>) => {
    const qs = params ? "?" + new URLSearchParams(params).toString() : "";
    return request(`/api/document-submissions${qs}`, { token });
  },
  getDocumentSubmission: (token: string, id: number) =>
    request(`/api/document-submissions/${id}`, { token }),
  createDocumentSubmission: (token: string, data: any) =>
    request("/api/document-submissions", {
      method: "POST",
      token,
      body: JSON.stringify(data),
    }),
  markDocumentsCollected: (token: string, id: number) =>
    request(`/api/document-submissions/${id}/collect`, {
      method: "PATCH",
      token,
    }),
  verifyDocuments: (token: string, id: number, data: any) =>
    request(`/api/document-submissions/${id}/verify`, {
      method: "PATCH",
      token,
      body: JSON.stringify(data),
    }),

  // Escalations
  getEscalations: (token: string, params?: Record<string, string>) => {
    const qs = params ? "?" + new URLSearchParams(params).toString() : "";
    return request(`/api/escalations${qs}`, { token });
  },
  getEscalation: (token: string, id: number) =>
    request(`/api/escalations/${id}`, { token }),
  createEscalation: (token: string, data: any) =>
    request("/api/escalations", {
      method: "POST",
      token,
      body: JSON.stringify(data),
    }),
  assignEscalation: (token: string, id: number, assignedToId: number | null) =>
    request(`/api/escalations/${id}/assign`, {
      method: "PATCH",
      token,
      body: JSON.stringify({ assignedToId }),
    }),
  resolveEscalation: (token: string, id: number, resolution: string) =>
    request(`/api/escalations/${id}/resolve`, {
      method: "PATCH",
      token,
      body: JSON.stringify({ resolution }),
    }),
  closeEscalation: (token: string, id: number) =>
    request(`/api/escalations/${id}/close`, { method: "PATCH", token }),

  // Site Visits
  getSiteVisits: (token: string, params?: Record<string, string>) => {
    const qs = params ? "?" + new URLSearchParams(params).toString() : "";
    return request(`/api/SiteVisits${qs}`, { token });
  },
  assignSiteVisit: (token: string, data: any) =>
    request("/api/SiteVisits/assign", {
      method: "POST",
      token,
      body: JSON.stringify(data),
    }),
  startSiteVisit: (token: string, id: number) =>
    request(`/api/SiteVisits/${id}/start`, { method: "PATCH", token }),
  completeSiteVisit: (token: string, id: number, data: any) =>
    request(`/api/SiteVisits/${id}/complete`, {
      method: "PATCH",
      token,
      body: JSON.stringify(data),
    }),

  // Payments
  getPayments: (token: string) => request("/api/Payments", { token }),
  getPayment: (token: string, id: number) =>
    request(`/api/Payments/${id}`, { token }),
  createPayment: (token: string, data: any) =>
    request("/api/Payments", {
      method: "POST",
      token,
      body: JSON.stringify(data),
    }),
  generatePaymentLink: (token: string, data: any) =>
    request("/api/Payments/generate-link", {
      method: "POST",
      token,
      body: JSON.stringify(data),
    }),

  // Dashboard
  getDashboard: (token: string) => request("/api/Dashboard/summary", { token }),

  // Users
  getUsers: (token: string) => request("/api/Users", { token }),
  getUsersPaginated: (token: string, page: number, pageSize: number, search?: string, role?: string, status?: string, sortBy?: string, sortDir?: string) => {
    const params = new URLSearchParams({
      page: page.toString(),
      pageSize: pageSize.toString(),
    });
    if (search) params.append("search", search);
    if (role) params.append("role", role);
    if (status) params.append("status", status);
    if (sortBy) params.append("sortBy", sortBy);
    if (sortDir) params.append("sortDir", sortDir);
    return request(`/api/Users?${params.toString()}`, { token });
  },
  getRoles: (token: string) => request("/api/Users/roles", { token }),
  createUser: (token: string, data: any) =>
    request("/api/Users", {
      method: "POST",
      token,
      body: JSON.stringify(data),
    }),
  provisionFieldAssociate: (token: string, data: { fullName: string; email: string; mobileNumber: string }) =>
    request("/api/Users/provision-field-associate", {
      method: "POST",
      token,
      body: JSON.stringify(data),
    }),
  activateEmployee: (email: string, mobileNumber: string, password: string) =>
    request("/api/Auth/activate-employee", {
      method: "POST",
      body: JSON.stringify({
        email,
        mobileNumber,
        password,
      }),
    }),
  assignUserRole: (token: string, id: number, roleName: string) =>
    request(`/api/Users/${id}/assign-role`, {
      method: "PATCH",
      token,
      body: JSON.stringify({ userId: id, roleName }),
    }),
  toggleUserStatus: (token: string, id: number) =>
    request(`/api/Users/${id}/toggle-status`, { method: "PATCH", token }),

  // Site Visit Outcome
  getVisitOutcome: (token: string, id: number) =>
    request(`/api/SiteVisits/${id}/outcome`, { token }),

  // Media
  getPropertyMedia: (token: string, propertyId: number) =>
    request(`/api/media/property/${propertyId}`, { token }),

  // WhatsApp as Leads
  getWhatsAppPendingLeads: (token: string) =>
    request("/api/whatsapp/pending-leads", { token }),

  // Razorpay Payment Links
  getPendingPaymentLeads: (token: string) =>
    request("/api/razorpay-payment-links/pending-leads", { token }),
  generateRazorpayPaymentLink: (token: string, leadId: number) =>
    request(`/api/razorpay-payment-links/generate/${leadId}`, {
      method: "POST",
      token,
    }),
  verifyRazorpayPayment: (token: string, razorpayPaymentLinkId: string) =>
    request("/api/razorpay-payment-links/verify", {
      method: "POST",
      token,
      body: JSON.stringify({ razorpayPaymentLinkId }),
    }),
  getRazorpayPayments: (token: string) =>
    request("/api/razorpay-payment-links/payments", { token }),

  // WhatsApp Chat
  getWhatsAppConversations: (token: string) =>
    request("/api/whatsapp/conversations", { token }),
  getWhatsAppChat: (token: string, phone: string) =>
    request(`/api/whatsapp/chat/${phone}`, { token }),
  sendWhatsAppMessage: (token: string, phone: string, message: string) =>
    request("/api/whatsapp/send", {
      method: "POST",
      token,
      body: JSON.stringify({ phone_Number: phone, message }),
    }),
};