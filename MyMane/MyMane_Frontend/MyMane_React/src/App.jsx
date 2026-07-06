import { BrowserRouter as Router, Routes, Route, Navigate, useParams, useLocation } from 'react-router-dom'
import { useLayoutEffect, useEffect, useRef } from 'react'
import Login from './pages/Login'
import Signup from './pages/Signup'
import PasswordSetup from './pages/PasswordSetup'
import PostProperty from './pages/PostProperty'
import PostRequirement from './pages/PostRequirement'
import AddProperty from './pages/AddProperty';
import PreferencesPage from './pages/PreferencesPage' 
import AddPhotos from './pages/AddPhotos';
import Home from './pages/Home';
import MapSearch from './pages/MapSearch';
import SearchResults from './pages/SearchResults';
import MobileSearchFilters from './pages/MobileSearchFilters';
import Blog from './pages/Blog';
import BlogDetail from './pages/BlogDetail';
import PropertyDetails from './pages/PropertyDetails';
import HomeMasterLayout from './components/Layout/HomeMasterLayout';
import GMaps from './pages/GMaps';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminLogin from './pages/admin/AdminLogin';
import AdminRoute from './components/admin/AdminRoute';
import WhatsAppChat from './pages/WhatsAppChat';
import Terms from './components/Footer/Terms';
import Privacy from './components/Footer/Privacy';
import Cookies from './components/Footer/Cookies';
import HelpCenter from './components/Footer/HelpCenter';
import FAQs from './components/Footer/FAQs';
import ContactUs from './components/Footer/ContactUs';
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { CityProvider } from './context/CityContext';
import SiteGovernance from './components/SiteGovernance';
import SeoManager from './components/SeoManager';

const slugToLabel = (value = "") =>
  value
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");

const LegacyHomeRedirect = ({ search = "" }) => (
  <Navigate to={`/home${search}`} replace />
);

const LegacyParamRedirect = ({ buildSearch }) => {
  const params = useParams();
  return <Navigate to={`/home${buildSearch(params)}`} replace />;
};

const ScrollToTop = () => {
  const { pathname } = useLocation();
  const lastLog = useRef({ path: "", time: 0 });
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, [pathname]);
  useEffect(() => {
    if (pathname === "/" || pathname.startsWith("/admin")) return;
    const now = Date.now();
    if (pathname === lastLog.current.path && now - lastLog.current.time < 3000) return;
    lastLog.current = { path: pathname, time: now };
    let userId = null;
    try {
      const user = JSON.parse(localStorage.getItem("currentUser"));
      if (user) userId = user.Id ?? user.id ?? user.user_Id ?? user.userId ?? null;
    } catch {}
    fetch("/api/visits/log", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pageUrl: pathname, userId })
    }).catch(() => {});
  }, [pathname]);
  return null;
};

const App = () => {
  return (
    <Router>
      <ScrollToTop />
      <SiteGovernance />
      <SeoManager />
      <Routes>
        <Route path="/" element={<Navigate to="/home" />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/password-setup" element={<PasswordSetup />} />
        <Route path="/post-property" element={<PostProperty />} />
        <Route path="/post-requirement" element={<PostRequirement />} />
        <Route path="/addproperty" element={<AddProperty />} />
        <Route path="/preferences" element={<PreferencesPage />} />
        <Route path="/addphotos" element={<AddPhotos />} />
        <Route path="/property/:id" element={<PropertyDetails />} />
        <Route element={<HomeMasterLayout />}>
          <Route path="/search-results" element={<SearchResults />} />
          <Route path="/blog" element={<Blog />} />
          <Route path="/blog/:id" element={<BlogDetail />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/cookies" element={<Cookies />} />
          <Route path="/help-center" element={<HelpCenter />} />
          <Route path="/faqs" element={<FAQs />} />
          <Route path="/contact-us" element={<ContactUs />} />
        </Route>
        <Route path="/home" element={<Home />} />
        <Route path="/map-search" element={<MapSearch />} />
        <Route path="/mobile-search" element={<MobileSearchFilters />} />
        <Route path="/profile" element={<Home />} />
        <Route path="/wishlist" element={<Home />} />
        <Route path="/notifications" element={<Home />} />
        <Route path="/property" element={<LegacyHomeRedirect />} />
        <Route path="/properties" element={<LegacyHomeRedirect />} />
        <Route path="/for-rent" element={<LegacyHomeRedirect search="?listing=rent" />} />

        <Route
          path="/city/:slug"
          element={
            <LegacyParamRedirect
              buildSearch={({ slug }) => `?city=${encodeURIComponent(slugToLabel(slug))}`}
            />
          }
        />
        <Route
          path="/area/:slug"
          element={
            <LegacyParamRedirect
              buildSearch={({ slug }) => `?area=${encodeURIComponent(slugToLabel(slug))}`}
            />
          }
        />
        <Route
          path="/feature/:slug"
          element={
            <LegacyParamRedirect
              buildSearch={({ slug }) => `?feature=${encodeURIComponent(slugToLabel(slug))}`}
            />
          }
        />
        <Route path="/gmaps" element={<GMaps />} />
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route
          path="/admindashboard"
          element={
            <AdminRoute>
              <AdminDashboard />
            </AdminRoute>
          }
        />
        <Route
          path="/admin/properties/:id"
          element={
            <AdminRoute>
              <PropertyDetails isAdmin={true} />
            </AdminRoute>
          }
        />
        <Route path="/whatsapp-chat" element={<WhatsAppChat />} />
        <Route path="/login-or-register" element={<Navigate to="/login" replace />} />
        <Route path="*" element={<Navigate to="/home" replace />} />
      </Routes>
      <ToastContainer position="top-right" autoClose={3000} />
    </Router>
  );
};

const AppWithProviders = () => (
  <CityProvider>
    <App />
  </CityProvider>
);

export default AppWithProviders;
