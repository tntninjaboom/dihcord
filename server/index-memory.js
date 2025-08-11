const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const multer = require('multer');
const path = require('path');
require('dotenv').config();

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "http://localhost:3000",
    methods: ["GET", "POST"]
  }
});

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static('uploads'));

// In-memory data storage
let users = [];
let servers = [];
let channels = [];
let messages = [];
let idCounter = 1;

const generateId = () => (idCounter++).toString();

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
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|mp4|webm|pdf|doc|docx/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb('Error: Images, videos, and documents only!');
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

  jwt.verify(token, process.env.JWT_SECRET || 'fallback_secret', (err, user) => {
    if (err) return res.sendStatus(403);
    req.user = user;
    next();
  });
};

// Auth Routes
app.post('/api/register', async (req, res) => {
  try {
    const { username, email, password } = req.body;
    
    const existingUser = users.find(u => u.email === email || u.username === username);
    if (existingUser) {
      return res.status(400).json({ error: 'User already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = {
      _id: generateId(),
      username,
      email,
      password: hashedPassword,
      avatar: '',
      createdAt: new Date()
    };
    
    users.push(user);

    const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET || 'fallback_secret');
    res.json({ token, user: { id: user._id, username, email } });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    const user = users.find(u => u.email === email);
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(400).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET || 'fallback_secret');
    res.json({ token, user: { id: user._id, username: user.username, email } });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Server Routes
app.get('/api/servers', authenticateToken, async (req, res) => {
  try {
    const userServers = servers.filter(s => s.members.includes(req.user.userId));
    const populatedServers = userServers.map(server => {
      const serverChannels = channels.filter(c => server.channels.includes(c._id));
      const owner = users.find(u => u._id === server.owner);
      return {
        ...server,
        channels: serverChannels,
        owner: { username: owner?.username }
      };
    });
    res.json(populatedServers);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/servers', authenticateToken, async (req, res) => {
  try {
    const { name, description } = req.body;
    
    const server = {
      _id: generateId(),
      name,
      description: description || '',
      owner: req.user.userId,
      members: [req.user.userId],
      channels: [],
      createdAt: new Date()
    };
    
    servers.push(server);
    
    // Create default general channel
    const generalChannel = {
      _id: generateId(),
      name: 'general',
      type: 'text',
      server: server._id,
      createdAt: new Date()
    };
    
    channels.push(generalChannel);
    server.channels.push(generalChannel._id);
    
    const owner = users.find(u => u._id === server.owner);
    const populatedServer = {
      ...server,
      channels: [generalChannel],
      owner: { username: owner?.username }
    };
    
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
    
    const server = servers.find(s => s._id === serverId);
    if (!server || !server.members.includes(req.user.userId)) {
      return res.status(403).json({ error: 'Unauthorized' });
    }
    
    const channel = {
      _id: generateId(),
      name,
      type: type || 'text',
      server: serverId,
      createdAt: new Date()
    };
    
    channels.push(channel);
    server.channels.push(channel._id);
    
    res.json(channel);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Message Routes
app.get('/api/channels/:channelId/messages', authenticateToken, async (req, res) => {
  try {
    const channelMessages = messages
      .filter(m => m.channel === req.params.channelId)
      .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
      .slice(-50)
      .map(msg => {
        const author = users.find(u => u._id === msg.author);
        return {
          ...msg,
          author: { username: author?.username, avatar: author?.avatar }
        };
      });
    res.json(channelMessages);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

app.get('/api/direct-messages/:userId', authenticateToken, async (req, res) => {
  try {
    const directMessages = messages
      .filter(m => 
        m.directMessage && 
        ((m.author === req.user.userId && m.recipient === req.params.userId) ||
         (m.author === req.params.userId && m.recipient === req.user.userId))
      )
      .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
      .slice(-50)
      .map(msg => {
        const author = users.find(u => u._id === msg.author);
        return {
          ...msg,
          author: { username: author?.username, avatar: author?.avatar }
        };
      });
    res.json(directMessages);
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
    size: req.file.size
  });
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
  
  socket.on('send-message', async (data) => {
    try {
      const message = {
        _id: generateId(),
        content: data.content,
        author: data.author,
        channel: data.channel,
        directMessage: data.directMessage || false,
        recipient: data.recipient,
        attachments: data.attachments || [],
        createdAt: new Date()
      };
      
      messages.push(message);
      
      const author = users.find(u => u._id === message.author);
      const populatedMessage = {
        ...message,
        author: { username: author?.username, avatar: author?.avatar }
      };
      
      if (data.directMessage) {
        socket.to(data.recipient).emit('new-message', populatedMessage);
      } else {
        io.to(data.channel).emit('new-message', populatedMessage);
      }
    } catch (error) {
      console.error('Message error:', error);
    }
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
  console.log(`Server running on port ${PORT} (In-Memory Mode)`);
});