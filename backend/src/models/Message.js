// src/models/Message.js - CONVERTED TO SEQUELIZE (MySQL Compatible)
const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Message = sequelize.define('Message', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  fromUserId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    field: 'from_user_id',
    references: {
      model: 'users',
      key: 'id'
    },
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE'
  },
  toUserId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    field: 'to_user_id',
    references: {
      model: 'users',
      key: 'id'
    },
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE'
  },
  subject: {
    type: DataTypes.STRING(255),
    allowNull: false,
    validate: {
      notEmpty: true,
      len: [1, 255]
    }
  },
  content: {
    type: DataTypes.TEXT,
    allowNull: false,
    validate: {
      notEmpty: true
    }
  },
  category: {
    type: DataTypes.ENUM('work', 'personal', 'social', 'system'),
    defaultValue: 'work',
    allowNull: false
  },
  priority: {
    type: DataTypes.ENUM('low', 'medium', 'high'),
    defaultValue: 'medium',
    allowNull: false
  },
  isRead: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    field: 'is_read'
  },
  readAt: {
    type: DataTypes.DATE,
    allowNull: true,
    field: 'read_at'
  },
  isArchived: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    field: 'is_archived'
  },
  archivedAt: {
    type: DataTypes.DATE,
    allowNull: true,
    field: 'archived_at'
  },
  isDeleted: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    field: 'is_deleted'
  },
  deletedAt: {
    type: DataTypes.DATE,
    allowNull: true,
    field: 'deleted_at'
  },
  attachments: {
    type: DataTypes.JSON,
    defaultValue: [],
    allowNull: true
  },
  parentMessageId: {
    type: DataTypes.INTEGER,
    allowNull: true,
    field: 'parent_message_id',
    references: {
      model: 'messages',
      key: 'id'
    },
    onDelete: 'SET NULL',
    onUpdate: 'CASCADE'
  }
}, {
  tableName: 'messages',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
  indexes: [
    { fields: ['from_user_id', 'created_at'] },
    { fields: ['to_user_id', 'created_at'] },
    { fields: ['to_user_id', 'is_read'] },
    { fields: ['to_user_id', 'is_archived'] },
    { fields: ['category'] },
    { fields: ['priority'] }
  ]
});

// ==================== INSTANCE METHODS ====================

/**
 * Mark message as read
 */
Message.prototype.markAsRead = async function() {
  if (!this.isRead) {
    this.isRead = true;
    this.readAt = new Date();
    await this.save();
  }
  return this;
};

/**
 * Mark message as unread
 */
Message.prototype.markAsUnread = async function() {
  if (this.isRead) {
    this.isRead = false;
    this.readAt = null;
    await this.save();
  }
  return this;
};

/**
 * Archive message
 */
Message.prototype.archive = async function() {
  if (!this.isArchived) {
    this.isArchived = true;
    this.archivedAt = new Date();
    await this.save();
  }
  return this;
};

/**
 * Restore from archive
 */
Message.prototype.restore = async function() {
  if (this.isArchived) {
    this.isArchived = false;
    this.archivedAt = null;
    await this.save();
  }
  return this;
};

/**
 * Soft delete message
 */
Message.prototype.softDelete = async function() {
  if (!this.isDeleted) {
    this.isDeleted = true;
    this.deletedAt = new Date();
    await this.save();
  }
  return this;
};

/**
 * Restore soft deleted message
 */
Message.prototype.restoreFromDelete = async function() {
  if (this.isDeleted) {
    this.isDeleted = false;
    this.deletedAt = null;
    await this.save();
  }
  return this;
};

/**
 * Add attachment
 */
Message.prototype.addAttachment = async function(attachment) {
  const attachments = this.attachments || [];
  attachments.push({
    id: Date.now().toString(),
    filename: attachment.filename,
    path: attachment.path,
    size: attachment.size,
    mimeType: attachment.mimeType,
    uploadedAt: new Date().toISOString()
  });
  this.attachments = attachments;
  await this.save();
  return this;
};

/**
 * Remove attachment
 */
Message.prototype.removeAttachment = async function(attachmentId) {
  if (this.attachments) {
    this.attachments = this.attachments.filter(a => a.id !== attachmentId);
    await this.save();
  }
  return this;
};

// ==================== STATIC METHODS ====================

/**
 * Send a new message
 */
Message.sendMessage = async function(data) {
  const message = await Message.create({
    fromUserId: data.fromUserId,
    toUserId: data.toUserId,
    subject: data.subject,
    content: data.content,
    category: data.category || 'work',
    priority: data.priority || 'medium',
    attachments: data.attachments || [],
    parentMessageId: data.parentMessageId || null
  });
  
  // Get sender info for response
  const User = require('./User');
  const sender = await User.findByPk(data.fromUserId);
  
  const messageData = message.toJSON();
  messageData.from = sender ? { id: sender.id, name: sender.name, email: sender.email } : null;
  
  return messageData;
};

