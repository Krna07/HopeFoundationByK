/**
 * Donor Routes
 * Handles donor-specific functionality
 */
const express = require('express');
const { body, validationResult, query } = require('express-validator');
const User = require('../models/User');
const HelpRequest = require('../models/HelpRequest');
const Donation = require('../models/Donation');
const { authenticateToken, requireRole } = require('../middleware/authMiddleware');

const router = express.Router();

// @route   GET /api/donor/dashboard
// @desc    Get donor dashboard data
// @access  Private (Donor only)
router.get('/dashboard', [
  authenticateToken,
  requireRole('donor')
], async (req, res) => {
  try {
    const donorId = req.user._id;

    // Get donor stats
    const donorStats = await Donation.aggregate([
      { $match: { donorId, status: 'completed' } },
      {
        $group: {
          _id: null,
          totalDonated: { $sum: '$amount' },
          donationCount: { $sum: 1 },
          averageDonation: { $avg: '$amount' }
        }
      }
    ]);

    const stats = donorStats[0] || {
      totalDonated: 0,
      donationCount: 0,
      averageDonation: 0
    };

    // Get recent donations
    const recentDonations = await Donation.find({
      donorId,
      status: 'completed'
    })
    .populate('needyId', 'name profilePicture location')
    .populate('requestId', 'title category')
    .sort({ createdAt: -1 })
    .limit(10);

    // Get donations by category
    const donationsByCategory = await Donation.aggregate([
      { $match: { donorId, status: 'completed' } },
      {
        $group: {
          _id: '$category',
          totalAmount: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      },
      { $sort: { totalAmount: -1 } }
    ]);

    // Get monthly donation trend (last 12 months)
    const twelveMonthsAgo = new Date();
    twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 12);

    const monthlyTrend = await Donation.aggregate([
      {
        $match: {
          donorId,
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

    // Get favorite categories (most donated to)
    const favoriteCategories = donationsByCategory.slice(0, 3);

    // Get impact metrics
    const impactMetrics = await Donation.aggregate([
      { $match: { donorId, status: 'completed' } },
      {
        $lookup: {
          from: 'helprequests',
          localField: 'requestId',
          foreignField: '_id',
          as: 'request'
        }
      },
      { $unwind: { path: '$request', preserveNullAndEmptyArrays: true } },
      {
        $group: {
          _id: null,
          helpedPeople: { $addToSet: '$needyId' },
          completedRequests: {
            $sum: {
              $cond: [
                { $eq: ['$request.status', 'completed'] },
                1,
                0
              ]
            }
          }
        }
      }
    ]);

    const impact = impactMetrics[0] || {
      helpedPeople: [],
      completedRequests: 0
    };

    res.json({
      success: true,
      data: {
        stats: {
          ...stats,
          helpedPeople: impact.helpedPeople.length,
          completedRequests: impact.completedRequests
        },
        recentDonations,
        donationsByCategory,
        monthlyTrend,
        favoriteCategories,
        impactMetrics: {
          peopleHelped: impact.helpedPeople.length,
          requestsCompleted: impact.completedRequests,
          totalDonated: stats.totalDonated,
          donationCount: stats.donationCount
        }
      }
    });

  } catch (error) {
    console.error('Donor dashboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch dashboard data',
      error: error.message
    });
  }
});

// @route   GET /api/donor/donations
// @desc    Get donor's donation history
// @access  Private (Donor only)
router.get('/donations', [
  authenticateToken,
  requireRole('donor'),
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  query('status').optional().isIn(['pending', 'completed', 'failed', 'refunded']).withMessage('Invalid status'),
  query('category').optional().isIn(['medical', 'education', 'housing', 'food', 'emergency', 'business', 'other']).withMessage('Invalid category')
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
      page = 1,
      limit = 20,
      status,
      category,
      startDate,
      endDate
    } = req.query;

    const donorId = req.user._id;
    let query = { donorId };

    // Apply filters
    if (status) query.status = status;
    if (category) query.category = category;
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    const skip = (page - 1) * limit;

    // Get donations
    const donations = await Donation.find(query)
      .populate('needyId', 'name profilePicture location')
      .populate('requestId', 'title category status')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    // Get total count for pagination
    const totalDonations = await Donation.countDocuments(query);
    const totalPages = Math.ceil(totalDonations / limit);

    res.json({
      success: true,
      data: {
        donations,
        pagination: {
          currentPage: parseInt(page),
          totalPages,
          totalDonations,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1
        }
      }
    });

  } catch (error) {
    console.error('Get donations error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch donations',
      error: error.message
    });
  }
});

