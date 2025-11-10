import { 
  Connection, 
  PublicKey, 
  Transaction, 
  SystemProgram, 
  LAMPORTS_PER_SOL,
  Keypair
} from '@solana/web3.js';
import { safeConsole } from '../utils/console';
import rpcService from './rpc-service';

class CoreAssetMintingService {
  constructor() {
    this.rpcService = rpcService;
    this.mintPrice = 0.01; // 0.01 SOL mint fee
    
    // 🏗️ XITO PROTOCOL ID ID NFT Configuration
    this.collectionAddress = new PublicKey('3HmzjG2MB18B3ceZEcSg6TiiETQ7vEiZwGhu9D9f1dnK');
    this.mintFeeDestination = new PublicKey('a9Pg88myd3JYwrc8CSrTerrBrn7sVt4UXFG9qQcxito');
    
    // 🎯 Contract Metadata
    this.contractName = 'XITO PROTOCOL ID NFT';
    this.contractSymbol = 'XITO PROTOCOL ID';
    this.contractDescription = 'Unique XITO PROTOCOL ID identity NFT on Solana blockchain';
  }

  // Handle RPC connection with multiple fallbacks
  async ensureConnection() {
    try {
      const connection = await this.rpcService.getConnection('confirmed');
      safeConsole.log('✅ Connected to RPC endpoint');
      return connection;
    } catch (error) {
      safeConsole.error('❌ RPC connection failed:', error.message);
      throw new Error('Unable to connect to Solana network. Please try again later.');
    }
  }

  // Create Core Asset NFT using Metaplex CLI
  async mintCoreAssetNFT(wallet, username) {
    try {
      safeConsole.log('Starting XITO PROTOCOL ID Core Asset minting for:', username);
      
      // Check wallet balance (including mint fee + transaction fees)
      const connection = await this.ensureConnection();
      const balance = await connection.getBalance(wallet.publicKey);
      const requiredBalance = (this.mintPrice * LAMPORTS_PER_SOL) + (0.001 * LAMPORTS_PER_SOL); // 0.01 SOL + 0.001 SOL for fees
      
      if (balance < requiredBalance) {
        throw new Error(`Insufficient balance. Required: ${this.mintPrice + 0.001} SOL, Available: ${(balance / LAMPORTS_PER_SOL).toFixed(4)} SOL`);
      }

      // Create the NFT using Metaplex Core Assets
      const assetName = `${username}.xito`;
      const metadataUri = `https://xito.fun/api/metadata/${username}`;
      
      safeConsole.log(`Creating Core Asset: ${assetName}`);
      safeConsole.log(`Metadata URI: ${metadataUri}`);
      safeConsole.log(`Collection: ${this.collectionAddress.toString()}`);
      
      // For now, return the metadata that will be used
      // The actual minting will be done through the backend API
      return {
        assetName,
        metadataUri,
        collectionAddress: this.collectionAddress.toString(),
        mintPrice: this.mintPrice,
        requiredBalance: requiredBalance / LAMPORTS_PER_SOL
      };
      
    } catch (error) {
      safeConsole.error('Core Asset minting failed:', error);
      throw error;
    }
  }

  // Get collection info
  async getCollectionInfo() {
    try {
      const connection = await this.ensureConnection();
      const collectionAccount = await connection.getAccountInfo(this.collectionAddress);
      
      if (!collectionAccount) {
        throw new Error('Collection not found');
      }
      
      return {
        collectionAddress: this.collectionAddress.toString(),
        collectionAccount: collectionAccount,
        mintPrice: this.mintPrice,
        network: 'mainnet-beta'
      };
    } catch (error) {
      safeConsole.error('Error getting collection info:', error);
      throw error;
    }
  }
}

// Create singleton instance
const coreAssetMintingService = new CoreAssetMintingService();

export default coreAssetMintingService;
