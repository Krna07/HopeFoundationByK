/**
 * Application Constants
 * Centralized constants for the help-seeker platform
 */

// User Roles
export const USER_ROLES = {
  HELP_SEEKER: 'help_seeker',
  DONOR: 'donor',
  ADMIN: 'admin'
};

// Verification Status
export const VERIFICATION_STATUS = {
  PENDING: 'pending',
  VERIFIED: 'verified',
  REJECTED: 'rejected'
};

// Help Request Status
export const REQUEST_STATUS = {
  OPEN: 'open',
  FUNDED: 'funded',
  CLOSED: 'closed'
};

// Help Request Categories
export const REQUEST_CATEGORIES = {
  MEDICAL: 'medical',
  EDUCATION: 'education',
  HOUSING: 'housing',
  FOOD: 'food',
  EMERGENCY: 'emergency',
  BUSINESS: 'business',
  OTHER: 'other'
};

// File Types
export const FILE_TYPES = {
  DOCUMENT: {
    GOVERNMENT_ID: 'governmentId',
    INCOME_PROOF: 'incomeProof'
  },
  VIDEO: 'video',
  IMAGE: 'image'
};

// Allowed File Extensions and MIME Types
export const ALLOWED_FILE_TYPES = {
  DOCUMENTS: {
    extensions: ['.pdf', '.jpg', '.jpeg', '.png'],
    mimeTypes: ['application/pdf', 'image/jpeg', 'image/png']
  },
  VIDEOS: {
    extensions: ['.mp4', '.mov', '.avi'],
    mimeTypes: ['video/mp4', 'video/quicktime', 'video/x-msvideo']
  },
  IMAGES: {
    extensions: ['.jpg', '.jpeg', '.png', '.gif'],
    mimeTypes: ['image/jpeg', 'image/png', 'image/gif']
  }
};

// File Size Limits (in MB)
export const FILE_SIZE_LIMITS = {
  DOCUMENT: 10, // 10MB
  VIDEO: 100,   // 100MB
  IMAGE: 5      // 5MB
};

// API Endpoints
export const API_ENDPOINTS = {
  AUTH: {
    REGISTER: '/auth/register',
    LOGIN: '/auth/login',
    GOOGLE_LOGIN: '/auth/google',
    LOGOUT: '/auth/logout',
    REFRESH: '/auth/refresh'
  },
  USERS: {
    PROFILE: '/users/profile',
    VERIFICATION: '/users/verification',
    REQUESTS: '/users/requests'
  },
  FILES: {
    UPLOAD: '/files/upload',
    DELETE: '/files/delete',
    SECURE_URL: '/files/secure-url'
  },
  CHAT: {
    CONVERSATIONS: '/chat/conversations',
    MESSAGES: '/chat/messages',
    SEND: '/chat/send'
  },
  PAYMENTS: {
    INITIALIZE: '/payments/initialize',
    PROCESS: '/payments/process',
    HISTORY: '/payments/history',
    RECEIPT: '/payments/receipt'
  },
  ADMIN: {
    VERIFICATION_QUEUE: '/admin/verification-queue',
    USERS: '/admin/users',
    ANALYTICS: '/admin/analytics'
  }
};

// Form Validation Rules
export const VALIDATION_RULES = {
  NAME: {
    minLength: 2,
    maxLength: 50,
    required: true
  },
  EMAIL: {
    required: true,
    type: 'email'
  },
  PASSWORD: {
    minLength: 8,
    required: true,
    type: 'password'
  },
  PHONE: {
    required: true,
    type: 'phone'
  },
  DESCRIPTION: {
    minLength: 50,
    maxLength: 1000,
    required: true
  },
  REQUEST_TITLE: {
    minLength: 10,
    maxLength: 100,
    required: true
  },
  REQUEST_DESCRIPTION: {
    minLength: 100,
    maxLength: 2000,
    required: true
  }
};

