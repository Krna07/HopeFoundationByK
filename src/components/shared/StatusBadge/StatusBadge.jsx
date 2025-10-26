/**
 * StatusBadge Component
 * Generic status badge for various statuses
 */

import React from 'react';
import { FaCheck, FaClock, FaTimes, FaExclamationTriangle, FaSpinner } from 'react-icons/fa';

const StatusBadge = ({ 
  status, 
  size = 'md', // 'sm', 'md', 'lg'
  variant = 'default', // 'default', 'outline', 'solid'
  showIcon = true,
  className = '' 
}) => {
  // Status configurations
  const statusConfigs = {
    pending: {
      icon: FaClock,
      label: 'Pending',
      colors: {
        default: 'bg-yellow-100 text-yellow-800 border-yellow-200',
        outline: 'border-yellow-300 text-yellow-700 bg-transparent',
        solid: 'bg-yellow-500 text-white border-yellow-500'
      }
    },
    verified: {
      icon: FaCheck,
      label: 'Verified',
      colors: {
        default: 'bg-green-100 text-green-800 border-green-200',
        outline: 'border-green-300 text-green-700 bg-transparent',
        solid: 'bg-green-500 text-white border-green-500'
      }
    },
    approved: {
      icon: FaCheck,
      label: 'Approved',
      colors: {
        default: 'bg-green-100 text-green-800 border-green-200',
        outline: 'border-green-300 text-green-700 bg-transparent',
        solid: 'bg-green-500 text-white border-green-500'
      }
    },
    rejected: {
      icon: FaTimes,
      label: 'Rejected',
      colors: {
        default: 'bg-red-100 text-red-800 border-red-200',
        outline: 'border-red-300 text-red-700 bg-transparent',
        solid: 'bg-red-500 text-white border-red-500'
      }
    },
    failed: {
      icon: FaTimes,
      label: 'Failed',
      colors: {
        default: 'bg-red-100 text-red-800 border-red-200',
        outline: 'border-red-300 text-red-700 bg-transparent',
        solid: 'bg-red-500 text-white border-red-500'
      }
    },
    processing: {
      icon: FaSpinner,
      label: 'Processing',
      colors: {
        default: 'bg-blue-100 text-blue-800 border-blue-200',
        outline: 'border-blue-300 text-blue-700 bg-transparent',
        solid: 'bg-blue-500 text-white border-blue-500'
      }
    },
    warning: {
      icon: FaExclamationTriangle,
      label: 'Warning',
      colors: {
        default: 'bg-orange-100 text-orange-800 border-orange-200',
        outline: 'border-orange-300 text-orange-700 bg-transparent',
        solid: 'bg-orange-500 text-white border-orange-500'
      }
    },
    active: {
      icon: FaCheck,
      label: 'Active',
      colors: {
        default: 'bg-green-100 text-green-800 border-green-200',
        outline: 'border-green-300 text-green-700 bg-transparent',
        solid: 'bg-green-500 text-white border-green-500'
      }
    },
    inactive: {
      icon: FaTimes,
      label: 'Inactive',
      colors: {
        default: 'bg-gray-100 text-gray-800 border-gray-200',
        outline: 'border-gray-300 text-gray-700 bg-transparent',
        solid: 'bg-gray-500 text-white border-gray-500'
      }
    },
    open: {
      icon: FaClock,
      label: 'Open',
      colors: {
        default: 'bg-blue-100 text-blue-800 border-blue-200',
        outline: 'border-blue-300 text-blue-700 bg-transparent',
        solid: 'bg-blue-500 text-white border-blue-500'
      }
    },
    closed: {
      icon: FaCheck,
      label: 'Closed',
      colors: {
        default: 'bg-gray-100 text-gray-800 border-gray-200',
        outline: 'border-gray-300 text-gray-700 bg-transparent',
        solid: 'bg-gray-500 text-white border-gray-500'
      }
    },
    funded: {
      icon: FaCheck,
      label: 'Funded',
      colors: {
        default: 'bg-green-100 text-green-800 border-green-200',
        outline: 'border-green-300 text-green-700 bg-transparent',
        solid: 'bg-green-500 text-white border-green-500'
      }
    }
  };

  // Size configurations
  const sizeConfigs = {
    sm: {
      padding: 'px-2 py-1',
      text: 'text-xs',
      icon: 'w-3 h-3'
    },
    md: {
      padding: 'px-3 py-1',
      text: 'text-sm',
      icon: 'w-4 h-4'
    },
    lg: {
      padding: 'px-4 py-2',
      text: 'text-base',
      icon: 'w-5 h-5'
    }
  };

  const config = statusConfigs[status?.toLowerCase()] || statusConfigs.pending;
  const sizeConfig = sizeConfigs[size];
  const IconComponent = config.icon;

  return (
    <span
      className={`
        inline-flex items-center font-medium rounded-full border
        ${sizeConfig.padding} ${sizeConfig.text}
        ${config.colors[variant]}
        ${className}
      `}
    >
      {showIcon && (
        <IconComponent 
          className={`
            ${sizeConfig.icon} mr-1.5
            ${status?.toLowerCase() === 'processing' ? 'animate-spin' : ''}
          `} 
        />
      )}
      {config.label}
    </span>
  );
};

export default StatusBadge;