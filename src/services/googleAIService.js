const { GoogleGenerativeAI } = require('@google/generative-ai');
const config = require('../config/env');

/**
 * Google AI service for embeddings and text generation
 */
class GoogleAIService {
  constructor() {
    this.genAI = null;
    this.chatModel = null;
    this.embeddingModel = null;
  }

  /**
   * Initialize Google AI client
   */
  async initialize() {
    try {
      console.log('Initializing Google AI client...');
      
      this.genAI = new GoogleGenerativeAI(config.googleAI.apiKey);
      
      // Try to initialize chat model with fallback options
      const modelOptions = [
        config.googleAI.model,
        'gemini-1.5-flash-latest',
        'gemini-1.5-pro-latest',
        'gemini-pro',
        'gemini-1.0-pro'
      ];

      let modelInitialized = false;
      let lastError = null;

      for (const modelName of modelOptions) {
        try {
          console.log(`Trying model: ${modelName}`);
          this.chatModel = this.genAI.getGenerativeModel({ 
            model: modelName 
          });
          
          // Test the model with a simple request
          await this.chatModel.generateContent('Hello');
          
          console.log(`✅ Successfully initialized with model: ${modelName}`);
          modelInitialized = true;
          break;
        } catch (error) {
          console.log(`❌ Model ${modelName} failed: ${error.message}`);
          lastError = error;
          continue;
        }
      }

      if (!modelInitialized) {
        throw new Error(`Failed to initialize any model. Last error: ${lastError?.message}`);
      }
      
      return true;
    } catch (error) {
      console.error('Failed to initialize Google AI:', error);
      throw error;
    }
  }

  /**
   * Generate embeddings for text using Google AI
   * @param {string|Array} text - Text or array of texts to embed
   * @returns {Array} Array of embedding vectors
   */
  async generateEmbeddings(text) {
    try {
      if (!this.genAI) {
        await this.initialize();
      }

      // Handle both single text and array of texts
      const texts = Array.isArray(text) ? text : [text];
      const embeddings = [];

      // Get embedding model
      const model = this.genAI.getGenerativeModel({ 
        model: config.googleAI.embeddingModel 
      });

      for (const textItem of texts) {
        try {
          const result = await model.embedContent(textItem);
          embeddings.push(result.embedding.values);
        } catch (error) {
          console.error(`Error generating embedding for text: ${textItem.substring(0, 100)}...`, error);
          // Push null for failed embeddings to maintain array alignment
          embeddings.push(null);
        }
      }

      return Array.isArray(text) ? embeddings : embeddings[0];
    } catch (error) {
      console.error('Error generating embeddings:', error);
      throw error;
    }
  }

  /**
   * Generate text using Google AI chat model
   * @param {string} prompt - The prompt to generate text from
   * @param {Object} options - Generation options
   * @returns {string} Generated text
   */
  async generateText(prompt, options = {}) {
    try {
      if (!this.chatModel) {
        await this.initialize();
      }

      const generationConfig = {
        temperature: options.temperature || 0.7,
        topP: options.topP || 0.8,
        topK: options.topK || 40,
        maxOutputTokens: options.maxTokens || 1024,
      };

      const result = await this.chatModel.generateContent({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig,
      });

      const response = await result.response;
      return response.text();
    } catch (error) {
      console.error('Error generating text:', error);
      throw error;
    }
  }

  /**
   * Start a chat session
   * @param {Array} history - Chat history
   * @param {Object} options - Generation options
   * @returns {Object} Chat session
   */
  async startChat(history = [], options = {}) {
    try {
      if (!this.chatModel) {
        await this.initialize();
      }

      const generationConfig = {
        temperature: options.temperature || 0.7,
        topP: options.topP || 0.8,
        topK: options.topK || 40,
        maxOutputTokens: options.maxTokens || 1024,
      };

      const chat = this.chatModel.startChat({
        history: history,
        generationConfig,
      });

      return chat;
    } catch (error) {
      console.error('Error starting chat:', error);
      throw error;
    }
  }

  /**
   * Generate RAG response with context
   * @param {string} query - User query
   * @param {Array} contexts - Retrieved context chunks
   * @param {Object} options - Generation options
   * @returns {string} Generated response
   */
  async generateRAGResponse(query, contexts, options = {}) {
    try {
      // Build context string from retrieved chunks
      const contextString = contexts
        .map((ctx, index) => `Context ${index + 1}:\n${ctx.text}`)
        .join('\n\n');

      // Create RAG prompt
      const ragPrompt = this.buildRAGPrompt(query, contextString);

      console.log('=== FINAL PROMPT ===');
      console.log(ragPrompt);
      console.log('=== END PROMPT ===\n');

      // Generate response
      const response = await this.generateText(ragPrompt, options);
      
      console.log('=== RAG RESPONSE ===');
      console.log(response);
      console.log('=== END RESPONSE ===\n');

      return response;
    } catch (error) {
      console.error('Error generating RAG response:', error);
      throw error;
    }
  }

  /**
   * Build RAG prompt with query and context
   * @param {string} query - User query
   * @param {string} context - Retrieved context
   * @returns {string} Complete RAG prompt
   */
  buildRAGPrompt(query, context) {
    return `You are a helpful assistant that answers questions based on the provided context. Use the context information to provide accurate and relevant answers. If the context doesn't contain enough information to answer the question, say so clearly.

Context Information:
${context}

User Question: ${query}

Instructions:
- Answer based primarily on the provided context
- Be specific and cite relevant information from the context
- If the context doesn't fully address the question, acknowledge this limitation
- Provide a clear, helpful response in a conversational tone
- If there are specific policies, procedures, or requirements mentioned in the context, include them in your answer

Answer:`;
  }

  /**
   * Calculate similarity between two embedding vectors
   * @param {Array} vector1 - First embedding vector
   * @param {Array} vector2 - Second embedding vector
   * @returns {number} Cosine similarity score
   */
  calculateCosineSimilarity(vector1, vector2) {
    if (vector1.length !== vector2.length) {
      throw new Error('Vectors must have the same length');
    }

    let dotProduct = 0;
    let norm1 = 0;
    let norm2 = 0;

    for (let i = 0; i < vector1.length; i++) {
      dotProduct += vector1[i] * vector2[i];
      norm1 += vector1[i] * vector1[i];
      norm2 += vector2[i] * vector2[i];
    }

    norm1 = Math.sqrt(norm1);
    norm2 = Math.sqrt(norm2);

    if (norm1 === 0 || norm2 === 0) {
      return 0;
    }

    return dotProduct / (norm1 * norm2);
  }
}

module.exports = GoogleAIService;
