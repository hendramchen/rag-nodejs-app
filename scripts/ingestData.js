const fs = require('fs').promises;
const path = require('path');
const RAGService = require('../src/services/ragService');

/**
 * Data ingestion script for loading documents into the RAG system
 */
class DataIngestion {
  constructor() {
    this.ragService = new RAGService();
  }

  /**
   * Read text file
   * @param {string} filePath - Path to the text file
   * @returns {string} File content
   */
  async readTextFile(filePath) {
    try {
      const content = await fs.readFile(filePath, 'utf-8');
      return content;
    } catch (error) {
      console.error(`Error reading file ${filePath}:`, error);
      throw error;
    }
  }

  /**
   * Ingest refund policy document
   */
  async ingestRefundPolicy() {
    try {
      console.log('Starting refund policy ingestion...');

      // Read the refund policy file
      const policyPath = path.join(__dirname, '../src/refund-policy.txt');
      const policyContent = await this.readTextFile(policyPath);

      // Prepare document object
      const document = {
        id: 'refund-policy-001',
        title: 'Refund and Exchange Policy',
        type: 'policy',
        text: policyContent,
        metadata: {
          category: 'customer-service',
          department: 'support',
          lastUpdated: new Date().toISOString(),
          version: '1.0'
        }
      };

      // Ingest the document
      const result = await this.ragService.ingestDocuments([document]);

      console.log('Refund policy ingestion completed:');
      console.log(`- Documents processed: ${result.documentsProcessed}`);
      console.log(`- Chunks created: ${result.chunksCreated}`);
      console.log(`- Vectors upserted: ${result.vectorsUpserted}`);

      return result;
    } catch (error) {
      console.error('Error ingesting refund policy:', error);
      throw error;
    }
  }

  /**
   * Ingest all documents in a directory
   * @param {string} directoryPath - Path to directory containing documents
   */
  async ingestDirectory(directoryPath) {
    try {
      console.log(`Ingesting documents from directory: ${directoryPath}`);

      const files = await fs.readdir(directoryPath);
      const textFiles = files.filter(file => file.endsWith('.txt') || file.endsWith('.md'));

      const documents = [];

      for (const file of textFiles) {
        const filePath = path.join(directoryPath, file);
        const content = await this.readTextFile(filePath);
        
        const document = {
          id: `doc-${path.basename(file, path.extname(file))}`,
          title: path.basename(file, path.extname(file)).replace(/-/g, ' '),
          type: 'document',
          text: content,
          metadata: {
            filename: file,
            filepath: filePath,
            ingestionDate: new Date().toISOString()
          }
        };

        documents.push(document);
      }

      if (documents.length === 0) {
        console.log('No text files found in directory');
        return null;
      }

      const result = await this.ragService.ingestDocuments(documents);

      console.log('Directory ingestion completed:');
      console.log(`- Documents processed: ${result.documentsProcessed}`);
      console.log(`- Chunks created: ${result.chunksCreated}`);
      console.log(`- Vectors upserted: ${result.vectorsUpserted}`);

      return result;
    } catch (error) {
      console.error('Error ingesting directory:', error);
      throw error;
    }
  }

  /**
   * Get knowledge base statistics
   */
  async getStats() {
    try {
      const stats = await this.ragService.getKnowledgeBaseStats();
      console.log('Knowledge base statistics:');
      console.log(JSON.stringify(stats, null, 2));
      return stats;
    } catch (error) {
      console.error('Error getting stats:', error);
      throw error;
    }
  }

  /**
   * Clear knowledge base
   */
  async clearKnowledgeBase() {
    try {
      console.log('Clearing knowledge base...');
      await this.ragService.clearKnowledgeBase();
      console.log('Knowledge base cleared successfully');
    } catch (error) {
      console.error('Error clearing knowledge base:', error);
      throw error;
    }
  }
}

// CLI interface
async function main() {
  const ingestion = new DataIngestion();
  const command = process.argv[2];

  try {
    switch (command) {
      case 'ingest-policy':
        await ingestion.ingestRefundPolicy();
        break;
      
      case 'ingest-directory':
        const directory = process.argv[3];
        if (!directory) {
          console.error('Please provide directory path');
          process.exit(1);
        }
        await ingestion.ingestDirectory(directory);
        break;
      
      case 'stats':
        await ingestion.getStats();
        break;
      
      case 'clear':
        await ingestion.clearKnowledgeBase();
        break;
      
      default:
        console.log('Available commands:');
        console.log('  ingest-policy     - Ingest the refund policy document');
        console.log('  ingest-directory  - Ingest all text files from a directory');
        console.log('  stats            - Show knowledge base statistics');
        console.log('  clear            - Clear the knowledge base');
        console.log('');
        console.log('Examples:');
        console.log('  node scripts/ingestData.js ingest-policy');
        console.log('  node scripts/ingestData.js ingest-directory ./documents');
        console.log('  node scripts/ingestData.js stats');
        console.log('  node scripts/ingestData.js clear');
        break;
    }
  } catch (error) {
    console.error('Script execution failed:', error);
    process.exit(1);
  }
}

// Run if called directly
if (require.main === module) {
  main();
}

module.exports = DataIngestion;
