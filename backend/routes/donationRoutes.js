/**
 * Donation Routes
 * Handles donation processing and management
 */
const express = require('express');
const { body, validationResult, query } = require('express-validator');
const User = require('../models/User');
const HelpRequest = require('../models/HelpRequest');
const Donation = require('../models/Donation');
const { authenticateToken, requireRole, optionalAuth } = require('../middleware/authMiddleware');
const { processPayment, createPaymentIntent } = require('../utils/paymentProcessor');

const router = express.Router();

// @route   POST /api/donations/create-payment-intent
// @desc    Create payment intent for donation
// @access  Private (Donor only)
router.post('/create-payment-intent', [
  authenticateToken,
  requireRole('donor'),
  body('amount')
    .isFloat({ min: 1, max: 10000 })
    .withMessage('Amount must be between $1 and $10,000'),
  body('needyId')
    .isMongoId()
    .withMessage('Invalid needy user ID'),
  body('currency')
    .optional()
    .isIn(['USD', 'EUR', 'GBP', 'INR'])
    .withMessage('Invalid currency')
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

    const { amount, needyId, requestId, currency = 'USD' } = req.body;
    const donorId = req.user._id;

    // Verify needy user exists and is verified
    const needyUser = await User.findById(needyId);
    if (!needyUser || needyUser.role !== 'needy' || needyUser.verificationStatus !== 'verified') {
      return res.status(400).json({
        success: false,
        message: 'Invalid or unverified recipient'
      });
    }

    // If requestId provided, verify it exists and belongs to needy user
    if (requestId) {
      const helpRequest = await HelpRequest.findOne({ _id: requestId, userId: needyId });
      if (!helpRequest || helpRequest.status !== 'active') {
        return res.status(400).json({
          success: false,
          message: 'Invalid or inactive help request'
        });
      }
    }

    // Create payment intent
    const paymentIntent = await createPaymentIntent({
      amount: Math.round(amount * 100), // Convert to cents
      currency: currency.toLowerCase(),
      metadata: {
        donorId: donorId.toString(),
        needyId: needyId.toString(),
        requestId: requestId || '',
        type: 'donation'
      }
    });

    res.json({
      success: true,
      data: {
        clientSecret: paymentIntent.client_secret,
        paymentIntentId: paymentIntent.id,
        amount,
        currency
      }
    });

  } catch (error) {
    console.error('Create payment intent error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create payment intent',
      error: error.message
    });
  }
});

