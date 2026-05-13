const jwt = require('jsonwebtoken');
const { User, Message, Room, Reaction } = require('../models');

const JWT_SECRET = process.env.JWT_SECRET || 'supersecretkey123';

module.exports = (io) => {
  // Middleware to authenticate socket connections
  io.use((socket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) return next(new Error('Authentication error'));
    
    jwt.verify(token, JWT_SECRET, (err, decoded) => {
      if (err) return next(new Error('Authentication error'));
      socket.userId = decoded.id;
      next();
    });
  });

  io.on('connection', async (socket) => {
    console.log(`User connected: ${socket.userId}`);
    socket.join(socket.userId);
    
    // Update user status
    await User.update({ isOnline: true }, { where: { id: socket.userId } });
    io.emit('user_online', { userId: socket.userId });

    socket.on('join_room', async (roomId) => {
      socket.join(roomId);
      console.log(`User ${socket.userId} joined room ${roomId}`);
    });

    socket.on('leave_room', (roomId) => {
      socket.leave(roomId);
    });

    socket.on('send_message', async (data) => {
      const { roomId, content } = data;
      try {
        const room = await Room.findByPk(roomId);
        if (!room) return;
        
        if (room.isPrivate) {
          const members = await room.getUsers();
          const isMember = members.some(u => u.id === socket.userId);
          if (!isMember) return; // Unauthorized
        }

        const message = await Message.create({
          content,
          UserId: socket.userId,
          RoomId: roomId
        });
        
        const messageWithUser = await Message.findByPk(message.id, {
          include: [{ model: User, attributes: ['id', 'username', 'avatar'] }]
        });

        io.to(roomId).emit('receive_message', messageWithUser);

        // Mentions handling
        const mentionRegex = /@(\w+)/g;
        const mentions = content.match(mentionRegex);
        if (mentions) {
          const usernames = mentions.map(m => m.substring(1));
          const mentionedUsers = await User.findAll({ where: { username: usernames } });
          mentionedUsers.forEach(u => {
            // we could emit a specific notification event here if we tracked individual socket IDs
            io.emit('mention', { messageId: message.id, roomId, mentionedUserId: u.id, byUser: messageWithUser.User.username });
          });
        }
      } catch (err) {
        console.error('Error sending message:', err);
      }
    });

    socket.on('edit_message', async (data) => {
      const { messageId, newContent, roomId } = data;
      try {
        const message = await Message.findOne({ where: { id: messageId, UserId: socket.userId } });
        if (message) {
          message.content = newContent;
          message.isEdited = true;
          await message.save();
          io.to(roomId).emit('message_edited', { messageId, newContent, roomId });
        }
      } catch (err) {
        console.error('Error editing message:', err);
      }
    });

    socket.on('delete_message', async (data) => {
      const { messageId, roomId } = data;
      try {
        const message = await Message.findOne({ where: { id: messageId, UserId: socket.userId } });
        if (message) {
          await message.destroy();
          io.to(roomId).emit('message_deleted', { messageId, roomId });
        }
      } catch (err) {
        console.error('Error deleting message:', err);
      }
    });

    socket.on('mark_read', async (data) => {
      const { roomId, messageId } = data;
      try {
        const message = await Message.findByPk(messageId);
        if (message && message.UserId !== socket.userId) {
          message.isRead = true;
          await message.save();
          // emit back to the sender
          io.to(roomId).emit('message_read', { messageId, roomId, readBy: socket.userId });
        }
      } catch (err) {
        console.error('Error marking read:', err);
      }
    });

    socket.on('add_reaction', async (data) => {
      const { messageId, emoji, roomId } = data;
      try {
        const message = await Message.findByPk(messageId);
        if (message) {
          const existing = await Reaction.findOne({ where: { MessageId: messageId, UserId: socket.userId } });
          if (existing) {
            if (existing.emoji === emoji) {
              await existing.destroy();
              io.to(roomId).emit('reaction_removed', { messageId, emoji, userId: socket.userId, roomId });
            } else {
              const oldEmoji = existing.emoji;
              existing.emoji = emoji;
              await existing.save();
              
              io.to(roomId).emit('reaction_removed', { messageId, emoji: oldEmoji, userId: socket.userId, roomId });
              
              const reactionWithUser = await Reaction.findByPk(existing.id, {
                include: [{ model: User, attributes: ['id', 'username'] }]
              });
              io.to(roomId).emit('reaction_added', { messageId, reaction: reactionWithUser, roomId });
            }
          } else {
            const reaction = await Reaction.create({
              emoji,
              MessageId: messageId,
              UserId: socket.userId
            });
            const reactionWithUser = await Reaction.findByPk(reaction.id, {
              include: [{ model: User, attributes: ['id', 'username'] }]
            });
            io.to(roomId).emit('reaction_added', { messageId, reaction: reactionWithUser, roomId });
          }
        }
      } catch (err) {
        console.error('Error adding reaction:', err);
      }
    });

    socket.on('typing_start', (roomId) => {
      socket.to(roomId).emit('typing_start', { userId: socket.userId, roomId });
    });

    socket.on('typing_stop', (roomId) => {
      socket.to(roomId).emit('typing_stop', { userId: socket.userId, roomId });
    });

    socket.on('disconnect', async () => {
      console.log(`User disconnected: ${socket.userId}`);
      await User.update({ isOnline: false, lastSeen: new Date() }, { where: { id: socket.userId } });
      io.emit('user_offline', { userId: socket.userId });
    });
  });
};
