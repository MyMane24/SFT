import AsyncStorage from "@react-native-async-storage/async-storage";
import { getToken, getSiteVisits, startVisit as apiStartVisit, completeVisit, uploadMedia, logout as apiLogout } from "./_api";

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
  clientId: string;
  client: string;
  locality: string;
  leadPriority: LeadPriority;
  properties: number;
  status: VisitStatus;
  reconfirmation: ReconfStatus;
  assignedBy: string;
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

export const ALL_VISITS: Visit[] = [
  { id: "VIS-2026-1042", tab: "today", date: "Today", time: "2:30 PM", client: "Rahul Desai", clientId: "CLI-2048", locality: "Tilakwadi, Belagavi", leadPriority: "HOT", properties: 3, status: "Confirmed", reconfirmation: "Done", assignedBy: "Ops Head" },
  { id: "VIS-2026-1043", tab: "today", date: "Today", time: "4:15 PM", client: "Neha Kulkarni", clientId: "CLI-2049", locality: "Sadashiv Nagar, Belagavi", leadPriority: "WARM", properties: 2, status: "Pending Confirmation", reconfirmation: "Due", assignedBy: "Ops Head" },
  { id: "VIS-2026-1044", tab: "today", date: "Today", time: "6:00 PM", client: "Amit Patil", clientId: "CLI-2050", locality: "Shahapur, Belagavi", leadPriority: "HOT", properties: 1, status: "Confirmed", reconfirmation: "Done", assignedBy: "Ops Head" },
  { id: "VIS-2026-1048", tab: "today", date: "Today", time: "7:30 PM", client: "Pooja Malhotra", clientId: "CLI-2054", locality: "Shivaji Nagar, Belagavi", leadPriority: "HOT", properties: 2, status: "Pending Confirmation", reconfirmation: "Due", assignedBy: "Ops Head" },
  { id: "VIS-2026-1045", tab: "upcoming", date: "Tomorrow", time: "10:00 AM", client: "Priya Shah", clientId: "CLI-2051", locality: "Vadgaon, Belagavi", leadPriority: "WARM", properties: 2, status: "Pending Confirmation", reconfirmation: "Due", assignedBy: "Ops Head" },
  { id: "VIS-2026-1046", tab: "upcoming", date: "Tomorrow", time: "3:00 PM", client: "Kiran Joshi", clientId: "CLI-2052", locality: "Khanapur Road, Belagavi", leadPriority: "HOT", properties: 4, status: "Confirmed", reconfirmation: "Done", assignedBy: "Ops Head" },
  { id: "VIS-2026-1047", tab: "upcoming", date: "Thu, 9 Jul", time: "11:30 AM", client: "Sneha Rao", clientId: "CLI-2053", locality: "Angol, Belagavi", leadPriority: "WARM", properties: 2, status: "Pending Confirmation", reconfirmation: "Due", assignedBy: "Ops Head" },
  { id: "VIS-2026-1049", tab: "upcoming", date: "Fri, 10 Jul", time: "9:00 AM", client: "Rohan Mehta", clientId: "CLI-2055", locality: "Hindwadi, Belagavi", leadPriority: "HOT", properties: 3, status: "Confirmed", reconfirmation: "Done", assignedBy: "Ops Head" },
  { id: "VIS-2026-1050", tab: "upcoming", date: "Fri, 10 Jul", time: "2:00 PM", client: "Divya Iyer", clientId: "CLI-2056", locality: "Camp, Belagavi", leadPriority: "WARM", properties: 2, status: "Pending Confirmation", reconfirmation: "Due", assignedBy: "Ops Head" },
  { id: "VIS-2026-1038", tab: "completed", date: "Today", time: "9:00 AM", client: "Suresh Patil", clientId: "CLI-2045", locality: "Marihal, Belagavi", leadPriority: "HOT", properties: 3, status: "Completed", reconfirmation: "Done", assignedBy: "Ops Head", outcome: "1 Interested", reportStatus: "Report submitted", completedAt: "9:45 AM" },
  { id: "VIS-2026-1039", tab: "completed", date: "Yesterday", time: "5:00 PM", client: "Anita Bhave", clientId: "CLI-2046", locality: "Camp, Belagavi", leadPriority: "WARM", properties: 2, status: "Completed", reconfirmation: "Done", assignedBy: "Ops Head", outcome: "Follow-up required", reportStatus: "Report submitted", completedAt: "5:50 PM" },
  { id: "VIS-2026-1040", tab: "completed", date: "Yesterday", time: "2:00 PM", client: "Vikram Shetty", clientId: "CLI-2047", locality: "Shivaji Nagar, Belagavi", leadPriority: "HOT", properties: 1, status: "Completed", reconfirmation: "Done", assignedBy: "Ops Head", outcome: "No interest", reportStatus: "Report submitted", completedAt: "2:35 PM" },
];

