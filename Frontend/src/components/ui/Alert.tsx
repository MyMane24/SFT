import React from 'react';
import { AlertCircle, CheckCircle } from 'lucide-react';

interface AlertProps {
  type: 'error' | 'success' | 'info' | 'warning';
  title?: string;
  message: string;
  onClose?: () => void;
}

export const Alert: React.FC<AlertProps> = ({
  type,
  title,
  message,
  onClose,
}) => {
  const styles = {
    error: 'bg-red-50 border-red-200 text-red-800',
    success: 'bg-green-50 border-green-200 text-green-800',
    info: 'bg-blue-50 border-blue-200 text-blue-800',
    warning: 'bg-yellow-50 border-yellow-200 text-yellow-800',
  };

  const iconColor = {
    error: 'text-red-500',
    success: 'text-green-500',
    info: 'text-blue-500',
    warning: 'text-yellow-500',
  };

  return (
    <div className={`border rounded-lg p-4 ${styles[type]} flex gap-3`}>
      {type === 'error' ? (
        <AlertCircle className={`h-5 w-5 flex-shrink-0 ${iconColor[type]}`} />
      ) : (
        <CheckCircle className={`h-5 w-5 flex-shrink-0 ${iconColor[type]}`} />
      )}
      <div className="flex-1">
        {title && <p className="font-semibold">{title}</p>}
        <p className="text-sm">{message}</p>
      </div>
      {onClose && (
        <button
          onClick={onClose}
          className="text-sm font-medium hover:opacity-70 transition-opacity"
        >
          ✕
        </button>
      )}
    </div>
  );
};