// @route   GET /api/donor/recommendations
// @desc    Get personalized help request recommendations
// @access  Private (Donor only)
router.get('/recommendations', [
  authenticateToken,
  requireRole('donor'),
  query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('Limit must be between 1 and 50')
], async (req, res) => {
  try {
    const { limit = 10 } = req.query;
    const donorId = req.user._id;

    // Get donor's preferred categories from past donations
    const donorPreferences = await Donation.aggregate([
      { $match: { donorId, status: 'completed' } },
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 },
          totalAmount: { $sum: '$amount' }
        }
      },
      { $sort: { count: -1, totalAmount: -1 } },
      { $limit: 3 }
    ]);

    const preferredCategories = donorPreferences.map(pref => pref._id);

    // Get donor's location for location-based recommendations
    const donor = await User.findById(donorId);
    const donorLocation = donor.location;

    // Build recommendation query
    let recommendationQuery = {
      status: 'active',
      isVerified: true
    };

    // Prioritize preferred categories if available
    if (preferredCategories.length > 0) {
      recommendationQuery.category = { $in: preferredCategories };
    }

    // Get recommendations
    let recommendations = await HelpRequest.find(recommendationQuery)
      .populate('userId', 'name profilePicture location verificationStatus')
      .sort({ 
        isUrgent: -1, 
        isFeatured: -1, 
        createdAt: -1 
      })
      .limit(parseInt(limit));

    // If not enough recommendations from preferred categories, get more general ones
    if (recommendations.length < limit && preferredCategories.length > 0) {
      const additionalQuery = {
        status: 'active',
        isVerified: true,
        category: { $nin: preferredCategories },
        _id: { $nin: recommendations.map(r => r._id) }
      };

      const additionalRecommendations = await HelpRequest.find(additionalQuery)
        .populate('userId', 'name profilePicture location verificationStatus')
        .sort({ 
          isUrgent: -1, 
          isFeatured: -1, 
          createdAt: -1 
        })
        .limit(parseInt(limit) - recommendations.length);

      recommendations = [...recommendations, ...additionalRecommendations];
    }

    // Add recommendation scores
    const scoredRecommendations = recommendations.map(request => {
      let score = 0;
      
      // Category preference score
      if (preferredCategories.includes(request.category)) {
        score += 30;
      }
      
      // Urgency score
      const urgencyScores = { critical: 25, high: 20, medium: 10, low: 5 };
      score += urgencyScores[request.urgencyLevel] || 0;
      
      // Featured score
      if (request.isFeatured) score += 15;
      if (request.isUrgent) score += 20;
      
      // Location proximity score (if donor has location)
      if (donorLocation && request.location?.city) {
        if (request.location.city.toLowerCase().includes(donorLocation.toLowerCase()) ||
            donorLocation.toLowerCase().includes(request.location.city.toLowerCase())) {
          score += 10;
        }
      }
      
      // Funding progress score (prioritize those closer to completion)
      const progress = request.fundingProgress;
      if (progress >= 80) score += 15;
      else if (progress >= 50) score += 10;
      else if (progress >= 25) score += 5;
      
      // Recency score
      const daysSinceCreated = Math.floor((new Date() - request.createdAt) / (1000 * 60 * 60 * 24));
      if (daysSinceCreated <= 7) score += 10;
      else if (daysSinceCreated <= 30) score += 5;

      return {
        ...request.toObject(),
        recommendationScore: score,
        recommendationReasons: getRecommendationReasons(request, preferredCategories, donorLocation)
      };
    });

    // Sort by recommendation score
    scoredRecommendations.sort((a, b) => b.recommendationScore - a.recommendationScore);

    res.json({
      success: true,
      data: {
        recommendations: scoredRecommendations,
        preferredCategories,
        totalRecommendations: scoredRecommendations.length
      }
    });

  } catch (error) {
    console.error('Get recommendations error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch recommendations',
      error: error.message
    });
  }
});

// Helper function to generate recommendation reasons
function getRecommendationReasons(request, preferredCategories, donorLocation) {
  const reasons = [];
  
  if (preferredCategories.includes(request.category)) {
    reasons.push(`Matches your preferred category: ${request.category}`);
  }
  
  if (request.isUrgent) {
    reasons.push('Marked as urgent');
  }
  
  if (request.urgencyLevel === 'critical') {
    reasons.push('Critical urgency level');
  }
  
  if (request.isFeatured) {
    reasons.push('Featured request');
  }
  
  if (donorLocation && request.location?.city && 
      (request.location.city.toLowerCase().includes(donorLocation.toLowerCase()) ||
       donorLocation.toLowerCase().includes(request.location.city.toLowerCase()))) {
    reasons.push('Near your location');
  }
  
  const progress = request.fundingProgress;
  if (progress >= 80) {
    reasons.push('Almost fully funded - help complete it!');
  } else if (progress >= 50) {
    reasons.push('Halfway to goal');
  }
  
  const daysSinceCreated = Math.floor((new Date() - request.createdAt) / (1000 * 60 * 60 * 24));
  if (daysSinceCreated <= 7) {
    reasons.push('Recently posted');
  }
  
  return reasons;
}