export const CLIENT_DETAILS: Record<string, ClientDetail> = {
  "VIS-2026-1042": { name: "Rahul Desai", phone: "+91 98765 43210", locality: "Tilakwadi, Belagavi", meetingPoint: "Main gate, Tilakwadi Garden", requirements: "3 BHK, ground floor, ready-to-move, budget ≤₹80L" },
  "VIS-2026-1043": { name: "Neha Kulkarni", phone: "+91 98765 43211", locality: "Sadashiv Nagar, Belagavi", meetingPoint: "Sadashiv Nagar Circle", requirements: "2 BHK, near school, Vastu-compliant, budget ≤₹65L" },
  "VIS-2026-1044": { name: "Amit Patil", phone: "+91 98765 43212", locality: "Shahapur, Belagavi", meetingPoint: "Shahapur Bus Stop", requirements: "1 BHK, low maintenance, budget ≤₹45L" },
  "VIS-2026-1048": { name: "Pooja Malhotra", phone: "+91 98765 43230", locality: "Shivaji Nagar, Belagavi", meetingPoint: "Shivaji Nagar Circle", requirements: "2 BHK, near office, Vastu-compliant, budget ≤₹75L" },
  "VIS-2026-1045": { name: "Priya Shah", phone: "+91 98765 43213", locality: "Vadgaon, Belagavi", meetingPoint: "Vadgaon Chouk", requirements: "2 BHK, corner plot, Vastu-compliant, budget ≤₹70L" },
  "VIS-2026-1046": { name: "Kiran Joshi", phone: "+91 98765 43214", locality: "Khanapur Road, Belagavi", meetingPoint: "Khanapur Toll Plaza", requirements: "3 BHK, gated community, parking, budget ≤₹1.2Cr" },
  "VIS-2026-1047": { name: "Sneha Rao", phone: "+91 98765 43215", locality: "Angol, Belagavi", meetingPoint: "Angol Church", requirements: "2 BHK, near market, ready-to-move, budget ≤₹55L" },
  "VIS-2026-1049": { name: "Rohan Mehta", phone: "+91 98765 43240", locality: "Hindwadi, Belagavi", meetingPoint: "Hindwadi Circle", requirements: "3 BHK, gated society, parking, budget ≤₹1Cr" },
  "VIS-2026-1050": { name: "Divya Iyer", phone: "+91 98765 43241", locality: "Camp, Belagavi", meetingPoint: "Camp Area Junction", requirements: "2 BHK, near metro, ready-to-move, budget ≤₹65L" },
  "VIS-2026-1038": { name: "Suresh Patil", phone: "+91 98765 43220", locality: "Marihal, Belagavi", meetingPoint: "Marihal Bus Stand", requirements: "3 BHK, spacious layout, parking, budget ≤₹90L" },
  "VIS-2026-1039": { name: "Anita Bhave", phone: "+91 98765 43221", locality: "Camp, Belagavi", meetingPoint: "Camp Area, Near Water Tank", requirements: "2 BHK, ground floor, low maintenance, budget ≤₹60L" },
  "VIS-2026-1040": { name: "Vikram Shetty", phone: "+91 98765 43222", locality: "Shivaji Nagar, Belagavi", meetingPoint: "Shivaji Nagar Circle", requirements: "1 BHK, studio type, near office, budget ≤₹40L" },
};

