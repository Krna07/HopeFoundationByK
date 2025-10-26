/**
 * useFileUpload Hook
 * Custom hook for file upload functionality
 */

import { useState, useCallback, useRef } from 'react';
import fileStorageService from '../services/fileStorageService';

/**
 * useFileUpload Hook
 * @param {Object} options - Upload options
 * @returns {Object} Upload state and functions
 */
export const useFileUpload = (options = {}) => {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState({});
  const [error, setError] = useState(null);
  const [uploadedFiles, setUploadedFiles] = useState([]);
  const [uploadQueue, setUploadQueue] = useState([]);
  
  const abortControllerRef = useRef(null);

  const {
    allowedTypes = ['image/jpeg', 'image/png', 'application/pdf'],
    maxSizeMB = 10,
    autoUpload = true,
    compressImages = true,
    onUploadStart,
    onUploadProgress,
    onUploadComplete,
    onUploadError,
    onAllUploadsComplete
  } = options;

  /**
   * Upload a single file
   */
  const uploadFile = useCallback(async (file, type = 'document', fileId = null) => {
    const uploadId = fileId || `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    try {
      setUploading(true);
      setError(null);
      setProgress(prev => ({ ...prev, [uploadId]: 0 }));

      if (onUploadStart) {
        onUploadStart(file, uploadId);
      }

      // Validate file
      const validation = fileStorageService.validateFile(file, allowedTypes, maxSizeMB);
      if (!validation.isValid) {
        throw new Error(validation.errors.join(', '));
      }

      // Compress image if needed
      let fileToUpload = file;
      if (compressImages && file.type.startsWith('image/') && file.size > 1024 * 1024) {
        try {
          fileToUpload = await fileStorageService.compressImage(file);
        } catch (compressionError) {
          console.warn('Image compression failed, uploading original:', compressionError);
        }
      }

      // Create abort controller for this upload
      abortControllerRef.current = new AbortController();

      // Upload file based on type with progress tracking
      let result;
      const uploadOptions = {
        signal: abortControllerRef.current.signal,
        onProgress: (progressPercent) => {
          setProgress(prev => ({ ...prev, [uploadId]: progressPercent }));
          if (onUploadProgress) {
            onUploadProgress(progressPercent, uploadId, file);
          }
        }
      };

      if (type === 'video' || type === 'personalVideo') {
        result = await fileStorageService.uploadVideo(fileToUpload, uploadOptions);
      } else {
        result = await fileStorageService.uploadDocument(fileToUpload, type, uploadOptions);
      }

      // Add upload metadata
      const uploadResult = {
        ...result,
        uploadId,
        originalFile: file,
        compressedSize: fileToUpload.size !== file.size ? fileToUpload.size : null,
        compressionRatio: fileToUpload.size !== file.size ? 
          ((file.size - fileToUpload.size) / file.size * 100).toFixed(1) : null
      };

      setUploadedFiles(prev => [...prev, uploadResult]);
      setProgress(prev => ({ ...prev, [uploadId]: 100 }));
      
      if (onUploadComplete) {
        onUploadComplete(uploadResult);
      }

      return uploadResult;
    } catch (err) {
      if (err.name === 'AbortError') {
        setProgress(prev => {
          const newProgress = { ...prev };
          delete newProgress[uploadId];
          return newProgress;
        });
        return null;
      }

      setError(err.message);
      setProgress(prev => ({ ...prev, [uploadId]: -1 })); // -1 indicates error
      
      if (onUploadError) {
        onUploadError(err, uploadId, file);
      }
      throw err;
    } finally {
      setUploading(false);
      abortControllerRef.current = null;
    }
  }, [allowedTypes, maxSizeMB, compressImages, onUploadStart, onUploadProgress, onUploadComplete, onUploadError]);

  /**
   * Upload multiple files
   */
  const uploadFiles = useCallback(async (files, type = 'document') => {
    const fileArray = Array.from(files);
    const uploadPromises = fileArray.map((file, index) => 
      uploadFile(file, type, `batch-${Date.now()}-${index}`)
    );

    try {
      const results = await Promise.allSettled(uploadPromises);
      const successful = results.filter(r => r.status === 'fulfilled').map(r => r.value);
      const failed = results.filter(r => r.status === 'rejected').map(r => r.reason);

      if (failed.length > 0) {
        console.warn('Some uploads failed:', failed);
      }

      if (onAllUploadsComplete) {
        onAllUploadsComplete(successful, failed);
      }

      return { successful, failed };
    } catch (err) {
      setError(err.message);
      throw err;
    }
  }, [uploadFile, onAllUploadsComplete]);

  /**
   * Remove uploaded file
   */
  const removeFile = useCallback(async (fileIdentifier) => {
    try {
      // Find file by URL, fileId, or uploadId
      const fileToRemove = uploadedFiles.find(file => 
        file.url === fileIdentifier || 
        file.fileId === fileIdentifier || 
        file.uploadId === fileIdentifier
      );

      if (!fileToRemove) {
        throw new Error('File not found');
      }

      // Delete from storage
      await fileStorageService.deleteFile(fileToRemove.url);
      
      // Remove from local state
      setUploadedFiles(prev => prev.filter(file => file.uploadId !== fileToRemove.uploadId));
      
      // Clean up progress
      setProgress(prev => {
        const newProgress = { ...prev };
        delete newProgress[fileToRemove.uploadId];
        return newProgress;
      });

    } catch (err) {
      setError(err.message);
      throw err;
    }
  }, [uploadedFiles]);

  /**
   * Cancel ongoing upload
   */
  const cancelUpload = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
  }, []);

  /**
   * Retry failed upload
   */
  const retryUpload = useCallback(async (uploadId) => {
    const failedUpload = uploadedFiles.find(file => file.uploadId === uploadId);
    if (!failedUpload || !failedUpload.originalFile) {
      throw new Error('Cannot retry: original file not found');
    }

    // Remove failed upload from state
    setUploadedFiles(prev => prev.filter(file => file.uploadId !== uploadId));
    setProgress(prev => {
      const newProgress = { ...prev };
      delete newProgress[uploadId];
      return newProgress;
    });

    // Retry upload
    return await uploadFile(failedUpload.originalFile, failedUpload.documentType || 'document', uploadId);
  }, [uploadedFiles, uploadFile]);

  /**
   * Get secure URL for file
   */
  const getSecureUrl = useCallback(async (fileId, expirationHours = 24) => {
    try {
      return await fileStorageService.getSecureUrl(fileId, expirationHours);
    } catch (err) {
      setError(err.message);
      throw err;
    }
  }, []);

  /**
   * Reset upload state
   */
  const resetUpload = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    
    setUploading(false);
    setProgress({});
    setError(null);
    setUploadedFiles([]);
    setUploadQueue([]);
  }, []);

  /**
   * Clear error
   */
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  /**
   * Get upload statistics
   */
  const getUploadStats = useCallback(() => {
    const totalFiles = uploadedFiles.length;
    const successfulUploads = uploadedFiles.filter(file => file.success).length;
    const failedUploads = totalFiles - successfulUploads;
    const totalSize = uploadedFiles.reduce((sum, file) => sum + (file.size || 0), 0);
    const compressedSize = uploadedFiles.reduce((sum, file) => sum + (file.compressedSize || file.size || 0), 0);

    return {
      totalFiles,
      successfulUploads,
      failedUploads,
      totalSize,
      compressedSize,
      compressionSavings: totalSize - compressedSize,
      compressionRatio: totalSize > 0 ? ((totalSize - compressedSize) / totalSize * 100).toFixed(1) : 0
    };
  }, [uploadedFiles]);

  return {
    // State
    uploading,
    progress,
    error,
    uploadedFiles,
    uploadQueue,
    
    // Actions
    uploadFile,
    uploadFiles,
    removeFile,
    cancelUpload,
    retryUpload,
    getSecureUrl,
    resetUpload,
    clearError,
    
    // Utilities
    getUploadStats,
    
    // Computed values
    hasUploads: uploadedFiles.length > 0,
    hasErrors: !!error || uploadedFiles.some(file => progress[file.uploadId] === -1),
    isUploading: uploading || Object.values(progress).some(p => p > 0 && p < 100)
  };
};

export default useFileUpload;