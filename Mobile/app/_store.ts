import AsyncStorage from "@react-native-async-storage/async-storage";
import { getToken, getSiteVisits, startVisit as apiStartVisit, completeVisit, logout as apiLogout, getActivityLogs, uploadMedia } from "./_api";
import type { ApiActivityLog } from "./_api";

/* ───────── TYPES ───────── */

export type VisitStatus =
  | "Pending Confirmation"
  | "Confirmed"
  | "In Progress"
  | "Completed"
  | "Cancelled";

export type LeadPriority = "HOT" | "WARM";
export type VisitTab = "today" | "upcoming" | "completed";
export type ReconfStatus = "Done" | "Due";
export type ClientReaction = "Interested" | "Not Interested" | "Maybe";
export type ReadyToProceed = "Yes" | "No" | "Undecided";
export type OverallInterest = "High" | "Medium" | "Low" | "Not Interested";

export interface Visit {
  id: string;
  tab: VisitTab;
  date: string;
  time: string;
  scheduledAt?: string;
  clientId: string;
  client: string;
  locality: string;
  leadPriority: LeadPriority;
  properties: number;
  status: VisitStatus;
  reconfirmation: ReconfStatus;
  assignedBy: string;
  fieldAssociateName?: string;
  outcome?: string;
  reportStatus?: string;
  completedAt?: string;
}

export interface ClientDetail {
  name: string;
  phone: string;
  locality: string;
  meetingPoint: string;
  requirements: string;
}

export interface PropertyBrief {
  name: string;
  type: string;
  price: string;
  location: string;
  priority?: string;
}

export interface PropertyInfo extends PropertyBrief {
  numericId?: number;
  size?: string;
  bedrooms?: number;
  floor?: string;
}

export interface PropertyFeedback {
  propertyName: string;
  reaction: ClientReaction | null;
  positiveFeedback: string;
  objections: string;
  readyToProceed: ReadyToProceed | null;
}

export interface OutcomeReport {
  overallInterest: OverallInterest | null;
  topChoice: string;
  specificRequirements: string;
  summary: string;
}

export interface VisitEvidence {
  id: string;
  visitId: string;
  propertyId?: string;
  type: "arrival" | "property";
  localUri: string;
  capturedAt: string;
  latitude?: number;
  longitude?: number;
  accuracy?: number;
  syncStatus: "pending" | "synced";
}

export interface VisitWorkflow {
  reconfirmed: boolean;
  propertyIndex: number;
  propertyFeedbacks: PropertyFeedback[];
  outcome: OutcomeReport | null;
  completedAt: string | null;
  submittedAt: string | null;
  syncedAt: string | null;
  arrived: boolean;
  arrivedAt: string | null;
  arrivalLatitude?: number;
  arrivalLongitude?: number;
  arrivalAccuracy?: number;
}

export type ActivityType =
  | "reconfirmed"
  | "visit_started"
  | "walkthrough"
  | "feedback_saved"
  | "outcome_submitted"
  | "visit_completed"
  | "crm_synced"
  | "arrival_verified";

export interface Activity {
  id: string;
  type: ActivityType;
  visitId: string;
  client: string;
  timestamp: string;
  description: string;
  date: "today" | "week";
  sortKey: number;
  dedupKey: string;
}

/* ───────── MASTER DATA ───────── */

export const ALL_VISITS: Visit[] = [];

export const CLIENT_DETAILS: Record<string, ClientDetail> = {};

export const VISIT_PROPERTIES: Record<string, PropertyInfo[]> = {};

export const VISIT_BRIEF_PROPERTIES: Record<string, PropertyBrief[]> = {};

/* ───────── SCHEMA / STORE STATE ───────── */

const STORAGE_KEY = "mymane_field_crm_state";
const CURRENT_SCHEMA = 2;



interface StoreState {
  schemaVersion: number;
  visitStatuses: Record<string, VisitStatus>;
  visitWorkflows: Record<string, VisitWorkflow>;
  activities: Activity[];
  reconfirmationOverrides: Record<string, boolean>;
  evidence: Record<string, VisitEvidence[]>;
}

let state: StoreState = {
  schemaVersion: CURRENT_SCHEMA,
  visitStatuses: {},
  visitWorkflows: {},
  activities: [],
  reconfirmationOverrides: {},
  evidence: {},
};

let loaded = false;
let listeners: (() => void)[] = [];
let _idCounter = 0;