export const VISIT_PROPERTIES: Record<string, PropertyInfo[]> = {
  "VIS-2026-1042": [
    { name: "Skyline Heights", type: "2 BHK Apartment", price: "₹68 Lakh", location: "Tilakwadi, Belagavi", priority: "Recommended", size: "1,050 sqft", bedrooms: 2, floor: "3rd" },
    { name: "Orchid Residency", type: "3 BHK Apartment", price: "₹92 Lakh", location: "Hindwadi, Belagavi", size: "1,350 sqft", bedrooms: 3, floor: "5th" },
    { name: "Greenview Homes", type: "2 BHK Apartment", price: "₹74 Lakh", location: "Shahapur, Belagavi", size: "1,100 sqft", bedrooms: 2, floor: "2nd" },
  ],
  "VIS-2026-1043": [
    { name: "Lakeview Apartments", type: "2 BHK Apartment", price: "₹59 Lakh", location: "Sadashiv Nagar, Belagavi", priority: "Recommended", size: "980 sqft", bedrooms: 2, floor: "1st" },
    { name: "Palm Grove Residency", type: "2 BHK Apartment", price: "₹63 Lakh", location: "Hindwadi, Belagavi", size: "1,020 sqft", bedrooms: 2, floor: "4th" },
  ],
  "VIS-2026-1044": [
    { name: "Greenview Homes", type: "1 BHK Apartment", price: "₹42 Lakh", location: "Shahapur, Belagavi", priority: "Recommended", size: "680 sqft", bedrooms: 1, floor: "1st" },
  ],
  "VIS-2026-1048": [
    { name: "Cedar Woods", type: "2 BHK Apartment", price: "₹78 Lakh", location: "Hindwadi, Belagavi", priority: "Recommended", size: "1,200 sqft", bedrooms: 2, floor: "1st" },
    { name: "Sapphire Towers", type: "2 BHK Apartment", price: "₹85 Lakh", location: "Khanapur Road, Belagavi", size: "1,100 sqft", bedrooms: 2, floor: "3rd" },
  ],
  "VIS-2026-1045": [
    { name: "Maple Residency", type: "2 BHK Apartment", price: "₹58 Lakh", location: "Vadgaon, Belagavi", priority: "Recommended", size: "960 sqft", bedrooms: 2, floor: "2nd" },
    { name: "Golden Nest", type: "2 BHK Apartment", price: "₹65 Lakh", location: "Shahapur, Belagavi", size: "1,010 sqft", bedrooms: 2, floor: "3rd" },
  ],
  "VIS-2026-1046": [
    { name: "Royal Palm", type: "3 BHK Apartment", price: "₹85 Lakh", location: "Khanapur Road, Belagavi", priority: "Recommended", size: "1,280 sqft", bedrooms: 3, floor: "4th" },
    { name: "Cedar Woods", type: "3 BHK Apartment", price: "₹78 Lakh", location: "Hindwadi, Belagavi", size: "1,200 sqft", bedrooms: 3, floor: "1st" },
    { name: "Sapphire Towers", type: "3 BHK Apartment", price: "₹1.1 Cr", location: "Khanapur Road, Belagavi", size: "1,500 sqft", bedrooms: 3, floor: "8th" },
    { name: "Emerald Enclave", type: "3 BHK Apartment", price: "₹95 Lakh", location: "Tilakwadi, Belagavi", size: "1,320 sqft", bedrooms: 3, floor: "2nd" },
  ],
  "VIS-2026-1047": [
    { name: "Nestled Homes", type: "2 BHK Apartment", price: "₹49 Lakh", location: "Angol, Belagavi", priority: "Recommended", size: "920 sqft", bedrooms: 2, floor: "1st" },
    { name: "Sunrise Apartments", type: "2 BHK Apartment", price: "₹53 Lakh", location: "Camp, Belagavi", size: "950 sqft", bedrooms: 2, floor: "3rd" },
  ],
  "VIS-2026-1049": [
    { name: "Royal Palm", type: "3 BHK Apartment", price: "₹85 Lakh", location: "Khanapur Road, Belagavi", priority: "Recommended", size: "1,280 sqft", bedrooms: 3, floor: "4th" },
    { name: "Sapphire Towers", type: "3 BHK Apartment", price: "₹1.1 Cr", location: "Khanapur Road, Belagavi", size: "1,500 sqft", bedrooms: 3, floor: "8th" },
    { name: "Emerald Enclave", type: "3 BHK Apartment", price: "₹95 Lakh", location: "Tilakwadi, Belagavi", size: "1,320 sqft", bedrooms: 3, floor: "2nd" },
  ],
  "VIS-2026-1050": [
    { name: "Lakeview Apartments", type: "2 BHK Apartment", price: "₹59 Lakh", location: "Sadashiv Nagar, Belagavi", priority: "Recommended", size: "980 sqft", bedrooms: 2, floor: "1st" },
    { name: "Palm Grove Residency", type: "2 BHK Apartment", price: "₹63 Lakh", location: "Hindwadi, Belagavi", size: "1,020 sqft", bedrooms: 2, floor: "4th" },
  ],
  "VIS-2026-1038": [
    { name: "Royal Palm", type: "3 BHK Apartment", price: "₹85 Lakh", location: "Khanapur Road, Belagavi", priority: "Recommended", size: "1,280 sqft", bedrooms: 3, floor: "4th" },
    { name: "Cedar Woods", type: "3 BHK Apartment", price: "₹78 Lakh", location: "Hindwadi, Belagavi", size: "1,200 sqft", bedrooms: 3, floor: "1st" },
    { name: "Sapphire Towers", type: "3 BHK Apartment", price: "₹1.1 Cr", location: "Khanapur Road, Belagavi", size: "1,500 sqft", bedrooms: 3, floor: "8th" },
  ],
  "VIS-2026-1039": [
    { name: "Nestled Homes", type: "2 BHK Apartment", price: "₹49 Lakh", location: "Angol, Belagavi", priority: "Recommended", size: "920 sqft", bedrooms: 2, floor: "1st" },
    { name: "Sunrise Apartments", type: "2 BHK Apartment", price: "₹53 Lakh", location: "Camp, Belagavi", size: "950 sqft", bedrooms: 2, floor: "3rd" },
  ],
  "VIS-2026-1040": [
    { name: "Greenview Homes", type: "1 BHK Apartment", price: "₹42 Lakh", location: "Shahapur, Belagavi", priority: "Recommended", size: "680 sqft", bedrooms: 1, floor: "1st" },
  ],
};

