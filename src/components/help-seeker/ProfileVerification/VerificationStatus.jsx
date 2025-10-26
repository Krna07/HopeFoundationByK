/**
 * VerificationStatus Component
 * Displays current verification status and progress
 */

import React from 'react';
import { FaCheck, FaClock, FaTimes, FaExclamationTriangle, FaSpinner } from 'react-icons/fa';
import { VERIFICATION_STATUS } from '../../../utils/constants';

const VerificationStatus = ({ 
  status = VERIFICATION_STATUS.PENDING, 
  submittedAt = null,
  reviewedAt = null,
  rejectionReason = null,
  className = '' 
}) => {
  // Get status configuration
  const getStatusConfig = () => {
    switch (status) {
      case VERIFICATION_STATUS.PENDING:
        return {
          icon: <FaClock className="text-yellow-500" />,
          title: 'Verification Pending',
          description: 'Your documents are being reviewed by our team.',
          bgColor: 'bg-yellow-50',
          borderColor: 'border-yellow-200',
          textColor: 'text-yellow-800'
        };
      case VERIFICATION_STATUS.VERIFIED:
        return {
          icon: <FaCheck className="text-green-500" />,
          title: 'Verification Approved',
          description: 'Your profile has been successfully verified. You can now create help requests.',
          bgColor: 'bg-green-50',
          borderColor: 'border-green-200',
          textColor: 'text-green-800'
        };
      case VERIFICATION_STATUS.REJECTED:
        return {
          icon: <FaTimes className="text-red-500" />,
          title: 'Verification Rejected',
          description: 'Your verification was not approved. Please review the feedback and resubmit.',
          bgColor: 'bg-red-50',
          borderColor: 'border-red-200',
          textColor: 'text-red-800'
        };
      default:
        return {
          icon: <FaSpinner className="text-gray-500 animate-spin" />,
          title: 'Processing',
          description: 'Processing your verification request...',
          bgColor: 'bg-gray-50',
          borderColor: 'border-gray-200',
          textColor: 'text-gray-800'
        };
    }
  };

  const config = getStatusConfig();

  // Format date
  const formatDate = (dateString) => {
    if (!dateString) return null;
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Calculate estimated completion time for pending status
  const getEstimatedCompletion = () => {
    if (status !== VERIFICATION_STATUS.PENDING || !submittedAt) return null;
    
    const submitted = new Date(submittedAt);
    const estimated = new Date(submitted);
    estimated.setDate(estimated.getDate() + 3); // 3 business days
    
    return estimated.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  return (
    <div className={`verification-status ${className}`}>
      <div className={`rounded-lg border p-6 ${config.bgColor} ${config.borderColor}`}>
        {/* Status Header */}
        <div className="flex items-center space-x-3 mb-4">
          <div className="flex-shrink-0 text-2xl">
            {config.icon}
          </div>
          <div>
            <h3 className={`text-lg font-semibold ${config.textColor}`}>
              {config.title}
            </h3>
            <p className={`text-sm ${config.textColor} opacity-90`}>
              {config.description}
            </p>
          </div>
        </div>

        {/* Status Details */}
        <div className="space-y-3">
          {/* Submission Date */}
          {submittedAt && (
            <div className="flex justify-between items-center text-sm">
              <span className={`font-medium ${config.textColor}`}>Submitted:</span>
              <span className={config.textColor}>{formatDate(submittedAt)}</span>
            </div>
          )}

          {/* Review Date */}
          {reviewedAt && (
            <div className="flex justify-between items-center text-sm">
              <span className={`font-medium ${config.textColor}`}>Reviewed:</span>
              <span className={config.textColor}>{formatDate(reviewedAt)}</span>
            </div>
          )}

          {/* Estimated Completion */}
          {status === VERIFICATION_STATUS.PENDING && (
            <div className="flex justify-between items-center text-sm">
              <span className={`font-medium ${config.textColor}`}>Estimated completion:</span>
              <span className={config.textColor}>{getEstimatedCompletion()}</span>
            </div>
          )}
        </div>

        {/* Rejection Reason */}
        {status === VERIFICATION_STATUS.REJECTED && rejectionReason && (
          <div className="mt-4 p-3 bg-red-100 border border-red-200 rounded-md">
            <div className="flex items-start space-x-2">
              <FaExclamationTriangle className="text-red-500 flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="text-sm font-medium text-red-800">Reason for rejection:</h4>
                <p className="text-sm text-red-700 mt-1">{rejectionReason}</p>
              </div>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="mt-6 flex space-x-3">
          {status === VERIFICATION_STATUS.REJECTED && (
            <button className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500">
              Resubmit Verification
            </button>
          )}
          
          {status === VERIFICATION_STATUS.VERIFIED && (
            <button className="px-4 py-2 bg-green-600 text-white text-sm font-medium rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500">
              Create Help Request
            </button>
          )}
          
          {status === VERIFICATION_STATUS.PENDING && (
            <button className="px-4 py-2 bg-gray-600 text-white text-sm font-medium rounded-md hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500">
              View Submitted Documents
            </button>
          )}
        </div>

        {/* Help Text */}
        <div className="mt-4 pt-4 border-t border-gray-200">
          <p className="text-xs text-gray-600">
            {status === VERIFICATION_STATUS.PENDING && 
              'We typically review verification requests within 2-3 business days. You will receive an email notification once the review is complete.'
            }
            {status === VERIFICATION_STATUS.VERIFIED && 
              'Your profile is now verified. You can create help requests and connect with donors on our platform.'
            }
            {status === VERIFICATION_STATUS.REJECTED && 
              'Please address the issues mentioned above and resubmit your verification documents. Contact support if you need assistance.'
            }
          </p>
        </div>
      </div>
    </div>
  );
};

export default VerificationStatus;