/**
 * User Model
 * Handles both Donors and Needy users
 */

import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    maxlength: [50, 'Name cannot exceed 50 characters']
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email']
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [8, 'Password must be at least 8 characters'],
    select: false // Don't include password in queries by default
  },
  phone: {
    type: String,
    required: [true, 'Phone number is required'],
    match: [/^\+?[\d\s\-\(\)]{10,}$/, 'Please enter a valid phone number']
  },
  role: {
    type: String,
    enum: ['donor', 'needy', 'admin'],
    required: [true, 'User role is required']
  },
  location: {
    type: String,
    trim: true,
    maxlength: [100, 'Location cannot exceed 100 characters']
  },
  profilePicture: {
    type: String, // Cloudinary URL
    default: null
  },
  verified: {
    type: Boolean,
    default: false
  },
  verificationStatus: {
    type: String,
    enum: ['pending', 'verified', 'rejected'],
    default: function() {
      return this.role === 'needy' ? 'pending' : 'verified';
    }
  },
  // Verification documents for needy users
  verificationDocs: {
    governmentId: {
      url: String,
      publicId: String, // Cloudinary public ID for deletion
      uploadedAt: Date
    },
    incomeProof: {
      url: String,
      publicId: String,
      uploadedAt: Date
    },
    personalVideo: {
      url: String,
      publicId: String,
      uploadedAt: Date
    },
    description: {
      type: String,
      maxlength: [1000, 'Description cannot exceed 1000 characters']
    }
  },
  // Verification review data
  verificationReview: {
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    reviewedAt: Date,
    rejectionReason: String,
    notes: String
  },
  // User statistics
  stats: {
    totalDonations: {
      type: Number,
      default: 0
    },
    totalReceived: {
      type: Number,
      default: 0
    },
    requestsCreated: {
      type: Number,
      default: 0
    },
    donationsMade: {
      type: Number,
      default: 0
    }
  },
  // Account status
  isActive: {
    type: Boolean,
    default: true
  },
  lastLogin: {
    type: Date,
    default: Date.now
  },
  // Email verification
  emailVerified: {
    type: Boolean,
    default: false
  },
  emailVerificationToken: String,
  emailVerificationExpires: Date,
  // Password reset
  passwordResetToken: String,
  passwordResetExpires: Date,
  // Two-factor authentication
  twoFactorEnabled: {
    type: Boolean,
    default: false
  },
  twoFactorSecret: String
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for better query performance
userSchema.index({ email: 1 });
userSchema.index({ role: 1 });
userSchema.index({ verificationStatus: 1 });
userSchema.index({ createdAt: -1 });

// Virtual for user's full profile completion percentage
userSchema.virtual('profileCompletion').get(function() {
  let completed = 0;
  const total = this.role === 'needy' ? 8 : 5;
  
  if (this.name) completed++;
  if (this.email) completed++;
  if (this.phone) completed++;
  if (this.location) completed++;
  if (this.profilePicture) completed++;
  
  if (this.role === 'needy') {
    if (this.verificationDocs?.governmentId?.url) completed++;
    if (this.verificationDocs?.incomeProof?.url) completed++;
    if (this.verificationDocs?.description) completed++;
  }
  
  return Math.round((completed / total) * 100);
});

// Virtual for user's help requests (populated separately)
userSchema.virtual('helpRequests', {
  ref: 'HelpRequest',
  localField: '_id',
  foreignField: 'userId'
});

// Virtual for user's donations made (populated separately)
userSchema.virtual('donationsMadeList', {
  ref: 'Donation',
  localField: '_id',
  foreignField: 'donorId'
});

// Virtual for user's donations received (populated separately)
userSchema.virtual('donationsReceivedList', {
  ref: 'Donation',
  localField: '_id',
  foreignField: 'needyId'
});

// Pre-save middleware to hash password
userSchema.pre('save', async function(next) {
  // Only hash password if it's modified
  if (!this.isModified('password')) {
    return next();
  }
  
  try {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Method to compare password
userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Method to get public profile (without sensitive data)
userSchema.methods.getPublicProfile = function() {
  const userObject = this.toObject();
  delete userObject.password;
  delete userObject.emailVerificationToken;
  delete userObject.emailVerificationExpires;
  delete userObject.passwordResetToken;
  delete userObject.passwordResetExpires;
  delete userObject.twoFactorSecret;
  return userObject;
};

// Method to check if user can create help requests
userSchema.methods.canCreateRequests = function() {
  return this.role === 'needy' && this.verificationStatus === 'verified' && this.isActive;
};

// Method to check if user can make donations
userSchema.methods.canMakeDonations = function() {
  return this.role === 'donor' && this.isActive;
};

// Static method to find verified needy users
userSchema.statics.findVerifiedNeedy = function() {
  return this.find({
    role: 'needy',
    verificationStatus: 'verified',
    isActive: true
  }).select('-password -emailVerificationToken -passwordResetToken');
};

// Static method to get user statistics
userSchema.statics.getStatistics = async function() {
  const stats = await this.aggregate([
    {
      $group: {
        _id: '$role',
        count: { $sum: 1 },
        verified: {
          $sum: {
            $cond: [{ $eq: ['$verificationStatus', 'verified'] }, 1, 0]
          }
        },
        active: {
          $sum: {
            $cond: [{ $eq: ['$isActive', true] }, 1, 0]
          }
        }
      }
    }
  ]);
  
  return stats.reduce((acc, stat) => {
    acc[stat._id] = {
      total: stat.count,
      verified: stat.verified,
      active: stat.active
    };
    return acc;
  }, {});
};

const User = mongoose.model('User', userSchema);

export default User;