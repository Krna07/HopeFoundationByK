/**
 * DashboardNavigation Component
 * Navigation menu for the help-seeker dashboard
 */

import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { 
  FaHome, 
  FaUser, 
  FaClipboardList, 
  FaComments, 
  FaChartLine, 
  FaCog,
  FaShieldAlt,
  FaHeart,
  FaSignOutAlt
} from 'react-icons/fa';
import { useAuth } from '../../../hooks/useAuth.jsx';

const DashboardNavigation = ({ 
  activeTab = 'overview', 
  onTabChange,
  className = '' 
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { logout } = useAuth();

  // Navigation items
  const navigationItems = [
    {
      id: 'overview',
      label: 'Overview',
      icon: FaHome,
      path: '/help-seeker/dashboard',
      description: 'Dashboard overview'
    },
    {
      id: 'profile',
      label: 'Profile',
      icon: FaUser,
      path: '/help-seeker/profile',
      description: 'Manage your profile'
    },
    {
      id: 'verification',
      label: 'Verification',
      icon: FaShieldAlt,
      path: '/help-seeker/verification',
      description: 'Verification status'
    },
    {
      id: 'requests',
      label: 'My Requests',
      icon: FaClipboardList,
      path: '/help-seeker/requests',
      description: 'Manage help requests'
    },
    {
      id: 'messages',
      label: 'Messages',
      icon: FaComments,
      path: '/help-seeker/messages',
      description: 'Chat with donors',
      badge: 3 // Mock unread count
    },
    {
      id: 'donations',
      label: 'Donations',
      icon: FaHeart,
      path: '/help-seeker/donations',
      description: 'View received donations'
    },
    {
      id: 'analytics',
      label: 'Analytics',
      icon: FaChartLine,
      path: '/help-seeker/analytics',
      description: 'Request performance'
    }
  ];

  const settingsItems = [
    {
      id: 'settings',
      label: 'Settings',
      icon: FaCog,
      path: '/help-seeker/settings',
      description: 'Account settings'
    }
  ];

  // Handle navigation
  const handleNavigation = (item) => {
    if (item.path) {
      navigate(item.path);
    }
    if (onTabChange) {
      onTabChange(item.id);
    }
  };

  // Handle logout
  const handleLogout = async () => {
    try {
      await logout();
      navigate('/help-seeker/login');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  // Check if item is active
  const isActive = (item) => {
    if (location.pathname === item.path) return true;
    if (item.id === activeTab) return true;
    return false;
  };

  // Render navigation item
  const renderNavItem = (item) => {
    const IconComponent = item.icon;
    const active = isActive(item);

    return (
      <button
        key={item.id}
        onClick={() => handleNavigation(item)}
        className={`
          w-full flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors
          ${active
            ? 'bg-blue-100 text-blue-700 border-r-2 border-blue-500'
            : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
          }
        `}
        title={item.description}
      >
        <IconComponent className={`
          w-4 h-4 mr-3 flex-shrink-0
          ${active ? 'text-blue-500' : 'text-gray-400'}
        `} />
        
        <span className="flex-1 text-left">{item.label}</span>
        
        {/* Badge for unread items */}
        {item.badge && item.badge > 0 && (
          <span className="ml-2 px-2 py-0.5 text-xs font-medium bg-red-500 text-white rounded-full">
            {item.badge > 99 ? '99+' : item.badge}
          </span>
        )}
      </button>
    );
  };

  return (
    <nav className={`dashboard-navigation ${className}`}>
      <div className="bg-white rounded-lg shadow-sm">
        {/* Main Navigation */}
        <div className="p-4">
          <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
            Dashboard
          </h3>
          <div className="space-y-1">
            {navigationItems.map(renderNavItem)}
          </div>
        </div>

        {/* Divider */}
        <div className="border-t border-gray-200" />

        {/* Settings */}
        <div className="p-4">
          <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
            Account
          </h3>
          <div className="space-y-1">
            {settingsItems.map(renderNavItem)}
            
            {/* Logout Button */}
            <button
              onClick={handleLogout}
              className="w-full flex items-center px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 hover:text-red-700 rounded-md transition-colors"
            >
              <FaSignOutAlt className="w-4 h-4 mr-3 flex-shrink-0" />
              <span className="flex-1 text-left">Sign Out</span>
            </button>
          </div>
        </div>

        {/* Help Section */}
        <div className="border-t border-gray-200 p-4">
          <div className="bg-blue-50 rounded-lg p-3">
            <h4 className="text-sm font-medium text-blue-900 mb-1">Need Help?</h4>
            <p className="text-xs text-blue-700 mb-2">
              Contact our support team for assistance
            </p>
            <a
              href="mailto:support@hopefoundation.org"
              className="text-xs font-medium text-blue-600 hover:text-blue-500"
            >
              support@hopefoundation.org
            </a>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default DashboardNavigation;