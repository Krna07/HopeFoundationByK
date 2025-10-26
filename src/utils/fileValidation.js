/**
 * File Validation Utilities
 * Advanced file validation and security checks
 */

import { ALLOWED_FILE_TYPES, FILE_SIZE_LIMITS } from './constants';

/**
 * Validate file signature (magic bytes)
 * @param {File} file - File to validate
 * @returns {Promise<boolean>} Whether file signature is valid
 */
export const validateFileSignature = async (file) => {
  return new Promise((resolve) => {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      const arr = new Uint8Array(e.target.result);
      const header = Array.from(arr.slice(0, 8)).map(b => b.toString(16).padStart(2, '0')).join('');
      
      const signatures = {
        // Images
        'ffd8ff': 'image/jpeg',
        '89504e47': 'image/png',
        '47494638': 'image/gif',
        '424d': 'image/bmp',
        
        // Videos
        '000000': 'video/mp4', // Can be mp4, mov, etc.
        '1a45dfa3': 'video/webm',
        '52494646': 'video/avi',
        
        // Documents
        '25504446': 'application/pdf',
        'd0cf11e0': 'application/msword',
        '504b0304': 'application/zip' // Also docx, xlsx
      };
      
      const detectedType = Object.entries(signatures).find(([sig]) => 
        header.toLowerCase().startsWith(sig)
      );
      
      if (detectedType) {
        // For generic signatures, check if it matches the file's declared type
        if (detectedType[0] === '000000' && file.type.startsWith('video/')) {
          resolve(true);
        } else if (detectedType[0] === '504b0304' && 
                  (file.type.includes('document') || file.type.includes('sheet') || file.type.includes('zip'))) {
          resolve(true);
        } else {
          resolve(file.type === detectedType[1]);
        }
      } else {
        resolve(false);
      }
    };
    
    reader.onerror = () => resolve(false);
    reader.readAsArrayBuffer(file.slice(0, 8));
  });
};

/**
 * Validate image dimensions
 * @param {File} file - Image file to validate
 * @param {Object} constraints - Dimension constraints
 * @returns {Promise<Object>} Validation result with dimensions
 */
export const validateImageDimensions = async (file, constraints = {}) => {
  const { minWidth = 0, minHeight = 0, maxWidth = 5000, maxHeight = 5000 } = constraints;
  
  return new Promise((resolve) => {
    if (!file.type.startsWith('image/')) {
      resolve({ isValid: true, dimensions: null });
      return;
    }
    
    const img = new Image();
    
    img.onload = () => {
      const { width, height } = img;
      const errors = [];
      
      if (width < minWidth) errors.push(`Width ${width}px is below minimum ${minWidth}px`);
      if (height < minHeight) errors.push(`Height ${height}px is below minimum ${minHeight}px`);
      if (width > maxWidth) errors.push(`Width ${width}px exceeds maximum ${maxWidth}px`);
      if (height > maxHeight) errors.push(`Height ${height}px exceeds maximum ${maxHeight}px`);
      
      resolve({
        isValid: errors.length === 0,
        errors,
        dimensions: { width, height }
      });
    };
    
    img.onerror = () => {
      resolve({
        isValid: false,
        errors: ['Invalid image file'],
        dimensions: null
      });
    };
    
    img.src = URL.createObjectURL(file);
  });
};

/**
 * Validate video duration
 * @param {File} file - Video file to validate
 * @param {Object} constraints - Duration constraints
 * @returns {Promise<Object>} Validation result with duration
 */
export const validateVideoDuration = async (file, constraints = {}) => {
  const { minDuration = 0, maxDuration = 300 } = constraints; // Default max 5 minutes
  
  return new Promise((resolve) => {
    if (!file.type.startsWith('video/')) {
      resolve({ isValid: true, duration: null });
      return;
    }
    
    const video = document.createElement('video');
    
    video.onloadedmetadata = () => {
      const duration = video.duration;
      const errors = [];
      
      if (duration < minDuration) {
        errors.push(`Video duration ${duration.toFixed(1)}s is below minimum ${minDuration}s`);
      }
      if (duration > maxDuration) {
        errors.push(`Video duration ${duration.toFixed(1)}s exceeds maximum ${maxDuration}s`);
      }
      
      resolve({
        isValid: errors.length === 0,
        errors,
        duration
      });
    };
    
    video.onerror = () => {
      resolve({
        isValid: false,
        errors: ['Invalid video file'],
        duration: null
      });
    };
    
    video.src = URL.createObjectURL(file);
  });
};

/**
 * Comprehensive file validation
 * @param {File} file - File to validate
 * @param {Object} options - Validation options
 * @returns {Promise<Object>} Comprehensive validation result
 */
