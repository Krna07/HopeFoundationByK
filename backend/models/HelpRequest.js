/**
 * HelpRequest Model
 * Represents requests for help created by needy users
 */

import mongoose from 'mongoose';

const helpRequestSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User ID is required']
  },
  title: {
    type: String,
    required: [true, 'Title is required'],
    trim: true,
    maxlength: [100, 'Title cannot exceed 100 characters']
  },
  description: {
    type: String,
    required: [true, 'Description is required'],
    trim: true,
    maxlength: [2000, 'Description cannot exceed 2000 characters']
  },
  category: {
    type: String,
    required: [true, 'Category is required'],
    enum: ['medical', 'education', 'housing', 'food', 'emergency', 'business', 'other']
  },
  amountNeeded: {
    type: Number,
    required: [true, 'Amount needed is required'],
    min: [1, 'Amount must be at least $1'],
    max: [100000, 'Amount cannot exceed $100,000']
  },
  amountRaised: {
    type: Number,
    default: 0,
    min: [0, 'Amount raised cannot be negative']
  },
  currency: {
    type: String,
    default: 'USD',
    enum: ['USD', 'EUR', 'GBP', 'INR']
  },
  status: {
    type: String,
    enum: ['open', 'funded', 'closed', 'cancelled'],
    default: 'open'
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'urgent'],
    default: 'medium'
  },
  // Supporting documents/images
  attachments: [{
    url: String,
    publicId: String, // Cloudinary public ID
    type: {
      type: String,
      enum: ['image', 'document', 'video']
    },
    description: String,
    uploadedAt: {
      type: Date,
      default: Date.now
    }
  }],
  // Location information
  location: {
    address: String,
    city: String,
    state: String,
    country: String,
    coordinates: {
      latitude: Number,
      longitude: Number
    }
  },
  // Deadline for the request
  deadline: {
    type: Date,
    validate: {
      validator: function(value) {
        return !value || value > new Date();
      },
      message: 'Deadline must be in the future'
    }
  },
  // Request statistics
  stats: {
    viewCount: {
      type: Number,
      default: 0
    },
    shareCount: {
      type: Number,
      default: 0
    },
    donorCount: {
      type: Number,
      default: 0
    },
    commentCount: {
      type: Number,
      default: 0
    }
  },
  // Tags for better searchability
  tags: [{
    type: String,
    trim: true,
    lowercase: true
  }],
  // Featured request (admin can feature important requests)
  featured: {
    type: Boolean,
    default: false
  },
  featuredUntil: Date,
  // Request verification by admin
  adminVerified: {
    type: Boolean,
    default: false
  },
  adminNotes: String,
  // Request updates/progress
  updates: [{
    title: String,
    description: String,
    images: [String], // Cloudinary URLs
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],
  // Completion details
  completedAt: Date,
  completionNotes: String,
  // Moderation
  flagged: {
    type: Boolean,
    default: false
  },
  flagReason: String,
  moderatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  moderatedAt: Date
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for better query performance
helpRequestSchema.index({ userId: 1 });
helpRequestSchema.index({ status: 1 });
helpRequestSchema.index({ category: 1 });
helpRequestSchema.index({ createdAt: -1 });
helpRequestSchema.index({ amountNeeded: 1 });
helpRequestSchema.index({ featured: 1, createdAt: -1 });
helpRequestSchema.index({ 'location.city': 1 });
helpRequestSchema.index({ tags: 1 });

// Text index for search functionality
helpRequestSchema.index({
  title: 'text',
  description: 'text',
  tags: 'text'
});

// Virtual for funding progress percentage
helpRequestSchema.virtual('fundingProgress').get(function() {
  if (this.amountNeeded === 0) return 0;
  return Math.min(Math.round((this.amountRaised / this.amountNeeded) * 100), 100);
});

// Virtual for remaining amount needed
helpRequestSchema.virtual('amountRemaining').get(function() {
  return Math.max(this.amountNeeded - this.amountRaised, 0);
});

// Virtual for request age in days
helpRequestSchema.virtual('ageInDays').get(function() {
  return Math.floor((new Date() - this.createdAt) / (1000 * 60 * 60 * 24));
});

// Virtual for time until deadline
helpRequestSchema.virtual('daysUntilDeadline').get(function() {
  if (!this.deadline) return null;
  return Math.ceil((this.deadline - new Date()) / (1000 * 60 * 60 * 24));
});

// Virtual for donations (populated separately)
helpRequestSchema.virtual('donations', {
  ref: 'Donation',
  localField: '_id',
  foreignField: 'helpRequestId'
});

// Virtual for comments (populated separately)
helpRequestSchema.virtual('comments', {
  ref: 'Comment',
  localField: '_id',
  foreignField: 'helpRequestId'
});

// Pre-save middleware
helpRequestSchema.pre('save', function(next) {
  // Auto-close request if fully funded
  if (this.amountRaised >= this.amountNeeded && this.status === 'open') {
    this.status = 'funded';
    this.completedAt = new Date();
  }
  
  // Update tags based on title and description
  if (this.isModified('title') || this.isModified('description')) {
    const text = `${this.title} ${this.description}`.toLowerCase();
    const words = text.match(/\b\w{3,}\b/g) || [];
    this.tags = [...new Set(words)].slice(0, 10); // Limit to 10 unique tags
  }
  
  next();
});

// Method to increment view count
helpRequestSchema.methods.incrementViewCount = function() {
  this.stats.viewCount += 1;
  return this.save();
};

// Method to add update
helpRequestSchema.methods.addUpdate = function(updateData) {
  this.updates.push(updateData);
  return this.save();
};

// Method to check if user can donate to this request
helpRequestSchema.methods.canReceiveDonation = function() {
  return this.status === 'open' && this.amountRaised < this.amountNeeded;
};

// Static method to find requests by category
helpRequestSchema.statics.findByCategory = function(category, limit = 10) {
  return this.find({ 
    category, 
    status: 'open' 
  })
  .populate('userId', 'name location profilePicture verificationStatus')
  .sort({ createdAt: -1 })
  .limit(limit);
};

// Static method to find featured requests
helpRequestSchema.statics.findFeatured = function(limit = 5) {
  return this.find({
    featured: true,
    status: 'open',
    $or: [
      { featuredUntil: { $exists: false } },
      { featuredUntil: { $gte: new Date() } }
    ]
  })
  .populate('userId', 'name location profilePicture verificationStatus')
  .sort({ createdAt: -1 })
  .limit(limit);
};

// Static method to search requests
helpRequestSchema.statics.searchRequests = function(query, filters = {}) {
  const searchQuery = {
    status: 'open',
    ...filters
  };
  
  if (query) {
    searchQuery.$text = { $search: query };
  }
  
  return this.find(searchQuery)
    .populate('userId', 'name location profilePicture verificationStatus')
    .sort(query ? { score: { $meta: 'textScore' } } : { createdAt: -1 });
};

// Static method to get statistics
helpRequestSchema.statics.getStatistics = async function() {
  const stats = await this.aggregate([
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
        totalAmountNeeded: { $sum: '$amountNeeded' },
        totalAmountRaised: { $sum: '$amountRaised' }
      }
    }
  ]);
  
  const categoryStats = await this.aggregate([
    {
      $group: {
        _id: '$category',
        count: { $sum: 1 },
        totalAmount: { $sum: '$amountNeeded' }
      }
    }
  ]);
  
  return {
    byStatus: stats.reduce((acc, stat) => {
      acc[stat._id] = {
        count: stat.count,
        totalAmountNeeded: stat.totalAmountNeeded,
        totalAmountRaised: stat.totalAmountRaised
      };
      return acc;
    }, {}),
    byCategory: categoryStats.reduce((acc, stat) => {
      acc[stat._id] = {
        count: stat.count,
        totalAmount: stat.totalAmount
      };
      return acc;
    }, {})
  };
};

const HelpRequest = mongoose.model('HelpRequest', helpRequestSchema);

export default HelpRequest;