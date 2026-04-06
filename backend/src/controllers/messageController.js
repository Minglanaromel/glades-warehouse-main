// controllers/messageController.js
const Message = require('../models/Message');
const User = require('../models/User');
const { getIO } = require('../utils/websocket');

// @desc    Get all messages for user
// @route   GET /api/messages
// @access  Private
const getMessages = async (req, res) => {
  try {
    const pageSize = parseInt(req.query.limit) || 50;
    const page = parseInt(req.query.page) || 1;
    
    const filter = {
      to: req.user._id,
      deleted: false
    };

    // Optional filters
    if (req.query.archived === 'true') {
      filter.archived = true;
    } else {
      filter.archived = false;
    }

    if (req.query.category && req.query.category !== 'all') {
      filter.category = req.query.category;
    }

    const count = await Message.countDocuments(filter);
    const messages = await Message.find(filter)
      .populate('from', 'name email avatar')
      .populate('to', 'name email')
      .sort({ createdAt: -1 })
      .limit(pageSize)
      .skip(pageSize * (page - 1));

    // Calculate unread count
    const unreadCount = await Message.countDocuments({
      to: req.user._id,
      read: false,
      deleted: false,
      archived: false
    });

    res.json({
      success: true,
      messages,
      pagination: {
        page,
        limit: pageSize,
        total: count,
        pages: Math.ceil(count / pageSize)
      },
      unreadCount
    });
  } catch (error) {
    console.error('Get messages error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch messages',
      error: error.message 
    });
  }
};

// @desc    Get message by ID
// @route   GET /api/messages/:id
// @access  Private
const getMessageById = async (req, res) => {
  try {
    const message = await Message.findById(req.params.id)
      .populate('from', 'name email avatar')
      .populate('to', 'name email')
      .populate('parentMessageId');
    
    if (!message) {
      return res.status(404).json({ 
        success: false, 
        message: 'Message not found' 
      });
    }

    // Check if user is authorized (sender or recipient)
    if (message.from.toString() !== req.user._id.toString() && 
        message.to.toString() !== req.user._id.toString()) {
      return res.status(403).json({ 
        success: false, 
        message: 'Not authorized to view this message' 
      });
    }

    res.json({
      success: true,
      message
    });
  } catch (error) {
    console.error('Get message by ID error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch message',
      error: error.message 
    });
  }
};

// @desc    Send a message
// @route   POST /api/messages
// @access  Private
const sendMessage = async (req, res) => {
  try {
    const { to, subject, content, category, priority } = req.body;

    // Check if recipient exists
    const recipient = await User.findById(to);
    if (!recipient) {
      return res.status(404).json({ 
        success: false, 
        message: 'Recipient not found' 
      });
    }

    const message = await Message.create({
      from: req.user._id,
      to,
      subject: subject || 'No Subject',
      content,
      category: category || 'work',
      priority: priority || 'medium',
      read: false
    });

    const populatedMessage = await Message.findById(message._id)
      .populate('from', 'name email avatar')
      .populate('to', 'name email');

    // Send real-time notification via WebSocket
    const io = getIO();
    if (io) {
      io.to(`user_${to}`).emit('new_message', {
        type: 'NEW_MESSAGE',
        message: populatedMessage
      });
      
      // Also emit to sender for confirmation
      io.to(`user_${req.user._id}`).emit('message_sent', {
        type: 'MESSAGE_SENT',
        message: populatedMessage
      });
    }

    res.status(201).json({
      success: true,
      message: populatedMessage
    });
  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to send message',
      error: error.message 
    });
  }
};

// @desc    Mark message as read
// @route   PUT /api/messages/:id/read
// @access  Private
const markAsRead = async (req, res) => {
  try {
    const message = await Message.findById(req.params.id);
    
    if (!message) {
      return res.status(404).json({ 
        success: false, 
        message: 'Message not found' 
      });
    }

    // Check if user is the recipient
    if (message.to.toString() !== req.user._id.toString()) {
      return res.status(403).json({ 
        success: false, 
        message: 'Only recipient can mark as read' 
      });
    }

    await message.markAsRead();

    // Notify sender via WebSocket
    const io = getIO();
    if (io) {
      io.to(`user_${message.from}`).emit('message_read', {
        type: 'MESSAGE_READ',
        messageId: message._id,
        userId: req.user._id,
        readAt: message.readAt
      });
    }

    res.json({
      success: true,
      message: 'Message marked as read'
    });
  } catch (error) {
    console.error('Mark as read error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to mark message as read',
      error: error.message 
    });
  }
};

