/**
 * 🎨 Raw Web3.js XITO PROTOCOL ID NFT Frontend Minting Service
 * Replaces Anchor program with direct blockchain interactions
 * User pays for everything: mint, ATA, metadata, master edition
 */

import { 
  Connection, 
  PublicKey, 
  Transaction
} from '@solana/web3.js';
// Frontend only handles wallet connection and transaction execution
// All complex instructions are created on the backend
import { safeConsole } from '../utils/console';
import rpcService from './rpc-service';

class RawXitoMintingService {
  constructor() {
    this.backendUrl = process.env.REACT_APP_BACKEND_URL || 'https://api.xito.fun';
    this.rpcService = rpcService;
  }

  // Removed getMintingCostEstimate method - not needed

  /**
   * Prepare minting instructions from backend
   */
  async prepareMinting(username, walletAddress, imageBase64 = null) {
    try {
      safeConsole.log(`📝 Preparing minting instructions for ${username}...`);
      
      const response = await fetch(`${this.backendUrl}/api/raw-nft/mint`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
        },
        body: JSON.stringify({
          username,
          walletAddress,
          imageBase64
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to prepare minting');
      }

      const result = await response.json();
      safeConsole.log('✅ NFT minting completed successfully');
      safeConsole.log('📊 Full response from backend:', result);
      
      // Return the result directly since backend now handles everything
      return result;

    } catch (error) {
      safeConsole.error('Failed to prepare minting:', error);
      
      // Prevent page refresh by handling the error gracefully
      if (error.message.includes('TokenAccountNotFoundError')) {
        throw new Error('Backend minting failed: Token account error. Please try again.');
      }
      
      throw error;
    }
  }

  // Removed executeRawMinting method - everything is now done in the backend

  // All complex instruction creation is now handled by the backend
  // Frontend only handles transaction execution

  /**
   * Execute a transaction from backend (now returns signed transaction for two-step process)
   */
  async executeTransaction(transactionData, wallet) {
    try {
      // Create transaction from backend data
      const transaction = Transaction.from(Buffer.from(transactionData, 'base64'));
      
      // Get recent blockhash
      const { blockhash } = await this.connection.getLatestBlockhash();
      transaction.recentBlockhash = blockhash;
      transaction.feePayer = wallet.publicKey;

      // Sign with user wallet - add extra error handling
      safeConsole.log('🔐 Requesting user wallet signature...');
      let signedTx;
      
      try {
        signedTx = await wallet.signTransaction(transaction);
        safeConsole.log('✅ Transaction signed by user wallet');
      } catch (signError) {
        safeConsole.error('❌ Wallet signing failed:', signError);
        
        // Check if it's a user rejection
        if (signError.message && signError.message.includes('User rejected')) {
          throw new Error('User rejected the transaction signature request');
        }
        
        // Check if it's a wallet connection issue
        if (signError.message && signError.message.includes('Wallet not connected')) {
          throw new Error('Wallet connection lost. Please reconnect your wallet.');
        }
        
        // Generic signing error
        throw new Error(`Transaction signing failed: ${signError.message}`);
      }
      
      // Return the signed transaction data (base64 encoded) for backend completion
      const signedTransactionBase64 = signedTx.serialize().toString('base64');
      
      safeConsole.log('✅ Transaction signed successfully, returning for backend completion');
      
      return signedTransactionBase64;

    } catch (error) {
      safeConsole.error('Transaction signing failed:', error);
      throw error;
    }
  }

  /**
   * Get transaction data from backend (Step 1 of two-step process)
   */
  async getTransactionData(username, walletAddress, imageBase64 = null) {
    try {
      safeConsole.log(`📝 Getting transaction data for ${username}...`);
      
      const response = await fetch(`${this.backendUrl}/api/raw-nft/mint`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
        },
        body: JSON.stringify({
          username,
          walletAddress,
          imageBase64
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to get transaction data');
      }

      const result = await response.json();
      safeConsole.log('✅ Transaction data received from backend:', result);
      
      return result;

    } catch (error) {
      safeConsole.error('Failed to get transaction data:', error);
      throw error;
    }
  }

  /**
   * Complete minting flow: two-step signing process
   */
  async mintXitoId(wallet, username, imageBase64 = null) {
    try {
      safeConsole.log(`🎯 Starting two-step XITO PROTOCOL ID minting flow for ${username}...`);
      
      // Step 1: Get transaction from backend
      safeConsole.log('🚀 Step 1: Getting transaction from backend...');
      const transactionResult = await this.getTransactionData(username, wallet.publicKey.toString(), imageBase64);
      
      safeConsole.log('✅ Transaction received from backend:', transactionResult);
      
      // Step 2: Present transaction to user for signing
      safeConsole.log('🔐 Step 2: Presenting transaction to user for signing...');
      const userSignedTransaction = await this.executeTransaction(transactionResult.transaction, wallet);
      
      safeConsole.log('✅ User signed transaction:', userSignedTransaction);
      
      // Step 3: Send signed transaction to backend for completion
      safeConsole.log('🔐 Step 3: Sending signed transaction to backend for completion...');
      const completionResult = await this.completeMinting(userSignedTransaction, username);
      
      safeConsole.log('✅ NFT minting completed successfully:', completionResult);
      
      
      // Return the complete result
      return {
        success: true,
        mintAddress: transactionResult.mintAddress,
        ataAddress: transactionResult.ataAddress,
        metadataAddress: transactionResult.metadataAddress,
        masterEditionAddress: transactionResult.masterEditionAddress,
        collectionAddress: transactionResult.collectionAddress,
        username,
        metadataUri: transactionResult.metadataUri,
        imageUri: transactionResult.imageUri,
        metadata: transactionResult.metadata,
        signature: completionResult.signature,
        note: 'NFT minting completed with user as fee payer and XITO as creator'
      };

    } catch (error) {
      safeConsole.error('NFT minting flow failed:', error);
      throw error;
    }
  }

  /**
   * Complete minting with backend creator signature
   */
  async completeMinting(signedTransaction, username) {
    try {
      safeConsole.log(`🔐 Completing NFT minting for ${username}...`);
      
      const response = await fetch(`${this.backendUrl}/api/raw-nft/complete-mint`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
        },
        body: JSON.stringify({
          signedTransaction,
          username
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to complete minting');
      }

      const result = await response.json();
      safeConsole.log('✅ Minting completion successful:', result);
      
      return result;

    } catch (error) {
      safeConsole.error('Failed to complete minting:', error);
      throw error;
    }
  }

  /**
   * Verify NFT was created correctly
   */
  async verifyNFT(mintAddress) {
    try {
      const response = await fetch(`${this.backendUrl}/api/raw-nft/verify/${mintAddress}`);
      
      if (!response.ok) {
        throw new Error('Failed to verify NFT');
      }

      const result = await response.json();
      return result.verification;

    } catch (error) {
      safeConsole.error('NFT verification failed:', error);
      return {
        success: false,
        error: error.message,
        verified: false
      };
    }
  }

  // Removed canUserMint method - not needed

  // Removed getMintingDetails method - not needed
}

export default RawXitoMintingService;
