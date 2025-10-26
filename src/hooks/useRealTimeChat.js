/**
 * useRealTimeChat Hook
 * Custom hook for real-time chat functionality
 */

import { useState, useEffect, useCallback } from 'react';
import chatService from '../services/chatService';

/**
 * useRealTimeChat Hook
 * @param {string} userId - Current user ID
 * @returns {Object} Chat state and functions
 */
export const useRealTimeChat = (userId) => {
  const [conversations, setConversations] = useState([]);
  const [activeConversation, setActiveConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [connected, setConnected] = useState(false);

  // Initialize chat connection
  useEffect(() => {
    if (userId) {
      initializeChat();
    }

    return () => {
      chatService.disconnect();
    };
  }, [userId]);

  const initializeChat = async () => {
    try {
      setLoading(true);
      await chatService.initializeChat(userId);
      setConnected(true);
      
      // Load conversations
      const userConversations = await chatService.getConversations(userId);
      setConversations(userConversations);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Subscribe to new messages
  useEffect(() => {
    if (connected) {
      const unsubscribe = chatService.subscribeToMessages((message) => {
        // Add message to appropriate conversation
        setMessages(prev => [...prev, message]);
        
        // Update conversation list with latest message
        setConversations(prev => 
          prev.map(conv => 
            conv.id === message.conversationId 
              ? { ...conv, lastMessage: message, updatedAt: message.timestamp }
              : conv
          )
        );
      });

      return unsubscribe;
    }
  }, [connected]);

  const sendMessage = useCallback(async (recipientId, content) => {
    try {
      const message = await chatService.sendMessage(recipientId, content);
      setMessages(prev => [...prev, message]);
      return message;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  }, []);

  const selectConversation = useCallback((conversation) => {
    setActiveConversation(conversation);
    // Load messages for this conversation
    const conversationMessages = messages.filter(
      msg => msg.conversationId === conversation.id
    );
    setMessages(conversationMessages);
  }, [messages]);

  const markAsRead = useCallback(async (conversationId) => {
    // Implementation will be added when chat service is complete
    console.log('Mark as read:', conversationId);
  }, []);

  return {
    conversations,
    activeConversation,
    messages,
    loading,
    error,
    connected,
    sendMessage,
    selectConversation,
    markAsRead
  };
};

export default useRealTimeChat;