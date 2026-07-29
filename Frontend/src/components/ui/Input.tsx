import React, { InputHTMLAttributes } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, className, ...props }, ref) => (
    <div className="flex flex-col gap-2">
      {label && (
        <label className="block text-[15px] font-medium text-gray-900">
          {label}
        </label>
      )}
      <input
        ref={ref}
        className={`
          w-full px-5 py-3 border border-gray-300 rounded-xl text-base
          focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-blue-500
          placeholder:text-[15px] placeholder-gray-400 text-gray-900 min-h-[52px]
          ${error ? 'border-red-500 focus:ring-red-500' : ''}
          ${className}
        `}
        {...props}
      />
      {error && <span className="text-sm text-red-600">{error}</span>}
    </div>
  )
);

Input.displayName = 'Input';
