/**
 * VideoUpload Component for Profile Verification
 * Specialized video upload for verification process
 */

import React from 'react';
import { VideoUpload as SharedVideoUpload } from '../../shared/FileUpload';

const VideoUpload = ({ onUpload, onRemove, existingVideo, required = true, disabled = false }) => {
  return (
    <SharedVideoUpload
      onUpload={onUpload}
      onRemove={onRemove}
      existingVideo={existingVideo}
      required={required}
      disabled={disabled}
      className="verification-video-upload"
    />
  );
};

export default VideoUpload;