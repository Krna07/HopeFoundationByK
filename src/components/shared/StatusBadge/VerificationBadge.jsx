/**
 * VerificationBadge Component
 * Specialized badge for verification status
 */

import React from 'react';
import { FaCheck, FaClock, FaTimes, FaShieldAlt } from 'react-icons/fa';
import { VERIFICATION_STATUS } from '../../../utils/constants';

const VerificationBadge = ({ 
  status = VERIFICATION_STATUS.PENDING,
  size = 'md',
  showLabel = true,
  className = '' 
}) => {
  // Verification status configurations
  const getStatusConfig = () => {
    switch (status) {
      case VERIFICATION_STATUS.VERIFIED:
        return {
          icon: FaShieldAlt,
          label: 'Verified',
          bgColor: 'bg-green-100',
          textColor: 'text-green-800',
          borderColor: 'border-green-200',
          iconColor: 'text-green-600'
        };
      case VERIFICATION_STATUS.PENDING:
        return {
          icon: FaClock,
          label: 'Pending Verification',
          bgColor: 'bg-yellow-100',
          textColor: 'text-yellow-800',
          borderColor: 'border-yellow-200',
          iconColor: 'text-yellow-600'
        };
      case VERIFICATION_STATUS.REJECTED:
        return {
          icon: FaTimes,
          label: 'Verification Failed',
          bgColor: 'bg-red-100',
          textColor: 'text-red-800',
          borderColor: 'border-red-200',
          iconColor: 'text-red-600'
        };
      default:
        return {
          icon: FaClock,
          label: 'Not Verified',
          bgColor: 'bg-gray-100',
          textColor: 'text-gray-800',
          borderColor: 'border-gray-200',
          iconColor: 'text-gray-600'
        };
    }
  };

  // Size configurations
  const getSizeConfig = () => {
    switch (size) {
      case 'sm':
        return {
          padding: showLabel ? 'px-2 py-1' : 'p-1',
          text: 'text-xs',
          icon: 'w-3 h-3'
        };
      case 'lg':
        return {
          padding: showLabel ? 'px-4 py-2' : 'p-2',
          text: 'text-base',
          icon: 'w-5 h-5'
        };
      case 'md':
      default:
        return {
          padding: showLabel ? 'px-3 py-1' : 'p-1.5',
          text: 'text-sm',
          icon: 'w-4 h-4'
        };
    }
  };

  const statusConfig = getStatusConfig();
  const sizeConfig = getSizeConfig();
  const IconComponent = statusConfig.icon;

  return (
    <span
      className={`
        inline-flex items-center font-medium rounded-full border
        ${sizeConfig.padding} ${sizeConfig.text}
        ${statusConfig.bgColor} ${statusConfig.textColor} ${statusConfig.borderColor}
        ${className}
      `}
      title={statusConfig.label}
    >
      <IconComponent 
        className={`
          ${sizeConfig.icon} ${statusConfig.iconColor}
          ${showLabel ? 'mr-1.5' : ''}
        `} 
      />
      {showLabel && statusConfig.label}
    </span>
  );
};

export default VerificationBadge;