import React, { useState } from "react";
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
  Clock,
  CheckCircle,
  CalendarDays,
  Building2,
} from "lucide-react";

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
    roles: ["*"],
  },
  {
    label: "Add Lead",
    path: "/add-lead",
    icon: <PlusCircle size={20} />,
    roles: ["CRS"],
  },
  {
    label: "Pending Leads",
    path: "/pending-leads",
    icon: <Clock size={20} />,
    roles: ["CRS"],
  },
  {
    label: "Completed Leads",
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
    label: "Site Visits",
    path: "/site-visits",
    icon: <CalendarDays size={20} />,
    roles: ["Founder", "CRS"],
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
  const role = user?.roleName ?? "";
  const navItems = getFilteredNav(role);

  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path + "/");

  const roleDisplayName: Record<string, string> = {
    CRS: "CRS",
    Founder: "Founder / CEO",
  };

  return (
    <div className="min-h-screen flex bg-gray-50">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
        fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-gray-200 
        transform transition-transform duration-200 ease-in-out
        lg:translate-x-0 lg:sticky lg:top-0 lg:h-screen lg:z-auto
        ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}
        flex flex-col
      `}
      >
        {/* Logo */}
        <div className="h-16 flex items-center gap-2 px-6 border-b border-gray-100">
          <Link
            to="/dashboard"
            className="flex items-center gap-1.5"
          >
            <img src="/Asset1120.png" alt="MyMane" className="h-7 w-auto mt-3" />
            <span className="text-gray-300 text-lg font-light">&</span>
            <img src="/SFT.png" alt="SF Towers" className="h-7 w-auto" />
          </Link>
          <span className="text-[10px] font-medium text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded uppercase tracking-wider mt-1">
            CRM
          </span>
        </div>

        {/* User role badge */}
        <div className="px-6 py-3 border-b border-gray-100 bg-gray-50/50">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-orange-100 flex items-center justify-center shrink-0">
              <span className="text-sm font-bold text-orange-600">
                {user?.fullName?.charAt(0)?.toUpperCase() || "?"}
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-gray-900 truncate">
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
                    ? "bg-orange-50 text-orange-700 border border-orange-200"
                    : "text-gray-600 hover:bg-gray-100 hover:text-gray-900 border border-transparent"
                }
              `}
            >
              <span
                className={
                  isActive(item.path) ? "text-orange-500" : "text-gray-400"
                }
              >
                {item.icon}
              </span>
              <span>{item.label}</span>
              {isActive(item.path) && (
                <ChevronRight size={16} className="ml-auto text-orange-400" />
              )}
            </Link>
          ))}
        </nav>

        {/* Logout */}
        <div className="px-3 py-3 border-t border-gray-100">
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
      </aside>

      {/* Main content area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar (mobile) */}
        <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-4 lg:px-8 sticky top-0 z-30">
          <button
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden p-2 rounded-lg hover:bg-gray-100 text-gray-600"
          >
            <Menu size={24} />
          </button>

          <div className="hidden lg:flex items-center gap-3">
            <h2 className="text-lg font-semibold text-gray-900">
              {navItems.find((n) => isActive(n.path))?.label || "MyMane CRM"}
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline text-sm text-gray-500">
              {user?.fullName}
            </span>
            <div className="w-8 h-8 rounded-full bg-orange-100 flex items-center justify-center lg:hidden">
              <span className="text-sm font-bold text-orange-600">
                {user?.fullName?.charAt(0)?.toUpperCase() || "?"}
              </span>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 p-4 lg:p-8 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
