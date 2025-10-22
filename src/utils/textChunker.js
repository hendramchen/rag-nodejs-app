/**
 * Text chunking utility for processing documents into smaller segments
 * for vector embedding and retrieval
 */

class TextChunker {
  constructor(chunkSize = 1000, overlap = 200) {
    this.chunkSize = chunkSize;
    this.overlap = overlap;
  }

  /**
   * Split text into chunks with overlap
   * @param {string} text - The text to chunk
   * @param {Object} metadata - Additional metadata to attach to each chunk
   * @returns {Array} Array of chunk objects
   */
  chunkText(text, metadata = {}) {
    if (!text || typeof text !== 'string') {
      throw new Error('Text must be a non-empty string');
    }

    // Clean and normalize text
    const cleanText = this.cleanText(text);
    
    // Split into sentences for better chunk boundaries
    const sentences = this.splitIntoSentences(cleanText);
    
    const chunks = [];
    let currentChunk = '';
    let chunkIndex = 0;

    for (let i = 0; i < sentences.length; i++) {
      const sentence = sentences[i];
      
      // Check if adding this sentence would exceed chunk size
      if (currentChunk.length + sentence.length > this.chunkSize && currentChunk.length > 0) {
        // Create chunk
        chunks.push(this.createChunk(currentChunk.trim(), chunkIndex, metadata));
        
        // Start new chunk with overlap
        currentChunk = this.getOverlapText(currentChunk) + sentence;
        chunkIndex++;
      } else {
        currentChunk += (currentChunk ? ' ' : '') + sentence;
      }
    }

    // Add the last chunk if it has content
    if (currentChunk.trim()) {
      chunks.push(this.createChunk(currentChunk.trim(), chunkIndex, metadata));
    }

    return chunks;
  }

  /**
   * Clean and normalize text
   * @param {string} text - Raw text
   * @returns {string} Cleaned text
   */
  cleanText(text) {
    return text
      .replace(/\r\n/g, '\n')  // Normalize line endings
      .replace(/\n{3,}/g, '\n\n')  // Reduce multiple newlines
      .replace(/\s+/g, ' ')  // Normalize whitespace
      .trim();
  }

  /**
   * Split text into sentences
   * @param {string} text - Text to split
   * @returns {Array} Array of sentences
   */
  splitIntoSentences(text) {
    // Simple sentence splitting - can be enhanced with NLP libraries
    return text
      .split(/[.!?]+/)
      .map(sentence => sentence.trim())
      .filter(sentence => sentence.length > 0)
      .map(sentence => sentence + '.');
  }

  /**
   * Get overlap text from the end of current chunk
   * @param {string} text - Current chunk text
   * @returns {string} Overlap text
   */
  getOverlapText(text) {
    if (text.length <= this.overlap) {
      return text + ' ';
    }
    
    // Find a good break point for overlap (prefer word boundaries)
    const overlapText = text.slice(-this.overlap);
    const spaceIndex = overlapText.indexOf(' ');
    
    if (spaceIndex > 0) {
      return overlapText.slice(spaceIndex + 1) + ' ';
    }
    
    return overlapText + ' ';
  }

  /**
   * Create a chunk object with metadata
   * @param {string} text - Chunk text
   * @param {number} index - Chunk index
   * @param {Object} metadata - Additional metadata
   * @returns {Object} Chunk object
   */
  createChunk(text, index, metadata) {
    return {
      id: `chunk_${index}_${Date.now()}`,
      text,
      index,
      length: text.length,
      wordCount: text.split(/\s+/).length,
      ...metadata,
      createdAt: new Date().toISOString()
    };
  }

  /**
   * Chunk multiple documents
   * @param {Array} documents - Array of document objects with text and metadata
   * @returns {Array} Array of all chunks from all documents
   */
  chunkDocuments(documents) {
    const allChunks = [];
    
    documents.forEach((doc, docIndex) => {
      const chunks = this.chunkText(doc.text, {
        documentId: doc.id || `doc_${docIndex}`,
        documentTitle: doc.title || `Document ${docIndex + 1}`,
        documentType: doc.type || 'text',
        ...doc.metadata
      });
      
      allChunks.push(...chunks);
    });

    return allChunks;
  }
}

module.exports = TextChunker;
