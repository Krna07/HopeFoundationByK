import React from 'react';

const ProgressBar = ({ 
  value = 0, 
  max = 100, 
  size = 'md',
  variant = 'primary',
  showLabel = false,
  label,
  className = '',
  animated = false,
  striped = false,
  ...props 
}) => {
  // Calculate percentage
  const percentage = Math.min(Math.max((value / max) * 100, 0), 100);

  // Size variants
  const sizes = {
    xs: 'h-1',
    sm: 'h-2',
    md: 'h-3',
    lg: 'h-4',
    xl: 'h-6'
  };

  // Variant colors
  const variants = {
    primary: 'bg-primary-500',
    secondary: 'bg-secondary-500',
    success: 'bg-success-500',
    warning: 'bg-warning-500',
    error: 'bg-error-500',
    info: 'bg-blue-500'
  };

  // Base container styles
  const containerStyles = `
    w-full bg-gray-200 rounded-full overflow-hidden
    ${sizes[size]}
    ${className}
  `;

  // Progress bar styles
  const progressStyles = `
    h-full transition-all duration-500 ease-out rounded-full
    ${variants[variant]}
    ${animated ? 'animate-pulse' : ''}
    ${striped ? 'bg-gradient-to-r from-transparent via-white/20 to-transparent bg-[length:20px_20px]' : ''}
  `;

  return (
    <div className="w-full">
      {/* Label */}
      {(showLabel || label) && (
        <div className="flex justify-between items-center mb-2">
          <span className="text-sm font-medium text-gray-700">
            {label || 'Progress'}
          </span>
          <span className="text-sm text-gray-500">
            {Math.round(percentage)}%
          </span>
        </div>
      )}

      {/* Progress Bar */}
      <div className={containerStyles} {...props}>
        <div 
          className={progressStyles}
          style={{ width: `${percentage}%` }}
          role="progressbar"
          aria-valuenow={value}
          aria-valuemin={0}
          aria-valuemax={max}
        />
      </div>

      {/* Value Display */}
      {showLabel && !label && (
        <div className="flex justify-between items-center mt-1">
          <span className="text-xs text-gray-500">{value}</span>
          <span className="text-xs text-gray-500">{max}</span>
        </div>
      )}
    </div>
  );
};

export default ProgressBar;