import React, { useState } from "react";
import { useNavigate, useParams, Navigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useAuth } from "../hooks/useAuth";
import { Button } from "../components/ui/Button";
import { Alert } from "../components/ui/Alert";
import {
  ShieldCheck,
  Users,
  MapPin,
  FileText,
  ClipboardCheck,
  Crown,
  ArrowLeft,
  Lock,
  Smartphone,
  Mail,
} from "lucide-react";

const loginSchema = z.object({
  email: z
    .string()
    .email("Enter a valid company email"),
  password: z
    .string()
    .min(6, "Password must be at least 6 characters"),
});

type LoginFormData = z.infer<typeof loginSchema>;

interface RoleTheme {
  id: string;
  roleName: string;
  label: string;
  icon: React.ReactNode;
  bgGradient: string;
  cardBg: string;
  accentColor: string;
  accentText: string;
  accentBorder: string;
  accentRing: string;
  btnClass: string;
  title: string;
  subtitle: string;
  features: string[];
  demoCredentials: { email: string; password: string };
}

const roleThemes: Record<string, RoleTheme> = {
  "ops-head": {
    id: "ops-head",
    roleName: "OpsHead",
    label: "Ops Head",
    icon: <ShieldCheck size={48} />,
    bgGradient: "from-slate-900 via-blue-900 to-slate-800",
    cardBg: "bg-white/95 backdrop-blur-xl",
    accentColor: "blue",
    accentText: "text-blue-600",
    accentBorder: "border-blue-200",
    accentRing: "focus:ring-blue-500",
    btnClass:
      "bg-gradient-to-r from-blue-700 to-blue-600 hover:from-blue-800 hover:to-blue-700 text-white shadow-lg shadow-blue-500/25",
    title: "Operations Command Center",
    subtitle: "Full business oversight, approvals, and team management",
    features: [
      "Lead & Property Management",
      "Team Oversight & Approvals",
      "Revenue Analytics & KPIs",
      "Escalation Management",
    ],
    demoCredentials: { email: "ops.head@company.com", password: "Ops@123" },
  },
  "sales-associate": {
    id: "sales-associate",
    roleName: "SalesAssociate",
    label: "Sales Associate",
    icon: <Users size={48} />,
    bgGradient: "from-orange-50 via-white to-orange-50",
    cardBg: "bg-white shadow-xl",
    accentColor: "orange",
    accentText: "text-orange-600",
    accentBorder: "border-orange-200",
    accentRing: "focus:ring-orange-500",
    btnClass:
      "bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white shadow-lg shadow-orange-500/25",
    title: "Your Sales Hub",
    subtitle: "Manage leads, schedule visits, and close deals faster",
    features: [
      "Lead Intake & Qualification",
      "Property Matching & Sharing",
      "Site Visit Scheduling",
      "Payment Link Generation",
    ],
    demoCredentials: { email: "sales.associate@company.com", password: "Sales@123" },
  },
  "field-associate": {
    id: "field-associate",
    roleName: "FieldAssociate",
    label: "Field Associate",
    icon: <MapPin size={48} />,
    bgGradient: "from-emerald-50 via-white to-teal-50",
    cardBg: "bg-white shadow-xl",
    accentColor: "emerald",
    accentText: "text-emerald-600",
    accentBorder: "border-emerald-200",
    accentRing: "focus:ring-emerald-500",
    btnClass:
      "bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white shadow-lg shadow-emerald-500/25",
    title: "Field Operations",
    subtitle: "Your on-ground mission control for site visits",
    features: [
      "Today's Visit Schedule",
      "GPS-Logged Site Visits",
      "Client Feedback Collection",
      "Photo & Notes Upload",
    ],
    demoCredentials: { email: "field.associate@company.com", password: "Field@123" },
  },
  "doc-executive": {
    id: "doc-executive",
    roleName: "DocExecutive",
    label: "Doc Executive",
    icon: <FileText size={48} />,
    bgGradient: "from-violet-50 via-white to-purple-50",
    cardBg: "bg-white shadow-xl",
    accentColor: "violet",
    accentText: "text-violet-600",
    accentBorder: "border-violet-200",
    accentRing: "focus:ring-violet-500",
    btnClass:
      "bg-gradient-to-r from-violet-600 to-violet-700 hover:from-violet-700 hover:to-violet-800 text-white shadow-lg shadow-violet-500/25",
    title: "Document Collection Center",
    subtitle: "Collect and manage property documentation",
    features: [
      "Document Collection Tracking",
      "Property Document Verification",
      "Submission Status Updates",
      "Audit Trail Logging",
    ],
    demoCredentials: { email: "doc.executive@company.com", password: "DocExe@123" },
  },
  // 'doc-team-head': {
  //   id: 'doc-team-head',
  //   roleName: 'DocTeamHead',
  //   label: 'Doc Team Head',
  //   icon: <ScrollText size={48} />,
  //   bgGradient: 'from-indigo-900 via-indigo-800 to-blue-900',
  //   cardBg: 'bg-white/95 backdrop-blur-xl',
  //   accentColor: 'indigo',
  //   accentText: 'text-indigo-400',
  //   accentBorder: 'border-indigo-200',
  //   accentRing: 'focus:ring-indigo-500',
  //   btnClass: 'bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-700 hover:to-indigo-600 text-white shadow-lg shadow-indigo-500/25',
  //   title: 'Document Operations',
  //   subtitle: 'Verify and approve property documentation',
  //   features: ['Document Verification Workflow', 'Team Oversight', 'Quality Control', 'Approval Management'],
  //   demoCredentials: { mobile: '9999999905', password: 'DocHead@123' },
  // },
  "core-team": {
    id: "core-team",
    roleName: "CoreTeam",
    label: "Core Team",
    icon: <ClipboardCheck size={48} />,
    bgGradient: "from-teal-50 via-white to-cyan-50",
    cardBg: "bg-white shadow-xl",
    accentColor: "teal",
    accentText: "text-teal-600",
    accentBorder: "border-teal-200",
    accentRing: "focus:ring-teal-500",
    btnClass:
      "bg-gradient-to-r from-teal-500 to-teal-600 hover:from-teal-600 hover:to-teal-700 text-white shadow-lg shadow-teal-500/25",
    title: "Property Intelligence",
    subtitle: "Evaluate and analyze properties with the 14-parameter framework",
    features: [
      "14-Parameter Property Evaluation",
      "Market Analysis & Scoring",
      "Recommendation Reports",
      "Ops Head Review Queue",
    ],
    demoCredentials: { email: "core.team@company.com", password: "Core@123" },
  },
  // 'crs': {
  //   id: 'crs',
  //   roleName: 'CRS',
  //   label: 'CRS / CRP',
  //   icon: <PhoneCall size={48} />,
  //   bgGradient: 'from-cyan-50 via-white to-sky-50',
  //   cardBg: 'bg-white shadow-xl',
  //   accentColor: 'cyan',
  //   accentText: 'text-cyan-600',
  //   accentBorder: 'border-cyan-200',
  //   accentRing: 'focus:ring-cyan-500',
  //   btnClass: 'bg-gradient-to-r from-cyan-500 to-cyan-600 hover:from-cyan-600 hover:to-cyan-700 text-white shadow-lg shadow-cyan-500/25',
  //   title: 'Client Relations',
  //   subtitle: 'Manage client relationships and property evaluations',
  //   features: ['Client Communication Hub', 'Property Evaluation Tools', 'Requirement Analysis', 'Lead Source Tracking'],
  //   demoCredentials: { mobile: '9999999907', password: 'CRS@123' },
  // },
  founder: {
    id: "founder",
    roleName: "Founder",
    label: "Founder / CEO",
    icon: <Crown size={48} />,
    bgGradient: "from-amber-50 via-white to-yellow-50",
    cardBg: "bg-white shadow-xl",
    accentColor: "amber",
    accentText: "text-amber-600",
    accentBorder: "border-amber-200",
    accentRing: "focus:ring-amber-500",
    btnClass:
      "bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-600 hover:to-yellow-700 text-white shadow-lg shadow-amber-500/25",
    title: "Executive Suite",
    subtitle: "High-level business overview and strategic decisions",
    features: [
      "Full Business Analytics",
      "Team Performance Metrics",
      "Strategic Decision Hub",
      "All Modules Access",
    ],
    demoCredentials: { email: "founder@company.com", password: "Founder@123" },
  },
};

