import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import '../../styles/AdminDashboard.css';
import AdminUsers from './AdminUsers';
import AdminProperties from "./AdminProperties";
import AdminDrafts from "./AdminDrafts";
import { 
  FaWhatsapp, 
  FaBars, 
  FaTimes, 
  FaBell,
  FaTachometerAlt,
  FaUsers,
  FaHome,
  FaFileAlt,
  FaClipboardList,
  FaChartBar,
  FaEye,
  FaClock,
  FaCheckCircle,
  FaTimesCircle,
  FaTag,
  FaCalendarWeek,
  FaCalendarAlt,
  FaUserCheck
} from "react-icons/fa"; 
import * as signalR from "@microsoft/signalr";
import AdminApprovedCharts from "./AdminApprovedCharts";
import AdminBlogs from "./AdminBlogs";
import ConfirmModal from "../../Modal/ConfirmModal";
import AdminRequirements from "./AdminRequirements";

import { PROPERTY_TYPE_MAP } from "../../constants/enums";

const API_BASE = "/api";
const SIGNALR_HUB_URL = import.meta.env.VITE_SIGNALR_HUB_URL || "/hubs/whatsapp";
const fetchJson = async (url, options = {}) => {
  const merged = { credentials: "include", ...options };
  const res = await fetch(url, merged);
  if (res.status === 401 || res.status === 403) {
    const refreshRes = await fetch('/api/auth/refresh', { method: 'POST', credentials: 'include' });
    if (refreshRes.ok) {
      const retryRes = await fetch(url, merged);
      if (retryRes.status === 401 || retryRes.status === 403) {
        const err = new Error("Unauthorized");
        err.status = retryRes.status;
        throw err;
      }
      if (!retryRes.ok) throw new Error(`Failed: ${url}`);
      if (retryRes.status === 204) return null;
      return retryRes.json();
    }
    const err = new Error("Unauthorized");
    err.status = res.status;
    throw err;
  }
  if (!res.ok) throw new Error(`Failed: ${url}`);
  if (res.status === 204) return null;
  return res.json();
};

const toUtcDate = (timestamp) => {
  if (!timestamp) return null;
  if (timestamp instanceof Date) return timestamp;
  if (typeof timestamp === "string") {
    const hasTz = /[zZ]|[+-]\d{2}:?\d{2}$/.test(timestamp);
    return new Date(hasTz ? timestamp : `${timestamp}Z`);
  }
  return new Date(timestamp);
};

