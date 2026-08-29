import React from "react";

import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./contexts/AuthContext";
import { useAuth } from "./hooks/useAuth";
import { SiteLayout } from "./components/SiteLayout";
import ScrollToTop from "./components/ScrollToTop";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import LeadsPage from "./pages/Leads";
import UsersPage from "./pages/Users";
import PendingLeads from "./pages/PendingLeads";
import CompletedLeads from "./pages/CompletedLeads";
import LeadSourceView from "./pages/LeadSourceView";
import LeadDetails from "./pages/LeadDetails";
import { LeadWizardProvider } from "./contexts/LeadWizardContext";
import AddLeadBuyer from "./pages/AddLead/AddLeadBuyer";
import WhatsAppChat from "./pages/WhatsAppChat";
import SiteVisitsCalendar from "./pages/SiteVisitsCalendar";
import MySiteVisits from "./pages/MySiteVisits";
import Inventory from "./pages/Inventory";
import ImportLeads from "./pages/ImportLeads";
import QualificationQueue from "./pages/QualificationQueue";
import BulkActivity from "./pages/BulkActivity";
import Register from "./pages/Register";

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth();
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="h-8 w-8 border-4 border-blue-500/30 border-t-blue-600 rounded-full animate-spin" />
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function homePath(role: string): string {
  return role === "Field Executive" ? "/my-site-visits" : "/dashboard";
}

function GuestRoute({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth();
  if (isLoading) return null;
  if (user) return <Navigate to={homePath(user.roleName)} replace />;
  return <>{children}</>;
}

const ROLE_ACCESS: Record<string, string[]> = {
  Founder: [
    "/dashboard",
    "/leads",
    "/lead",
    "/pending-leads",
    "/completed-leads",
    "/add-lead",
    "/users",
    "/whatsapp-chat",
    "/site-visits",
    "/inventory",
  ],
  CRS: [
    "/dashboard",
    "/leads",
    "/lead",
    "/pending-leads",
    "/completed-leads",
    "/add-lead",
    "/whatsapp-chat",
    "/site-visits",
    "/inventory",
  ],
  "Field Executive": [
    "/my-site-visits",
    "/lead",
  ],
};

function HomeRedirect() {
  const { user } = useAuth();
  return <Navigate to={homePath(user?.roleName || "")} replace />;
}

function RoleGuard({ children, allowedRoles }: { children: React.ReactNode; allowedRoles?: string[] }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  const home = homePath(user.roleName);

  if (allowedRoles) {
    if (!allowedRoles.includes(user.roleName)) {
      return <Navigate to={home} replace />;
    }
    return <>{children}</>;
  }

  const paths = ROLE_ACCESS[user.roleName];
  if (paths && !paths.some((p) => window.location.pathname.startsWith(p))) {
    return <Navigate to={home} replace />;
  }

  return <>{children}</>;
}

export default function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<GuestRoute><Login /></GuestRoute>} />
          <Route path="/register" element={<Register />} />
          <Route element={<ProtectedRoute><SiteLayout /></ProtectedRoute>}>
            <Route path="/" element={<HomeRedirect />} />
            <Route path="/dashboard" element={<RoleGuard allowedRoles={["Founder", "CRS"]}><Dashboard /></RoleGuard>} />
            <Route path="/lead/:leadId" element={<LeadDetails />} />
            <Route path="/add-lead" element={<Navigate to="/add-lead/buyer" replace />} />
            <Route
              path="/add-lead/buyer"
              element={
                <LeadWizardProvider>
                  <AddLeadBuyer />
                </LeadWizardProvider>
              }
            />
            <Route path="/pending-leads/:source" element={<LeadSourceView />} />
            <Route path="/pending-leads" element={<PendingLeads />} />
            <Route path="/completed-leads/:source" element={<LeadSourceView />} />
            <Route path="/completed-leads" element={<CompletedLeads />} />
            <Route path="/leads" element={<RoleGuard><LeadsPage /></RoleGuard>} />
            <Route path="/users" element={<RoleGuard allowedRoles={["Founder"]}><UsersPage /></RoleGuard>} />
            <Route path="/whatsapp-chat" element={<WhatsAppChat />} />
            <Route path="/site-visits" element={<SiteVisitsCalendar />} />
            <Route path="/my-site-visits" element={<MySiteVisits />} />
            <Route path="/inventory" element={<Inventory />} />
            <Route path="/import-leads" element={<RoleGuard allowedRoles={["Founder", "CRS"]}><ImportLeads /></RoleGuard>} />
            <Route path="/qualification-queue" element={<RoleGuard allowedRoles={["Founder", "CRS"]}><QualificationQueue /></RoleGuard>} />
            <Route path="/bulk-activity" element={<RoleGuard allowedRoles={["Founder", "CRS"]}><BulkActivity /></RoleGuard>} />
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
