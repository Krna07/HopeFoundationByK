/**
 * Authentication Routes
 * Handles user registration, login, and authentication
 */

import express from 'express';
import { body, validationResult } from 'express-validator';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { protect, sensitiveOperationLimit } from '../middleware/authMiddleware.js';
import { asyncHandler, sendSuccessResponse, sendErrorResponse, handleValidationError } from '../middleware/errorMiddleware.js';

const router = express.Router();

// Generate JWT token
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '30d'
  });
};

// @desc    Register user (donor or needy)
// @route   POST /api/auth/register
// @access  Public
router.post('/register', [
  body('name')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Name must be between 2 and 50 characters'),
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email'),
  body('password')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
    .withMessage('Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character'),
  body('phone')
    .matches(/^\+?[\d\s\-\(\)]{10,}$/)
    .withMessage('Please provide a valid phone number'),
  body('role')
    .isIn(['donor', 'needy'])
    .withMessage('Role must be either donor or needy'),
  body('location')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Location cannot exceed 100 characters')
], asyncHandler(async (req, res) => {
  // Check for validation errors
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return sendErrorResponse(res, 400, 'Validation failed', handleValidationError(errors.array()));
  }

  const { name, email, password, phone, role, location } = req.body;

  try {
    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return sendErrorResponse(res, 400, 'User with this email already exists');
    }

    // Check if phone number already exists
    const existingPhone = await User.findOne({ phone });
    if (existingPhone) {
      return sendErrorResponse(res, 400, 'User with this phone number already exists');
    }

    // Create user
    const user = await User.create({
      name,
      email,
      password,
      phone,
      role,
      location: location || '',
      lastLogin: new Date()
    });

    // Generate token
    const token = generateToken(user._id);

    // Remove password from response
    const userResponse = user.getPublicProfile();

    sendSuccessResponse(res, 201, 'User registered successfully', {
      token,
      user: userResponse
    });

  } catch (error) {
    console.error('Registration error:', error);
    sendErrorResponse(res, 500, 'Error creating user account');
  }
}));

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
router.post('/login', [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email'),
  body('password')
    .notEmpty()
    .withMessage('Password is required'),
  body('role')
    .optional()
    .isIn(['donor', 'needy', 'admin'])
    .withMessage('Invalid role specified')
], sensitiveOperationLimit, asyncHandler(async (req, res) => {
  // Check for validation errors
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return sendErrorResponse(res, 400, 'Validation failed', handleValidationError(errors.array()));
  }

  const { email, password, role } = req.body;

  try {
    // Find user and include password for comparison
    const user = await User.findOne({ email }).select('+password');

    if (!user) {
      return sendErrorResponse(res, 401, 'Invalid email or password');
    }

    // Check if user is active
    if (!user.isActive) {
      return sendErrorResponse(res, 401, 'Account has been deactivated. Please contact support.');
    }

    // Check password
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      return sendErrorResponse(res, 401, 'Invalid email or password');
    }

    // Check role if specified
    if (role && user.role !== role) {
      return sendErrorResponse(res, 401, `Invalid credentials for ${role} login`);
    }

    // Update last login
    user.lastLogin = new Date();
    await user.save();

    // Generate token
    const token = generateToken(user._id);

    // Remove password from response
    const userResponse = user.getPublicProfile();

    sendSuccessResponse(res, 200, 'Login successful', {
      token,
      user: userResponse
    });

  } catch (error) {
    console.error('Login error:', error);
    sendErrorResponse(res, 500, 'Error during login');
  }
}));

// @desc    Get current user profile
// @route   GET /api/auth/profile
// @access  Private
router.get('/profile', protect, asyncHandler(async (req, res) => {
  try {
    // Get user with additional populated data
    const user = await User.findById(req.user._id)
      .populate('helpRequests')
      .populate('donationsMadeList')
      .populate('donationsReceivedList');

    if (!user) {
      return sendErrorResponse(res, 404, 'User not found');
    }

    const userResponse = user.getPublicProfile();

    sendSuccessResponse(res, 200, 'Profile retrieved successfully', userResponse);

  } catch (error) {
    console.error('Profile fetch error:', error);
    sendErrorResponse(res, 500, 'Error fetching profile');
  }
}));

// @desc    Update user profile
// @route   PUT /api/auth/profile
// @access  Private
router.put('/profile', protect, [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Name must be between 2 and 50 characters'),
  body('phone')
    .optional()
    .matches(/^\+?[\d\s\-\(\)]{10,}$/)
    .withMessage('Please provide a valid phone number'),
  body('location')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Location cannot exceed 100 characters')
], asyncHandler(async (req, res) => {
  // Check for validation errors
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return sendErrorResponse(res, 400, 'Validation failed', handleValidationError(errors.array()));
  }

  try {
    const { name, phone, location } = req.body;
    const user = await User.findById(req.user._id);

    if (!user) {
      return sendErrorResponse(res, 404, 'User not found');
    }

    // Update fields if provided
    if (name) user.name = name;
    if (phone) {
      // Check if phone number is already taken by another user
      const existingPhone = await User.findOne({ phone, _id: { $ne: user._id } });
      if (existingPhone) {
        return sendErrorResponse(res, 400, 'Phone number is already in use');
      }
      user.phone = phone;
    }
    if (location !== undefined) user.location = location;

    await user.save();

    const userResponse = user.getPublicProfile();

    sendSuccessResponse(res, 200, 'Profile updated successfully', userResponse);

  } catch (error) {
    console.error('Profile update error:', error);
    sendErrorResponse(res, 500, 'Error updating profile');
  }
}));

