/**
 * Help-Seeker Provider Component
 * Provides help-seeker specific context and state management
 */

import React, { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from '../../../hooks/useAuth.jsx';
import { USER_ROLES } from '../../../utils/constants';

// Create Help-Seeker Context
const HelpSeekerContext = createContext();

/**
 * Help-Seeker Provider Component
 */
export const HelpSeekerProvider = ({ children }) => {
  const { user, isAuthenticated, hasRole } = useAuth();
  const [profile, setProfile] = useState(null);
  const [verificationData, setVerificationData] = useState(null);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Check if current user is a help-seeker
  const isHelpSeeker = isAuthenticated && hasRole(USER_ROLES.HELP_SEEKER);

  useEffect(() => {
    if (isHelpSeeker && user) {
      setProfile({
        id: user.id,
        name: user.name,
        email: user.email,
        verificationStatus: user.verificationStatus,
        ...user
      });
    } else {
      setProfile(null);
    }
  }, [user, isHelpSeeker]);

  const updateProfile = (profileData) => {
    setProfile(prev => ({ ...prev, ...profileData }));
  };

  const updateVerificationData = (data) => {
    setVerificationData(data);
  };

  const addRequest = (request) => {
    setRequests(prev => [request, ...prev]);
  };

  const updateRequest = (requestId, updates) => {
    setRequests(prev => 
      prev.map(req => 
        req.id === requestId ? { ...req, ...updates } : req
      )
    );
  };

  const removeRequest = (requestId) => {
    setRequests(prev => prev.filter(req => req.id !== requestId));
  };

  const clearError = () => {
    setError(null);
  };

  const value = {
    profile,
    verificationData,
    requests,
    loading,
    error,
    isHelpSeeker,
    updateProfile,
    updateVerificationData,
    addRequest,
    updateRequest,
    removeRequest,
    clearError,
    setLoading,
    setError
  };

  return (
    <HelpSeekerContext.Provider value={value}>
      {children}
    </HelpSeekerContext.Provider>
  );
};

/**
 * useHelpSeeker Hook
 * @returns {Object} Help-seeker context value
 */
export const useHelpSeeker = () => {
  const context = useContext(HelpSeekerContext);
  if (!context) {
    throw new Error('useHelpSeeker must be used within a HelpSeekerProvider');
  }
  return context;
};

export default HelpSeekerProvider;