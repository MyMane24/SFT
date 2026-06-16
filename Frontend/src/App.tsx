import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { useAuth } from './hooks/useAuth';
import { SiteLayout } from './components/SiteLayout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import LeadsPage from './pages/Leads';
import PropertiesPage from './pages/Properties';
import SiteVisitsPage from './pages/SiteVisits';
import PaymentsPage from './pages/Payments';
import PropertyEvaluations from './pages/PropertyEvaluations';
import OpsHeadApprovals from './pages/OpsHeadApprovals';
import DocumentVerification from './pages/DocumentVerification';
import Escalations from './pages/Escalations';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { token } = useAuth();
  return token ? <>{children}</> : <Navigate to="/login" replace />;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<SiteLayout />}>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/leads" element={<ProtectedRoute><LeadsPage /></ProtectedRoute>} />
        <Route path="/properties" element={<ProtectedRoute><PropertiesPage /></ProtectedRoute>} />
        <Route path="/sitevisits" element={<ProtectedRoute><SiteVisitsPage /></ProtectedRoute>} />
        <Route path="/payments" element={<ProtectedRoute><PaymentsPage /></ProtectedRoute>} />
        <Route path="/evaluations" element={<ProtectedRoute><PropertyEvaluations /></ProtectedRoute>} />
        <Route path="/approvals" element={<ProtectedRoute><OpsHeadApprovals /></ProtectedRoute>} />
        <Route path="/documents" element={<ProtectedRoute><DocumentVerification /></ProtectedRoute>} />
        <Route path="/escalations" element={<ProtectedRoute><Escalations /></ProtectedRoute>} />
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
