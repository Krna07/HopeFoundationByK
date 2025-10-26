/**
 * UploadProgress Component
 * Displays upload progress for files
 */

import React from 'react';
import { FaCheck, FaTimes, FaSpinner } from 'react-icons/fa';

const UploadProgress = ({ 
  fileName, 
  progress = 0, 
  status = 'uploading', // 'uploading', 'completed', 'error'
  error = null,
  className = '' 
}) => {
  // Get status icon
  const getStatusIcon = () => {
    switch (status) {
      case 'completed':
        return <FaCheck className="text-green-500" />;
      case 'error':
        return <FaTimes className="text-red-500" />;
      case 'uploading':
      default:
        return <FaSpinner className="text-blue-500 animate-spin" />;
    }
  };

  // Get progress bar color
  const getProgressColor = () => {
    switch (status) {
      case 'completed':
        return 'bg-green-500';
      case 'error':
        return 'bg-red-500';
      case 'uploading':
      default:
        return 'bg-blue-500';
    }
  };

  // Get status text
  const getStatusText = () => {
    switch (status) {
      case 'completed':
        return 'Upload completed';
      case 'error':
        return error || 'Upload failed';
      case 'uploading':
      default:
        return 'Uploading...';
    }
  };

  return (
    <div className={`upload-progress bg-white border border-gray-200 rounded-lg p-4 ${className}`}>
      {/* File Info and Status */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center space-x-3 flex-1 min-w-0">
          <div className="flex-shrink-0">
            {getStatusIcon()}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-900 truncate" title={fileName}>
              {fileName}
            </p>
            <p className="text-xs text-gray-500">
              {getStatusText()}
            </p>
          </div>
        </div>
        
        {/* Progress Percentage */}
        <div className="flex-shrink-0 ml-4">
          <span className="text-sm font-medium text-gray-700">
            {Math.round(progress)}%
          </span>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="w-full bg-gray-200 rounded-full h-2">
        <div
          className={`h-2 rounded-full transition-all duration-300 ${getProgressColor()}`}
          style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
        />
      </div>

      {/* Error Message */}
      {status === 'error' && error && (
        <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded text-sm text-red-600">
          {error}
        </div>
      )}

      {/* Success Message */}
      {status === 'completed' && (
        <div className="mt-2 p-2 bg-green-50 border border-green-200 rounded text-sm text-green-600">
          File uploaded successfully
        </div>
      )}
    </div>
  );
};

export default UploadProgress;