# RAG Node.js Application

A Retrieval Augmented Generation (RAG) system built with Node.js, Google Generative AI, and Pinecone vector database.

## Features

- **Document Ingestion**: Automatically chunk and embed documents into vector database
- **Semantic Search**: Find relevant information using vector similarity search
- **AI-Powered Responses**: Generate contextual answers using Google's Gemini model
- **RESTful API**: Easy-to-use endpoints for querying the knowledge base
- **Scalable Architecture**: Modular design with separate services for different functionalities

## Architecture

```
├── src/
│   ├── config/          # Configuration files
│   ├── controllers/     # Request handlers
│   ├── routes/         # API routes
│   ├── services/       # Core business logic
│   └── utils/          # Utility functions
├── scripts/            # Data ingestion and testing scripts
└── server.js          # Application entry point
```

## Prerequisites

- Node.js (v16 or higher)
- Google AI API key
- Pinecone account and API key

## Setup

1. **Clone and install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment variables**:
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` with your API keys:
   ```env
   GOOGLE_AI_API_KEY=your_google_ai_api_key_here
   PINECONE_API_KEY=your_pinecone_api_key_here
   PINECONE_ENVIRONMENT=your_pinecone_environment_here
   ```

3. **Create Pinecone index** (if not exists):
   The application will automatically create the index on first run.

## Usage

### 1. Start the Server

```bash
npm start
# or for development
npm run dev
```

### 2. Ingest Documents

Ingest the refund policy document:
```bash
node scripts/ingestData.js ingest-policy
```

Check knowledge base statistics:
```bash
node scripts/ingestData.js stats
```

### 3. Test RAG System

Run the complete test suite:
```bash
node scripts/testRAG.js full-test
```

Test a specific query:
```bash
node scripts/testRAG.js query "Can I refund unused product?"
```

### 4. API Endpoints

#### Query the Knowledge Base
```bash
POST /api/chat/query
Content-Type: application/json

{
  "query": "Can I refund unused product?",
  "options": {
    "topK": 5,
    "similarityThreshold": 0.7
  }
}
```

#### Get Knowledge Base Statistics
```bash
GET /api/chat/stats
```

#### Find Similar Content
```bash
POST /api/chat/similar
Content-Type: application/json

{
  "text": "refund policy",
  "topK": 5
}
```

## Example Query and Response

**Query**: "Can I refund unused product?"

**Console Output**:
```
=== FINAL PROMPT ===
You are a helpful assistant that answers questions based on the provided context...

Context Information:
Context 1:
We offer a 30-day refund and exchange policy for all products purchased.
- Eligibility: To be eligible for a return, your item must be unused and in the same condition...

User Question: Can I refund unused product?

Instructions:
- Answer based primarily on the provided context
- Be specific and cite relevant information from the context
...

Answer:
=== END PROMPT ===

=== RAG RESPONSE ===
Yes, you can refund unused products! According to the refund policy:

**Eligibility Requirements:**
- Your item must be **unused** and in the same condition that you received it
- It must be in the original packaging with all tags attached
- You have **30 calendar days** from the date you received your item to request a return

**How to Process a Refund:**
1. Contact Customer Service with your order number
2. You'll receive a Return Merchandise Authorization (RMA) number
3. Follow the provided shipping instructions
4. Once received and inspected, your refund will be processed
5. Credit will be applied to your original payment method within 7-10 business days

**Important Notes:**
- You'll be responsible for return shipping costs
- Some items are exempt from returns (gift cards, perishable goods, "Final Sale" items, opened personal care items)

So yes, as long as your product is unused, in original condition with packaging and tags, and within the 30-day window, you can definitely get a refund!
=== END RESPONSE ===
```

## Configuration Options

| Variable | Description | Default |
|----------|-------------|---------|
| `CHUNK_SIZE` | Size of text chunks for embedding | 1000 |
| `CHUNK_OVERLAP` | Overlap between chunks | 200 |
| `TOP_K` | Number of similar chunks to retrieve | 5 |
| `SIMILARITY_THRESHOLD` | Minimum similarity score for relevance | 0.7 |
| `GOOGLE_AI_MODEL` | Google AI model for text generation | gemini-1.5-flash |
| `GOOGLE_AI_EMBEDDING_MODEL` | Model for generating embeddings | text-embedding-004 |

## Services Overview

### RAGService
Main orchestrator that combines retrieval and generation:
- Document ingestion and chunking
- Vector embedding generation
- Similarity search
- Response generation

### PineconeService
Handles vector database operations:
- Index management
- Vector upsert/query/delete
- Namespace operations

### GoogleAIService
Manages Google AI interactions:
- Text embedding generation
- Chat completions
- RAG prompt construction

### TextChunker
Utility for document processing:
- Intelligent text chunking
- Overlap handling
- Metadata preservation

## Scripts

- `scripts/ingestData.js` - Data ingestion utilities
- `scripts/testRAG.js` - Testing and benchmarking tools

## Error Handling

The application includes comprehensive error handling:
- API validation
- Service initialization checks
- Graceful degradation for missing data
- Detailed error logging

## Performance

- Batch processing for vector operations
- Efficient chunking with overlap
- Configurable similarity thresholds
- Response time logging

## License

ISC
