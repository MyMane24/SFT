export interface MockLead {
  id: string;
  leadName: string;
  phone: string;
  email: string;
  stage: string;
  assignedFE: string;
  createdOn: string;
  touchpoint: "website" | "whatsapp" | "telephony" | "social";
  status: "pending" | "completed";
  budget: string;
  location: string;
  preferredContact: string;
  propertyType: string;
  configuration: string;
  preferredArea: string;
  purpose: string;
  additionalRequirements: string;
}

const INITIAL_PENDING: MockLead[] = [
  { id: "LD-001", leadName: "Arun Sharma", phone: "+91 98765 43201", email: "arun.sharma@email.com", stage: "New Lead", assignedFE: "Vikram P.", createdOn: "09 Jul 2026", touchpoint: "website", status: "pending", budget: "₹ 45 - 60 Lakhs", location: "HSR Layout, Bangalore", preferredContact: "Phone", propertyType: "Apartment", configuration: "2 BHK", preferredArea: "HSR Layout", purpose: "Investment", additionalRequirements: "Close to metro station" },
  { id: "LD-002", leadName: "Priya Patel", phone: "+91 99887 66554", email: "priya.p@email.com", stage: "Interested", assignedFE: "Rahul S.", createdOn: "08 Jul 2026", touchpoint: "whatsapp", status: "pending", budget: "₹ 70 - 90 Lakhs", location: "Whitefield, Bangalore", preferredContact: "WhatsApp", propertyType: "Villa", configuration: "3 BHK", preferredArea: "Whitefield", purpose: "Self Use", additionalRequirements: "Gated community preferred" },
  { id: "LD-003", leadName: "Ravi Verma", phone: "+91 77665 44332", email: "ravi.v@email.com", stage: "Site Visit Scheduled", assignedFE: "Anjali K.", createdOn: "07 Jul 2026", touchpoint: "website", status: "pending", budget: "₹ 35 - 50 Lakhs", location: "Electronic City, Bangalore", preferredContact: "Phone", propertyType: "Apartment", configuration: "2 BHK", preferredArea: "Electronic City", purpose: "Investment", additionalRequirements: "Low maintenance" },
  { id: "LD-004", leadName: "Sneha Reddy", phone: "+91 88990 01122", email: "sneha.r@email.com", stage: "Negotiation", assignedFE: "Vikram P.", createdOn: "06 Jul 2026", touchpoint: "telephony", status: "pending", budget: "₹ 1.2 - 1.5 Cr", location: "Sarjapur Road, Bangalore", preferredContact: "Phone", propertyType: "Penthouse", configuration: "4 BHK", preferredArea: "Sarjapur Road", purpose: "Self Use", additionalRequirements: "Corner unit, high floor" },
  { id: "LD-005", leadName: "Amit Kumar", phone: "+91 98123 45678", email: "amit.k@email.com", stage: "New Lead", assignedFE: "Rahul S.", createdOn: "05 Jul 2026", touchpoint: "whatsapp", status: "pending", budget: "₹ 55 - 75 Lakhs", location: "Hebbal, Bangalore", preferredContact: "WhatsApp", propertyType: "Apartment", configuration: "3 BHK", preferredArea: "Hebbal", purpose: "Self Use", additionalRequirements: "East facing" },
  { id: "LD-006", leadName: "Deepa Iyer", phone: "+91 99001 12233", email: "deepa.i@email.com", stage: "Interested", assignedFE: "Anjali K.", createdOn: "04 Jul 2026", touchpoint: "social", status: "pending", budget: "₹ 80 Lakhs - 1 Cr", location: "Indiranagar, Bangalore", preferredContact: "WhatsApp", propertyType: "Duplex", configuration: "3 BHK", preferredArea: "Indiranagar", purpose: "Investment", additionalRequirements: "Near commercial hub" },
  { id: "LD-007", leadName: "Karan Joshi", phone: "+91 87654 32109", email: "karan.j@email.com", stage: "Payment Pending", assignedFE: "Vikram P.", createdOn: "03 Jul 2026", touchpoint: "website", status: "pending", budget: "₹ 90 Lakhs - 1.2 Cr", location: "JP Nagar, Bangalore", preferredContact: "Phone", propertyType: "Apartment", configuration: "3 BHK", preferredArea: "JP Nagar", purpose: "Self Use", additionalRequirements: "Car parking 2 slots" },
  { id: "LD-008", leadName: "Neha Gupta", phone: "+91 77664 43322", email: "neha.g@email.com", stage: "New Lead", assignedFE: "Rahul S.", createdOn: "02 Jul 2026", touchpoint: "telephony", status: "pending", budget: "₹ 40 - 55 Lakhs", location: "BTM Layout, Bangalore", preferredContact: "Phone", propertyType: "Apartment", configuration: "2 BHK", preferredArea: "BTM Layout", purpose: "Investment", additionalRequirements: "Ready to move" },
  { id: "LD-009", leadName: "Vikram Singh", phone: "+91 88997 78866", email: "vikram.s@email.com", stage: "Interested", assignedFE: "Anjali K.", createdOn: "01 Jul 2026", touchpoint: "whatsapp", status: "pending", budget: "₹ 65 - 85 Lakhs", location: "Yelahanka, Bangalore", preferredContact: "WhatsApp", propertyType: "Villa", configuration: "3 BHK", preferredArea: "Yelahanka", purpose: "Self Use", additionalRequirements: "Large garden" },
  { id: "LD-010", leadName: "Pooja Desai", phone: "+91 99880 07766", email: "pooja.d@email.com", stage: "Site Visit Scheduled", assignedFE: "Vikram P.", createdOn: "30 Jun 2026", touchpoint: "social", status: "pending", budget: "₹ 50 - 70 Lakhs", location: "Marathahalli, Bangalore", preferredContact: "Phone", propertyType: "Apartment", configuration: "2 BHK", preferredArea: "Marathahalli", purpose: "Self Use", additionalRequirements: "Gym and pool access" },
  { id: "LD-011", leadName: "Rahul Mehta", phone: "+91 88776 54433", email: "rahul.m@email.com", stage: "Negotiation", assignedFE: "Rahul S.", createdOn: "28 Jun 2026", touchpoint: "website", status: "pending", budget: "₹ 1 - 1.3 Cr", location: "Koramangala, Bangalore", preferredContact: "WhatsApp", propertyType: "Penthouse", configuration: "4 BHK", preferredArea: "Koramangala", purpose: "Investment", additionalRequirements: "Rental yield analysis needed" },
  { id: "LD-012", leadName: "Anita Nair", phone: "+91 96543 21098", email: "anita.n@email.com", stage: "New Lead", assignedFE: "Anjali K.", createdOn: "27 Jun 2026", touchpoint: "telephony", status: "pending", budget: "₹ 30 - 45 Lakhs", location: "Banashankari, Bangalore", preferredContact: "Phone", propertyType: "Studio", configuration: "1 BHK", preferredArea: "Banashankari", purpose: "Investment", additionalRequirements: "Fully furnished" },
  { id: "LD-013", leadName: "Suresh Babu", phone: "+91 77889 90011", email: "suresh.b@email.com", stage: "Interested", assignedFE: "Vikram P.", createdOn: "25 Jun 2026", touchpoint: "whatsapp", status: "pending", budget: "₹ 75 Lakhs - 1 Cr", location: "Bellandur, Bangalore", preferredContact: "WhatsApp", propertyType: "Apartment", configuration: "3 BHK", preferredArea: "Bellandur", purpose: "Self Use", additionalRequirements: "Near IT park" },
  { id: "LD-014", leadName: "Meera Krishnan", phone: "+91 90123 45678", email: "meera.k@email.com", stage: "Site Visit Scheduled", assignedFE: "Rahul S.", createdOn: "24 Jun 2026", touchpoint: "social", status: "pending", budget: "₹ 60 - 80 Lakhs", location: "Jayanagar, Bangalore", preferredContact: "Phone", propertyType: "Apartment", configuration: "2 BHK", preferredArea: "Jayanagar", purpose: "Self Use", additionalRequirements: "Senior citizen friendly" },
  { id: "LD-015", leadName: "Gaurav Yadav", phone: "+91 99223 34455", email: "gaurav.y@email.com", stage: "New Lead", assignedFE: "Anjali K.", createdOn: "23 Jun 2026", touchpoint: "website", status: "pending", budget: "₹ 40 - 60 Lakhs", location: "Yeshwanthpur, Bangalore", preferredContact: "WhatsApp", propertyType: "Apartment", configuration: "2 BHK", preferredArea: "Yeshwanthpur", purpose: "Investment", additionalRequirements: "Under construction preferred" },
];

