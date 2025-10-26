/**
 * User Routes
 * General user management and profile operations
 */

import express from 'express';
import { body, validationResult } from 'express-validator';
import User from '../models/User.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { uploadProfile, handleUploadError, processUploadedFile, deleteFromCloudinary } from '../middleware/uploadMiddleware.js';
import { asyncHandler, sendSuccessResponse, sendErrorResponse, handleValidationError } from '../middleware/errorMiddleware.js';

const router = express.Router();

// @desc    Upload profile picture
// @route   POST /api/users/profile-picture
// @access  Private
router.post('/profile-picture',
  protect,
  uploadProfile.single('profilePicture'),
  handleUploadError,
  asyncHandler(async (req, res) => {
    try {
      const file = req.file;

      if (!file) {
        return sendErrorResponse(res, 400, 'No profile picture provided');
      }

      const user = await User.findById(req.user._id);

      // Delete old profile picture if exists
      if (user.profilePicture) {
        try {
          // Extract public ID from Cloudinary URL
          const urlParts = user.profilePicture.split('/');
          const publicIdWithExtension = urlParts[urlParts.length - 1];
          const publicId = publicIdWithExtension.split('.')[0];
          await deleteFromCloudinary(`hope-foundation/profiles/${publicId}`);
        } catch (error) {
          console.error('Error deleting old profile picture:', error);
        }
      }

      // Update user profile picture
      user.profilePicture = file.path;
      await user.save();

      sendSuccessResponse(res, 200, 'Profile picture updated successfully', {
        profilePicture: user.profilePicture
      });

    } catch (error) {
      console.error('Profile picture upload error:', error);
      sendErrorResponse(res, 500, 'Error uploading profile picture');
    }
  })
);

// @desc    Get user profile by ID
// @route   GET /api/users/:id
// @access  Public
router.get('/:id', asyncHandler(async (req, res) => {
  try {
    const { id } = req.params;

    const user = await User.findOne({ _id: id, isActive: true })
      .select('-password -emailVerificationToken -passwordResetToken -twoFactorSecret');

    if (!user) {
      return sendErrorResponse(res, 404, 'User not found');
    }

    // Get additional data based on user role
    let additionalData = {};

    if (user.role === 'needy' && user.verificationStatus === 'verified') {
      // Get user's help requests for verified needy users
      const HelpRequest = (await import('../models/HelpRequest.js')).default;
      const helpRequests = await HelpRequest.find({ 
        userId: id, 
        status: 'open' 
      })
        .select('title category amountNeeded amountRaised createdAt')
        .sort({ createdAt: -1 })
        .limit(5);

      additionalData.helpRequests = helpRequests;
    }

    sendSuccessResponse(res, 200, 'User profile retrieved successfully', {
      user: user.getPublicProfile(),
      ...additionalData
    });

  } catch (error) {
    console.error('User profile fetch error:', error);
    sendErrorResponse(res, 500, 'Error fetching user profile');
  }
}));

// @desc    Search users
// @route   GET /api/users/search
// @access  Private
router.get('/search/users', protect, asyncHandler(async (req, res) => {
  try {
    const { q, role, limit = 20 } = req.query;

    if (!q || q.trim().length < 2) {
      return sendErrorResponse(res, 400, 'Search query must be at least 2 characters');
    }

    const query = {
      isActive: true,
      $or: [
        { name: new RegExp(q.trim(), 'i') },
        { email: new RegExp(q.trim(), 'i') }
      ]
    };

    if (role) {
      query.role = role;
    }

    // Only show verified needy users in search
    if (role === 'needy') {
      query.verificationStatus = 'verified';
    }

    const users = await User.find(query)
      .select('name email profilePicture role verificationStatus location createdAt')
      .sort({ name: 1 })
      .limit(parseInt(limit));

    sendSuccessResponse(res, 200, 'Search results retrieved successfully', users);

  } catch (error) {
    console.error('User search error:', error);
    sendErrorResponse(res, 500, 'Error searching users');
  }
}));

// @desc    Get user statistics
// @route   GET /api/users/stats
// @access  Private
router.get('/stats/overview', protect, asyncHandler(async (req, res) => {
  try {
    const userId = req.user._id;
    const userRole = req.user.role;

    let stats = {};

    if (userRole === 'donor') {
      // Get donor statistics
      const Donation = (await import('../models/Donation.js')).default;
      
      const donationStats = await Donation.aggregate([
        { $match: { donorId: userId, status: 'completed' } },
        {
          $group: {
            _id: null,
            totalDonated: { $sum: '$amount' },
            totalDonations: { $sum: 1 },
            averageDonation: { $avg: '$amount' }
          }
        }
      ]);

      const uniqueRecipientsCount = await Donation.distinct('needyId', { 
        donorId: userId, 
        status: 'completed' 
      });

      stats = {
        totalDonated: donationStats[0]?.totalDonated || 0,
        totalDonations: donationStats[0]?.totalDonations || 0,
        averageDonation: donationStats[0]?.averageDonation || 0,
        uniqueRecipients: uniqueRecipientsCount.length
      };

    } else if (userRole === 'needy') {
      // Get needy user statistics
      const HelpRequest = (await import('../models/HelpRequest.js')).default;
      const Donation = (await import('../models/Donation.js')).default;

      const requestStats = await HelpRequest.aggregate([
        { $match: { userId: userId } },
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
            totalNeeded: { $sum: '$amountNeeded' },
            totalRaised: { $sum: '$amountRaised' }
          }
        }
      ]);

      const uniqueDonorsCount = await Donation.distinct('donorId', { 
        needyId: userId, 
        status: 'completed' 
      });

      stats = {
        requests: requestStats.reduce((acc, stat) => {
          acc[stat._id] = {
            count: stat.count,
            totalNeeded: stat.totalNeeded,
            totalRaised: stat.totalRaised
          };
          return acc;
        }, {}),
        uniqueDonors: uniqueDonorsCount.length,
        verificationStatus: req.user.verificationStatus
      };
    }

    sendSuccessResponse(res, 200, 'User statistics retrieved successfully', stats);

  } catch (error) {
    console.error('User statistics error:', error);
    sendErrorResponse(res, 500, 'Error fetching user statistics');
  }
}));

