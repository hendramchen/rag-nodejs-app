const RAGService = require('../services/ragService');

/**
 * Chat controller for handling RAG queries
 */
class ChatController {
  constructor() {
    this.ragService = new RAGService();
    this.initialized = false;
  }

  /**
   * Initialize the RAG service
   */
  async initialize() {
    if (!this.initialized) {
      await this.ragService.initialize();
      this.initialized = true;
    }
  }

  /**
   * Handle chat query
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  async handleQuery(req, res) {
    try {
      await this.initialize();

      const { query, options = {} } = req.body;

      if (!query || typeof query !== 'string') {
        return res.status(400).json({
          error: 'Query is required and must be a string'
        });
      }

      console.log(`\n=== NEW QUERY ===`);
      console.log(`Query: ${query}`);
      console.log(`Options:`, options);

      const startTime = Date.now();
      const response = await this.ragService.query(query, options);
      const processingTime = Date.now() - startTime;

      console.log(`Processing time: ${processingTime}ms`);
      console.log(`=== END QUERY ===\n`);

      res.json({
        success: true,
        data: {
          ...response,
          processingTime: processingTime,
          timestamp: new Date().toISOString()
        }
      });
    } catch (error) {
      console.error('Error handling query:', error);
      res.status(500).json({
        success: false,
        error: 'Internal server error',
        message: error.message
      });
    }
  }

  /**
   * Get knowledge base statistics
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  async getStats(req, res) {
    try {
      await this.initialize();

      const { namespace = '' } = req.query;
      const stats = await this.ragService.getKnowledgeBaseStats(namespace);

      res.json({
        success: true,
        data: stats
      });
    } catch (error) {
      console.error('Error getting stats:', error);
      res.status(500).json({
        success: false,
        error: 'Internal server error',
        message: error.message
      });
    }
  }

  /**
   * Find similar content
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  async findSimilar(req, res) {
    try {
      await this.initialize();

      const { text, topK = 5, namespace = '' } = req.body;

      if (!text || typeof text !== 'string') {
        return res.status(400).json({
          error: 'Text is required and must be a string'
        });
      }

      const results = await this.ragService.findSimilar(text, topK, namespace);

      res.json({
        success: true,
        data: results
      });
    } catch (error) {
      console.error('Error finding similar content:', error);
      res.status(500).json({
        success: false,
        error: 'Internal server error',
        message: error.message
      });
    }
  }

  /**
   * Health check endpoint
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  async healthCheck(req, res) {
    try {
      const isInitialized = this.initialized;
      
      res.json({
        success: true,
        data: {
          status: 'healthy',
          initialized: isInitialized,
          timestamp: new Date().toISOString()
        }
      });
    } catch (error) {
      console.error('Error in health check:', error);
      res.status(500).json({
        success: false,
        error: 'Health check failed',
        message: error.message
      });
    }
  }
}

module.exports = ChatController;
