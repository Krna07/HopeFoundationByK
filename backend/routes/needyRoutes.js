/**
 * Needy Routes
 * Handles needy user functionality including verification and help requests
 */
const express = require('express');
const { body, validationResult, query } = require('express-validator');
const User = require('../models/User');
const HelpRequest = require('../models/HelpRequest');
const Donation = require('../models/Donation');
const { authenticateToken, requireRole, requireVerification } = require('../middleware/authMiddleware');

const router = express.Router();

// @route   POST /api/needy/submit-verification
// @desc    Submit verification documents
// @access  Private (Needy only)
router.post('/submit-verification', [
  authenticateToken,
  requireRole('needy'),
  body('description')
    .trim()
    .isLength({ min: 50, max: 1000 })
    .withMessage('Description must be between 50 and 1000 characters'),
  body('idProof')
    .notEmpty()
    .withMessage('ID proof document is required'),
  body('incomeProof')
    .notEmpty()
    .withMessage('Income proof document is required')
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

    const { description, idProof, incomeProof, videoUrl } = req.body;
    const userId = req.user._id;

    // Check if already submitted
    const user = await User.findById(userId);
    if (user.verificationStatus === 'verified') {
      return res.status(400).json({
        success: false,
        message: 'User is already verified'
      });
    }

    // Update verification documents
    const verificationDocs = {
      description: description.trim(),
      idProof: {
        url: idProof.url,
        publicId: idProof.publicId || idProof.fileId,
        uploadedAt: new Date()
      },
      incomeProof: {
        url: incomeProof.url,
        publicId: incomeProof.publicId || incomeProof.fileId,
        uploadedAt: new Date()
      },
      submittedAt: new Date()
    };

    if (videoUrl) {
      verificationDocs.videoUrl = {
        url: videoUrl.url,
        publicId: videoUrl.publicId || videoUrl.fileId,
        uploadedAt: new Date()
      };
    }

    await User.findByIdAndUpdate(userId, {
      verificationDocs,
      verificationStatus: 'pending'
    });

    res.json({
      success: true,
      message: 'Verification documents submitted successfully. Please wait for admin review.'
    });

  } catch (error) {
    console.error('Submit verification error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to submit verification',
      error: error.message
    });
  }
});//
 @route   GET /api/needy/verification-status
// @desc    Get verification status
// @access  Private (Needy only)
router.get('/verification-status', [
  authenticateToken,
  requireRole('needy')
], async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .populate('verificationDocs.reviewedBy', 'name')
      .select('verificationStatus verificationDocs profileCompletion');

    res.json({
      success: true,
      data: {
        verificationStatus: user.verificationStatus,
        profileCompletion: user.profileCompletion,
        verificationDocs: user.verificationDocs,
        canSubmitRequest: user.verificationStatus === 'verified'
      }
    });

  } catch (error) {
    console.error('Get verification status error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch verification status',
      error: error.message
    });
  }
});

