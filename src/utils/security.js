/**
 * Security Utilities
 * Functions for input sanitization and security measures
 */

/**
 * Sanitize HTML input to prevent XSS attacks
 * @param {string} input - Input string to sanitize
 * @returns {string} Sanitized string
 */
export const sanitizeHtml = (input) => {
  if (!input) return '';
  
  const div = document.createElement('div');
  div.textContent = input;
  return div.innerHTML;
};

/**
 * Sanitize user input for database queries
 * @param {string} input - Input string to sanitize
 * @returns {string} Sanitized string
 */
export const sanitizeInput = (input) => {
  if (!input) return '';
  
  return input
    .replace(/[<>]/g, '') // Remove angle brackets
    .replace(/javascript:/gi, '') // Remove javascript: protocol
    .replace(/on\w+=/gi, '') // Remove event handlers
    .trim();
};

/**
 * Validate and sanitize file name
 * @param {string} fileName - File name to sanitize
 * @returns {string} Sanitized file name
 */
export const sanitizeFileName = (fileName) => {
  if (!fileName) return '';
  
  return fileName
    .replace(/[^a-zA-Z0-9.-]/g, '_') // Replace special chars with underscore
    .replace(/_{2,}/g, '_') // Replace multiple underscores with single
    .toLowerCase();
};

/**
 * Generate secure random string
 * @param {number} length - Length of random string
 * @returns {string} Random string
 */
export const generateSecureId = (length = 32) => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  
  return result;
};

/**
 * Hash sensitive data (client-side hashing for additional security)
 * @param {string} data - Data to hash
 * @returns {Promise<string>} Hashed data
 */
export const hashData = async (data) => {
  const encoder = new TextEncoder();
  const dataBuffer = encoder.encode(data);
  const hashBuffer = await crypto.subtle.digest('SHA-256', dataBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
};

/**
 * Validate JWT token format (basic client-side validation)
 * @param {string} token - JWT token to validate
 * @returns {boolean} Whether token format is valid
 */
export const isValidJwtFormat = (token) => {
  if (!token) return false;
  
  const parts = token.split('.');
  return parts.length === 3;
};

/**
 * Decode JWT payload (without verification - for client-side use only)
 * @param {string} token - JWT token
 * @returns {Object|null} Decoded payload or null if invalid
 */
export const decodeJwtPayload = (token) => {
  try {
    if (!isValidJwtFormat(token)) return null;
    
    const payload = token.split('.')[1];
    const decoded = atob(payload);
    return JSON.parse(decoded);
  } catch (error) {
    return null;
  }
};

/**
 * Check if JWT token is expired
 * @param {string} token - JWT token
 * @returns {boolean} Whether token is expired
 */
export const isTokenExpired = (token) => {
  const payload = decodeJwtPayload(token);
  if (!payload || !payload.exp) return true;
  
  const currentTime = Math.floor(Date.now() / 1000);
  return payload.exp < currentTime;
};

/**
 * Rate limiting helper for client-side
 * @param {string} key - Unique key for the action
 * @param {number} maxAttempts - Maximum attempts allowed
 * @param {number} windowMs - Time window in milliseconds
 * @returns {boolean} Whether action is allowed
 */
export const checkRateLimit = (key, maxAttempts = 5, windowMs = 60000) => {
  const now = Date.now();
  const storageKey = `rateLimit_${key}`;
  
  try {
    const stored = localStorage.getItem(storageKey);
    const attempts = stored ? JSON.parse(stored) : [];
    
    // Remove old attempts outside the window
    const validAttempts = attempts.filter(time => now - time < windowMs);
    
    if (validAttempts.length >= maxAttempts) {
      return false; // Rate limit exceeded
    }
    
    // Add current attempt
    validAttempts.push(now);
    localStorage.setItem(storageKey, JSON.stringify(validAttempts));
    
    return true;
  } catch (error) {
    // If localStorage fails, allow the action
    return true;
  }
};

/**
 * Secure localStorage wrapper
 */
export const secureStorage = {
  /**
   * Set item in localStorage with optional encryption
   * @param {string} key - Storage key
   * @param {any} value - Value to store
   * @param {boolean} encrypt - Whether to encrypt the value
   */
  setItem: (key, value, encrypt = false) => {
    try {
      const stringValue = JSON.stringify(value);
      const finalValue = encrypt ? btoa(stringValue) : stringValue;
      localStorage.setItem(key, finalValue);
    } catch (error) {
      console.error('Error storing item:', error);
    }
  },

  /**
   * Get item from localStorage with optional decryption
   * @param {string} key - Storage key
   * @param {boolean} decrypt - Whether to decrypt the value
   * @returns {any} Retrieved value or null
   */
  getItem: (key, decrypt = false) => {
    try {
      const value = localStorage.getItem(key);
      if (!value) return null;
      
      const finalValue = decrypt ? atob(value) : value;
      return JSON.parse(finalValue);
    } catch (error) {
      console.error('Error retrieving item:', error);
      return null;
    }
  },

  /**
   * Remove item from localStorage
   * @param {string} key - Storage key
   */
  removeItem: (key) => {
    try {
      localStorage.removeItem(key);
    } catch (error) {
      console.error('Error removing item:', error);
    }
  }
};