const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const http = require('http');
const socketIo = require('socket.io');
const multer = require('multer');
const path = require('path');
const User = require('./models/User');
const Post = require('./models/Post');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, { cors: { origin: '*' } });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads/'),
  filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname))
});
const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!['.png', '.jpg', '.jpeg'].includes(ext)) return cb(new Error('Hanya foto'));
    cb(null, true);
  }
});

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static('uploads'));
app.use(express.static('public'));

// REGISTER
app.post('/auth/register', async (req, res) => {
  const { username, password, displayName } = req.body;
  if (!/\d/.test(username)) return res.json({ success: false, message: 'Username harus ada angka' });
  if (password.length < 8) return res.json({ success: false, message: 'Password minimal 8 karakter' });
  let user = await User.findOne({ username });
  if (user) return res.json({ success: false, message: 'Username sudah ada' });
  user = new User({ username, password, displayName });
  await user.save();
  res.json({ success: true, user });
});

// LOGIN
app.post('/auth/login', async (req, res) => {
  const { username, password } = req.body;
  const user = await User.findOne({ username, password });
  if (!user) return res.json({ success: false, message: 'Username atau password salah' });
  res.json({ success: true, user });
});

// UPDATE PROFILE
app.post('/auth/profile', upload.single('avatar'), async (req, res) => {
  const { username, displayName, bio } = req.body;
  const user = await User.findOne({ username });
  if (!user) return res.json({ success: false, message: 'User tidak ditemukan' });
  if (displayName) user.displayName = displayName;
  if (bio) user.bio = bio;
  if (req.file) user.avatar = '/uploads/' + req.file.filename;
  await user.save();
  res.json({ success: true, user });
});

// CREATE POST
app.post('/post/create', upload.single('image'), async (req, res) => {
  const { username, displayName, text } = req.body;
  if (!req.file) return res.json({ success: false, message: 'Harus upload foto' });
  const post = new Post({
    username,
    displayName,
    text,
    imageURL: '/uploads/' + req.file.filename
  });
  await post.save();
  io.emit('newPost', post);
  res.json({ success: true, post });
});

// LIKE/DISLIKE
app.post('/post/react/:id', async (req, res) => {
  const { username, type } = req.body;
  const post = await Post.findById(req.params.id);
  if (!post) return res.json({ success: false, message: 'Post tidak ditemukan' });
  if (type === 'like') {
    if (post.likedUsers.includes(username)) return res.json({ success: false, message: 'Sudah like' });
    post.likes++; post.likedUsers.push(username);
    post.dislikedUsers = post.dislikedUsers.filter(u => u !== username);
  }
  if (type === 'dislike') {
    if (post.dislikedUsers.includes(username)) return res.json({ success: false, message: 'Sudah dislike' });
    post.dislikes++; post.dislikedUsers.push(username);
    post.likedUsers = post.likedUsers.filter(u => u !== username);
  }
  await post.save();
  io.emit('updateReaction', { postId: req.params.id, likes: post.likes, dislikes: post.dislikes });
  res.json({ success: true });
});

io.on('connection', socket => {
  console.log('Client connected');
  socket.on('disconnect', () => console.log('Client disconnected'));
});

mongoose.connect('mongodb://localhost/social-app', { useNewUrlParser: true, useUnifiedTopology: true })
  .then(() => console.log('MongoDB connected'))
  .catch(err => console.log(err));

server.listen(3000, () => console.log('Server running on port 3000'));
