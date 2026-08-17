import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { Eye, EyeOff, LogIn, Crown, PhoneCall, MapPin } from "lucide-react";

const ROLES = [
  {
    key: "founder",
    label: "Founder / CEO",
    icon: <Crown size={24} />,
    color: "from-blue-500 to-blue-600",
    hoverShadow: "hover:shadow-blue-500/20",
    description: "Full system access, user management, escalations",
  },
  {
    key: "crs",
    label: "CRS",
    icon: <PhoneCall size={24} />,
    color: "from-orange-500 to-orange-600",
    hoverShadow: "hover:shadow-orange-500/20",
    description: "Lead management, properties, WhatsApp",
  },
  {
    key: "fe",
    label: "Field Executive",
    icon: <MapPin size={24} />,
    color: "from-teal-500 to-emerald-600",
    hoverShadow: "hover:shadow-teal-500/20",
    description: "My assigned site visits",
  },
];

export default function Login() {
  const nav = useNavigate();
  const { login, isLoading } = useAuth();

  const [selectedRole, setSelectedRole] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function selectRole(role: (typeof ROLES)[number]) {
    setSelectedRole(role.key);
    setEmail("");
    setPassword("");
    setError("");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const user = await login(email, password);
      nav(user?.roleName === "Field Executive" ? "/my-site-visits" : "/dashboard", { replace: true });
    } catch (err: any) {
      const msg = err?.message || "";
      if (msg.includes("Failed to fetch") || msg.includes("NetworkError")) {
        setError("Cannot reach the server. Please try again later.");
      } else if (msg.includes("inactive")) {
        setError("Your account is inactive. Contact the administrator.");
      } else if (msg.includes("not activated")) {
        setError("Your account is not activated. Please check your email.");
      } else {
        setError("Invalid email or password.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-brand-50 via-blue-50 to-orange-50 flex flex-col items-center justify-center px-4">
      <div className="w-full max-w-lg">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-2 mb-3">
            <img src="/Asset1120.png" alt="MyMane" className="h-9 w-auto" />
            <span className="text-gray-300 text-2xl font-light">&</span>
            <img src="/SFT.png" alt="SF Towers" className="h-9 w-auto" />
          </div>
          <h1 className="text-xl font-bold text-gray-900">Welcome back</h1>
          <p className="text-gray-500 text-sm mt-1">Select your role to sign in</p>
        </div>

        {/* Role Cards */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          {ROLES.map((role) => (
            <button
              key={role.key}
              onClick={() => selectRole(role)}
              className={`
                relative flex flex-col items-center gap-3 p-5 rounded-xl
                bg-white border-2 transition-all duration-200 cursor-pointer text-center
                ${
                  selectedRole === role.key
                    ? "border-blue-500 shadow-lg shadow-blue-500/10"
                    : "border-gray-100 hover:border-gray-200 shadow-sm hover:shadow-md " + role.hoverShadow
                }
              `}
            >
              <div
                className={`w-12 h-12 rounded-xl flex items-center justify-center bg-gradient-to-br ${role.color} text-white shadow-md`}
              >
                {role.icon}
              </div>
              <div>
                <h3 className="text-sm font-bold text-gray-900">{role.label}</h3>
                <p className="text-xs text-gray-500 mt-0.5 leading-snug">{role.description}</p>
              </div>
            </button>
          ))}
        </div>

        {/* Login Form */}
        {selectedRole && (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Company Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-lg border border-gray-200 bg-gray-50 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-4 py-2.5 pr-10 rounded-lg border border-gray-200 bg-gray-50 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-2.5">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting || isLoading}
                className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-semibold py-2.5 rounded-lg text-sm transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitting ? (
                  <span className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <LogIn size={16} />
                )}
                {submitting ? "Signing in..." : "Sign In"}
              </button>
            </form>
          </div>
        )}

        {/* Footer */}
        <p className="text-center text-xs text-gray-400 mt-8">
          MyMane CRM v1.0 &middot; &copy; {new Date().getFullYear()} MyMane
        </p>
      </div>
    </div>
  );
}