// @route   POST /api/needy/help-request
// @desc    Create new help request
// @access  Private (Verified Needy only)
router.post('/help-request', [
  authenticateToken,
  requireRole('needy'),
  requireVerification,
  body('title')
    .trim()
    .isLength({ min: 10, max: 100 })
    .withMessage('Title must be between 10 and 100 characters'),
  body('description')
    .trim()
    .isLength({ min: 100, max: 2000 })
    .withMessage('Description must be between 100 and 2000 characters'),
  body('category')
    .isIn(['medical', 'education', 'housing', 'food', 'emergency', 'business', 'other'])
    .withMessage('Invalid category'),
  body('amountNeeded')
    .isFloat({ min: 1, max: 50000 })
    .withMessage('Amount needed must be between $1 and $50,000'),
  body('urgencyLevel')
    .optional()
    .isIn(['low', 'medium', 'high', 'critical'])
    .withMessage('Invalid urgency level')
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
      title,
      description,
      category,
      amountNeeded,
      urgencyLevel = 'medium',
      images = [],
      documents = [],
      location,
      deadline,
      tags = []
    } = req.body;

    const userId = req.user._id;

    // Check if user has reached request limit (e.g., 3 active requests)
    const activeRequestsCount = await HelpRequest.countDocuments({
      userId,
      status: { $in: ['active', 'draft'] }
    });

    if (activeRequestsCount >= 3) {
      return res.status(400).json({
        success: false,
        message: 'You can have maximum 3 active help requests at a time'
      });
    }

    // Create help request
    const helpRequest = new HelpRequest({
      userId,
      title: title.trim(),
      description: description.trim(),
      category,
      amountNeeded,
      urgencyLevel,
      images: images.map(img => ({
        url: img.url,
        publicId: img.publicId || img.fileId,
        caption: img.caption || '',
        uploadedAt: new Date()
      })),
      documents: documents.map(doc => ({
        url: doc.url,
        publicId: doc.publicId || doc.fileId,
        filename: doc.filename || doc.fileName,
        type: doc.type || doc.mimetype,
        uploadedAt: new Date()
      })),
      location: location || {},
      deadline: deadline ? new Date(deadline) : null,
      tags: tags.map(tag => tag.toLowerCase().trim()),
      isUrgent: urgencyLevel === 'critical',
      metadata: {
        source: 'web',
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
      }
    });

    await helpRequest.save();

    // Update user's request count
    await User.findByIdAndUpdate(userId, {
      $inc: { 'needyProfile.requestCount': 1 }
    });

    // Populate user info for response
    await helpRequest.populate('userId', 'name profilePicture location');

    res.status(201).json({
      success: true,
      message: 'Help request created successfully',
      data: helpRequest
    });

  } catch (error) {
    console.error('Create help request error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create help request',
      error: error.message
    });
  }
});// @r
oute   GET /api/needy/help-requests
// @desc    Get user's help requests
// @access  Private (Needy only)
router.get('/help-requests', [
  authenticateToken,
  requireRole('needy'),
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('Limit must be between 1 and 50'),
  query('status').optional().isIn(['draft', 'active', 'paused', 'completed', 'cancelled']).withMessage('Invalid status')
], async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      status
    } = req.query;

    const userId = req.user._id;
    let query = { userId };

    if (status) query.status = status;

    const skip = (page - 1) * limit;

    // Get help requests
    const helpRequests = await HelpRequest.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    // Get total count
    const totalRequests = await HelpRequest.countDocuments(query);
    const totalPages = Math.ceil(totalRequests / limit);

    // Get donations for each request
    const requestsWithDonations = await Promise.all(
      helpRequests.map(async (request) => {
        const donations = await Donation.find({
          requestId: request._id,
          status: 'completed'
        })
        .populate('donorId', 'name profilePicture')
        .sort({ createdAt: -1 })
        .limit(5);

        return {
          ...request.toObject(),
          recentDonations: donations
        };
      })
    );

    res.json({
      success: true,
      data: {
        helpRequests: requestsWithDonations,
        pagination: {
          currentPage: parseInt(page),
          totalPages,
          totalRequests,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1
        }
      }
    });

  } catch (error) {
    console.error('Get help requests error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch help requests',
      error: error.message
    });
  }
});

// @route   PUT /api/needy/help-request/:id
// @desc    Update help request
// @access  Private (Needy only)
router.put('/help-request/:id', [
  authenticateToken,
  requireRole('needy'),
  body('title')
    .optional()
    .trim()
    .isLength({ min: 10, max: 100 })
    .withMessage('Title must be between 10 and 100 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ min: 100, max: 2000 })
    .withMessage('Description must be between 100 and 2000 characters'),
  body('status')
    .optional()
    .isIn(['draft', 'active', 'paused', 'completed', 'cancelled'])
    .withMessage('Invalid status')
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

    const { id } = req.params;
    const userId = req.user._id;

    // Find help request
    const helpRequest = await HelpRequest.findOne({ _id: id, userId });
    if (!helpRequest) {
      return res.status(404).json({
        success: false,
        message: 'Help request not found'
      });
    }

    // Check if request can be updated
    if (helpRequest.status === 'completed') {
      return res.status(400).json({
        success: false,
        message: 'Cannot update completed help request'
      });
    }

    const allowedUpdates = ['title', 'description', 'status', 'urgencyLevel', 'deadline', 'tags'];
    const updates = {};

    Object.keys(req.body).forEach(key => {
      if (allowedUpdates.includes(key)) {
        updates[key] = req.body[key];
      }
    });

    // Update help request
    const updatedRequest = await HelpRequest.findByIdAndUpdate(
      id,
      updates,
      { new: true, runValidators: true }
    ).populate('userId', 'name profilePicture location');

    res.json({
      success: true,
      message: 'Help request updated successfully',
      data: updatedRequest
    });

  } catch (error) {
    console.error('Update help request error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update help request',
      error: error.message
    });
  }
});

module.exports = router;