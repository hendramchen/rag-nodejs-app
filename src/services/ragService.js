const GoogleAIService = require('./googleAIService');
const PineconeService = require('./pineconeService');
const TextChunker = require('../utils/textChunker');
const config = require('../config/env');

/**
 * RAG (Retrieval Augmented Generation) service
 * Combines document retrieval with AI generation
 */
class RAGService {
  constructor() {
    this.googleAI = new GoogleAIService();
    this.pinecone = new PineconeService();
    this.textChunker = new TextChunker(
      config.rag.chunkSize,
      config.rag.chunkOverlap
    );
    this.initialized = false;
  }

  /**
   * Initialize all services
   */
  async initialize() {
    try {
      console.log('Initializing RAG service...');
      
      await this.googleAI.initialize();
      await this.pinecone.initialize();
      
      this.initialized = true;
      console.log('RAG service initialized successfully');
      return true;
    } catch (error) {
      console.error('Failed to initialize RAG service:', error);
      throw error;
    }
  }

  /**
   * Ingest documents into the knowledge base
   * @param {Array} documents - Array of document objects
   * @param {string} namespace - Optional Pinecone namespace
   */
  async ingestDocuments(documents, namespace = '') {
    try {
      if (!this.initialized) {
        await this.initialize();
      }

      console.log(`Ingesting ${documents.length} documents...`);

      // Step 1: Chunk all documents
      const allChunks = this.textChunker.chunkDocuments(documents);
      console.log(`Created ${allChunks.length} chunks`);

      // Step 2: Generate embeddings for all chunks
      console.log('Generating embeddings...');
      const chunkTexts = allChunks.map(chunk => chunk.text);
      const embeddings = await this.googleAI.generateEmbeddings(chunkTexts);

      // Step 3: Prepare vectors for Pinecone
      const vectors = [];
      for (let i = 0; i < allChunks.length; i++) {
        const chunk = allChunks[i];
        const embedding = embeddings[i];

        if (embedding) {
          vectors.push({
            id: chunk.id,
            values: embedding,
            metadata: {
              text: chunk.text,
              documentId: chunk.documentId,
              documentTitle: chunk.documentTitle,
              documentType: chunk.documentType,
              chunkIndex: chunk.index,
              wordCount: chunk.wordCount,
              createdAt: chunk.createdAt
            }
          });
        }
      }

      console.log(`Prepared ${vectors.length} vectors for ingestion`);

      // Step 4: Upsert vectors to Pinecone
      await this.pinecone.upsertVectors(vectors, namespace);

      console.log('Document ingestion completed successfully');
      return {
        documentsProcessed: documents.length,
        chunksCreated: allChunks.length,
        vectorsUpserted: vectors.length
      };
    } catch (error) {
      console.error('Error ingesting documents:', error);
      throw error;
    }
  }

