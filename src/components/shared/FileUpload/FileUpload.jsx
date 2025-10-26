/**
 * FileUpload Component
 * Secure file upload with drag-and-drop, validation, and preview
 */

import React, { useState, useRef, useCallback } from 'react';
import { FaCloudUploadAlt, FaFile, FaImage, FaVideo, FaTimes, FaCheck } from 'react-icons/fa';
import { ALLOWED_FILE_TYPES, FILE_SIZE_LIMITS } from '../../../utils/constants';
import { sanitizeFileName } from '../../../utils/security';
import FilePreview from './FilePreview';
import UploadProgress from './UploadProgress';

const FileUpload = ({
  onFileSelect,
  onFileRemove,
  acceptedTypes = 'documents', // 'documents', 'videos', 'images'
  maxFiles = 1,
  maxSizeMB = null,
  disabled = false,
  className = '',
  label = 'Upload File',
  description = 'Drag and drop your file here, or click to browse',
  showPreview = true,
  existingFiles = []
}) => {
  const [dragActive, setDragActive] = useState(false);
  const [files, setFiles] = useState(existingFiles);
  const [errors, setErrors] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState({});
  
  const inputRef = useRef(null);

  // Get allowed file types based on acceptedTypes prop
  const getAllowedTypes = () => {
    switch (acceptedTypes) {
      case 'documents':
        return ALLOWED_FILE_TYPES.DOCUMENTS;
      case 'videos':
        return ALLOWED_FILE_TYPES.VIDEOS;
      case 'images':
        return ALLOWED_FILE_TYPES.IMAGES;
      default:
        return ALLOWED_FILE_TYPES.DOCUMENTS;
    }
  };

  // Get max file size based on type
  const getMaxSize = () => {
    if (maxSizeMB) return maxSizeMB;
    
    switch (acceptedTypes) {
      case 'documents':
        return FILE_SIZE_LIMITS.DOCUMENT;
      case 'videos':
        return FILE_SIZE_LIMITS.VIDEO;
      case 'images':
        return FILE_SIZE_LIMITS.IMAGE;
      default:
        return FILE_SIZE_LIMITS.DOCUMENT;
    }
  };

  // Validate file
  const validateFile = (file) => {
    const allowedTypes = getAllowedTypes();
    const maxSize = getMaxSize();
    const errors = [];

    // Check file type
    if (!allowedTypes.mimeTypes.includes(file.type)) {
      errors.push(`File type ${file.type} is not allowed. Allowed types: ${allowedTypes.extensions.join(', ')}`);
    }

    // Check file size
    const fileSizeMB = file.size / (1024 * 1024);
    if (fileSizeMB > maxSize) {
      errors.push(`File size (${fileSizeMB.toFixed(2)}MB) exceeds maximum limit of ${maxSize}MB`);
    }

    // Check file name
    if (file.name.length > 255) {
      errors.push('File name is too long (maximum 255 characters)');
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  };

  // Handle file selection
  const handleFiles = useCallback((selectedFiles) => {
    const fileArray = Array.from(selectedFiles);
    const newErrors = [];
    const validFiles = [];

    // Check if adding files would exceed maxFiles limit
    if (files.length + fileArray.length > maxFiles) {
      newErrors.push(`Cannot upload more than ${maxFiles} file(s)`);
      setErrors(newErrors);
      return;
    }

    fileArray.forEach((file, index) => {
      const validation = validateFile(file);
      
      if (validation.isValid) {
        // Sanitize file name
        const sanitizedName = sanitizeFileName(file.name);
        const sanitizedFile = new File([file], sanitizedName, { type: file.type });
        
        validFiles.push({
          id: `${Date.now()}-${index}`,
          file: sanitizedFile,
          name: sanitizedName,
          size: file.size,
          type: file.type,
          preview: null,
          uploaded: false
        });
      } else {
        newErrors.push(...validation.errors.map(error => `${file.name}: ${error}`));
      }
    });

    if (newErrors.length > 0) {
      setErrors(newErrors);
    } else {
      setErrors([]);
    }

    if (validFiles.length > 0) {
      const updatedFiles = [...files, ...validFiles];
      setFiles(updatedFiles);
      
      // Generate previews for images
      validFiles.forEach(fileObj => {
        if (fileObj.type.startsWith('image/')) {
          const reader = new FileReader();
          reader.onload = (e) => {
            setFiles(prev => prev.map(f => 
              f.id === fileObj.id ? { ...f, preview: e.target.result } : f
            ));
          };
          reader.readAsDataURL(fileObj.file);
        }
      });

      // Call onFileSelect callback
      if (onFileSelect) {
        validFiles.forEach(fileObj => onFileSelect(fileObj));
      }
    }
  }, [files, maxFiles, onFileSelect]);

  // Handle drag events
  const handleDrag = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  }, []);

  // Handle drop
  const handleDrop = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (disabled) return;
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFiles(e.dataTransfer.files);
    }
  }, [disabled, handleFiles]);

  // Handle input change
  const handleChange = useCallback((e) => {
    e.preventDefault();
    if (disabled) return;
    
    if (e.target.files && e.target.files[0]) {
      handleFiles(e.target.files);
    }
  }, [disabled, handleFiles]);

  // Handle file removal
  const handleRemoveFile = useCallback((fileId) => {
    const fileToRemove = files.find(f => f.id === fileId);
    const updatedFiles = files.filter(f => f.id !== fileId);
    setFiles(updatedFiles);
    
    if (onFileRemove && fileToRemove) {
      onFileRemove(fileToRemove);
    }
    
    // Clear any errors
    setErrors([]);
  }, [files, onFileRemove]);

  // Handle click to open file dialog
  const handleClick = () => {
    if (!disabled && inputRef.current) {
      inputRef.current.click();
    }
  };

  // Get file icon based on type
  const getFileIcon = (type) => {
    if (type.startsWith('image/')) return <FaImage className="text-blue-500" />;
    if (type.startsWith('video/')) return <FaVideo className="text-purple-500" />;
    return <FaFile className="text-gray-500" />;
  };

  // Format file size
  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const allowedTypes = getAllowedTypes();

  return (
    <div className={`file-upload ${className}`}>
      {/* Label */}
      {label && (
        <label className="block text-sm font-medium text-gray-700 mb-2">
          {label}
        </label>
      )}

      {/* Upload Area */}
      <div
        className={`
          relative border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors
          ${dragActive 
            ? 'border-blue-500 bg-blue-50' 
            : 'border-gray-300 hover:border-gray-400'
          }
          ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
        `}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        onClick={handleClick}
      >
        <input
          ref={inputRef}
          type="file"
          multiple={maxFiles > 1}
          accept={allowedTypes.mimeTypes.join(',')}
          onChange={handleChange}
          disabled={disabled}
          className="hidden"
        />

        <div className="space-y-2">
          <FaCloudUploadAlt className="mx-auto h-12 w-12 text-gray-400" />
          <div className="text-sm text-gray-600">
            <span className="font-medium text-blue-600 hover:text-blue-500">
              Click to upload
            </span>
            {' or drag and drop'}
          </div>
          {description && (
            <p className="text-xs text-gray-500">{description}</p>
          )}
          <p className="text-xs text-gray-500">
            Allowed: {allowedTypes.extensions.join(', ')} (Max: {getMaxSize()}MB)
          </p>
        </div>
      </div>

      {/* Error Messages */}
      {errors.length > 0 && (
        <div className="mt-2 space-y-1">
          {errors.map((error, index) => (
            <p key={index} className="text-sm text-red-600 flex items-center">
              <span className="mr-1">⚠️</span>
              {error}
            </p>
          ))}
        </div>
      )}

      {/* File List */}
      {files.length > 0 && (
        <div className="mt-4 space-y-2">
          <h4 className="text-sm font-medium text-gray-700">
            Selected Files ({files.length}/{maxFiles})
          </h4>
          
          {files.map((fileObj) => (
            <div
              key={fileObj.id}
              className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border"
            >
              <div className="flex items-center space-x-3 flex-1 min-w-0">
                {getFileIcon(fileObj.type)}
                
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">
                    {fileObj.name}
                  </p>
                  <p className="text-xs text-gray-500">
                    {formatFileSize(fileObj.size)}
                  </p>
                </div>

                {fileObj.uploaded && (
                  <FaCheck className="text-green-500 flex-shrink-0" />
                )}
              </div>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleRemoveFile(fileObj.id);
                }}
                disabled={disabled}
                className="ml-2 p-1 text-gray-400 hover:text-red-500 disabled:opacity-50"
              >
                <FaTimes />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* File Previews */}
      {showPreview && files.length > 0 && (
        <div className="mt-4">
          <h4 className="text-sm font-medium text-gray-700 mb-2">Preview</h4>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {files.map((fileObj) => (
              <FilePreview
                key={fileObj.id}
                file={fileObj}
                onRemove={() => handleRemoveFile(fileObj.id)}
              />
            ))}
          </div>
        </div>
      )}

      {/* Upload Progress */}
      {uploading && Object.keys(uploadProgress).length > 0 && (
        <div className="mt-4">
          <h4 className="text-sm font-medium text-gray-700 mb-2">Upload Progress</h4>
          {Object.entries(uploadProgress).map(([fileId, progress]) => (
            <UploadProgress
              key={fileId}
              fileName={files.find(f => f.id === fileId)?.name || 'Unknown'}
              progress={progress}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default FileUpload;