// @desc    Update user preferences
// @route   PUT /api/users/preferences
// @access  Private
router.put('/preferences',
  protect,
  [
    body('emailNotifications')
      .optional()
      .isBoolean()
      .withMessage('Email notifications must be a boolean'),
    body('smsNotifications')
      .optional()
      .isBoolean()
      .withMessage('SMS notifications must be a boolean'),
    body('language')
      .optional()
      .isIn(['en', 'es', 'fr', 'de'])
      .withMessage('Invalid language selection'),
    body('timezone')
      .optional()
      .isString()
      .withMessage('Timezone must be a string')
  ],
  asyncHandler(async (req, res) => {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return sendErrorResponse(res, 400, 'Validation failed', handleValidationError(errors.array()));
    }

    try {
      const updates = req.body;
      const user = await User.findById(req.user._id);

      // Update preferences (you might want to add a preferences field to User model)
      Object.keys(updates).forEach(key => {
        if (updates[key] !== undefined) {
          // For now, we'll store preferences in a generic way
          // In production, you'd want a proper preferences schema
          if (!user.preferences) user.preferences = {};
          user.preferences[key] = updates[key];
        }
      });

      await user.save();

      sendSuccessResponse(res, 200, 'Preferences updated successfully', {
        preferences: user.preferences
      });

    } catch (error) {
      console.error('Preferences update error:', error);
      sendErrorResponse(res, 500, 'Error updating preferences');
    }
  })
);

// @desc    Deactivate user account
// @route   PUT /api/users/deactivate
// @access  Private
router.put('/deactivate', protect, asyncHandler(async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    // Check if user has active help requests or pending donations
    if (user.role === 'needy') {
      const HelpRequest = (await import('../models/HelpRequest.js')).default;
      const activeRequests = await HelpRequest.countDocuments({ 
        userId: user._id, 
        status: 'open' 
      });

      if (activeRequests > 0) {
        return sendErrorResponse(res, 400, 'Cannot deactivate account with active help requests');
      }
    }

    // Deactivate account
    user.isActive = false;
    await user.save();

    sendSuccessResponse(res, 200, 'Account deactivated successfully');

  } catch (error) {
    console.error('Account deactivation error:', error);
    sendErrorResponse(res, 500, 'Error deactivating account');
  }
}));

// @desc    Get user activity log
// @route   GET /api/users/activity
// @access  Private
router.get('/activity', protect, asyncHandler(async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const skip = (page - 1) * limit;

    // This is a simplified activity log
    // In production, you'd have a dedicated Activity model
    let activities = [];

    if (req.user.role === 'donor') {
      const Donation = (await import('../models/Donation.js')).default;
      const donations = await Donation.find({ donorId: req.user._id })
        .populate('needyId', 'name')
        .populate('helpRequestId', 'title')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit));

      activities = donations.map(donation => ({
        type: 'donation',
        action: `Donated $${donation.amount} to ${donation.needyId.name}`,
        details: {
          amount: donation.amount,
          recipient: donation.needyId.name,
          helpRequest: donation.helpRequestId.title,
          status: donation.status
        },
        createdAt: donation.createdAt
      }));

    } else if (req.user.role === 'needy') {
      const HelpRequest = (await import('../models/HelpRequest.js')).default;
      const requests = await HelpRequest.find({ userId: req.user._id })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit));

      activities = requests.map(request => ({
        type: 'help_request',
        action: `Created help request: ${request.title}`,
        details: {
          title: request.title,
          category: request.category,
          amountNeeded: request.amountNeeded,
          amountRaised: request.amountRaised,
          status: request.status
        },
        createdAt: request.createdAt
      }));
    }

    sendSuccessResponse(res, 200, 'Activity log retrieved successfully', {
      activities,
      pagination: {
        current: parseInt(page),
        pages: Math.ceil(activities.length / limit),
        total: activities.length
      }
    });

  } catch (error) {
    console.error('Activity log error:', error);
    sendErrorResponse(res, 500, 'Error fetching activity log');
  }
}));

export default router;