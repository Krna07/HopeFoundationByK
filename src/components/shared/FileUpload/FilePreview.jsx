/**
 * FilePreview Component
 * Displays preview of uploaded files
 */

import React from 'react';
import { FaFile, FaImage, FaVideo, FaFilePdf, FaTimes } from 'react-icons/fa';

const FilePreview = ({ file, onRemove, className = '' }) => {
  // Get appropriate icon based on file type
  const getFileIcon = () => {
    if (file.type.startsWith('image/')) {
      return <FaImage className="text-blue-500" />;
    } else if (file.type.startsWith('video/')) {
      return <FaVideo className="text-purple-500" />;
    } else if (file.type === 'application/pdf') {
      return <FaFilePdf className="text-red-500" />;
    } else {
      return <FaFile className="text-gray-500" />;
    }
  };

  // Render image preview
  const renderImagePreview = () => {
    if (file.type.startsWith('image/') && file.preview) {
      return (
        <div className="relative">
          <img
            src={file.preview}
            alt={file.name}
            className="w-full h-32 object-cover rounded-lg"
          />
          <div className="absolute inset-0 bg-black bg-opacity-0 hover:bg-opacity-20 transition-opacity rounded-lg" />
        </div>
      );
    }
    return null;
  };

  // Render video preview
  const renderVideoPreview = () => {
    if (file.type.startsWith('video/') && file.preview) {
      return (
        <div className="relative">
          <video
            src={file.preview}
            className="w-full h-32 object-cover rounded-lg"
            controls={false}
            muted
          />
          <div className="absolute inset-0 bg-black bg-opacity-0 hover:bg-opacity-20 transition-opacity rounded-lg flex items-center justify-center">
            <FaVideo className="text-white text-2xl opacity-75" />
          </div>
        </div>
      );
    }
    return null;
  };

  // Render document preview
  const renderDocumentPreview = () => {
    return (
      <div className="w-full h-32 bg-gray-100 rounded-lg flex items-center justify-center border-2 border-dashed border-gray-300">
        <div className="text-center">
          <div className="text-3xl mb-2">
            {getFileIcon()}
          </div>
          <p className="text-xs text-gray-500 font-medium">
            {file.type === 'application/pdf' ? 'PDF Document' : 'Document'}
          </p>
        </div>
      </div>
    );
  };

  // Format file size
  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className={`file-preview relative group ${className}`}>
      <div className="bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm hover:shadow-md transition-shadow">
        {/* Preview Area */}
        <div className="relative">
          {file.type.startsWith('image/') && renderImagePreview()}
          {file.type.startsWith('video/') && renderVideoPreview()}
          {!file.type.startsWith('image/') && !file.type.startsWith('video/') && renderDocumentPreview()}
          
          {/* Remove Button */}
          {onRemove && (
            <button
              onClick={onRemove}
              className="absolute top-2 right-2 p-1 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
              title="Remove file"
            >
              <FaTimes className="w-3 h-3" />
            </button>
          )}

          {/* Upload Status Indicator */}
          {file.uploaded && (
            <div className="absolute top-2 left-2 p-1 bg-green-500 text-white rounded-full">
              <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
              </svg>
            </div>
          )}
        </div>

        {/* File Info */}
        <div className="p-3">
          <h4 className="text-sm font-medium text-gray-900 truncate" title={file.name}>
            {file.name}
          </h4>
          <div className="flex items-center justify-between mt-1">
            <span className="text-xs text-gray-500">
              {formatFileSize(file.size)}
            </span>
            <span className="text-xs text-gray-400 uppercase">
              {file.type.split('/')[1] || 'Unknown'}
            </span>
          </div>
          
          {/* Upload Progress */}
          {file.uploading && (
            <div className="mt-2">
              <div className="flex items-center justify-between text-xs text-gray-600 mb-1">
                <span>Uploading...</span>
                <span>{file.progress || 0}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-1">
                <div
                  className="bg-blue-500 h-1 rounded-full transition-all duration-300"
                  style={{ width: `${file.progress || 0}%` }}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default FilePreview;