const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const multer = require('multer');
const path = require('path');
require('dotenv').config();

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: process.env.NODE_ENV === 'production' 
      ? process.env.CORS_ORIGIN || "https://dihcord.vercel.app"
      : "http://localhost:3000",
    methods: ["GET", "POST"],
    credentials: true
  }
});

app.use(cors({
  origin: process.env.NODE_ENV === 'production' 
    ? process.env.CORS_ORIGIN || "https://dihcord.vercel.app"
    : "http://localhost:3000",
  credentials: true
}));
app.use(express.json());
app.use('/uploads', express.static('uploads'));

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development'
  });
});

// MongoDB connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/dihcord');

// User Schema
const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  avatar: { type: String, default: '' },
  status: { type: String, enum: ['online', 'away', 'busy', 'invisible'], default: 'online' },
  customStatus: { type: String, default: '' },
  lastSeen: { type: Date, default: Date.now },
  createdAt: { type: Date, default: Date.now }
});

// Server Schema
const serverSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: { type: String, default: '' },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  members: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    role: { type: String, enum: ['admin', 'moderator', 'member'], default: 'member' },
    joinedAt: { type: Date, default: Date.now }
  }],
  channels: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Channel' }],
  inviteCode: { type: String, unique: true },
  createdAt: { type: Date, default: Date.now }
});

// Channel Schema
const channelSchema = new mongoose.Schema({
  name: { type: String, required: true },
  type: { type: String, enum: ['text', 'voice'], default: 'text' },
  server: { type: mongoose.Schema.Types.ObjectId, ref: 'Server', required: true },
  createdAt: { type: Date, default: Date.now }
});

// Message Schema
const messageSchema = new mongoose.Schema({
  content: { type: String, required: true },
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  channel: { type: mongoose.Schema.Types.ObjectId, ref: 'Channel' },
  directMessage: { type: Boolean, default: false },
  recipient: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  replyTo: { type: mongoose.Schema.Types.ObjectId, ref: 'Message' },
  attachments: [{
    filename: String,
    originalName: String,
    mimetype: String,
    size: Number,
    url: String
  }],
  reactions: [{
    emoji: String,
    users: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }]
  }],
  edited: { type: Boolean, default: false },
  editedAt: { type: Date },
  createdAt: { type: Date, default: Date.now }
});

// Reaction Schema for detailed reaction tracking
const reactionSchema = new mongoose.Schema({
  messageId: { type: mongoose.Schema.Types.ObjectId, ref: 'Message', required: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  emoji: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
});

// Friend Request Schema
const friendRequestSchema = new mongoose.Schema({
  sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  receiver: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  status: { type: String, enum: ['pending', 'accepted', 'declined'], default: 'pending' },
  createdAt: { type: Date, default: Date.now }
});

// Friendship Schema
const friendshipSchema = new mongoose.Schema({
  user1: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  user2: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  createdAt: { type: Date, default: Date.now }
});

const User = mongoose.model('User', userSchema);
const Server = mongoose.model('Server', serverSchema);
const Channel = mongoose.model('Channel', channelSchema);
const Message = mongoose.model('Message', messageSchema);
const Reaction = mongoose.model('Reaction', reactionSchema);
const FriendRequest = mongoose.model('FriendRequest', friendRequestSchema);
const Friendship = mongoose.model('Friendship', friendshipSchema);

// File upload configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + '-' + Math.round(Math.random() * 1E9) + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB limit for videos
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp|mp4|webm|mov|avi|pdf|doc|docx|txt|zip|rar/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb('Error: Only images, videos, and documents are allowed!');
    }
  }
});

// JWT middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.sendStatus(401);
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) return res.sendStatus(403);
    req.user = user;
    next();
  });
};