export const VISIT_BRIEF_PROPERTIES: Record<string, PropertyBrief[]> = {
  "VIS-2026-1042": [
    { name: "Skyline Heights", type: "2 BHK Apartment", price: "₹68 Lakh", location: "Tilakwadi, Belagavi", priority: "Recommended" },
    { name: "Orchid Residency", type: "3 BHK Apartment", price: "₹92 Lakh", location: "Hindwadi, Belagavi" },
    { name: "Greenview Homes", type: "2 BHK Apartment", price: "₹74 Lakh", location: "Shahapur, Belagavi" },
  ],
  "VIS-2026-1043": [
    { name: "Lakeview Apartments", type: "2 BHK Apartment", price: "₹59 Lakh", location: "Sadashiv Nagar, Belagavi", priority: "Recommended" },
    { name: "Palm Grove Residency", type: "2 BHK Apartment", price: "₹63 Lakh", location: "Hindwadi, Belagavi" },
  ],
  "VIS-2026-1044": [
    { name: "Greenview Homes", type: "1 BHK Apartment", price: "₹42 Lakh", location: "Shahapur, Belagavi", priority: "Recommended" },
  ],
  "VIS-2026-1048": [
    { name: "Cedar Woods", type: "2 BHK Apartment", price: "₹78 Lakh", location: "Hindwadi, Belagavi", priority: "Recommended" },
    { name: "Sapphire Towers", type: "2 BHK Apartment", price: "₹85 Lakh", location: "Khanapur Road, Belagavi" },
  ],
  "VIS-2026-1045": [
    { name: "Maple Residency", type: "2 BHK Apartment", price: "₹58 Lakh", location: "Vadgaon, Belagavi", priority: "Recommended" },
    { name: "Golden Nest", type: "2 BHK Apartment", price: "₹65 Lakh", location: "Shahapur, Belagavi" },
  ],
  "VIS-2026-1046": [
    { name: "Royal Palm", type: "3 BHK Apartment", price: "₹85 Lakh", location: "Khanapur Road, Belagavi", priority: "Recommended" },
    { name: "Cedar Woods", type: "3 BHK Apartment", price: "₹78 Lakh", location: "Hindwadi, Belagavi" },
    { name: "Sapphire Towers", type: "3 BHK Apartment", price: "₹1.1 Cr", location: "Khanapur Road, Belagavi" },
    { name: "Emerald Enclave", type: "3 BHK Apartment", price: "₹95 Lakh", location: "Tilakwadi, Belagavi" },
  ],
  "VIS-2026-1047": [
    { name: "Nestled Homes", type: "2 BHK Apartment", price: "₹49 Lakh", location: "Angol, Belagavi", priority: "Recommended" },
    { name: "Sunrise Apartments", type: "2 BHK Apartment", price: "₹53 Lakh", location: "Camp, Belagavi" },
  ],
  "VIS-2026-1049": [
    { name: "Royal Palm", type: "3 BHK Apartment", price: "₹85 Lakh", location: "Khanapur Road, Belagavi", priority: "Recommended" },
    { name: "Sapphire Towers", type: "3 BHK Apartment", price: "₹1.1 Cr", location: "Khanapur Road, Belagavi" },
    { name: "Emerald Enclave", type: "3 BHK Apartment", price: "₹95 Lakh", location: "Tilakwadi, Belagavi" },
  ],
  "VIS-2026-1050": [
    { name: "Lakeview Apartments", type: "2 BHK Apartment", price: "₹59 Lakh", location: "Sadashiv Nagar, Belagavi", priority: "Recommended" },
    { name: "Palm Grove Residency", type: "2 BHK Apartment", price: "₹63 Lakh", location: "Hindwadi, Belagavi" },
  ],
  "VIS-2026-1038": [
    { name: "Royal Palm", type: "3 BHK Apartment", price: "₹85 Lakh", location: "Khanapur Road, Belagavi", priority: "Recommended" },
    { name: "Cedar Woods", type: "3 BHK Apartment", price: "₹78 Lakh", location: "Hindwadi, Belagavi" },
    { name: "Sapphire Towers", type: "3 BHK Apartment", price: "₹1.1 Cr", location: "Khanapur Road, Belagavi" },
  ],
  "VIS-2026-1039": [
    { name: "Nestled Homes", type: "2 BHK Apartment", price: "₹49 Lakh", location: "Angol, Belagavi", priority: "Recommended" },
    { name: "Sunrise Apartments", type: "2 BHK Apartment", price: "₹53 Lakh", location: "Camp, Belagavi" },
  ],
  "VIS-2026-1040": [
    { name: "Greenview Homes", type: "1 BHK Apartment", price: "₹42 Lakh", location: "Shahapur, Belagavi", priority: "Recommended" },
  ],
};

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
    } else {
      seedInitialData();
    }
  } catch {
    if (state.activities.length === 0) seedInitialData();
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

function seedInitialData() {
  const completedVisits = ALL_VISITS.filter((v) => v.tab === "completed");
  for (const v of completedVisits) {
    const dk = dedupKeyFor("visit_completed", v.id);
    state.activities.push({
      id: generateId(),
      type: "visit_completed",
      visitId: v.id,
      client: v.client,
      timestamp: v.completedAt || "—",
      description: `Visit completed — ${v.outcome || ""}`,
      date: "today",
      sortKey: Date.now() - completedVisits.indexOf(v),
      dedupKey: dk,
    });
  }
  sanitizeActivityIds();
}

async function persist() {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch { /* ignore */ }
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
let _propertyIdByName: Record<string, number> = {};

function formatVisitTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
}

function formatVisitDate(iso: string): string {
  const d = new Date(iso);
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
  const sched = new Date(apiVisit.scheduledAt);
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
  };
}

