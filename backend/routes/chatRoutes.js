/**
 * Chat Routes
 * Handles messaging between users
 */
const express = require('express');
const { body, validationResult, query } = require('express-validator');
const Message = require('../models/Message');
const User = require('../models/User');
const { authenticateToken } = require('../middleware/authMiddleware');

const router = express.Router();

// @route   GET /api/chat/conversations
// @desc    Get user's conversations
// @access  Private
router.get('/conversations', [
  authenticateToken,
  query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('Limit must be between 1 and 50')
], async (req, res) => {
  try {
    const { limit = 20 } = req.query;
    const userId = req.user._id;

    const conversations = await Message.getUserConversations(userId, parseInt(limit));

    // Add other participant info for each conversation
    const conversationsWithParticipants = conversations.map(conv => {
      const otherParticipant = conv.sender._id.toString() === userId.toString() 
        ? conv.receiver 
        : conv.sender;

      return {
        conversationId: conv._id,
        otherParticipant,
        lastMessage: {
          _id: conv.lastMessage._id,
          text: conv.lastMessage.text,
          messageType: conv.lastMessage.messageType,
          createdAt: conv.lastMessage.createdAt,
          senderId: conv.lastMessage.senderId,
          isRead: conv.lastMessage.isRead
        },
        unreadCount: conv.unreadCount,
        updatedAt: conv.lastMessage.createdAt
      };
    });

    res.json({
      success: true,
      data: conversationsWithParticipants
    });

  } catch (error) {
    console.error('Get conversations error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch conversations',
      error: error.message
    });
  }
});

// @route   GET /api/chat/messages/:otherUserId
// @desc    Get messages in a conversation
// @access  Private
router.get('/messages/:otherUserId', [
  authenticateToken,
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100')
], async (req, res) => {
  try {
    const { otherUserId } = req.params;
    const { page = 1, limit = 50 } = req.query;
    const userId = req.user._id;

    // Verify other user exists
    const otherUser = await User.findById(otherUserId).select('name profilePicture role');
    if (!otherUser) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Get messages
    const messages = await Message.getConversation(
      userId, 
      otherUserId, 
      parseInt(page), 
      parseInt(limit)
    );

    // Reverse to show oldest first
    messages.reverse();

    // Mark messages as read
    const conversationId = Message.generateConversationId(userId, otherUserId);
    await Message.markAsRead(conversationId, userId);

    res.json({
      success: true,
      data: {
        messages,
        otherUser,
        conversationId,
        pagination: {
          currentPage: parseInt(page),
          limit: parseInt(limit),
          hasMore: messages.length === parseInt(limit)
        }
      }
    });

  } catch (error) {
    console.error('Get messages error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch messages',
      error: error.message
    });
  }
});

// @route   POST /api/chat/send
// @desc    Send a message
// @access  Private
router.post('/send', [
  authenticateToken,
  body('receiverId')
    .isMongoId()
    .withMessage('Invalid receiver ID'),
  body('text')
    .trim()
    .isLength({ min: 1, max: 1000 })
    .withMessage('Message must be between 1 and 1000 characters'),
  body('messageType')
    .optional()
    .isIn(['text', 'image', 'file'])
    .withMessage('Invalid message type')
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
      receiverId,
      text,
      messageType = 'text',
      attachments = [],
      replyTo
    } = req.body;

    const senderId = req.user._id;

    // Verify receiver exists
    const receiver = await User.findById(receiverId);
    if (!receiver) {
      return res.status(404).json({
        success: false,
        message: 'Receiver not found'
      });
    }

    // Create message
    const message = new Message({
      senderId,
      receiverId,
      text: text.trim(),
      messageType,
      attachments,
      replyTo: replyTo || null,
      metadata: {
        ipAddress: req.ip,
        userAgent: req.get('User-Agent'),
        platform: 'web'
      }
    });

    await message.save();

    // Populate sender and receiver info
    await message.populate('senderId', 'name profilePicture');
    await message.populate('receiverId', 'name profilePicture');
    if (replyTo) {
      await message.populate('replyTo', 'text senderId');
    }

    res.status(201).json({
      success: true,
      message: 'Message sent successfully',
      data: message
    });

  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send message',
      error: error.message
    });
  }
});

// @route   PUT /api/chat/message/:id/read
// @desc    Mark message as read
// @access  Private
router.put('/message/:id/read', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    const message = await Message.findOneAndUpdate(
      { 
        _id: id, 
        receiverId: userId,
        isRead: false 
      },
      { 
        isRead: true, 
        readAt: new Date() 
      },
      { new: true }
    );

    if (!message) {
      return res.status(404).json({
        success: false,
        message: 'Message not found or already read'
      });
    }

    res.json({
      success: true,
      message: 'Message marked as read'
    });

  } catch (error) {
    console.error('Mark message as read error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to mark message as read',
      error: error.message
    });
  }
});

// @route   GET /api/chat/unread-count
// @desc    Get unread message count
// @access  Private
router.get('/unread-count', authenticateToken, async (req, res) => {
  try {
    const userId = req.user._id;
    const unreadCount = await Message.getUnreadCount(userId);

    res.json({
      success: true,
      data: { unreadCount }
    });

  } catch (error) {
    console.error('Get unread count error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch unread count',
      error: error.message
    });
  }
});

// @route   DELETE /api/chat/message/:id
// @desc    Delete a message
// @access  Private
router.delete('/message/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    const message = await Message.findOneAndUpdate(
      { 
        _id: id, 
        senderId: userId 
      },
      { 
        isDeleted: true, 
        deletedAt: new Date(),
        deletedBy: userId
      },
      { new: true }
    );

    if (!message) {
      return res.status(404).json({
        success: false,
        message: 'Message not found or unauthorized'
      });
    }

    res.json({
      success: true,
      message: 'Message deleted successfully'
    });

  } catch (error) {
    console.error('Delete message error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete message',
      error: error.message
    });
  }
});

module.exports = router;