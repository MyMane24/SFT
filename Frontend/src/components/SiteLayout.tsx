import React, { useEffect, useRef, useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import {
  LayoutDashboard,
  Users,
  UserCog,
  LogOut,
  Menu,
  X,
  ChevronRight,
  MessageCircle,
  PlusCircle,
  Plus,
  Clock,
  CheckCircle,
  CalendarDays,
  Building2,
  Upload,
  ClipboardList,
  Send,
  Info,
} from "lucide-react";
import NotificationBell from "./NotificationBell";
import GlobalSearch from "./GlobalSearch";

interface NavItem {
  label: string;
  path: string;
  icon: React.ReactNode;
  roles: string[];
}

const allNavItems: NavItem[] = [
  {
    label: "Dashboard",
    path: "/dashboard",
    icon: <LayoutDashboard size={20} />,
    roles: ["Founder", "CRS"],
  },
  {
    label: "Add Lead",
    path: "/add-lead",
    icon: <PlusCircle size={20} />,
    roles: ["CRS"],
  },
  {
    label: "Inbound Leads",
    path: "/pending-leads",
    icon: <Clock size={20} />,
    roles: ["CRS"],
  },
  {
    label: "Closed Leads",
    path: "/completed-leads",
    icon: <CheckCircle size={20} />,
    roles: ["CRS"],
  },
  {
    label: "Leads",
    path: "/leads",
    icon: <Users size={20} />,
    roles: ["Founder"],
  },
  {
    label: "Import Leads",
    path: "/import-leads",
    icon: <Upload size={20} />,
    roles: ["Founder", "CRS"],
  },
  {
    label: "Qualification Queue",
    path: "/qualification-queue",
    icon: <ClipboardList size={20} />,
    roles: ["Founder", "CRS"],
  },
  {
    label: "Site Visits",
    path: "/site-visits",
    icon: <CalendarDays size={20} />,
    roles: ["Founder", "CRS"],
  },
  {
    label: "My Site Visits",
    path: "/my-site-visits",
    icon: <CalendarDays size={20} />,
    roles: ["Field Executive"],
  },
  {
    label: "Users",
    path: "/users",
    icon: <UserCog size={20} />,
    roles: ["Founder"],
  },
  {
    label: "Inventory",
    path: "/inventory",
    icon: <Building2 size={20} />,
    roles: ["Founder", "CRS"],
  },
  {
    label: "WhatsApp Chat",
    path: "/whatsapp-chat",
    icon: <MessageCircle size={20} />,
    roles: ["Founder", "CRS"],
  },
  {
    label: "Bulk Activity",
    path: "/bulk-activity",
    icon: <Send size={20} />,
    roles: ["Founder", "CRS"],
  },
];

function getFilteredNav(role: string): NavItem[] {
  return allNavItems.filter(
    (item) => item.roles.includes("*") || item.roles.includes(role),
  );
}

export function SiteLayout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const nav = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const mainRef = useRef<HTMLElement | null>(null);
  const role = user?.roleName ?? "";
  const isFieldExecutive = role === "Field Executive";
  const navItems = getFilteredNav(role);

  useEffect(() => {
    if (mainRef.current) {
      mainRef.current.scrollTop = 0;
    }
    window.scrollTo(0, 0);
  }, [location.pathname]);

  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path + "/");

  const roleDisplayName: Record<string, string> = {
    CRS: "CRS",
    Founder: "Founder / CEO",
    "Field Executive": "Field Executive",
  };

  return (
    <div className="min-h-screen flex bg-brand-50">
      {/* Mobile overlay */}
      {!isFieldExecutive && sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      {!isFieldExecutive && (
      <aside
        className={`
        fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-blue-100/60
        transform transition-transform duration-200 ease-in-out
        lg:translate-x-0 lg:sticky lg:top-0 lg:h-screen lg:z-auto
        ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}
        flex flex-col
      `}
      >
        {/* Logo */}
        <div className="h-16 flex items-center gap-2 px-6 border-b border-blue-100/60">
          <Link
            to="/dashboard"
            className="flex items-center gap-1.5"
          >
            <img src="/SFT.png" alt="SF Towers" className="h-7 w-auto" />
          </Link>
          <span className="text-[10px] font-medium text-blue-500 bg-blue-50 px-1.5 py-0.5 rounded uppercase tracking-wider mt-1">
            CRM
          </span>
        </div>

        {/* User role badge */}
        <div className="px-6 py-3 border-b border-blue-100/60 bg-brand-50">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
              <span className="text-sm font-bold text-blue-600">
                {user?.fullName?.charAt(0)?.toUpperCase() || "?"}
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-blue-900 truncate">
                {user?.fullName || "User"}
              </p>
              <p className="text-xs text-gray-500">
                {roleDisplayName[role] || role}
              </p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              onClick={() => setSidebarOpen(false)}
              className={`
                flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors
                ${
                  isActive(item.path)
                    ? "bg-blue-50 text-blue-700 border border-blue-200"
                    : "text-gray-600 hover:bg-blue-50/50 hover:text-blue-600 border border-transparent"
                }
              `}
            >
              <span
                className={
                  isActive(item.path) ? "text-blue-500" : "text-gray-400"
                }
              >
                {item.icon}
              </span>
              <span>{item.label}</span>
              {isActive(item.path) && (
                <ChevronRight size={16} className="ml-auto text-blue-400" />
              )}
            </Link>
          ))}
        </nav>

        {/* Logout */}
        <div className="px-3 py-3 border-t border-blue-100/60">
          <button
            onClick={() => {
              logout();
              nav("/login", { replace: true });
            }}
            className="flex items-center gap-3 px-3 py-2.5 w-full rounded-lg text-sm font-medium text-gray-600 hover:bg-red-50 hover:text-red-700 transition-colors"
          >
            <LogOut size={20} className="text-gray-400" />
            <span>Logout</span>
          </button>
        </div>

        {/* Powered by MyMane */}
        <div className="px-6 py-3 border-t border-blue-100/60 flex items-center justify-center gap-1.5">
          <span className="text-[11px] text-gray-400 font-medium">Powered by</span>
          <img src="/Asset1120.png" alt="MyMane" className="h-4 w-auto mt-2" />
          <a
            href="/user-guide.html"
            target="_blank"
            rel="noopener noreferrer"
            title="How-to User Guide"
            aria-label="Open the user guide"
            className="ml-1.5 p-1 rounded-full text-gray-400 hover:bg-blue-50 hover:text-blue-600 transition-colors"
          >
            <Info size={14} />
          </a>
        </div>
      </aside>
      )}

      {/* Main content area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar (mobile) */}
        <header className="h-16 bg-white border-b border-blue-100/60 flex items-center justify-between px-4 lg:px-8 sticky top-0 z-30">
          {isFieldExecutive ? (
            <div className="flex items-center gap-1.5">
              <img src="/Asset1120.png" alt="MyMane" className="h-6 w-auto" />
              <span className="text-blue-200 text-base font-light">&</span>
              <img src="/SFT.png" alt="SF Towers" className="h-6 w-auto" />
            </div>
          ) : (
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg hover:bg-blue-50 text-gray-600"
            >
              <Menu size={24} />
            </button>
          )}

          {!isFieldExecutive && (
            <div className="hidden lg:flex items-center gap-3">
              <h2 className="text-lg font-semibold text-blue-900">
                {navItems.find((n) => isActive(n.path))?.label || "MyMane CRM"}
              </h2>
              <GlobalSearch />
            </div>
          )}

          <div className="flex items-center gap-2">
            <NotificationBell />
            <a
              href="/user-guide.html"
              target="_blank"
              rel="noopener noreferrer"
              title="How-to User Guide"
              aria-label="Open the user guide"
              className="p-2 rounded-full text-gray-400 hover:bg-blue-50 hover:text-blue-600 transition-colors"
            >
              <Info size={16} />
            </a>
            <span className="hidden sm:inline text-sm text-gray-500">
              {user?.fullName}
            </span>
            <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center lg:hidden">
              <span className="text-sm font-bold text-blue-600">
                {user?.fullName?.charAt(0)?.toUpperCase() || "?"}
              </span>
            </div>
            {isFieldExecutive && (
              <button
                onClick={() => {
                  logout();
                  nav("/login", { replace: true });
                }}
                className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium text-gray-600 hover:bg-red-50 hover:text-red-700 transition-colors border border-gray-200"
              >
                <LogOut size={16} className="text-gray-400" />
                <span>Logout</span>
              </button>
            )}
          </div>
        </header>

        {/* Page content */}
        <main ref={mainRef} className="flex-1 p-4 lg:p-8 overflow-auto">
          <Outlet />
        </main>

        {!location.pathname.startsWith("/add-lead") && !location.pathname.startsWith("/bulk-activity") && role !== "Field Executive" && (
          <button
            onClick={() => nav("/add-lead")}
            className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full shadow-lg flex items-center justify-center transition-transform hover:scale-105 active:scale-95"
            style={{ backgroundColor: "#367EC1" }}
            aria-label="Add Lead"
          >
            <Plus size={28} className="text-white" />
          </button>
        )}
      </div>
    </div>
  );
}