const INITIAL_COMPLETED: MockLead[] = [
  { id: "LD-016", leadName: "Lakshmi Nair", phone: "+91 98760 12345", email: "lakshmi.n@email.com", stage: "Paid", assignedFE: "Vikram P.", createdOn: "15 Jun 2026", touchpoint: "whatsapp", status: "completed", budget: "₹ 85 Lakhs", location: "Whitefield, Bangalore", preferredContact: "WhatsApp", propertyType: "Apartment", configuration: "3 BHK", preferredArea: "Whitefield", purpose: "Self Use", additionalRequirements: "Ready to move" },
  { id: "LD-017", leadName: "Manoj Tiwari", phone: "+91 99881 22334", email: "manoj.t@email.com", stage: "Closed", assignedFE: "Rahul S.", createdOn: "12 Jun 2026", touchpoint: "website", status: "completed", budget: "₹ 95 Lakhs", location: "Electronic City, Bangalore", preferredContact: "Phone", propertyType: "Villa", configuration: "3 BHK", preferredArea: "Electronic City", purpose: "Self Use", additionalRequirements: "Gated community" },
  { id: "LD-018", leadName: "Kavita Singh", phone: "+91 77665 51122", email: "kavita.s@email.com", stage: "Lost", assignedFE: "Anjali K.", createdOn: "10 Jun 2026", touchpoint: "telephony", status: "completed", budget: "₹ 50 - 70 Lakhs", location: "HSR Layout, Bangalore", preferredContact: "Phone", propertyType: "Apartment", configuration: "2 BHK", preferredArea: "HSR Layout", purpose: "Investment", additionalRequirements: "Budget exceeded" },
  { id: "LD-019", leadName: "Rajesh Khanna", phone: "+91 88990 01122", email: "rajesh.k@email.com", stage: "Paid", assignedFE: "Vikram P.", createdOn: "08 Jun 2026", touchpoint: "whatsapp", status: "completed", budget: "₹ 1.1 Cr", location: "Koramangala, Bangalore", preferredContact: "WhatsApp", propertyType: "Penthouse", configuration: "4 BHK", preferredArea: "Koramangala", purpose: "Investment", additionalRequirements: "High rental yield" },
  { id: "LD-020", leadName: "Divya Menon", phone: "+91 99880 07766", email: "divya.m@email.com", stage: "Closed", assignedFE: "Rahul S.", createdOn: "05 Jun 2026", touchpoint: "social", status: "completed", budget: "₹ 65 Lakhs", location: "JP Nagar, Bangalore", preferredContact: "WhatsApp", propertyType: "Apartment", configuration: "2 BHK", preferredArea: "JP Nagar", purpose: "Self Use", additionalRequirements: "Near school" },
  { id: "LD-021", leadName: "Sunil Dutt", phone: "+91 96543 21098", email: "sunil.d@email.com", stage: "Paid", assignedFE: "Anjali K.", createdOn: "03 Jun 2026", touchpoint: "website", status: "completed", budget: "₹ 78 Lakhs", location: "Hebbal, Bangalore", preferredContact: "Phone", propertyType: "Apartment", configuration: "3 BHK", preferredArea: "Hebbal", purpose: "Self Use", additionalRequirements: "Parking included" },
  { id: "LD-022", leadName: "Preeti Agarwal", phone: "+91 88776 54433", email: "preeti.a@email.com", stage: "Lost", assignedFE: "Vikram P.", createdOn: "01 Jun 2026", touchpoint: "whatsapp", status: "completed", budget: "₹ 40 - 50 Lakhs", location: "BTM Layout, Bangalore", preferredContact: "WhatsApp", propertyType: "Apartment", configuration: "2 BHK", preferredArea: "BTM Layout", purpose: "Investment", additionalRequirements: "Found elsewhere" },
  { id: "LD-023", leadName: "Ashok Hegde", phone: "+91 98123 45678", email: "ashok.h@email.com", stage: "Paid", assignedFE: "Rahul S.", createdOn: "28 May 2026", touchpoint: "telephony", status: "completed", budget: "₹ 1.3 Cr", location: "Sarjapur Road, Bangalore", preferredContact: "Phone", propertyType: "Villa", configuration: "4 BHK", preferredArea: "Sarjapur Road", purpose: "Self Use", additionalRequirements: "Swimming pool" },
  { id: "LD-024", leadName: "Swati Jain", phone: "+91 99001 12233", email: "swati.j@email.com", stage: "Closed", assignedFE: "Anjali K.", createdOn: "25 May 2026", touchpoint: "social", status: "completed", budget: "₹ 55 Lakhs", location: "Marathahalli, Bangalore", preferredContact: "Phone", propertyType: "Apartment", configuration: "2 BHK", preferredArea: "Marathahalli", purpose: "Self Use", additionalRequirements: "Low floor preferred" },
  { id: "LD-025", leadName: "Rohan Deshmukh", phone: "+91 77889 90011", email: "rohan.d@email.com", stage: "Paid", assignedFE: "Vikram P.", createdOn: "22 May 2026", touchpoint: "website", status: "completed", budget: "₹ 95 Lakhs", location: "Yelahanka, Bangalore", preferredContact: "WhatsApp", propertyType: "Duplex", configuration: "3 BHK", preferredArea: "Yelahanka", purpose: "Investment", additionalRequirements: "Corner plot" },
  { id: "LD-026", leadName: "Bhavna Shah", phone: "+91 90123 45678", email: "bhavna.s@email.com", stage: "Closed", assignedFE: "Rahul S.", createdOn: "20 May 2026", touchpoint: "whatsapp", status: "completed", budget: "₹ 75 Lakhs", location: "Indiranagar, Bangalore", preferredContact: "WhatsApp", propertyType: "Apartment", configuration: "3 BHK", preferredArea: "Indiranagar", purpose: "Self Use", additionalRequirements: "Fully furnished" },
  { id: "LD-027", leadName: "Arvind Bhat", phone: "+91 87654 32109", email: "arvind.b@email.com", stage: "Lost", assignedFE: "Anjali K.", createdOn: "18 May 2026", touchpoint: "telephony", status: "completed", budget: "₹ 30 - 40 Lakhs", location: "Banashankari, Bangalore", preferredContact: "Phone", propertyType: "Studio", configuration: "1 BHK", preferredArea: "Banashankari", purpose: "Investment", additionalRequirements: "No longer interested" },
];

