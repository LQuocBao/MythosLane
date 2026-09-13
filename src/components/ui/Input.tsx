import React from 'react';
import clsx from 'clsx';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  icon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(({
  label,
  error,
  helperText,
  icon,
  rightIcon,
  className,
  id,
  ...props
}, ref) => {
  const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

  return (
    <div className="w-full">
      {label && (
        <label htmlFor={inputId} className="block text-xs font-semibold uppercase tracking-wider text-haven-text-muted mb-1.5">
          {label}
        </label>
      )}
      <div className="relative">
        {icon && (
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-haven-text-muted">
            {icon}
          </div>
        )}
        <input
          id={inputId}
          ref={ref}
          className={clsx(
            'w-full bg-haven-muted border border-haven-border rounded-haven-md px-3.5 py-2.5 text-sm text-haven-text placeholder-haven-text-muted/70 transition-haven',
            'focus:bg-white focus:outline-none focus:border-haven-primary focus:ring-2 focus:ring-haven-accent/30',
            'disabled:opacity-50 disabled:cursor-not-allowed',
            icon && 'pl-10',
            rightIcon && 'pr-10',
            error && 'border-haven-error focus:border-haven-error focus:ring-red-100',
            className
          )}
          {...props}
        />
        {rightIcon && (
          <div className="absolute inset-y-0 right-0 pr-3 flex items-center text-haven-text-muted">
            {rightIcon}
          </div>
        )}
      </div>
      {error ? (
        <p className="mt-1 text-xs text-haven-error">{error}</p>
      ) : helperText ? (
        <p className="mt-1 text-xs text-haven-text-muted">{helperText}</p>
      ) : null}
    </div>
  );
});

Input.displayName = 'Input';
