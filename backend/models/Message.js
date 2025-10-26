/**
 * Message Model
 * Handles chat messages between donors and needy users
 */

import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema({
  senderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Sender ID is required']
  },
  receiverId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Receiver ID is required']
  },
  conversationId: {
    type: String,
    required: [true, 'Conversation ID is required'],
    index: true
  },
  content: {
    type: String,
    required: [true, 'Message content is required'],
    trim: true,
    maxlength: [1000, 'Message cannot exceed 1000 characters']
  },
  messageType: {
    type: String,
    enum: ['text', 'image', 'file', 'system'],
    default: 'text'
  },
  // File attachment for non-text messages
  attachment: {
    url: String,
    publicId: String, // Cloudinary public ID
    fileName: String,
    fileSize: Number,
    mimeType: String
  },
  // Message status
  status: {
    type: String,
    enum: ['sent', 'delivered', 'read'],
    default: 'sent'
  },
  // Read receipt
  readAt: Date,
  deliveredAt: Date,
  // Message reactions/emotions
  reactions: [{
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    reaction: {
      type: String,
      enum: ['like', 'love', 'laugh', 'sad', 'angry']
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],
  // Reply to another message
  replyTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Message'
  },
  // Message editing
  edited: {
    type: Boolean,
    default: false
  },
  editedAt: Date,
  originalContent: String,
  // Message deletion
  deleted: {
    type: Boolean,
    default: false
  },
  deletedAt: Date,
  deletedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  // System message data
  systemData: {
    type: {
      type: String,
      enum: ['donation', 'request_update', 'verification', 'welcome']
    },
    data: mongoose.Schema.Types.Mixed
  },
  // Message priority
  priority: {
    type: String,
    enum: ['low', 'normal', 'high'],
    default: 'normal'
  },
  // Moderation
  flagged: {
    type: Boolean,
    default: false
  },
  flagReason: String,
  moderatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for better query performance
messageSchema.index({ conversationId: 1, createdAt: -1 });
messageSchema.index({ senderId: 1, createdAt: -1 });
messageSchema.index({ receiverId: 1, createdAt: -1 });
messageSchema.index({ status: 1 });
messageSchema.index({ createdAt: -1 });

// Virtual for message age
messageSchema.virtual('ageInMinutes').get(function() {
  return Math.floor((new Date() - this.createdAt) / (1000 * 60));
});

// Virtual for formatted timestamp
messageSchema.virtual('formattedTime').get(function() {
  return this.createdAt.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit'
  });
});

// Pre-save middleware
messageSchema.pre('save', function(next) {
  // Set delivered timestamp
  if (this.status === 'delivered' && !this.deliveredAt) {
    this.deliveredAt = new Date();
  }
  
  // Set read timestamp
  if (this.status === 'read' && !this.readAt) {
    this.readAt = new Date();
  }
  
  // Store original content when editing
  if (this.isModified('content') && !this.isNew && !this.originalContent) {
    this.originalContent = this.content;
    this.edited = true;
    this.editedAt = new Date();
  }
  
  next();
});

// Method to mark message as read
messageSchema.methods.markAsRead = function() {
  if (this.status !== 'read') {
    this.status = 'read';
    this.readAt = new Date();
    return this.save();
  }
  return Promise.resolve(this);
};

// Method to mark message as delivered
messageSchema.methods.markAsDelivered = function() {
  if (this.status === 'sent') {
    this.status = 'delivered';
    this.deliveredAt = new Date();
    return this.save();
  }
  return Promise.resolve(this);
};

// Method to add reaction
messageSchema.methods.addReaction = function(userId, reaction) {
  // Remove existing reaction from this user
  this.reactions = this.reactions.filter(r => !r.userId.equals(userId));
  
  // Add new reaction
  this.reactions.push({ userId, reaction });
  return this.save();
};

// Method to remove reaction
messageSchema.methods.removeReaction = function(userId) {
  this.reactions = this.reactions.filter(r => !r.userId.equals(userId));
  return this.save();
};

// Method to soft delete message
messageSchema.methods.softDelete = function(deletedBy) {
  this.deleted = true;
  this.deletedAt = new Date();
  this.deletedBy = deletedBy;
  return this.save();
};

