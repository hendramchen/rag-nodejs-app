require('dotenv').config();

const config = {
  // Google AI Configuration
  googleAI: {
    apiKey: process.env.GOOGLE_AI_API_KEY,
    model: process.env.GOOGLE_AI_MODEL || 'gemini-1.5-flash-latest',
    embeddingModel: process.env.GOOGLE_AI_EMBEDDING_MODEL || 'text-embedding-004'
  },

  // Pinecone Configuration
  pinecone: {
    apiKey: process.env.PINECONE_API_KEY,
    environment: process.env.PINECONE_ENVIRONMENT,
    indexName: process.env.PINECONE_INDEX_NAME || 'rag-knowledge-base'
  },

  // Server Configuration
  server: {
    port: process.env.PORT || 3000
  },

  // RAG Configuration
  rag: {
    chunkSize: parseInt(process.env.CHUNK_SIZE) || 1000,
    chunkOverlap: parseInt(process.env.CHUNK_OVERLAP) || 200,
    topK: parseInt(process.env.TOP_K) || 5,
    similarityThreshold: parseFloat(process.env.SIMILARITY_THRESHOLD) || 0.7
  }
};

// Validate required environment variables
const requiredVars = [
  'GOOGLE_AI_API_KEY',
  'PINECONE_API_KEY',
  'PINECONE_ENVIRONMENT'
];

const missingVars = requiredVars.filter(varName => !process.env[varName]);

if (missingVars.length > 0) {
  console.error('Missing required environment variables:', missingVars);
  console.error('Please check your .env file');
  process.exit(1);
}

module.exports = config;
