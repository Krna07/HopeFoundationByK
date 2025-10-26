/**
 * VerificationNotifications Component
 * Displays status update notifications for verification
 */

import React, { useState, useEffect } from 'react';
import { FaCheck, FaTimes, FaClock, FaBell, FaEnvelope } from 'react-icons/fa';
import { VERIFICATION_STATUS } from '../../../utils/constants';

const VerificationNotifications = ({ 
  status,
  previousStatus = null,
  submittedAt = null,
  reviewedAt = null,
  rejectionReason = null,
  onDismiss = null,
  className = '' 
}) => {
  const [notifications, setNotifications] = useState([]);
  const [dismissedNotifications, setDismissedNotifications] = useState(new Set());

  // Generate notifications based on status changes
  useEffect(() => {
    const newNotifications = [];

    // Status change notifications
    if (previousStatus && previousStatus !== status) {
      switch (status) {
        case VERIFICATION_STATUS.VERIFIED:
          newNotifications.push({
            id: 'verification-approved',
            type: 'success',
            icon: FaCheck,
            title: 'Verification Approved!',
            message: 'Congratulations! Your profile has been successfully verified. You can now create help requests and connect with donors.',
            timestamp: reviewedAt || new Date().toISOString(),
            actions: [
              { label: 'Create Help Request', action: 'create-request', primary: true },
              { label: 'View Dashboard', action: 'view-dashboard' }
            ]
          });
          break;

        case VERIFICATION_STATUS.REJECTED:
          newNotifications.push({
            id: 'verification-rejected',
            type: 'error',
            icon: FaTimes,
            title: 'Verification Not Approved',
            message: rejectionReason || 'Your verification was not approved. Please review the feedback and resubmit your documents.',
            timestamp: reviewedAt || new Date().toISOString(),
            actions: [
              { label: 'Resubmit Documents', action: 'resubmit', primary: true },
              { label: 'Contact Support', action: 'contact-support' }
            ]
          });
          break;

        case VERIFICATION_STATUS.PENDING:
          if (previousStatus !== VERIFICATION_STATUS.PENDING) {
            newNotifications.push({
              id: 'verification-submitted',
              type: 'info',
              icon: FaClock,
              title: 'Verification Submitted',
              message: 'Your verification documents have been submitted successfully. We will review them within 2-3 business days.',
              timestamp: submittedAt || new Date().toISOString(),
              actions: [
                { label: 'View Status', action: 'view-status' }
              ]
            });
          }
          break;
      }
    }

    // Reminder notifications for pending status
    if (status === VERIFICATION_STATUS.PENDING && submittedAt) {
      const submitted = new Date(submittedAt);
      const now = new Date();
      const daysSinceSubmission = Math.floor((now - submitted) / (1000 * 60 * 60 * 24));

      if (daysSinceSubmission >= 3) {
        newNotifications.push({
          id: 'verification-reminder',
          type: 'warning',
          icon: FaClock,
          title: 'Verification In Progress',
          message: `Your verification has been under review for ${daysSinceSubmission} days. We appreciate your patience as we carefully review all submissions.`,
          timestamp: new Date().toISOString(),
          actions: [
            { label: 'Contact Support', action: 'contact-support' }
          ]
        });
      }
    }

    setNotifications(prev => {
      const existingIds = new Set(prev.map(n => n.id));
      const uniqueNew = newNotifications.filter(n => !existingIds.has(n.id));
      return [...prev, ...uniqueNew];
    });
  }, [status, previousStatus, submittedAt, reviewedAt, rejectionReason]);

  // Handle notification dismissal
  const dismissNotification = (notificationId) => {
    setDismissedNotifications(prev => new Set([...prev, notificationId]));
    if (onDismiss) {
      onDismiss(notificationId);
    }
  };

  // Handle notification actions
  const handleAction = (action, notificationId) => {
    switch (action) {
      case 'create-request':
        // Navigate to create request page
        window.location.href = '/help-seeker/requests/create';
        break;
      case 'view-dashboard':
        // Navigate to dashboard
        window.location.href = '/help-seeker/dashboard';
        break;
      case 'resubmit':
        // Navigate to verification page
        window.location.href = '/help-seeker/verification';
        break;
      case 'contact-support':
        // Open support contact
        window.location.href = 'mailto:support@hopefoundation.org';
        break;
      case 'view-status':
        // Stay on current page or scroll to status
        break;
      default:
        console.log('Unknown action:', action);
    }
    
    // Dismiss notification after action
    dismissNotification(notificationId);
  };

  // Filter out dismissed notifications
  const visibleNotifications = notifications.filter(n => !dismissedNotifications.has(n.id));

  if (visibleNotifications.length === 0) {
    return null;
  }

  return (
    <div className={`verification-notifications space-y-4 ${className}`}>
      {visibleNotifications.map((notification) => {
        const IconComponent = notification.icon;
        
        return (
          <div
            key={notification.id}
            className={`
              rounded-lg border p-4 shadow-sm
              ${notification.type === 'success' 
                ? 'bg-green-50 border-green-200' 
                : notification.type === 'error'
                ? 'bg-red-50 border-red-200'
                : notification.type === 'warning'
                ? 'bg-yellow-50 border-yellow-200'
                : 'bg-blue-50 border-blue-200'
              }
            `}
          >
            <div className="flex items-start space-x-3">
              {/* Icon */}
              <div
                className={`
                  flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center
                  ${notification.type === 'success'
                    ? 'bg-green-100 text-green-600'
                    : notification.type === 'error'
                    ? 'bg-red-100 text-red-600'
                    : notification.type === 'warning'
                    ? 'bg-yellow-100 text-yellow-600'
                    : 'bg-blue-100 text-blue-600'
                  }
                `}
              >
                <IconComponent className="w-4 h-4" />
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between">
                  <div>
                    <h4
                      className={`
                        text-sm font-medium
                        ${notification.type === 'success'
                          ? 'text-green-900'
                          : notification.type === 'error'
                          ? 'text-red-900'
                          : notification.type === 'warning'
                          ? 'text-yellow-900'
                          : 'text-blue-900'
                        }
                      `}
                    >
                      {notification.title}
                    </h4>
                    <p
                      className={`
                        text-sm mt-1
                        ${notification.type === 'success'
                          ? 'text-green-700'
                          : notification.type === 'error'
                          ? 'text-red-700'
                          : notification.type === 'warning'
                          ? 'text-yellow-700'
                          : 'text-blue-700'
                        }
                      `}
                    >
                      {notification.message}
                    </p>
                  </div>

                  {/* Dismiss Button */}
                  <button
                    onClick={() => dismissNotification(notification.id)}
                    className="flex-shrink-0 ml-4 text-gray-400 hover:text-gray-600 focus:outline-none"
                  >
                    <FaTimes className="w-4 h-4" />
                  </button>
                </div>

                {/* Timestamp */}
                {notification.timestamp && (
                  <p className="text-xs text-gray-500 mt-2">
                    {new Date(notification.timestamp).toLocaleString()}
                  </p>
                )}

                {/* Actions */}
                {notification.actions && notification.actions.length > 0 && (
                  <div className="flex space-x-2 mt-3">
                    {notification.actions.map((action, index) => (
                      <button
                        key={index}
                        onClick={() => handleAction(action.action, notification.id)}
                        className={`
                          px-3 py-1 text-xs font-medium rounded-md focus:outline-none focus:ring-2 focus:ring-offset-2
                          ${action.primary
                            ? notification.type === 'success'
                              ? 'bg-green-600 text-white hover:bg-green-700 focus:ring-green-500'
                              : notification.type === 'error'
                              ? 'bg-red-600 text-white hover:bg-red-700 focus:ring-red-500'
                              : notification.type === 'warning'
                              ? 'bg-yellow-600 text-white hover:bg-yellow-700 focus:ring-yellow-500'
                              : 'bg-blue-600 text-white hover:bg-blue-700 focus:ring-blue-500'
                            : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50 focus:ring-gray-500'
                          }
                        `}
                      >
                        {action.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default VerificationNotifications;