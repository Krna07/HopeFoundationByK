/**
 * VerificationProgress Component
 * Shows verification completion progress
 */

import React from 'react';
import { FaCheck, FaExclamationTriangle } from 'react-icons/fa';

const VerificationProgress = ({ 
  steps = [],
  currentStep = 0,
  completedSteps = [],
  className = '' 
}) => {
  // Calculate progress percentage
  const totalSteps = steps.length;
  const completedCount = completedSteps.length;
  const progressPercentage = totalSteps > 0 ? (completedCount / totalSteps) * 100 : 0;

  // Check if step is completed
  const isStepCompleted = (stepId) => completedSteps.includes(stepId);

  // Check if step is current
  const isCurrentStep = (stepId) => stepId === currentStep;

  // Get step status
  const getStepStatus = (step) => {
    if (isStepCompleted(step.id)) return 'completed';
    if (isCurrentStep(step.id)) return 'current';
    if (step.required && !isStepCompleted(step.id)) return 'required';
    return 'pending';
  };

  return (
    <div className={`verification-progress ${className}`}>
      {/* Progress Header */}
      <div className="mb-6">
        <div className="flex justify-between items-center mb-2">
          <h3 className="text-lg font-medium text-gray-900">Verification Progress</h3>
          <span className="text-sm font-medium text-gray-600">
            {completedCount} of {totalSteps} completed
          </span>
        </div>
        
        {/* Progress Bar */}
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div
            className="bg-blue-600 h-2 rounded-full transition-all duration-300"
            style={{ width: `${progressPercentage}%` }}
          />
        </div>
        
        <div className="flex justify-between text-xs text-gray-500 mt-1">
          <span>0%</span>
          <span className="font-medium">{Math.round(progressPercentage)}%</span>
          <span>100%</span>
        </div>
      </div>

      {/* Steps List */}
      <div className="space-y-4">
        {steps.map((step, index) => {
          const status = getStepStatus(step);
          
          return (
            <div
              key={step.id}
              className={`
                flex items-start space-x-3 p-3 rounded-lg border
                ${status === 'completed' 
                  ? 'bg-green-50 border-green-200' 
                  : status === 'current'
                  ? 'bg-blue-50 border-blue-200'
                  : status === 'required'
                  ? 'bg-yellow-50 border-yellow-200'
                  : 'bg-gray-50 border-gray-200'
                }
              `}
            >
              {/* Step Icon */}
              <div
                className={`
                  flex items-center justify-center w-8 h-8 rounded-full border-2 text-sm font-medium
                  ${status === 'completed'
                    ? 'bg-green-500 border-green-500 text-white'
                    : status === 'current'
                    ? 'bg-blue-500 border-blue-500 text-white'
                    : status === 'required'
                    ? 'bg-yellow-100 border-yellow-300 text-yellow-700'
                    : 'bg-gray-100 border-gray-300 text-gray-500'
                  }
                `}
              >
                {status === 'completed' ? (
                  <FaCheck className="w-4 h-4" />
                ) : status === 'required' ? (
                  <FaExclamationTriangle className="w-4 h-4" />
                ) : (
                  step.id
                )}
              </div>

              {/* Step Content */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <h4
                    className={`
                      text-sm font-medium
                      ${status === 'completed'
                        ? 'text-green-900'
                        : status === 'current'
                        ? 'text-blue-900'
                        : status === 'required'
                        ? 'text-yellow-900'
                        : 'text-gray-900'
                      }
                    `}
                  >
                    {step.title}
                    {step.required && (
                      <span className="text-red-500 ml-1">*</span>
                    )}
                  </h4>
                  
                  {/* Status Badge */}
                  <span
                    className={`
                      px-2 py-1 text-xs font-medium rounded-full
                      ${status === 'completed'
                        ? 'bg-green-100 text-green-800'
                        : status === 'current'
                        ? 'bg-blue-100 text-blue-800'
                        : status === 'required'
                        ? 'bg-yellow-100 text-yellow-800'
                        : 'bg-gray-100 text-gray-800'
                      }
                    `}
                  >
                    {status === 'completed' && 'Completed'}
                    {status === 'current' && 'In Progress'}
                    {status === 'required' && 'Required'}
                    {status === 'pending' && 'Pending'}
                  </span>
                </div>
                
                <p
                  className={`
                    text-sm mt-1
                    ${status === 'completed'
                      ? 'text-green-700'
                      : status === 'current'
                      ? 'text-blue-700'
                      : status === 'required'
                      ? 'text-yellow-700'
                      : 'text-gray-600'
                    }
                  `}
                >
                  {step.description}
                </p>

                {/* Additional Info */}
                {step.additionalInfo && (
                  <p className="text-xs text-gray-500 mt-1">
                    {step.additionalInfo}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Summary */}
      <div className="mt-6 p-4 bg-gray-50 rounded-lg">
        <div className="flex items-center justify-between">
          <div>
            <h4 className="text-sm font-medium text-gray-900">Overall Progress</h4>
            <p className="text-xs text-gray-600 mt-1">
              {completedCount === totalSteps 
                ? 'All steps completed! Ready for submission.'
                : `${totalSteps - completedCount} step(s) remaining`
              }
            </p>
          </div>
          
          <div className="text-right">
            <div className="text-2xl font-bold text-gray-900">
              {Math.round(progressPercentage)}%
            </div>
            <div className="text-xs text-gray-500">Complete</div>
          </div>
        </div>

        {/* Next Steps */}
        {completedCount < totalSteps && (
          <div className="mt-3 pt-3 border-t border-gray-200">
            <p className="text-xs font-medium text-gray-700 mb-1">Next steps:</p>
            <ul className="text-xs text-gray-600 space-y-1">
              {steps
                .filter(step => !isStepCompleted(step.id))
                .slice(0, 2)
                .map(step => (
                  <li key={step.id} className="flex items-center">
                    <span className="w-1 h-1 bg-gray-400 rounded-full mr-2" />
                    {step.title}
                  </li>
                ))
              }
            </ul>
          </div>
        )}
      </div>
    </div>
  );
};

export default VerificationProgress;