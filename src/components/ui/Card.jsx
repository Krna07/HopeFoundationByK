import React from 'react';

const Card = ({ 
  children, 
  className = '', 
  padding = 'md',
  shadow = 'md',
  rounded = 'lg',
  border = true,
  hover = false,
  ...props 
}) => {
  // Padding variants
  const paddingVariants = {
    none: '',
    sm: 'p-3',
    md: 'p-4',
    lg: 'p-6',
    xl: 'p-8'
  };

  // Shadow variants
  const shadowVariants = {
    none: '',
    sm: 'shadow-sm',
    md: 'shadow-md',
    lg: 'shadow-lg',
    xl: 'shadow-xl'
  };

  // Rounded variants
  const roundedVariants = {
    none: '',
    sm: 'rounded-sm',
    md: 'rounded-md',
    lg: 'rounded-lg',
    xl: 'rounded-xl',
    '2xl': 'rounded-2xl'
  };

  // Base styles
  const baseStyles = 'bg-white transition-all duration-200';
  
  // Border styles
  const borderStyles = border ? 'border border-gray-200' : '';
  
  // Hover styles
  const hoverStyles = hover ? 'hover:shadow-lg hover:-translate-y-1' : '';

  // Combine all styles
  const cardClasses = `
    ${baseStyles}
    ${paddingVariants[padding]}
    ${shadowVariants[shadow]}
    ${roundedVariants[rounded]}
    ${borderStyles}
    ${hoverStyles}
    ${className}
  `.trim().replace(/\s+/g, ' ');

  return (
    <div className={cardClasses} {...props}>
      {children}
    </div>
  );
};

// Card Header Component
const CardHeader = ({ children, className = '', ...props }) => {
  return (
    <div 
      className={`border-b border-gray-200 pb-4 mb-4 ${className}`} 
      {...props}
    >
      {children}
    </div>
  );
};

// Card Body Component
const CardBody = ({ children, className = '', ...props }) => {
  return (
    <div className={className} {...props}>
      {children}
    </div>
  );
};

// Card Footer Component
const CardFooter = ({ children, className = '', ...props }) => {
  return (
    <div 
      className={`border-t border-gray-200 pt-4 mt-4 ${className}`} 
      {...props}
    >
      {children}
    </div>
  );
};

// Card Title Component
const CardTitle = ({ children, className = '', as: Component = 'h3', ...props }) => {
  const titleClasses = `text-lg font-semibold text-gray-900 ${className}`;
  
  return (
    <Component className={titleClasses} {...props}>
      {children}
    </Component>
  );
};

// Card Description Component
const CardDescription = ({ children, className = '', ...props }) => {
  return (
    <p 
      className={`text-sm text-gray-600 ${className}`} 
      {...props}
    >
      {children}
    </p>
  );
};

// Export all components
Card.Header = CardHeader;
Card.Body = CardBody;
Card.Footer = CardFooter;
Card.Title = CardTitle;
Card.Description = CardDescription;

export default Card;