export default function RoleLogin() {
  const { role } = useParams<{ role: string }>();
  const nav = useNavigate();
  const { login, isLoading } = useAuth();
  const [apiError, setApiError] = useState<string | null>(null);

  const theme = role ? roleThemes[role] : undefined;

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  });

  async function onSubmit(data: LoginFormData) {
    setApiError(null);
    try {
      await login(data.email, data.password);
      nav("/dashboard");
    } catch (err: any) {
      const message = String(err?.message ?? err ?? "Login failed");
      if (
        message.includes("Failed to connect") ||
        message.includes("500") ||
        message.includes("ECONNREFUSED")
      ) {
        setApiError(
          "Backend database is not available. Please start PostgreSQL and try again.",
        );
      } else if (message.includes("401") || message.includes("Invalid")) {
        setApiError("Invalid Company Email or password.");
      } else {
        setApiError("Login failed. Please try again.");
      }
    }
  }

  if (!theme) return <Navigate to="/login" replace />;

  const isDark = theme.roleName === "OpsHead";

  return (
    <div className={`min-h-screen bg-gradient-to-br ${theme.bgGradient} flex`}>
      {/* Left panel - Branding */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden items-center justify-center p-12">
        <div className="relative z-10 text-center max-w-md">
          {/* Glow effect */}
          <div
            className={`absolute inset-0 bg-gradient-to-br ${theme.bgGradient} opacity-20 blur-3xl`}
          />

          <div
            className={`
            w-28 h-28 rounded-3xl flex items-center justify-center mx-auto mb-8
            bg-gradient-to-br ${theme.bgGradient} text-white shadow-2xl
            ${isDark ? "shadow-white/10" : ""}
          `}
          >
            {theme.icon}
          </div>

          <h1
            className={`text-4xl font-bold mb-4 ${isDark ? "text-white" : "text-gray-900"}`}
          >
            {theme.title}
          </h1>
          <p
            className={`text-lg mb-8 ${isDark ? "text-blue-200" : "text-gray-600"}`}
          >
            {theme.subtitle}
          </p>

          {/* Features */}
          <div className="space-y-3 text-left">
            {theme.features.map((feature, i) => (
              <div key={i} className="flex items-center gap-3">
                <div
                  className={`w-2 h-2 rounded-full ${isDark ? "bg-blue-400" : "bg-orange-400"}`}
                />
                <span className={isDark ? "text-blue-100" : "text-gray-700"}>
                  {feature}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right panel - Login Form */}
      <div className="flex-1 flex items-center justify-center p-6 relative">
        {/* Back button */}
        <button
          onClick={() => nav("/login")}
          className={`absolute top-6 left-6 flex items-center gap-2 text-sm font-medium transition-colors
            ${isDark ? "text-blue-300 hover:text-white" : "text-gray-500 hover:text-gray-900"}`}
        >
          <ArrowLeft size={18} />
          All Roles
        </button>

        <div
          className={`w-full max-w-md ${theme.cardBg} rounded-3xl p-8 sm:p-10 shadow-2xl`}
        >
          {/* Mobile icon (visible only on small screens) */}
          <div className="lg:hidden flex justify-center mb-6">
            <div
              className={`
              w-20 h-20 rounded-2xl flex items-center justify-center
              bg-gradient-to-br ${theme.bgGradient} text-white shadow-lg
            `}
            >
              {theme.icon}
            </div>
          </div>

          {/* Brand */}
          <div className="text-center mb-8">
            <div className="flex items-center justify-center gap-1.5 text-3xl font-bold tracking-tight mb-2">
              <span className="text-blue-600">my</span>
              <span className="text-orange-500">mane</span>
            </div>
            <h2
              className={`text-xl font-bold ${isDark ? "text-gray-900" : "text-gray-900"}`}
            >
              {theme.label} Portal
            </h2>
            <p
              className={`text-sm mt-1 ${isDark ? "text-gray-500" : "text-gray-500"}`}
            >
              {theme.title}
            </p>
          </div>

          {/* Demo credentials */}
          <div
            className={`rounded-xl p-4 mb-6 text-sm border ${isDark ? "bg-blue-50 border-blue-200" : "bg-orange-50 border-orange-200"}`}
          >
            <p
              className={`font-semibold mb-2 ${isDark ? "text-blue-900" : "text-orange-900"}`}
            >
              Demo Account
            </p>
            <div className="space-y-1">
              <p className={isDark ? "text-blue-800" : "text-orange-800"}>
                <span className="font-medium">Email:</span>{" "}
                {theme.demoCredentials.email}
              </p>
              <p className={isDark ? "text-blue-800" : "text-orange-800"}>
                <span className="font-medium">Password:</span>{" "}
                {theme.demoCredentials.password}
              </p>
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            {apiError && (
              <Alert
                type="error"
                message={apiError}
                onClose={() => setApiError(null)}
              />
            )}

            <div>
              <label
                className={`block text-sm font-medium mb-1.5 ${isDark ? "text-gray-700" : "text-gray-700"}`}
              >
                Company Email
              </label>
              <div className="relative">
                <Mail
                  size={18}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
                />
                <input
                  type="email"
                  placeholder="john.doe@company.com"
                  className={`
                    w-full pl-10 pr-4 py-3 rounded-xl border text-gray-900
                    placeholder-gray-400 bg-white
                    focus:outline-none focus:ring-2 focus:border-transparent
                    ${theme.accentRing}
                    ${isDark ? "border-gray-300" : "border-gray-300"}
                  `}
                  {...register("email")}
                />
              </div>
              {errors.email && (
                <p className="text-red-500 text-sm mt-1">
                  {errors.email.message}
                </p>
              )}
            </div>

            <div>
              <label
                className={`block text-sm font-medium mb-1.5 ${isDark ? "text-gray-700" : "text-gray-700"}`}
              >
                Password
              </label>
              <div className="relative">
                <Lock
                  size={18}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
                />
                <input
                  type="password"
                  placeholder="••••••••"
                  className={`
                    w-full pl-10 pr-4 py-3 rounded-xl border text-gray-900
                    placeholder-gray-400 bg-white
                    focus:outline-none focus:ring-2 focus:border-transparent
                    ${theme.accentRing}
                    ${isDark ? "border-gray-300" : "border-gray-300"}
                  `}
                  {...register("password")}
                />
              </div>
              {errors.password && (
                <p className="text-red-500 text-sm mt-1">
                  {errors.password.message}
                </p>
              )}
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              isLoading={isLoading}
              className={`w-full !rounded-xl !py-3.5 ${theme.btnClass}`}
            >
              Sign in to {theme.label} Portal
            </Button>
          </form>

          <p
            className={`text-center text-xs mt-6 ${isDark ? "text-gray-400" : "text-gray-400"}`}
          >
            MyMane CRM v1.0
          </p>
        </div>
      </div>
    </div>
  );
}
