const express = require('express');
const ChatController = require('../controllers/chatController');

const router = express.Router();
const chatController = new ChatController();

// Chat query endpoint
router.post('/query', async (req, res) => {
  await chatController.handleQuery(req, res);
});

// Get knowledge base statistics
router.get('/stats', async (req, res) => {
  await chatController.getStats(req, res);
});

// Find similar content
router.post('/similar', async (req, res) => {
  await chatController.findSimilar(req, res);
});

// Health check
router.get('/health', async (req, res) => {
  await chatController.healthCheck(req, res);
});

module.exports = router;
