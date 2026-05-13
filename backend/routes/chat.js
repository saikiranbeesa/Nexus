const express = require('express');
const router = express.Router();
const { Room, Message, User, RoomMember, Reaction } = require('../models');
const jwt = require('jsonwebtoken');
const { Op } = require('sequelize');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

if (!fs.existsSync('uploads')) {
  fs.mkdirSync('uploads');
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname));
  }
});
const upload = multer({ storage });

const JWT_SECRET = process.env.JWT_SECRET || 'supersecretkey123';

const authMiddleware = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'No token provided' });
  
  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (err) return res.status(401).json({ error: 'Invalid token' });
    req.userId = decoded.id;
    next();
  });
};

router.get('/rooms', authMiddleware, async (req, res) => {
  try {
    // Get all public rooms AND private rooms where user is a member
    const user = await User.findByPk(req.userId);
    const userRooms = await user.getRooms();
    const userRoomIds = userRooms.map(r => r.id);

    const rooms = await Room.findAll({
      where: {
        [Op.or]: [
          { isPrivate: false },
          { id: { [Op.in]: userRoomIds } }
        ]
      },
      include: [
        {
          model: User,
          attributes: ['id', 'username', 'avatar', 'isOnline']
        }
      ]
    });
    res.json(rooms);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

router.post('/rooms', authMiddleware, async (req, res) => {
  try {
    const { name, description, isPrivate } = req.body;
    const room = await Room.create({ name, description, isPrivate });
    await room.addUser(req.userId, { through: { role: 'admin' } });
    
    // fetch again to include users
    const roomWithUsers = await Room.findByPk(room.id, {
      include: [{ model: User, attributes: ['id', 'username', 'avatar', 'isOnline'] }]
    });
    
    if (!isPrivate) {
      const io = req.app.get('io');
      if (io) {
        io.emit('room_created', roomWithUsers);
      }
    }
    
    res.status(201).json(roomWithUsers);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

router.post('/dm', authMiddleware, async (req, res) => {
  try {
    const { targetUserId } = req.body;
    if (targetUserId === req.userId) return res.status(400).json({ error: "Cannot DM yourself" });

    // Check if DM room already exists between these two users
    // This requires finding a private room where both users are the only members.
    // For simplicity, we create a new one or find existing by matching name convention.
    // Real implementation should query RoomMember table accurately.
    const user1 = req.userId;
    const user2 = targetUserId;
    
    const targetUser = await User.findByPk(user2);
    if (!targetUser) return res.status(404).json({ error: 'User not found' });

    // Simple hack to find DM room: we name it DM:uuid_uuid sorted
    const sortedIds = [user1, user2].sort();
    const dmName = `DM_${sortedIds[0]}_${sortedIds[1]}`;

    let room = await Room.findOne({ where: { name: dmName, isPrivate: true } });
    if (!room) {
      room = await Room.create({ name: dmName, isPrivate: true });
      const u1 = await User.findByPk(user1);
      const u2 = await User.findByPk(user2);
      await room.addUser(u1);
      await room.addUser(u2);
      
      const roomWithUsers = await Room.findByPk(room.id, {
        include: [{ model: User, attributes: ['id', 'username', 'avatar', 'isOnline'] }]
      });

      const io = req.app.get('io');
      if (io) {
        io.to(user1).to(user2).emit('room_created', roomWithUsers);
      }
      return res.json(roomWithUsers);
    } else {
      const roomWithUsers = await Room.findByPk(room.id, {
        include: [{ model: User, attributes: ['id', 'username', 'avatar', 'isOnline'] }]
      });
      return res.json(roomWithUsers);
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

router.get('/users', authMiddleware, async (req, res) => {
  try {
    const users = await User.findAll({
      attributes: ['id', 'username', 'avatar', 'isOnline', 'lastSeen'],
      where: { id: { [Op.ne]: req.userId } }
    });
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

router.get('/rooms/:id/messages', authMiddleware, async (req, res) => {
  try {
    const roomId = req.params.id;
    const room = await Room.findByPk(roomId);
    
    // Pagination parameters
    const limit = parseInt(req.query.limit) || 50;
    const offset = parseInt(req.query.offset) || 0;
    
    if (!room) return res.status(404).json({ error: 'Room not found' });
    
    if (room.isPrivate) {
      const members = await room.getUsers();
      const isMember = members.some(u => u.id === req.userId);
      if (!isMember) {
        return res.status(403).json({ error: 'Unauthorized to view these messages' });
      }
    }

    const messages = await Message.findAll({
      where: { RoomId: roomId },
      include: [
        { model: User, attributes: ['id', 'username', 'avatar'] },
        { model: Reaction, include: [{ model: User, attributes: ['id', 'username'] }] }
      ],
      order: [['createdAt', 'ASC']],
      limit: limit,
      offset: offset
    });
    res.json(messages);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

router.post('/rooms/:id/members', authMiddleware, async (req, res) => {
  try {
    const roomId = req.params.id;
    const { userId } = req.body;

    const room = await Room.findByPk(roomId);
    if (!room) return res.status(404).json({ error: 'Room not found' });

    // Check if current user is admin
    const memberRecord = await RoomMember.findOne({
      where: { RoomId: roomId, UserId: req.userId }
    });

    if (!memberRecord || memberRecord.role !== 'admin') {
      return res.status(403).json({ error: 'Only admins can add members' });
    }

    const userToAdd = await User.findByPk(userId);
    if (!userToAdd) return res.status(404).json({ error: 'User not found' });

    await room.addUser(userToAdd, { through: { role: 'member' } });

    res.json({ message: 'User added successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

router.put('/rooms/:id', authMiddleware, async (req, res) => {
  try {
    const roomId = req.params.id;
    const { name, description } = req.body;

    const room = await Room.findByPk(roomId);
    if (!room) return res.status(404).json({ error: 'Room not found' });

    const memberRecord = await RoomMember.findOne({
      where: { RoomId: roomId, UserId: req.userId }
    });

    if (!memberRecord || memberRecord.role !== 'admin') {
      return res.status(403).json({ error: 'Only admins can modify this room' });
    }

    room.name = name || room.name;
    room.description = description || room.description;
    await room.save();

    const io = req.app.get('io');
    if (io) {
      io.emit('room_updated', room);
    }

    res.json(room);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

router.delete('/rooms/:id', authMiddleware, async (req, res) => {
  try {
    const roomId = req.params.id;

    const room = await Room.findByPk(roomId);
    if (!room) return res.status(404).json({ error: 'Room not found' });

    const memberRecord = await RoomMember.findOne({
      where: { RoomId: roomId, UserId: req.userId }
    });

    if (!memberRecord || memberRecord.role !== 'admin') {
      return res.status(403).json({ error: 'Only admins can delete this room' });
    }

    await room.destroy();

    const io = req.app.get('io');
    if (io) {
      io.emit('room_deleted', roomId);
    }

    res.json({ message: 'Room deleted successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

router.post('/upload', authMiddleware, upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }
  const baseUrl = `${req.protocol}://${req.get('host')}`;
  const fileUrl = `${baseUrl}/uploads/${req.file.filename}`;
  res.json({ url: fileUrl, name: req.file.originalname, type: req.file.mimetype });
});

module.exports = router;