// @desc    Archive message
// @route   PUT /api/messages/:id/archive
// @access  Private
const archiveMessage = async (req, res) => {
  try {
    const message = await Message.findById(req.params.id);
    
    if (!message) {
      return res.status(404).json({ 
        success: false, 
        message: 'Message not found' 
      });
    }

    // Check if user is recipient
    if (message.to.toString() !== req.user._id.toString()) {
      return res.status(403).json({ 
        success: false, 
        message: 'Only recipient can archive messages' 
      });
    }

    await message.archive();

    res.json({
      success: true,
      message: 'Message archived'
    });
  } catch (error) {
    console.error('Archive message error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to archive message',
      error: error.message 
    });
  }
};

// @desc    Delete message (soft delete)
// @route   DELETE /api/messages/:id
// @access  Private
const deleteMessage = async (req, res) => {
  try {
    const message = await Message.findById(req.params.id);
    
    if (!message) {
      return res.status(404).json({ 
        success: false, 
        message: 'Message not found' 
      });
    }

    // Check if user is sender or recipient
    if (message.from.toString() !== req.user._id.toString() && 
        message.to.toString() !== req.user._id.toString()) {
      return res.status(403).json({ 
        success: false, 
        message: 'Not authorized to delete this message' 
      });
    }

    await message.softDelete();

    // Notify other user via WebSocket
    const io = getIO();
    const otherUserId = message.from.toString() === req.user._id.toString() 
      ? message.to 
      : message.from;
    
    if (io) {
      io.to(`user_${otherUserId}`).emit('message_deleted', {
        type: 'MESSAGE_DELETED',
        messageId: message._id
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
};

// @desc    Get conversations (users you've chatted with)
// @route   GET /api/messages/conversations
// @access  Private
const getConversations = async (req, res) => {
  try {
    const conversations = await Message.aggregate([
      {
        $match: {
          $or: [
            { from: req.user._id },
            { to: req.user._id }
          ],
          deleted: false
        }
      },
      {
        $sort: { createdAt: -1 }
      },
      {
        $group: {
          _id: {
            $cond: [
              { $eq: ['$from', req.user._id] },
              '$to',
              '$from'
            ]
          },
          lastMessage: { $first: '$$ROOT' },
          unreadCount: {
            $sum: {
              $cond: [
                { 
                  $and: [
                    { $eq: ['$to', req.user._id] },
                    { $eq: ['$read', false] }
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
          localField: '_id',
          foreignField: '_id',
          as: 'user'
        }
      },
      {
        $unwind: '$user'
      },
      {
        $project: {
          user: { _id: 1, name: 1, email: 1, avatar: 1 },
          lastMessage: 1,
          unreadCount: 1
        }
      },
      {
        $sort: { 'lastMessage.createdAt': -1 }
      }
    ]);

    res.json({
      success: true,
      conversations
    });
  } catch (error) {
    console.error('Get conversations error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch conversations',
      error: error.message 
    });
  }
};

// @desc    Reply to a message
// @route   POST /api/messages/:id/reply
// @access  Private
const replyToMessage = async (req, res) => {
  try {
    const { content } = req.body;
    const originalMessage = await Message.findById(req.params.id);
    
    if (!originalMessage) {
      return res.status(404).json({ 
        success: false, 
        message: 'Original message not found' 
      });
    }

    const reply = await Message.create({
      from: req.user._id,
      to: originalMessage.from,
      subject: `Re: ${originalMessage.subject}`,
      content,
      category: originalMessage.category,
      priority: originalMessage.priority,
      parentMessageId: originalMessage._id
    });

    const populatedReply = await Message.findById(reply._id)
      .populate('from', 'name email avatar')
      .populate('to', 'name email');

    // Send real-time notification
    const io = getIO();
    if (io) {
      io.to(`user_${originalMessage.from}`).emit('new_message', {
        type: 'NEW_MESSAGE',
        message: populatedReply
      });
    }

    res.status(201).json({
      success: true,
      message: populatedReply
    });
  } catch (error) {
    console.error('Reply to message error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to send reply',
      error: error.message 
    });
  }
};

module.exports = {
  getMessages,
  getMessageById,
  sendMessage,
  markAsRead,
  archiveMessage,
  deleteMessage,
  getConversations,
  replyToMessage
};