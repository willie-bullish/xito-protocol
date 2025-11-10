// Frontend RPC Service with Fallback System
import { Connection } from '@solana/web3.js';

class FrontendRPCService {
  constructor() {
    // RPC endpoints in order of preference
    this.rpcEndpoints = [
      // Primary: QuickNode
      'https://quiet-bitter-emerald.solana-mainnet.quiknode.pro/3b02afcbae8449d6df427087ce2251e57ffb8942/',
      
      // Fallback: Alchemy
      'https://solana-mainnet.g.alchemy.com/v2/Ww9ynX3I7Dc1Dh56aNGpe',
      
      // Open Source RPCs
      'https://api.mainnet-beta.solana.com',
      'https://solana.public-rpc.com',
      'https://solana-api.projectserum.com',
      'https://rpc.ankr.com/solana',
      'https://solana-mainnet.phantom.app',
    ];

    this.currentConnection = null;
    this.currentRpcIndex = 0;
    this.maxRetries = 3;
    this.retryDelay = 1000;
  }

  // Get a working connection with automatic fallback
  async getConnection(commitment = 'confirmed') {
    if (this.currentConnection) {
      try {
        // Test current connection
        await this.currentConnection.getSlot();
        return this.currentConnection;
      } catch (error) {
        console.debug('Current connection failed, trying next RPC...');
        this.currentConnection = null;
      }
    }

    // Try all RPC endpoints
    for (let i = 0; i < this.rpcEndpoints.length; i++) {
      try {
        const connection = new Connection(this.rpcEndpoints[i], commitment);
        await connection.getSlot();
        
        this.currentConnection = connection;
        this.currentRpcIndex = i;
        
        console.debug(`✅ Connected to RPC ${i + 1}/${this.rpcEndpoints.length}: ${this.rpcEndpoints[i].substring(0, 50)}...`);
        return connection;
      } catch (error) {
        console.debug(`⚠️ RPC ${i + 1} failed: ${this.rpcEndpoints[i].substring(0, 50)}... - ${error.message}`);
        
        if (i === this.rpcEndpoints.length - 1) {
          console.error('❌ All RPC endpoints failed');
          throw new Error('Unable to connect to any Solana RPC endpoint');
        }
      }
    }
  }

  // Execute a function with automatic RPC fallback
  async executeWithFallback(operation, ...args) {
    let lastError;
    
    for (let attempt = 0; attempt < this.maxRetries; attempt++) {
      try {
        const connection = await this.getConnection();
        return await operation(connection, ...args);
      } catch (error) {
        lastError = error;
        console.debug(`Operation failed on attempt ${attempt + 1}: ${error.message}`);
        
        // Reset connection to try next RPC
        this.currentConnection = null;
        
        if (attempt < this.maxRetries - 1) {
          await new Promise(resolve => setTimeout(resolve, this.retryDelay));
        }
      }
    }
    
    throw lastError;
  }

  // Get current RPC info
  getCurrentRpcInfo() {
    return {
      url: this.rpcEndpoints[this.currentRpcIndex],
      index: this.currentRpcIndex,
      total: this.rpcEndpoints.length
    };
  }

  // Force refresh connection
  async refreshConnection() {
    this.currentConnection = null;
    return await this.getConnection();
  }
}

// Create singleton instance
const rpcService = new FrontendRPCService();

export default rpcService;
