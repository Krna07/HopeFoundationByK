/**
 * ProfileSummary Component
 * Displays user profile summary in the dashboard sidebar
 */

import React from 'react';
import { FaUser, FaMapMarkerAlt, FaCalendarAlt, FaEdit } from 'react-icons/fa';
import { VerificationBadge } from '../../shared/StatusBadge';

const ProfileSummary = ({ 
  user, 
  profile, 
  onViewProfile,
  className = '' 
}) => {
  // Format join date
  const formatJoinDate = (dateString) => {
    if (!dateString) return 'Recently joined';
    
    const date = new Date(dateString);
    return `Joined ${date.toLocaleDateString('en-US', { 
      month: 'short', 
      year: 'numeric' 
    })}`;
  };

  // Get profile completion percentage
  const getProfileCompletion = () => {
    if (!user) return 0;
    
    let completed = 0;
    const total = 5;
    
    if (user.name) completed++;
    if (user.email) completed++;
    if (user.phone) completed++;
    if (profile?.location) completed++;
    if (user.verificationStatus === 'verified') completed++;
    
    return Math.round((completed / total) * 100);
  };

  const completionPercentage = getProfileCompletion();

  return (
    <div className={`profile-summary ${className}`}>
      {/* Profile Header */}
      <div className="text-center mb-4">
        {/* Avatar */}
        <div className="relative inline-block">
          <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white text-xl font-semibold">
            {user?.name ? user.name.charAt(0).toUpperCase() : <FaUser />}
          </div>
          
          {/* Verification Badge */}
          <div className="absolute -bottom-1 -right-1">
            <VerificationBadge 
              status={user?.verificationStatus} 
              size="sm" 
              showLabel={false}
            />
          </div>
        </div>

        {/* Name and Location */}
        <h3 className="text-lg font-semibold text-gray-900 mt-3">
          {user?.name || 'Help-Seeker'}
        </h3>
        
        {profile?.location && (
          <div className="flex items-center justify-center text-sm text-gray-600 mt-1">
            <FaMapMarkerAlt className="w-3 h-3 mr-1" />
            {profile.location}
          </div>
        )}

        {/* Join Date */}
        <div className="flex items-center justify-center text-xs text-gray-500 mt-1">
          <FaCalendarAlt className="w-3 h-3 mr-1" />
          {formatJoinDate(user?.createdAt)}
        </div>
      </div>

      {/* Profile Completion */}
      <div className="mb-4">
        <div className="flex justify-between items-center mb-2">
          <span className="text-sm font-medium text-gray-700">Profile Completion</span>
          <span className="text-sm font-medium text-gray-900">{completionPercentage}%</span>
        </div>
        
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div
            className={`
              h-2 rounded-full transition-all duration-300
              ${completionPercentage === 100 
                ? 'bg-green-500' 
                : completionPercentage >= 75 
                ? 'bg-blue-500' 
                : completionPercentage >= 50 
                ? 'bg-yellow-500' 
                : 'bg-red-500'
              }
            `}
            style={{ width: `${completionPercentage}%` }}
          />
        </div>
        
        {completionPercentage < 100 && (
          <p className="text-xs text-gray-500 mt-1">
            Complete your profile to improve your chances of receiving help
          </p>
        )}
      </div>

      {/* Profile Stats */}
      <div className="grid grid-cols-2 gap-4 mb-4">
        <div className="text-center">
          <div className="text-lg font-semibold text-gray-900">
            {profile?.totalRequests || 0}
          </div>
          <div className="text-xs text-gray-600">Requests</div>
        </div>
        
        <div className="text-center">
          <div className="text-lg font-semibold text-gray-900">
            ${profile?.totalRaised || 0}
          </div>
          <div className="text-xs text-gray-600">Raised</div>
        </div>
      </div>

      {/* Verification Status */}
      <div className="mb-4 p-3 bg-gray-50 rounded-lg">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-gray-700">Verification Status</span>
          <VerificationBadge status={user?.verificationStatus} size="sm" />
        </div>
        
        <div className="text-xs text-gray-600">
          {user?.verificationStatus === 'verified' && 
            'Your profile is verified and trusted by donors'
          }
          {user?.verificationStatus === 'pending' && 
            'Your verification is being reviewed'
          }
          {user?.verificationStatus === 'rejected' && 
            'Please resubmit your verification documents'
          }
          {!user?.verificationStatus && 
            'Complete verification to build trust with donors'
          }
        </div>
      </div>

      {/* Action Button */}
      <button
        onClick={onViewProfile}
        className="w-full flex items-center justify-center px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors"
      >
        <FaEdit className="w-4 h-4 mr-2" />
        Edit Profile
      </button>

      {/* Quick Tips */}
      {completionPercentage < 100 && (
        <div className="mt-4 p-3 bg-blue-50 rounded-lg">
          <h4 className="text-sm font-medium text-blue-900 mb-2">Quick Tips:</h4>
          <ul className="text-xs text-blue-800 space-y-1">
            {!user?.name && <li>• Add your full name</li>}
            {!profile?.location && <li>• Add your location</li>}
            {user?.verificationStatus !== 'verified' && <li>• Complete verification</li>}
            {!user?.phone && <li>• Add phone number</li>}
          </ul>
        </div>
      )}
    </div>
  );
};

export default ProfileSummary;