import React from "react";

import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./contexts/AuthContext";
import { useAuth } from "./hooks/useAuth";
import { SiteLayout } from "./components/SiteLayout";
import Login from "./pages/Login";
import Register from "./pages/Register";
import RoleLogin from "./pages/RoleLogin";
import Dashboard from "./pages/Dashboard";
import LeadsPage from "./pages/Leads";
import PropertiesPage from "./pages/Properties";
import SiteVisitsPage from "./pages/SiteVisits";
import AssignVisitPage from "./pages/AssignVisitPage";
import VisitOutcomePage from "./pages/VisitOutcomePage";
import PaymentsPage from "./pages/Payments";
import PropertyEvaluations from "./pages/PropertyEvaluations";
import OpsHeadApprovals from "./pages/OpsHeadApprovals";
import DocumentVerification from "./pages/DocumentVerification";
import Escalations from "./pages/Escalations";
import UsersPage from "./pages/Users";
import PendingLeads from "./pages/PendingLeads";
import CompletedLeads from "./pages/CompletedLeads";
import LeadSourceView from "./pages/LeadSourceView";
import LeadDetails from "./pages/LeadDetails";
import { LeadWizardProvider } from "./contexts/LeadWizardContext";
import AddLeadHome from "./pages/AddLead/AddLeadHome";
import AddLeadBuyer from "./pages/AddLead/AddLeadBuyer";
import AddLeadSeller from "./pages/AddLead/AddLeadSeller";
import AddLeadRental from "./pages/AddLead/AddLeadRental";
import AddLeadLease from "./pages/AddLead/AddLeadLease";

const ROLE_ACCESS: Record<string, string[]> = {
  "/lead/:leadId": ["CRS"],
  "/add-lead": ["CRS"],
  "/pending-leads": ["CRS"],
  "/completed-leads": ["CRS"],
  "/leads": ["SalesAssociate", "OpsHead", "Founder"],
  // '/properties': ['SalesAssociate', 'OpsHead', 'Founder', 'CoreTeam', 'CRS', 'DocExecutive', 'DocTeamHead'],
  "/properties": [
    "SalesAssociate",
    "OpsHead",
    "Founder",
    "CoreTeam",
    "DocExecutive",
  ],
  "/sitevisits": ["SalesAssociate", "FieldAssociate", "OpsHead", "Founder", "CRS"],
  "/sitevisits/assign": ["SalesAssociate", "OpsHead", "Founder", "CRS"],
  "/sitevisits/:id/outcome": ["SalesAssociate", "OpsHead", "Founder", "CRS"],
  "/payments": ["SalesAssociate", "OpsHead", "Founder"],
  // '/evaluations': ['CoreTeam', 'CRS', 'OpsHead', 'Founder'],
  "/evaluations": ["CoreTeam", "OpsHead", "Founder"],
  "/approvals": ["OpsHead", "Founder"],
  // '/documents': ['DocExecutive', 'DocTeamHead', 'OpsHead', 'Founder'],
  "/documents": ["DocExecutive", "OpsHead", "Founder"],
  "/escalations": ["OpsHead", "Founder", "SalesAssociate"],
  "/users": ["OpsHead", "Founder"],
};

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { token } = useAuth();
  return token ? <>{children}</> : <Navigate to="/login" replace />;
}

function GuestRoute({ children }: { children: React.ReactNode }) {
  const { token } = useAuth();
  return token ? <Navigate to="/dashboard" replace /> : <>{children}</>;
}

function RoleGuard({
  children,
  path,
}: {
  children: React.ReactNode;
  path: string;
}) {
  const { user } = useAuth();
  const allowedRoles = ROLE_ACCESS[path];
  if (!allowedRoles || !user?.roleName) return <>{children}</>;
  if (allowedRoles.includes(user.roleName)) return <>{children}</>;
  return <Navigate to="/dashboard" replace />;
}