// @desc    Change password
// @route   PUT /api/auth/change-password
// @access  Private
router.put('/change-password', protect, [
  body('currentPassword')
    .notEmpty()
    .withMessage('Current password is required'),
  body('newPassword')
    .isLength({ min: 8 })
    .withMessage('New password must be at least 8 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
    .withMessage('New password must contain at least one uppercase letter, one lowercase letter, one number, and one special character')
], sensitiveOperationLimit, asyncHandler(async (req, res) => {
  // Check for validation errors
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return sendErrorResponse(res, 400, 'Validation failed', handleValidationError(errors.array()));
  }

  try {
    const { currentPassword, newPassword } = req.body;
    
    // Get user with password
    const user = await User.findById(req.user._id).select('+password');

    if (!user) {
      return sendErrorResponse(res, 404, 'User not found');
    }

    // Check current password
    const isCurrentPasswordValid = await user.comparePassword(currentPassword);
    if (!isCurrentPasswordValid) {
      return sendErrorResponse(res, 400, 'Current password is incorrect');
    }

    // Update password
    user.password = newPassword;
    await user.save();

    sendSuccessResponse(res, 200, 'Password changed successfully');

  } catch (error) {
    console.error('Password change error:', error);
    sendErrorResponse(res, 500, 'Error changing password');
  }
}));

// @desc    Request password reset
// @route   POST /api/auth/forgot-password
// @access  Public
router.post('/forgot-password', [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email')
], sensitiveOperationLimit, asyncHandler(async (req, res) => {
  // Check for validation errors
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return sendErrorResponse(res, 400, 'Validation failed', handleValidationError(errors.array()));
  }

  try {
    const { email } = req.body;
    const user = await User.findOne({ email });

    if (!user) {
      // Don't reveal if email exists or not
      return sendSuccessResponse(res, 200, 'If an account with that email exists, a password reset link has been sent');
    }

    // Generate reset token
    const resetToken = jwt.sign(
      { id: user._id, purpose: 'password-reset' },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    // Save reset token to user
    user.passwordResetToken = resetToken;
    user.passwordResetExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
    await user.save();

    // TODO: Send email with reset link
    // For now, we'll just return success
    console.log(`Password reset token for ${email}: ${resetToken}`);

    sendSuccessResponse(res, 200, 'Password reset link has been sent to your email');

  } catch (error) {
    console.error('Password reset request error:', error);
    sendErrorResponse(res, 500, 'Error processing password reset request');
  }
}));

// @desc    Reset password
// @route   POST /api/auth/reset-password
// @access  Public
router.post('/reset-password', [
  body('token')
    .notEmpty()
    .withMessage('Reset token is required'),
  body('password')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
    .withMessage('Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character')
], sensitiveOperationLimit, asyncHandler(async (req, res) => {
  // Check for validation errors
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return sendErrorResponse(res, 400, 'Validation failed', handleValidationError(errors.array()));
  }

  try {
    const { token, password } = req.body;

    // Verify reset token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    if (decoded.purpose !== 'password-reset') {
      return sendErrorResponse(res, 400, 'Invalid reset token');
    }

    // Find user with valid reset token
    const user = await User.findOne({
      _id: decoded.id,
      passwordResetToken: token,
      passwordResetExpires: { $gt: new Date() }
    });

    if (!user) {
      return sendErrorResponse(res, 400, 'Invalid or expired reset token');
    }

    // Update password and clear reset token
    user.password = password;
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    await user.save();

    sendSuccessResponse(res, 200, 'Password has been reset successfully');

  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return sendErrorResponse(res, 400, 'Invalid or expired reset token');
    }
    
    console.error('Password reset error:', error);
    sendErrorResponse(res, 500, 'Error resetting password');
  }
}));

// @desc    Refresh JWT token
// @route   POST /api/auth/refresh
// @access  Private
router.post('/refresh', protect, asyncHandler(async (req, res) => {
  try {
    // Generate new token
    const token = generateToken(req.user._id);

    sendSuccessResponse(res, 200, 'Token refreshed successfully', { token });

  } catch (error) {
    console.error('Token refresh error:', error);
    sendErrorResponse(res, 500, 'Error refreshing token');
  }
}));

// @desc    Logout user (invalidate token)
// @route   POST /api/auth/logout
// @access  Private
router.post('/logout', protect, asyncHandler(async (req, res) => {
  try {
    // In a production app, you might want to blacklist the token
    // For now, we'll just return success
    sendSuccessResponse(res, 200, 'Logged out successfully');

  } catch (error) {
    console.error('Logout error:', error);
    sendErrorResponse(res, 500, 'Error during logout');
  }
}));

export default router;