/**
 * ProfileVerification Component
 * Multi-step verification form for help-seekers
 */

import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../../hooks/useAuth.jsx';
import { useHelpSeeker } from '../HelpSeekerAuth/HelpSeekerProvider';
import { DocumentUpload, VideoUpload } from '../../shared/FileUpload';
import { validateForm, VALIDATION_RULES } from '../../../utils';
import { FaCheck, FaChevronLeft, FaChevronRight, FaExclamationTriangle } from 'react-icons/fa';

const ProfileVerification = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { updateVerificationData, setLoading, setError } = useHelpSeeker();
  
  const [currentStep, setCurrentStep] = useState(1);
  const [completedSteps, setCompletedSteps] = useState(new Set());
  const [verificationData, setVerificationDataState] = useState({
    governmentId: null,
    incomeProof: null,
    personalVideo: null,
    description: ''
  });
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
    setValue,
    trigger
  } = useForm({
    defaultValues: {
      description: verificationData.description
    }
  });

  const description = watch('description');

  // Steps configuration
  const steps = [
    {
      id: 1,
      title: 'Government ID',
      description: 'Upload your government-issued identification',
      component: 'governmentId',
      required: true
    },
    {
      id: 2,
      title: 'Income Proof',
      description: 'Upload documents that verify your income',
      component: 'incomeProof',
      required: true
    },
    {
      id: 3,
      title: 'Personal Video',
      description: 'Record a video explaining your situation',
      component: 'personalVideo',
      required: true
    },
    {
      id: 4,
      title: 'Description',
      description: 'Provide detailed information about your needs',
      component: 'description',
      required: true
    },
    {
      id: 5,
      title: 'Review & Submit',
      description: 'Review your information and submit for verification',
      component: 'review',
      required: false
    }
  ];

  // Check if step is completed
  const isStepCompleted = (stepId) => {
    switch (stepId) {
      case 1:
        return !!verificationData.governmentId;
      case 2:
        return !!verificationData.incomeProof;
      case 3:
        return !!verificationData.personalVideo;
      case 4:
        return description && description.length >= 50;
      case 5:
        return false; // Review step is never "completed"
      default:
        return false;
    }
  };

  // Update completed steps
  useEffect(() => {
    const newCompletedSteps = new Set();
    steps.forEach(step => {
      if (isStepCompleted(step.id)) {
        newCompletedSteps.add(step.id);
      }
    });
    setCompletedSteps(newCompletedSteps);
  }, [verificationData, description]);

  // Handle file uploads
  const handleFileUpload = async (fileObj, documentType) => {
    try {
      setFormError('');
      setVerificationDataState(prev => ({
        ...prev,
        [documentType]: fileObj
      }));
    } catch (error) {
      setFormError(error.message);
    }
  };

  // Handle file removal
  const handleFileRemove = async (fileObj, documentType) => {
    try {
      setFormError('');
      setVerificationDataState(prev => ({
        ...prev,
        [documentType]: null
      }));
    } catch (error) {
      setFormError(error.message);
    }
  };

  // Navigate to next step
  const nextStep = async () => {
    if (currentStep === 4) {
      // Validate description before proceeding
      const isValid = await trigger('description');
      if (!isValid) return;
    }

    if (currentStep < steps.length) {
      setCurrentStep(currentStep + 1);
    }
  };

  // Navigate to previous step
  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  // Go to specific step
  const goToStep = (stepId) => {
    setCurrentStep(stepId);
  };

  // Submit verification
  const onSubmit = async (data) => {
    try {
      setIsSubmitting(true);
      setFormError('');
      setLoading(true);

      // Validate all required data
      const requiredFields = ['governmentId', 'incomeProof', 'personalVideo'];
      const missingFields = requiredFields.filter(field => !verificationData[field]);
      
      if (missingFields.length > 0) {
        throw new Error(`Missing required documents: ${missingFields.join(', ')}`);
      }

      if (!data.description || data.description.length < 50) {
        throw new Error('Description must be at least 50 characters long');
      }

      // Prepare verification data
      const finalVerificationData = {
        ...verificationData,
        description: data.description,
        userId: user.id,
        submittedAt: new Date().toISOString(),
        status: 'pending'
      };

      // Update context
      updateVerificationData(finalVerificationData);

      // Here you would typically send to backend
      // For now, we'll simulate the submission
      await new Promise(resolve => setTimeout(resolve, 2000));

      // Navigate to success page
      navigate('/help-seeker/verification-submitted', {
        state: { message: 'Verification submitted successfully! We will review your documents within 2-3 business days.' }
      });

    } catch (error) {
      setFormError(error.message);
      setError(error.message);
    } finally {
      setIsSubmitting(false);
      setLoading(false);
    }
  };

  // Render step content
  const renderStepContent = () => {
    const currentStepData = steps[currentStep - 1];

    switch (currentStepData.component) {
      case 'governmentId':
        return (
          <DocumentUpload
            documentType="governmentId"
            onUpload={handleFileUpload}
            onRemove={handleFileRemove}
            existingDocument={verificationData.governmentId}
            required={true}
          />
        );

      case 'incomeProof':
        return (
          <DocumentUpload
            documentType="incomeProof"
            onUpload={handleFileUpload}
            onRemove={handleFileRemove}
            existingDocument={verificationData.incomeProof}
            required={true}
          />
        );

      case 'personalVideo':
        return (
          <VideoUpload
            onUpload={handleFileUpload}
            onRemove={handleFileRemove}
            existingVideo={verificationData.personalVideo}
            required={true}
          />
        );

      case 'description':
        return (
          <div className="space-y-4">
            <div>
              <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-2">
                Describe Your Situation *
              </label>
              <textarea
                id="description"
                rows={8}
                {...register('description', {
                  required: 'Description is required',
                  minLength: { value: 50, message: 'Description must be at least 50 characters' },
                  maxLength: { value: 1000, message: 'Description must not exceed 1000 characters' }
                })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                placeholder="Please provide detailed information about your current situation, why you need assistance, and how the help would be used. Be specific and honest about your circumstances."
              />
              <div className="flex justify-between mt-1">
                {errors.description && (
                  <p className="text-sm text-red-600">{errors.description.message}</p>
                )}
                <p className="text-xs text-gray-500 ml-auto">
                  {description?.length || 0}/1000 characters
                </p>
              </div>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h4 className="text-sm font-medium text-blue-900 mb-2">Tips for a good description:</h4>
              <ul className="text-sm text-blue-800 space-y-1">
                <li>• Be honest and specific about your situation</li>
                <li>• Explain why you need assistance</li>
                <li>• Describe how the help would be used</li>
                <li>• Include any relevant background information</li>
                <li>• Mention any efforts you've made to improve your situation</li>
              </ul>
            </div>
          </div>
        );

      case 'review':
        return (
          <div className="space-y-6">
            <h3 className="text-lg font-medium text-gray-900">Review Your Information</h3>
            
            {/* Documents Review */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="border border-gray-200 rounded-lg p-4">
                <h4 className="font-medium text-gray-900 mb-2">Government ID</h4>
                {verificationData.governmentId ? (
                  <div className="flex items-center text-green-600">
                    <FaCheck className="mr-2" />
                    <span className="text-sm">Uploaded successfully</span>
                  </div>
                ) : (
                  <div className="flex items-center text-red-600">
                    <FaExclamationTriangle className="mr-2" />
                    <span className="text-sm">Not uploaded</span>
                  </div>
                )}
              </div>

              <div className="border border-gray-200 rounded-lg p-4">
                <h4 className="font-medium text-gray-900 mb-2">Income Proof</h4>
                {verificationData.incomeProof ? (
                  <div className="flex items-center text-green-600">
                    <FaCheck className="mr-2" />
                    <span className="text-sm">Uploaded successfully</span>
                  </div>
                ) : (
                  <div className="flex items-center text-red-600">
                    <FaExclamationTriangle className="mr-2" />
                    <span className="text-sm">Not uploaded</span>
                  </div>
                )}
              </div>

              <div className="border border-gray-200 rounded-lg p-4">
                <h4 className="font-medium text-gray-900 mb-2">Personal Video</h4>
                {verificationData.personalVideo ? (
                  <div className="flex items-center text-green-600">
                    <FaCheck className="mr-2" />
                    <span className="text-sm">Uploaded successfully</span>
                  </div>
                ) : (
                  <div className="flex items-center text-red-600">
                    <FaExclamationTriangle className="mr-2" />
                    <span className="text-sm">Not uploaded</span>
                  </div>
                )}
              </div>

              <div className="border border-gray-200 rounded-lg p-4">
                <h4 className="font-medium text-gray-900 mb-2">Description</h4>
                {description && description.length >= 50 ? (
                  <div className="flex items-center text-green-600">
                    <FaCheck className="mr-2" />
                    <span className="text-sm">Complete ({description.length} characters)</span>
                  </div>
                ) : (
                  <div className="flex items-center text-red-600">
                    <FaExclamationTriangle className="mr-2" />
                    <span className="text-sm">Incomplete or too short</span>
                  </div>
                )}
              </div>
            </div>

            {/* Description Preview */}
            {description && (
              <div className="border border-gray-200 rounded-lg p-4">
                <h4 className="font-medium text-gray-900 mb-2">Your Description</h4>
                <p className="text-sm text-gray-700 whitespace-pre-wrap">{description}</p>
              </div>
            )}

            {/* Submission Notice */}
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <div className="flex items-start">
                <FaExclamationTriangle className="text-yellow-500 flex-shrink-0 mt-0.5 mr-3" />
                <div>
                  <h4 className="text-sm font-medium text-yellow-800">Before you submit:</h4>
                  <ul className="text-sm text-yellow-700 mt-1 space-y-1">
                    <li>• Ensure all documents are clear and readable</li>
                    <li>• Your video should be audible and well-lit</li>
                    <li>• Double-check your description for accuracy</li>
                    <li>• Verification typically takes 2-3 business days</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        );

      default:
        return <div>Step not found</div>;
    }
  };

  const canProceed = isStepCompleted(currentStep);
  const isLastStep = currentStep === steps.length;
  const allRequiredStepsCompleted = steps
    .filter(step => step.required)
    .every(step => isStepCompleted(step.id));

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Profile Verification</h1>
          <p className="mt-2 text-lg text-gray-600">
            Complete your verification to start receiving assistance
          </p>
        </div>

        {/* Progress Steps */}
        <div className="mb-8">
          <nav aria-label="Progress">
            <ol className="flex items-center justify-center space-x-4">
              {steps.map((step, index) => (
                <li key={step.id} className="flex items-center">
                  <button
                    onClick={() => goToStep(step.id)}
                    className={`
                      flex items-center justify-center w-10 h-10 rounded-full border-2 text-sm font-medium
                      ${currentStep === step.id
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : completedSteps.has(step.id)
                        ? 'border-green-500 bg-green-500 text-white'
                        : 'border-gray-300 bg-white text-gray-500 hover:border-gray-400'
                      }
                    `}
                  >
                    {completedSteps.has(step.id) ? (
                      <FaCheck className="w-4 h-4" />
                    ) : (
                      step.id
                    )}
                  </button>
                  {index < steps.length - 1 && (
                    <div className="w-8 h-0.5 bg-gray-300 ml-4" />
                  )}
                </li>
              ))}
            </ol>
          </nav>
          
          {/* Current Step Info */}
          <div className="text-center mt-4">
            <h2 className="text-xl font-semibold text-gray-900">
              {steps[currentStep - 1].title}
            </h2>
            <p className="text-sm text-gray-600">
              {steps[currentStep - 1].description}
            </p>
          </div>
        </div>

        {/* Form Content */}
        <div className="bg-white shadow-lg rounded-lg">
          <form onSubmit={handleSubmit(onSubmit)}>
            <div className="p-6">
              {/* Error Display */}
              {formError && (
                <div className="mb-6 bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-md">
                  {formError}
                </div>
              )}

              {/* Step Content */}
              <div className="min-h-[400px]">
                {renderStepContent()}
              </div>
            </div>

            {/* Navigation */}
            <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex justify-between items-center">
              <button
                type="button"
                onClick={prevStep}
                disabled={currentStep === 1}
                className="flex items-center px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <FaChevronLeft className="mr-2" />
                Previous
              </button>

              <div className="text-sm text-gray-500">
                Step {currentStep} of {steps.length}
              </div>

              {isLastStep ? (
                <button
                  type="submit"
                  disabled={!allRequiredStepsCompleted || isSubmitting}
                  className="flex items-center px-6 py-2 text-sm font-medium text-white bg-green-600 border border-transparent rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? 'Submitting...' : 'Submit for Verification'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={nextStep}
                  disabled={!canProceed}
                  className="flex items-center px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Next
                  <FaChevronRight className="ml-2" />
                </button>
              )}
            </div>
          </form>
        </div>

        {/* Help Text */}
        <div className="mt-8 text-center">
          <p className="text-sm text-gray-600">
            Need help? Contact our support team at{' '}
            <a href="mailto:support@hopefoundation.org" className="text-blue-600 hover:text-blue-500">
              support@hopefoundation.org
            </a>
          </p>
        </div>
      </div>
    </div>
  );
};

export default ProfileVerification;