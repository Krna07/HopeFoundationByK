import React from 'react';
import { Link } from 'react-router-dom';

const Button = ({ 
  children, 
  variant = 'primary', 
  size = 'md', 
  disabled = false, 
  loading = false,
  to,
  href,
  onClick,
  type = 'button',
  className = '',
  icon,
  iconPosition = 'left',
  fullWidth = false,
  ...props 
}) => {
  // Base styles
  const baseStyles = `
    inline-flex items-center justify-center font-medium transition-all duration-200
    focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 
    disabled:cursor-not-allowed relative overflow-hidden
  `;

  // Variant styles with fallback colors
  const variants = {
    primary: `
      bg-blue-600 text-white hover:bg-blue-700 focus:ring-blue-500
      shadow-md hover:shadow-lg active:scale-95
    `,
    secondary: `
      bg-indigo-600 text-white hover:bg-indigo-700 focus:ring-indigo-500
      shadow-md hover:shadow-lg active:scale-95
    `,
    outline: `
      border-2 border-blue-600 text-blue-600 bg-transparent
      hover:bg-blue-50 focus:ring-blue-500 active:scale-95
    `,
    ghost: `
      text-gray-700 bg-transparent hover:bg-gray-100 
      focus:ring-gray-500 active:scale-95
    `,
    success: `
      bg-gradient-to-r from-success-500 to-success-600 text-white 
      hover:from-success-600 hover:to-success-700 focus:ring-success-500
      shadow-md hover:shadow-lg active:scale-95
    `,
    danger: `
      bg-gradient-to-r from-error-500 to-error-600 text-white 
      hover:from-error-600 hover:to-error-700 focus:ring-error-500
      shadow-md hover:shadow-lg active:scale-95
    `,
    warning: `
      bg-gradient-to-r from-warning-500 to-warning-600 text-white 
      hover:from-warning-600 hover:to-warning-700 focus:ring-warning-500
      shadow-md hover:shadow-lg active:scale-95
    `
  };

  // Size styles
  const sizes = {
    xs: 'px-2.5 py-1.5 text-xs rounded-md',
    sm: 'px-3 py-2 text-sm rounded-md',
    md: 'px-4 py-2.5 text-sm rounded-lg',
    lg: 'px-6 py-3 text-base rounded-lg',
    xl: 'px-8 py-4 text-lg rounded-xl'
  };

  // Combine all styles
  const buttonClasses = `
    ${baseStyles}
    ${variants[variant]}
    ${sizes[size]}
    ${fullWidth ? 'w-full' : ''}
    ${className}
  `.trim().replace(/\s+/g, ' ');

  // Loading spinner component
  const LoadingSpinner = () => (
    <svg 
      className="animate-spin -ml-1 mr-2 h-4 w-4" 
      xmlns="http://www.w3.org/2000/svg" 
      fill="none" 
      viewBox="0 0 24 24"
    >
      <circle 
        className="opacity-25" 
        cx="12" 
        cy="12" 
        r="10" 
        stroke="currentColor" 
        strokeWidth="4"
      />
      <path 
        className="opacity-75" 
        fill="currentColor" 
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
      />
    </svg>
  );

  // Button content
  const buttonContent = (
    <>
      {loading && <LoadingSpinner />}
      {icon && iconPosition === 'left' && !loading && (
        <span className="mr-2">{icon}</span>
      )}
      <span className={loading ? 'opacity-0' : ''}>{children}</span>
      {icon && iconPosition === 'right' && !loading && (
        <span className="ml-2">{icon}</span>
      )}
    </>
  );

  // Render as Link component if 'to' prop is provided
  if (to) {
    return (
      <Link 
        to={to} 
        className={buttonClasses}
        {...props}
      >
        {buttonContent}
      </Link>
    );
  }

  // Render as anchor tag if 'href' prop is provided
  if (href) {
    return (
      <a 
        href={href} 
        className={buttonClasses}
        {...props}
      >
        {buttonContent}
      </a>
    );
  }

  // Render as button
  return (
    <button
      type={type}
      className={buttonClasses}
      disabled={disabled || loading}
      onClick={onClick}
      {...props}
    >
      {buttonContent}
    </button>
  );
};

export default Button;