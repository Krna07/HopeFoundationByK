/**
 * Authentication Service
 * Handles user registration, login, and authentication state management
 */

import axios from 'axios';
import { secureStorage, isTokenExpired, decodeJwtPayload } from '../utils/security';
import { USER_ROLES, STORAGE_KEYS, ERROR_MESSAGES } from '../utils/constants';

class AuthService {
  constructor() {
    this.baseURL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';
    this.token = secureStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
    this.refreshToken = secureStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);
    
    // Set up axios interceptors for automatic token handling
    this.setupAxiosInterceptors();
  }

  /**
   * Set up axios interceptors for automatic token handling
   */
  setupAxiosInterceptors() {
    // Request interceptor to add auth token
    axios.interceptors.request.use(
      (config) => {
        if (this.token && !isTokenExpired(this.token)) {
          config.headers.Authorization = `Bearer ${this.token}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Response interceptor to handle token refresh
    axios.interceptors.response.use(
      (response) => response,
      async (error) => {
        const originalRequest = error.config;
        
        if (error.response?.status === 401 && !originalRequest._retry) {
          originalRequest._retry = true;
          
          try {
            await this.refreshAuthToken();
            originalRequest.headers.Authorization = `Bearer ${this.token}`;
            return axios(originalRequest);
          } catch (refreshError) {
            this.logout();
            return Promise.reject(refreshError);
          }
        }
        
        return Promise.reject(error);
      }
    );
  }

  /**
   * Register a new help-seeker
   * @param {Object} userData - User registration data
   * @returns {Promise<Object>} User object
   */
  async registerHelpSeeker(userData) {
    try {
      const registrationData = {
        ...userData,
        role: USER_ROLES.HELP_SEEKER
      };

      const response = await axios.post(`${this.baseURL}/auth/register-help-seeker`, registrationData);
      
      if (response.data.token) {
        this.setAuthTokens(response.data.token, response.data.refreshToken);
      }

      return {
        success: true,
        user: response.data.user,
        message: response.data.message || 'Registration successful'
      };
    } catch (error) {
      throw new Error(error.response?.data?.message || ERROR_MESSAGES.NETWORK_ERROR);
    }
  }

  /**
   * Login with Google OAuth
   * @returns {Promise<Object>} User object
   */
  async loginWithGoogle() {
    try {
      // For now, redirect to Google OAuth endpoint
      // In a real implementation, you'd use Google OAuth SDK
      const googleAuthUrl = `${this.baseURL}/auth/google`;
      window.location.href = googleAuthUrl;
      
      // This would be handled by a callback route in a real implementation
      return { success: true, message: 'Redirecting to Google...' };
    } catch (error) {
      throw new Error(error.response?.data?.message || ERROR_MESSAGES.NETWORK_ERROR);
    }
  }

  /**
   * Login with email and password
   * @param {string} email - User email
   * @param {string} password - User password
   * @returns {Promise<Object>} User object
   */
  async loginWithEmail(email, password) {
    try {
      const response = await axios.post(`${this.baseURL}/auth/login`, {
        email,
        password,
        role: USER_ROLES.HELP_SEEKER
      });

      if (response.data.token) {
        this.setAuthTokens(response.data.token, response.data.refreshToken);
      }

      return {
        success: true,
        user: response.data.user,
        message: response.data.message || 'Login successful'
      };
    } catch (error) {
      throw new Error(error.response?.data?.message || ERROR_MESSAGES.NETWORK_ERROR);
    }
  }

  /**
   * Get current authenticated user
   * @returns {Object|null} Current user or null
   */
  getCurrentUser() {
    if (!this.token || isTokenExpired(this.token)) {
      return null;
    }

    const payload = decodeJwtPayload(this.token);
    return payload ? {
      id: payload.userId || payload.id,
      email: payload.email,
      name: payload.name,
      role: payload.role,
      verificationStatus: payload.verificationStatus
    } : null;
  }

  /**
   * Logout current user
   * @returns {Promise<void>}
   */
  async logout() {
    try {
      // Call logout endpoint to invalidate tokens on server
      if (this.token) {
        await axios.post(`${this.baseURL}/auth/logout`, {
          refreshToken: this.refreshToken
        });
      }
    } catch (error) {
      // Continue with logout even if server call fails
      console.error('Logout error:', error);
    } finally {
      this.clearAuthTokens();
    }
  }

  /**
   * Refresh authentication token
   * @returns {Promise<void>}
   */
  async refreshAuthToken() {
    if (!this.refreshToken) {
      throw new Error('No refresh token available');
    }

    try {
      const response = await axios.post(`${this.baseURL}/auth/refresh`, {
        refreshToken: this.refreshToken
      });

      this.setAuthTokens(response.data.token, response.data.refreshToken);
    } catch (error) {
      this.clearAuthTokens();
      throw new Error('Token refresh failed');
    }
  }

  /**
   * Set authentication tokens
   * @param {string} token - JWT token
   * @param {string} refreshToken - Refresh token
   */
  setAuthTokens(token, refreshToken) {
    this.token = token;
    this.refreshToken = refreshToken;
    
    secureStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, token);
    if (refreshToken) {
      secureStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, refreshToken);
    }
  }

  /**
   * Clear authentication tokens
   */
  clearAuthTokens() {
    this.token = null;
    this.refreshToken = null;
    
    secureStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN);
    secureStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
  }

  /**
   * Check if user is authenticated
   * @returns {boolean} Authentication status
   */
  isAuthenticated() {
    return !!this.token && !isTokenExpired(this.token);
  }

  /**
   * Get authentication token
   * @returns {string|null} Auth token
   */
  getToken() {
    return this.token;
  }

  /**
   * Check if user has specific role
   * @param {string} role - Role to check
   * @returns {boolean} Whether user has the role
   */
  hasRole(role) {
    const user = this.getCurrentUser();
    return user?.role === role;
  }

  /**
   * Check if user is verified
   * @returns {boolean} Whether user is verified
   */
  isVerified() {
    const user = this.getCurrentUser();
    return user?.verificationStatus === 'verified';
  }

  /**
   * Update user profile
   * @param {Object} profileData - Profile data to update
   * @returns {Promise<Object>} Updated user data
   */
  async updateProfile(profileData) {
    try {
      const response = await axios.put(`${this.baseURL}/users/profile`, profileData);
      return {
        success: true,
        user: response.data.user,
        message: response.data.message || 'Profile updated successfully'
      };
    } catch (error) {
      throw new Error(error.response?.data?.message || ERROR_MESSAGES.NETWORK_ERROR);
    }
  }

  /**
   * Request password reset
   * @param {string} email - User email
   * @returns {Promise<Object>} Reset request result
   */
  async requestPasswordReset(email) {
    try {
      const response = await axios.post(`${this.baseURL}/auth/forgot-password`, { email });
      return {
        success: true,
        message: response.data.message || 'Password reset email sent'
      };
    } catch (error) {
      throw new Error(error.response?.data?.message || ERROR_MESSAGES.NETWORK_ERROR);
    }
  }

  /**
   * Reset password with token
   * @param {string} token - Reset token
   * @param {string} newPassword - New password
   * @returns {Promise<Object>} Reset result
   */
  async resetPassword(token, newPassword) {
    try {
      const response = await axios.post(`${this.baseURL}/auth/reset-password`, {
        token,
        password: newPassword
      });
      return {
        success: true,
        message: response.data.message || 'Password reset successful'
      };
    } catch (error) {
      throw new Error(error.response?.data?.message || ERROR_MESSAGES.NETWORK_ERROR);
    }
  }
}

export default new AuthService();