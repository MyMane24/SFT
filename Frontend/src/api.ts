/// <reference types="vite/client" />
const BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:5080';

let token: string | null = null;

export function setToken(t: string | null) {
  token = t;
}

async function request(path: string, opts: RequestInit = {}) {
  const headers = new Headers(opts.headers as HeadersInit || undefined);
  headers.set('Accept', 'application/json');
  if (token) headers.set('Authorization', `Bearer ${token}`);
  const res = await fetch(`${BASE}${path}`, { ...opts, headers });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`${res.status} ${res.statusText}: ${text}`);
  }
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) return res.json();
  return res.text();
}

export async function login(mobile: string, password: string) {
  return request('/api/Auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mobileNumber: mobile, password })
  });
}

export async function getLeads() {
  return request('/api/Leads');
}

export async function getProperties() {
  return request('/api/Properties');
}
