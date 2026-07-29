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
        bg-white rounded-xl border border-blue-100/60 shadow-sm
        ${className}
      `}
      {...props}
    >
      {(title || description) && (
        <div className="px-7 py-5 border-b border-blue-100/60 rounded-t-xl">
          {title && <h3 className="text-[28px] font-semibold text-blue-900 leading-tight">{title}</h3>}
          {description && <p className="text-base text-gray-500 mt-1">{description}</p>}
        </div>
      )}
      <div className="px-7 py-5">{children}</div>
      {footer && (
        <div className="px-7 py-5 bg-brand-50 border-t border-blue-100/60 rounded-b-xl">
          {footer}
        </div>
      )}
    </div>
  )
);

Card.displayName = 'Card';