let _isInitialized = false;
let _apiDataLoading = false;
let _apiDataError: string | null = null;

function uuid(): string {
  const hex = "0123456789ABCDEF";
  let s = "";
  for (let i = 0; i < 36; i++) {
    if (i === 8 || i === 13 || i === 18 || i === 23) { s += "-"; continue; }
    if (i === 14) { s += "4"; continue; }
    if (i === 19) { s += hex[(Math.random() * 4 | 0) + 8]; continue; }
    s += hex[Math.random() * 16 | 0];
  }
  return s;
}

function generateId(): string {
  return `ACT-${uuid()}`;
}

function dedupKeyFor(type: ActivityType, visitId: string, propertyName?: string): string {
  if ((type === "walkthrough" || type === "feedback_saved") && propertyName) {
    return `${visitId}|${type}|${propertyName}`;
  }
  return `${visitId}|${type}`;
}

function notify() {
  for (const fn of listeners) fn();
}

export function subscribe(fn: () => void) {
  listeners.push(fn);
  return () => {
    listeners = listeners.filter((f) => f !== fn);
  };
}

async function load() {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      state = { ...state, ...parsed };
      if (!state.schemaVersion || state.schemaVersion < CURRENT_SCHEMA) {
        runMigration();
        state.schemaVersion = CURRENT_SCHEMA;
        await persist();
      }
    }
  } catch {
    // ignore
  }
  loaded = true;
  notify();
}

function sanitizeActivityIds() {
  const seen = new Set<string>();
  for (let i = 0; i < state.activities.length; i++) {
    if (seen.has(state.activities[i].id)) {
      state.activities[i].id = generateId();
    }
    seen.add(state.activities[i].id);
  }
}

function runMigration() {
  const seenDedup = new Map<string, number>();
  const toRemove: number[] = [];

  for (let i = 0; i < state.activities.length; i++) {
    const a = state.activities[i];

    if (!a.dedupKey) {
      let propName: string | undefined;
      const propMatch = a.description.match(/— (.+)$/);
      if ((a.type === "walkthrough" || a.type === "feedback_saved") && propMatch) {
        propName = propMatch[1];
      }
      a.dedupKey = dedupKeyFor(a.type, a.visitId, propName);
    }

    if (!a.sortKey) {
      a.sortKey = Date.now() - i * 1000;
    }
    if (!a.date || (a.date !== "today" && a.date !== "week")) {
      a.date = "today";
    }

    a.id = generateId();

    const existing = seenDedup.get(a.dedupKey);
    if (existing !== undefined) {
      if (a.sortKey > state.activities[existing].sortKey) {
        toRemove.push(existing);
        seenDedup.set(a.dedupKey, i);
      } else {
        toRemove.push(i);
      }
    } else {
      seenDedup.set(a.dedupKey, i);
    }
  }

  for (let i = toRemove.length - 1; i >= 0; i--) {
    state.activities.splice(toRemove[i], 1);
  }
}

async function persist() {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch { /* ignore */ }
}

export async function clearUserActivities() {
  state.activities = [];
  state.visitStatuses = {};
  state.visitWorkflows = {};
  state.reconfirmationOverrides = {};
  state.evidence = {};
  _apiActivities = [];
  try {
    await AsyncStorage.removeItem(STORAGE_KEY);
  } catch { /* ignore */ }
  notify();
}

const initPromise = (async () => {
  await load();
  const token = await getToken();
  if (token) {
    await loadApiVisits(token);
  }
  _isInitialized = true;
  notify();
})();

export function isStoreLoaded() {
  return loaded;
}

export function ensureLoaded() {
  return initPromise;
}

/* ───────── API DATA LOADING ───────── */

let _realVisits: Visit[] = [];
let _realClientDetails: Record<string, ClientDetail> = {};
let _realProperties: Record<string, PropertyInfo[]> = {};
let _realBriefProperties: Record<string, PropertyBrief[]> = {};

let _apiActivities: ApiActivityLog[] = [];
let _apiActivitiesLoading = false;

export async function fetchActivities(token: string) {
  _apiActivitiesLoading = true;
  notify();
  try {
    _apiActivities = await getActivityLogs(token);
  } catch {
    _apiActivities = [];
  }
  _apiActivitiesLoading = false;
  notify();
}

export async function refreshActivities() {
  const token = await getToken();
  if (token) {
    await fetchActivities(token);
  }
}

