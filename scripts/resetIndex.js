const { Pinecone } = require('@pinecone-database/pinecone');
const config = require('../src/config/env');

/**
 * Script to reset/recreate Pinecone index with correct dimensions
 */
async function resetIndex() {
  try {
    console.log('Initializing Pinecone client...');
    const client = new Pinecone({
      apiKey: config.pinecone.apiKey,
    });

    const indexName = config.pinecone.indexName;

    // Check if index exists
    const indexList = await client.listIndexes();
    const indexExists = indexList.indexes?.some(index => index.name === indexName);

    if (indexExists) {
      console.log(`Deleting existing index: ${indexName}`);
      await client.deleteIndex(indexName);
      
      // Wait for deletion to complete
      console.log('Waiting for index deletion to complete...');
      await new Promise(resolve => setTimeout(resolve, 10000));
    }

    console.log(`Creating new index: ${indexName} with 768 dimensions`);
    await client.createIndex({
      name: indexName,
      dimension: 768, // Correct dimension for text-embedding-004
      metric: 'cosine',
      spec: {
        serverless: {
          cloud: 'aws',
          region: 'us-east-1'
        }
      }
    });

    // Wait for index to be ready
    console.log('Waiting for index to be ready...');
    let ready = false;
    let attempts = 0;
    const maxAttempts = 30;

    while (!ready && attempts < maxAttempts) {
      try {
        const index = client.index(indexName);
        const stats = await index.describeIndexStats();
        if (stats) {
          ready = true;
          console.log('✓ Index is ready!');
        }
      } catch (error) {
        // Index not ready yet
        await new Promise(resolve => setTimeout(resolve, 2000));
        attempts++;
        console.log(`Waiting... (${attempts}/${maxAttempts})`);
      }
    }

    if (!ready) {
      throw new Error('Index did not become ready within expected time');
    }

    console.log('Index reset completed successfully!');
    console.log('You can now run: node scripts/ingestData.js ingest-policy');

  } catch (error) {
    console.error('Error resetting index:', error);
    process.exit(1);
  }
}

// Run if called directly
if (require.main === module) {
  resetIndex();
}

module.exports = resetIndex;
