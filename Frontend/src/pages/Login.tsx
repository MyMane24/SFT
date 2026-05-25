import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '../hooks/useAuth';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { Alert } from '../components/ui/Alert';

const loginSchema = z.object({
  mobile: z.string().regex(/^\d{10}$/, 'Mobile must be 10 digits'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

type LoginFormData = z.infer<typeof loginSchema>;

export default function Login() {
  const nav = useNavigate();
  const { login, isLoading } = useAuth();
  const [apiError, setApiError] = useState<string | null>(null);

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
      await login(data.mobile, data.password);
      nav('/dashboard');
    } catch (err: any) {
      const message = String(err?.message ?? err ?? 'Login failed');
      if (
        message.includes('Failed to connect') ||
        message.includes('500') ||
        message.includes('ECONNREFUSED')
      ) {
        setApiError(
          'Backend database is not available. Please start PostgreSQL and try again.'
        );
      } else if (message.includes('401') || message.includes('Invalid')) {
        setApiError('Invalid mobile number or password.');
      } else {
        setApiError('Login failed. Please try again.');
      }
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-orange-50 flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-2xl shadow-xl p-8">
          {/* Logo */}
          <div className="text-center mb-8">
            <div className="flex items-center justify-center gap-2 text-4xl font-bold mb-4">
              <span className="text-blue-600">my</span>
              <span className="text-orange-500">mane</span>
            </div>
            <h1 className="text-2xl font-bold text-gray-900">Sign In</h1>
            <p className="text-gray-600 text-sm mt-2">
              Access the MyMane CRM dashboard
            </p>
          </div>

          {/* Demo Credentials */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6 text-sm">
            <p className="font-semibold text-blue-900 mb-2">Demo Account</p>
            <p className="text-blue-800">
              <strong>Mobile:</strong> 9999999999
            </p>
            <p className="text-blue-800">
              <strong>Password:</strong> Admin@123
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {apiError && (
              <Alert
                type="error"
                message={apiError}
                onClose={() => setApiError(null)}
              />
            )}

            <Input
              label="Mobile Number"
              placeholder="9999999999"
              {...register('mobile')}
              error={errors.mobile?.message}
            />

            <Input
              label="Password"
              type="password"
              placeholder="••••••••"
              {...register('password')}
              error={errors.password?.message}
            />

            <Button
              type="submit"
              variant="primary"
              size="lg"
              isLoading={isLoading}
              className="w-full"
            >
              Sign In
            </Button>
          </form>

          {/* Footer */}
          <div className="mt-6 text-center text-sm text-gray-600">
            <p>
              Forgot your password?{' '}
              <button className="text-orange-500 hover:text-orange-600 font-semibold">
                Contact support
              </button>
            </p>
          </div>
        </div>

        {/* Development Info */}
        <div className="mt-4 text-center text-xs text-gray-500">
          <p>MyMane CRM • MVP</p>
        </div>
      </div>
    </div>
  );
}
