/**
 * Admin Routes
 * Handles admin functionality including user verification and platform management
 */
const express = require('express');
const { body, validationResult, query } = require('express-validator');
const User = require('../models/User');
const HelpRequest = require('../models/HelpRequest');
const Donation = require('../models/Donation');
const { authenticateToken, requireRole } = require('../middleware/authMiddleware');

const router = express.Router();

// @route   GET /api/admin/dashboard
// @desc    Get admin dashboard statistics
// @access  Private (Admin only)
router.get('/dashboard', [
  authenticateToken,
  requireRole('admin')
], async (req, res) => {
  try {
    // Get user statistics
    const userStats = await User.getStats();

    // Get donation statistics
    const donationStats = await Donation.getStats();

    // Get help request statistics
    const helpRequestStats = await HelpRequest.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    // Get pending verifications count
    const pendingVerifications = await User.countDocuments({
      role: 'needy',
      verificationStatus: 'pending'
    });

    // Get recent activity (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const recentActivity = {
      newUsers: await User.countDocuments({ createdAt: { $gte: thirtyDaysAgo } }),
      newDonations: await Donation.countDocuments({ 
        createdAt: { $gte: thirtyDaysAgo },
        status: 'completed'
      }),
      newHelpRequests: await HelpRequest.countDocuments({ createdAt: { $gte: thirtyDaysAgo } })
    };

    // Get monthly trends (last 12 months)
    const twelveMonthsAgo = new Date();
    twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 12);

    const monthlyTrends = await Donation.aggregate([
      {
        $match: {
          status: 'completed',
          createdAt: { $gte: twelveMonthsAgo }
        }
      },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' }
          },
          totalAmount: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]);

    res.json({
      success: true,
      data: {
        userStats,
        donationStats,
        helpRequestStats: helpRequestStats.reduce((acc, stat) => {
          acc[stat._id] = stat.count;
          return acc;
        }, {}),
        pendingVerifications,
        recentActivity,
        monthlyTrends
      }
    });

  } catch (error) {
    console.error('Admin dashboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch dashboard data',
      error: error.message
    });
  }
});

// @route   GET /api/admin/pending-verifications
// @desc    Get pending user verifications
// @access  Private (Admin only)
router.get('/pending-verifications', [
  authenticateToken,
  requireRole('admin'),
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('Limit must be between 1 and 50')
], async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const skip = (page - 1) * limit;

    const pendingUsers = await User.find({
      role: 'needy',
      verificationStatus: 'pending',
      'verificationDocs.submittedAt': { $exists: true }
    })
    .select('name email phone location verificationDocs profilePicture createdAt')
    .sort({ 'verificationDocs.submittedAt': 1 })
    .skip(skip)
    .limit(parseInt(limit));

    const totalPending = await User.countDocuments({
      role: 'needy',
      verificationStatus: 'pending',
      'verificationDocs.submittedAt': { $exists: true }
    });

    const totalPages = Math.ceil(totalPending / limit);

    res.json({
      success: true,
      data: {
        pendingUsers,
        pagination: {
          currentPage: parseInt(page),
          totalPages,
          totalPending,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1
        }
      }
    });

  } catch (error) {
    console.error('Get pending verifications error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch pending verifications',
      error: error.message
    });
  }
});

// @route   POST /api/admin/verify-user/:userId
// @desc    Approve or reject user verification
// @access  Private (Admin only)
router.post('/verify-user/:userId', [
  authenticateToken,
  requireRole('admin'),
  body('action')
    .isIn(['approve', 'reject'])
    .withMessage('Action must be approve or reject'),
  body('rejectionReason')
    .if(body('action').equals('reject'))
    .notEmpty()
    .withMessage('Rejection reason is required when rejecting')
], async (req, res) => {
  try {
    // Check validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { userId } = req.params;
    const { action, rejectionReason } = req.body;
    const adminId = req.user._id;

    // Find user
    const user = await User.findById(userId);
    if (!user || user.role !== 'needy') {
      return res.status(404).json({
        success: false,
        message: 'Needy user not found'
      });
    }

    if (user.verificationStatus !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'User verification is not pending'
      });
    }

    // Update verification status
    const updateData = {
      verificationStatus: action === 'approve' ? 'verified' : 'rejected',
      'verificationDocs.reviewedAt': new Date(),
      'verificationDocs.reviewedBy': adminId
    };

    if (action === 'reject') {
      updateData['verificationDocs.rejectionReason'] = rejectionReason;
    } else {
      updateData.verified = true;
    }

    await User.findByIdAndUpdate(userId, updateData);

    res.json({
      success: true,
      message: `User verification ${action === 'approve' ? 'approved' : 'rejected'} successfully`
    });

  } catch (error) {
    console.error('Verify user error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to process verification',
      error: error.message
    });
  }
});

// @route   GET /api/admin/users
// @desc    Get all users with filtering
// @access  Private (Admin only)
router.get('/users', [
  authenticateToken,
  requireRole('admin'),
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  query('role').optional().isIn(['donor', 'needy', 'admin']).withMessage('Invalid role'),
  query('verificationStatus').optional().isIn(['pending', 'verified', 'rejected']).withMessage('Invalid verification status')
], async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      role,
      verificationStatus,
      search
    } = req.query;

    let query = {};

    // Apply filters
    if (role) query.role = role;
    if (verificationStatus) query.verificationStatus = verificationStatus;
    if (search) {
      query.$or = [
        { name: new RegExp(search, 'i') },
        { email: new RegExp(search, 'i') }
      ];
    }

    const skip = (page - 1) * limit;

    const users = await User.find(query)
      .select('-password -verificationDocs.idProof -verificationDocs.incomeProof')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const totalUsers = await User.countDocuments(query);
    const totalPages = Math.ceil(totalUsers / limit);

    res.json({
      success: true,
      data: {
        users,
        pagination: {
          currentPage: parseInt(page),
          totalPages,
          totalUsers,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1
        }
      }
    });

  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch users',
      error: error.message
    });
  }
});

module.exports = router;