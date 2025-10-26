/**
 * DocumentUpload Component for Profile Verification
 * Specialized document upload for verification process
 */

import React from 'react';
import { DocumentUpload as SharedDocumentUpload } from '../../shared/FileUpload';

const DocumentUpload = ({ documentType, onUpload, onRemove, existingDocument, required = true, disabled = false }) => {
  return (
    <SharedDocumentUpload
      documentType={documentType}
      onUpload={onUpload}
      onRemove={onRemove}
      existingDocument={existingDocument}
      required={required}
      disabled={disabled}
      className="verification-document-upload"
    />
  );
};

export default DocumentUpload;