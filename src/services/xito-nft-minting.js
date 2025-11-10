/**
 * 🎨 XITO PROTOCOL ID NFT Frontend Minting Service
 * Handles payment to treasury and NFT minting requests
 */

import { Connection, PublicKey, Transaction, SystemProgram, LAMPORTS_PER_SOL } from '@solana/web3.js';
import { safeConsole } from '../utils/console';
import rpcService from './rpc-service';

class XitoNFTMintingService {
  constructor() {
    this.mintPrice = 0.01; // 0.01 SOL
    this.treasuryAddress = 'a9Pg88myd3JYwrc8CSrTerrBrn7sVt4UXFG9qQcxito'; // Your treasury
    this.backendUrl = process.env.REACT_APP_BACKEND_URL || 'https://api.xito.fun';
  }

  /**
   * Send payment to treasury
   */
  async sendPaymentToTreasury(wallet, amount = this.mintPrice) {
    try {
      safeConsole.log(`💰 Sending ${amount} SOL to treasury...`);
      
      const connection = await rpcService.getConnection('confirmed');
      
      // Create transfer transaction
      const transaction = new Transaction().add(
        SystemProgram.transfer({
          fromPubkey: wallet.publicKey,
          toPubkey: new PublicKey(this.treasuryAddress),
          lamports: amount * LAMPORTS_PER_SOL,
        })
      );

      // Get recent blockhash
      const { blockhash } = await connection.getLatestBlockhash();
      transaction.recentBlockhash = blockhash;
      transaction.feePayer = wallet.publicKey;

      // Sign and send transaction
      const signedTx = await wallet.signTransaction(transaction);
      const signature = await connection.sendRawTransaction(signedTx.serialize());
      
      // Wait for confirmation
      const confirmation = await connection.confirmTransaction(signature, 'confirmed');
      
      if (confirmation.value.err) {
        throw new Error('Transaction failed to confirm');
      }

      safeConsole.log(`✅ Payment sent successfully!`);
      safeConsole.log(`🔗 Transaction: ${signature}`);
      
      return signature;

    } catch (error) {
      safeConsole.error('Payment failed:', error);
      throw new Error(`Payment failed: ${error.message}`);
    }
  }

  /**
   * Mint XITO PROTOCOL ID NFT
   */
  async mintXitoIdNFT(wallet, username, imageBase64 = null) {
    try {
      safeConsole.log(`🚀 Starting XITO PROTOCOL ID NFT minting for ${username}...`);
      
      // Step 1: Send payment to treasury
      const paymentTxid = await this.sendPaymentToTreasury(wallet, this.mintPrice);
      
      // Step 2: Request NFT minting from backend
      safeConsole.log(`🎨 Requesting NFT minting...`);
      
      const response = await fetch(`${this.backendUrl}/api/nft/mint`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
        },
        body: JSON.stringify({
          username,
          paymentTxid,
          imageBase64,
          walletAddress: wallet.publicKey.toBase58()
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'NFT minting failed');
      }

      const result = await response.json();
      
      safeConsole.log(`🎉 NFT minted successfully!`);
      safeConsole.log(`📍 Mint Address: ${result.nft.mintAddress}`);
      safeConsole.log(`🔗 Metadata: ${result.nft.metadataUri}`);
      
      return result;

    } catch (error) {
      safeConsole.error('NFT minting failed:', error);
      throw error;
    }
  }

  /**
   * Get NFT status for a user
   */
  async getNFTStatus(username) {
    try {
      const response = await fetch(`${this.backendUrl}/api/nft/status/${username}`);
      
      if (!response.ok) {
        throw new Error('Failed to get NFT status');
      }

      return await response.json();

    } catch (error) {
      safeConsole.error('Failed to get NFT status:', error);
      throw error;
    }
  }

  /**
   * Get collection information
   */
  async getCollectionInfo() {
    try {
      const response = await fetch(`${this.backendUrl}/api/nft/collection`);
      
      if (!response.ok) {
        throw new Error('Failed to get collection info');
      }

      return await response.json();

    } catch (error) {
      safeConsole.error('Failed to get collection info:', error);
      throw error;
    }
  }

  /**
   * Check if user can mint (has sufficient balance)
   */
  async canUserMint(wallet) {
    try {
      const connection = await rpcService.getConnection('confirmed');
      const balance = await connection.getBalance(wallet.publicKey);
      const balanceSol = balance / LAMPORTS_PER_SOL;
      
      // Need mint price + transaction fees
      const requiredBalance = this.mintPrice + 0.001; // 0.01 SOL + 0.001 SOL for fees
      
      return {
        canMint: balanceSol >= requiredBalance,
        balance: balanceSol,
        required: requiredBalance,
        shortfall: Math.max(0, requiredBalance - balanceSol)
      };

    } catch (error) {
      safeConsole.error('Failed to check balance:', error);
      return { canMint: false, error: error.message };
    }
  }

  /**
   * Get minting price and details
   */
  getMintingDetails() {
    return {
      price: this.mintPrice,
      priceFormatted: `${this.mintPrice} SOL`,
      treasury: this.treasuryAddress,
      royalty: '15%',
      network: 'mainnet-beta'
    };
  }
}

export default XitoNFTMintingService;