let _pending: MockLead[] = [...INITIAL_PENDING];
let _completed: MockLead[] = [...INITIAL_COMPLETED];
let _version = 0;
const _listeners = new Set<() => void>();

function notify() {
  _version++;
  _listeners.forEach((fn) => fn());
}

export function subscribe(cb: () => void): () => void {
  _listeners.add(cb);
  return () => _listeners.delete(cb);
}

export function getVersion(): number {
  return _version;
}

export function getPendingSnapshot(): MockLead[] {
  return _pending;
}

export function getCompletedSnapshot(): MockLead[] {
  return _completed;
}

export function completeLead(
  id: string,
  completionStage: string,
  notes?: string,
): MockLead | undefined {
  const idx = _pending.findIndex((l) => l.id === id);
  if (idx === -1) return undefined;

  const lead: MockLead = { ..._pending[idx], status: "completed", stage: completionStage };
  _pending = _pending.filter((l) => l.id !== id);
  _completed = [..._completed, lead];
  notify();
  return lead;
}

export function getLeadById(id: string): MockLead | undefined {
  return _pending.find((l) => l.id === id) || _completed.find((l) => l.id === id);
}

export function getLeadsByTouchpoint(
  status: "pending" | "completed",
  touchpoint: string,
): MockLead[] {
  const source = status === "pending" ? _pending : _completed;
  return source.filter((l) => l.touchpoint === touchpoint);
}

export function getDashboardStats() {
  const pending = _pending.length;
  const completed = _completed.length;
  const today = _pending.filter((l) => l.createdOn === "09 Jul 2026").length;
  const all = [..._pending, ..._completed];
  return {
    total: pending + completed,
    pending,
    completed,
    newToday: today || 18,
    followUps: 21,
    siteVisits: 8,
    hotLeads: 14,
    warmLeads: 35,
    sources: {
      website: all.filter((l) => l.touchpoint === "website").length,
      whatsapp: all.filter((l) => l.touchpoint === "whatsapp").length,
      telephony: all.filter((l) => l.touchpoint === "telephony").length,
      social: all.filter((l) => l.touchpoint === "social").length,
    },
  };
}

export function updateLeadStage(id: string, newStage: string): boolean {
  const lead =
    _pending.find((l) => l.id === id) || _completed.find((l) => l.id === id);
  if (!lead) return false;
  lead.stage = newStage;
  notify();
  return true;
}

export function getPendingLeads(): MockLead[] {
  return _pending;
}

export function getCompletedLeads(): MockLead[] {
  return _completed;
}