// @route   GET /api/donor/impact
// @desc    Get donor's impact metrics
// @access  Private (Donor only)
router.get('/impact', [
  authenticateToken,
  requireRole('donor')
], async (req, res) => {
  try {
    const donorId = req.user._id;

    // Get comprehensive impact data
    const impactData = await Donation.aggregate([
      { $match: { donorId, status: 'completed' } },
      {
        $lookup: {
          from: 'helprequests',
          localField: 'requestId',
          foreignField: '_id',
          as: 'request'
        }
      },
      {
        $lookup: {
          from: 'users',
          localField: 'needyId',
          foreignField: '_id',
          as: 'needyUser'
        }
      },
      { $unwind: { path: '$request', preserveNullAndEmptyArrays: true } },
      { $unwind: '$needyUser' },
      {
        $group: {
          _id: null,
          totalDonated: { $sum: '$amount' },
          donationCount: { $sum: 1 },
          uniquePeopleHelped: { $addToSet: '$needyId' },
          completedRequests: {
            $sum: {
              $cond: [
                { $eq: ['$request.status', 'completed'] },
                1,
                0
              ]
            }
          },
          categoriesSupported: { $addToSet: '$category' },
          citiesReached: { $addToSet: '$needyUser.location' }
        }
      }
    ]);

    const impact = impactData[0] || {
      totalDonated: 0,
      donationCount: 0,
      uniquePeopleHelped: [],
      completedRequests: 0,
      categoriesSupported: [],
      citiesReached: []
    };

    // Get recent success stories (completed requests donor contributed to)
    const successStories = await Donation.find({
      donorId,
      status: 'completed'
    })
    .populate({
      path: 'requestId',
      match: { status: 'completed' },
      populate: {
        path: 'userId',
        select: 'name profilePicture location'
      }
    })
    .populate('needyId', 'name profilePicture location')
    .sort({ createdAt: -1 })
    .limit(5);

    // Filter out donations without completed requests
    const validSuccessStories = successStories.filter(donation => donation.requestId);

    res.json({
      success: true,
      data: {
        summary: {
          totalDonated: impact.totalDonated,
          donationCount: impact.donationCount,
          peopleHelped: impact.uniquePeopleHelped.length,
          requestsCompleted: impact.completedRequests,
          categoriesSupported: impact.categoriesSupported.length,
          citiesReached: impact.citiesReached.filter(city => city).length
        },
        details: {
          categoriesSupported: impact.categoriesSupported,
          citiesReached: impact.citiesReached.filter(city => city)
        },
        successStories: validSuccessStories,
        milestones: generateMilestones(impact)
      }
    });

  } catch (error) {
    console.error('Get impact error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch impact data',
      error: error.message
    });
  }
});

// Helper function to generate milestones
function generateMilestones(impact) {
  const milestones = [];
  const totalDonated = impact.totalDonated;
  const donationCount = impact.donationCount;
  const peopleHelped = impact.uniquePeopleHelped.length;

  // Donation amount milestones
  const amountMilestones = [100, 500, 1000, 5000, 10000, 25000, 50000];
  amountMilestones.forEach(amount => {
    milestones.push({
      type: 'amount',
      target: amount,
      achieved: totalDonated >= amount,
      progress: Math.min((totalDonated / amount) * 100, 100),
      title: `Donated $${amount.toLocaleString()}`,
      description: `Total donations reach $${amount.toLocaleString()}`
    });
  });

  // People helped milestones
  const peopleMilestones = [1, 5, 10, 25, 50, 100];
  peopleMilestones.forEach(count => {
    milestones.push({
      type: 'people',
      target: count,
      achieved: peopleHelped >= count,
      progress: Math.min((peopleHelped / count) * 100, 100),
      title: `Helped ${count} ${count === 1 ? 'person' : 'people'}`,
      description: `Made a difference in ${count} ${count === 1 ? 'life' : 'lives'}`
    });
  });

  // Donation count milestones
  const countMilestones = [1, 5, 10, 25, 50, 100];
  countMilestones.forEach(count => {
    milestones.push({
      type: 'donations',
      target: count,
      achieved: donationCount >= count,
      progress: Math.min((donationCount / count) * 100, 100),
      title: `Made ${count} ${count === 1 ? 'donation' : 'donations'}`,
      description: `Completed ${count} acts of kindness`
    });
  });

  return milestones.filter(m => m.progress > 0).sort((a, b) => b.progress - a.progress);
}

module.exports = router;