/**
 * Reply to a message
 */
Message.replyToMessage = async function(parentMessageId, replyData) {
  const parentMessage = await Message.findByPk(parentMessageId);
  if (!parentMessage) {
    throw new Error('Parent message not found');
  }
  
  const reply = await Message.sendMessage({
    fromUserId: replyData.fromUserId,
    toUserId: parentMessage.fromUserId,
    subject: `Re: ${parentMessage.subject}`,
    content: replyData.content,
    category: parentMessage.category,
    priority: replyData.priority || parentMessage.priority,
    parentMessageId: parentMessageId
  });
  
  return reply;
};

/**
 * Get unread count for user
 */
Message.getUnreadCount = async function(userId) {
  return await Message.count({
    where: {
      toUserId: userId,
      isRead: false,
      isDeleted: false,
      isArchived: false
    }
  });
};

/**
 * Get inbox messages for user
 */
Message.getInbox = async function(userId, options = {}) {
  const { page = 1, limit = 20, category = null, priority = null } = options;
  const offset = (page - 1) * limit;
  
  const where = {
    toUserId: userId,
    isDeleted: false,
    isArchived: false
  };
  
  if (category && category !== 'all') {
    where.category = category;
  }
  
  if (priority && priority !== 'all') {
    where.priority = priority;
  }
  
  const { count, rows } = await Message.findAndCountAll({
    where,
    order: [['createdAt', 'DESC']],
    limit,
    offset
  });
  
  // Get sender info for each message
  const User = require('./User');
  const messagesWithSender = await Promise.all(rows.map(async (message) => {
    const sender = await User.findByPk(message.fromUserId);
    const msg = message.toJSON();
    msg.from = sender ? { id: sender.id, name: sender.name, email: sender.email } : null;
    return msg;
  }));
  
  return {
    messages: messagesWithSender,
    pagination: {
      total: count,
      page,
      limit,
      pages: Math.ceil(count / limit)
    }
  };
};

/**
 * Get sent messages for user
 */
Message.getSent = async function(userId, options = {}) {
  const { page = 1, limit = 20 } = options;
  const offset = (page - 1) * limit;
  
  const { count, rows } = await Message.findAndCountAll({
    where: {
      fromUserId: userId,
      isDeleted: false
    },
    order: [['createdAt', 'DESC']],
    limit,
    offset
  });
  
  // Get recipient info for each message
  const User = require('./User');
  const messagesWithRecipient = await Promise.all(rows.map(async (message) => {
    const recipient = await User.findByPk(message.toUserId);
    const msg = message.toJSON();
    msg.to = recipient ? { id: recipient.id, name: recipient.name, email: recipient.email } : null;
    return msg;
  }));
  
  return {
    messages: messagesWithRecipient,
    pagination: {
      total: count,
      page,
      limit,
      pages: Math.ceil(count / limit)
    }
  };
};

/**
 * Get archived messages for user
 */
Message.getArchived = async function(userId, options = {}) {
  const { page = 1, limit = 20 } = options;
  const offset = (page - 1) * limit;
  
  const { count, rows } = await Message.findAndCountAll({
    where: {
      toUserId: userId,
      isArchived: true,
      isDeleted: false
    },
    order: [['createdAt', 'DESC']],
    limit,
    offset
  });
  
  return {
    messages: rows,
    pagination: {
      total: count,
      page,
      limit,
      pages: Math.ceil(count / limit)
    }
  };
};

/**
 * Get message by ID (with user verification)
 */
Message.getMessageById = async function(userId, messageId) {
  const message = await Message.findOne({
    where: {
      id: messageId,
      [Op.or]: [
        { toUserId: userId },
        { fromUserId: userId }
      ],
      isDeleted: false
    }
  });
  
  if (!message) return null;
  
  // If recipient is viewing, mark as read
  if (message.toUserId === userId && !message.isRead) {
    await message.markAsRead();
  }
  
  // Get sender and recipient info
  const User = require('./User');
  const sender = await User.findByPk(message.fromUserId);
  const recipient = await User.findByPk(message.toUserId);
  
  const messageData = message.toJSON();
  messageData.from = sender ? { id: sender.id, name: sender.name, email: sender.email } : null;
  messageData.to = recipient ? { id: recipient.id, name: recipient.name, email: recipient.email } : null;
  
  return messageData;
};

/**
 * Get conversation between two users
 */
