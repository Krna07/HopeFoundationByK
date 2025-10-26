/**
 * Socket.io Handler
 * Manages real-time communication between users
 */
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Message = require('../models/Message');

// Store active users
const activeUsers = new Map();

/**
 * Socket authentication middleware
 */
const authenticateSocket = async (socket, next) => {
  try {
    const token = socket.handshake.auth.token;
    
    if (!token) {
      return next(new Error('Authentication error: No token provided'));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
    const user = await User.findById(decoded.id).select('-password');
    
    if (!user || !user.isActive) {
      return next(new Error('Authentication error: Invalid user'));
    }

    socket.userId = user._id.toString();
    socket.user = user;
    next();
  } catch (error) {
    console.error('Socket authentication error:', error);
    next(new Error('Authentication error: Invalid token'));
  }
};

/**
 * Main socket handler
 */
const socketHandler = (io) => {
  // Authentication middleware
  io.use(authenticateSocket);

  io.on('connection', (socket) => {
    console.log(`User connected: ${socket.user.name} (${socket.userId})`);

    // Add user to active users
    activeUsers.set(socket.userId, {
      socketId: socket.id,
      user: socket.user,
      lastSeen: new Date()
    });

    // Broadcast user online status
    socket.broadcast.emit('userOnline', {
      userId: socket.userId,
      user: {
        _id: socket.user._id,
        name: socket.user.name,
        profilePicture: socket.user.profilePicture
      }
    });

    // Join user to their personal room
    socket.join(`user_${socket.userId}`);

    // Handle joining conversation rooms
    socket.on('joinConversation', (data) => {
      const { otherUserId } = data;
      const conversationId = Message.generateConversationId(socket.userId, otherUserId);
      socket.join(conversationId);
      console.log(`User ${socket.userId} joined conversation: ${conversationId}`);
    });

    // Handle leaving conversation rooms
    socket.on('leaveConversation', (data) => {
      const { otherUserId } = data;
      const conversationId = Message.generateConversationId(socket.userId, otherUserId);
      socket.leave(conversationId);
      console.log(`User ${socket.userId} left conversation: ${conversationId}`);
    });

    // Handle sending messages
    socket.on('sendMessage', async (data) => {
      try {
        const { receiverId, text, messageType = 'text', attachments = [] } = data;

        // Validate input
        if (!receiverId || !text.trim()) {
          socket.emit('messageError', { message: 'Invalid message data' });
          return;
        }

        // Check if receiver exists
        const receiver = await User.findById(receiverId);
        if (!receiver) {
          socket.emit('messageError', { message: 'Receiver not found' });
          return;
        }

        // Create message
        const message = new Message({
          senderId: socket.userId,
          receiverId,
          text: text.trim(),
          messageType,
          attachments,
          metadata: {
            ipAddress: socket.handshake.address,
            userAgent: socket.handshake.headers['user-agent'],
            platform: 'web'
          }
        });

        await message.save();

        // Populate sender and receiver info
        await message.populate('senderId', 'name profilePicture');
        await message.populate('receiverId', 'name profilePicture');

        const conversationId = message.conversationId;

        // Send message to conversation room
        io.to(conversationId).emit('newMessage', {
          message,
          conversationId
        });

        // Send notification to receiver if they're online
        const receiverSocket = activeUsers.get(receiverId);
        if (receiverSocket) {
          io.to(`user_${receiverId}`).emit('messageNotification', {
            senderId: socket.userId,
            senderName: socket.user.name,
            senderProfilePicture: socket.user.profilePicture,
            message: text.substring(0, 100),
            conversationId
          });
        }

        // Confirm message sent
        socket.emit('messageSent', {
          tempId: data.tempId,
          message
        });

      } catch (error) {
        console.error('Send message error:', error);
        socket.emit('messageError', { 
          message: 'Failed to send message',
          error: error.message 
        });
      }
    });

    // Handle message read status
    socket.on('markAsRead', async (data) => {
      try {
        const { conversationId } = data;
        
        // Mark messages as read
        await Message.markAsRead(conversationId, socket.userId);

        // Notify other user in conversation
        socket.to(conversationId).emit('messagesRead', {
          conversationId,
          readBy: socket.userId
        });

      } catch (error) {
        console.error('Mark as read error:', error);
      }
    });

    // Handle typing indicators
    socket.on('typing', (data) => {
      const { receiverId, isTyping } = data;
      const conversationId = Message.generateConversationId(socket.userId, receiverId);
      
      socket.to(conversationId).emit('userTyping', {
        userId: socket.userId,
        userName: socket.user.name,
        isTyping,
        conversationId
      });
    });

    // Handle donation notifications
    socket.on('donationMade', (data) => {
      const { needyUserId, donation } = data;
      
      // Send notification to needy user
      io.to(`user_${needyUserId}`).emit('donationReceived', {
        donation,
        donor: socket.user
      });

      // Broadcast to all users (for activity feed)
      socket.broadcast.emit('newDonation', {
        donation,
        donor: socket.user
      });
    });

    // Handle help request updates
    socket.on('helpRequestUpdate', (data) => {
      const { requestId, update } = data;
      
      // Broadcast to all users
      io.emit('helpRequestUpdated', {
        requestId,
        update,
        updatedBy: socket.user
      });
    });

    // Handle user status updates
    socket.on('updateStatus', (data) => {
      const { status } = data;
      
      if (activeUsers.has(socket.userId)) {
        activeUsers.get(socket.userId).status = status;
        
        // Broadcast status update
        socket.broadcast.emit('userStatusUpdate', {
          userId: socket.userId,
          status
        });
      }
    });

    // Handle getting online users
    socket.on('getOnlineUsers', () => {
      const onlineUsers = Array.from(activeUsers.values()).map(userData => ({
        userId: userData.user._id,
        name: userData.user.name,
        profilePicture: userData.user.profilePicture,
        role: userData.user.role,
        lastSeen: userData.lastSeen
      }));

      socket.emit('onlineUsers', onlineUsers);
    });

    // Handle disconnect
    socket.on('disconnect', (reason) => {
      console.log(`User disconnected: ${socket.user.name} (${socket.userId}) - Reason: ${reason}`);
      
      // Remove from active users
      activeUsers.delete(socket.userId);
      
      // Broadcast user offline status
      socket.broadcast.emit('userOffline', {
        userId: socket.userId,
        lastSeen: new Date()
      });
    });

    // Handle connection errors
    socket.on('error', (error) => {
      console.error('Socket error:', error);
    });
  });

  // Periodic cleanup of inactive connections
  setInterval(() => {
    const now = new Date();
    const timeout = 30 * 60 * 1000; // 30 minutes

    for (const [userId, userData] of activeUsers.entries()) {
      if (now - userData.lastSeen > timeout) {
        activeUsers.delete(userId);
        io.emit('userOffline', {
          userId,
          lastSeen: userData.lastSeen
        });
      }
    }
  }, 5 * 60 * 1000); // Check every 5 minutes
};

module.exports = socketHandler;