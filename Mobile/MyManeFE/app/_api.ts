import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";

const TOKEN_KEY = "auth_token";
const USER_KEY = "auth_user";

export function getApiUrl(): string {
  const base = process.env.EXPO_PUBLIC_API_URL || 'http://192.168.29.27:5080';
  return base.replace(/\/+$/, "");
}

export interface ApiAuthResponse {
  token: string;
  userId: number;
  fullName: string;
  roleName: string;
}

export async function login(email: string, password: string): Promise<ApiAuthResponse> {
  const res = await fetch(`${getApiUrl()}/api/Auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) {
    const text = await res.text();
    const error: any = new Error(text || "Login failed");
    error.status = res.status;
    throw error;
  }
  return res.json();
}

export async function getSiteVisits(token: string): Promise<any[]> {
  const url = `${getApiUrl()}/api/SiteVisits`;
  console.log('[MyMane] GET', url);
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    const text = await res.text();
    console.error('[MyMane] GET /api/SiteVisits failed:', res.status, text);
    const error: any = new Error(`Failed to fetch visits (${res.status})`);
    error.status = res.status;
    throw error;
  }
  return res.json();
}

export async function uploadMedia(
  token: string,
  fileUri: string,
  propertyId: number,
  mediaType: number = 1,
): Promise<void> {
  const url = `${getApiUrl()}/api/media/upload`;
  console.log(`[MyMane Mobile Log] Starting uploadMedia call...`);
  console.log(`[MyMane Mobile Log] Upload URL: ${url}`);
  console.log(`[MyMane Mobile Log] File URI: ${fileUri}`);
  console.log(`[MyMane Mobile Log] PropertyId: ${propertyId}`);
  console.log(`[MyMane Mobile Log] MediaType: ${mediaType}`);

  let fileExists = false;
  try {
    const fileCheck = await fetch(fileUri);
    fileExists = fileCheck.ok;
    console.log(`[MyMane Mobile Log] Local file exists check: ${fileExists} (status: ${fileCheck.status})`);
  } catch (err: any) {
    console.log(`[MyMane Mobile Log] Local file exists check failed/error: ${err.message || err}`);
  }

  const formData = new FormData();
  formData.append("File", {
    uri: fileUri,
    type: "image/jpeg",
    name: `evidence_${Date.now()}.jpg`,
  } as any);
  formData.append("PropertyId", String(propertyId));
  formData.append("MediaType", String(mediaType));

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    });

    console.log(`[MyMane Mobile Log] HTTP Status Code: ${res.status}`);
    if (!res.ok) {
      const text = await res.text();
      console.error("[MyMane Mobile Log] POST /api/media/upload failed with body:", text);
      const error: any = new Error(`Failed to upload media (${res.status}): ${text}`);
      error.status = res.status;
      throw error;
    }
    console.log(`[MyMane Mobile Log] Upload successful!`);
  } catch (e: any) {
    console.error("[MyMane Mobile Log] Exception message:", e.message || e);
    throw e;
  }
}

export async function startVisit(token: string, id: number): Promise<void> {
  const res = await fetch(`${getApiUrl()}/api/SiteVisits/${id}/start`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    const error: any = new Error(`Failed to start visit (${res.status})`);
    error.status = res.status;
    throw error;
  }
}

export async function completeVisit(
  token: string,
  id: number,
  body: { remarks?: string; latitude?: number; longitude?: number },
): Promise<void> {
  const res = await fetch(`${getApiUrl()}/api/SiteVisits/${id}/complete`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const error: any = new Error(`Failed to complete visit (${res.status})`);
    error.status = res.status;
    throw error;
  }
}

export interface ApiActivityLog {
  id: number;
  type: string;
  message: string;
  createdAt: string;
  userId: number;
  siteVisitId: number | null;
  leadId: number | null;
  leadName: string | null;
  visitStatus: string | null;
  eventType: string;
}

export async function getActivityLogs(token: string, limit: number = 50): Promise<ApiActivityLog[]> {
  const url = `${getApiUrl()}/api/admin/activities?limit=${limit}`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    const error: any = new Error(`Failed to fetch activities (${res.status})`);
    error.status = res.status;
    throw error;
  }
  return res.json();
}

export async function activateEmployee(
  email: string,
  mobileNumber: string,
  password: string,
): Promise<{ message: string }> {
  const res = await fetch(`${getApiUrl()}/api/Auth/activate-employee`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, mobileNumber, password }),
  });
  if (!res.ok) {
    const text = await res.text();
    const error: any = new Error(text || "Activation failed");
    error.status = res.status;
    throw error;
  }
  return res.json();
}

export async function saveToken(token: string): Promise<void> {
  await SecureStore.setItemAsync(TOKEN_KEY, token);
}

export async function getToken(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(TOKEN_KEY);
  } catch {
    return null;
  }
}

export async function clearToken(): Promise<void> {
  await SecureStore.deleteItemAsync(TOKEN_KEY);
}

export async function saveUser(user: { userId: number; fullName: string; roleName: string }): Promise<void> {
  await AsyncStorage.setItem(USER_KEY, JSON.stringify(user));
}

export async function getUser(): Promise<{ userId: number; fullName: string; roleName: string } | null> {
  try {
    const raw = await AsyncStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export async function clearUser(): Promise<void> {
  await AsyncStorage.removeItem(USER_KEY);
}

export async function logout(): Promise<void> {
  await Promise.all([clearToken(), clearUser()]);
}
