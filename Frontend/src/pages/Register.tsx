import React, { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useAuth } from "../hooks/useAuth";
import { apiService } from "../services/api";
import { Alert } from "../components/ui/Alert";
import { Button } from "../components/ui/Button";
import { Lock, Smartphone, Mail, Crown, ArrowLeft } from "lucide-react";

const registerSchema = z
  .object({
    email: z.string().email("Enter a valid company email"),
    mobile: z.string().regex(/^\d{10}$/, "Mobile must be 10 digits"),
    password: z.string().min(6, "Password must be at least 6 characters"),
    confirmPassword: z.string().min(6, "Confirm your password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

type RegisterFormData = z.infer<typeof registerSchema>;

export default function Register() {
  const nav = useNavigate();
  const { token } = useAuth();
  const [apiError, setApiError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
  });

  if (token) return <Navigate to="/dashboard" replace />;

  async function onSubmit(data: RegisterFormData) {
    setApiError(null);
    setIsSubmitting(true);

    try {
      await apiService.activateEmployee(data.email, data.mobile, data.password);

      alert("Account activated successfully.");

      nav("/login");
    } catch (err: any) {
      setApiError(err.message ?? "Activation failed.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-blue-950 to-slate-900 text-white flex items-center justify-center p-6">
      <button
        onClick={() => nav("/login")}
        className="absolute top-6 left-6 flex items-center gap-2 text-sm text-blue-200 hover:text-white transition-colors"
      >
        <ArrowLeft size={18} />
        Back to Login
      </button>

      <div className="w-full max-w-2xl bg-white/95 text-gray-900 rounded-3xl shadow-2xl p-8 sm:p-10 backdrop-blur-xl">
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-1.5 text-3xl font-bold tracking-tight mb-3">
            <span className="text-blue-600">my</span>
            <span className="text-orange-500">mane</span>
          </div>
          <div className="mx-auto mb-4 w-16 h-16 rounded-2xl bg-gradient-to-br from-orange-500 to-blue-600 text-white flex items-center justify-center shadow-lg">
            <Crown size={30} />
          </div>
          <h1 className="text-2xl font-bold">Activate Employee Account</h1>
          <p className="text-gray-600 mt-2">
            Complete your account activation using the company email provided by
            your administrator.
          </p>
        </div>

        {apiError && (
          <Alert
            type="error"
            message={apiError}
            onClose={() => setApiError(null)}
          />
        )}

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-6"
        >
          <div>
            <label className="block text-sm font-medium mb-1.5 text-gray-700">
              Mobile Number
            </label>
            <div className="relative">
              <Smartphone
                size={18}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                type="tel"
                placeholder="9999999999"
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-orange-500"
                {...register("mobile")}
              />
            </div>
            {errors.mobile && (
              <p className="text-red-500 text-sm mt-1">
                {errors.mobile.message}
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5 text-gray-700">
             Company Email
            </label>
            <div className="relative">
              <Mail
                size={18}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                type="email"
                placeholder="employee@mymane.com"
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-orange-500"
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
            <label className="block text-sm font-medium mb-1.5 text-gray-700">
              Password
            </label>
            <div className="relative">
              <Lock
                size={18}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                type="password"
                placeholder="Create a password"
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-orange-500"
                {...register("password")}
              />
            </div>
            {errors.password && (
              <p className="text-red-500 text-sm mt-1">
                {errors.password.message}
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5 text-gray-700">
              Confirm Password
            </label>
            <div className="relative">
              <Lock
                size={18}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                type="password"
                placeholder="Repeat password"
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-orange-500"
                {...register("confirmPassword")}
              />
            </div>
            {errors.confirmPassword && (
              <p className="text-red-500 text-sm mt-1">
                {errors.confirmPassword.message}
              </p>
            )}
          </div>

          <div className="md:col-span-2 mt-2 flex items-center justify-between gap-4 flex-wrap">
            <Button
              type="submit"
              isLoading={isSubmitting}
              variant="primary"
              size="lg"
            >
              Activate Account
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