export function formatTimeHHmm(d: Date): string {
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function parseScheduledAt(iso: string): Date {
  if (/[Z+-]/.test(iso)) return new Date(iso);
  return new Date(iso + "+05:30");
}

function formatVisitTime(iso: string): string {
  return formatTimeHHmm(parseScheduledAt(iso));
}

function formatVisitDate(iso: string): string {
  const d = parseScheduledAt(iso);
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const tomorrowStart = new Date(todayStart.getTime() + 86_400_000);
  if (d >= todayStart && d < tomorrowStart) return "Today";
  if (d >= tomorrowStart && d < new Date(tomorrowStart.getTime() + 86_400_000)) return "Tomorrow";
  return d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
}

function computeTabForApiVisit(apiVisit: any): VisitTab {
  const status = apiVisit.status;
  if (status === 4 || status === 5) return "completed";
  const sched = parseScheduledAt(apiVisit.scheduledAt);
  const now = new Date();
  const todayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
  if (sched <= todayEnd) return "today";
  return "upcoming";
}

function mapApiStatus(status: number): VisitStatus {
  switch (status) {
    case 1: return "Pending Confirmation";
    case 2: return "Confirmed";
    case 3: return "In Progress";
    case 4: return "Completed";
    case 5: return "Cancelled";
    default: return "Pending Confirmation";
  }
}

function makeApiVisitId(apiId: number): string {
  return `API-${apiId}`;
}

function makeApiClientId(leadId: number): string {
  return `CLI-API-${leadId}`;
}

function mapApiVisitToVisit(apiVisit: any): Visit | null {
  const lead = apiVisit.lead;
  if (!lead) return null;
  const props = apiVisit.siteVisitProperties || [];
  const firstProp = props[0]?.property;
  const status = mapApiStatus(apiVisit.status);
  const tab = computeTabForApiVisit(apiVisit);
  const locality = firstProp?.locality || lead.city || "";
  const quality = lead.quality;
  const priority: LeadPriority = quality === 3 ? "HOT" : "WARM";
  const id = makeApiVisitId(apiVisit.id);
  return {
    id,
    tab,
    scheduledAt: apiVisit.scheduledAt,
    date: formatVisitDate(apiVisit.scheduledAt),
    time: formatVisitTime(apiVisit.scheduledAt),
    clientId: makeApiClientId(lead.id),
    client: lead.name || "Unknown",
    locality,
    leadPriority: priority,
    properties: props.length,
    status,
    reconfirmation: "Done" as ReconfStatus,
    assignedBy: apiVisit.assignedBy?.fullName || "Field Ops",
    fieldAssociateName: apiVisit.fieldAssociate?.fullName || undefined,
    completedAt: apiVisit.completedAt || undefined,
  };
}

function mapApiVisitToClientDetail(apiVisit: any): ClientDetail | null {
  const lead = apiVisit.lead;
  if (!lead) return null;
  const props = apiVisit.siteVisitProperties || [];
  const firstProp = props[0]?.property;
  return {
    name: lead.name || "Unknown",
    phone: lead.mobileNumber ? `+91 ${lead.mobileNumber}` : "",
    locality: firstProp?.locality || lead.city || "",
    meetingPoint: apiVisit.meetingPoint || "",
    requirements: apiVisit.remarks || "",
  };
}

function mapApiVisitToPropertyInfo(apiVisit: any): PropertyInfo[] {
  const props = apiVisit.siteVisitProperties || [];
  return props.map((svp: any, idx: number) => {
    const p = svp.property || {};
    return {
      name: p.propertyCode || `Property #${p.id}`,
      numericId: p.id ?? undefined,
      type: p.type || "",
      price: p.price ? `₹${Number(p.price).toLocaleString("en-IN")}` : "",
      location: p.locality || "",
      priority: idx === 0 ? "Recommended" as const : undefined,
      size: p.areaSqFt ? `${p.areaSqFt} sqft` : undefined,
      bedrooms: p.bedrooms ?? undefined,
      floor: undefined,
    };
  });
}

function mapApiVisitToBriefProperties(apiVisit: any): PropertyBrief[] {
  const props = apiVisit.siteVisitProperties || [];
  return props.map((svp: any, idx: number) => {
    const p = svp.property || {};
    return {
      name: p.propertyCode || `Property #${p.id}`,
      type: p.type || "",
      price: p.price ? `₹${Number(p.price).toLocaleString("en-IN")}` : "",
      location: p.locality || "",
      priority: idx === 0 ? "Recommended" as const : undefined,
    };
  });
}

export async function loadApiVisits(token: string) {
  _apiDataLoading = true;
  _apiDataError = null;
  notify();
  try {
    const data = await getSiteVisits(token);
    const visits: Visit[] = [];
    const details: Record<string, ClientDetail> = {};
    const props: Record<string, PropertyInfo[]> = {};
    const briefProps: Record<string, PropertyBrief[]> = {};
    for (const apiVisit of data) {
      const visit = mapApiVisitToVisit(apiVisit);
      if (!visit) continue;
      visits.push(visit);
      const detail = mapApiVisitToClientDetail(apiVisit);
      if (detail) details[visit.id] = detail;
      const propInfo = mapApiVisitToPropertyInfo(apiVisit);
      if (propInfo.length > 0) props[visit.id] = propInfo;
      const brief = mapApiVisitToBriefProperties(apiVisit);
      if (brief.length > 0) briefProps[visit.id] = brief;
    }
    _realVisits = visits;
    _realClientDetails = details;
    _realProperties = props;
    _realBriefProperties = briefProps;
    ALL_VISITS.length = 0;
    ALL_VISITS.push(...visits);
    for (const k of Object.keys(CLIENT_DETAILS)) delete CLIENT_DETAILS[k];
    for (const k of Object.keys(VISIT_PROPERTIES)) delete VISIT_PROPERTIES[k];
    for (const k of Object.keys(VISIT_BRIEF_PROPERTIES)) delete VISIT_BRIEF_PROPERTIES[k];
    Object.assign(CLIENT_DETAILS, details);
    Object.assign(VISIT_PROPERTIES, props);
    Object.assign(VISIT_BRIEF_PROPERTIES, briefProps);
    _apiDataLoading = false;
    notify();
  } catch (e: any) {
    const msg = e.message || "";
    _apiDataLoading = false;
    if (msg.includes("401") || msg.includes("Unauthorized")) {
      ALL_VISITS.length = 0;
      for (const k of Object.keys(CLIENT_DETAILS)) delete CLIENT_DETAILS[k];
      for (const k of Object.keys(VISIT_PROPERTIES)) delete VISIT_PROPERTIES[k];
      for (const k of Object.keys(VISIT_BRIEF_PROPERTIES)) delete VISIT_BRIEF_PROPERTIES[k];
      _apiDataError = "Session expired. Please login again.";
      await apiLogout();
    } else {
      _apiDataError = msg || "Failed to load visits";
    }
    notify();
  }
}

export async function syncOutcomeToBackend(visitId: string): Promise<void> {
  const token = await getToken();
  if (!token) {
    console.log(`[MyMane Mobile Log] syncOutcomeToBackend aborted: No token found.`);
    return;
  }
  const numericId = parseInt(visitId.replace("API-", ""), 10);
  if (isNaN(numericId)) {
    console.log(`[MyMane Mobile Log] syncOutcomeToBackend aborted: Invalid visitId "${visitId}".`);
    return;
  }

  console.log(`[MyMane Mobile Log] syncOutcomeToBackend starting for visitId: ${visitId} (numeric: ${numericId})`);

  const w = getVisitWorkflow(visitId);
  const outcome = w.outcome;
  const feedbacks = w.propertyFeedbacks;
  const parts: string[] = [];
  if (outcome) {
    parts.push(`Interest: ${outcome.overallInterest || "?"}`);
    if (outcome.topChoice) parts.push(`Top: ${outcome.topChoice}`);
    if (outcome.specificRequirements) parts.push(`Req: ${outcome.specificRequirements}`);
    if (outcome.summary) parts.push(`Summary: ${outcome.summary}`);
  }
  for (const fb of feedbacks) {
    parts.push(`${fb.propertyName}: ${fb.reaction || "?"} Likes="${fb.positiveFeedback || "-"}" Concerns="${fb.objections || "-"}" Proceed=${fb.readyToProceed || "?"}`);
  }
  const remarks = parts.join("\n");
  
  console.log(`[MyMane Mobile Log] Calling completeVisit with remarks length: ${remarks.length}`);
  await completeVisit(token, numericId, { remarks });
  console.log(`[MyMane Mobile Log] completeVisit call succeeded.`);

  const evidenceList = getVisitEvidence(visitId);
  const properties = VISIT_PROPERTIES[visitId] || [];
  console.log(`[MyMane Mobile Log] Found ${evidenceList.length} evidence items, ${properties.length} properties for upload.`);

  for (const ev of evidenceList) {
    if (ev.syncStatus === "synced") {
      console.log(`[MyMane Mobile Log] Skipping already-synced evidence ${ev.id}`);
      continue;
    }
    if (ev.type !== "property" || !ev.propertyId) {
      console.log(`[MyMane Mobile Log] Skipping non-property or no-propertyId evidence ${ev.id} (type: ${ev.type})`);
      continue;
    }

    const matchedProperty = properties.find((p) => p.name === ev.propertyId);
    const propNumericId = matchedProperty?.numericId;
    if (!propNumericId) {
      console.log(`[MyMane Mobile Log] No numericId found for evidence ${ev.id} property "${ev.propertyId}". Skipping.`);
      continue;
    }

    console.log(`[MyMane Mobile Log] Uploading evidence ${ev.id}: property="${ev.propertyId}", numericId=${propNumericId}, uri=${ev.localUri}`);
    try {
      await uploadMedia(token, ev.localUri, propNumericId, 1);
      ev.syncStatus = "synced";
      console.log(`[MyMane Mobile Log] Upload succeeded for evidence ${ev.id}`);
    } catch (uploadErr: any) {
      console.error(`[MyMane Mobile Log] Upload FAILED for evidence ${ev.id}: ${uploadErr.message || uploadErr}`);
    }
  }

  refreshActivities();
  persist();
  notify();
}

export function isInitialized(): boolean {
  return _isInitialized;
}

export function isLoading(): boolean {
  return !_isInitialized || _apiDataLoading;
}

export function getApiError(): string | null {
  return _apiDataError;
}

/* ───────── CANONICAL VISIT STATUS (single source of truth) ───────── */

export function getEffectiveStatus(id: string): VisitStatus {
  return state.visitStatuses[id] || ALL_VISITS.find((v) => v.id === id)?.status || "Pending Confirmation";
}

function setOverrideStatus(id: string, status: VisitStatus) {
  state.visitStatuses[id] = status;
  persist();
  notify();
}

/* ───────── RECONFIRMATION ───────── */

export function isReconfirmed(id: string): boolean {
  if (id in state.reconfirmationOverrides) return state.reconfirmationOverrides[id];
  return ALL_VISITS.find((v) => v.id === id)?.reconfirmation === "Done";
}

export function setReconfirmed(id: string, val: boolean) {
  state.reconfirmationOverrides[id] = val;
  if (val) setOverrideStatus(id, "Confirmed");
  persist();
  notify();
}

/* ───────── WORKFLOW ───────── */

export function getVisitWorkflow(id: string): VisitWorkflow {
  if (!state.visitWorkflows[id]) {
    state.visitWorkflows[id] = {
      reconfirmed: false,
      propertyIndex: 0,
      propertyFeedbacks: [],
      outcome: null,
      completedAt: null,
      submittedAt: null,
      syncedAt: null,
      arrived: false,
      arrivedAt: null,
    };
  }
  return state.visitWorkflows[id];
}

export function setPropertyIndex(id: string, idx: number) {
  getVisitWorkflow(id).propertyIndex = idx;
  persist();
}

export function savePropertyFeedback(id: string, fb: PropertyFeedback) {
  const w = getVisitWorkflow(id);
  const existing = w.propertyFeedbacks.findIndex((p) => p.propertyName === fb.propertyName);
  if (existing >= 0) {
    w.propertyFeedbacks[existing] = fb;
  } else {
    w.propertyFeedbacks.push(fb);
  }
  persist();
  notify();
}

/* ───────── ARRIVAL VERIFICATION ───────── */

export function setArrivalStatus(
  id: string,
  arrived: boolean,
  arrivedAt: string,
  lat?: number,
  lng?: number,
  accuracy?: number,
) {
  const w = getVisitWorkflow(id);
  w.arrived = arrived;
  w.arrivedAt = arrivedAt;
  if (lat !== undefined) w.arrivalLatitude = lat;
  if (lng !== undefined) w.arrivalLongitude = lng;
  if (accuracy !== undefined) w.arrivalAccuracy = accuracy;
  persist();
  notify();
}

export function isArrived(id: string): boolean {
  return getVisitWorkflow(id).arrived;
}

/* ───────── EVIDENCE ───────── */

export function getVisitEvidence(visitId: string): VisitEvidence[] {
  return state.evidence[visitId] || [];
}

export function getPropertyEvidence(visitId: string, propertyId?: string): VisitEvidence[] {
  const all = state.evidence[visitId] || [];
  if (!propertyId) return all.filter((e) => e.type === "arrival");
  return all.filter((e) => e.propertyId === propertyId && e.type === "property");
}

let _evidenceCounter = 0;
export function addVisitEvidence(ev: Omit<VisitEvidence, "id">): VisitEvidence {
  const entry: VisitEvidence = {
    ...ev,
    id: `EVD-${Date.now().toString(36).toUpperCase()}-${(++_evidenceCounter).toString(36).toUpperCase()}`,
  };
  if (!state.evidence[ev.visitId]) state.evidence[ev.visitId] = [];
  state.evidence[ev.visitId].push(entry);
  persist();
  notify();
  return entry;
}

export function removeVisitEvidence(evidenceId: string) {
  for (const visitId of Object.keys(state.evidence)) {
    const idx = state.evidence[visitId].findIndex((e) => e.id === evidenceId);
    if (idx >= 0) {
      state.evidence[visitId].splice(idx, 1);
      persist();
      notify();
      return;
    }
  }
}

export function getUnsynchronizedEvidenceCount(): number {
  let count = 0;
  for (const visitId of Object.keys(state.evidence)) {
    for (const ev of state.evidence[visitId]) {
      if (ev.syncStatus === "pending") count++;
    }
  }
  return count;
}

/* ───────── ACTIVITIES (idempotent, deduped by dedupKey) ───────── */

export function addActivity(type: ActivityType, visitId: string, description: string, propertyName?: string) {
  const dk = dedupKeyFor(type, visitId, propertyName);
  const exists = state.activities.some((a) => a.dedupKey === dk);
  if (exists) return;

  const visit = ALL_VISITS.find((v) => v.id === visitId);
  const now = new Date();
  const hh = now.getHours().toString().padStart(2, "0");
  const mm = now.getMinutes().toString().padStart(2, "0");

  state.activities.unshift({
    id: generateId(),
    type,
    visitId,
    client: visit?.client || "Unknown",
    timestamp: `${hh}:${mm}`,
    description,
    date: "today",
    sortKey: now.getTime(),
    dedupKey: dk,
  });

  sanitizeActivityIds();
  persist();
  notify();
}

/* ───────── LIFECYCLE EVENTS (idempotent wrappers) ───────── */

export function addWalkthroughActivity(id: string, propertyName: string) {
  addActivity("walkthrough", id, `Property walkthrough completed — ${propertyName}`, propertyName);
}

export function addFeedbackActivity(id: string, propertyName: string) {
  addActivity("feedback_saved", id, `Client feedback saved — ${propertyName}`, propertyName);
}

export function addArrivalActivity(id: string) {
  addActivity("arrival_verified", id, `Arrived at location — ${CLIENT_DETAILS[id]?.meetingPoint || "meeting point"}`);
}

/* ───────── START VISIT (once per lifecycle) ───────── */

export function startVisit(id: string) {
  const current = getEffectiveStatus(id);
  if (current === "In Progress" || current === "Completed") return;
  setOverrideStatus(id, "In Progress");

  getToken().then(token => {
    if (!token) return;
    const numericId = parseInt(id.replace("API-", ""), 10);
    if (isNaN(numericId)) return;
    apiStartVisit(token, numericId)
      .then(() => refreshActivities())
      .catch(err => {
        console.log(`[MyMane] Failed to sync startVisit: ${err.message}`);
      });
  });
}

/* ───────── OUTCOME / COMPLETION (once per visit, idempotent) ───────── */

export function setOutcome(id: string, outcome: OutcomeReport) {
  const w = getVisitWorkflow(id);
  if (w.outcome !== null || w.completedAt !== null) return;

  w.outcome = outcome;
  const now = new Date();
  const time = formatTimeHHmm(now);
  const dateStr = now.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  w.completedAt = time;
  w.submittedAt = `${dateStr}, ${time}`;
  w.syncedAt = `${dateStr}, ${time}`;

  setOverrideStatus(id, "Completed");

  addActivity("outcome_submitted", id, `Outcome report submitted for ${id}`);
  addActivity("visit_completed", id, `Visit completed — ${outcome.overallInterest || "No"} interest`);
  addActivity("crm_synced", id, "Outcome report synced to CRM");

  persist();
  notify();
}

export function getOutcomeReport(id: string): OutcomeReport | null {
  return getVisitWorkflow(id).outcome;
}

export function isReportSubmitted(id: string): boolean {
  const w = getVisitWorkflow(id);
  return w.outcome !== null || w.completedAt !== null;
}

/* ───────── GETTERS ───────── */

/* ───────── DAY CYCLE / COMPUTED TAB ───────── */

export function getComputedTab(visit: Visit): VisitTab {
  const status = getEffectiveStatus(visit.id);
  if (status === "Completed" || status === "Cancelled") return "completed";

  if (!visit.scheduledAt) return visit.tab;

  const sched = parseScheduledAt(visit.scheduledAt);
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const tomorrowStart = new Date(todayStart.getTime() + 86_400_000);

  if (sched >= todayStart && sched < tomorrowStart) return "today";
  if (sched >= tomorrowStart) return "upcoming";

  return "today";
}

/* ───────── GETTERS ───────── */

export function getAllVisits(): Visit[] {
  return ALL_VISITS;
}

export function getUniqueFieldAssociates(): { name: string; count: number }[] {
  const map = new Map<string, number>();
  for (const v of ALL_VISITS) {
    const name = v.fieldAssociateName;
    if (name) map.set(name, (map.get(name) || 0) + 1);
  }
  return Array.from(map.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function getTodayVisits(): Visit[] {
  return ALL_VISITS.filter((v) => getComputedTab(v) === "today");
}

export function getTodayStats() {
  const today = ALL_VISITS.filter((v) => getComputedTab(v) === "today");
  const withStatus = today.map((v) => ({ ...v, status: getEffectiveStatus(v.id) }));
  return {
    todayVisits: today.length,
    active: withStatus.filter((v) => v.status === "In Progress").length,
    totalCompleted: ALL_VISITS.filter((v) => getEffectiveStatus(v.id) === "Completed").length,
  };
}

export function getNextVisit() {
  const today = ALL_VISITS.filter((v) => getComputedTab(v) === "today");
  const actionable = today.filter((v) => {
    const s = getEffectiveStatus(v.id);
    return s !== "Completed" && s !== "Cancelled";
  });
  if (actionable.length > 0) return actionable[0];
  const upcoming = ALL_VISITS.filter((v) => getComputedTab(v) === "upcoming");
  const actionableUpcoming = upcoming.filter((v) => {
    const s = getEffectiveStatus(v.id);
    return s !== "Completed" && s !== "Cancelled";
  });
  return actionableUpcoming[0] || null;
}

export function getProfileStats() {
  const todayVisits = ALL_VISITS.filter((v) => getComputedTab(v) === "today");
  const todayWithStatus = todayVisits.map((v) => ({ ...v, status: getEffectiveStatus(v.id) }));
  const todayCompleted = todayWithStatus.filter((v) => v.status === "Completed").length;
  const todayCount = todayVisits.length;

  const pendingReports = ALL_VISITS.filter((v) => {
    const w = state.visitWorkflows[v.id];
    return w && w.propertyFeedbacks.length > 0 && !w.completedAt;
  }).length;

  const overdueReconfs = ALL_VISITS.filter((v) => {
    return getEffectiveStatus(v.id) === "Pending Confirmation" && !isReconfirmed(v.id);
  }).length;

  const unsyncedCount = getUnsynchronizedEvidenceCount();

  let interestedCount = 0;
  let fedbackProperties = 0;
  for (const vId of Object.keys(state.visitWorkflows)) {
    const w = state.visitWorkflows[vId];
    if (w.propertyFeedbacks) {
      for (const fb of w.propertyFeedbacks) {
        fedbackProperties++;
        if (fb.reaction === "Interested") interestedCount++;
      }
    }
  }

  return {
    todayAssigned: todayCount,
    todayCompleted,
    visitProgress: todayCount > 0 ? `${todayCompleted}/${todayCount}` : "0/0",
    interestedProperties: interestedCount,
    totalFeedbackProperties: fedbackProperties,
    pendingReports,
    overdueReconfs,
    unsyncedEvidence: unsyncedCount,
  };
}

/* ───────── DEDUP (extra safety net on every read) ───────── */

function deduplicateActivities() {
  const best = new Map<string, number>();
  for (let i = 0; i < state.activities.length; i++) {
    const dk = state.activities[i].dedupKey;
    const existing = best.get(dk);
    if (existing === undefined || state.activities[i].sortKey > state.activities[existing].sortKey) {
      best.set(dk, i);
    }
  }
  const keep = new Set(best.values());
  if (keep.size < state.activities.length) {
    state.activities = state.activities.filter((_, i) => keep.has(i));
    persist();
  }
}

function mapApiLogToActivity(log: ApiActivityLog): Activity | null {
  if (!log.siteVisitId || !log.leadId) return null;
  const visitId = makeApiVisitId(log.siteVisitId);
  let type: ActivityType;
  switch (log.eventType) {
    case "visit_started": type = "visit_started"; break;
    case "visit_completed": type = "visit_completed"; break;
    default: type = "outcome_submitted";
  }
  const ts = new Date(log.createdAt);
  const now = new Date();
  const isToday = ts.toDateString() === now.toDateString();
  const weekAgo = new Date(now.getTime() - 7 * 86400000);
  const date = isToday ? "today" : (ts >= weekAgo ? "week" : "today");
  return {
    id: `API-ACT-${log.id}`,
    type,
    visitId,
    client: log.leadName || "",
    timestamp: formatTimeHHmm(ts),
    description: log.message,
    date,
    sortKey: ts.getTime(),
    dedupKey: `${visitId}|${type}`,
  };
}

function mergeActivities(primary: Activity[], secondary: Activity[]): Activity[] {
  const seen = new Set<string>();
  for (const a of primary) {
    if (a.dedupKey) seen.add(a.dedupKey);
  }
  return [...primary, ...secondary.filter((a) => a.dedupKey && !seen.has(a.dedupKey))];
}

function completedVisitActivities(): Activity[] {
  const now = new Date();
  return ALL_VISITS
    .filter((v) => getEffectiveStatus(v.id) === "Completed")
    .map((v) => {
      const completedAt = v.completedAt ? new Date(v.completedAt) : now;
      const isToday = completedAt.toDateString() === now.toDateString();
      const weekAgo = new Date(now.getTime() - 7 * 86400000);
      const timeStr = formatTimeHHmm(completedAt);
      return {
        id: `COMPLETED-${v.id}`,
        type: "visit_completed" as ActivityType,
        visitId: v.id,
        client: v.client,
        timestamp: timeStr,
        description: `Completed site visit — ${v.client}`,
        date: isToday ? "today" : (completedAt >= weekAgo ? "week" : "today"),
        sortKey: completedAt.getTime(),
        dedupKey: `${v.id}|visit_completed`,
      };
    });
}

export function getActivities(filter: "today" | "week"): Activity[] {
  const completed = completedVisitActivities();
  if (_apiActivities.length > 0) {
    const apiActivities = _apiActivities
      .map(mapApiLogToActivity)
      .filter((a): a is Activity => a !== null);
    const merged = mergeActivities(apiActivities, completed);
    return merged
      .filter((a) => filter === "week" ? true : a.date === filter)
      .sort((a, b) => b.sortKey - a.sortKey);
  }
  sanitizeActivityIds();
  deduplicateActivities();
  const merged = mergeActivities(state.activities, completed);
  return merged
    .filter((a) => filter === "week" ? (a.date === "today" || a.date === "week") : a.date === filter)
    .sort((a, b) => b.sortKey - a.sortKey);
}

export function getAllActivities(): Activity[] {
  const completed = completedVisitActivities();
  if (_apiActivities.length > 0) {
    const apiActivities = _apiActivities
      .map(mapApiLogToActivity)
      .filter((a): a is Activity => a !== null);
    return mergeActivities(apiActivities, completed)
      .sort((a, b) => b.sortKey - a.sortKey);
  }
  sanitizeActivityIds();
  deduplicateActivities();
  return mergeActivities(state.activities, completed);
}

export function getPendingReconfirmations(): string[] {
  return ALL_VISITS
    .filter((v) => !v.id.startsWith("API-") && getEffectiveStatus(v.id) === "Pending Confirmation" && !isReconfirmed(v.id))
    .map((v) => v.id);
}

export function getPendingReports(): string[] {
  return ALL_VISITS
    .filter((v) => {
      const w = state.visitWorkflows[v.id];
      return w && w.propertyFeedbacks.length > 0 && !w.completedAt;
    })
    .map((v) => v.id);
}

/* ───────── INIT (called at module level) ───────── */
initPromise;
