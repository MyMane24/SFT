import React, { HTMLAttributes } from 'react';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  title?: string;
  description?: string;
  footer?: React.ReactNode;
}

export const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ title, description, footer, children, className, ...props }, ref) => (
    <div
      ref={ref}
      className={`
        bg-white rounded-lg border border-gray-200 shadow-sm
        overflow-hidden ${className}
      `}
      {...props}
    >
      {(title || description) && (
        <div className="px-7 py-5 border-b border-gray-200">
          {title && <h3 className="text-[28px] font-semibold text-gray-900 leading-tight">{title}</h3>}
          {description && <p className="text-base text-gray-500 mt-1">{description}</p>}
        </div>
      )}
      <div className="px-7 py-5">{children}</div>
      {footer && (
        <div className="px-7 py-5 bg-gray-50 border-t border-gray-200">
          {footer}
        </div>
      )}
    </div>
  )
);

Card.displayName = 'Card';
