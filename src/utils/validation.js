/**
 * Validation Utilities
 * Common validation functions for forms and user input
 */

/**
 * Validate email format
 * @param {string} email - Email to validate
 * @returns {Object} Validation result
 */
export const validateEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const isValid = emailRegex.test(email);
  
  return {
    isValid,
    error: isValid ? null : 'Please enter a valid email address'
  };
};

/**
 * Validate password strength
 * @param {string} password - Password to validate
 * @returns {Object} Validation result
 */
export const validatePassword = (password) => {
  const errors = [];
  
  if (password.length < 8) {
    errors.push('Password must be at least 8 characters long');
  }
  
  if (!/(?=.*[a-z])/.test(password)) {
    errors.push('Password must contain at least one lowercase letter');
  }
  
  if (!/(?=.*[A-Z])/.test(password)) {
    errors.push('Password must contain at least one uppercase letter');
  }
  
  if (!/(?=.*\d)/.test(password)) {
    errors.push('Password must contain at least one number');
  }
  
  if (!/(?=.*[@$!%*?&])/.test(password)) {
    errors.push('Password must contain at least one special character');
  }
  
  return {
    isValid: errors.length === 0,
    errors,
    strength: getPasswordStrength(password)
  };
};

/**
 * Get password strength score
 * @param {string} password - Password to evaluate
 * @returns {string} Strength level
 */
const getPasswordStrength = (password) => {
  let score = 0;
  
  if (password.length >= 8) score++;
  if (password.length >= 12) score++;
  if (/(?=.*[a-z])/.test(password)) score++;
  if (/(?=.*[A-Z])/.test(password)) score++;
  if (/(?=.*\d)/.test(password)) score++;
  if (/(?=.*[@$!%*?&])/.test(password)) score++;
  
  if (score < 3) return 'weak';
  if (score < 5) return 'medium';
  return 'strong';
};

/**
 * Validate phone number
 * @param {string} phone - Phone number to validate
 * @returns {Object} Validation result
 */
export const validatePhone = (phone) => {
  const phoneRegex = /^\+?[\d\s\-\(\)]{10,}$/;
  const isValid = phoneRegex.test(phone);
  
  return {
    isValid,
    error: isValid ? null : 'Please enter a valid phone number'
  };
};

/**
 * Validate required field
 * @param {string} value - Value to validate
 * @param {string} fieldName - Name of the field
 * @returns {Object} Validation result
 */
export const validateRequired = (value, fieldName) => {
  const isValid = value && value.trim().length > 0;
  
  return {
    isValid,
    error: isValid ? null : `${fieldName} is required`
  };
};

/**
 * Validate text length
 * @param {string} text - Text to validate
 * @param {number} minLength - Minimum length
 * @param {number} maxLength - Maximum length
 * @returns {Object} Validation result
 */
export const validateTextLength = (text, minLength = 0, maxLength = Infinity) => {
  const length = text ? text.length : 0;
  const errors = [];
  
  if (length < minLength) {
    errors.push(`Text must be at least ${minLength} characters long`);
  }
  
  if (length > maxLength) {
    errors.push(`Text must not exceed ${maxLength} characters`);
  }
  
  return {
    isValid: errors.length === 0,
    errors,
    length
  };
};

/**
 * Validate amount/number
 * @param {string|number} amount - Amount to validate
 * @param {number} min - Minimum value
 * @param {number} max - Maximum value
 * @returns {Object} Validation result
 */
export const validateAmount = (amount, min = 0, max = Infinity) => {
  const numAmount = parseFloat(amount);
  const errors = [];
  
  if (isNaN(numAmount)) {
    errors.push('Please enter a valid number');
  } else {
    if (numAmount < min) {
      errors.push(`Amount must be at least ${min}`);
    }
    
    if (numAmount > max) {
      errors.push(`Amount must not exceed ${max}`);
    }
  }
  
  return {
    isValid: errors.length === 0,
    errors,
    value: numAmount
  };
};

/**
 * Validate form data
 * @param {Object} data - Form data to validate
 * @param {Object} rules - Validation rules
 * @returns {Object} Validation result
 */
export const validateForm = (data, rules) => {
  const errors = {};
  let isValid = true;
  
  Object.keys(rules).forEach(field => {
    const rule = rules[field];
    const value = data[field];
    
    if (rule.required) {
      const validation = validateRequired(value, field);
      if (!validation.isValid) {
        errors[field] = validation.error;
        isValid = false;
        return;
      }
    }
    
    if (rule.type === 'email' && value) {
      const validation = validateEmail(value);
      if (!validation.isValid) {
        errors[field] = validation.error;
        isValid = false;
      }
    }
    
    if (rule.type === 'password' && value) {
      const validation = validatePassword(value);
      if (!validation.isValid) {
        errors[field] = validation.errors[0];
        isValid = false;
      }
    }
    
    if (rule.type === 'phone' && value) {
      const validation = validatePhone(value);
      if (!validation.isValid) {
        errors[field] = validation.error;
        isValid = false;
      }
    }
    
    if (rule.minLength || rule.maxLength) {
      const validation = validateTextLength(value, rule.minLength, rule.maxLength);
      if (!validation.isValid) {
        errors[field] = validation.errors[0];
        isValid = false;
      }
    }
  });
  
  return {
    isValid,
    errors
  };
};