// @route   POST /api/donations/confirm
// @desc    Confirm donation after successful payment
// @access  Private (Donor only)
router.post('/confirm', [
  authenticateToken,
  requireRole('donor'),
  body('paymentIntentId')
    .notEmpty()
    .withMessage('Payment intent ID is required'),
  body('amount')
    .isFloat({ min: 1 })
    .withMessage('Amount must be positive'),
  body('needyId')
    .isMongoId()
    .withMessage('Invalid needy user ID')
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

    const {
      paymentIntentId,
      amount,
      needyId,
      requestId,
      message = '',
      isAnonymous = false,
      category = 'other'
    } = req.body;

    const donorId = req.user._id;

    // Check if donation already exists
    const existingDonation = await Donation.findOne({ paymentId: paymentIntentId });
    if (existingDonation) {
      return res.status(400).json({
        success: false,
        message: 'Donation already processed'
      });
    }

    // Calculate processing fee (2.9% + $0.30 for Stripe)
    const processingFee = Math.round((amount * 0.029 + 0.30) * 100) / 100;

    // Create donation record
    const donation = new Donation({
      donorId,
      needyId,
      requestId: requestId || null,
      amount,
      currency: 'USD',
      message: message.trim(),
      status: 'completed',
      paymentMethod: 'stripe',
      paymentId: paymentIntentId,
      paymentDetails: {
        paymentIntentId,
        transactionId: paymentIntentId
      },
      isAnonymous,
      category,
      processingFee,
      netAmount: amount - processingFee,
      metadata: {
        ipAddress: req.ip,
        userAgent: req.get('User-Agent'),
        source: 'web'
      }
    });

    await donation.save();

    // Update donor stats
    await User.findByIdAndUpdate(donorId, {
      $inc: {
        'donorProfile.totalDonated': amount,
        'donorProfile.donationCount': 1
      }
    });

    // Update needy user stats
    await User.findByIdAndUpdate(needyId, {
      $inc: {
        'needyProfile.totalReceived': amount
      }
    });

    // Update help request if provided
    if (requestId) {
      const helpRequest = await HelpRequest.findById(requestId);
      if (helpRequest) {
        await helpRequest.addDonation(amount);
      }
    }

    // Populate donation for response
    await donation.populate('donorId', 'name profilePicture');
    await donation.populate('needyId', 'name profilePicture location');
    if (requestId) {
      await donation.populate('requestId', 'title category');
    }

    res.json({
      success: true,
      message: 'Donation completed successfully',
      data: donation
    });

  } catch (error) {
    console.error('Confirm donation error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to confirm donation',
      error: error.message
    });
  }
});// @
route   GET /api/donations/recent
// @desc    Get recent donations (public feed)
// @access  Public
router.get('/recent', [
  optionalAuth,
  query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('Limit must be between 1 and 50')
], async (req, res) => {
  try {
    const { limit = 20 } = req.query;

    const recentDonations = await Donation.getRecent(parseInt(limit));

    // Filter anonymous donations
    const filteredDonations = recentDonations.map(donation => {
      if (donation.isAnonymous) {
        return {
          ...donation.toObject(),
          donorId: {
            _id: 'anonymous',
            name: 'Anonymous Donor',
            profilePicture: null
          }
        };
      }
      return donation;
    });

    res.json({
      success: true,
      data: filteredDonations
    });

  } catch (error) {
    console.error('Get recent donations error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch recent donations',
      error: error.message
    });
  }
});

// @route   GET /api/donations/stats
// @desc    Get donation statistics
// @access  Public
router.get('/stats', async (req, res) => {
  try {
    const { timeframe = 30 } = req.query;

    // Get overall stats
    const overallStats = await Donation.getStats();

    // Get stats by category
    const categoryStats = await Donation.getByCategory(parseInt(timeframe));

    // Get top donors (non-anonymous)
    const topDonors = await Donation.getTopDonors(10);

    // Get monthly trend (last 12 months)
    const twelveMonthsAgo = new Date();
    twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 12);

    const monthlyTrend = await Donation.aggregate([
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
        overall: overallStats,
        byCategory: categoryStats,
        topDonors,
        monthlyTrend,
        timeframe: parseInt(timeframe)
      }
    });

  } catch (error) {
    console.error('Get donation stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch donation statistics',
      error: error.message
    });
  }
});

// @route   GET /api/donations/:id
// @desc    Get donation details
// @access  Private (Donor or Needy involved in the donation)
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    const donation = await Donation.findById(id)
      .populate('donorId', 'name profilePicture location')
      .populate('needyId', 'name profilePicture location')
      .populate('requestId', 'title category description');

    if (!donation) {
      return res.status(404).json({
        success: false,
        message: 'Donation not found'
      });
    }

    // Check if user is authorized to view this donation
    const isDonor = donation.donorId._id.toString() === userId.toString();
    const isNeedy = donation.needyId._id.toString() === userId.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isDonor && !isNeedy && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Hide donor info if anonymous and user is not the donor or admin
    if (donation.isAnonymous && !isDonor && !isAdmin) {
      donation.donorId = {
        _id: 'anonymous',
        name: 'Anonymous Donor',
        profilePicture: null,
        location: null
      };
    }

    res.json({
      success: true,
      data: donation
    });

  } catch (error) {
    console.error('Get donation error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch donation',
      error: error.message
    });
  }
});

module.exports = router;