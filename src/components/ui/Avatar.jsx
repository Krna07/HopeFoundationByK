import React from 'react';

const Avatar = ({ 
  src, 
  alt = '', 
  size = 'md',
  fallback,
  className = '',
  online = false,
  ...props 
}) => {
  // Size variants
  const sizes = {
    xs: 'w-6 h-6 text-xs',
    sm: 'w-8 h-8 text-sm',
    md: 'w-10 h-10 text-base',
    lg: 'w-12 h-12 text-lg',
    xl: 'w-16 h-16 text-xl',
    '2xl': 'w-20 h-20 text-2xl'
  };

  // Online indicator sizes
  const onlineSizes = {
    xs: 'w-1.5 h-1.5',
    sm: 'w-2 h-2',
    md: 'w-2.5 h-2.5',
    lg: 'w-3 h-3',
    xl: 'w-4 h-4',
    '2xl': 'w-5 h-5'
  };

  // Base styles
  const baseStyles = `
    relative inline-flex items-center justify-center
    rounded-full bg-gray-100 text-gray-600 font-medium
    overflow-hidden transition-all duration-200
  `;

  // Combine classes
  const avatarClasses = `
    ${baseStyles}
    ${sizes[size]}
    ${className}
  `.trim().replace(/\s+/g, ' ');

  // Generate fallback text from name or email
  const getFallbackText = () => {
    if (fallback) return fallback;
    if (alt) {
      return alt
        .split(' ')
        .map(word => word[0])
        .join('')
        .toUpperCase()
        .slice(0, 2);
    }
    return '?';
  };

  return (
    <div className={avatarClasses} {...props}>
      {src ? (
        <img 
          src={src} 
          alt={alt}
          className="w-full h-full object-cover"
          onError={(e) => {
            e.target.style.display = 'none';
          }}
        />
      ) : (
        <span className="select-none">
          {getFallbackText()}
        </span>
      )}

      {/* Online Indicator */}
      {online && (
        <span 
          className={`
            absolute bottom-0 right-0 block rounded-full
            bg-success-500 ring-2 ring-white
            ${onlineSizes[size]}
          `}
        />
      )}
    </div>
  );
};

export default Avatar;