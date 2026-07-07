import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '../hooks/useAuth';
import { apiService } from '../services/api';
import { Alert } from '../components/ui/Alert';
import { Button } from '../components/ui/Button';
import { Lock, Smartphone, User, Mail, Crown, ArrowLeft } from 'lucide-react';

const registerSchema = z
  .object({
    fullName: z.string().min(2, 'Full name is required'),
    mobile: z.string().regex(/^\d{10}$/, 'Mobile must be 10 digits'),
    email: z.string().email('Enter a valid email').optional().or(z.literal('')),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    confirmPassword: z.string().min(6, 'Confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type RegisterFormData = z.infer<typeof registerSchema>;

export default function Register() {
  const nav = useNavigate();
  const { login, token, isLoading } = useAuth();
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
      await apiService.register(
        data.fullName,
        data.mobile,
        data.email || null,
        data.password,
      );
      await login(data.mobile, data.password);
      nav('/dashboard');
    } catch (err: any) {
      const message = String(err?.message ?? err ?? 'Registration failed');
      if (message.includes('Conflict') || message.includes('already exists')) {
        setApiError('An account with that mobile number or email already exists.');
      } else if (message.includes('first administrator account')) {
        setApiError('Registration is locked until the first admin account is created.');
      } else {
        setApiError('Registration failed. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-blue-950 to-slate-900 text-white flex items-center justify-center p-6">
      <button
        onClick={() => nav('/login')}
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
          <h1 className="text-2xl font-bold">Create the first admin account</h1>
          <p className="text-gray-600 mt-2">
            This setup creates the initial Ops Head login. After that, team accounts can be added from the CRM Users page.
          </p>
        </div>

        {apiError && <Alert type="error" message={apiError} onClose={() => setApiError(null)} />}

        <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-6">
          <div className="md:col-span-2">
            <label className="block text-sm font-medium mb-1.5 text-gray-700">Full Name</label>
            <div className="relative">
              <User size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Admin Name"
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-orange-500"
                {...register('fullName')}
              />
            </div>
            {errors.fullName && <p className="text-red-500 text-sm mt-1">{errors.fullName.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5 text-gray-700">Mobile Number</label>
            <div className="relative">
              <Smartphone size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="tel"
                placeholder="9999999999"
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-orange-500"
                {...register('mobile')}
              />
            </div>
            {errors.mobile && <p className="text-red-500 text-sm mt-1">{errors.mobile.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5 text-gray-700">Email</label>
            <div className="relative">
              <Mail size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="email"
                placeholder="admin@mymane.com"
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-orange-500"
                {...register('email')}
              />
            </div>
            {errors.email && <p className="text-red-500 text-sm mt-1">{errors.email.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5 text-gray-700">Password</label>
            <div className="relative">
              <Lock size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="password"
                placeholder="Create a password"
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-orange-500"
                {...register('password')}
              />
            </div>
            {errors.password && <p className="text-red-500 text-sm mt-1">{errors.password.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5 text-gray-700">Confirm Password</label>
            <div className="relative">
              <Lock size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="password"
                placeholder="Repeat password"
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-orange-500"
                {...register('confirmPassword')}
              />
            </div>
            {errors.confirmPassword && <p className="text-red-500 text-sm mt-1">{errors.confirmPassword.message}</p>}
          </div>

          <div className="md:col-span-2 mt-2 flex items-center justify-between gap-4 flex-wrap">
            <p className="text-sm text-gray-500">
              Account role is fixed to Ops Head for the bootstrap admin.
            </p>
            <Button type="submit" isLoading={isLoading || isSubmitting} variant="primary" size="lg">
              Create Account
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