// Auth Routes
app.post('/api/register', async (req, res) => {
  try {
    const { username, email, password } = req.body;
    
    const existingUser = await User.findOne({ $or: [{ email }, { username }] });
    if (existingUser) {
      return res.status(400).json({ error: 'User already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = new User({ username, email, password: hashedPassword });
    await user.save();

    const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET);
    res.json({ token, user: { id: user._id, username, email } });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    const user = await User.findOne({ email });
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(400).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET);
    res.json({ token, user: { id: user._id, username: user.username, email } });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Server Routes
app.get('/api/servers', authenticateToken, async (req, res) => {
  try {
    const servers = await Server.find({ 'members.user': req.user.userId })
      .populate('channels')
      .populate('owner', 'username')
      .populate('members.user', 'username avatar status');
    res.json(servers);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/servers', authenticateToken, async (req, res) => {
  try {
    const { name, description } = req.body;
    
    const server = new Server({
      name,
      description,
      owner: req.user.userId,
      members: [{
        user: req.user.userId,
        role: 'admin'
      }]
    });
    
    await server.save();
    
    // Create default general channel
    const generalChannel = new Channel({
      name: 'general',
      server: server._id
    });
    
    await generalChannel.save();
    server.channels.push(generalChannel._id);
    await server.save();
    
    const populatedServer = await Server.findById(server._id)
      .populate('channels')
      .populate('owner', 'username');
    
    res.json(populatedServer);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Channel Routes
app.post('/api/servers/:serverId/channels', authenticateToken, async (req, res) => {
  try {
    const { name, type } = req.body;
    const { serverId } = req.params;
    
    const server = await Server.findById(serverId);
    if (!server || !server.members.some(m => m.user && m.user.toString() === req.user.userId)) {
      return res.status(403).json({ error: 'Unauthorized' });
    }
    
    const channel = new Channel({ name, type, server: serverId });
    await channel.save();
    
    server.channels.push(channel._id);
    await server.save();
    
    res.json(channel);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Message Routes
app.get('/api/channels/:channelId/messages', authenticateToken, async (req, res) => {
  try {
    const messages = await Message.find({ channel: req.params.channelId })
      .populate('author', 'username avatar')
      .sort({ createdAt: -1 })
      .limit(50);
    res.json(messages.reverse());
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

app.get('/api/direct-messages/:userId', authenticateToken, async (req, res) => {
  try {
    const messages = await Message.find({
      directMessage: true,
      $or: [
        { author: req.user.userId, recipient: req.params.userId },
        { author: req.params.userId, recipient: req.user.userId }
      ]
    })
    .populate('author', 'username avatar')
    .sort({ createdAt: -1 })
    .limit(50);
    res.json(messages.reverse());
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// File upload route
app.post('/api/upload', authenticateToken, upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }
  
  res.json({
    filename: req.file.filename,
    originalName: req.file.originalname,
    mimetype: req.file.mimetype,
    size: req.file.size,
    url: `/uploads/${req.file.filename}`
  });
});

// Message reaction routes
app.post('/api/messages/:messageId/reactions', authenticateToken, async (req, res) => {
  try {
    const { emoji } = req.body;
    const { messageId } = req.params;
    
    const message = await Message.findById(messageId);
    if (!message) {
      return res.status(404).json({ error: 'Message not found' });
    }
    
    const existingReaction = message.reactions.find(r => r.emoji === emoji);
    
    if (existingReaction) {
      if (existingReaction.users.includes(req.user.userId)) {
        existingReaction.users.pull(req.user.userId);
        if (existingReaction.users.length === 0) {
          message.reactions.pull(existingReaction);
        }
      } else {
        existingReaction.users.push(req.user.userId);
      }
    } else {
      message.reactions.push({
        emoji,
        users: [req.user.userId]
      });
    }
    
    await message.save();
    
    const populatedMessage = await Message.findById(messageId)
      .populate('author', 'username avatar')
      .populate('reactions.users', 'username');
    
    res.json(populatedMessage);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Message editing route
app.put('/api/messages/:messageId', authenticateToken, async (req, res) => {
  try {
    const { content } = req.body;
    const { messageId } = req.params;
    
    const message = await Message.findById(messageId);
    if (!message) {
      return res.status(404).json({ error: 'Message not found' });
    }
    
    if (message.author.toString() !== req.user.userId) {
      return res.status(403).json({ error: 'Unauthorized' });
    }
    
    message.content = content;
    message.edited = true;
    message.editedAt = new Date();
    await message.save();
    
    const populatedMessage = await Message.findById(messageId)
      .populate('author', 'username avatar');
    
    res.json(populatedMessage);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Message deletion route
app.delete('/api/messages/:messageId', authenticateToken, async (req, res) => {
  try {
    const { messageId } = req.params;
    
    const message = await Message.findById(messageId);
    if (!message) {
      return res.status(404).json({ error: 'Message not found' });
    }
    
    if (message.author.toString() !== req.user.userId) {
      return res.status(403).json({ error: 'Unauthorized' });
    }
    
    await Message.findByIdAndDelete(messageId);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// User status routes
app.put('/api/users/status', authenticateToken, async (req, res) => {
  try {
    const { status, customStatus } = req.body;
    
    const user = await User.findByIdAndUpdate(
      req.user.userId,
      { 
        status, 
        customStatus: customStatus || '',
        lastSeen: new Date()
      },
      { new: true }
    ).select('-password');
    
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Get user profile
app.get('/api/users/:userId', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.params.userId).select('-password');
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Search messages
app.get('/api/search/messages', authenticateToken, async (req, res) => {
  try {
    const { q, channelId } = req.query;
    
    let query = {
      content: { $regex: q, $options: 'i' }
    };
    
    if (channelId) {
      query.channel = channelId;
    }
    
    const messages = await Message.find(query)
      .populate('author', 'username avatar')
      .populate('channel', 'name')
      .sort({ createdAt: -1 })
      .limit(50);
    
    res.json(messages);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Server invite system
app.post('/api/servers/:serverId/invites', authenticateToken, async (req, res) => {
  try {
    const { serverId } = req.params;
    
    const server = await Server.findById(serverId);
    if (!server) {
      return res.status(404).json({ error: 'Server not found' });
    }
    
    const inviteCode = Math.random().toString(36).substring(2, 8).toUpperCase();
    server.inviteCode = inviteCode;
    await server.save();
    
    res.json({ inviteCode });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Join server by invite
app.post('/api/invites/:inviteCode/join', authenticateToken, async (req, res) => {
  try {
    const { inviteCode } = req.params;
    
    const server = await Server.findOne({ inviteCode })
      .populate('channels')
      .populate('owner', 'username');
    
    if (!server) {
      return res.status(404).json({ error: 'Invalid invite code' });
    }
    
    const existingMember = server.members.find(m => 
      m.user && m.user.toString() === req.user.userId
    );
    
    if (!existingMember) {
      server.members.push({
        user: req.user.userId,
        role: 'member'
      });
      await server.save();
    }
    
    res.json(server);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Friend system routes

// Search users by username
app.get('/api/users/search', authenticateToken, async (req, res) => {
  try {
    const { q } = req.query;
    if (!q || q.length < 2) {
      return res.json([]);
    }
    
    const users = await User.find({
      username: { $regex: q, $options: 'i' },
      _id: { $ne: req.user.userId }
    })
    .select('username avatar status')
    .limit(10);
    
    res.json(users);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Send friend request
app.post('/api/friends/request', authenticateToken, async (req, res) => {
  try {
    const { userId } = req.body;
    
    if (userId === req.user.userId) {
      return res.status(400).json({ error: 'Cannot send friend request to yourself' });
    }
    
    const targetUser = await User.findById(userId);
    if (!targetUser) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    // Check if already friends
    const existingFriendship = await Friendship.findOne({
      $or: [
        { user1: req.user.userId, user2: userId },
        { user1: userId, user2: req.user.userId }
      ]
    });
    
    if (existingFriendship) {
      return res.status(400).json({ error: 'Already friends' });
    }
    
    // Check if request already exists
    const existingRequest = await FriendRequest.findOne({
      $or: [
        { sender: req.user.userId, receiver: userId, status: 'pending' },
        { sender: userId, receiver: req.user.userId, status: 'pending' }
      ]
    });
    
    if (existingRequest) {
      return res.status(400).json({ error: 'Friend request already pending' });
    }
    
    const friendRequest = new FriendRequest({
      sender: req.user.userId,
      receiver: userId
    });
    
    await friendRequest.save();
    
    const populatedRequest = await FriendRequest.findById(friendRequest._id)
      .populate('sender', 'username avatar')
      .populate('receiver', 'username avatar');
    
    res.json(populatedRequest);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Accept friend request
app.put('/api/friends/request/:requestId/accept', authenticateToken, async (req, res) => {
  try {
    const { requestId } = req.params;
    
    const friendRequest = await FriendRequest.findById(requestId)
      .populate('sender', 'username avatar')
      .populate('receiver', 'username avatar');
    
    if (!friendRequest || friendRequest.receiver._id.toString() !== req.user.userId) {
      return res.status(404).json({ error: 'Friend request not found' });
    }
    
    if (friendRequest.status !== 'pending') {
      return res.status(400).json({ error: 'Request already processed' });
    }
    
    // Create friendship
    const friendship = new Friendship({
      user1: friendRequest.sender._id,
      user2: friendRequest.receiver._id
    });
    
    await friendship.save();
    
    // Update request status
    friendRequest.status = 'accepted';
    await friendRequest.save();
    
    res.json({ success: true, friendship });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Decline friend request
app.put('/api/friends/request/:requestId/decline', authenticateToken, async (req, res) => {
  try {
    const { requestId } = req.params;
    
    const friendRequest = await FriendRequest.findById(requestId);
    
    if (!friendRequest || friendRequest.receiver.toString() !== req.user.userId) {
      return res.status(404).json({ error: 'Friend request not found' });
    }
    
    friendRequest.status = 'declined';
    await friendRequest.save();
    
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Get friend requests
app.get('/api/friends/requests', authenticateToken, async (req, res) => {
  try {
    const incomingRequests = await FriendRequest.find({
      receiver: req.user.userId,
      status: 'pending'
    }).populate('sender', 'username avatar status');
    
    const outgoingRequests = await FriendRequest.find({
      sender: req.user.userId,
      status: 'pending'
    }).populate('receiver', 'username avatar status');
    
    res.json({
      incoming: incomingRequests,
      outgoing: outgoingRequests
    });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Get friends list
app.get('/api/friends', authenticateToken, async (req, res) => {
  try {
    const friendships = await Friendship.find({
      $or: [
        { user1: req.user.userId },
        { user2: req.user.userId }
      ]
    }).populate('user1 user2', 'username avatar status lastSeen');
    
    const friends = friendships.map(friendship => {
      const friend = friendship.user1._id.toString() === req.user.userId 
        ? friendship.user2 
        : friendship.user1;
      return {
        ...friend.toObject(),
        friendshipId: friendship._id,
        friendsSince: friendship.createdAt
      };
    });
    
    res.json(friends);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Remove friend
app.delete('/api/friends/:friendId', authenticateToken, async (req, res) => {
  try {
    const { friendId } = req.params;
    
    const friendship = await Friendship.findOne({
      $or: [
        { user1: req.user.userId, user2: friendId },
        { user1: friendId, user2: req.user.userId }
      ]
    });
    
    if (!friendship) {
      return res.status(404).json({ error: 'Friendship not found' });
    }
    
    await Friendship.findByIdAndDelete(friendship._id);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Get server members (for checking who's already in a server)
app.get('/api/servers/:serverId/members', authenticateToken, async (req, res) => {
  try {
    const { serverId } = req.params;
    
    const server = await Server.findById(serverId)
      .populate('members.user', 'username avatar status');
    
    if (!server) {
      return res.status(404).json({ error: 'Server not found' });
    }
    
    // Check if user is a member
    const isMember = server.members.some(m => 
      m.user && m.user._id.toString() === req.user.userId
    );
    
    if (!isMember) {
      return res.status(403).json({ error: 'Unauthorized' });
    }
    
    res.json(server.members);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Send server invite to friend
app.post('/api/servers/:serverId/invite-friend', authenticateToken, async (req, res) => {
  try {
    const { serverId } = req.params;
    const { friendId, personalMessage } = req.body;
    
    const server = await Server.findById(serverId)
      .populate('owner', 'username');
    
    if (!server) {
      return res.status(404).json({ error: 'Server not found' });
    }
    
    // Check if user is a member with invite permissions
    const userMember = server.members.find(m => 
      m.user && m.user.toString() === req.user.userId
    );
    
    if (!userMember) {
      return res.status(403).json({ error: 'You are not a member of this server' });
    }
    
    // Check if they're actually friends
    const friendship = await Friendship.findOne({
      $or: [
        { user1: req.user.userId, user2: friendId },
        { user1: friendId, user2: req.user.userId }
      ]
    });
    
    if (!friendship) {
      return res.status(400).json({ error: 'You are not friends with this user' });
    }
    
    // Check if friend is already in server
    const friendInServer = server.members.some(m => 
      m.user && m.user.toString() === friendId
    );
    
    if (friendInServer) {
      return res.status(400).json({ error: 'Friend is already in this server' });
    }
    
    // Generate or get existing invite code
    let inviteCode = server.inviteCode;
    if (!inviteCode) {
      inviteCode = Math.random().toString(36).substring(2, 8).toUpperCase();
      server.inviteCode = inviteCode;
      await server.save();
    }
    
    // Get friend info for notification
    const friend = await User.findById(friendId).select('username');
    const sender = await User.findById(req.user.userId).select('username');
    
    res.json({ 
      success: true, 
      inviteCode,
      message: `Invite sent to ${friend.username}!`
    });
    
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Socket.io connection handling
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);
  
  socket.on('join-channel', (channelId) => {
    socket.join(channelId);
  });
  
  socket.on('leave-channel', (channelId) => {
    socket.leave(channelId);
  });
  
  socket.on('join-user-room', (userId) => {
    socket.join(userId);
  });
  
  socket.on('send-message', async (data) => {
    try {
      const message = new Message(data);
      await message.save();
      
      const populatedMessage = await Message.findById(message._id)
        .populate('author', 'username avatar')
        .populate('replyTo', 'content author');
      
      if (data.directMessage) {
        socket.to(data.recipient).emit('new-message', populatedMessage);
        socket.emit('new-message', populatedMessage);
      } else {
        io.to(data.channel).emit('new-message', populatedMessage);
      }
    } catch (error) {
      console.error('Message error:', error);
    }
  });
  
  socket.on('edit-message', async (data) => {
    try {
      const { messageId, content } = data;
      const message = await Message.findByIdAndUpdate(
        messageId,
        { content, edited: true, editedAt: new Date() },
        { new: true }
      ).populate('author', 'username avatar');
      
      if (message.directMessage) {
        socket.to(message.recipient).emit('message-edited', message);
        socket.emit('message-edited', message);
      } else {
        io.to(message.channel).emit('message-edited', message);
      }
    } catch (error) {
      console.error('Edit message error:', error);
    }
  });
  
  socket.on('delete-message', async (data) => {
    try {
      const { messageId } = data;
      const message = await Message.findById(messageId);
      
      if (message) {
        await Message.findByIdAndDelete(messageId);
        
        if (message.directMessage) {
          socket.to(message.recipient).emit('message-deleted', { messageId });
          socket.emit('message-deleted', { messageId });
        } else {
          io.to(message.channel).emit('message-deleted', { messageId });
        }
      }
    } catch (error) {
      console.error('Delete message error:', error);
    }
  });
  
  socket.on('add-reaction', async (data) => {
    try {
      const { messageId, emoji } = data;
      const message = await Message.findById(messageId);
      
      if (message) {
        const existingReaction = message.reactions.find(r => r.emoji === emoji);
        
        if (existingReaction) {
          if (!existingReaction.users.includes(data.userId)) {
            existingReaction.users.push(data.userId);
          }
        } else {
          message.reactions.push({ emoji, users: [data.userId] });
        }
        
        await message.save();
        
        const populatedMessage = await Message.findById(messageId)
          .populate('reactions.users', 'username');
        
        if (message.directMessage) {
          socket.to(message.recipient).emit('reaction-added', populatedMessage);
          socket.emit('reaction-added', populatedMessage);
        } else {
          io.to(message.channel).emit('reaction-added', populatedMessage);
        }
      }
    } catch (error) {
      console.error('Add reaction error:', error);
    }
  });
  
  socket.on('user-status-change', async (data) => {
    try {
      const { userId, status, customStatus } = data;
      await User.findByIdAndUpdate(userId, { 
        status, 
        customStatus: customStatus || '',
        lastSeen: new Date() 
      });
      
      socket.broadcast.emit('user-status-updated', { userId, status, customStatus });
    } catch (error) {
      console.error('Status change error:', error);
    }
  });
  
  socket.on('server-invite-sent', (data) => {
    socket.to(data.friendId).emit('server-invite-notification', {
      serverName: data.serverName,
      senderName: data.senderName,
      inviteCode: data.inviteCode
    });
  });
  
  socket.on('friend-request-sent', (data) => {
    socket.to(data.receiverId).emit('friend-request-notification', {
      senderId: data.senderId,
      senderName: data.senderName
    });
  });
  
  socket.on('typing', (data) => {
    socket.to(data.channel || data.recipient).emit('user-typing', data);
  });
  
  socket.on('stop-typing', (data) => {
    socket.to(data.channel || data.recipient).emit('user-stop-typing', data);
  });
  
  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});