// UI Constants
export const UI_CONSTANTS = {
  PAGINATION: {
    DEFAULT_PAGE_SIZE: 10,
    MAX_PAGE_SIZE: 50
  },
  DEBOUNCE_DELAY: 300, // milliseconds
  TOAST_DURATION: 5000, // milliseconds
  MODAL_ANIMATION_DURATION: 200 // milliseconds
};

// Payment Constants
export const PAYMENT_CONSTANTS = {
  MIN_DONATION: 1,
  MAX_DONATION: 10000,
  CURRENCY: 'USD',
  PROCESSING_FEE_PERCENTAGE: 2.9 // 2.9%
};

// Chat Constants
export const CHAT_CONSTANTS = {
  MAX_MESSAGE_LENGTH: 1000,
  RECONNECTION_ATTEMPTS: 5,
  RECONNECTION_DELAY: 1000, // milliseconds
  TYPING_TIMEOUT: 3000 // milliseconds
};

// Security Constants
export const SECURITY_CONSTANTS = {
  JWT_STORAGE_KEY: 'authToken',
  REFRESH_TOKEN_KEY: 'refreshToken',
  TOKEN_REFRESH_THRESHOLD: 300, // 5 minutes in seconds
  MAX_LOGIN_ATTEMPTS: 5,
  LOGIN_LOCKOUT_DURATION: 900000, // 15 minutes in milliseconds
  PASSWORD_RESET_EXPIRY: 3600000 // 1 hour in milliseconds
};

// Error Messages
export const ERROR_MESSAGES = {
  NETWORK_ERROR: 'Network error. Please check your connection and try again.',
  UNAUTHORIZED: 'You are not authorized to perform this action.',
  FORBIDDEN: 'Access denied. Please contact support if you believe this is an error.',
  NOT_FOUND: 'The requested resource was not found.',
  SERVER_ERROR: 'Server error. Please try again later.',
  VALIDATION_ERROR: 'Please check your input and try again.',
  FILE_UPLOAD_ERROR: 'File upload failed. Please try again.',
  PAYMENT_ERROR: 'Payment processing failed. Please try again.',
  CHAT_CONNECTION_ERROR: 'Unable to connect to chat service.'
};

// Success Messages
export const SUCCESS_MESSAGES = {
  REGISTRATION_SUCCESS: 'Registration successful! Please complete your profile verification.',
  LOGIN_SUCCESS: 'Login successful!',
  PROFILE_UPDATED: 'Profile updated successfully.',
  VERIFICATION_SUBMITTED: 'Verification documents submitted successfully.',
  REQUEST_CREATED: 'Help request created successfully.',
  REQUEST_UPDATED: 'Help request updated successfully.',
  MESSAGE_SENT: 'Message sent successfully.',
  PAYMENT_SUCCESS: 'Payment processed successfully.',
  FILE_UPLOADED: 'File uploaded successfully.'
};

// Routes
export const ROUTES = {
  HOME: '/',
  HELP_SEEKER: {
    REGISTER: '/help-seeker/register',
    LOGIN: '/help-seeker/login',
    DASHBOARD: '/help-seeker/dashboard',
    PROFILE: '/help-seeker/profile',
    VERIFICATION: '/help-seeker/verification',
    REQUESTS: '/help-seeker/requests',
    MESSAGES: '/help-seeker/messages'
  },
  DONOR: {
    BROWSE: '/donor/browse',
    PROFILE: '/donor/profile/:id',
    DONATE: '/donor/donate/:id',
    HISTORY: '/donor/history'
  },
  ADMIN: {
    DASHBOARD: '/admin/dashboard',
    VERIFICATION: '/admin/verification',
    USERS: '/admin/users',
    ANALYTICS: '/admin/analytics'
  }
};

// Local Storage Keys
export const STORAGE_KEYS = {
  AUTH_TOKEN: 'helpSeeker_authToken',
  REFRESH_TOKEN: 'helpSeeker_refreshToken',
  USER_PREFERENCES: 'helpSeeker_preferences',
  DRAFT_REQUEST: 'helpSeeker_draftRequest',
  CHAT_SETTINGS: 'helpSeeker_chatSettings'
};