/**
 * Donation Model
 * Represents donations made by donors to needy users
 */

import mongoose from 'mongoose';

const donationSchema = new mongoose.Schema({
  donorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Donor ID is required']
  },
  needyId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Needy user ID is required']
  },
  helpRequestId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'HelpRequest',
    required: [true, 'Help request ID is required']
  },
  amount: {
    type: Number,
    required: [true, 'Donation amount is required'],
    min: [1, 'Donation amount must be at least $1'],
    max: [50000, 'Single donation cannot exceed $50,000']
  },
  currency: {
    type: String,
    default: 'USD',
    enum: ['USD', 'EUR', 'GBP', 'INR']
  },
  message: {
    type: String,
    trim: true,
    maxlength: [500, 'Message cannot exceed 500 characters']
  },
  // Payment information
  paymentMethod: {
    type: String,
    enum: ['stripe', 'razorpay', 'paypal', 'bank_transfer'],
    required: [true, 'Payment method is required']
  },
  paymentId: {
    type: String,
    required: [true, 'Payment ID is required']
  },
  paymentIntentId: String, // Stripe payment intent ID
  paymentStatus: {
    type: String,
    enum: ['pending', 'processing', 'completed', 'failed', 'refunded', 'cancelled'],
    default: 'pending'
  },
  transactionId: String, // External transaction ID from payment gateway
  // Donation status
  status: {
    type: String,
    enum: ['pending', 'completed', 'failed', 'refunded', 'cancelled'],
    default: 'pending'
  },
  // Anonymous donation
  anonymous: {
    type: Boolean,
    default: false
  },
  // Recurring donation settings
  recurring: {
    enabled: {
      type: Boolean,
      default: false
    },
    frequency: {
      type: String,
      enum: ['weekly', 'monthly', 'quarterly', 'yearly']
    },
    nextDonationDate: Date,
    subscriptionId: String // Payment gateway subscription ID
  },
  // Fee information
  fees: {
    platformFee: {
      type: Number,
      default: 0
    },
    paymentGatewayFee: {
      type: Number,
      default: 0
    },
    totalFees: {
      type: Number,
      default: 0
    }
  },
  // Net amount received by the needy user
  netAmount: {
    type: Number,
    required: true
  },
  // Donation metadata
  metadata: {
    userAgent: String,
    ipAddress: String,
    country: String,
    city: String
  },
  // Receipt information
  receipt: {
    receiptNumber: {
      type: String,
      unique: true
    },
    receiptUrl: String, // PDF receipt URL
    emailSent: {
      type: Boolean,
      default: false
    },
    emailSentAt: Date
  },
  // Refund information
  refund: {
    refunded: {
      type: Boolean,
      default: false
    },
    refundAmount: Number,
    refundReason: String,
    refundedAt: Date,
    refundId: String // Payment gateway refund ID
  },
  // Completion and processing dates
  processedAt: Date,
  completedAt: Date,
  failedAt: Date,
  // Admin notes
  adminNotes: String,
  flagged: {
    type: Boolean,
    default: false
  },
  flagReason: String
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for better query performance
donationSchema.index({ donorId: 1, createdAt: -1 });
donationSchema.index({ needyId: 1, createdAt: -1 });
donationSchema.index({ helpRequestId: 1 });
donationSchema.index({ status: 1 });
donationSchema.index({ paymentStatus: 1 });
donationSchema.index({ paymentId: 1 });
donationSchema.index({ 'receipt.receiptNumber': 1 });
donationSchema.index({ createdAt: -1 });

// Virtual for donation age
donationSchema.virtual('ageInDays').get(function() {
  return Math.floor((new Date() - this.createdAt) / (1000 * 60 * 60 * 24));
});

// Virtual for formatted amount
donationSchema.virtual('formattedAmount').get(function() {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: this.currency
  }).format(this.amount);
});

