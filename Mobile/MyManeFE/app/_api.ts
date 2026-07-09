import AsyncStorage from "@react-native-async-storage/async-storage";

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

export async function login(mobileNumber: string, password: string): Promise<ApiAuthResponse> {
  const res = await fetch(`${getApiUrl()}/api/Auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ mobileNumber, password }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || "Login failed");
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
    throw new Error(`Failed to fetch visits (${res.status})`);
  }
  return res.json();
}

export async function uploadMedia(
  token: string,
  fileUri: string,
  propertyId: number,
  mediaType: number = 0,
): Promise<void> {
  const url = `${getApiUrl()}/api/media/upload`;
  const formData = new FormData();
  formData.append("File", {
    uri: fileUri,
    type: "image/jpeg",
    name: `evidence_${Date.now()}.jpg`,
  } as any);
  formData.append("PropertyId", String(propertyId));
  formData.append("MediaType", String(mediaType));
  const res = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  });
  if (!res.ok) {
    const text = await res.text();
    console.error("[MyMane] POST /api/media/upload failed:", res.status, text);
    throw new Error(`Failed to upload media (${res.status})`);
  }
}

export async function startVisit(token: string, id: number): Promise<void> {
  const res = await fetch(`${getApiUrl()}/api/SiteVisits/${id}/start`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error(`Failed to start visit (${res.status})`);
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
  if (!res.ok) throw new Error(`Failed to complete visit (${res.status})`);
}

export async function saveToken(token: string): Promise<void> {
  await AsyncStorage.setItem(TOKEN_KEY, token);
}

export async function getToken(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export async function clearToken(): Promise<void> {
  await AsyncStorage.removeItem(TOKEN_KEY);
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
