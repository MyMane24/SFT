const BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:5080';

interface FetchOptions extends RequestInit {
  token?: string;
}

async function request<T = any>(
  path: string,
  opts: FetchOptions = {}
): Promise<T> {
  const { token, ...fetchOpts } = opts;

  const headers = new Headers(fetchOpts.headers as HeadersInit || {});
  headers.set('Accept', 'application/json');
  headers.set('Content-Type', 'application/json');

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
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

  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    return res.json();
  }
  return res.text() as Promise<T>;
}

export const apiService = {
  login: (mobile: string, password: string) =>
    request('/api/Auth/login', {
      method: 'POST',
      body: JSON.stringify({ mobileNumber: mobile, password }),
    }),

  // Leads
  getLeads: (token: string, params?: Record<string, string>) => {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    return request(`/api/Leads${qs}`, { token });
  },
  getLead: (token: string, id: number) =>
    request(`/api/Leads/${id}`, { token }),
  createLead: (token: string, data: any) =>
    request('/api/Leads', { method: 'POST', token, body: JSON.stringify(data) }),
  updateLeadStatus: (token: string, id: number, status: number) =>
    request(`/api/Leads/${id}/status`, { method: 'PATCH', token, body: JSON.stringify({ status }) }),
  assignLead: (token: string, id: number, assignedToUserId: number | null) =>
    request(`/api/Leads/${id}/assign`, { method: 'PATCH', token, body: JSON.stringify({ assignedToUserId }) }),
  setLeadFollowUp: (token: string, id: number, followUpDate: string | null) =>
    request(`/api/Leads/${id}/follow-up`, { method: 'PATCH', token, body: JSON.stringify({ followUpDate }) }),

  // Properties
  getProperties: (token: string, params?: Record<string, string>) => {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    return request(`/api/Properties${qs}`, { token });
  },
  getProperty: (token: string, id: number) =>
    request(`/api/Properties/${id}`, { token }),
  createProperty: (token: string, data: any) =>
    request('/api/Properties', { method: 'POST', token, body: JSON.stringify(data) }),
  verifyProperty: (token: string, id: number) =>
    request(`/api/Properties/${id}/verify`, { method: 'PATCH', token }),
  publishProperty: (token: string, id: number) =>
    request(`/api/Properties/${id}/publish`, { method: 'PATCH', token }),

  // Site Visits
  getSiteVisits: (token: string, params?: Record<string, string>) => {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    return request(`/api/SiteVisits${qs}`, { token });
  },
  createSiteVisit: (token: string, data: any) =>
    request('/api/SiteVisits', { method: 'POST', token, body: JSON.stringify(data) }),
  startSiteVisit: (token: string, id: number) =>
    request(`/api/SiteVisits/${id}/start`, { method: 'PATCH', token }),
  completeSiteVisit: (token: string, id: number, data: any) =>
    request(`/api/SiteVisits/${id}/complete`, { method: 'PATCH', token, body: JSON.stringify(data) }),

  // Payments
  getPayments: (token: string) =>
    request('/api/Payments', { token }),
  getPayment: (token: string, id: number) =>
    request(`/api/Payments/${id}`, { token }),
  createPayment: (token: string, data: any) =>
    request('/api/Payments', { method: 'POST', token, body: JSON.stringify(data) }),
  generatePaymentLink: (token: string, data: any) =>
    request('/api/Payments/generate-link', { method: 'POST', token, body: JSON.stringify(data) }),

  // Dashboard
  getDashboard: (token: string) =>
    request('/api/Dashboard/summary', { token }),

  // Users
  getUsers: (token: string) =>
    request('/api/Users', { token }),
  getRoles: (token: string) =>
    request('/api/Users/roles', { token }),
  createUser: (token: string, data: any) =>
    request('/api/Users', { method: 'POST', token, body: JSON.stringify(data) }),
  assignUserRole: (token: string, id: number, roleName: string) =>
    request(`/api/Users/${id}/assign-role`, { method: 'PATCH', token, body: JSON.stringify({ userId: id, roleName }) }),
  toggleUserStatus: (token: string, id: number) =>
    request(`/api/Users/${id}/toggle-status`, { method: 'PATCH', token }),
};