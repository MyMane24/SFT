const BASE = import.meta.env.VITE_API_URL ?? "http://localhost:5080";

function handleUnauthorized() {
  localStorage.removeItem("token");
  window.dispatchEvent(new Event("auth:session-expired"));
}

interface FetchOptions extends RequestInit {
  token?: string;
  signal?: AbortSignal;
}

type SignalOpts = { signal?: AbortSignal };

async function request<T = any>(
  path: string,
  opts: FetchOptions = {},
): Promise<T> {
  const { token, signal, ...fetchOpts } = opts;

  const headers = new Headers((fetchOpts.headers as HeadersInit) || {});
  headers.set("Accept", "application/json");
  headers.set("Content-Type", "application/json");

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const res = await fetch(`${BASE}${path}`, {
    ...fetchOpts,
    headers,
    signal,
  });

  if (res.status === 401 && token) {
    handleUnauthorized();
  }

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
  getLeads: (token: string, params?: Record<string, string>, opts?: SignalOpts) => {
    const qs = params ? "?" + new URLSearchParams(params).toString() : "";
    return request(`/api/Leads${qs}`, { token, signal: opts?.signal });
  },
  getLead: (token: string, id: number) =>
    request(`/api/Leads/${id}`, { token }),
  createLead: (token: string, data: any) =>
    request("/api/Leads", {
      method: "POST",
      token,
      body: JSON.stringify(data),
    }),
  updateLeadStatus: (token: string, id: number, status: number, inventorySlNo?: number | null) =>
    request(`/api/Leads/${id}/status`, {
      method: "PATCH",
      token,
      body: JSON.stringify({ status, inventorySlNo }),
    }),
  updateLead: (token: string, id: number, data: Record<string, any>) =>
    request(`/api/Leads/${id}`, {
      method: "PUT",
      token,
      body: JSON.stringify(data),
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
  getLeadFollowUps: (token: string, leadId: number) =>
    request(`/api/Leads/${leadId}/follow-ups`, { token }),
  getLeadActivities: (token: string, leadId: number) =>
    request(`/api/Leads/${leadId}/activities`, { token }),
  completeFollowUp: (token: string, leadId: number, followUpId: number, data: { outcome: number; notes?: string | null; nextScheduledFor?: string | null }) =>
    request(`/api/Leads/${leadId}/follow-up/${followUpId}/complete`, {
      method: "PATCH",
      token,
      body: JSON.stringify(data),
    }),

  deleteLead: (token: string, id: number) =>
    request(`/api/Leads/${id}`, { method: "DELETE", token }),

  bulkDeleteLeads: (token: string, ids: number[]) =>
    request("/api/Leads/bulk-delete", {
      method: "POST",
      token,
      body: JSON.stringify({ ids }),
    }),

  skipLead: (token: string, id: number) =>
    request(`/api/Leads/${id}/skip`, { method: "PATCH", token }),

  // Properties (minimal - kept for website enquiry requirements)
  getProperties: (token: string, params?: Record<string, string>) => {
    const qs = params ? "?" + new URLSearchParams(params).toString() : "";
    return request(`/api/Properties${qs}`, { token });
  },
  getProperty: (token: string, id: number) =>
    request(`/api/Properties/${id}`, { token }),
  getPropertyRequirements: (token: string, opts?: SignalOpts) =>
    request(`/api/PropertyRequirements`, { token, signal: opts?.signal }),

  // Dashboard
  getDashboard: (token: string, opts?: SignalOpts) => request("/api/Dashboard/summary", { token, signal: opts?.signal }),

  // Users
  getUsers: (token: string, opts?: SignalOpts) => request("/api/Users", { token, signal: opts?.signal }),
  getUsersPaginated: (token: string, page: number, pageSize: number, search?: string, role?: string, status?: string, sortBy?: string, sortDir?: string, opts?: SignalOpts) => {
    const params = new URLSearchParams({
      page: page.toString(),
      pageSize: pageSize.toString(),
    });
    if (search) params.append("search", search);
    if (role) params.append("role", role);
    if (status) params.append("status", status);
    if (sortBy) params.append("sortBy", sortBy);
    if (sortDir) params.append("sortDir", sortDir);
    return request(`/api/Users?${params.toString()}`, { token, signal: opts?.signal });
  },
  getRoles: (token: string, opts?: SignalOpts) => request("/api/Users/roles", { token, signal: opts?.signal }),
  createUser: (token: string, data: any) =>
    request("/api/Users", {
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
  deleteUser: (token: string, id: number) =>
    request(`/api/Users/${id}`, { method: "DELETE", token }),

  // WhatsApp as Leads
  getWhatsAppPendingLeads: (token: string, opts?: SignalOpts) =>
    request("/api/whatsapp/pending-leads", { token, signal: opts?.signal }),
  completeWhatsAppConversation: (token: string, phone: string) =>
    request("/api/whatsapp/complete-conversation", {
      method: "POST",
      token,
      body: JSON.stringify({ phone }),
    }),

  // WhatsApp Chat
  getWhatsAppConversations: (token: string, opts?: SignalOpts) =>
    request("/api/whatsapp/conversations", { token, signal: opts?.signal }),
  getWhatsAppChat: (token: string, phone: string, opts?: SignalOpts) =>
    request(`/api/whatsapp/chat/${phone}`, { token, signal: opts?.signal }),
  sendWhatsAppMessage: (token: string, phone: string, message: string) =>
    request("/api/whatsapp/send", {
      method: "POST",
      token,
      body: JSON.stringify({ phone_Number: phone, message }),
    }),
  sendDocumentToLead: (token: string, leadId: number, type: string) =>
    request("/api/whatsapp/send/send-to-lead", {
      method: "POST",
      token,
      body: JSON.stringify({ leadId, type }),
    }),
  bulkSendTemplate: (
    token: string,
    leadIds: number[],
    templateName: string,
    params: Record<string, string>
  ) =>
    request("/api/whatsapp/send/bulk-template", {
      method: "POST",
      token,
      body: JSON.stringify({ leadIds, templateName, params }),
    }),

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
  rescheduleSiteVisit: (token: string, id: number, data: any) =>
    request(`/api/SiteVisits/${id}/reschedule`, {
      method: "PATCH",
      token,
      body: JSON.stringify(data),
    }),
  cancelSiteVisit: (token: string, id: number, data: any) =>
    request(`/api/SiteVisits/${id}/cancel`, {
      method: "PATCH",
      token,
      body: JSON.stringify(data),
    }),
  submitSiteVisitFeedback: (token: string, id: number, data: any) =>
    request(`/api/SiteVisits/${id}/feedback`, {
      method: "POST",
      token,
      body: JSON.stringify(data),
    }),
  getSiteVisitOutcome: (token: string, id: number) =>
    request(`/api/SiteVisits/${id}/outcome`, { token }),
  getSiteVisitsCalendar: (token: string, params?: Record<string, string>, opts?: SignalOpts) => {
    const qs = params ? "?" + new URLSearchParams(params).toString() : "";
    return request(`/api/SiteVisits/calendar${qs}`, { token, signal: opts?.signal });
  },
  getSiteVisitAvailability: (token: string, params: Record<string, string>) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/api/SiteVisits/availability?${qs}`, { token });
  },
  getSiteVisitIcsUrl: (id: number) => {
const BASE = import.meta.env.VITE_API_URL ?? "http://localhost:5080";

function handleUnauthorized() {
  localStorage.removeItem("token");
  window.dispatchEvent(new Event("auth:session-expired"));
}
    return `${BASE}/api/SiteVisits/${id}/ics`;
  },

  // Lead Drafts
  saveLeadDraft: (token: string, data: { draftId?: number; name: string; mobileNumber: string; currentStep: number; data: Record<string, any> }) =>
    request("/api/lead-drafts/save", {
      method: "POST",
      token,
      body: JSON.stringify(data),
    }),
  getLeadDrafts: (token: string, params?: { search?: string; page?: number; pageSize?: number }, opts?: SignalOpts) => {
    const p = new URLSearchParams();
    if (params?.search) p.append("search", params.search);
    if (params?.page) p.append("page", String(params.page));
    if (params?.pageSize) p.append("pageSize", String(params.pageSize));
    const qs = p.toString() ? `?${p.toString()}` : "";
    return request(`/api/lead-drafts${qs}`, { token, signal: opts?.signal });
  },
  getLeadDraft: (token: string, id: number) =>
    request(`/api/lead-drafts/${id}`, { token }),
  deleteLeadDraft: (token: string, id: number) =>
    request(`/api/lead-drafts/${id}`, { method: "DELETE", token }),

  // Notifications
  getNotifications: (token: string, userId: number) =>
    request(`/api/notifications/${userId}`, { token }),
  getUnreadCount: (token: string, userId: number) =>
    request(`/api/notifications/unread-count/${userId}`, { token }),
  markNotificationRead: (token: string, id: number) =>
    request(`/api/notifications/${id}/read`, { method: "PUT", token }),
  markAllNotificationsRead: (token: string, userId: number) =>
    request(`/api/notifications/read-all/${userId}`, { method: "PUT", token }),
  deleteNotification: (token: string, id: number) =>
    request(`/api/notifications/${id}`, { method: "DELETE", token }),

  // Inventory
  getInventoryUnits: (token: string) =>
    request("/api/inventory", { token }),
  updateInventoryUnitStatus: (token: string, slNo: number, status: string, buyerName?: string, buyerPhone?: string) =>
    request(`/api/inventory/${slNo}/status`, {
      method: "PATCH",
      token,
      body: JSON.stringify({ status, buyerName, buyerPhone }),
    }),

  // ── Bulk Lead Import ──
  downloadImportTemplate: () => {
    return `${BASE}/api/Leads/import/template`;
  },
  importLeadsPreview: async (token: string, file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    const res = await fetch(`${BASE}/api/Leads/import`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(text || `${res.status} ${res.statusText}`);
    }
    return res.json();
  },
  importLeadsConfirm: (token: string, decisions: any[]) =>
    request("/api/Leads/import/confirm", {
      method: "POST",
      token,
      body: JSON.stringify({ decisions }),
    }),
  getUnqualifiedLeads: (token: string, params?: { search?: string; page?: number; pageSize?: number }, opts?: SignalOpts) => {
    const p = new URLSearchParams();
    p.append("status", "Unqualified");
    if (params?.search) p.append("search", params.search);
    if (params?.page) p.append("page", String(params.page));
    if (params?.pageSize) p.append("pageSize", String(params.pageSize));
    return request(`/api/Leads?${p.toString()}`, { token, signal: opts?.signal });
  },
  qualifyLead: (token: string, leadId: number, data: any) =>
    request(`/api/Leads/${leadId}/qualify`, {
      method: "PATCH",
      token,
      body: JSON.stringify(data),
    }),
  updateLeadWizardData: (token: string, leadId: number, wizardData: Record<string, any>) =>
    request(`/api/Leads/${leadId}/wizard-data`, {
      method: "PATCH",
      token,
      body: JSON.stringify({ wizardData: JSON.stringify(wizardData) }),
    }),
};