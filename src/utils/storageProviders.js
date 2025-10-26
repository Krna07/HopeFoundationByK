/**
 * Storage Providers Configuration
 * Frontend configuration for different cloud storage providers
 */

/**
 * Firebase Storage Configuration
 */
export const firebaseConfig = {
  name: 'firebase',
  endpoints: {
    upload: '/files/firebase/upload',
    delete: '/files/firebase/delete',
    secureUrl: '/files/firebase/secure-url'
  },
  features: {
    directUpload: true,
    resumableUpload: true,
    imageOptimization: true,
    videoThumbnails: true,
    accessControl: true
  },
  limits: {
    maxFileSize: 100 * 1024 * 1024, // 100MB
    maxTotalStorage: 5 * 1024 * 1024 * 1024, // 5GB
    allowedTypes: ['image/*', 'video/*', 'application/pdf']
  }
};

/**
 * AWS S3 Configuration
 */
export const awsConfig = {
  name: 'aws',
  endpoints: {
    upload: '/files/aws/upload',
    delete: '/files/aws/delete',
    secureUrl: '/files/aws/secure-url'
  },
  features: {
    directUpload: true,
    resumableUpload: true,
    imageOptimization: false,
    videoThumbnails: false,
    accessControl: true
  },
  limits: {
    maxFileSize: 500 * 1024 * 1024, // 500MB
    maxTotalStorage: 10 * 1024 * 1024 * 1024, // 10GB
    allowedTypes: ['image/*', 'video/*', 'application/pdf']
  }
};

/**
 * Cloudinary Configuration
 */
export const cloudinaryConfig = {
  name: 'cloudinary',
  endpoints: {
    upload: '/files/cloudinary/upload',
    delete: '/files/cloudinary/delete',
    secureUrl: '/files/cloudinary/secure-url'
  },
  features: {
    directUpload: true,
    resumableUpload: false,
    imageOptimization: true,
    videoThumbnails: true,
    accessControl: false
  },
  limits: {
    maxFileSize: 100 * 1024 * 1024, // 100MB
    maxTotalStorage: 25 * 1024 * 1024 * 1024, // 25GB
    allowedTypes: ['image/*', 'video/*']
  }
};

/**
 * Get storage provider configuration
 * @param {string} provider - Provider name
 * @returns {Object} Provider configuration
 */
export const getStorageConfig = (provider = 'firebase') => {
  switch (provider.toLowerCase()) {
    case 'firebase':
      return firebaseConfig;
    case 'aws':
    case 's3':
      return awsConfig;
    case 'cloudinary':
      return cloudinaryConfig;
    default:
      return firebaseConfig;
  }
};

/**
 * Storage Provider Factory
 */
export class StorageProvider {
  constructor(providerName = 'firebase') {
    this.config = getStorageConfig(providerName);
    this.baseURL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';
  }

  /**
   * Get upload endpoint
   * @returns {string} Upload endpoint URL
   */
  getUploadEndpoint() {
    return `${this.baseURL}${this.config.endpoints.upload}`;
  }

  /**
   * Get delete endpoint
   * @returns {string} Delete endpoint URL
   */
  getDeleteEndpoint() {
    return `${this.baseURL}${this.config.endpoints.delete}`;
  }

  /**
   * Get secure URL endpoint
   * @returns {string} Secure URL endpoint
   */
  getSecureUrlEndpoint() {
    return `${this.baseURL}${this.config.endpoints.secureUrl}`;
  }

  /**
   * Check if file type is supported
   * @param {string} mimeType - File MIME type
   * @returns {boolean} Whether file type is supported
   */
  isFileTypeSupported(mimeType) {
    return this.config.limits.allowedTypes.some(type => {
      if (type.endsWith('/*')) {
        return mimeType.startsWith(type.replace('/*', '/'));
      }
      return mimeType === type;
    });
  }

  /**
   * Check if file size is within limits
   * @param {number} fileSize - File size in bytes
   * @returns {boolean} Whether file size is acceptable
   */
  isFileSizeAcceptable(fileSize) {
    return fileSize <= this.config.limits.maxFileSize;
  }

  /**
   * Get maximum file size in MB
   * @returns {number} Maximum file size in MB
   */
  getMaxFileSizeMB() {
    return Math.floor(this.config.limits.maxFileSize / (1024 * 1024));
  }

  /**
   * Check if feature is supported
   * @param {string} feature - Feature name
   * @returns {boolean} Whether feature is supported
   */
  supportsFeature(feature) {
    return this.config.features[feature] || false;
  }

  /**
   * Get provider capabilities
   * @returns {Object} Provider capabilities
   */
  getCapabilities() {
    return {
      name: this.config.name,
      features: this.config.features,
      limits: {
        maxFileSizeMB: this.getMaxFileSizeMB(),
        maxTotalStorageGB: Math.floor(this.config.limits.maxTotalStorage / (1024 * 1024 * 1024)),
        allowedTypes: this.config.limits.allowedTypes
      }
    };
  }
}

/**
 * Create storage provider instance
 * @param {string} providerName - Provider name
 * @returns {StorageProvider} Storage provider instance
 */
export const createStorageProvider = (providerName) => {
  return new StorageProvider(providerName);
};

/**
 * Get all available providers
 * @returns {Array} Array of provider configurations
 */
export const getAllProviders = () => {
  return [firebaseConfig, awsConfig, cloudinaryConfig];
};

/**
 * Compare providers by feature
 * @param {string} feature - Feature to compare
 * @returns {Array} Providers that support the feature
 */
export const getProvidersByFeature = (feature) => {
  return getAllProviders().filter(provider => provider.features[feature]);
};

/**
 * Get recommended provider for file type
 * @param {string} mimeType - File MIME type
 * @returns {Object} Recommended provider configuration
 */
export const getRecommendedProvider = (mimeType) => {
  if (mimeType.startsWith('image/')) {
    // Cloudinary is best for images with optimization
    return cloudinaryConfig;
  } else if (mimeType.startsWith('video/')) {
    // Firebase is good for videos with thumbnails
    return firebaseConfig;
  } else {
    // AWS S3 is reliable for documents
    return awsConfig;
  }
};

export default {
  getStorageConfig,
  StorageProvider,
  createStorageProvider,
  getAllProviders,
  getProvidersByFeature,
  getRecommendedProvider,
  firebaseConfig,
  awsConfig,
  cloudinaryConfig
};