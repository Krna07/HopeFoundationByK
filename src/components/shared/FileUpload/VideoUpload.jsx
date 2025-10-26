/**
 * VideoUpload Component
 * Specialized component for video uploads (personal verification videos)
 */

import React, { useState, useRef } from 'react';
import FileUpload from './FileUpload';
import { FaVideo, FaPlay, FaPause, FaExclamationTriangle, FaInfoCircle } from 'react-icons/fa';

const VideoUpload = ({
  onUpload,
  onRemove,
  existingVideo = null,
  required = true,
  disabled = false,
  className = ''
}) => {
  const [uploadedVideo, setUploadedVideo] = useState(existingVideo);
  const [error, setError] = useState('');
  const [isPlaying, setIsPlaying] = useState(false);
  const videoRef = useRef(null);

  // Video upload guidelines
  const guidelines = [
    'Record a clear video of yourself speaking',
    'Explain your situation and why you need assistance',
    'Keep the video between 1-3 minutes long',
    'Ensure good lighting and clear audio',
    'Speak clearly and look at the camera',
    'Maximum file size: 100MB',
    'Accepted formats: MP4, MOV, AVI'
  ];

  // Handle file selection
  const handleFileSelect = async (fileObj) => {
    try {
      setError('');
      
      // Additional validation for video files
      if (!fileObj.type.startsWith('video/')) {
        throw new Error('Please upload a valid video file');
      }

      // Check video duration (if possible)
      const video = document.createElement('video');
      video.preload = 'metadata';
      
      video.onloadedmetadata = () => {
        const duration = video.duration;
        if (duration > 180) { // 3 minutes
          setError('Video duration should not exceed 3 minutes');
          return;
        }
        if (duration < 30) { // 30 seconds
          setError('Video should be at least 30 seconds long');
          return;
        }
      };

      video.src = URL.createObjectURL(fileObj.file);
      
      setUploadedVideo(fileObj);
      
      if (onUpload) {
        await onUpload(fileObj, 'personalVideo');
      }
    } catch (err) {
      setError(err.message);
      setUploadedVideo(null);
    }
  };

  // Handle file removal
  const handleFileRemove = async (fileObj) => {
    try {
      setError('');
      setUploadedVideo(null);
      setIsPlaying(false);
      
      if (onRemove) {
        await onRemove(fileObj, 'personalVideo');
      }
    } catch (err) {
      setError(err.message);
    }
  };

  // Handle video play/pause
  const togglePlayPause = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
      } else {
        videoRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  return (
    <div className={`video-upload ${className}`}>
      {/* Video Upload Header */}
      <div className="flex items-center space-x-3 mb-4">
        <div className="flex-shrink-0">
          <FaVideo className="text-purple-500 text-xl" />
        </div>
        <div>
          <h3 className="text-lg font-medium text-gray-900">
            Personal Verification Video
            {required && <span className="text-red-500 ml-1">*</span>}
          </h3>
          <p className="text-sm text-gray-600">
            Record a short video explaining your situation and need for assistance
          </p>
        </div>
      </div>

      {/* Guidelines */}
      <div className="mb-4 p-4 bg-purple-50 border border-purple-200 rounded-lg">
        <h4 className="text-sm font-medium text-purple-900 mb-2 flex items-center">
          <FaInfoCircle className="mr-2" />
          Video Guidelines:
        </h4>
        <ul className="text-sm text-purple-800 space-y-1">
          {guidelines.map((guideline, index) => (
            <li key={index} className="flex items-start">
              <span className="mr-2">•</span>
              <span>{guideline}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Video Preview */}
      {uploadedVideo && uploadedVideo.preview && (
        <div className="mb-4">
          <h4 className="text-sm font-medium text-gray-700 mb-2">Video Preview</h4>
          <div className="relative bg-black rounded-lg overflow-hidden">
            <video
              ref={videoRef}
              src={uploadedVideo.preview}
              className="w-full h-64 object-contain"
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              onEnded={() => setIsPlaying(false)}
            />
            <button
              onClick={togglePlayPause}
              className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-30 hover:bg-opacity-50 transition-opacity"
            >
              {isPlaying ? (
                <FaPause className="text-white text-3xl" />
              ) : (
                <FaPlay className="text-white text-3xl ml-1" />
              )}
            </button>
          </div>
        </div>
      )}

      {/* File Upload Component */}
      <FileUpload
        onFileSelect={handleFileSelect}
        onFileRemove={handleFileRemove}
        acceptedTypes="videos"
        maxFiles={1}
        maxSizeMB={100}
        disabled={disabled}
        label=""
        description="Drag and drop your video here, or click to browse"
        showPreview={false} // We handle preview above
        existingFiles={uploadedVideo ? [uploadedVideo] : []}
      />

      {/* Error Display */}
      {error && (
        <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-lg flex items-start space-x-2">
          <FaExclamationTriangle className="text-red-500 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-red-800">Upload Error</p>
            <p className="text-sm text-red-700">{error}</p>
          </div>
        </div>
      )}

      {/* Success Message */}
      {uploadedVideo && !error && (
        <div className="mt-3 p-3 bg-green-50 border border-green-200 rounded-lg">
          <p className="text-sm text-green-800">
            ✅ Personal verification video uploaded successfully
          </p>
        </div>
      )}

      {/* Privacy Notice */}
      <div className="mt-4 p-3 bg-gray-50 border border-gray-200 rounded-lg">
        <div className="flex items-start space-x-2">
          <svg className="w-5 h-5 text-gray-400 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2-2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
          </svg>
          <div>
            <p className="text-sm font-medium text-gray-700">Privacy & Security</p>
            <p className="text-xs text-gray-600 mt-1">
              Your video will be securely stored and only viewed by verified donors and administrators for verification purposes. 
              It will not be shared publicly or used for any other purpose.
            </p>
          </div>
        </div>
      </div>

      {/* Tips for Better Video */}
      <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
        <h4 className="text-sm font-medium text-blue-900 mb-2">Tips for a Better Video:</h4>
        <ul className="text-xs text-blue-800 space-y-1">
          <li>• Find a quiet location with minimal background noise</li>
          <li>• Use natural lighting or ensure your face is well-lit</li>
          <li>• Hold your device steady or use a tripod</li>
          <li>• Be genuine and speak from the heart</li>
          <li>• Include specific details about your situation</li>
        </ul>
      </div>
    </div>
  );
};

export default VideoUpload;