// Pre-save middleware
donationSchema.pre('save', function(next) {
  // Calculate net amount if not set
  if (!this.netAmount) {
    this.netAmount = this.amount - (this.fees.totalFees || 0);
  }
  
  // Generate receipt number if not exists
  if (!this.receipt.receiptNumber && this.status === 'completed') {
    this.receipt.receiptNumber = `RCP-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
  }
  
  // Set completion date
  if (this.status === 'completed' && !this.completedAt) {
    this.completedAt = new Date();
  }
  
  // Set failed date
  if (this.status === 'failed' && !this.failedAt) {
    this.failedAt = new Date();
  }
  
  next();
});

// Post-save middleware to update help request amount
donationSchema.post('save', async function(doc) {
  if (doc.status === 'completed' && doc.isModified('status')) {
    try {
      const HelpRequest = mongoose.model('HelpRequest');
      await HelpRequest.findByIdAndUpdate(
        doc.helpRequestId,
        {
          $inc: { 
            amountRaised: doc.netAmount,
            'stats.donorCount': 1
          }
        }
      );
      
      // Update user statistics
      const User = mongoose.model('User');
      await User.findByIdAndUpdate(
        doc.donorId,
        {
          $inc: { 
            'stats.totalDonations': doc.amount,
            'stats.donationsMade': 1
          }
        }
      );
      
      await User.findByIdAndUpdate(
        doc.needyId,
        {
          $inc: { 
            'stats.totalReceived': doc.netAmount
          }
        }
      );
    } catch (error) {
      console.error('Error updating help request amount:', error);
    }
  }
});

// Method to process refund
donationSchema.methods.processRefund = async function(refundAmount, reason) {
  this.refund = {
    refunded: true,
    refundAmount: refundAmount || this.amount,
    refundReason: reason,
    refundedAt: new Date()
  };
  this.status = 'refunded';
  
  // Update help request amount
  const HelpRequest = mongoose.model('HelpRequest');
  await HelpRequest.findByIdAndUpdate(
    this.helpRequestId,
    {
      $inc: { 
        amountRaised: -this.netAmount,
        'stats.donorCount': -1
      }
    }
  );
  
  return this.save();
};

// Method to mark as completed
donationSchema.methods.markCompleted = function() {
  this.status = 'completed';
  this.paymentStatus = 'completed';
  this.completedAt = new Date();
  return this.save();
};

// Method to mark as failed
donationSchema.methods.markFailed = function(reason) {
  this.status = 'failed';
  this.paymentStatus = 'failed';
  this.failedAt = new Date();
  if (reason) {
    this.adminNotes = reason;
  }
  return this.save();
};

// Static method to find donations by donor
donationSchema.statics.findByDonor = function(donorId, limit = 20) {
  return this.find({ donorId })
    .populate('needyId', 'name profilePicture')
    .populate('helpRequestId', 'title category')
    .sort({ createdAt: -1 })
    .limit(limit);
};

// Static method to find donations received by needy user
donationSchema.statics.findByNeedy = function(needyId, limit = 20) {
  return this.find({ needyId, status: 'completed' })
    .populate('donorId', 'name profilePicture')
    .populate('helpRequestId', 'title category')
    .sort({ createdAt: -1 })
    .limit(limit);
};

// Static method to get donation statistics
donationSchema.statics.getStatistics = async function(timeframe = 'all') {
  let dateFilter = {};
  
  if (timeframe !== 'all') {
    const now = new Date();
    switch (timeframe) {
      case 'today':
        dateFilter = { createdAt: { $gte: new Date(now.setHours(0, 0, 0, 0)) } };
        break;
      case 'week':
        dateFilter = { createdAt: { $gte: new Date(now.setDate(now.getDate() - 7)) } };
        break;
      case 'month':
        dateFilter = { createdAt: { $gte: new Date(now.setMonth(now.getMonth() - 1)) } };
        break;
      case 'year':
        dateFilter = { createdAt: { $gte: new Date(now.setFullYear(now.getFullYear() - 1)) } };
        break;
    }
  }
  
  const stats = await this.aggregate([
    { $match: dateFilter },
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
        totalAmount: { $sum: '$amount' },
        totalNetAmount: { $sum: '$netAmount' },
        totalFees: { $sum: '$fees.totalFees' }
      }
    }
  ]);
  
  const paymentMethodStats = await this.aggregate([
    { $match: { ...dateFilter, status: 'completed' } },
    {
      $group: {
        _id: '$paymentMethod',
        count: { $sum: 1 },
        totalAmount: { $sum: '$amount' }
      }
    }
  ]);
  
  return {
    byStatus: stats.reduce((acc, stat) => {
      acc[stat._id] = {
        count: stat.count,
        totalAmount: stat.totalAmount,
        totalNetAmount: stat.totalNetAmount,
        totalFees: stat.totalFees
      };
      return acc;
    }, {}),
    byPaymentMethod: paymentMethodStats.reduce((acc, stat) => {
      acc[stat._id] = {
        count: stat.count,
        totalAmount: stat.totalAmount
      };
      return acc;
    }, {})
  };
};

// Static method to get top donors
donationSchema.statics.getTopDonors = function(limit = 10, timeframe = 'all') {
  let dateFilter = {};
  
  if (timeframe !== 'all') {
    const now = new Date();
    switch (timeframe) {
      case 'month':
        dateFilter = { createdAt: { $gte: new Date(now.setMonth(now.getMonth() - 1)) } };
        break;
      case 'year':
        dateFilter = { createdAt: { $gte: new Date(now.setFullYear(now.getFullYear() - 1)) } };
        break;
    }
  }
  
  return this.aggregate([
    { $match: { ...dateFilter, status: 'completed' } },
    {
      $group: {
        _id: '$donorId',
        totalDonated: { $sum: '$amount' },
        donationCount: { $sum: 1 }
      }
    },
    { $sort: { totalDonated: -1 } },
    { $limit: limit },
    {
      $lookup: {
        from: 'users',
        localField: '_id',
        foreignField: '_id',
        as: 'donor'
      }
    },
    { $unwind: '$donor' },
    {
      $project: {
        _id: 1,
        totalDonated: 1,
        donationCount: 1,
        'donor.name': 1,
        'donor.profilePicture': 1
      }
    }
  ]);
};

const Donation = mongoose.model('Donation', donationSchema);

export default Donation;