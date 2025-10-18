const mongoose = require('mongoose');

const postSchema = new mongoose.Schema({
  username: String,
  displayName: String,
  text: String,
  imageURL: String,
  likes: { type: Number, default: 0 },
  dislikes: { type: Number, default: 0 },
  likedUsers: [String],
  dislikedUsers: [String],
  replies: [{
    username: String,
    displayName: String,
    text: String,
    imageURL: String,
    createdAt: { type: Date, default: Date.now }
  }],
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Post', postSchema);