export const validateFile = async (file, options = {}) => {
  const {
    allowedTypes = ALLOWED_FILE_TYPES.DOCUMENTS.mimeTypes,
    maxSizeMB = FILE_SIZE_LIMITS.DOCUMENT,
    checkSignature = true,
    imageConstraints = {},
    videoConstraints = {}
  } = options;
  
  const errors = [];
  const warnings = [];
  
  // Basic validations
  if (!file) {
    return { isValid: false, errors: ['No file provided'], warnings: [] };
  }
  
  // File type validation
  if (!allowedTypes.includes(file.type)) {
    errors.push(`File type ${file.type} is not allowed. Allowed types: ${allowedTypes.join(', ')}`);
  }
  
  // File size validation
  const fileSizeMB = file.size / (1024 * 1024);
  if (fileSizeMB > maxSizeMB) {
    errors.push(`File size ${fileSizeMB.toFixed(2)}MB exceeds maximum ${maxSizeMB}MB`);
  }
  
  // Empty file check
  if (file.size === 0) {
    errors.push('File is empty');
  }
  
  // Filename validation
  if (file.name.length > 255) {
    errors.push('Filename is too long (maximum 255 characters)');
  }
  
  // Suspicious filename check
  if (isSuspiciousFilename(file.name)) {
    errors.push('Filename contains invalid or suspicious characters');
  }
  
  // File signature validation
  if (checkSignature && errors.length === 0) {
    try {
      const signatureValid = await validateFileSignature(file);
      if (!signatureValid) {
        errors.push('File signature does not match declared file type');
      }
    } catch (err) {
      warnings.push('Could not validate file signature');
    }
  }
  
  // Image-specific validation
  if (file.type.startsWith('image/') && errors.length === 0) {
    try {
      const imageValidation = await validateImageDimensions(file, imageConstraints);
      if (!imageValidation.isValid) {
        errors.push(...imageValidation.errors);
      }
    } catch (err) {
      warnings.push('Could not validate image dimensions');
    }
  }
  
  // Video-specific validation
  if (file.type.startsWith('video/') && errors.length === 0) {
    try {
      const videoValidation = await validateVideoDuration(file, videoConstraints);
      if (!videoValidation.isValid) {
        errors.push(...videoValidation.errors);
      }
    } catch (err) {
      warnings.push('Could not validate video duration');
    }
  }
  
  return {
    isValid: errors.length === 0,
    errors,
    warnings,
    fileInfo: {
      name: file.name,
      size: file.size,
      sizeMB: fileSizeMB,
      type: file.type,
      lastModified: new Date(file.lastModified)
    }
  };
};

/**
 * Check if filename is suspicious
 * @param {string} filename - Filename to check
 * @returns {boolean} Whether filename is suspicious
 */
export const isSuspiciousFilename = (filename) => {
  const suspiciousPatterns = [
    /\.\./,  // Directory traversal
    /[<>:"|?*\x00-\x1f]/,  // Invalid characters and control chars
    /^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(\.|$)/i,  // Reserved names
    /\.(exe|bat|cmd|scr|pif|com|vbs|js|jar|app|deb|rpm)$/i,  // Executable extensions
    /^\./,  // Hidden files starting with dot
    /\s+$/,  // Trailing whitespace
    /^-/  // Starting with dash
  ];

  return suspiciousPatterns.some(pattern => pattern.test(filename));
};

/**
 * Sanitize filename
 * @param {string} filename - Original filename
 * @returns {string} Sanitized filename
 */
export const sanitizeFilename = (filename) => {
  // Remove path separators and invalid characters
  let sanitized = filename.replace(/[<>:"|?*\x00-\x1f]/g, '');
  
  // Replace spaces and special chars with underscores
  sanitized = sanitized.replace(/[\s\\/]/g, '_');
  
  // Remove multiple consecutive underscores
  sanitized = sanitized.replace(/_+/g, '_');
  
  // Remove leading/trailing underscores and dots
  sanitized = sanitized.replace(/^[._]+|[._]+$/g, '');
  
  // Ensure it's not empty
  if (!sanitized) {
    sanitized = 'file';
  }
  
  // Limit length
  if (sanitized.length > 200) {
    const ext = sanitized.split('.').pop();
    const name = sanitized.substring(0, 200 - ext.length - 1);
    sanitized = `${name}.${ext}`;
  }
  
  return sanitized.toLowerCase();
};

/**
 * Get file category based on MIME type
 * @param {string} mimeType - File MIME type
 * @returns {string} File category
 */
export const getFileCategory = (mimeType) => {
  if (mimeType.startsWith('image/')) return 'image';
  if (mimeType.startsWith('video/')) return 'video';
  if (mimeType.startsWith('audio/')) return 'audio';
  if (mimeType === 'application/pdf') return 'pdf';
  if (mimeType.includes('document') || mimeType.includes('text')) return 'document';
  if (mimeType.includes('spreadsheet')) return 'spreadsheet';
  if (mimeType.includes('presentation')) return 'presentation';
  return 'other';
};

/**
 * Format file size for display
 * @param {number} bytes - File size in bytes
 * @returns {string} Formatted file size
 */
export const formatFileSize = (bytes) => {
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

/**
 * Get file icon class based on type
 * @param {string} mimeType - File MIME type
 * @returns {string} Icon class name
 */
export const getFileIconClass = (mimeType) => {
  const category = getFileCategory(mimeType);
  
  const iconMap = {
    image: 'fa-image text-blue-500',
    video: 'fa-video text-purple-500',
    audio: 'fa-music text-green-500',
    pdf: 'fa-file-pdf text-red-500',
    document: 'fa-file-word text-blue-600',
    spreadsheet: 'fa-file-excel text-green-600',
    presentation: 'fa-file-powerpoint text-orange-500',
    other: 'fa-file text-gray-500'
  };
  
  return iconMap[category] || iconMap.other;
};

export default {
  validateFileSignature,
  validateImageDimensions,
  validateVideoDuration,
  validateFile,
  isSuspiciousFilename,
  sanitizeFilename,
  getFileCategory,
  formatFileSize,
  getFileIconClass
};