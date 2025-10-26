/**
 * DocumentUpload Component
 * Specialized component for document uploads (ID, income proof, etc.)
 */

import React, { useState } from 'react';
import FileUpload from './FileUpload';
import { FaIdCard, FaFileInvoiceDollar, FaExclamationTriangle } from 'react-icons/fa';

const DocumentUpload = ({
  documentType = 'governmentId', // 'governmentId', 'incomeProof'
  onUpload,
  onRemove,
  existingDocument = null,
  required = true,
  disabled = false,
  className = ''
}) => {
  const [uploadedDocument, setUploadedDocument] = useState(existingDocument);
  const [error, setError] = useState('');

  // Get document type configuration
  const getDocumentConfig = () => {
    switch (documentType) {
      case 'governmentId':
        return {
          label: 'Government ID',
          description: 'Upload a clear photo of your government-issued ID (passport, driver\'s license, national ID)',
          icon: <FaIdCard className="text-blue-500" />,
          acceptedTypes: 'documents',
          maxSizeMB: 10,
          instructions: [
            'Ensure all text is clearly readable',
            'Photo should be well-lit and in focus',
            'Include all four corners of the document',
            'Accepted formats: PDF, JPG, PNG'
          ]
        };
      case 'incomeProof':
        return {
          label: 'Income Proof',
          description: 'Upload documents that verify your income (pay stubs, bank statements, tax returns)',
          icon: <FaFileInvoiceDollar className="text-green-500" />,
          acceptedTypes: 'documents',
          maxSizeMB: 10,
          instructions: [
            'Documents should be recent (within last 3 months)',
            'Ensure all relevant information is visible',
            'Multiple documents can be combined into one PDF',
            'Accepted formats: PDF, JPG, PNG'
          ]
        };
      default:
        return {
          label: 'Document',
          description: 'Upload your document',
          icon: <FaIdCard className="text-gray-500" />,
          acceptedTypes: 'documents',
          maxSizeMB: 10,
          instructions: []
        };
    }
  };

  const config = getDocumentConfig();

  // Handle file selection
  const handleFileSelect = async (fileObj) => {
    try {
      setError('');
      setUploadedDocument(fileObj);
      
      if (onUpload) {
        await onUpload(fileObj, documentType);
      }
    } catch (err) {
      setError(err.message);
      setUploadedDocument(null);
    }
  };

  // Handle file removal
  const handleFileRemove = async (fileObj) => {
    try {
      setError('');
      setUploadedDocument(null);
      
      if (onRemove) {
        await onRemove(fileObj, documentType);
      }
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className={`document-upload ${className}`}>
      {/* Document Type Header */}
      <div className="flex items-center space-x-3 mb-4">
        <div className="flex-shrink-0">
          {config.icon}
        </div>
        <div>
          <h3 className="text-lg font-medium text-gray-900">
            {config.label}
            {required && <span className="text-red-500 ml-1">*</span>}
          </h3>
          <p className="text-sm text-gray-600">
            {config.description}
          </p>
        </div>
      </div>

      {/* Instructions */}
      {config.instructions.length > 0 && (
        <div className="mb-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <h4 className="text-sm font-medium text-blue-900 mb-2">
            Upload Guidelines:
          </h4>
          <ul className="text-sm text-blue-800 space-y-1">
            {config.instructions.map((instruction, index) => (
              <li key={index} className="flex items-start">
                <span className="mr-2">•</span>
                <span>{instruction}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* File Upload Component */}
      <FileUpload
        onFileSelect={handleFileSelect}
        onFileRemove={handleFileRemove}
        acceptedTypes={config.acceptedTypes}
        maxFiles={1}
        maxSizeMB={config.maxSizeMB}
        disabled={disabled}
        label=""
        description={`Drag and drop your ${config.label.toLowerCase()} here, or click to browse`}
        showPreview={true}
        existingFiles={uploadedDocument ? [uploadedDocument] : []}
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
      {uploadedDocument && !error && (
        <div className="mt-3 p-3 bg-green-50 border border-green-200 rounded-lg">
          <p className="text-sm text-green-800">
            ✅ {config.label} uploaded successfully
          </p>
        </div>
      )}

      {/* Security Notice */}
      <div className="mt-4 p-3 bg-gray-50 border border-gray-200 rounded-lg">
        <div className="flex items-start space-x-2">
          <svg className="w-5 h-5 text-gray-400 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
          </svg>
          <div>
            <p className="text-sm font-medium text-gray-700">Security & Privacy</p>
            <p className="text-xs text-gray-600 mt-1">
              Your documents are encrypted and stored securely. They will only be visible to verified donors and administrators for verification purposes.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DocumentUpload;