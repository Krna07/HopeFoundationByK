/**
 * File Storage Service
 * Handles secure file uploads and cloud storage integration
 */

import axios from 'axios';
import { generateSecureId, sanitizeFileName } from '../utils/security';
import { API_ENDPOINTS, FILE_TYPES, ALLOWED_FILE_TYPES, FILE_SIZE_LIMITS, ERROR_MESSAGES } from '../utils/constants';

class FileStorageService {
  constructor() {
    this.baseURL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';
    this.storageProvider = import.meta.env.VITE_STORAGE_PROVIDER || 'firebase'; // firebase, aws, cloudinary
    this.maxRetries = 3;
    this.retryDelay = 1000; // 1 second
  }

  /**
   * Upload document file
   * @param {File} file - File to upload
   * @param {string} type - Document type (governmentId, incomeProof)
   * @returns {Promise<Object>} Upload result with URL and metadata
   */
  async uploadDocument(file, type) {
    try {
      // Validate file first
      const allowedTypes = ALLOWED_FILE_TYPES.DOCUMENTS.mimeTypes;
      const maxSize = FILE_SIZE_LIMITS.DOCUMENT;
      const validation = this.validateFile(file, allowedTypes, maxSize);
      
      if (!validation.isValid) {
        throw new Error(validation.errors.join(', '));
      }

      // Sanitize filename
      const sanitizedName = sanitizeFileName(file.name);
      const fileId = generateSecureId();
      
      // Prepare form data
      const formData = new FormData();
      formData.append('file', file, sanitizedName);
      formData.append('type', type);
      formData.append('fileId', fileId);
      formData.append('category', 'document');

      // Upload with progress tracking
      const response = await this.uploadWithProgress(formData, API_ENDPOINTS.FILES.UPLOAD);

      return {
        success: true,
        fileId: response.data.fileId || fileId,
        url: response.data.url,
        secureUrl: response.data.secureUrl,
        fileName: sanitizedName,
        originalName: file.name,
        size: file.size,
        type: file.type,
        category: 'document',
        documentType: type,
        uploadedAt: new Date().toISOString(),
        expiresAt: response.data.expiresAt
      };
    } catch (error) {
      throw new Error(error.response?.data?.message || error.message || ERROR_MESSAGES.FILE_UPLOAD_ERROR);
    }
  }

  /**
   * Upload video file
   * @param {File} file - Video file to upload
   * @returns {Promise<Object>} Upload result with URL and metadata
   */
  async uploadVideo(file) {
    try {
      // Validate file first
      const allowedTypes = ALLOWED_FILE_TYPES.VIDEOS.mimeTypes;
      const maxSize = FILE_SIZE_LIMITS.VIDEO;
      const validation = this.validateFile(file, allowedTypes, maxSize);
      
      if (!validation.isValid) {
        throw new Error(validation.errors.join(', '));
      }

      // Sanitize filename
      const sanitizedName = sanitizeFileName(file.name);
      const fileId = generateSecureId();
      
      // Prepare form data
      const formData = new FormData();
      formData.append('file', file, sanitizedName);
      formData.append('type', 'personalVideo');
      formData.append('fileId', fileId);
      formData.append('category', 'video');

      // Upload with progress tracking (videos take longer)
      const response = await this.uploadWithProgress(formData, API_ENDPOINTS.FILES.UPLOAD, {
        timeout: 300000 // 5 minutes for video uploads
      });

      return {
        success: true,
        fileId: response.data.fileId || fileId,
        url: response.data.url,
        secureUrl: response.data.secureUrl,
        thumbnailUrl: response.data.thumbnailUrl,
        fileName: sanitizedName,
        originalName: file.name,
        size: file.size,
        type: file.type,
        category: 'video',
        duration: response.data.duration,
        uploadedAt: new Date().toISOString(),
        expiresAt: response.data.expiresAt
      };
    } catch (error) {
      throw new Error(error.response?.data?.message || error.message || ERROR_MESSAGES.FILE_UPLOAD_ERROR);
    }
  }

  /**
   * Upload with progress tracking
   * @param {FormData} formData - Form data to upload
   * @param {string} endpoint - Upload endpoint
   * @param {Object} options - Additional options
   * @returns {Promise<Object>} Upload response
   */
  async uploadWithProgress(formData, endpoint, options = {}) {
    const config = {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      timeout: options.timeout || 60000, // 1 minute default
      onUploadProgress: (progressEvent) => {
        if (options.onProgress) {
          const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          options.onProgress(percentCompleted);
        }
      },
      ...options
    };

    return await this.retryRequest(() => axios.post(`${this.baseURL}${endpoint}`, formData, config));
  }

  /**
   * Delete file from storage
   * @param {string} fileUrl - URL of file to delete
   * @returns {Promise<boolean>} Success status
   */
  async deleteFile(fileUrl) {
    try {
      const response = await axios.delete(`${this.baseURL}${API_ENDPOINTS.FILES.DELETE}`, {
        data: { fileUrl }
      });

      return response.data.success || true;
    } catch (error) {
      console.error('File deletion error:', error);
      throw new Error(error.response?.data?.message || 'Failed to delete file');
    }
  }

