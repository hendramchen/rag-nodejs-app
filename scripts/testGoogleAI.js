const { GoogleGenerativeAI } = require('@google/generative-ai');
const config = require('../src/config/env');

/**
 * Test script for Google AI models
 */
class GoogleAITester {
  constructor() {
    this.genAI = new GoogleGenerativeAI(config.googleAI.apiKey);
  }

  /**
   * List available models
   */
  async listModels() {
    try {
      console.log('Fetching available Google AI models...\n');
      
      const models = await this.genAI.listModels();
      
      console.log('📋 Available Models:');
      console.log('='.repeat(60));
      
      models.forEach((model, index) => {
        console.log(`${index + 1}. ${model.name}`);
        console.log(`   Display Name: ${model.displayName}`);
        console.log(`   Description: ${model.description}`);
        console.log(`   Supported Methods: ${model.supportedGenerationMethods?.join(', ') || 'N/A'}`);
        console.log(`   Input Token Limit: ${model.inputTokenLimit || 'N/A'}`);
        console.log(`   Output Token Limit: ${model.outputTokenLimit || 'N/A'}`);
        console.log('-'.repeat(40));
      });

      // Filter models that support generateContent
      const chatModels = models.filter(model => 
        model.supportedGenerationMethods?.includes('generateContent')
      );

      console.log('\n🤖 Models supporting generateContent (for chat):');
      chatModels.forEach(model => {
        console.log(`- ${model.name}`);
      });

      // Filter models that support embedContent
      const embeddingModels = models.filter(model => 
        model.supportedGenerationMethods?.includes('embedContent')
      );

      console.log('\n🔍 Models supporting embedContent (for embeddings):');
      embeddingModels.forEach(model => {
        console.log(`- ${model.name}`);
      });

    } catch (error) {
      console.error('Error listing models:', error);
      throw error;
    }
  }

  /**
   * Test text generation with current model
   */
  async testTextGeneration() {
    try {
      console.log(`Testing text generation with model: ${config.googleAI.model}\n`);
      
      const model = this.genAI.getGenerativeModel({ 
        model: config.googleAI.model 
      });

      const prompt = "Hello! Can you confirm you're working correctly?";
      console.log(`Prompt: "${prompt}"`);
      
      const result = await model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();
      
      console.log(`Response: ${text}`);
      console.log('✅ Text generation test passed!');
      
    } catch (error) {
      console.error('❌ Text generation test failed:', error);
      
      // Suggest alternative models
      console.log('\n💡 Try these alternative models:');
      console.log('- gemini-1.5-pro-latest');
      console.log('- gemini-1.5-flash-latest');
      console.log('- gemini-pro');
      console.log('- gemini-1.0-pro');
      
      throw error;
    }
  }

  /**
   * Test embedding generation with current model
   */
  async testEmbeddingGeneration() {
    try {
      console.log(`Testing embedding generation with model: ${config.googleAI.embeddingModel}\n`);
      
      const model = this.genAI.getGenerativeModel({ 
        model: config.googleAI.embeddingModel 
      });

      const text = "This is a test text for embedding generation.";
      console.log(`Text: "${text}"`);
      
      const result = await model.embedContent(text);
      const embedding = result.embedding.values;
      
      console.log(`Embedding dimensions: ${embedding.length}`);
      console.log(`First 5 values: [${embedding.slice(0, 5).map(v => v.toFixed(4)).join(', ')}...]`);
      console.log('✅ Embedding generation test passed!');
      
    } catch (error) {
      console.error('❌ Embedding generation test failed:', error);
      
      // Suggest alternative models
      console.log('\n💡 Try these alternative embedding models:');
      console.log('- text-embedding-004');
      console.log('- embedding-001');
      
      throw error;
    }
  }

  /**
   * Run all tests
   */
  async runAllTests() {
    try {
      console.log('🧪 Google AI Model Testing Suite');
      console.log('='.repeat(60));
      
      // Test 1: List models
      console.log('\n1️⃣ Listing available models...');
      await this.listModels();
      
      // Test 2: Test text generation
      console.log('\n2️⃣ Testing text generation...');
      await this.testTextGeneration();
      
      // Test 3: Test embedding generation
      console.log('\n3️⃣ Testing embedding generation...');
      await this.testEmbeddingGeneration();
      
      console.log('\n🎉 All tests passed! Your Google AI configuration is working correctly.');
      
    } catch (error) {
      console.error('\n💥 Some tests failed. Please check your configuration and API key.');
      throw error;
    }
  }
}

// CLI interface
async function main() {
  const tester = new GoogleAITester();
  const command = process.argv[2];

  try {
    switch (command) {
      case 'list':
        await tester.listModels();
        break;
      
      case 'test-chat':
        await tester.testTextGeneration();
        break;
      
      case 'test-embedding':
        await tester.testEmbeddingGeneration();
        break;
      
      case 'all':
      default:
        await tester.runAllTests();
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

module.exports = GoogleAITester;
