const { Pinecone } = require('@pinecone-database/pinecone');
const config = require('../config/env');

/**
 * Pinecone service for vector database operations
 */
class PineconeService {
  constructor() {
    this.client = null;
    this.index = null;
    this.indexName = config.pinecone.indexName;
  }

  /**
   * Initialize Pinecone client and index
   */
  async initialize() {
    try {
      console.log('Initializing Pinecone client...');
      
      this.client = new Pinecone({
        apiKey: config.pinecone.apiKey,
      });

      // Get the index
      this.index = this.client.index(this.indexName);
      
      console.log(`Connected to Pinecone index: ${this.indexName}`);
      return true;
    } catch (error) {
      console.error('Failed to initialize Pinecone:', error);
      throw error;
    }
  }

  /**
   * Create index if it doesn't exist
   * @param {number} dimension - Vector dimension (768 for text-embedding-004)
   * @param {string} metric - Distance metric (cosine, euclidean, dotproduct)
   */
  async createIndexIfNotExists(dimension = 768, metric = 'cosine') {
    try {
      const indexList = await this.client.listIndexes();
      const indexExists = indexList.indexes?.some(index => index.name === this.indexName);

      if (!indexExists) {
        console.log(`Creating Pinecone index: ${this.indexName}`);
        
        await this.client.createIndex({
          name: this.indexName,
          dimension: dimension,
          metric: metric,
          spec: {
            serverless: {
              cloud: 'aws',
              region: 'us-east-1'
            }
          }
        });

        // Wait for index to be ready
        console.log('Waiting for index to be ready...');
        await this.waitForIndexReady();
        console.log('Index created and ready!');
      } else {
        console.log(`Index ${this.indexName} already exists`);
      }
    } catch (error) {
      console.error('Error creating index:', error);
      throw error;
    }
  }

  /**
   * Wait for index to be ready
   */
  async waitForIndexReady(maxWaitTime = 60000) {
    const startTime = Date.now();
    
    while (Date.now() - startTime < maxWaitTime) {
      try {
        const indexStats = await this.index.describeIndexStats();
        if (indexStats) {
          return true;
        }
      } catch (error) {
        // Index not ready yet, continue waiting
      }
      
      await new Promise(resolve => setTimeout(resolve, 2000));
    }
    
    throw new Error('Index did not become ready within the expected time');
  }

  /**
   * Upsert vectors to Pinecone
   * @param {Array} vectors - Array of vector objects with id, values, and metadata
   * @param {string} namespace - Optional namespace
   */
  async upsertVectors(vectors, namespace = '') {
    try {
      if (!this.index) {
        await this.initialize();
      }

      console.log(`Upserting ${vectors.length} vectors to Pinecone...`);
      
      // Batch upsert for better performance
      const batchSize = 100;
      const batches = [];
      
      for (let i = 0; i < vectors.length; i += batchSize) {
        batches.push(vectors.slice(i, i + batchSize));
      }

      for (let i = 0; i < batches.length; i++) {
        const batch = batches[i];
        await this.index.namespace(namespace).upsert(batch);
        console.log(`Upserted batch ${i + 1}/${batches.length}`);
      }

      console.log('All vectors upserted successfully');
      return true;
    } catch (error) {
      console.error('Error upserting vectors:', error);
      throw error;
    }
  }

  /**
   * Query vectors from Pinecone
   * @param {Array} queryVector - Query vector
   * @param {number} topK - Number of results to return
   * @param {Object} filter - Metadata filter
   * @param {string} namespace - Optional namespace
   * @param {boolean} includeMetadata - Include metadata in results
   * @param {boolean} includeValues - Include vector values in results
   */
  async queryVectors(queryVector, topK = 5, filter = {}, namespace = '', includeMetadata = true, includeValues = false) {
    try {
      if (!this.index) {
        await this.initialize();
      }

      const queryRequest = {
        vector: queryVector,
        topK: topK,
        includeMetadata: includeMetadata,
        includeValues: includeValues
      };

      if (Object.keys(filter).length > 0) {
        queryRequest.filter = filter;
      }

      const queryResponse = await this.index.namespace(namespace).query(queryRequest);
      
      return queryResponse.matches || [];
    } catch (error) {
      console.error('Error querying vectors:', error);
      throw error;
    }
  }

  /**
   * Delete vectors from Pinecone
   * @param {Array} ids - Array of vector IDs to delete
   * @param {string} namespace - Optional namespace
   */
  async deleteVectors(ids, namespace = '') {
    try {
      if (!this.index) {
        await this.initialize();
      }

      await this.index.namespace(namespace).deleteMany(ids);
      console.log(`Deleted ${ids.length} vectors`);
      return true;
    } catch (error) {
      console.error('Error deleting vectors:', error);
      throw error;
    }
  }

  /**
   * Get index statistics
   * @param {string} namespace - Optional namespace
   */
  async getIndexStats(namespace = '') {
    try {
      if (!this.index) {
        await this.initialize();
      }

      const stats = await this.index.describeIndexStats();
      return stats;
    } catch (error) {
      console.error('Error getting index stats:', error);
      throw error;
    }
  }

  /**
   * Delete all vectors in namespace
   * @param {string} namespace - Namespace to clear
   */
  async clearNamespace(namespace = '') {
    try {
      if (!this.index) {
        await this.initialize();
      }

      await this.index.namespace(namespace).deleteAll();
      console.log(`Cleared namespace: ${namespace || 'default'}`);
      return true;
    } catch (error) {
      console.error('Error clearing namespace:', error);
      throw error;
    }
  }
}

module.exports = PineconeService;
