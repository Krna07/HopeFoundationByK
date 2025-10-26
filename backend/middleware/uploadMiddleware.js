/**
 * File Upload Middleware
 * Handles file uploads using Multer and Cloudinary
 */

import multer from 'multer';
import { v2 as cloudinary } from 'cloudinary';
import { CloudinaryStorage } from 'multer-storage-cloudinary';
import path from 'path';

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

// File filter function
const fileFilter = (req, file, cb) => {
  // Define allowed file types
  const allowedTypes = {
    'image/jpeg': true,
    'image/jpg': true,
    'image/png': true,
    'image/gif': true,
    'application/pdf': true,
    'video/mp4': true,
    'video/quicktime': true,
    'video/x-msvideo': true
  };

  if (allowedTypes[file.mimetype]) {
    cb(null, true);
  } else {
    cb(new Error(`File type ${file.mimetype} is not allowed`), false);
  }
};

// Cloudinary storage for documents
const documentStorage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: 'hope-foundation/documents',
    allowed_formats: ['jpg', 'jpeg', 'png', 'pdf'],
    resource_type: 'auto',
    transformation: [
      { quality: 'auto:good' },
      { fetch_format: 'auto' }
    ]
  }
});

// Cloudinary storage for videos
const videoStorage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: 'hope-foundation/videos',
    allowed_formats: ['mp4', 'mov', 'avi'],
    resource_type: 'video',
    transformation: [
      { quality: 'auto:good' },
      { format: 'mp4' }
    ]
  }
});

// Cloudinary storage for profile pictures
const profileStorage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: 'hope-foundation/profiles',
    allowed_formats: ['jpg', 'jpeg', 'png'],
    resource_type: 'image',
    transformation: [
      { width: 400, height: 400, crop: 'fill', gravity: 'face' },
      { quality: 'auto:good' },
      { fetch_format: 'auto' }
    ]
  }
});

// Multer configurations
export const uploadDocument = multer({
  storage: documentStorage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
    files: 1
  }
});

export const uploadVideo = multer({
  storage: videoStorage,
  fileFilter,
  limits: {
    fileSize: 100 * 1024 * 1024, // 100MB
    files: 1
  }
});

export const uploadProfile = multer({
  storage: profileStorage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB
    files: 1
  }
});

// Multiple file upload for help requests
export const uploadMultiple = multer({
  storage: documentStorage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB per file
    files: 5 // Maximum 5 files
  }
});

// Memory storage for temporary processing
const memoryStorage = multer.memoryStorage();

export const uploadMemory = multer({
  storage: memoryStorage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
    files: 1
  }
});

// Upload middleware with error handling
export const handleUploadError = (error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        message: 'File size too large. Maximum size allowed is 10MB for documents and 100MB for videos.'
      });
    }
    
    if (error.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({
        success: false,
        message: 'Too many files. Maximum 5 files allowed.'
      });
    }
    
    if (error.code === 'LIMIT_UNEXPECTED_FILE') {
      return res.status(400).json({
        success: false,
        message: 'Unexpected file field.'
      });
    }
  }
  
  if (error.message.includes('File type')) {
    return res.status(400).json({
      success: false,
      message: error.message
    });
  }
  
  next(error);
};

// Utility function to delete file from Cloudinary
export const deleteFromCloudinary = async (publicId, resourceType = 'image') => {
  try {
    const result = await cloudinary.uploader.destroy(publicId, {
      resource_type: resourceType
    });
    return result;
  } catch (error) {
    console.error('Error deleting from Cloudinary:', error);
    throw error;
  }
};

// Utility function to get file info from Cloudinary
export const getCloudinaryFileInfo = async (publicId, resourceType = 'image') => {
  try {
    const result = await cloudinary.api.resource(publicId, {
      resource_type: resourceType
    });
    return result;
  } catch (error) {
    console.error('Error getting file info from Cloudinary:', error);
    throw error;
  }
};

// Generate secure URL with expiration
export const generateSecureUrl = (publicId, options = {}) => {
  const defaultOptions = {
    sign_url: true,
    expires_at: Math.floor(Date.now() / 1000) + (24 * 60 * 60), // 24 hours
    ...options
  };
  
  return cloudinary.url(publicId, defaultOptions);
};

// Validate file before upload
export const validateFile = (file, type = 'document') => {
  const errors = [];
  
  if (!file) {
    errors.push('No file provided');
    return { isValid: false, errors };
  }
  
  // File size validation
  const maxSizes = {
    document: 10 * 1024 * 1024, // 10MB
    video: 100 * 1024 * 1024,   // 100MB
    image: 5 * 1024 * 1024      // 5MB
  };
  
  if (file.size > maxSizes[type]) {
    errors.push(`File size exceeds ${maxSizes[type] / (1024 * 1024)}MB limit`);
  }
  
  // File type validation
  const allowedTypes = {
    document: ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'],
    video: ['video/mp4', 'video/quicktime', 'video/x-msvideo'],
    image: ['image/jpeg', 'image/jpg', 'image/png', 'image/gif']
  };
  
  if (!allowedTypes[type].includes(file.mimetype)) {
    errors.push(`File type ${file.mimetype} not allowed for ${type}`);
  }
  
  // File name validation
  if (file.originalname.length > 255) {
    errors.push('File name too long');
  }
  
  // Check for malicious file names
  const suspiciousPatterns = [
    /\.\./,  // Directory traversal
    /[<>:"|?*]/,  // Invalid characters
    /\.(exe|bat|cmd|scr|pif|com|vbs|js)$/i  // Executable extensions
  ];
  
  if (suspiciousPatterns.some(pattern => pattern.test(file.originalname))) {
    errors.push('File name contains invalid characters');
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
};

// Process uploaded file and return metadata
export const processUploadedFile = (file, type = 'document') => {
  if (!file) return null;
  
  return {
    url: file.path,
    publicId: file.filename,
    originalName: file.originalname,
    size: file.size,
    mimeType: file.mimetype,
    type: type,
    uploadedAt: new Date()
  };
};

export default {
  uploadDocument,
  uploadVideo,
  uploadProfile,
  uploadMultiple,
  uploadMemory,
  handleUploadError,
  deleteFromCloudinary,
  getCloudinaryFileInfo,
  generateSecureUrl,
  validateFile,
  processUploadedFile
};