function mapApiVisitToClientDetail(apiVisit: any): ClientDetail | null {
  const lead = apiVisit.lead;
  if (!lead) return null;
  const props = apiVisit.siteVisitProperties || [];
  const firstProp = props[0]?.property;
  const parts: string[] = [];
  if (apiVisit.remarks) parts.push(`Remark: ${apiVisit.remarks}`);
  if (lead.notes) parts.push(lead.notes);
  if (lead.budget) {
    const inLakhs = lead.budget / 100000;
    parts.push(`Budget: ≤₹${inLakhs >= 100 ? `${(inLakhs / 100).toFixed(1)}Cr` : `${inLakhs.toFixed(0)}L`}`);
  }
  return {
    name: lead.name || "Unknown",
    phone: lead.mobileNumber ? `+91 ${lead.mobileNumber}` : "",
    locality: firstProp?.locality || lead.city || "",
    meetingPoint: apiVisit.meetingPoint || "",
    requirements: parts.join("\n") || "",
  };
}

function mapApiVisitToPropertyInfo(apiVisit: any): PropertyInfo[] {
  const props = apiVisit.siteVisitProperties || [];
  return props.map((svp: any, idx: number) => {
    const p = svp.property || {};
    return {
      name: p.propertyCode || `Property #${p.id}`,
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
    _propertyIdByName = {};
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
      for (const svp of apiVisit.siteVisitProperties || []) {
        const p = svp.property;
        if (p) {
          const name = p.propertyCode || `Property #${p.id}`;
          _propertyIdByName[name] = p.id;
        }
      }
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

  const allEvidence = Object.values(state.evidence).flat();
  const visitEvidence = allEvidence.filter(ev => ev.visitId === visitId);
  console.log(`[MyMane Mobile Log] Evidence items for visit ${visitId}: total = ${visitEvidence.length}`);
  for (const ev of visitEvidence) {
    console.log(`[MyMane Mobile Log] -> Evidence item: ID=${ev.id}, PropertyId=${ev.propertyId}, Type=${ev.type}, SyncStatus=${ev.syncStatus}, LocalUri=${ev.localUri}`);
  }

  console.log(`[MyMane Mobile Log] _propertyIdByName mapping:`, JSON.stringify(_propertyIdByName));

  for (const ev of visitEvidence) {
    if (ev.syncStatus === "pending" && ev.localUri) {
      const propId = ev.propertyId ? _propertyIdByName[ev.propertyId] : undefined;
      console.log(`[MyMane Mobile Log] Syncing evidence item ${ev.id}: resolved propId = ${propId} for propertyId name "${ev.propertyId}"`);
      if (propId) {
        try {
          await uploadMedia(token, ev.localUri, propId);
          ev.syncStatus = "synced";
          console.log(`[MyMane Mobile Log] Evidence item ${ev.id} marked as synced.`);
        } catch (uploadErr: any) {
          console.error(`[MyMane Mobile Log] Failed to upload evidence item ${ev.id}:`, uploadErr.message || uploadErr);
          throw uploadErr; // bubble up to show warning in UI
        }
      } else {
        console.warn(`[MyMane Mobile Log] Skipping upload: no numeric propertyId found for name "${ev.propertyId}"`);
      }
    } else {
      console.log(`[MyMane Mobile Log] Skipping evidence item ${ev.id}: syncStatus=${ev.syncStatus}, localUri=${ev.localUri}`);
    }
  }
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
  addActivity("visit_started", id, `Visit started at ${CLIENT_DETAILS[id]?.locality || "location"}`);

  getToken().then(token => {
    if (!token) return;
    const numericId = parseInt(id.replace("API-", ""), 10);
    if (isNaN(numericId)) return;
    apiStartVisit(token, numericId).catch(err => {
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
  const time = now.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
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
  return visit.tab;
}

/* ───────── GETTERS ───────── */

export function getAllVisits(): Visit[] {
  return ALL_VISITS;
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

export function getActivities(filter: "today" | "week"): Activity[] {
  sanitizeActivityIds();
  deduplicateActivities();
  return state.activities
    .filter((a) => filter === "week" ? (a.date === "today" || a.date === "week") : a.date === filter)
    .sort((a, b) => b.sortKey - a.sortKey);
}

export function getAllActivities(): Activity[] {
  sanitizeActivityIds();
  deduplicateActivities();
  return state.activities;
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
