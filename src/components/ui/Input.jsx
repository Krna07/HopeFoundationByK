import React, { forwardRef } from 'react';

const Input = forwardRef(({ 
  label,
  error,
  helperText,
  leftIcon,
  rightIcon,
  className = '',
  containerClassName = '',
  type = 'text',
  size = 'md',
  variant = 'default',
  fullWidth = false,
  disabled = false,
  required = false,
  ...props 
}, ref) => {
  // Size variants
  const sizeVariants = {
    sm: 'px-3 py-2 text-sm',
    md: 'px-4 py-2.5 text-sm',
    lg: 'px-4 py-3 text-base'
  };

  // Variant styles
  const variantStyles = {
    default: `
      border border-gray-300 bg-white text-gray-900
      focus:ring-2 focus:ring-primary-500 focus:border-primary-500
      hover:border-gray-400
    `,
    filled: `
      border-0 bg-gray-100 text-gray-900
      focus:ring-2 focus:ring-primary-500 focus:bg-white
      hover:bg-gray-50
    `,
    underlined: `
      border-0 border-b-2 border-gray-300 bg-transparent text-gray-900
      focus:ring-0 focus:border-primary-500 rounded-none
      hover:border-gray-400
    `
  };

  // Error styles
  const errorStyles = error ? `
    border-error-500 focus:ring-error-500 focus:border-error-500
  ` : '';

  // Base input styles
  const baseStyles = `
    block rounded-lg transition-all duration-200
    placeholder:text-gray-400 disabled:opacity-50 disabled:cursor-not-allowed
    focus:outline-none
  `;

  // Combine input classes
  const inputClasses = `
    ${baseStyles}
    ${sizeVariants[size]}
    ${variantStyles[variant]}
    ${errorStyles}
    ${leftIcon ? 'pl-10' : ''}
    ${rightIcon ? 'pr-10' : ''}
    ${fullWidth ? 'w-full' : ''}
    ${className}
  `.trim().replace(/\s+/g, ' ');

  // Container classes
  const containerClasses = `
    ${fullWidth ? 'w-full' : ''}
    ${containerClassName}
  `;

  return (
    <div className={containerClasses}>
      {/* Label */}
      {label && (
        <label className="block text-sm font-medium text-gray-700 mb-2">
          {label}
          {required && <span className="text-error-500 ml-1">*</span>}
        </label>
      )}

      {/* Input Container */}
      <div className="relative">
        {/* Left Icon */}
        {leftIcon && (
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <span className="text-gray-400 text-sm">
              {leftIcon}
            </span>
          </div>
        )}

        {/* Input */}
        <input
          ref={ref}
          type={type}
          className={inputClasses}
          disabled={disabled}
          {...props}
        />

        {/* Right Icon */}
        {rightIcon && (
          <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
            <span className="text-gray-400 text-sm">
              {rightIcon}
            </span>
          </div>
        )}
      </div>

      {/* Helper Text or Error */}
      {(helperText || error) && (
        <p className={`mt-2 text-sm ${error ? 'text-error-600' : 'text-gray-500'}`}>
          {error || helperText}
        </p>
      )}
    </div>
  );
});

Input.displayName = 'Input';

export default Input;