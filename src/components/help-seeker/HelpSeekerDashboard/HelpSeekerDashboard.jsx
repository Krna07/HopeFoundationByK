/**
 * HelpSeekerDashboard Component
 * Main dashboard for help-seekers
 */

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../../hooks/useAuth.jsx';
import { useHelpSeeker } from '../HelpSeekerAuth/HelpSeekerProvider';
import ProfileSummary from './ProfileSummary';
import DashboardNavigation from './DashboardNavigation';
import { VerificationBadge } from '../../shared/StatusBadge';
import { VerificationNotifications } from '../ProfileVerification';
import { 
  FaPlus, 
  FaEye, 
  FaComments, 
  FaChartLine, 
  FaExclamationTriangle,
  FaBell,
  FaHeart
} from 'react-icons/fa';

const HelpSeekerDashboard = () => {
  const navigate = useNavigate();
  const { user, isVerified } = useAuth();
  const { profile, requests, loading } = useHelpSeeker();
  
  const [activeTab, setActiveTab] = useState('overview');
  const [notifications, setNotifications] = useState([]);

  // Mock data for demonstration (replace with real data from API)
  const [dashboardData, setDashboardData] = useState({
    totalRequests: 0,
    activeRequests: 0,
    totalRaised: 0,
    totalViews: 0,
    messageCount: 0,
    recentActivity: []
  });

  useEffect(() => {
    // Load dashboard data
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    // This would typically fetch from an API
    // For now, using mock data
    setDashboardData({
      totalRequests: requests.length,
      activeRequests: requests.filter(r => r.status === 'open').length,
      totalRaised: requests.reduce((sum, r) => sum + (r.amountRaised || 0), 0),
      totalViews: requests.reduce((sum, r) => sum + (r.viewCount || 0), 0),
      messageCount: 3, // Mock data
      recentActivity: [
        {
          id: 1,
          type: 'donation',
          message: 'Received $50 donation for Medical Emergency',
          timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString()
        },
        {
          id: 2,
          type: 'message',
          message: 'New message from donor about your request',
          timestamp: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString()
        },
        {
          id: 3,
          type: 'view',
          message: 'Your request was viewed 15 times today',
          timestamp: new Date(Date.now() - 8 * 60 * 60 * 1000).toISOString()
        }
      ]
    });
  };

  // Quick action handlers
  const handleCreateRequest = () => {
    if (!isVerified()) {
      navigate('/help-seeker/verification');
    } else {
      navigate('/help-seeker/requests/create');
    }
  };

  const handleViewRequests = () => {
    navigate('/help-seeker/requests');
  };

  const handleViewMessages = () => {
    navigate('/help-seeker/messages');
  };

  const handleViewProfile = () => {
    navigate('/help-seeker/profile');
  };

  // Format currency
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  };

  // Format time ago
  const formatTimeAgo = (timestamp) => {
    const now = new Date();
    const time = new Date(timestamp);
    const diffInHours = Math.floor((now - time) / (1000 * 60 * 60));
    
    if (diffInHours < 1) return 'Just now';
    if (diffInHours < 24) return `${diffInHours}h ago`;
    return `${Math.floor(diffInHours / 24)}d ago`;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                Welcome back, {user?.name || 'Help-Seeker'}!
              </h1>
              <p className="text-sm text-gray-600 mt-1">
                Manage your profile and help requests
              </p>
            </div>
            
            <div className="flex items-center space-x-4">
              <VerificationBadge status={user?.verificationStatus} />
              <button className="relative p-2 text-gray-400 hover:text-gray-600">
                <FaBell className="w-5 h-5" />
                {notifications.length > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                    {notifications.length}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Sidebar */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
              <ProfileSummary 
                user={user}
                profile={profile}
                onViewProfile={handleViewProfile}
              />
            </div>
            
            <DashboardNavigation 
              activeTab={activeTab}
              onTabChange={setActiveTab}
            />
          </div>

          {/* Main Content */}
          <div className="lg:col-span-3">
            {/* Verification Alert */}
            {!isVerified() && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
                <div className="flex items-start space-x-3">
                  <FaExclamationTriangle className="text-yellow-500 flex-shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-sm font-medium text-yellow-800">
                      Complete Your Verification
                    </h3>
                    <p className="text-sm text-yellow-700 mt-1">
                      You need to complete your profile verification before you can create help requests.
                    </p>
                    <button
                      onClick={() => navigate('/help-seeker/verification')}
                      className="mt-2 px-3 py-1 bg-yellow-600 text-white text-sm font-medium rounded-md hover:bg-yellow-700"
                    >
                      Complete Verification
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Notifications */}
            <VerificationNotifications
              status={user?.verificationStatus}
              className="mb-6"
            />

            {/* Quick Actions */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
              <button
                onClick={handleCreateRequest}
                className="bg-blue-600 text-white p-4 rounded-lg hover:bg-blue-700 transition-colors"
              >
                <FaPlus className="w-6 h-6 mx-auto mb-2" />
                <span className="text-sm font-medium">Create Request</span>
              </button>
              
              <button
                onClick={handleViewRequests}
                className="bg-green-600 text-white p-4 rounded-lg hover:bg-green-700 transition-colors"
              >
                <FaEye className="w-6 h-6 mx-auto mb-2" />
                <span className="text-sm font-medium">View Requests</span>
              </button>
              
              <button
                onClick={handleViewMessages}
                className="bg-purple-600 text-white p-4 rounded-lg hover:bg-purple-700 transition-colors relative"
              >
                <FaComments className="w-6 h-6 mx-auto mb-2" />
                <span className="text-sm font-medium">Messages</span>
                {dashboardData.messageCount > 0 && (
                  <span className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                    {dashboardData.messageCount}
                  </span>
                )}
              </button>
              
              <button
                onClick={() => setActiveTab('analytics')}
                className="bg-orange-600 text-white p-4 rounded-lg hover:bg-orange-700 transition-colors"
              >
                <FaChartLine className="w-6 h-6 mx-auto mb-2" />
                <span className="text-sm font-medium">Analytics</span>
              </button>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              <div className="bg-white rounded-lg shadow-sm p-6">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 bg-blue-100 rounded-md flex items-center justify-center">
                      <FaEye className="w-4 h-4 text-blue-600" />
                    </div>
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Total Requests</p>
                    <p className="text-2xl font-semibold text-gray-900">{dashboardData.totalRequests}</p>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow-sm p-6">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 bg-green-100 rounded-md flex items-center justify-center">
                      <FaChartLine className="w-4 h-4 text-green-600" />
                    </div>
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Active Requests</p>
                    <p className="text-2xl font-semibold text-gray-900">{dashboardData.activeRequests}</p>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow-sm p-6">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 bg-purple-100 rounded-md flex items-center justify-center">
                      <FaHeart className="w-4 h-4 text-purple-600" />
                    </div>
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Total Raised</p>
                    <p className="text-2xl font-semibold text-gray-900">
                      {formatCurrency(dashboardData.totalRaised)}
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow-sm p-6">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 bg-orange-100 rounded-md flex items-center justify-center">
                      <FaEye className="w-4 h-4 text-orange-600" />
                    </div>
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Total Views</p>
                    <p className="text-2xl font-semibold text-gray-900">{dashboardData.totalViews}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Recent Activity */}
            <div className="bg-white rounded-lg shadow-sm">
              <div className="px-6 py-4 border-b border-gray-200">
                <h3 className="text-lg font-medium text-gray-900">Recent Activity</h3>
              </div>
              <div className="p-6">
                {dashboardData.recentActivity.length > 0 ? (
                  <div className="space-y-4">
                    {dashboardData.recentActivity.map((activity) => (
                      <div key={activity.id} className="flex items-start space-x-3">
                        <div className={`
                          flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center
                          ${activity.type === 'donation' ? 'bg-green-100 text-green-600' :
                            activity.type === 'message' ? 'bg-blue-100 text-blue-600' :
                            'bg-gray-100 text-gray-600'}
                        `}>
                          {activity.type === 'donation' && <FaHeart className="w-4 h-4" />}
                          {activity.type === 'message' && <FaComments className="w-4 h-4" />}
                          {activity.type === 'view' && <FaEye className="w-4 h-4" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm text-gray-900">{activity.message}</p>
                          <p className="text-xs text-gray-500 mt-1">
                            {formatTimeAgo(activity.timestamp)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <FaChartLine className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-500">No recent activity</p>
                    <p className="text-sm text-gray-400 mt-1">
                      Create your first help request to get started
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HelpSeekerDashboard;