  /**
   * Query the knowledge base and generate response
   * @param {string} query - User query
   * @param {Object} options - Query options
   * @returns {Object} Response with answer and sources
   */
  async query(query, options = {}) {
    try {
      if (!this.initialized) {
        await this.initialize();
      }

      const {
        topK = config.rag.topK,
        similarityThreshold = config.rag.similarityThreshold,
        namespace = '',
        includeSourceInfo = true
      } = options;

      console.log(`Processing query: "${query}"`);

      // Step 1: Generate embedding for the query
      const queryEmbedding = await this.googleAI.generateEmbeddings(query);
      
      if (!queryEmbedding) {
        throw new Error('Failed to generate query embedding');
      }

      // Step 2: Retrieve relevant chunks from Pinecone
      console.log('Retrieving relevant contexts...');
      const searchResults = await this.pinecone.queryVectors(
        queryEmbedding,
        topK,
        {},
        namespace,
        true,
        false
      );

      // Step 3: Filter by similarity threshold and prepare contexts
      const relevantContexts = searchResults
        .filter(result => result.score >= similarityThreshold)
        .map(result => ({
          text: result.metadata.text,
          score: result.score,
          documentId: result.metadata.documentId,
          documentTitle: result.metadata.documentTitle,
          chunkIndex: result.metadata.chunkIndex
        }));

      console.log(`Found ${relevantContexts.length} relevant contexts`);

      if (relevantContexts.length === 0) {
        return {
          answer: "I don't have enough information in my knowledge base to answer your question. Please try rephrasing your question or ask about topics covered in the available documents.",
          sources: [],
          confidence: 0
        };
      }

      // Step 4: Generate response using retrieved contexts
      const answer = await this.googleAI.generateRAGResponse(query, relevantContexts);

      // Step 5: Prepare response
      const response = {
        answer: answer,
        sources: includeSourceInfo ? relevantContexts.map(ctx => ({
          documentTitle: ctx.documentTitle,
          documentId: ctx.documentId,
          chunkIndex: ctx.chunkIndex,
          relevanceScore: ctx.score,
          excerpt: ctx.text.substring(0, 200) + '...'
        })) : [],
        confidence: relevantContexts.length > 0 ? relevantContexts[0].score : 0,
        contextsUsed: relevantContexts.length
      };

      return response;
    } catch (error) {
      console.error('Error processing query:', error);
      throw error;
    }
  }

  /**
   * Get knowledge base statistics
   * @param {string} namespace - Optional namespace
   */
  async getKnowledgeBaseStats(namespace = '') {
    try {
      if (!this.initialized) {
        await this.initialize();
      }

      const stats = await this.pinecone.getIndexStats(namespace);
      return stats;
    } catch (error) {
      console.error('Error getting knowledge base stats:', error);
      throw error;
    }
  }

  /**
   * Clear knowledge base
   * @param {string} namespace - Optional namespace
   */
  async clearKnowledgeBase(namespace = '') {
    try {
      if (!this.initialized) {
        await this.initialize();
      }

      await this.pinecone.clearNamespace(namespace);
      console.log('Knowledge base cleared');
      return true;
    } catch (error) {
      console.error('Error clearing knowledge base:', error);
      throw error;
    }
  }

  /**
   * Update document in knowledge base
   * @param {string} documentId - Document ID to update
   * @param {Object} document - Updated document
   * @param {string} namespace - Optional namespace
   */
  async updateDocument(documentId, document, namespace = '') {
    try {
      if (!this.initialized) {
        await this.initialize();
      }

      // First, remove existing chunks for this document
      const existingVectors = await this.pinecone.queryVectors(
        new Array(768).fill(0), // Dummy vector for metadata filtering
        1000,
        { documentId: documentId },
        namespace,
        true,
        false
      );

      if (existingVectors.length > 0) {
        const idsToDelete = existingVectors.map(v => v.id);
        await this.pinecone.deleteVectors(idsToDelete, namespace);
      }

      // Then ingest the updated document
      await this.ingestDocuments([document], namespace);

      console.log(`Document ${documentId} updated successfully`);
      return true;
    } catch (error) {
      console.error('Error updating document:', error);
      throw error;
    }
  }

  /**
   * Search for similar documents/chunks
   * @param {string} text - Text to find similar content for
   * @param {number} topK - Number of results
   * @param {string} namespace - Optional namespace
   */
  async findSimilar(text, topK = 5, namespace = '') {
    try {
      if (!this.initialized) {
        await this.initialize();
      }

      const embedding = await this.googleAI.generateEmbeddings(text);
      const results = await this.pinecone.queryVectors(
        embedding,
        topK,
        {},
        namespace,
        true,
        false
      );

      return results.map(result => ({
        text: result.metadata.text,
        score: result.score,
        documentTitle: result.metadata.documentTitle,
        documentId: result.metadata.documentId
      }));
    } catch (error) {
      console.error('Error finding similar content:', error);
      throw error;
    }
  }
}

module.exports = RAGService;