// Static method to create conversation ID
messageSchema.statics.createConversationId = function(userId1, userId2) {
  const ids = [userId1.toString(), userId2.toString()].sort();
  return `${ids[0]}_${ids[1]}`;
};

// Static method to get conversation messages
messageSchema.statics.getConversationMessages = function(conversationId, page = 1, limit = 50) {
  const skip = (page - 1) * limit;
  
  return this.find({ 
    conversationId,
    deleted: false
  })
  .populate('senderId', 'name profilePicture')
  .populate('receiverId', 'name profilePicture')
  .populate('replyTo', 'content senderId')
  .sort({ createdAt: -1 })
  .skip(skip)
  .limit(limit);
};

// Static method to get user conversations
messageSchema.statics.getUserConversations = function(userId) {
  return this.aggregate([
    {
      $match: {
        $or: [
          { senderId: new mongoose.Types.ObjectId(userId) },
          { receiverId: new mongoose.Types.ObjectId(userId) }
        ],
        deleted: false
      }
    },
    {
      $sort: { createdAt: -1 }
    },
    {
      $group: {
        _id: '$conversationId',
        lastMessage: { $first: '$$ROOT' },
        unreadCount: {
          $sum: {
            $cond: [
              {
                $and: [
                  { $ne: ['$senderId', new mongoose.Types.ObjectId(userId)] },
                  { $ne: ['$status', 'read'] }
                ]
              },
              1,
              0
            ]
          }
        }
      }
    },
    {
      $lookup: {
        from: 'users',
        localField: 'lastMessage.senderId',
        foreignField: '_id',
        as: 'sender'
      }
    },
    {
      $lookup: {
        from: 'users',
        localField: 'lastMessage.receiverId',
        foreignField: '_id',
        as: 'receiver'
      }
    },
    {
      $addFields: {
        otherUser: {
          $cond: [
            { $eq: ['$lastMessage.senderId', new mongoose.Types.ObjectId(userId)] },
            { $arrayElemAt: ['$receiver', 0] },
            { $arrayElemAt: ['$sender', 0] }
          ]
        }
      }
    },
    {
      $project: {
        _id: 1,
        conversationId: '$_id',
        lastMessage: {
          content: '$lastMessage.content',
          createdAt: '$lastMessage.createdAt',
          senderId: '$lastMessage.senderId',
          messageType: '$lastMessage.messageType'
        },
        otherUser: {
          _id: '$otherUser._id',
          name: '$otherUser.name',
          profilePicture: '$otherUser.profilePicture',
          role: '$otherUser.role'
        },
        unreadCount: 1
      }
    },
    {
      $sort: { 'lastMessage.createdAt': -1 }
    }
  ]);
};

// Static method to mark conversation as read
messageSchema.statics.markConversationAsRead = function(conversationId, userId) {
  return this.updateMany(
    {
      conversationId,
      receiverId: userId,
      status: { $ne: 'read' }
    },
    {
      $set: {
        status: 'read',
        readAt: new Date()
      }
    }
  );
};

// Static method to get unread message count
messageSchema.statics.getUnreadCount = function(userId) {
  return this.countDocuments({
    receiverId: userId,
    status: { $ne: 'read' },
    deleted: false
  });
};

// Static method to create system message
messageSchema.statics.createSystemMessage = function(senderId, receiverId, type, data) {
  const conversationId = this.createConversationId(senderId, receiverId);
  
  let content = '';
  switch (type) {
    case 'donation':
      content = `Donation of $${data.amount} has been made to your request "${data.requestTitle}"`;
      break;
    case 'request_update':
      content = `Help request "${data.requestTitle}" has been updated`;
      break;
    case 'verification':
      content = `Your verification status has been updated to: ${data.status}`;
      break;
    case 'welcome':
      content = 'Welcome to Hope Foundation! Feel free to reach out if you have any questions.';
      break;
    default:
      content = 'System notification';
  }
  
  return this.create({
    senderId,
    receiverId,
    conversationId,
    content,
    messageType: 'system',
    systemData: { type, data }
  });
};

const Message = mongoose.model('Message', messageSchema);

export default Message;