  /**
   * Get secure file URL with expiration
   * @param {string} fileId - File identifier
   * @param {number} expirationHours - Hours until URL expires
   * @returns {Promise<string>} Secure URL
   */
  async getSecureUrl(fileId, expirationHours = 24) {
    try {
      const response = await axios.post(`${this.baseURL}${API_ENDPOINTS.FILES.SECURE_URL}`, {
        fileId,
        expirationHours
      });

      return response.data.secureUrl;
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Failed to generate secure URL');
    }
  }

  /**
   * Validate file type and size
   * @param {File} file - File to validate
   * @param {Array} allowedTypes - Allowed MIME types
   * @param {number} maxSizeMB - Maximum file size in MB
   * @returns {Object} Validation result
   */
  validateFile(file, allowedTypes, maxSizeMB) {
    const errors = [];
    
    if (!file) {
      errors.push('No file provided');
      return { isValid: false, errors };
    }
    
    if (!allowedTypes.includes(file.type)) {
      errors.push(`File type ${file.type} not allowed. Allowed types: ${allowedTypes.join(', ')}`);
    }
    
    if (file.size > maxSizeMB * 1024 * 1024) {
      errors.push(`File size (${(file.size / (1024 * 1024)).toFixed(2)}MB) exceeds ${maxSizeMB}MB limit`);
    }

    if (file.size === 0) {
      errors.push('File is empty');
    }

    // Check filename length
    if (file.name.length > 255) {
      errors.push('Filename is too long (max 255 characters)');
    }

    // Check for potentially malicious filenames
    if (this.isSuspiciousFilename(file.name)) {
      errors.push('Filename contains invalid characters');
    }
    
    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Check if filename is suspicious
   * @param {string} filename - Filename to check
   * @returns {boolean} Whether filename is suspicious
   */
  isSuspiciousFilename(filename) {
    const suspiciousPatterns = [
      /\.\./,  // Directory traversal
      /[<>:"|?*]/,  // Invalid characters
      /^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])$/i,  // Reserved names
      /\.(exe|bat|cmd|scr|pif|com)$/i  // Executable extensions
    ];

    return suspiciousPatterns.some(pattern => pattern.test(filename));
  }

  /**
   * Retry request with exponential backoff
   * @param {Function} requestFn - Request function to retry
   * @param {number} retries - Number of retries remaining
   * @returns {Promise<Object>} Request response
   */
  async retryRequest(requestFn, retries = this.maxRetries) {
    try {
      return await requestFn();
    } catch (error) {
      if (retries > 0 && this.isRetryableError(error)) {
        await this.delay(this.retryDelay * (this.maxRetries - retries + 1));
        return this.retryRequest(requestFn, retries - 1);
      }
      throw error;
    }
  }

  /**
   * Check if error is retryable
   * @param {Error} error - Error to check
   * @returns {boolean} Whether error is retryable
   */
  isRetryableError(error) {
    const retryableStatuses = [408, 429, 500, 502, 503, 504];
    return error.response && retryableStatuses.includes(error.response.status);
  }

  /**
   * Delay execution
   * @param {number} ms - Milliseconds to delay
   * @returns {Promise<void>}
   */
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Get file metadata
   * @param {string} fileId - File identifier
   * @returns {Promise<Object>} File metadata
   */
  async getFileMetadata(fileId) {
    try {
      const response = await axios.get(`${this.baseURL}/files/${fileId}/metadata`);
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Failed to get file metadata');
    }
  }

  /**
   * Generate thumbnail for video
   * @param {string} fileId - Video file identifier
   * @returns {Promise<string>} Thumbnail URL
   */
  async generateVideoThumbnail(fileId) {
    try {
      const response = await axios.post(`${this.baseURL}/files/${fileId}/thumbnail`);
      return response.data.thumbnailUrl;
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Failed to generate thumbnail');
    }
  }

  /**
   * Compress image before upload
   * @param {File} file - Image file to compress
   * @param {Object} options - Compression options
   * @returns {Promise<File>} Compressed file
   */
  async compressImage(file, options = {}) {
    const {
      maxWidth = 1920,
      maxHeight = 1080,
      quality = 0.8
    } = options;

    return new Promise((resolve, reject) => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const img = new Image();

      img.onload = () => {
        // Calculate new dimensions
        let { width, height } = img;
        
        if (width > maxWidth) {
          height = (height * maxWidth) / width;
          width = maxWidth;
        }
        
        if (height > maxHeight) {
          width = (width * maxHeight) / height;
          height = maxHeight;
        }

        canvas.width = width;
        canvas.height = height;

        // Draw and compress
        ctx.drawImage(img, 0, 0, width, height);
        
        canvas.toBlob((blob) => {
          if (blob) {
            const compressedFile = new File([blob], file.name, {
              type: file.type,
              lastModified: Date.now()
            });
            resolve(compressedFile);
          } else {
            reject(new Error('Failed to compress image'));
          }
        }, file.type, quality);
      };

      img.onerror = () => reject(new Error('Failed to load image'));
      img.src = URL.createObjectURL(file);
    });
  }

  /**
   * Get storage usage statistics
   * @returns {Promise<Object>} Storage usage stats
   */
  async getStorageStats() {
    try {
      const response = await axios.get(`${this.baseURL}/files/storage-stats`);
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Failed to get storage stats');
    }
  }
}

export default new FileStorageService();