Message.getConversation = async function(userId1, userId2, options = {}) {
  const { page = 1, limit = 50 } = options;
  const offset = (page - 1) * limit;
  
  const { count, rows } = await Message.findAndCountAll({
    where: {
      [Op.or]: [
        { fromUserId: userId1, toUserId: userId2 },
        { fromUserId: userId2, toUserId: userId1 }
      ],
      isDeleted: false
    },
    order: [['createdAt', 'ASC']],
    limit,
    offset
  });
  
  // Mark messages as read if user is recipient
  for (const message of rows) {
    if (message.toUserId === userId1 && !message.isRead) {
      await message.markAsRead();
    }
  }
  
  const User = require('./User');
  const messagesWithUsers = await Promise.all(rows.map(async (message) => {
    const sender = await User.findByPk(message.fromUserId);
    const msg = message.toJSON();
    msg.from = sender ? { id: sender.id, name: sender.name, email: sender.email } : null;
    return msg;
  }));
  
  return {
    messages: messagesWithUsers,
    pagination: {
      total: count,
      page,
      limit,
      pages: Math.ceil(count / limit)
    }
  };
};

/**
 * Delete message (soft delete)
 */
Message.deleteMessage = async function(userId, messageId) {
  const message = await Message.findOne({
    where: {
      id: messageId,
      [Op.or]: [
        { toUserId: userId },
        { fromUserId: userId }
      ]
    }
  });
  
  if (!message) {
    throw new Error('Message not found');
  }
  
  await message.softDelete();
  return true;
};

/**
 * Delete multiple messages
 */
Message.deleteMultiple = async function(userId, messageIds) {
  const messages = await Message.findAll({
    where: {
      id: { [Op.in]: messageIds },
      [Op.or]: [
        { toUserId: userId },
        { fromUserId: userId }
      ]
    }
  });
  
  for (const message of messages) {
    await message.softDelete();
  }
  
  return messages.length;
};

/**
 * Mark multiple messages as read
 */
Message.markMultipleAsRead = async function(userId, messageIds) {
  const [updatedCount] = await Message.update(
    { isRead: true, readAt: new Date() },
    {
      where: {
        id: { [Op.in]: messageIds },
        toUserId: userId,
        isRead: false
      }
    }
  );
  return updatedCount;
};

/**
 * Archive multiple messages
 */
Message.archiveMultiple = async function(userId, messageIds) {
  const [updatedCount] = await Message.update(
    { isArchived: true, archivedAt: new Date() },
    {
      where: {
        id: { [Op.in]: messageIds },
        toUserId: userId,
        isArchived: false
      }
    }
  );
  return updatedCount;
};

/**
 * Get message statistics for user
 */
Message.getStats = async function(userId) {
  const stats = await Message.findAll({
    where: { toUserId: userId, isDeleted: false },
    attributes: [
      [sequelize.fn('COUNT', sequelize.col('id')), 'total'],
      [sequelize.fn('SUM', sequelize.literal('CASE WHEN is_read = 0 THEN 1 ELSE 0 END')), 'unread'],
      [sequelize.fn('SUM', sequelize.literal('CASE WHEN is_archived = 1 THEN 1 ELSE 0 END')), 'archived'],
      [sequelize.fn('SUM', sequelize.literal('CASE WHEN priority = "high" AND is_read = 0 THEN 1 ELSE 0 END')), 'highPriority'],
      [sequelize.fn('SUM', sequelize.literal('CASE WHEN category = "work" AND is_read = 0 THEN 1 ELSE 0 END')), 'workUnread'],
      [sequelize.fn('SUM', sequelize.literal('CASE WHEN category = "system" AND is_read = 0 THEN 1 ELSE 0 END')), 'systemUnread']
    ],
    raw: true
  });
  
  return {
    total: parseInt(stats[0]?.total || 0),
    unread: parseInt(stats[0]?.unread || 0),
    archived: parseInt(stats[0]?.archived || 0),
    highPriority: parseInt(stats[0]?.highPriority || 0),
    workUnread: parseInt(stats[0]?.workUnread || 0),
    systemUnread: parseInt(stats[0]?.systemUnread || 0)
  };
};

// ==================== HOOKS ====================

// Auto-set timestamps for status changes
Message.addHook('beforeUpdate', (message, options) => {
  if (message.changed('isRead') && message.isRead && !message.readAt) {
    message.readAt = new Date();
  }
  if (message.changed('isArchived') && message.isArchived && !message.archivedAt) {
    message.archivedAt = new Date();
  }
  if (message.changed('isDeleted') && message.isDeleted && !message.deletedAt) {
    message.deletedAt = new Date();
  }
});

// ==================== EXPORT ====================
module.exports = Message;