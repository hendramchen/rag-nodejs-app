const RAGService = require('../src/services/ragService');
const DataIngestion = require('./ingestData');

/**
 * Test script for RAG functionality
 */
class RAGTester {
  constructor() {
    this.ragService = new RAGService();
    this.dataIngestion = new DataIngestion();
  }

  /**
   * Test the complete RAG pipeline
   */
  async testRAGPipeline() {
    try {
      console.log('='.repeat(60));
      console.log('RAG SYSTEM TEST');
      console.log('='.repeat(60));

      // Step 1: Initialize services
      console.log('\n1. Initializing RAG service...');
      await this.ragService.initialize();
      console.log('✓ RAG service initialized');

      // Step 2: Check if data exists, if not ingest it
      console.log('\n2. Checking knowledge base...');
      const stats = await this.ragService.getKnowledgeBaseStats();
      
      if (!stats.totalVectorCount || stats.totalVectorCount === 0) {
        console.log('Knowledge base is empty. Ingesting refund policy...');
        await this.dataIngestion.ingestRefundPolicy();
        console.log('✓ Data ingested successfully');
      } else {
        console.log(`✓ Knowledge base contains ${stats.totalVectorCount} vectors`);
      }

      // Step 3: Test queries
      console.log('\n3. Testing RAG queries...');
      
      const testQueries = [
        "Can I refund unused product?",
        "How long do I have to return an item?",
        "What items cannot be returned?",
        "How do I start a return process?",
        "Will I get my shipping costs back?",
        "Can I return gift cards?",
        "What happens after I return an item?"
      ];

      for (let i = 0; i < testQueries.length; i++) {
        const query = testQueries[i];
        console.log(`\n--- Query ${i + 1}: "${query}" ---`);
        
        const startTime = Date.now();
        const response = await this.ragService.query(query, {
          topK: 3,
          similarityThreshold: 0.5
        });
        const endTime = Date.now();

        console.log(`Response time: ${endTime - startTime}ms`);
        console.log(`Contexts used: ${response.contextsUsed}`);
        console.log(`Confidence: ${response.confidence.toFixed(3)}`);
        console.log(`\nAnswer: ${response.answer}`);
        
        if (response.sources && response.sources.length > 0) {
          console.log('\nSources:');
          response.sources.forEach((source, idx) => {
            console.log(`  ${idx + 1}. ${source.documentTitle} (Score: ${source.relevanceScore.toFixed(3)})`);
            console.log(`     Excerpt: ${source.excerpt}`);
          });
        }
        
        console.log('-'.repeat(50));
      }

      // Step 4: Test edge cases
      console.log('\n4. Testing edge cases...');
      
      const edgeCaseQueries = [
        "What is the meaning of life?", // Unrelated query
        "Tell me about your AI model", // Meta query
        "", // Empty query
      ];

      for (const query of edgeCaseQueries) {
        if (query === "") continue; // Skip empty query for now
        
        console.log(`\nEdge case query: "${query}"`);
        try {
          const response = await this.ragService.query(query);
          console.log(`Answer: ${response.answer}`);
          console.log(`Contexts used: ${response.contextsUsed}`);
        } catch (error) {
          console.log(`Error: ${error.message}`);
        }
      }

      console.log('\n='.repeat(60));
      console.log('RAG SYSTEM TEST COMPLETED SUCCESSFULLY');
      console.log('='.repeat(60));

    } catch (error) {
      console.error('RAG test failed:', error);
      throw error;
    }
  }

  /**
   * Test specific query with detailed output
   */
  async testSpecificQuery(query) {
    try {
      console.log('='.repeat(60));
      console.log('DETAILED RAG QUERY TEST');
      console.log('='.repeat(60));
      console.log(`Query: "${query}"`);
      console.log('='.repeat(60));

      await this.ragService.initialize();

      const response = await this.ragService.query(query, {
        topK: 5,
        similarityThreshold: 0.3,
        includeSourceInfo: true
      });

      console.log('\n📊 RESPONSE DETAILS:');
      console.log(`Contexts used: ${response.contextsUsed}`);
      console.log(`Confidence: ${response.confidence.toFixed(3)}`);
      console.log(`Processing completed at: ${response.timestamp || new Date().toISOString()}`);

      console.log('\n🤖 AI RESPONSE:');
      console.log(response.answer);

      if (response.sources && response.sources.length > 0) {
        console.log('\n📚 SOURCES:');
        response.sources.forEach((source, idx) => {
          console.log(`\n${idx + 1}. Document: ${source.documentTitle}`);
          console.log(`   Relevance Score: ${source.relevanceScore.toFixed(3)}`);
          console.log(`   Chunk Index: ${source.chunkIndex}`);
          console.log(`   Excerpt: ${source.excerpt}`);
        });
      }

      console.log('\n' + '='.repeat(60));

    } catch (error) {
      console.error('Detailed query test failed:', error);
      throw error;
    }
  }

  /**
   * Performance benchmark
   */
  async benchmarkPerformance(queries, iterations = 3) {
    try {
      console.log('='.repeat(60));
      console.log('RAG PERFORMANCE BENCHMARK');
      console.log('='.repeat(60));

      await this.ragService.initialize();

      const results = [];

      for (const query of queries) {
        console.log(`\nBenchmarking: "${query}"`);
        const queryResults = [];

        for (let i = 0; i < iterations; i++) {
          const startTime = Date.now();
          const response = await this.ragService.query(query);
          const endTime = Date.now();
          
          const responseTime = endTime - startTime;
          queryResults.push(responseTime);
          console.log(`  Iteration ${i + 1}: ${responseTime}ms`);
        }

        const avgTime = queryResults.reduce((a, b) => a + b, 0) / queryResults.length;
        const minTime = Math.min(...queryResults);
        const maxTime = Math.max(...queryResults);

        results.push({
          query,
          avgTime: avgTime.toFixed(2),
          minTime,
          maxTime,
          iterations
        });

        console.log(`  Average: ${avgTime.toFixed(2)}ms`);
        console.log(`  Min: ${minTime}ms, Max: ${maxTime}ms`);
      }

      console.log('\n📊 BENCHMARK SUMMARY:');
      console.table(results);

    } catch (error) {
      console.error('Benchmark failed:', error);
      throw error;
    }
  }
}

// CLI interface
async function main() {
  const tester = new RAGTester();
  const command = process.argv[2];

  try {
    switch (command) {
      case 'full-test':
        await tester.testRAGPipeline();
        break;
      
      case 'query':
        const query = process.argv[3];
        if (!query) {
          console.error('Please provide a query');
          process.exit(1);
        }
        await tester.testSpecificQuery(query);
        break;
      
      case 'benchmark':
        const benchmarkQueries = [
          "Can I refund unused product?",
          "How long do I have to return an item?",
          "What items cannot be returned?"
        ];
        await tester.benchmarkPerformance(benchmarkQueries);
        break;
      
      default:
        console.log('Available commands:');
        console.log('  full-test    - Run complete RAG pipeline test');
        console.log('  query        - Test a specific query');
        console.log('  benchmark    - Run performance benchmark');
        console.log('');
        console.log('Examples:');
        console.log('  node scripts/testRAG.js full-test');
        console.log('  node scripts/testRAG.js query "Can I refund unused product?"');
        console.log('  node scripts/testRAG.js benchmark');
        break;
    }
  } catch (error) {
    console.error('Test execution failed:', error);
    process.exit(1);
  }
}

// Run if called directly
if (require.main === module) {
  main();
}

module.exports = RAGTester;