const formatTimeAgo = (timestamp) => {
  const dt = toUtcDate(timestamp);
  if (!dt) return "just now";
  const time = dt.getTime();
  if (Number.isNaN(time)) return "just now";
  const diffMs = Date.now() - time;
  const seconds = Math.floor(diffMs / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min${minutes === 1 ? "" : "s"} ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} day${days === 1 ? "" : "s"} ago`;
  return new Date(time).toLocaleDateString();
};

// --- Chart Components ---
const PieChart = ({ data, colors, title }) => {
  if (!data || data.length === 0) {
    return (
      <div className="chart-container">
        <h4>{title}</h4>
        <div className="chart-empty">No data</div>
      </div>
    );
  }
  const total = data.reduce((sum, d) => sum + (d.value || 0), 0);
  if (total === 0) return null;
  let cumulative = 0;
  const gradientStops = [];
  data.forEach((entry, index) => {
    const value = entry.value || 0;
    if (value <= 0) return;
    const percent = (value / total) * 100;
    const start = cumulative;
    const end = cumulative + percent;
    const color = colors[index % colors.length];
    gradientStops.push(`${color} ${start}% ${end}%`);
    cumulative = end;
  });
  const pieStyle = gradientStops.length
    ? { background: `conic-gradient(${gradientStops.join(", ")})` }
    : { background: "#e0e0e0" };

  return (
    <div className="chart-container">
      <h4>{title}</h4>
      <div className="pie-chart">
        <div className="pie-chart-visual">
          <div className="pie-chart-svg" style={pieStyle}></div>
          <div className="pie-chart-center">
             <span>Total</span>
             <strong>{total}</strong>
          </div>
        </div>
        <div className="pie-legend">
          {data.map((entry, index) => (
            <div key={index} className="legend-item">
              <div 
                className="legend-color" 
                style={{ backgroundColor: colors[index % colors.length] }}
              />
              <span>{entry.name}</span>
              <strong>{Math.round((entry.value / total) * 100)}%</strong>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const BarChart = ({ data, title, color }) => {
  if (!data || data.length === 0) {
    return (
      <div className="chart-container">
        <h4>{title}</h4>
        <div className="chart-empty">No data</div>
      </div>
    );
  }
  const maxValue = Math.max(...data.map(d => d.value || 0));
  if (maxValue === 0) return null;

  return (
    <div className="chart-container">
      <h4>{title}</h4>
      <div className="bar-chart">
        {data.map((item, index) => {
          const height = maxValue > 0 ? (item.value / maxValue) * 100 : 0;
          return (
            <div key={index} className="bar-container">
              <div
                className="bar"
                style={{ height: `${height}%`, backgroundColor: color }}
              />
              <span className="bar-label">{item.name}</span>
              <span className="bar-value">{item.value}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const LineChart = ({ data, title, color }) => {
  if (!data || data.length < 2) {
    return (
      <div className="chart-container">
        <h4>{title}</h4>
        <div className="chart-empty">Not enough data</div>
      </div>
    );
  }
  const maxValue = Math.max(...data.map(d => d.value || 0));
  if (maxValue === 0) return null;

  return (
    <div className="chart-container">
      <h4>{title}</h4>
      <div className="line-chart">
        <svg viewBox="0 0 300 150" className="line-chart-svg" preserveAspectRatio="none">
           <path
            d={data.map((point, index) => {
              const x = (index * 300) / (data.length - 1);
              const y = 150 - (point.value / maxValue) * 150;
              return `${index === 0 ? 'M' : 'L'} ${x} ${y}`;
            }).join(' ')}
            stroke={color}
            strokeWidth="2"
            fill="none"
          />
          {data.map((point, index) => {
            const x = (index * 300) / (data.length - 1);
            const y = 150 - (point.value / maxValue) * 150;
            return (
              <circle key={index} cx={x} cy={y} r="4" fill={color} />
            );
          })}
        </svg>
        <div className="line-chart-labels">
            {/* Show all labels, not just start/end */}
            {data.map((d, i) => (
                <span key={i} className="line-label">{d.name}</span>
            ))}
        </div>
      </div>
    </div>
  );
};

// --- Main Dashboard Component ---
const AdminDashboard = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeSection, setActiveSection] = useState('dashboard');
  
  // Mobile Sidebar State
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const [stats, setStats] = useState({
    totalProperties: null,
    pendingApprovals: null,
    totalUsers: null,
    approvedProperties: null,
    rejectedProperties: null,
    soldProperties: null,
    draftProperties: null
  });
  const [statTrends, setStatTrends] = useState({
    totalProperties: null,
    pendingApprovals: null,
    totalUsers: null,
    approvedProperties: null,
    rejectedProperties: null,
    soldProperties: null,
    draftProperties: null
  });

  // Chart data states
  const [propertyTypeData, setPropertyTypeData] = useState([]);
  const [userGrowthData, setUserGrowthData] = useState([]);
  const [locationData, setLocationData] = useState([]);
  const [approvalStatusData, setApprovalStatusData] = useState([]);
  const [userRoleData, setUserRoleData] = useState([]);
  const [listingStatusData, setListingStatusData] = useState([]);
  const [listingTypeData, setListingTypeData] = useState([]);
  const [requirementListingTypeData, setRequirementListingTypeData] = useState([]);
  const [savesTrendData, setSavesTrendData] = useState([]);
  const [reviewsDistributionData, setReviewsDistributionData] = useState([]);
  const [topSavedData, setTopSavedData] = useState([]);
  const [visitorStats, setVisitorStats] = useState(null);

  const [propertyStatusFilter, setPropertyStatusFilter] = useState("");
  const [propertyListingTypeFilter, setPropertyListingTypeFilter] = useState("");
  const [propertyTypeFilters, setPropertyTypeFilters] = useState([]);
  const [propertyFilterResetToken, setPropertyFilterResetToken] = useState(0);
  
  const [recentActivity, setRecentActivity] = useState([]);
  const [hasUnreadActivity, setHasUnreadActivity] = useState(false);
  const [lastActivityId, setLastActivityId] = useState(null);
  const [pendingClearAll, setPendingClearAll] = useState(false);
  const [pendingClearId, setPendingClearId] = useState(null);
  const [pendingScrollToActivity, setPendingScrollToActivity] = useState(false);
  const recentActivityRef = useRef(null);
  const connectionRef = useRef(null);
  const startPromiseRef = useRef(null);
  const stopRequestedRef = useRef(false);
  
  // Chat notification states
  const [unreadMessageCount, setUnreadMessageCount] = useState(0);

  const handleSectionChange = (section) => {
    setActiveSection(section);
    setIsSidebarOpen(false);
  };

  const normalizeStatus = (value) => {
    if (!value) return "";
    const normalized = String(value).trim().toLowerCase();
    if (!normalized) return "";
    if (normalized === "pending") return "Pending";
    if (normalized === "approved") return "Approved";
    if (normalized === "rejected") return "Rejected";
    if (normalized === "sold") return "Sold";
    return value;
  };

  const normalizeListingType = (value) => {
    if (!value) return "";
    const normalized = String(value).trim().toLowerCase();
    if (normalized === "1") return "rent";
    if (normalized === "2") return "lease";
    if (normalized === "3") return "sale";
    return normalized;
  };

  const normalizePropertyType = (value) => {
    if (!value) return "";
    const raw = String(value).trim().toLowerCase();
    const mapped = PROPERTY_TYPE_MAP[raw] ?? raw;
    const labels = {
      "1": "House",
      "2": "Shop",
      "3": "Commercial",
      "4": "PG",
      "house_flat": "House",
      "shop": "Shop",
      "commercial_land": "Commercial",
      "pg": "PG"
    };
    return labels[mapped] || labels[raw] || "";
  };

  const openPropertiesSection = (status) => {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set("section", "properties");
    if (status) {
      nextParams.set("status", status);
    } else {
      nextParams.delete("status");
    }
    nextParams.delete("listingType");
    nextParams.delete("propertyType");
    setSearchParams(nextParams);
    handleSectionChange("properties");
  };

  const handleAuthError = (err) => {
    if (err?.status === 401 || err?.status === 403) {
      localStorage.removeItem("adminUser");
      navigate("/admin/login", { replace: true });
      return true;
    }
    return false;
  };

  const handleLogout = async () => {
    try {
      await fetch(`${API_BASE}/auth/logout`, { method: "POST", credentials: "include" });
    } catch (err) {
      /* noop */
    }
    localStorage.removeItem("adminUser");
    navigate("/admin/login");
  };

  const clearAllActivity = async () => {
    try {
      await fetchJson(`${API_BASE}/admin/activities/clear`, { method: "DELETE" });
      setRecentActivity([]);
      setHasUnreadActivity(false);
    } catch (err) {
      if (handleAuthError(err)) return;
      console.error("Failed to clear activities", err);
    }
  };

  const clearActivityItem = async (id) => {
    try {
      await fetchJson(`${API_BASE}/admin/activities/${id}`, { method: "DELETE" });
      setRecentActivity((prev) => prev.filter((a) => a.id !== id));
    } catch (err) {
      if (handleAuthError(err)) return;
      console.error("Failed to clear activity", err);
    }
  };

  const scrollToRecentActivity = () => {
    if (activeSection !== "dashboard") {
      setPendingScrollToActivity(true);
      handleSectionChange("dashboard");
      return;
    }
    if (recentActivityRef.current) {
      recentActivityRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
      setHasUnreadActivity(false);
    }
  };

  useEffect(() => {
    const loadUnreadCount = async () => {
      try {
        const res = await fetch(`${API_BASE}/whatsapp/unread-count`, { credentials: "include" });
        if (res.status === 401 || res.status === 403) {
          handleAuthError({ status: res.status });
          return;
        }
        if (!res.ok) return;
        const data = await res.json();
        setUnreadMessageCount(data.count || 0);
      } catch (err) {
        console.error("Failed to load unread count", err);
      }
    };
    loadUnreadCount();
    const interval = setInterval(loadUnreadCount, 15000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (connectionRef.current) return;

    stopRequestedRef.current = false;

    const connection = new signalR.HubConnectionBuilder()
      .withUrl(SIGNALR_HUB_URL, {
        withCredentials: true
      })
      .withAutomaticReconnect()
      .build();

    connectionRef.current = connection;

    const startPromise = connection.start()
      .then(() => {
        if (stopRequestedRef.current) {
          return connection.stop();
        }
        console.log("SignalR connected");
        return null;
      })
      .catch(err => {
        if (stopRequestedRef.current) return;
        const message = String(err?.message || "");
        if (
          err?.name === "AbortError" ||
          message.includes("stopped during negotiation") ||
          message.includes("stop() was called")
        ) {
          return;
        }
        console.error("SignalR error:", err);
      })
      .finally(() => {
        startPromiseRef.current = null;
      });

    startPromiseRef.current = startPromise;

    const handleNewMessage = async () => {
      setUnreadMessageCount(prev => prev + 1);

      try {
        const latest = await fetchJson(`${API_BASE}/admin/activities?limit=1`);
        const latestItem = Array.isArray(latest) ? latest[0] : null;
        if (!latestItem) return;

        const normalized = {
          id: latestItem.id ?? latestItem.Id,
          type: latestItem.type ?? latestItem.Type ?? "Activity",
          message: latestItem.message ?? latestItem.Message ?? "",
          time: formatTimeAgo(latestItem.createdAt ?? latestItem.created_At ?? latestItem.Created_At),
          phone: latestItem.phone ?? latestItem.phone_number ?? latestItem.Phone_Number ?? null,
          isRead: latestItem.isRead ?? latestItem.Is_Read ?? false
        };

        setRecentActivity(prev => {
          if (prev.some(a => a.id === normalized.id)) return prev;
          return [normalized, ...prev].slice(0, 8);
        });
        if (normalized.id) {
          setLastActivityId(normalized.id);
        }
        setHasUnreadActivity(true);
      } catch (err) {
        if (handleAuthError(err)) return;
        console.error("Failed to refresh activity", err);
      }
    };

    connection.on("NewMessage", handleNewMessage);
    connection.on("MessagesRead", (payload) => {
      const phone = payload?.phone;
      if (!phone) return;
      setRecentActivity(prev =>
        prev.filter(item => !(item.type === "WhatsApp" && item.phone === phone))
      );
    });

    return () => {
      stopRequestedRef.current = true;
      const conn = connectionRef.current;
      connectionRef.current = null;
      if (!conn) return;
      conn.off("NewMessage", handleNewMessage);
      conn.off("MessagesRead");
      if (startPromiseRef.current) {
        startPromiseRef.current.finally(() => conn.stop().catch(() => {}));
      } else {
        conn.stop().catch(() => {});
      }
    };
  }, []);

  const chartColors = ['#4CAF50', '#2196F3', '#FF9800', '#9C27B0', '#F44336', '#607D8B'];
  const formatPropertyTypeLabel = (value) => {
    const mapped = PROPERTY_TYPE_MAP[String(value)] ?? value;
    return String(mapped)
      .replace(/_/g, " ")
      .replace(/\b\w/g, (char) => char.toUpperCase());
  };
  const formatEnumLabel = (value) => {
    if (value == null) return "";
    return String(value)
      .replace(/_/g, " ")
      .replace(/\b\w/g, (char) => char.toUpperCase());
  };

  useEffect(() => {
    const loadDashboardData = async () => {
      try {
        const overview = await fetchJson(`${API_BASE}/admin/stats/overview`);
        let trends = null;
        try {
          trends = await fetchJson(`${API_BASE}/admin/stats/overview-trends`);
        } catch (trendErr) {
          console.error("Admin dashboard trends load failed:", trendErr);
        }

        setStats({
          totalProperties: overview.totalProperties,
          pendingApprovals: overview.pendingProperties,
          totalUsers: overview.totalUsers,
          approvedProperties: overview.approvedProperties,
          rejectedProperties: overview.rejectedProperties,
          soldProperties: overview.soldProperties,
          draftProperties: overview.draftProperties
        });
        setStatTrends({
          totalProperties: trends?.totalProperties ?? null,
          pendingApprovals: trends?.pendingApprovals ?? null,
          totalUsers: trends?.totalUsers ?? null,
          approvedProperties: trends?.approved ?? null,
          rejectedProperties: trends?.rejected ?? null,
          soldProperties: trends?.sold ?? null,
          draftProperties: trends?.draft ?? null
        });

        const propertyTypes = (await fetchJson(`${API_BASE}/admin/stats/listings-by-type`)) || [];
        setPropertyTypeData(
          propertyTypes.map(p => ({
            name: formatPropertyTypeLabel(p.label),
            value: p.value
          }))
        );

        setApprovalStatusData([
          { name: "Approved", value: overview.approvedProperties },
          { name: "Pending", value: overview.pendingProperties },
          { name: "Rejected", value: overview.rejectedProperties }
        ]);

        const roleData = [
          { name: "Owners", value: overview.sellers ?? 0 },
          { name: "Users", value: overview.buyers ?? 0 }
        ];
        setUserRoleData(roleData);

        const userGrowth = (await fetchJson(`${API_BASE}/admin/stats/user-growth`)) || [];
        setUserGrowthData(userGrowth.map(u => ({ name: u.period, value: u.count })));

        const locations = (await fetchJson(`${API_BASE}/admin/stats/properties-by-location`)) || [];
        setLocationData(locations.map(l => ({ name: l.label, value: l.value })));

        const listingStatus = (await fetchJson(`${API_BASE}/admin/stats/listings-by-status`)) || [];
        const statusOrder = ["Approved", "Pending", "Rejected", "Sold"];
        const formattedStatus = listingStatus
          .map(s => ({ name: formatEnumLabel(s.label), value: s.value }))
          .sort((a, b) => {
            const aIndex = statusOrder.indexOf(a.name);
            const bIndex = statusOrder.indexOf(b.name);
            const safeA = aIndex === -1 ? Number.MAX_SAFE_INTEGER : aIndex;
            const safeB = bIndex === -1 ? Number.MAX_SAFE_INTEGER : bIndex;
            return safeA - safeB;
          });
        setListingStatusData(formattedStatus);

        const listingTypes = (await fetchJson(`${API_BASE}/admin/stats/listings-by-listing-type`)) || [];
        const listingTypeOrder = ["Rent", "Lease", "Sale"];
        const formattedListingTypes = listingTypes
          .map(t => ({ name: formatEnumLabel(t.label), value: t.value }))
          .sort((a, b) => {
            const aIndex = listingTypeOrder.indexOf(a.name);
            const bIndex = listingTypeOrder.indexOf(b.name);
            const safeA = aIndex === -1 ? Number.MAX_SAFE_INTEGER : aIndex;
            const safeB = bIndex === -1 ? Number.MAX_SAFE_INTEGER : bIndex;
            return safeA - safeB;
          });
        setListingTypeData(formattedListingTypes);

        const requirementListingTypes =
          (await fetchJson(`${API_BASE}/admin/stats/requirements-by-listing-type`)) || [];
        const formattedRequirementTypes = requirementListingTypes
          .map(r => ({ name: formatEnumLabel(r.label), value: r.value }))
          .sort((a, b) => {
            const aIndex = listingTypeOrder.indexOf(a.name);
            const bIndex = listingTypeOrder.indexOf(b.name);
            const safeA = aIndex === -1 ? Number.MAX_SAFE_INTEGER : aIndex;
            const safeB = bIndex === -1 ? Number.MAX_SAFE_INTEGER : bIndex;
            return safeA - safeB;
          });
        setRequirementListingTypeData(formattedRequirementTypes);

        const savesTrend = (await fetchJson(`${API_BASE}/admin/stats/saves-trend`)) || [];
        setSavesTrendData(savesTrend.map(s => ({ name: s.period, value: s.count })));

        const reviewsDistribution =
          (await fetchJson(`${API_BASE}/admin/stats/reviews-distribution`)) || [];
        setReviewsDistributionData(
          reviewsDistribution.map(r => ({ name: r.label, value: r.value }))
        );

        const topSaved = (await fetchJson(`${API_BASE}/admin/stats/top-saved-properties`)) || [];
        setTopSavedData(topSaved.map(t => ({ name: t.label, value: t.value })));

        const visits = await fetchJson(`${API_BASE}/admin/visits/stats`);
        setVisitorStats(visits);
      } catch (err) {
        if (handleAuthError(err)) return;
        console.error("Admin dashboard load failed:", err);
        // Fallbacks
        setStatTrends({
          totalProperties: null,
          pendingApprovals: null,
          totalUsers: null,
          approvedProperties: null,
          rejectedProperties: null,
          soldProperties: null,
          draftProperties: null
        });
        setPropertyTypeData([]);
        setLocationData([]);
        setUserGrowthData([]);
        setUserRoleData([]);
        setListingStatusData([]);
        setListingTypeData([]);
        setRequirementListingTypeData([]);
        setSavesTrendData([]);
        setReviewsDistributionData([]);
        setTopSavedData([]);
        setVisitorStats(null);
      }
    };

    const loadRecentActivity = async () => {
      try {
        const activity = await fetchJson(`${API_BASE}/admin/activities?limit=8`);
        const normalized = (activity || []).map((a) => ({
          id: a.id ?? a.Id,
          type: a.type ?? a.Type ?? "Activity",
          message: a.message ?? a.Message ?? "",
          time: formatTimeAgo(a.createdAt ?? a.created_At ?? a.Created_At),
          phone: a.phone ?? a.phone_number ?? a.Phone_Number ?? null,
          isRead: a.isRead ?? a.Is_Read ?? false
        }));
        setRecentActivity(normalized);
        const latestId = normalized[0]?.id ?? null;
        setLastActivityId(latestId);
      } catch (err) {
        if (handleAuthError(err)) return;
        console.error("Admin activity load failed:", err);
        setRecentActivity([]);
        setHasUnreadActivity(false);
      }
    };

    loadDashboardData();
    loadRecentActivity();
  }, []);

  useEffect(() => {
    if (!recentActivityRef.current) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setHasUnreadActivity(false);
        }
      },
      { threshold: 0.2 }
    );
    observer.observe(recentActivityRef.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!pendingScrollToActivity) return;
    if (activeSection !== "dashboard") return;
    if (!recentActivityRef.current) return;
    recentActivityRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    setHasUnreadActivity(false);
    setPendingScrollToActivity(false);
  }, [pendingScrollToActivity, activeSection]);

  useEffect(() => {
    const pollLatestActivity = async () => {
      try {
        const latest = await fetchJson(`${API_BASE}/admin/activities?limit=1`);
        const latestItem = Array.isArray(latest) ? latest[0] : null;
        const latestId = latestItem?.id ?? latestItem?.Id ?? null;
        if (latestId && lastActivityId && latestId > lastActivityId) {
          setHasUnreadActivity(true);
        }
      } catch (err) {
        if (handleAuthError(err)) return;
        console.error("Admin activity poll failed:", err);
      }
    };

    if (!lastActivityId) return;
    const interval = setInterval(pollLatestActivity, 15000);
    return () => clearInterval(interval);
  }, [lastActivityId]);

  useEffect(() => {
    const section = searchParams.get("section");
    if (section && section !== activeSection) {
      setActiveSection(section);
    }
    if (section === "properties") {
      const status = normalizeStatus(searchParams.get("status"));
      const listingType = normalizeListingType(searchParams.get("listingType"));
      const propertyType = normalizePropertyType(searchParams.get("propertyType"));

      setPropertyStatusFilter(status);
      setPropertyListingTypeFilter(listingType);
      setPropertyTypeFilters(propertyType ? [propertyType] : []);
      setPropertyFilterResetToken((prev) => prev + 1);
    }
  }, [searchParams]);

  const hasUnreadWhatsApp = recentActivity.some(
    (activity) => activity.type === "WhatsApp" && activity.isRead === false
  );
  const showActivityBadge = hasUnreadActivity || hasUnreadWhatsApp;

  const StatCard = ({ title, value, icon, color, trend, onClick }) => {
    const delta = trend?.delta ?? 0;
    const direction = delta > 0 ? "up" : delta < 0 ? "down" : "flat";
    const percentChange = trend?.percentChange;
    const percentLabel =
      percentChange == null
        ? "—"
        : `${Math.abs(percentChange).toLocaleString(undefined, { maximumFractionDigits: 1 })}%`;
    const trendSymbol = direction === "up" ? "▲" : direction === "down" ? "▼" : "•";

    const handleKeyDown = (event) => {
      if (!onClick) return;
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        onClick();
      }
    };

    return (
      <div
        className={`stat-card${onClick ? " clickable" : ""}`}
        onClick={onClick}
        onKeyDown={handleKeyDown}
        role={onClick ? "button" : undefined}
        tabIndex={onClick ? 0 : undefined}
      >
        <div className="stat-icon" style={{ backgroundColor: color }}>
          {icon}
        </div>
        <div className="stat-content">
          <h3>
            {value == null
              ? "—"
              : typeof value === "number"
              ? value.toLocaleString()
              : value}
          </h3>
          <p>{title}</p>
          {trend && (
            <div className={`stat-trend ${direction}`}>
              {trendSymbol} {percentLabel}
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderSection = () => {
    switch (activeSection) {
      case 'dashboard':
        return (
          <div className="dashboard-content">
            <div className="stats-grid">
              <StatCard
                title="Total Properties"
                value={stats.totalProperties}
                icon={<FaHome />}
                color="#4CAF50"
                trend={statTrends.totalProperties}
                onClick={() => openPropertiesSection("")}
              />
              <StatCard
                title="Pending Approvals"
                value={stats.pendingApprovals}
                icon={<FaClock />}
                color="#FF9800"
                trend={statTrends.pendingApprovals}
                onClick={() => openPropertiesSection("Pending")}
              />
              <StatCard
                title="Total Users"
                value={stats.totalUsers}
                icon={<FaUsers />}
                color="#2196F3"
                trend={statTrends.totalUsers}
                onClick={() => handleSectionChange("users")}
              />
              <StatCard
                title="Approved"
                value={stats.approvedProperties}
                icon={<FaCheckCircle />}
                color="#2E7D32"
                trend={statTrends.approvedProperties}
                onClick={() => openPropertiesSection("Approved")}
              />
              <StatCard
                title="Rejected"
                value={stats.rejectedProperties}
                icon={<FaTimesCircle />}
                color="#C62828"
                trend={statTrends.rejectedProperties}
                onClick={() => openPropertiesSection("Rejected")}
              />
              <StatCard
                title="Sold"
                value={stats.soldProperties}
                icon={<FaTag />}
                color="#6D4C41"
                trend={statTrends.soldProperties}
                onClick={() => openPropertiesSection("Sold")}
              />
              <StatCard
                title="Draft"
                value={stats.draftProperties}
                icon={<FaFileAlt />}
                color="#5C6BC0"
                trend={statTrends.draftProperties}
                onClick={() => handleSectionChange("Drafts")}
              />
            </div>

            {visitorStats && (
              <>
                <h3 style={{ margin: "24px 0 12px" }}>Visitors</h3>
                <div className="stats-grid">
                  <StatCard title="Visits Today" value={visitorStats.today} icon={<FaEye />} color="#4CAF50" />
                  <StatCard title="This Month" value={visitorStats.thisMonth} icon={<FaCalendarAlt />} color="#FF9800" />
                  <StatCard title="Unique Today" value={visitorStats.uniqueToday} icon={<FaUserCheck />} color="#2E7D32" />
                  <StatCard title="Unique Month" value={visitorStats.uniqueThisMonth} icon={<FaUserCheck />} color="#E65100" />
                </div>
              </>
            )}

            <div className="charts-section">
             <AdminApprovedCharts />
              
              <div className="charts-grid">
                <div className="chart-card">
                  <BarChart data={propertyTypeData} title="Listings by Type" color="#FF5722" />
                </div>
                <div className="chart-card">
                  <PieChart
                    data={approvalStatusData}
                    colors={["#2E7D32", "#FF9800", "#C62828"]}
                    title="Approval Status"
                  />
                </div>
              </div>
            </div>

            <div className="content-grid">
              <div className="recent-activity" ref={recentActivityRef}>
                <div className="recent-activity-header">
                  <h3>Recent Activity</h3>
                  <div className="recent-activity-actions">
                    <button
                      className="activity-clear-btn"
                      onClick={() => setPendingClearAll(true)}
                      disabled={recentActivity.length === 0}
                    >
                      Clear All
                    </button>
                  </div>
                </div>
                <div className="activity-list">
                  {recentActivity.length === 0 ? (
                    <div className="activity-empty">
                      <span className="activity-type">All quiet</span>
                      <p>No recent activity yet.</p>
                      <span className="activity-time">Check back soon.</span>
                    </div>
                  ) : (
                    recentActivity.map(activity => (
                      <div key={activity.id} className="activity-item">
                        <button
                          className="activity-clear-btn item"
                          title="Clear"
                          onClick={() => setPendingClearId(activity.id)}
                        >
                          Clear
                        </button>
                        <span className="activity-type">{activity.type}</span>
                        <p>{activity.message}</p>
                        <span className="activity-time">{activity.time}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="quick-actions">
                <h3>Quick Actions</h3>
                <div className="action-buttons">
                  <button className="action-btn" onClick={() => handleSectionChange('properties')}>🏠 Manage Properties</button>
                  <button className="action-btn" onClick={() => handleSectionChange('users')}>👥 User Management</button>
                  <button className="action-btn" onClick={() => handleSectionChange('content')}>📝 Content Management</button>
                </div>
              </div>
            </div>
          </div>
        );
      case 'users': return <AdminUsers />;
      case 'properties':
        return (
          <AdminProperties
            initialStatus={propertyStatusFilter}
            initialListingType={propertyListingTypeFilter}
            initialPropertyTypes={propertyTypeFilters}
            resetToken={propertyFilterResetToken}
          />
        );
      case 'Drafts': return <AdminDrafts />;
      case 'blogs': return <AdminBlogs />;
      case 'requirements': return <AdminRequirements />;
      case 'analytics':
        return (
          <div className="section-content">
            <h2>Advanced Analytics</h2>
            <div className="analytics-grid">
               <div className="analytics-card">
                  <h3>Listings by Status</h3>
                  <PieChart
                    data={listingStatusData}
                    colors={["#2E7D32", "#FF9800", "#C62828", "#6D4C41"]}
                    title="Status Mix"
                  />
               </div>
               <div className="analytics-card">
                  <h3>Listings by Listing Type</h3>
                  <BarChart data={listingTypeData} title="Listing Types" color="#2196F3" />
               </div>
               <div className="analytics-card">
                  <h3>Requirements by Listing Type</h3>
                  <BarChart data={requirementListingTypeData} title="Demand (Listing Type)" color="#FF9800" />
               </div>
               <div className="analytics-card">
                  <h3>Properties by Location</h3>
                  <BarChart data={locationData} title="Top Cities" color="#4CAF50" />
               </div>
               <div className="analytics-card">
                  <h3>User Roles</h3>
                  <PieChart
                     data={userRoleData}
                     colors={chartColors}
                     title="User Types"
                  />
               </div>
               <div className="analytics-card">
                  <h3>User Growth</h3>
                  <LineChart data={userGrowthData} title="Monthly User Growth" color="#9C27B0" />
               </div>
               <div className="analytics-card">
                  <h3>Saves Trend</h3>
                  <LineChart data={savesTrendData} title="Saved Listings" color="#00C49F" />
               </div>
               <div className="analytics-card">
                  <h3>Reviews Distribution</h3>
                  <BarChart data={reviewsDistributionData} title="Ratings (1-5)" color="#FF5722" />
               </div>
               <div className="analytics-card">
                  <h3>Top Saved Listings</h3>
                  <BarChart data={topSavedData} title="Most Saved" color="#607D8B" />
               </div>
            </div>
          </div>
        );
      default:
        return (
          <div className="section-content">
            <h2>{activeSection.charAt(0).toUpperCase() + activeSection.slice(1)} Management</h2>
            <p>Coming soon...</p>
          </div>
        );
    }
  };

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: <FaTachometerAlt /> },
    { id: 'users', label: 'Users', icon: <FaUsers /> },
    { id: 'properties', label: 'Properties', icon: <FaHome /> },
    { id: 'Drafts', label: 'Drafts', icon: <FaFileAlt /> },
    { id: 'blogs', label: 'Blogs', icon: <FaClipboardList /> },
    { id: 'requirements', label: 'Requirements', icon: <FaClipboardList /> },

    { id: 'analytics', label: 'Analytics', icon: <FaChartBar /> }
  ];

  return (
    <div className="admin-dashboard">
      {/* Mobile Sidebar Overlay */}
      {isSidebarOpen && (
        <div className="sidebar-overlay" onClick={() => setIsSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <div className={`sidebar ${isSidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <h2>🏠 RealEstate Admin</h2>
          <button className="close-sidebar-btn" onClick={() => setIsSidebarOpen(false)}>
             <FaTimes />
          </button>
        </div>

        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <button
              key={item.id}
              className={`nav-item ${activeSection === item.id ? 'active' : ''}`}
              onClick={() => handleSectionChange(item.id)}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>
      </div>

      <div className="main-content">
        <header className="top-header">
          <div className="header-left">
            <button className="menu-toggle-btn" onClick={() => setIsSidebarOpen(true)}>
               <FaBars />
            </button>
            <h1>Admin Dashboard</h1>
          </div>
          <div className="header-right">
            <div className="user-menu">
              <button
                className="wa-chat-icon-btn"
                onClick={scrollToRecentActivity}
                title="Recent Activity"
              >
                <FaBell size={26} />
                {showActivityBadge && (
                  <span className="wa-badge wa-badge-dot" aria-label="New activity"></span>
                )}
              </button>
              {/* WhatsApp Icon Button - INCREASED SIZE TO 45 */}
              <button className="wa-chat-icon-btn" onClick={() => navigate("/whatsapp-chat")} title="WhatsApp Chats">
                <FaWhatsapp size={28} /> 
                {unreadMessageCount > 0 && <span className="wa-badge">{unreadMessageCount}</span>}
              </button>
              <span className="user-name">Welcome, Admin</span>
              <button className="logout-btn" onClick={handleLogout}>Logout</button>
            </div>
          </div>
        </header>
        {showActivityBadge && (
          <div className="admin-activity-pin" onClick={scrollToRecentActivity}>
            New update is available. Please refresh the page to view latest activity.
          </div>
        )}

        <div className="content-area">
          {renderSection()}
        </div>
      </div>

      <ConfirmModal
        open={pendingClearAll}
        title="Clear All Activity"
        message="Are you sure you want to delete all activity logs? This cannot be undone."
        onCancel={() => setPendingClearAll(false)}
        onConfirm={() => {
          setPendingClearAll(false);
          clearAllActivity();
        }}
        confirmText="Clear All"
        confirmClass="danger"
        cancelText="Cancel"
      />

      <ConfirmModal
        open={!!pendingClearId}
        title="Clear Activity"
        message="Are you sure you want to delete this activity log?"
        onCancel={() => setPendingClearId(null)}
        onConfirm={() => {
          const id = pendingClearId;
          setPendingClearId(null);
          if (id) clearActivityItem(id);
        }}
        confirmText="Clear"
        confirmClass="danger"
        cancelText="Cancel"
      />
    </div>
  );
};

export default AdminDashboard;