function AppRoutes() {
  return (
    <Routes>
      <Route
        path="/login"
        element={
          <GuestRoute>
            <Login />
          </GuestRoute>
        }
      />
      <Route
        path="/login/:role"
        element={
          <GuestRoute>
            <RoleLogin />
          </GuestRoute>
        }
      />
      <Route element={<SiteLayout />}>
        <Route
          path="/users/activate-employee"
          element={
            <GuestRoute>
              <Register />
            </GuestRoute>
          }
        />
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/lead/:leadId"
          element={
            <ProtectedRoute>
              <RoleGuard path="/lead/:leadId">
                <LeadDetails />
              </RoleGuard>
            </ProtectedRoute>
          }
        />
        <Route
          path="/add-lead"
          element={
            <ProtectedRoute>
              <RoleGuard path="/add-lead">
                <LeadWizardProvider>
                  <AddLeadHome />
                </LeadWizardProvider>
              </RoleGuard>
            </ProtectedRoute>
          }
        />
        <Route
          path="/add-lead/buyer"
          element={
            <ProtectedRoute>
              <RoleGuard path="/add-lead">
                <LeadWizardProvider>
                  <AddLeadBuyer />
                </LeadWizardProvider>
              </RoleGuard>
            </ProtectedRoute>
          }
        />
        <Route
          path="/add-lead/seller"
          element={
            <ProtectedRoute>
              <RoleGuard path="/add-lead">
                <LeadWizardProvider>
                  <AddLeadSeller />
                </LeadWizardProvider>
              </RoleGuard>
            </ProtectedRoute>
          }
        />
        <Route
          path="/add-lead/rental"
          element={
            <ProtectedRoute>
              <RoleGuard path="/add-lead">
                <LeadWizardProvider>
                  <AddLeadRental />
                </LeadWizardProvider>
              </RoleGuard>
            </ProtectedRoute>
          }
        />
        <Route
          path="/add-lead/lease"
          element={
            <ProtectedRoute>
              <RoleGuard path="/add-lead">
                <LeadWizardProvider>
                  <AddLeadLease />
                </LeadWizardProvider>
              </RoleGuard>
            </ProtectedRoute>
          }
        />
        <Route
          path="/pending-leads/:source"
          element={
            <ProtectedRoute>
              <RoleGuard path="/pending-leads">
                <LeadSourceView />
              </RoleGuard>
            </ProtectedRoute>
          }
        />
        <Route
          path="/pending-leads"
          element={
            <ProtectedRoute>
              <RoleGuard path="/pending-leads">
                <PendingLeads />
              </RoleGuard>
            </ProtectedRoute>
          }
        />
        <Route
          path="/completed-leads/:source"
          element={
            <ProtectedRoute>
              <RoleGuard path="/completed-leads">
                <LeadSourceView />
              </RoleGuard>
            </ProtectedRoute>
          }
        />
        <Route
          path="/completed-leads"
          element={
            <ProtectedRoute>
              <RoleGuard path="/completed-leads">
                <CompletedLeads />
              </RoleGuard>
            </ProtectedRoute>
          }
        />
        <Route
          path="/leads"
          element={
            <ProtectedRoute>
              <RoleGuard path="/leads">
                <LeadsPage />
              </RoleGuard>
            </ProtectedRoute>
          }
        />
        <Route
          path="/properties"
          element={
            <ProtectedRoute>
              <RoleGuard path="/properties">
                <PropertiesPage />
              </RoleGuard>
            </ProtectedRoute>
          }
        />
        <Route
          path="/sitevisits"
          element={
            <ProtectedRoute>
              <RoleGuard path="/sitevisits">
                <SiteVisitsPage />
              </RoleGuard>
            </ProtectedRoute>
          }
        />
        <Route
          path="/sitevisits/assign"
          element={
            <ProtectedRoute>
              <RoleGuard path="/sitevisits/assign">
                <AssignVisitPage />
              </RoleGuard>
            </ProtectedRoute>
          }
        />
        <Route
          path="/sitevisits/:id/outcome"
          element={
            <ProtectedRoute>
              <RoleGuard path="/sitevisits/:id/outcome">
                <VisitOutcomePage />
              </RoleGuard>
            </ProtectedRoute>
          }
        />
        <Route
          path="/payments"
          element={
            <ProtectedRoute>
              <RoleGuard path="/payments">
                <PaymentsPage />
              </RoleGuard>
            </ProtectedRoute>
          }
        />
        <Route
          path="/evaluations"
          element={
            <ProtectedRoute>
              <RoleGuard path="/evaluations">
                <PropertyEvaluations />
              </RoleGuard>
            </ProtectedRoute>
          }
        />
        <Route
          path="/approvals"
          element={
            <ProtectedRoute>
              <RoleGuard path="/approvals">
                <OpsHeadApprovals />
              </RoleGuard>
            </ProtectedRoute>
          }
        />
        <Route
          path="/documents"
          element={
            <ProtectedRoute>
              <RoleGuard path="/documents">
                <DocumentVerification />
              </RoleGuard>
            </ProtectedRoute>
          }
        />
        <Route
          path="/escalations"
          element={
            <ProtectedRoute>
              <RoleGuard path="/escalations">
                <Escalations />
              </RoleGuard>
            </ProtectedRoute>
          }
        />
        <Route
          path="/users"
          element={
            <ProtectedRoute>
              <RoleGuard path="/users">
                <UsersPage />
              </RoleGuard>
            </ProtectedRoute>
          }
        />
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}
