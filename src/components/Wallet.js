import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { useToast } from '../hooks/use-toast';
import { useApp } from '../contexts/AppContext';
import Navbar from './Navbar';
import { Plus, Copy, Download, AlertTriangle, Wallet as WalletIcon, Settings, X, Send, ArrowDownUp, Lock, Home, Shield, CheckCircle, ExternalLink, Bot, Rocket } from 'lucide-react';
import CryptoChart from './CryptoChart';
import { PublicKey, Connection } from '@solana/web3.js';
import { safeConsole } from '../utils/console';
import { useWallet } from '@solana/wallet-adapter-react';
import { useNavigate } from 'react-router-dom';
import { walletAPI, cryptoAPI } from '../services/api';
import bs58 from 'bs58';
import rpcService from '../services/rpc-service';

const Wallet = () => {
  const { toast } = useToast();
  const { user: appUser, sidebarExpanded, setSidebarExpanded, initializing } = useApp();
  const { publicKey, signMessage, connected } = useWallet();
  const navigate = useNavigate();
  const [wallets, setWallets] = useState([]);
  const [selectedWallet, setSelectedWallet] = useState(null);
  const [walletBalance, setWalletBalance] = useState(0);
  const [loading, setLoading] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [modalStep, setModalStep] = useState('instructions'); // 'instructions', 'creating', 'success'
  const [newWallet, setNewWallet] = useState(null);
  const [connection, setConnection] = useState(null);
  const [tokenAccounts, setTokenAccounts] = useState([]);
  const [tokenMetadata, setTokenMetadata] = useState({});
  const [activeAssetType, setActiveAssetType] = useState('tokens');
  const [showReceiveModal, setShowReceiveModal] = useState(false);
  const [showSendModal, setShowSendModal] = useState(false);
  const [sendFormData, setSendFormData] = useState({
    recipientAddress: '',
    amount: '',
    tokenMint: '', // Empty for SOL, or token mint address for SPL tokens
    message: '',
    sendType: 'internal' // 'internal' or 'external'
  });
  const [sending, setSending] = useState(false);
  const [sendSuccess, setSendSuccess] = useState(false);
  const [refreshingBalances, setRefreshingBalances] = useState(false);
  const [lastBalanceRefresh, setLastBalanceRefresh] = useState(null);
  const [validatingUsername, setValidatingUsername] = useState(false);
  const [showSendConfirmation, setShowSendConfirmation] = useState(false);
  const [sendConfirmationData, setSendConfirmationData] = useState(null);
  const [showTokenDetailsModal, setShowTokenDetailsModal] = useState(false);
  const [selectedTokenDetails, setSelectedTokenDetails] = useState(null);
  const [nfts, setNfts] = useState([]);
  const [nftLoading, setNftLoading] = useState(false);
  const [nftImageLoading, setNftImageLoading] = useState({});
  const [nftImageErrors, setNftImageErrors] = useState({});
  const [showNftDetailsModal, setShowNftDetailsModal] = useState(false);
  const [selectedNft, setSelectedNft] = useState(null);
  const [showNftSendModal, setShowNftSendModal] = useState(false);
  const [showNftSendConfirmation, setShowNftSendConfirmation] = useState(false);
  const [nftSendFormData, setNftSendFormData] = useState({
    recipientAddress: '',
    message: '',
    sendType: 'internal'
  });
  const [nftSending, setNftSending] = useState(false);
  const [nftSendSuccess, setNftSendSuccess] = useState(false);
  const [nftSendConfirmationData, setNftSendConfirmationData] = useState(null);
  const [walletLoading, setWalletLoading] = useState(true);
  const [readyToShow, setReadyToShow] = useState(false);
  const walletLoadedRef = useRef(false);
  const [showMigrationModal, setShowMigrationModal] = useState(false);

  // Initialize RPC connection
  useEffect(() => {
    const initConnection = async () => {
      try {
        const connection = await rpcService.getConnection();
        setConnection(connection);
      } catch (error) {
        console.error('Failed to initialize RPC connection:', error);
      }
    };
    initConnection();
  }, []);

  // Authentication guard - redirect if not authenticated
  useEffect(() => {
    if (!initializing && (!appUser || !connected)) {
      safeConsole.log('🔒 Wallet: User not authenticated, redirecting to landing page');
      navigate('/', { replace: true });
    }
  }, [appUser, connected, initializing, navigate]);
  const [migrationStep, setMigrationStep] = useState('info'); // 'info', 'passkey', 'processing', 'success'
  const [passkey, setPasskey] = useState('');
  const [confirmPasskey, setConfirmPasskey] = useState('');
  const [modalType, setModalType] = useState('migration'); // 'migration', 'create', 'export', 'send', 'send-nft'
  const [previousModalType, setPreviousModalType] = useState(null); // Track previous modal for back navigation
  const [showPrivateKey, setShowPrivateKey] = useState(false);
  const [exportedPrivateKey, setExportedPrivateKey] = useState('');
  const [chartData, setChartData] = useState(null);
  const [selectedTimeframe, setSelectedTimeframe] = useState('1d');
  const [loadingChart, setLoadingChart] = useState(false);
  // Session expiration handler
  // Function to open modal for wallet creation
  const openCreateWalletModal = useCallback(() => {
    setModalType('create');
     setMigrationStep('password'); // Skip info step, go straight to passkey input
    setPasskey('');
    setConfirmPasskey('');
    setShowMigrationModal(true);
  }, []);

  const handleSessionExpired = useCallback(() => {
    safeConsole.log('🔄 Session expired, redirecting to login page');
    toast({
      title: "Session Expired",
      description: "Please log in again to continue",
      variant: "destructive"
    });
    
    // Clear local storage
    localStorage.removeItem('auth_token');
    
    // Clear all wallet adapter related data from localStorage
    Object.keys(localStorage).forEach(key => {
      if (key.includes('walletAdapter') || 
          key.includes('wallet') || 
          key.includes('solana') || 
          key.includes('phantom') || 
          key.includes('solflare')) {
        localStorage.removeItem(key);
      }
    });
    
    // Redirect to registration page
    window.location.href = '/';
  }, [toast]);

  const loadWalletBalance = useCallback(async () => {
    if (!selectedWallet) return;
    
    try {
      const publicKey = new PublicKey(selectedWallet.publicKey);
      const balance = await connection.getBalance(publicKey);
      setWalletBalance(balance / 1000000000); // Convert lamports to SOL
      setLastBalanceRefresh(new Date());
    } catch (error) {
      safeConsole.error('Failed to load wallet balance:', error);
      setWalletBalance(0);
    }
  }, [selectedWallet, connection]);

  const fetchTokenMetadata = useCallback(async (mintAddress) => {
    try {
      const metadataAddress = PublicKey.findProgramAddressSync(
        [
          Buffer.from('metadata'),
          new PublicKey('metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s').toBuffer(),
          new PublicKey(mintAddress).toBuffer(),
        ],
        new PublicKey('metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s')
      )[0];

      const accountInfo = await connection.getAccountInfo(metadataAddress);
      if (accountInfo) {
        // Parse the metadata account data to extract name, symbol, and URI
        const data = accountInfo.data;
        
        let name = '';
        let symbol = '';
        let uri = '';
        
        try {
          // Simple Borsh deserialization for metadata
          // Skip the first byte (discriminator)
          let offset = 1;
          
          // Skip update authority (32 bytes)
          offset += 32;
          
          // Skip mint (32 bytes) 
          offset += 32;
          
          // Read name length (u32 = 4 bytes)
          const nameLength = data.readUInt32LE(offset);
          offset += 4;
          
          // Read name
          if (nameLength > 0 && nameLength < 100) {
            name = data.slice(offset, offset + nameLength).toString('utf8');
            // Clean the name - remove null bytes and trim whitespace
            name = name.replace(/\0/g, '').trim();
            offset += nameLength;
          }
          
          // Read symbol length (u32 = 4 bytes)
          const symbolLength = data.readUInt32LE(offset);
          offset += 4;
          
          // Read symbol
          if (symbolLength > 0 && symbolLength < 20) {
            symbol = data.slice(offset, offset + symbolLength).toString('utf8');
            // Clean the symbol - remove null bytes and trim whitespace
            symbol = symbol.replace(/\0/g, '').trim();
            offset += symbolLength;
          }
          
          // Read URI length (u32 = 4 bytes)
          const uriLength = data.readUInt32LE(offset);
          offset += 4;
          
          // Read URI
          if (uriLength > 0 && uriLength < 200) {
            uri = data.slice(offset, offset + uriLength).toString('utf8');
          }
          
        } catch (parseError) {
          // If parsing fails, we'll just have empty strings
        }
        
        const metadata = { name, symbol, uri, logo: null };
        
        // If we have a URI, fetch the actual metadata to get the logo
        if (uri) {
          try {
            safeConsole.log('🔗 Fetching token logo from URI:', uri);
            const response = await fetch(uri);
            if (response.ok) {
              const uriMetadata = await response.json();
              metadata.logo = uriMetadata.logo || uriMetadata.image || null;
              safeConsole.log('✅ Token logo fetched successfully:', metadata.logo);
            } else {
              safeConsole.error('❌ Failed to fetch token logo, status:', response.status);
            }
          } catch (fetchError) {
            safeConsole.error('❌ Failed to fetch token logo from URI:', fetchError);
          }
        }
        
        setTokenMetadata(prev => ({
          ...prev,
          [mintAddress]: metadata
        }));
      }
    } catch (error) {
      safeConsole.error('Failed to fetch token metadata:', error);
    }
  }, [connection]);

  const loadTokenAccounts = useCallback(async () => {
    if (!selectedWallet) return;
    
    try {
      const publicKey = new PublicKey(selectedWallet.publicKey);
      const accounts = await connection.getParsedTokenAccountsByOwner(publicKey, {
        programId: new PublicKey('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA')
      });
      
      const tokenData = accounts.value.map(account => ({
        mint: account.account.data.parsed.info.mint,
        balance: account.account.data.parsed.info.tokenAmount.uiAmount,
        decimals: account.account.data.parsed.info.tokenAmount.decimals
      }));
      
      setTokenAccounts(tokenData);
      
      // Fetch metadata for all tokens from blockchain
      for (const token of tokenData) {
          fetchTokenMetadata(token.mint);
      }
    } catch (error) {
      safeConsole.error('Failed to load token accounts:', error);
    }
  }, [selectedWallet, connection, fetchTokenMetadata]);

  // Manual refresh function for balances
  const refreshBalances = useCallback(async (showToast = true) => {
    if (!selectedWallet) return;
    
    try {
      setRefreshingBalances(true);
      await Promise.all([
        loadWalletBalance(),
        loadTokenAccounts()
        // Note: NFTs will be loaded separately to avoid circular dependency
      ]);
      setLastBalanceRefresh(new Date());
      
      // Only show toast if explicitly requested (for manual refreshes)
      if (showToast) {
        toast({
          title: "Balances Refreshed",
        });
      }
    } catch (error) {
      safeConsole.error('Failed to refresh balances:', error);
      
      // Always show error toasts
      toast({
        title: "Refresh Failed",
        description: "Failed to refresh balances. Please try again.",
        variant: "destructive"
      });
    } finally {
      setRefreshingBalances(false);
    }
  }, [selectedWallet, loadWalletBalance, loadTokenAccounts, toast]);

  // Function to load NFTs from the user's project wallet
  const loadNfts = useCallback(async () => {
    if (!selectedWallet) return;
    
    try {
      setNftLoading(true);
      const publicKey = new PublicKey(selectedWallet.publicKey);
      
      // Get all token accounts for the wallet
      const accounts = await connection.getParsedTokenAccountsByOwner(publicKey, {
        programId: new PublicKey('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA')
      });
      
      // Filter for NFTs (tokens with 0 decimals and balance = 1)
      const nftAccounts = accounts.value.filter(account => {
        const tokenAmount = account.account.data.parsed.info.tokenAmount;
        return tokenAmount.decimals === 0 && tokenAmount.uiAmount === 1;
      });
      
      safeConsole.log(`🎨 Found ${nftAccounts.length} potential NFTs in wallet:`, nftAccounts.length);
      
      // Fetch metadata for each NFT
      const nftData = await Promise.all(
        nftAccounts.map(async (account) => {
          try {
            const mintAddress = account.account.data.parsed.info.mint;
            const metadataAddress = PublicKey.findProgramAddressSync(
              [
                Buffer.from('metadata'),
                new PublicKey('metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s').toBuffer(),
                new PublicKey(mintAddress).toBuffer(),
              ],
              new PublicKey('metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s')
            )[0];
            
            const accountInfo = await connection.getAccountInfo(metadataAddress);
            safeConsole.log(`🔍 Checking metadata for NFT mint ${mintAddress}:`, accountInfo ? 'Found' : 'Not found');
            if (accountInfo) {
              // Parse metadata (simplified version)
              const data = accountInfo.data;
              let name = '';
              let symbol = '';
              let uri = '';
              
              try {
                let offset = 1; // Skip discriminator
                offset += 32; // Skip update authority
                offset += 32; // Skip mint
                
                // Read name
                const nameLength = data.readUInt32LE(offset);
                offset += 4;
                if (nameLength > 0 && nameLength < 100) {
                  name = data.slice(offset, offset + nameLength).toString('utf8').replace(/\0/g, '').trim();
                  offset += nameLength;
                }
                
                // Read symbol
                const symbolLength = data.readUInt32LE(offset);
                offset += 4;
                if (symbolLength > 0 && symbolLength < 20) {
                  symbol = data.slice(offset, offset + symbolLength).toString('utf8').replace(/\0/g, '').trim();
                  offset += symbolLength;
                }
                
                // Read URI with better bounds checking
                if (offset + 4 <= data.length) {
                const uriLength = data.readUInt32LE(offset);
                offset += 4;
                  
                  if (uriLength > 0 && uriLength < 1000 && offset + uriLength <= data.length) {
                    const uriBytes = data.slice(offset, offset + uriLength);
                    uri = uriBytes.toString('utf8').replace(/\0/g, '').trim();
                    safeConsole.log(`✅ Found URI: ${uri}`);
                  } else {
                    safeConsole.warn('⚠️ Invalid URI length:', { 
                      uriLength, 
                      offset, 
                      dataLength: data.length,
                      wouldExceed: offset + uriLength > data.length
                    });
                  }
                } else {
                  safeConsole.warn('⚠️ Not enough data remaining for URI');
                }
              } catch (parseError) {
                safeConsole.error('❌ Failed to parse NFT metadata:', parseError);
                // If parsing fails, try a different approach
                // Sometimes the data structure is different
                try {
                  // Alternative parsing method for different metadata formats
                  safeConsole.log('🔄 Trying alternative metadata parsing...');
                  const dataString = data.toString('utf8');
                  
                  // Look for URI patterns in the raw data
                  const httpMatch = dataString.match(/https?:\/\/[^\x00\s]+/);
                  const ipfsMatch = dataString.match(/ipfs:\/\/[^\x00\s]+/);
                  
                  if (httpMatch) {
                    uri = httpMatch[0].trim();
                    safeConsole.log('✅ Found URI via pattern matching (HTTP):', uri);
                  } else if (ipfsMatch) {
                    uri = ipfsMatch[0].trim();
                    safeConsole.log('✅ Found URI via pattern matching (IPFS):', uri);
                  }
                  
                  // Try to extract name and symbol from raw data too
                  if (!name) {
                    const nameMatch = dataString.match(/([a-zA-Z0-9\.\-_\s]{3,50})/);
                    if (nameMatch) name = nameMatch[1].trim();
                  }
                  
                } catch (fallbackError) {
                  safeConsole.error('❌ Alternative parsing also failed:', fallbackError);
                }
              }
              
              safeConsole.log(`📝 Parsed NFT metadata:`, { name, symbol, uri });
              
              // Fetch the actual NFT metadata from the URI
              let imageUrl = '';
              let description = '';
              let attributes = [];
              
              if (uri) {
                try {
                  safeConsole.log('🔗 Fetching NFT metadata from URI:', uri);
                  
                  let response;
                  let metadata;
                  
                  // Use proxy in development to avoid CORS issues
                  // Direct fetch
                  response = await fetch(uri);
                  if (response.ok) {
                    metadata = await response.json();
                    safeConsole.log('✅ NFT metadata fetched');
                  }
                  
                  if (metadata) {
                    const rawImageUrl = metadata.image || metadata.image_url || '';
                    imageUrl = convertIpfsUrl(rawImageUrl);
                    description = metadata.description || '';
                    attributes = metadata.attributes || [];
                    safeConsole.log('✅ NFT metadata processed successfully:', { 
                      rawImageUrl, 
                      convertedImageUrl: imageUrl, 
                      description: description?.slice(0, 50) 
                    });
                  } else {
                    safeConsole.error('❌ Failed to fetch NFT metadata, no data received');
                  }
                } catch (fetchError) {
                  safeConsole.error('❌ Failed to fetch NFT metadata from URI:', fetchError);
                }
              }
              
              return {
                mint: mintAddress,
                name: name || 'Unknown NFT',
                symbol: symbol || 'NFT',
                uri: uri,
                imageUrl: imageUrl,
                description: description,
                attributes: attributes,
                account: account.pubkey.toBase58()
              };
            }
          } catch (error) {
            safeConsole.error('Failed to fetch NFT metadata:', error);
            return null;
          }
        })
      );
      
      // Filter out failed NFTs and set state
      const validNfts = nftData.filter(nft => nft !== null);
      safeConsole.log(`✅ Successfully loaded ${validNfts.length} NFTs:`, validNfts);
      setNfts(validNfts);
      
      // Initialize loading states for new NFTs
      const newLoadingStates = {};
      validNfts.forEach(nft => {
        if (nft.imageUrl) {
          newLoadingStates[nft.mint] = true; // Start loading
        }
      });
      setNftImageLoading(prev => ({
        ...prev,
        ...newLoadingStates
      }));
      
    } catch (error) {
      safeConsole.error('Failed to load NFTs:', error);
      setNfts([]);
    } finally {
      setNftLoading(false);
    }
  }, [selectedWallet, connection]);

  // Load NFTs when selected wallet changes (separate useEffect to avoid circular dependency)
  useEffect(() => {
    if (selectedWallet) {
      loadNfts();
    }
  }, [selectedWallet, loadNfts]);

  const loadUserWallet = useCallback(async () => {
    try {
      setWalletLoading(true);
      setReadyToShow(false);
      safeConsole.log('🔄 Loading user wallet for user:', appUser?.username);
      const response = await walletAPI.getWallet();
      safeConsole.log('📡 Wallet API response:', response.data);
      
      if (response.data.success && response.data.wallet) {
        // User has a wallet, set it
        safeConsole.log('✅ User has existing wallet:', response.data.wallet);
        setWallets([response.data.wallet]);
        setSelectedWallet(response.data.wallet);
        
        // Check if wallet needs migration
        if (response.data.needsMigration) {
          safeConsole.log('⚠️ Wallet needs migration to passkey system');
          // Show migration modal instead of toast
          setShowMigrationModal(true);
        }
      } else {
        // User doesn't have a wallet yet
        safeConsole.log('❌ User has no existing wallet');
        setWallets([]);
        setSelectedWallet(null);
      }
    } catch (error) {
      safeConsole.error('❌ Failed to load user wallet:', error);
      
      // Check if session has expired
      if (error.response?.status === 401) {
        handleSessionExpired();
        return;
      }
      
      setWallets([]);
      setSelectedWallet(null);
    } finally {
      setWalletLoading(false);
      setReadyToShow(true); // Now safe to show content
    }
  }, [appUser]); // Only depend on appUser, not loadUserWallet

  // Load saved wallets from backend API on component mount and when user changes
  useEffect(() => {
    // Only run once when component mounts and user is available
    if (appUser && appUser.id && !walletLoadedRef.current) {
      safeConsole.log('🔄 Loading wallet for user:', appUser.username);
      walletLoadedRef.current = true; // Mark as loaded
      loadUserWallet();
    }
  }, [appUser]); // Only depend on appUser, not loadUserWallet

  // Load balance and token accounts when selected wallet changes
  useEffect(() => {
    if (selectedWallet) {
      loadWalletBalance();
      loadTokenAccounts();
      // NFTs will be loaded in a separate useEffect to avoid circular dependency
    }
  }, [selectedWallet, loadWalletBalance, loadTokenAccounts]);

  const getTokenLogo = (mintAddress) => {
    const metadata = tokenMetadata[mintAddress];
    
    if (metadata && metadata.logo) {
      return (
        <img 
          src={metadata.logo} 
          alt={metadata.symbol || 'Token'} 
          className="w-12 h-12 rounded-xl"
          onError={(e) => {
            safeConsole.error('Failed to load token logo:', metadata.logo);
            e.target.style.display = 'none';
          }}
        />
      );
    }
    
    // Fallback to a generic token icon
    return (
      <div className="w-12 h-12 bg-gray-200 rounded-xl flex items-center justify-center">
        <span className="text-gray-500 text-xs font-medium">
          {metadata?.symbol ? metadata.symbol.charAt(0).toUpperCase() : 'T'}
        </span>
      </div>
    );
  };

  // Function to open NFT details modal
  const openNftDetailsModal = (nft) => {
    setSelectedNft(nft);
    setShowNftDetailsModal(true);
  };

  // Function to close NFT details modal
  const closeNftDetailsModal = () => {
    setShowNftDetailsModal(false);
    setSelectedNft(null);
  };

  // Function to open NFT send modal
  const openNftSendModal = (nft) => {
    setSelectedNft(nft);
    setNftSendFormData({
      recipientAddress: '',
      message: '',
      sendType: 'internal'
    });
    setShowNftSendModal(true);
    setShowNftDetailsModal(false); // Close details modal
  };

  // Function to handle NFT send confirmation (same as token sending)
  const handleNftSendConfirmation = () => {
    // Validate that selected NFT exists
    if (!selectedNft) {
      toast({
        title: "Error",
        description: "No NFT selected. Please try again.",
        variant: "destructive"
      });
      return;
    }

    // Validate form data first
    if (!nftSendFormData.recipientAddress) {
      toast({
        title: "Validation Error",
        description: "Please fill in all required fields",
        variant: "destructive"
      });
      return;
    }

    // Validate recipient based on send type
    if (nftSendFormData.sendType === 'internal') {
      // For internal users, validate username.xito format
      if (!nftSendFormData.recipientAddress.endsWith('.xito')) {
        toast({
          title: "Invalid Username",
          description: "Please enter username in the correct format (e.g., john.xito)",
          variant: "destructive"
        });
        return;
      }
    } else {
      // For external wallets, validate Solana address format
      try {
        new PublicKey(nftSendFormData.recipientAddress);
      } catch (error) {
        toast({
          title: "Invalid Address",
          description: "Please enter a valid Solana wallet address",
          variant: "destructive"
        });
        return;
      }
    }

    // Check if sending to self (for both internal and external)
    if (nftSendFormData.recipientAddress === selectedWallet.publicKey) {
      toast({
        title: "Invalid Recipient",
        description: "Cannot send NFT to yourself",
        variant: "destructive"
      });
      return;
    }

    // Set confirmation data and show confirmation modal
    setNftSendConfirmationData({
      recipient: nftSendFormData.recipientAddress,
      nftName: selectedNft.name,
      nftSymbol: selectedNft.symbol,
      sendType: nftSendFormData.sendType,
      message: nftSendFormData.message,
      platformFee: '0.001 SOL',
      networkFee: 0.000005,
      totalFee: '0.001005 SOL'
    });
    setShowNftSendConfirmation(true);
  };

  // Function to close NFT send modal
  const closeNftSendModal = () => {
    setShowNftSendModal(false);
    setNftSending(false);
    setNftSendSuccess(false); // Reset success state (same as token sending)
    setShowNftSendConfirmation(false);
    // Reset form data
    setNftSendFormData({
      recipientAddress: '',
      message: '',
      sendType: 'internal'
    });
  };

  // Function to close NFT confirmation modal (same as token sending)
  const closeNftSendConfirmation = () => {
    // If transaction was successful, trigger manual refresh after closing
    if (nftSendSuccess) {
      // Trigger manual refresh to update NFTs from blockchain
      // Small delay to ensure modal closes first and user sees the refresh button state
      setTimeout(() => {
        refreshNfts(false); // Don't show toast for automatic refresh
      }, 200); // Delay to ensure modal closes first
    }
    
    setShowNftSendConfirmation(false);
    setNftSending(false);
    setNftSendSuccess(false);
  };

  // Function to handle NFT send form changes
  const handleNftSendFormChange = (field, value) => {
    setNftSendFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  // Function to validate NFT recipient
  const validateNftRecipient = async (recipientAddress, sendType) => {
    if (sendType === 'internal') {
      if (!recipientAddress.endsWith('.xito')) {
        return { valid: false, error: 'Internal transfers must use the correct format' };
      }
      
      const username = recipientAddress.replace('.xito', '');
      if (username === appUser?.username) {
        return { valid: false, error: 'Cannot send NFT to yourself' };
      }
      
      try {
        const validation = await validateInternalRecipient(recipientAddress);
        return validation;
      } catch (error) {
        return { valid: false, error: 'Failed to validate username' };
      }
    } else {
      try {
        new PublicKey(recipientAddress);
        return { valid: true };
      } catch (error) {
        return { valid: false, error: 'Invalid Solana wallet address' };
      }
    }
  };

  // Function to send NFT
  const sendNft = async (passkey) => {
    if (!selectedNft || nftSending) return;
    
    try {
      setNftSending(true);
      
      // Validate recipient
      const validation = await validateNftRecipient(nftSendFormData.recipientAddress, nftSendFormData.sendType);
      if (!validation.valid) {
        toast({
          title: "Invalid Recipient",
          description: validation.error,
          variant: "destructive"
        });
        return;
      }

      // Generate message for transaction identification (similar to token sending)
      const message = `Send NFT ${selectedNft.name} (${selectedNft.mint}) to ${nftSendFormData.recipientAddress}\nTimestamp: ${Date.now()}`;
      
      // Send NFT via API
      const response = await walletAPI.sendNft(
        nftSendFormData.recipientAddress,
        selectedNft.mint,
        passkey,
        message, // Use generated message instead of user input
        nftSendFormData.sendType
      );

      if (response.data.success) {
        toast({
          title: "NFT Sent Successfully!",
        });

        // Set success state (same as token sending)
        setNftSendSuccess(true);

        // Close the passkey modal immediately for better UX (same as token sending)
        setShowMigrationModal(false);

        // Update NFT list immediately for instant feedback (same as token sending)
        // Remove the sent NFT from the local state immediately
        setNfts(prev => prev.filter(nft => nft.mint !== selectedNft.mint));

        // Auto-close success state after 5 seconds (same as token sending)
        setTimeout(() => {
          setNftSendSuccess(false);
          closeNftSendModal();
        }, 5000);
      }
    } catch (error) {
      safeConsole.error('Send NFT error:', error);
      
      let errorMessage = 'Failed to send NFT. Please try again.';
      if (error.response?.data?.error) {
        errorMessage = error.response.data.error;
      } else if (error.response?.data?.code === 'INCORRECT_PASSKEY') {
        errorMessage = 'Incorrect passkey. Please try again.';
      } else if (error.response?.data?.code === 'INVALID_PASSKEY_FORMAT') {
        errorMessage = 'Passkey must be exactly 6 digits.';
      } else if (error.message) {
        errorMessage = error.message;
      }

      toast({
        title: "Send Failed",
        description: errorMessage,
        variant: "destructive"
      });
      
      // Close the passkey modal on error
      setShowMigrationModal(false);
    } finally {
      setNftSending(false);
    }
  };

  // Function to refresh NFTs independently
  const refreshNfts = useCallback(async (showToast = true) => {
    if (!selectedWallet) return;
    
    try {
      setNftLoading(true);
      await loadNfts();
      if (showToast) {
        toast({
          title: "NFTs Refreshed",
          description: "Collectibles have been updated",
        });
      }
    } catch (error) {
      safeConsole.error('Failed to refresh NFTs:', error);
      if (showToast) {
        toast({
          title: "NFT Refresh Failed",
          description: "Failed to refresh collectibles. Please try again.",
          variant: "destructive"
        });
      }
    } finally {
      setNftLoading(false);
    }
  }, [selectedWallet, loadNfts, toast]);

  // Function to handle NFT image loading state
  const handleNftImageLoad = (nftMint) => {
    setNftImageLoading(prev => ({
      ...prev,
      [nftMint]: false
    }));
    // Clear any previous error state
    setNftImageErrors(prev => ({
      ...prev,
      [nftMint]: false
    }));
  };

  // Function to handle NFT image error with fallback
  const handleNftImageError = (nftMint) => {
    const nft = nfts.find(n => n.mint === nftMint);
    if (nft?.imageUrl) {
      // Try alternative IPFS gateways as fallback
      const alternativeGateways = [
        'https://ipfs.io/ipfs/',
        'https://cloudflare-ipfs.com/ipfs/',
        'https://dweb.link/ipfs/'
      ];
      
      // Extract IPFS hash from current URL
      const currentUrl = nft.imageUrl;
      let ipfsHash = '';
      
      if (currentUrl.includes('/ipfs/')) {
        ipfsHash = currentUrl.split('/ipfs/')[1];
      } else if (currentUrl.startsWith('ipfs://')) {
        ipfsHash = currentUrl.replace('ipfs://', '');
      }
      
      if (ipfsHash) {
        // Try next gateway
        const currentGateway = currentUrl.split('/ipfs/')[0] + '/ipfs/';
        const currentIndex = alternativeGateways.findIndex(gateway => currentGateway.includes(gateway.replace('https://', '').replace('/ipfs/', '')));
        const nextIndex = (currentIndex + 1) % alternativeGateways.length;
        const nextUrl = alternativeGateways[nextIndex] + ipfsHash;
        
        safeConsole.log(`🔄 Trying alternative IPFS gateway: ${nextUrl}`);
        
        // Update NFT with new URL
        setNfts(prevNfts => 
          prevNfts.map(n => 
            n.mint === nftMint ? { ...n, imageUrl: nextUrl } : n
          )
        );
        return; // Don't set loading to false yet, let it try the new URL
      }
    }
    
    safeConsole.error('Failed to load NFT image for mint:', nftMint);
    setNftImageLoading(prev => ({
      ...prev,
      [nftMint]: false
    }));
    setNftImageErrors(prev => ({
      ...prev,
      [nftMint]: true
    }));
  };

  // Convert IPFS URLs to HTTP gateway URLs
  const convertIpfsUrl = (url) => {
    if (!url) return '';
    
    // Handle different IPFS URL formats
    if (url.startsWith('ipfs://')) {
      const hash = url.replace('ipfs://', '');
      return `https://gateway.pinata.cloud/ipfs/${hash}`;
    }
    
    // Handle IPFS hash without protocol
    if (url.match(/^Qm[a-zA-Z0-9]{44}$/) || url.match(/^ba[a-zA-Z0-9]{57}$/)) {
      return `https://gateway.pinata.cloud/ipfs/${url}`;
    }
    
    // Handle other IPFS gateway URLs
    if (url.includes('ipfs.io/ipfs/') || url.includes('cloudflare-ipfs.com/ipfs/')) {
      const hash = url.split('/ipfs/')[1];
      return `https://gateway.pinata.cloud/ipfs/${hash}`;
    }
    
    // Return original URL for HTTP/HTTPS URLs
    return url;
  };

  const openCreateModal = () => {
    // Check if user already has a wallet
    if (wallets.length > 0 && selectedWallet) {
      toast({
        title: "Wallet Already Exists",
        variant: "destructive"
      });
      return;
    }
    
    setShowCreateModal(true);
    setModalStep('instructions');
    setNewWallet(null);
  };

  const closeCreateModal = () => {
    setShowCreateModal(false);
    setModalStep('instructions');
    setNewWallet(null);
  };

  const createNewWallet = async () => {
    // Open the modal for wallet creation instead of using prompt
    openCreateWalletModal();
  };

  // Function to actually create the wallet with passkey from modal
  const createWalletWithPasskey = async (passkey) => {
    try {
      safeConsole.log('🔄 Creating new wallet for user:', appUser?.username);
      setMigrationStep('processing');
      
      // Create wallet through backend API with passkey
      const response = await walletAPI.createWallet(passkey);
      safeConsole.log('📡 Create wallet API response:', response.data);
      
      if (response.data.success) {
        const wallet = response.data.wallet;
        safeConsole.log('✅ Wallet created successfully:', wallet);
      setNewWallet(wallet);
        setMigrationStep('success');
      } else {
        throw new Error(response.data.error || 'Failed to create wallet');
      }
      
    } catch (error) {
      safeConsole.error('Failed to create wallet:', error);
      
      let errorMessage = 'Failed to create wallet. Please try again.';
      
      if (error.response?.data?.code === 'USERNAME_TASK_REQUIRED') {
        errorMessage = 'You must complete the username task before creating a wallet. Please go to the dashboard and set your username first.';
        toast({
          title: "Username Task Required",
          description: errorMessage,
          variant: "destructive"
        });
        
        // Redirect to dashboard to complete username task
        setTimeout(() => {
          navigate('/dashboard');
        }, 3000);
      } else if (error.response?.data?.code === 'PASSKEY_REQUIRED') {
        errorMessage = 'Passkey is required to create a wallet.';
      } else if (error.response?.data?.code === 'INVALID_PASSKEY_FORMAT') {
        errorMessage = 'Passkey must be exactly 6 digits.';
      } else if (error.response?.data?.code === 'WALLET_ALREADY_EXISTS') {
        errorMessage = 'You already have a wallet.';
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      toast({
        title: "Wallet Creation Failed",
        description: errorMessage,
        variant: "destructive"
      });
      
      setMigrationStep('info');
    }
  };

  const finalizeWalletCreation = () => {
    if (newWallet) {
      // Set the wallet immediately in state
      setWallets([newWallet]);
      setSelectedWallet(newWallet);
      
      // Also refresh from backend to ensure consistency
      loadUserWallet();
      
      toast({
        title: "Wallet Created!",
      });
      
      closeCreateModal();
    }
  };

  const openTokenDetailsModal = (token) => {
    setSelectedTokenDetails(token);
    setShowTokenDetailsModal(true);
    
    // Fetch chart data for SOL when modal opens
    if (token.mint === 'So11111111111111111111111111111111111111112') {
      fetchChartData('solana', selectedTimeframe);
    }
  };

  const fetchChartData = async (coinId, timeframe) => {
    setLoadingChart(true);
    try {
      const response = await cryptoAPI.getHistorical(coinId, timeframe);
      
      safeConsole.log('Chart API Response:', response.data);
      
      if (response.data.success) {
        const chartDataStructure = {
          data: {
            coin: coinId,
            timeframe: timeframe,
            prices: response.data.data.prices,
            statistics: response.data.data.statistics
          },
          metadata: {
            source: 'coingecko',
            timestamp: new Date()
          }
        };
        
        safeConsole.log('Setting chart data:', chartDataStructure);
        setChartData(chartDataStructure);
      } else {
        throw new Error(response.data.error || 'Failed to fetch chart data');
      }
    } catch (error) {
      safeConsole.error('Failed to fetch chart data:', error);
      setChartData(null);
    } finally {
      setLoadingChart(false);
    }
  };

  const closeTokenDetailsModal = () => {
    setShowTokenDetailsModal(false);
    setSelectedTokenDetails(null);
    setChartData(null);
    setSelectedTimeframe('1d');
  };

  const formatBalance = (balance) => {
    if (!balance || balance === 0) return '0.00';
    
    if (balance >= 1000000000) {
      return (balance / 1000000000).toFixed(2) + 'B';
    } else if (balance >= 1000000) {
      return (balance / 1000000).toFixed(2) + 'M';
    } else if (balance >= 1000) {
      return (balance / 1000).toFixed(2) + 'K';
    } else {
      return balance.toFixed(2);
    }
  };

  const handleSendFromModal = () => {
    if (!selectedTokenDetails) return;
    
    // Check if wallet needs migration
    if (selectedWallet?.needsMigration) {
      toast({
        title: "Wallet Migration Required",
        description: "Please migrate your wallet to the new security system before sending tokens.",
        variant: "destructive"
      });
      return;
    }
    
    setSendFormData({
      recipientAddress: '',
      amount: '',
      tokenMint: selectedTokenDetails.mint,
      message: '',
      sendType: 'internal' // 'internal' or 'external'
    });
    
    setShowTokenDetailsModal(false);
    setShowSendModal(true);
  };

  const copyToClipboard = async (text, type) => {
    try {
      await navigator.clipboard.writeText(text);
      toast({
        title: `${type} Copied!`,
      });
    } catch (error) {
      toast({
        title: "Copy Failed",
        variant: "destructive"
      });
    }
  };

  const exportWallet = (wallet, format) => {
    try {
      let exportData;
      let filename;
      
      if (format === 'json') {
        exportData = JSON.stringify({
          publicKey: wallet.publicKey,
          privateKey: wallet.privateKey,
          name: wallet.name,
          createdAt: wallet.createdAt
        }, null, 2);
        filename = `${wallet.name}_${wallet.publicKey.slice(0, 8)}.json`;
      } else if (format === 'base58') {
        exportData = wallet.privateKey;
        filename = `${wallet.name}_${wallet.publicKey.slice(0, 8)}.txt`;
      }
      
      const blob = new Blob([exportData], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      
      toast({
        title: "Wallet Exported!",
      });
      
    } catch (error) {
      safeConsole.error('Failed to export wallet:', error);
      toast({
        title: "Export Failed",
        variant: "destructive"
      });
    }
  };







    const exportPrivateKey = async () => {
    if (!selectedWallet) return;
    
    // Check if wallet needs migration
    if (selectedWallet.needsMigration) {
      toast({
        title: "Wallet Migration Required",
        description: "Please migrate your wallet to the new security system before exporting the private key.",
        variant: "destructive"
      });
      return;
    }
    
    // Open the modal for private key export instead of using prompt
    setModalType('export');
    setMigrationStep('password');
    setPasskey('');
    setConfirmPasskey('');
    setShowMigrationModal(true);
  };

  // Function to copy private key to clipboard
  const copyPrivateKeyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(exportedPrivateKey);
      toast({
        title: "Private Key Copied!",
        description: "Private key has been copied to your clipboard",
      });
    } catch (error) {
      safeConsole.error('Failed to copy private key:', error);
      toast({
        title: "Copy Failed",
        description: "Failed to copy private key to clipboard",
        variant: "destructive"
      });
    }
  };

  // Function to download private key file
  const downloadPrivateKeyFile = () => {
    try {
      const dataStr = `Private Key: ${exportedPrivateKey}\nPublic Key: ${selectedWallet.publicKey}\nWallet Name: ${selectedWallet.name}`;
      const dataBlob = new Blob([dataStr], { type: 'text/plain' });
      const url = URL.createObjectURL(dataBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${selectedWallet.name}_private_key.txt`;
      link.click();
      URL.revokeObjectURL(url);
      
      toast({
        title: "Private Key Downloaded!",
        description: "Private key file has been downloaded successfully",
      });
    } catch (error) {
      safeConsole.error('Failed to download private key file:', error);
      toast({
        title: "Download Failed",
        description: "Failed to download private key file",
        variant: "destructive"
      });
    }
  };

  // Function to actually export the private key with passkey from modal
  const exportPrivateKeyWithPasskey = async (passkey) => {
    try {
      setMigrationStep('processing');
      
      // Call backend API to decrypt and export private key
      const response = await walletAPI.exportPrivateKey(passkey);
      
      if (response.data.success) {
        const privateKey = response.data.privateKey;
        
        // Store private key in state for display in modal
        setExportedPrivateKey(privateKey);
        setShowPrivateKey(false); // Start with hidden state
        setMigrationStep('success');
      }
      
    } catch (error) {
      safeConsole.error('Failed to export private key:', error);
      
      // Check if session has expired
      if (error.response?.status === 401) {
        handleSessionExpired();
        return;
      }
      
      let errorMessage = 'Failed to export private key. Please try again.';
      if (error.response?.data?.code === 'INCORRECT_PASSKEY') {
        errorMessage = 'Incorrect passkey. Please try again.';
      } else if (error.response?.data?.code === 'PASSKEY_REQUIRED') {
        errorMessage = 'Passkey is required to export private key.';
      } else if (error.response?.data?.code === 'INVALID_PASSKEY_FORMAT') {
        errorMessage = 'Passkey must be exactly 6 digits.';
      } else if (error.response?.data?.error) {
        errorMessage = error.response.data.error;
      }
      
      toast({
        title: "Export Failed",
        description: errorMessage,
        variant: "destructive"
      });
      
      setMigrationStep('password');
    }
  };

  const handleReceive = () => {
    if (selectedWallet) {
      setShowReceiveModal(true);
    }
  };

  const closeReceiveModal = () => {
    setShowReceiveModal(false);
  };

  const copyWalletAddress = () => {
    if (selectedWallet) {
      navigator.clipboard.writeText(selectedWallet.publicKey);
      toast({
        title: "Address Copied!",
      });
    }
  };

  const openSendModal = () => {
    // Check if wallet needs migration
    if (selectedWallet?.needsMigration) {
      toast({
        title: "Wallet Migration Required",
        description: "Please migrate your wallet to the new security system before sending tokens.",
        variant: "destructive"
      });
      return;
    }
    
    setShowSendModal(true);
    setSendFormData({
      recipientAddress: '',
      amount: '',
      tokenMint: '',
      message: '',
      sendType: 'internal' // 'internal' or 'external'
    });
  };

  const closeSendModal = () => {
    // Prevent closing while transaction is in progress
    if (sending) {
      return;
    }
    
    // If transaction was successful, trigger manual refresh after closing
    if (sendSuccess) {
      // Trigger manual refresh to update balances from blockchain
      // Small delay to ensure modal closes first and user sees the refresh button state
      setTimeout(() => {
        refreshBalances(false); // Don't show toast for automatic refresh
      }, 200); // Delay to ensure modal closes first
    }
    
    setShowSendModal(false);
    setSending(false);
    setSendSuccess(false);
    setShowSendConfirmation(false);
    
    // Reset form data
    setSendFormData({
      recipientAddress: '',
      amount: '',
      tokenMint: '',
      message: '',
      sendType: 'internal'
    });
  };

  const handleSendConfirmation = () => {
    // Validate form data first
    if (!sendFormData.recipientAddress || !sendFormData.amount) {
      toast({
        title: "Validation Error",
        description: "Please fill in all required fields",
        variant: "destructive"
      });
      return;
    }

    if (parseFloat(sendFormData.amount) <= 0) {
      toast({
        title: "Invalid Amount",
        description: "Amount must be greater than 0",
        variant: "destructive"
      });
      return;
    }

    // Validate recipient based on send type
    if (sendFormData.sendType === 'internal') {
      // For internal users, validate username.xito format
      if (!sendFormData.recipientAddress || !sendFormData.recipientAddress.endsWith('.xito')) {
        toast({
          title: "Invalid Username",
          description: "Please enter username in the correct format (e.g., john.xito)",
          variant: "destructive"
        });
        return;
      }
    } else {
      // For external wallets, validate Solana address format
    try {
      new PublicKey(sendFormData.recipientAddress);
    } catch (error) {
      toast({
        title: "Invalid Address",
        description: "Please enter a valid Solana wallet address",
        variant: "destructive"
      });
      return;
      }
    }

    // Check if sending to self (for both internal and external)
    if (sendFormData.recipientAddress === selectedWallet.publicKey) {
      toast({
        title: "Invalid Recipient",
        description: "Cannot send tokens to yourself",
        variant: "destructive"
      });
      return;
    }

    // Check if user has sufficient balance
    safeConsole.log('🔍 Balance check debug:', {
      tokenMint: sendFormData.tokenMint,
      tokenMintType: typeof sendFormData.tokenMint,
      tokenMintTruthy: !!sendFormData.tokenMint,
      amount: sendFormData.amount,
      walletBalance: walletBalance
    });
    
    // Check if this is SOL (either native SOL or wrapped SOL)
    const isSOL = !sendFormData.tokenMint || sendFormData.tokenMint === 'So11111111111111111111111111111111111111112';
    
    if (sendFormData.tokenMint && !isSOL) {
      // Check SPL token balance (excluding SOL)
      safeConsole.log('🔍 Checking SPL token balance for:', sendFormData.tokenMint);
      const tokenAccount = tokenAccounts.find(t => t.mint === sendFormData.tokenMint);
      if (!tokenAccount) {
        toast({
          title: "Token Account Not Found",
          description: "Token account not found. Please refresh and try again.",
          variant: "destructive"
        });
        return;
      }
      
      const availableBalance = parseFloat(tokenAccount.balance);
      const requestedAmount = parseFloat(sendFormData.amount);
      
      safeConsole.log('🔍 SPL token balance check:', {
        available: availableBalance,
        requested: requestedAmount,
        sufficient: availableBalance >= requestedAmount
      });
      
      if (availableBalance < requestedAmount) {
        toast({
          title: "Insufficient Token Balance",
          variant: "destructive"
        });
        return;
      }
    } else {
      // Check SOL balance (leave some for fees) - for both native and wrapped SOL
      safeConsole.log('🔍 Checking SOL balance (native or wrapped)');
      const solBalance = walletBalance;
      const sendAmount = parseFloat(sendFormData.amount);
      const estimatedFee = 0.000005; // Estimated transaction fee
      
      safeConsole.log('🔍 SOL balance check:', {
        available: solBalance,
        requested: sendAmount,
        fee: estimatedFee,
        totalRequired: sendAmount + estimatedFee,
        sufficient: solBalance >= (sendAmount + estimatedFee)
      });
      
      if (solBalance < (sendAmount + estimatedFee)) {
        toast({
          title: "Insufficient SOL",
          variant: "destructive"
        });
        return;
      }
    }

    // Show confirmation
    setSendConfirmationData({
      recipient: sendFormData.sendType === 'internal' ? 
        sendFormData.recipientAddress : 
        sendFormData.recipientAddress,
      amount: sendFormData.amount,
      tokenType: isSOL ? 'SOL' : 
                        (tokenMetadata[sendFormData.tokenMint]?.symbol || sendFormData.tokenMint.slice(0, 8) + '...'),
      message: sendFormData.message,
      estimatedFee: isSOL ? 0.000005 : 0.000005,
      platformFee: isSOL ? (parseFloat(sendFormData.amount) * 0.001).toFixed(6) + ' SOL' : (parseFloat(sendFormData.amount) * 0.001).toFixed(6) + ' tokens',
      totalFee: isSOL ? (parseFloat(sendFormData.amount) * 0.001 + 0.000005).toFixed(6) + ' SOL' : (parseFloat(sendFormData.amount) * 0.001).toFixed(6) + ' tokens',
      sendType: sendFormData.sendType
    });
    setShowSendConfirmation(true);
  };

  const handleSendFormChange = (field, value) => {
    setSendFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  // Function to validate internal transfer recipient
  const validateInternalRecipient = async (username) => {
    if (!username.endsWith('.xito')) {
      return { valid: false, error: 'Username must end with .xito' };
    }
    
    const cleanUsername = username.replace('.xito', '');
    if (cleanUsername === appUser?.username) {
      return { valid: false, error: 'Cannot send tokens to yourself' };
    }
    
    try {
      // Validate username exists and has wallet via API
      const response = await walletAPI.validateUsername(username);
      if (response.data.success) {
        return { valid: true };
      } else {
        return { valid: false, error: response.data.error || 'Username validation failed' };
      }
    } catch (error) {
      if (error.response?.status === 404) {
        return { valid: false, error: `User ${username} not found` };
      } else if (error.response?.status === 400) {
        return { valid: false, error: error.response.data.error || 'Username validation failed' };
      } else {
        return { valid: false, error: 'Failed to validate username. Please try again.' };
      }
    }
  };

  const sendTokens = async () => {
    // Prevent multiple executions
    if (sending) {
      return;
    }

    if (!selectedWallet) {
      toast({
        title: "Error",
        description: "No project wallet found. Please create a wallet first.",
        variant: "destructive"
      });
      return;
    }

    // Check if wallet needs migration
    if (selectedWallet.needsMigration) {
      toast({
        title: "Wallet Migration Required",
        description: "Please migrate your wallet to the new security system before sending tokens.",
        variant: "destructive"
      });
      return;
    }

    // Validate form data
    if (!sendFormData.recipientAddress || !sendFormData.amount) {
      toast({
        title: "Validation Error",
        description: "Please fill in all required fields",
        variant: "destructive"
      });
      return;
    }

    if (parseFloat(sendFormData.amount) <= 0) {
      toast({
        title: "Invalid Amount",
        description: "Amount must be greater than 0",
        variant: "destructive"
      });
      return;
    }

    // Validate recipient based on send type
    if (sendFormData.sendType === 'internal') {
      // Internal transfer - validate username.xito format
      if (!sendFormData.recipientAddress.endsWith('.xito')) {
        toast({
          title: "Invalid Username",
          description: "Internal transfers must use the correct format (e.g., john.xito)",
          variant: "destructive"
        });
        return;
      }
      
      // Check if username is not the current user
      const username = sendFormData.recipientAddress.replace('.xito', '');
      if (username === appUser?.username) {
        toast({
          title: "Invalid Recipient",
          description: "Cannot send tokens to yourself",
          variant: "destructive"
        });
        return;
      }
      
      // Validate username exists and has wallet
      try {
        setValidatingUsername(true);
        const validation = await validateInternalRecipient(sendFormData.recipientAddress);
        if (!validation.valid) {
          toast({
            title: "Invalid Recipient",
            description: validation.error,
            variant: "destructive"
          });
          return;
        }
      } catch (error) {
        toast({
          title: "Validation Error",
          description: "Failed to validate username. Please try again.",
          variant: "destructive"
        });
        return;
      } finally {
        setValidatingUsername(false);
      }
    } else {
      // External transfer - validate Solana address format
    try {
      new PublicKey(sendFormData.recipientAddress);
    } catch (error) {
      toast({
        title: "Invalid Address",
        description: "Please enter a valid Solana wallet address",
        variant: "destructive"
      });
      return;
    }

    // Check if sending to self
    if (sendFormData.recipientAddress === selectedWallet.publicKey) {
      toast({
        title: "Invalid Recipient",
        description: "Cannot send tokens to yourself",
        variant: "destructive"
      });
      return;
      }
    }



    // Check if user has sufficient balance
    safeConsole.log('🔍 Balance check debug:', {
      tokenMint: sendFormData.tokenMint,
      tokenMintType: typeof sendFormData.tokenMint,
      tokenMintTruthy: !!sendFormData.tokenMint,
      amount: sendFormData.amount,
      walletBalance: walletBalance
    });
    
    // Check if this is SOL (either native SOL or wrapped SOL)
    const isSOL = !sendFormData.tokenMint || sendFormData.tokenMint === 'So11111111111111111111111111111111111111112';
    
    if (sendFormData.tokenMint && !isSOL) {
      // Check SPL token balance (excluding SOL)
      safeConsole.log('🔍 Checking SPL token balance for:', sendFormData.tokenMint);
      const tokenAccount = tokenAccounts.find(t => t.mint === sendFormData.tokenMint);
      if (!tokenAccount) {
        toast({
          title: "Token Account Not Found",
          description: "Token account not found. Please refresh and try again.",
          variant: "destructive"
        });
        return;
      }
      
      const availableBalance = parseFloat(tokenAccount.balance);
      const requestedAmount = parseFloat(sendFormData.amount);
      
      safeConsole.log('🔍 SPL token balance check:', {
        available: availableBalance,
        requested: requestedAmount,
        sufficient: availableBalance >= requestedAmount
      });
      
      if (availableBalance < requestedAmount) {
        toast({
          title: "Insufficient Token Balance",
          description: `You don't have enough tokens. Available: ${formatBalance(availableBalance)}, Requested: ${formatBalance(requestedAmount)}`,
          variant: "destructive"
        });
        return;
      }
    } else {
      // Check SOL balance (leave some for fees) - for both native and wrapped SOL
      safeConsole.log('🔍 Checking SOL balance (native or wrapped)');
      const solBalance = walletBalance;
      const sendAmount = parseFloat(sendFormData.amount);
      const estimatedFee = 0.000005; // Estimated transaction fee
      
      safeConsole.log('🔍 SOL balance check:', {
        available: solBalance,
        requested: sendAmount,
        fee: estimatedFee,
        totalRequired: sendAmount + estimatedFee,
        sufficient: solBalance >= (sendAmount + estimatedFee)
      });
      
      if (solBalance < (sendAmount + estimatedFee)) {
        toast({
          title: "Insufficient SOL",
          variant: "destructive"
        });
        return;
      }
    }

    // Open the modal for sending tokens instead of using prompt
    setPreviousModalType('send');
    setModalType('send');
    setMigrationStep('password');
    setPasskey('');
    setConfirmPasskey('');
    setShowMigrationModal(true);
  };

  // Function to actually send tokens with passkey from modal
  const sendTokensWithPasskey = async (passkey) => {
    try {
      setSending(true);

      // Generate message for transaction identification
      const isSOLForMessage = !sendFormData.tokenMint || sendFormData.tokenMint === 'So11111111111111111111111111111111111111112';
      const message = `Send ${sendFormData.amount} ${isSOLForMessage ? 'SOL' : sendFormData.tokenMint} to ${sendFormData.recipientAddress}\nTimestamp: ${Date.now()}`;
      
      // Send tokens via API with passkey
      const isSOLForAPI = !sendFormData.tokenMint || sendFormData.tokenMint === 'So11111111111111111111111111111111111111112';
      const response = await walletAPI.sendTokens(
        sendFormData.recipientAddress,
        parseFloat(sendFormData.amount),
        isSOLForAPI ? null : sendFormData.tokenMint, // Send null for SOL (both native and wrapped)
        passkey,
        message, // Use the generated message instead of empty sendFormData.message
        sendFormData.sendType
      );

      if (response.data.success) {
        const isSOLForToast = !sendFormData.tokenMint || sendFormData.tokenMint === 'So11111111111111111111111111111111111111112';
        const tokenSymbol = isSOLForToast ? 'SOL' : (tokenMetadata[sendFormData.tokenMint]?.symbol || 'tokens');
        
        toast({
          title: "Transaction Successful!",
        });

        // Set success state
        setSendSuccess(true);

        // Close the passkey modal immediately for better UX
        setShowMigrationModal(false);

        // Update balance immediately for instant feedback
        const isSOL = !sendFormData.tokenMint || sendFormData.tokenMint === 'So11111111111111111111111111111111111111112';
        if (isSOL) {
          // Update SOL balance immediately (account for estimated fees)
          const estimatedFee = 0.000005; // Estimated transaction fee
          const totalDeduction = parseFloat(sendFormData.amount) + estimatedFee;
          const newBalance = walletBalance - totalDeduction;
          setWalletBalance(Math.max(0, newBalance));
        } else {
          // Update token balance immediately
          setTokenAccounts(prev => prev.map(token => 
            token.mint === sendFormData.tokenMint 
              ? { ...token, balance: Math.max(0, token.balance - parseFloat(sendFormData.amount)) }
              : token
          ));
        }

        // Manual refresh will be triggered when the modal closes
        // This ensures consistent behavior and visible refresh button state

        // Auto-close success state after 5 seconds
        setTimeout(() => {
          setSendSuccess(false);
        closeSendModal();
        }, 5000);
      }

    } catch (error) {
      safeConsole.error('Send tokens error:', error);
      
      // Check if session has expired
      if (error.response?.status === 401) {
        handleSessionExpired();
        return;
      }
      
      let errorMessage = 'Failed to send tokens. Please try again.';
      if (error.response?.data?.error) {
        errorMessage = error.response.data.error;
      } else if (error.response?.data?.code === 'INCORRECT_PASSKEY') {
        errorMessage = 'Incorrect passkey. Please try again.';
      } else if (error.response?.data?.code === 'INVALID_PASSKEY_FORMAT') {
        errorMessage = 'Passkey must be exactly 6 digits.';
      } else if (error.response?.data?.code === 'INSUFFICIENT_FUNDS') {
        errorMessage = error.response.data.error || 'Insufficient funds to complete the transaction';
      } else if (error.response?.data?.code === 'TRANSACTION_FAILED') {
        errorMessage = error.response.data.error || 'Transaction failed. Please try again.';
      } else if (error.message?.includes('User rejected')) {
        errorMessage = 'Transaction cancelled by user';
      } else if (error.message?.includes('insufficient funds')) {
        errorMessage = 'Insufficient funds to complete the transaction';
      } else if (error.message?.includes('invalid account')) {
        errorMessage = 'Wallet account error. Please refresh and try again.';
      } else if (error.message) {
        errorMessage = error.message;
      }

      toast({
        title: "Send Failed",
        description: errorMessage,
        variant: "destructive"
      });
      
      // Close the passkey modal on error
      setShowMigrationModal(false);
    } finally {
      setSending(false);
    }
  };

  const migrateWallet = async () => {
    if (!selectedWallet) return;
    
    try {
      // Use the passkey from state instead of prompt
      if (!passkey) {
        toast({
          title: "Migration Failed",
          description: "Passkey is required",
          variant: "destructive"
        });
        return;
      }
      
      // Call backend API to migrate wallet
      const response = await walletAPI.migrateWallet(passkey);
      
      if (response.data.success) {
        // Show success step in modal
        setMigrationStep('success');
        
        // Refresh wallet data
        loadUserWallet();
      }
      
    } catch (error) {
      safeConsole.error('Failed to migrate wallet:', error);
      
      // Check if session has expired
      if (error.response?.status === 401) {
        handleSessionExpired();
        return;
      }
      
      // Go back to password step on error
      setMigrationStep('password');
      
      let errorMessage = 'Failed to migrate wallet. Please try again.';
      if (error.response?.data?.code === 'ALREADY_MIGRATED') {
        errorMessage = 'Wallet is already migrated to the new system.';
      } else if (error.response?.data?.code === 'MIGRATION_ENCRYPTION_FAILED') {
        errorMessage = 'Failed to encrypt wallet during migration. Please try again.';
      } else if (error.response?.data?.error) {
        errorMessage = error.response.data.error;
      }
      
      toast({
        title: "Migration Failed",
        description: errorMessage,
        variant: "destructive"
      });
    }
  };

  return (
    <div className="min-h-screen relative overflow-hidden w-full bg-black">
      {/* Navigation */}
      <div className="relative z-[9999] w-full px-0 py-0">
        <Navbar />
      </div>
      
      {/* Main content with sidebar layout */}
      <div className="flex relative z-1 w-full mt-28 sm:mt-32">
        {/* Left Sidebar - Responsive and Collapsible */}
        <div className={`transition-all duration-300 ease-in-out fixed top-16 left-0 z-40 ${
          sidebarExpanded 
            ? 'w-64' // Expanded state - full width
            : 'w-12 sm:w-16' // Collapsed state - narrow on mobile, slightly wider on tablet+
        } bg-gradient-to-b from-slate-900/95 to-slate-800/95 backdrop-blur-xl border-r border-white/20 shadow-2xl hidden sm:block h-screen overflow-hidden`}>
          {/* Sidebar Navigation */}
          <nav className="p-2 sm:p-4 space-y-2 sm:space-y-4">
            {/* Toggle Button - Only show on larger screens */}
            <div className="hidden sm:block mb-4">
              <Button
                variant="ghost"
                onClick={() => setSidebarExpanded(!sidebarExpanded)}
                className="w-full justify-center text-white hover:bg-white/10 hover:text-white h-8 px-0"
                title={sidebarExpanded ? "Collapse Sidebar" : "Expand Sidebar"}
              >
                {sidebarExpanded ? (
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
                  </svg>
                ) : (
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 5l7 7-7 7M5 5l7 7-7 7" />
                  </svg>
                )}
              </Button>
            </div>

            {/* Dashboard Button */}
            <Button
              variant="ghost"
              onClick={() => navigate('/dashboard')}
              className="w-full justify-center text-white hover:bg-white/10 hover:text-white h-10 sm:h-12 px-0 group relative"
              title="Dashboard"
            >
              <div className="flex items-center space-x-3">
                <Home className="h-4 w-4 sm:h-5 sm:w-5" />
                {sidebarExpanded && (
                  <span className="text-white font-medium text-sm">Dashboard</span>
                )}
              </div>
              {/* Tooltip for collapsed state */}
              {!sidebarExpanded && (
                <div className="absolute left-full ml-2 px-2 py-1 bg-black text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none whitespace-nowrap z-50">
                  Dashboard
                </div>
              )}
            </Button>

            {/* Wallet Button - Current page (highlighted) */}
            <Button
              variant="ghost"
              onClick={() => navigate('/wallet')}
              className="w-full justify-center text-white bg-gradient-to-r from-purple-600/20 to-cyan-600/20 hover:from-purple-600/30 hover:to-cyan-600/30 h-10 sm:h-12 px-0 group relative"
              title="Wallet"
            >
              <div className="flex items-center space-x-3">
                <WalletIcon className="h-4 w-4 sm:h-5 sm:w-5" />
                {sidebarExpanded && (
                  <span className="text-white font-medium text-sm">Wallet</span>
                )}
              </div>
              {/* Tooltip for collapsed state */}
              {!sidebarExpanded && (
                <div className="absolute left-full ml-2 px-2 py-1 bg-black text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none whitespace-nowrap z-50">
                  Wallet
                </div>
              )}
            </Button>

            {/* XITO-AI Button */}
            <Button
              variant="ghost"
              onClick={() => navigate('/xito-ai')}
              className="w-full justify-center text-white hover:bg-white/10 hover:text-white h-10 sm:h-12 px-0 group relative"
              title="XITO-AI"
            >
              <div className="flex items-center space-x-3">
                <Bot className="h-4 w-4 sm:h-5 sm:w-5" />
                {sidebarExpanded && (
                  <span className="text-white font-medium text-sm">XITO-AI</span>
                )}
              </div>
              {/* Tooltip for collapsed state */}
              {!sidebarExpanded && (
                <div className="absolute left-full ml-2 px-2 py-1 bg-black text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none whitespace-nowrap z-50">
                  XITO-AI
                </div>
              )}
            </Button>

            {/* Games Button */}
            <Button
              variant="ghost"
              onClick={() => navigate('/games')}
              className="w-full justify-center text-white hover:bg-white/10 hover:text-white h-10 sm:h-12 px-0 group relative"
              title="Games"
            >
              <div className="flex items-center space-x-3">
                <svg className="h-4 w-4 sm:h-5 sm:w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.828 14.828a4 4 0 01-5.656 0M9 10h1m4 0h1m-6 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                {sidebarExpanded && (
                  <span className="text-white font-medium text-sm">Games</span>
                )}
              </div>
              {/* Tooltip for collapsed state */}
              {!sidebarExpanded && (
                <div className="absolute left-full ml-2 px-2 py-1 bg-black text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none whitespace-nowrap z-50">
                  Games
                </div>
              )}
            </Button>            

            {/* Launchpad Button */}
            <Button
              variant="ghost"
              onClick={() => navigate('/launchpad')}
              className="w-full justify-center text-white hover:bg-white/10 hover:text-white h-10 sm:h-12 px-0 group relative"
              title="Launchpad"
            >
              <div className="flex items-center space-x-3">
                <Rocket className="h-4 w-4 sm:h-5 sm:w-5" />
                {sidebarExpanded && (
                  <span className="text-white font-medium text-sm">Launchpad</span>
                )}
              </div>
              {/* Tooltip for collapsed state */}
              {!sidebarExpanded && (
                <div className="absolute left-full ml-2 px-2 py-1 bg-black text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none whitespace-nowrap z-50">
                  Launchpad
                </div>
              )}
            </Button>
          </nav>
        </div>
        
        {/* Main content area */}
        <div className={`flex-1 w-full px-2 sm:px-4 py-4 sm:py-6 transition-all duration-300 ${
          sidebarExpanded ? 'sm:ml-64' : 'sm:ml-12 sm:ml-16'
        }`}>
          <div className={`mx-auto transition-all duration-300 ${
            sidebarExpanded ? 'max-w-4xl' : 'max-w-screen-lg'
          }`}>

          {/* Loading State */}
          {walletLoading && (
            <div className="flex items-center justify-center py-20">
              <div className="text-center">
                <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-500 mx-auto mb-4"></div>
                <h3 className="text-white text-xl font-semibold mb-2">Loading Wallet</h3>
                <p className="text-gray-400 text-sm">
                  {appUser === undefined || appUser === null
                    ? "Please wait while we check your authentication status..."
                    : !appUser.id || !appUser.username
                      ? "Please wait while we load your user data..."
                      : appUser && appUser.id 
                        ? "Please wait while we fetch your wallet data..." 
                        : "Please wait while we verify your authentication..."
                  }
                </p>
              </div>
            </div>
          )}

          {/* Main Content Card - Only show when not loading AND ready to show */}
          {!walletLoading && readyToShow && (
        <Card className="bg-gradient-to-br from-gray-900/50 to-gray-800/50 border border-white/20 backdrop-blur-sm">
          <CardContent className="p-6">
            {/* Greeting - Only show if wallet exists */}
            {wallets.length > 0 && selectedWallet && appUser && (
              <div className="mb-4 -mt-5 flex items-center justify-between">
                <p className="text-gray-300 text-2xl font-medium">
                  {appUser.username}.xito
                </p>
                <Button
                  onClick={exportPrivateKey}
                  className="bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-700 hover:to-cyan-700 text-white font-semibold rounded-lg transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-105 h-8 w-8 sm:h-10 sm:w-10 p-0"
                  title="Wallet Settings"
                >
                  <Settings className="w-4 h-4 sm:w-5 sm:h-5" />
                </Button>
              </div>
            )}

                {/* Migration Warning - Show if wallet needs migration */}
                {wallets.length > 0 && selectedWallet && selectedWallet.needsMigration && (
              <div className="mb-6">
                    <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg p-4">
                      <div className="flex items-start space-x-3">
                        <AlertTriangle className="h-5 w-5 text-amber-400 mt-0.5 flex-shrink-0" />
                        <div className="flex-1">
                          <h3 className="text-amber-400 font-medium mb-2">Wallet Security Update Required</h3>
                          <p className="text-amber-300 text-sm mb-3">
                            Please set up a passkey to encrypt your data and continue using your wallet.
                          </p>
                          <Button
                            onClick={() => setShowMigrationModal(true)}
                            className="bg-amber-600 hover:bg-amber-700 text-white font-medium px-4 py-2 rounded-lg transition-colors duration-200"
                          >
                            <Shield className="h-4 w-4 mr-2" />
                            Secure Wallet Now
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Create New Wallet - Only show if no wallet exists and user is authenticated */}
                {wallets.length === 0 && appUser && appUser.id && (
                <div className="mb-6">
                  {/* Username Task Requirement Message - Only show if user hasn't completed username task */}
                  {!appUser.username && (
                    <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg p-4 mb-4">
                      <div className="flex items-start space-x-3">
                        <AlertTriangle className="h-5 w-5 text-amber-400 mt-0.5 flex-shrink-0" />
                        <div className="flex-1">
                          <h4 className="text-amber-300 font-medium mb-1">Claim your XITO PROTOCOL ID first</h4>
                          <p className="text-amber-200 text-sm mb-3">
                            You must claim your XITO PROTOCOL ID before creating a wallet. Please go to the dashboard and claim your XITO PROTOCOL ID first.
                          </p>
                          <Button
                            onClick={() => navigate('/dashboard')}
                            className="bg-amber-600 hover:bg-amber-700 text-white text-sm px-4 py-2 rounded-lg transition-colors duration-200"
                          >
                            Go to Dashboard
                          </Button>
                        </div>
                      </div>
                    </div>
                  )}
                  
                  {/* Create XITO Wallet Section - Only show if user has completed username task */}
                  {appUser.username && (
                    <div className="bg-gradient-to-br from-blue-500/10 via-purple-500/10 to-indigo-500/10 border border-blue-400/30 rounded-lg p-6 backdrop-blur-sm">
                      <div className="flex flex-col items-center text-center space-y-4">
                        <div className="bg-gradient-to-r from-blue-500 to-purple-500 p-3 rounded-lg">
                          <WalletIcon className="h-7 w-7 text-white" />
                        </div>
                        <div className="max-w-md">
                          <h3 className="text-transparent bg-gradient-to-r from-blue-400 via-purple-400 to-indigo-400 bg-clip-text text-xl font-bold mb-3">
                            Create your XITO wallet
                          </h3>
                          <div className="space-y-3 mb-4">
                            <div className="flex items-center justify-center space-x-3">
                              <span className="text-blue-100 text-sm">Create a new Solana wallet for use on XITO protocol</span>
                            </div>
                            <div className="flex items-center justify-center space-x-3">
                              <div className="w-3 h-3 bg-green-400 rounded-full"></div>
                              <span className="text-blue-100 text-sm">Secure passkey encryption</span>
                            </div>
                            <div className="flex items-center justify-center space-x-3">
                              <div className="w-3 h-3 bg-green-400 rounded-full"></div>
                              <span className="text-blue-100 text-sm">Cross-device accessibility</span>
                            </div>
                            <div className="flex items-center justify-center space-x-3">
                              <div className="w-3 h-3 bg-green-400 rounded-full"></div>
                              <span className="text-blue-100 text-sm">Internal & external transfers</span>
                            </div>
                    </div>
                    <Button
                      onClick={openCreateModal}
                              className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white text-base px-6 py-3 rounded-lg transition-all duration-200 shadow-lg"
                    >
                      <div className="flex items-center space-x-2">
                                <Plus className="h-5 w-5" />
                        <span>Create</span>
                      </div>
                    </Button>
                  </div>
                </div>
                    </div>
                  )}
              </div>
            )}

                {/* Not Authenticated Message */}
                {!appUser || !appUser.id ? (
                  <div className="mb-6">
                    <div className="bg-white/5 border border-white/20 rounded-lg p-6">
                      <div className="text-center">
                        <h3 className="text-white text-lg font-semibold mb-2">Authentication Required</h3>
                        <p className="text-gray-400 text-sm">Please log in to access your wallet</p>
                      </div>
                    </div>
                  </div>
                ) : null}

                {/* Send/Receive/Swap/Stake Buttons - Only show if wallet exists and user is authenticated */}
                {wallets.length > 0 && selectedWallet && appUser && appUser.id && (
              <div className="mb-4">
                {/* Mobile Layout - justify-between */}
                <div className="flex justify-between md:hidden">
                  <Button 
                    onClick={openSendModal}
                        disabled={selectedWallet?.needsMigration}
                        className={`bg-gradient-to-br from-blue-600/20 to-blue-800/20 hover:from-blue-600/30 hover:to-blue-800/30 text-white font-medium w-16 h-16 sm:w-20 sm:h-20 rounded-lg transition-all duration-200 flex flex-col items-center justify-center backdrop-blur-sm ${
                          selectedWallet?.needsMigration ? 'opacity-50 cursor-not-allowed' : ''
                        }`}
                  >
                    <Send className="w-5 h-5 mb-1" />
                    <span className="text-xs sm:text-sm font-medium">Send</span>
                  </Button>
                  
                  <Button 
                    onClick={handleReceive}
                    className="bg-gradient-to-br from-green-600/20 to-green-800/20 hover:from-green-600/30 hover:to-green-800/30 text-white font-medium w-16 h-16 sm:w-20 sm:h-20 rounded-lg transition-all duration-200 flex flex-col items-center justify-center backdrop-blur-sm"
                  >
                    <ArrowDownUp className="w-5 h-5 mb-1" />
                    <span className="text-xs sm:text-sm font-medium">Receive</span>
                  </Button>

                  <Button className="bg-gradient-to-br from-purple-600/20 to-purple-800/20 hover:from-purple-600/30 hover:to-purple-800/30 text-white font-medium w-16 h-16 sm:w-20 sm:h-20 rounded-lg transition-all duration-200 flex flex-col items-center justify-center backdrop-blur-sm">
                    <ArrowDownUp className="w-5 h-5 mb-1" />
                    <span className="text-xs sm:text-sm font-medium">Swap</span>
                  </Button>

                  <Button className="bg-gradient-to-br from-amber-600/20 to-amber-800/20 hover:from-amber-600/30 hover:to-amber-800/30 text-white font-medium w-16 h-16 sm:w-20 sm:h-20 rounded-lg transition-all duration-200 flex flex-col items-center justify-center backdrop-blur-sm">
                    <Lock className="w-5 h-5 mb-1" />
                    <span className="text-xs sm:text-sm font-medium">Stake</span>
                  </Button>
                </div>

                {/* Desktop Layout - justify-center with smaller gaps */}
                <div className="hidden md:flex justify-center gap-6 lg:gap-8">
                  <Button 
                    onClick={openSendModal}
                        disabled={selectedWallet?.needsMigration}
                        className={`bg-gradient-to-br from-blue-600/20 to-blue-800/20 hover:from-blue-600/30 hover:to-blue-800/30 text-white font-medium w-20 h-20 lg:w-22 lg:h-22 rounded-lg transition-all duration-200 flex flex-col items-center justify-center backdrop-blur-sm ${
                          selectedWallet?.needsMigration ? 'opacity-50 cursor-not-allowed' : ''
                        }`}
                  >
                    <Send className="w-6 h-6 mb-2" />
                    <span className="text-sm lg:text-base font-medium">Send</span>
                  </Button>
                  
                  <Button 
                    onClick={handleReceive}
                    className="bg-gradient-to-br from-green-600/20 to-green-800/20 hover:from-green-600/30 hover:to-green-800/30 text-white font-medium w-20 h-20 lg:w-22 lg:h-22 rounded-lg transition-all duration-200 flex flex-col items-center justify-center backdrop-blur-sm"
                  >
                    <ArrowDownUp className="w-6 h-6 mb-2" />
                    <span className="text-sm lg:text-base font-medium">Receive</span>
                  </Button>

                  <Button className="bg-gradient-to-br from-purple-600/20 to-purple-800/20 hover:from-purple-600/30 hover:to-purple-800/30 text-white font-medium w-20 h-20 lg:w-22 lg:h-22 rounded-lg transition-all duration-200 flex flex-col items-center justify-center backdrop-blur-sm">
                    <ArrowDownUp className="w-6 h-6 mb-2" />
                    <span className="text-sm lg:text-base font-medium">Swap</span>
                  </Button>

                  <Button className="bg-gradient-to-br from-amber-600/20 to-amber-800/20 hover:from-amber-600/30 hover:to-amber-800/30 text-white font-medium w-20 h-20 lg:w-22 lg:h-22 rounded-lg transition-all duration-200 flex flex-col items-center justify-center backdrop-blur-sm">
                    <Lock className="w-6 h-6 mb-2" />
                    <span className="text-sm lg:text-base font-medium">Stake</span>
                  </Button>
                </div>
              </div>
            )}

                {/* Divider Line - Only show if wallet exists and user is authenticated */}
                {wallets.length > 0 && selectedWallet && appUser && appUser.id && (
              <div className="border-t border-white/10 my-4"></div>
            )}

                {/* Assets Section - Only show if wallet exists and user is authenticated */}
                {selectedWallet && appUser && appUser.id && (
              <div className="mb-4">
                <div className="border-b border-white/10 pb-3 mb-4">
                  <h2 className="text-white text-xl font-semibold flex items-center space-x-3">
                    <div className="w-6 h-6 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
                      <WalletIcon className="w-3 h-3 text-white" />
                    </div>
                    <span>Assets</span>
                  </h2>
                </div>
                
                {/* Asset Type Switches */}
                <div className="flex space-x-2 mb-4 bg-white/5 rounded-lg p-1">
                  <Button
                    variant={activeAssetType === 'tokens' ? 'default' : 'ghost'}
                    onClick={() => setActiveAssetType('tokens')}
                    className={`flex-1 ${
                      activeAssetType === 'tokens' 
                        ? 'bg-blue-600 text-white' 
                        : 'text-gray-400 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    Tokens
                  </Button>
                  <Button
                    variant={activeAssetType === 'collectibles' ? 'default' : 'ghost'}
                    onClick={() => setActiveAssetType('collectibles')}
                    className={`flex-1 ${
                      activeAssetType === 'collectibles' 
                        ? 'bg-blue-600 text-white' 
                        : 'text-gray-400 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    Collectibles
                  </Button>
                </div>

                {/* Refresh Buttons - Show different button based on active tab */}
                <div className="flex justify-between items-center mb-3">
                  <div className="text-xs text-gray-400">
                    {lastBalanceRefresh ? (
                      <>Last updated: {lastBalanceRefresh.toLocaleTimeString()}</>
                    ) : (
                      <>Balances not yet loaded</>
                    )}
                  </div>
                  {activeAssetType === 'tokens' ? (
                    <Button
                      onClick={() => refreshBalances(true)}
                      disabled={refreshingBalances}
                      variant="outline"
                      size="sm"
                      className="text-blue-400 border-blue-400/30 hover:bg-blue-400/10 hover:border-blue-400/50"
                    >
                      {refreshingBalances ? (
                        <>
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-400 mr-2"></div>
                          Refreshing...
                        </>
                      ) : (
                        <>
                          <ArrowDownUp className="w-4 h-4 mr-2" />
                          Refresh Balances
                        </>
                      )}
                    </Button>
                  ) : (
                    <Button
                      onClick={refreshNfts}
                      disabled={nftLoading}
                      variant="outline"
                      size="sm"
                      className="text-blue-400 border-blue-400/30 hover:bg-blue-400/10 hover:border-blue-400/50"
                    >
                      {nftLoading ? (
                        <>
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-400 mr-2"></div>
                          Refreshing...
                        </>
                      ) : (
                        <>
                          <ArrowDownUp className="w-4 h-4 mr-2" />
                          Refresh Collectibles
                        </>
                        )}
                    </Button>
                  )}
                </div>



                {/* Asset Content */}
                {activeAssetType === 'tokens' ? (
                  <div className="space-y-3 min-h-[180px]">
                    {/* XITO Balance - From Database */}
                    <div className="bg-gradient-to-br from-purple-500/10 to-pink-500/10 rounded-xl p-4 border border-purple-500/20">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <img 
                            src="/xito-logo-x-centered.svg" 
                            alt="XITO Logo" 
                            className="w-12 h-12 rounded-xl"
                          />
                          <div className="text-left">
                            <h4 className="text-white font-semibold text-lg">XITO</h4>
                            <p className="text-gray-400 text-sm">XITO Protocol</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-2xl font-bold text-white">
                            {appUser?.points || 0}
                          </p>
                          <p className="text-gray-400 text-sm">≈ $0.00</p>
                        </div>
                      </div>
                    </div>

                    {/* SOL Balance */}
                        <div 
                          className="bg-gradient-to-br from-blue-500/10 to-purple-500/10 rounded-xl p-4 border border-blue-500/20 cursor-pointer hover:from-blue-500/20 hover:to-purple-500/20 transition-all duration-200"
                          onClick={() => openTokenDetailsModal({
                            mint: 'So11111111111111111111111111111111111111112',
                            balance: walletBalance,
                            symbol: 'SOL',
                            name: 'Solana'
                          })}
                        >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <img 
                            src="/solana.png" 
                            alt="SOL Logo" 
                            className="w-12 h-12 rounded-xl"
                          />
                          <div className="text-left">
                            <h4 className="text-white font-semibold text-lg">SOL</h4>
                            <p className="text-gray-400 text-sm">Solana</p>
                          </div>
                        </div>
                        <div className="text-right">
                              <p className="text-2xl font-bold text-white flex items-center justify-end">
                                {formatBalance(walletBalance)}
                                {refreshingBalances && (
                                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-500 ml-2"></div>
                                )}
                          </p>
                          <p className="text-gray-400 text-sm">≈ $0.00</p>
                        </div>
                      </div>
                    </div>





                    
                    {/* Other Tokens */}
                    {tokenAccounts
                      .filter(token => 
                        token.mint !== 'So11111111111111111111111111111111111111112' && 
                        token.mint !== 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v' &&
                        token.mint !== 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB' &&
                        token.balance > 0 &&
                        token.decimals > 0 // Exclude NFTs (tokens with 0 decimals)
                      )
                      .map((token, index) => {
                        const metadata = tokenMetadata[token.mint] || {};
                        return (
                              <div 
                                key={index} 
                                className="bg-gradient-to-br from-green-500/10 to-emerald-500/10 rounded-xl p-4 border border-green-500/20 cursor-pointer hover:from-green-500/20 hover:to-emerald-500/20 transition-all duration-200"
                                onClick={() => openTokenDetailsModal(token)}
                              >
                            <div className="flex items-center justify-between">
                              <div className="flex items-center space-x-3">
                                <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-500 rounded-xl flex items-center justify-center">
                                  <span className="text-white font-bold text-lg">
                                    {metadata.symbol ? metadata.symbol.charAt(0) : 'T'}
                                  </span>
                                </div>
                                <div className="text-left">
                                  <h4 className="text-white font-semibold text-lg">
                                        {metadata.symbol || 'No Symbol'}
                                  </h4>
                                  <p className="text-gray-400 text-sm">
                                        {metadata.name || 'No Name'}
                                  </p>
                                </div>
                              </div>
                              <div className="text-right">
                                    <p className="text-2xl font-bold text-white flex items-center justify-end">
                                      {formatBalance(token.balance)}
                                      {refreshingBalances && (
                                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-500 ml-2"></div>
                                      )}
                                </p>
                                <p className="text-gray-400 text-sm">≈ $0.00</p>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    
                    {/* No other tokens message */}
                    {tokenAccounts.filter(token => 
                      token.mint !== 'So11111111111111111111111111111111111111112' && 
                      token.mint !== 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v' &&
                      token.mint !== 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB' &&
                      token.balance > 0 &&
                      token.decimals > 0 // Exclude NFTs
                    ).length === 0 && (
                      <div className="text-center py-6 text-gray-400">
                        <p>No other tokens found</p>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3 min-h-[180px]">
                    {/* NFTs Grid */}
                    {nftLoading ? (
                      <div className="text-center py-6">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto mb-3"></div>
                        <p className="text-blue-400 text-sm">Loading collectibles...</p>
                      </div>
                    ) : nfts.length > 0 ? (
                      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                        {nfts.map((nft, index) => (
                          <div 
                            key={index}
                            className="bg-gradient-to-br from-blue-500/10 to-indigo-500/10 rounded-xl p-3 border border-blue-500/20 cursor-pointer hover:from-blue-500/20 hover:to-indigo-500/20 transition-all duration-200 aspect-square flex flex-col"
                            onClick={() => openNftDetailsModal(nft)}
                          >
                            <div className="flex-1 flex flex-col justify-between">
                              {/* NFT Image */}
                              <div className="w-20 h-20 sm:w-24 sm:h-24 lg:w-28 lg:h-28 rounded-lg mx-auto overflow-hidden bg-gradient-to-br from-blue-500 to-indigo-500 flex items-center justify-center relative flex-shrink-0">
                                {nft.imageUrl ? (
                                  <>
                                    {/* Loading spinner */}
                                    {nftImageLoading[nft.mint] !== false && (
                                      <div className="absolute inset-0 flex items-center justify-center bg-gray-800/50">
                                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
                                      </div>
                                    )}
                                    
                                    {/* NFT Image */}
                                    <img 
                                      src={nft.imageUrl} 
                                      alt={nft.name}
                                      className="w-full h-full object-cover"
                                      onLoad={() => handleNftImageLoad(nft.mint)}
                                      onError={(e) => {
                                        safeConsole.error('❌ NFT image failed to load:', nft.imageUrl);
                                        handleNftImageError(nft.mint);
                                      }}
                                      style={{ display: nftImageLoading[nft.mint] === false ? 'block' : 'none' }}
                                    />
                                  </>
                                ) : null}
                                
                                {/* Fallback symbol */}
                                <div 
                                  className={`w-full h-full flex items-center justify-center ${
                                    nft.imageUrl && nftImageLoading[nft.mint] === false && !nftImageErrors[nft.mint] ? 'hidden' : 'flex'
                                  }`}
                                >
                                  {nftImageErrors[nft.mint] ? (
                                    <div className="text-center">
                                      <span className="text-white font-bold text-2xl">🎨</span>
                                    </div>
                                  ) : (
                                    <span className="text-white font-bold text-3xl">
                                      {nft.symbol.charAt(0)}
                                    </span>
                                  )}
                                </div>
                              </div>
                              
                              {/* NFT Info */}
                              <div className="flex-1 flex flex-col justify-center text-center">
                                <h4 className="text-white font-medium text-sm truncate">
                                  {nft.name}
                                </h4>
                                <p className="text-gray-400 text-xs">
                                  {nft.symbol}
                                </p>
                              </div>
                              
                              {/* NFT Status */}
                              <div className="text-xs text-blue-400 bg-blue-500/20 px-2 py-1 rounded-full mt-auto text-center">
                                NFT
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                    <div className="text-center py-6 text-gray-400">
                        <div className="w-16 h-16 bg-gray-500/20 rounded-full flex items-center justify-center mx-auto mb-3">
                          <span className="text-gray-400 text-2xl">🎨</span>
                    </div>
                        <p className="text-gray-400 text-sm">No collectibles found</p>
                        <p className="text-gray-500 text-xs mt-1">Your NFTs will appear here</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
          )}
        
        {/* Extra bottom spacing for mobile navigation bar */}
        <div className="h-12 sm:h-0"></div>
          </div>
        </div>
      </div>

      {/* Token Details Modal */}
      {showTokenDetailsModal && selectedTokenDetails && (
        <div className="fixed inset-0 z-[9999] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          {/* Backdrop - Click outside to close */}
          <div 
            className="absolute inset-0"
            onClick={closeTokenDetailsModal}
          />
          <div className="bg-gray-900 border border-white/20 rounded-xl max-w-3xl w-full max-h-[85vh] overflow-y-auto relative z-10">
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-white/20">
              <div className="flex items-center space-x-3">
                {selectedTokenDetails.mint === 'So11111111111111111111111111111111111111112' ? (
                  <img 
                    src="/solana.png" 
                    alt="SOL Logo" 
                    className="w-10 h-10 rounded-xl"
                  />
                ) : (
                  <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center">
                    <span className="text-white font-bold text-base">
                      {(selectedTokenDetails.symbol || tokenMetadata[selectedTokenDetails.mint]?.symbol || 'T').charAt(0)}
                    </span>
                  </div>
                )}
                <div>
                  <h2 className="text-xl font-bold text-white">
                    {selectedTokenDetails.symbol || tokenMetadata[selectedTokenDetails.mint]?.symbol || 'Token'}
                  </h2>
                  <p className="text-gray-400 text-sm">
                    {selectedTokenDetails.name || tokenMetadata[selectedTokenDetails.mint]?.name || 'Unknown Token'}
                  </p>
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={closeTokenDetailsModal}
                className="text-gray-400 hover:text-white hover:bg-white/10 p-2"
              >
                <X className="h-6 w-6" />
              </Button>
            </div>

            {/* Content */}
            <div className="p-3 space-y-3">
              {/* Chart Section - Only show for SOL */}
              {selectedTokenDetails.mint === 'So11111111111111111111111111111111111111112' && (
                <div className="space-y-2">
                  {/* Timeframe Selector */}
                  <div className="flex items-center justify-between">
                    <h3 className="text-white font-medium">Price Chart</h3>
                    <div className="flex bg-gray-800 rounded-lg p-1">
                      {['1d', '7d', '30d', '90d', '1y'].map((timeframe) => (
                        <button
                          key={timeframe}
                          onClick={() => {
                            setSelectedTimeframe(timeframe);
                            fetchChartData('solana', timeframe);
                          }}
                          className={`px-3 py-1 text-xs font-medium rounded transition-all ${
                            selectedTimeframe === timeframe
                              ? 'bg-blue-600 text-white'
                              : 'text-gray-400 hover:text-white hover:bg-gray-700'
                          }`}
                        >
                          {timeframe}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Chart Container */}
                  <div className="bg-gradient-to-br from-blue-500/10 to-purple-500/10 rounded-lg border border-white/20 p-2">
                    {loadingChart ? (
                      <div className="h-48 flex items-center justify-center">
                        <div className="text-center text-gray-400">
                          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto mb-2"></div>
                          <p className="text-sm">Loading chart...</p>
                        </div>
                      </div>
                    ) : chartData ? (
                      <div className="h-48">
                        <CryptoChart chartData={chartData} compact={true} />
                      </div>
                    ) : (
                      <div className="h-48 flex items-center justify-center">
                        <div className="text-center text-gray-400">
                          <div className="w-10 h-10 bg-blue-500/20 rounded-full flex items-center justify-center mx-auto mb-2">
                            <ArrowDownUp className="w-5 h-5 text-blue-400" />
                          </div>
                          <p className="text-sm font-medium">No chart data available</p>
                          <p className="text-xs">Failed to load price data</p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Token Info - Horizontal Layout */}
              <div className="flex space-x-2">
                <div className="flex-1 bg-gradient-to-br from-green-500/10 to-emerald-500/10 rounded-lg p-2 border border-green-500/20">
                  <div className="text-center">
                    <h3 className="text-gray-400 text-xs font-medium mb-1">Balance</h3>
                    <p className="text-base font-semibold text-white">
                      {formatBalance(selectedTokenDetails.balance)}
                    </p>
                  </div>
                </div>
                <div className="flex-1 bg-gradient-to-br from-blue-500/10 to-purple-500/10 rounded-lg p-2 border border-blue-500/20">
                  <div className="text-center">
                    <h3 className="text-gray-400 text-xs font-medium mb-1">Price</h3>
                    <p className="text-xs text-white font-semibold">
                      {(() => {
                        if (!chartData || !chartData.data || !chartData.data.prices || chartData.data.prices.length === 0) {
                          return 'Loading...';
                        }
                        const latestPriceData = chartData.data.prices[chartData.data.prices.length - 1];
                        if (!latestPriceData || typeof latestPriceData.price !== 'number') {
                          return 'Unavailable';
                        }
                        return `$${latestPriceData.price.toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2
                        })}`;
                      })()}
                    </p>
                  </div>
                </div>
                <div className="flex-1 bg-gradient-to-br from-yellow-500/10 to-orange-500/10 rounded-lg p-2 border border-yellow-500/20">
                  <div className="text-center">
                    <h3 className="text-gray-400 text-xs font-medium mb-1">Value</h3>
                    <p className="text-xs text-white font-semibold">
                      {(() => {
                        if (!chartData || !chartData.data || !chartData.data.prices || chartData.data.prices.length === 0) {
                          return 'Loading...';
                        }
                        const latestPriceData = chartData.data.prices[chartData.data.prices.length - 1];
                        if (!latestPriceData || typeof latestPriceData.price !== 'number' || !selectedTokenDetails?.balance) {
                          return 'Unavailable';
                        }
                        const totalValue = latestPriceData.price * selectedTokenDetails.balance;
                        return `$${totalValue.toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2
                        })}`;
                      })()}
                    </p>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="space-y-3">
                {/* Migration Warning */}
                {selectedWallet?.needsMigration && (
                  <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg p-3">
                    <div className="flex items-center space-x-2">
                      <AlertTriangle className="h-4 w-4 text-amber-400" />
                      <p className="text-amber-300 text-sm">
                        Wallet migration required before sending tokens
                      </p>
                    </div>
                  </div>
                )}
                
                <div className="flex space-x-3">
                  <Button
                    onClick={handleSendFromModal}
                    disabled={selectedWallet?.needsMigration}
                    className={`flex-1 py-2 ${
                      selectedWallet?.needsMigration 
                        ? 'bg-gray-600 cursor-not-allowed opacity-50' 
                        : 'bg-blue-600 hover:bg-blue-700 text-white'
                    }`}
                  >
                    <Send className="w-4 h-4 mr-2" />
                    Send {selectedTokenDetails.symbol || tokenMetadata[selectedTokenDetails.mint]?.symbol || 'Token'}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => copyToClipboard(selectedWallet.publicKey, 'Wallet Address')}
                    className="flex-1 border-white/20 text-white hover:bg-white/10 py-2"
                  >
                    Receive {selectedTokenDetails.symbol || tokenMetadata[selectedTokenDetails.mint]?.symbol || 'Token'}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create Wallet Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-[9999] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-gray-900 border border-white/20 rounded-xl max-w-md w-full p-6">
            {/* Instructions Step */}
            {modalStep === 'instructions' && (
              <div className="text-center">
                <div className="mb-6">
                  <div className="w-16 h-16 bg-yellow-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                    <AlertTriangle className="w-8 h-8 text-yellow-400" />
                  </div>
                  <h2 className="text-xl font-bold text-white mb-2">Important Safety Instructions</h2>
                  <p className="text-gray-300 text-sm leading-relaxed">
                    Before creating your wallet, please read these safety instructions carefully:
                  </p>
                </div>
                
                <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-4 mb-6 text-left">
                  <div className="space-y-3 text-sm">
                    <div className="flex items-start space-x-2">
                      <Shield className="w-4 h-4 text-yellow-400 mt-0.5 flex-shrink-0" />
                      <p className="text-yellow-200">Store your private key securely and never share it with anyone</p>
                    </div>
                    <div className="flex items-start space-x-2">
                      <Shield className="w-4 h-4 text-yellow-400 mt-0.5 flex-shrink-0" />
                      <p className="text-yellow-200">Write it down on paper and keep it in a safe place</p>
                    </div>
                    <div className="flex items-start space-x-2">
                      <Shield className="w-4 h-4 text-yellow-400 mt-0.5 flex-shrink-0" />
                      <p className="text-yellow-200">Consider using a hardware wallet for large amounts</p>
                    </div>
                    <div className="flex items-start space-x-2">
                      <Shield className="w-4 h-4 text-yellow-400 mt-0.5 flex-shrink-0" />
                      <p className="text-yellow-200">Your private key is the only way to access your funds</p>
                    </div>
                  </div>
                </div>

                <div className="flex space-x-3">
                  <Button
                    variant="outline"
                    onClick={closeCreateModal}
                    className="flex-1 text-white border-white/30 hover:bg-white/10"
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={createNewWallet}
                    className="flex-1 bg-blue-600 hover:bg-blue-700 text-white"
                  >
                    I Understand, Create Wallet
                  </Button>
                </div>
              </div>
            )}

            {/* Creating Step */}
            {modalStep === 'creating' && (
              <div className="text-center">
                <div className="mb-6">
                  <div className="w-16 h-16 bg-blue-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-400"></div>
                  </div>
                  <h2 className="text-xl font-bold text-white mb-2">Creating Your Wallet</h2>
                  <p className="text-gray-300 text-sm">
                    Generating secure cryptographic keys...
                  </p>
                </div>
              </div>
            )}

            {/* Success Step */}
            {modalStep === 'success' && newWallet && (
              <div className="text-center">
                <div className="mb-6">
                  <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                    <CheckCircle className="w-8 h-8 text-green-400" />
                  </div>
                  <h2 className="text-xl font-bold text-white mb-2">Wallet Created Successfully!</h2>
                  <p className="text-gray-300 text-sm mb-4">
                    Your new Solana wallet has been generated. Please save your private key securely.
                  </p>
                </div>

                <div className="space-y-4 mb-6">
                  {/* Wallet Address */}
                  <div className="bg-white/5 rounded-lg p-3">
                    <p className="text-gray-400 text-xs mb-2 text-left">Wallet Address</p>
                    <div className="flex items-center space-x-2">
                      <p className="text-white font-mono text-xs break-all flex-1 text-left">
                        {newWallet.publicKey}
                      </p>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => copyToClipboard(newWallet.publicKey, 'Address')}
                        className="text-gray-400 hover:text-white p-1"
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  {/* Private Key */}
                  <div className="bg-white/5 rounded-lg p-3">
                    <p className="text-gray-400 text-xs mb-2 text-left">Private Key</p>
                    <div className="flex items-center space-x-2">
                      <p className="text-white font-mono text-xs break-all flex-1 text-left">
                        {newWallet.privateKey}
                      </p>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => copyToClipboard(newWallet.privateKey, 'Private Key')}
                        className="text-gray-400 hover:text-white p-1"
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>

                <Button
                  onClick={finalizeWalletCreation}
                  className="w-full bg-green-600 hover:bg-green-700 text-white"
                >
                  Continue to Wallet
                </Button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Private Key Export Modal */}
      {/* This modal is no longer needed as private key is handled by backend */}
      {/* All private key operations now use the passkey system */}

      {/* Receive Modal */}
      {showReceiveModal && selectedWallet && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center">
          {/* Backdrop */}
          <div 
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={closeReceiveModal}
          />
          
          {/* Modal */}
          <div className="relative bg-gradient-to-br from-gray-900 to-gray-800 border border-white/20 rounded-xl p-6 w-full max-w-md mx-4">
            {/* Header */}
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-white text-lg font-semibold">Receive Tokens</h3>
              <Button
                variant="ghost"
                size="sm"
                onClick={closeReceiveModal}
                className="text-gray-400 hover:text-white hover:bg-white/10 p-2"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>
            
            {/* Instructions */}
            <div className="mb-4">
              <p className="text-gray-300 text-sm mb-4">
                Token sent to this address will automatically appear in your wallet
              </p>
            </div>
            
            {/* Wallet Address Display */}
            <div className="mb-4">
              <div className="bg-white/5 border border-white/20 rounded-lg p-3">
                <p className="text-white font-mono text-sm break-all">
                  {selectedWallet.publicKey}
                </p>
              </div>
            </div>
            
            {/* Copy Button */}
            <div className="flex justify-center">
              <Button
                onClick={copyWalletAddress}
                className="bg-blue-600 hover:bg-blue-700 text-white px-8"
              >
                <Copy className="h-4 w-4 mr-2" />
                Copy Address
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Send Modal */}
      {showSendModal && selectedWallet && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center">
          {/* Backdrop */}
          <div 
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={closeSendModal}
          />
          
          {/* Modal */}
          <div className="relative bg-gradient-to-br from-gray-900 to-gray-800 border border-white/20 rounded-xl p-3 w-full max-w-sm mx-4">
            {/* Header */}
            <div className="flex items-center justify-between mb-3">
              <div></div>
              <Button
                variant="ghost"
                size="sm"
                onClick={closeSendModal}
                className="text-gray-400 hover:text-white hover:bg-white/10 p-1.5"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
            
            {/* Form */}
            <div className="space-y-2.5">
              {/* Send Type Selection */}
              <div>
                <div className="flex bg-white/5 border border-white/20 rounded-lg p-0.5">
                  <button
                    type="button"
                    onClick={() => handleSendFormChange('sendType', 'internal')}
                    className={`flex-1 py-1.5 px-2 text-sm font-medium rounded-md transition-all ${
                      sendFormData.sendType === 'internal'
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'text-gray-400 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    📱 Internal Transfer
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSendFormChange('sendType', 'external')}
                    className={`flex-1 py-1.5 px-2 text-sm font-medium rounded-md transition-all ${
                      sendFormData.sendType === 'external'
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'text-gray-400 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    🌐 External Wallet
                  </button>
                </div>
                
                {/* Help text based on selected type */}
                {sendFormData.sendType === 'internal' ? (
                  <div className="mt-1.5 p-1.5 bg-green-500/10 border border-green-500/20 rounded-lg">
                    <p className="text-green-300 text-xs">
                      <strong>Internal Transfer:</strong> Send to XITO protocol user.
                    </p>
                  </div>
                ) : (
                  <div className="mt-1.5 p-1.5 bg-green-500/10 border border-green-500/20 rounded-lg">
                    <p className="text-green-300 text-xs">
                      <strong>External Wallet:</strong> Send to any Solana wallet.
                    </p>
                  </div>
                )}
              </div>

              {/* Recipient Address */}
              <div>
                <label className="block text-gray-300 text-xs font-medium mb-1">
                  {sendFormData.sendType === 'internal' ? 'Username' : 'Recipient Address'}
                </label>
                <input
                  type="text"
                  value={sendFormData.recipientAddress}
                  onChange={(e) => handleSendFormChange('recipientAddress', e.target.value)}
                  placeholder={sendFormData.sendType === 'internal' ? 'Enter username (e.g., john.xito)' : 'Enter Solana wallet address'}
                  className="w-full bg-white/5 border border-white/20 rounded-lg px-2.5 py-1.5 text-white placeholder-gray-400 focus:outline-none focus:border-blue-500 text-sm"
                />
                {/* Username validation feedback for internal transfers */}
                {sendFormData.sendType === 'internal' && sendFormData.recipientAddress && (
                  <div className="mt-1">
                    {sendFormData.recipientAddress.endsWith('.xito') ? (
                      <div className="text-green-400 text-xs flex items-center">
                        <span className="mr-1">✓</span> Valid username format
                      </div>
                    ) : (
                      <div className="text-red-400 text-xs flex items-center">
                        <span className="mr-1">✗</span> Username must end with .xito
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Amount */}
              <div>
                <label className="block text-gray-300 text-xs font-medium mb-1">
                  Amount
                </label>
                <input
                  type="number"
                  value={sendFormData.amount}
                  onChange={(e) => handleSendFormChange('amount', e.target.value)}
                  placeholder="0.0"
                  step="0.000001"
                  min="0"
                  className="w-full bg-white/5 border border-white/20 rounded-lg px-2.5 py-1.5 text-white placeholder-gray-400 focus:outline-none focus:border-blue-500 text-sm"
                />
              </div>

              {/* Token Type */}
              <div>
                <label className="block text-gray-300 text-xs font-medium mb-1">
                  Token Type
                </label>
                <select
                  value={sendFormData.tokenMint}
                  onChange={(e) => handleSendFormChange('tokenMint', e.target.value)}
                  className="w-full bg-white/5 border border-white/20 rounded-lg px-2.5 py-1.5 text-white focus:outline-none focus:border-blue-500 text-sm"
                  style={{
                    color: 'white',
                    backgroundColor: 'rgba(255, 255, 255, 0.05)'
                  }}
                >
                  <option value="" className="bg-gray-800 text-white">SOL (Native) - Balance: {walletBalance.toFixed(6)}</option>
                  {tokenAccounts.map((token) => (
                    <option 
                      key={token.mint} 
                      value={token.mint}
                      className="bg-gray-800 text-white hover:bg-gray-700"
                    >
                      {tokenMetadata[token.mint]?.symbol || token.mint.slice(0, 8) + '...'} - Balance: {formatBalance(token.balance)}
                    </option>
                  ))}
                </select>
              </div>

              {/* Message */}
              <div>
                <label className="block text-gray-300 text-xs font-medium mb-1">
                  Message (Optional)
                </label>
                <input
                  type="text"
                  value={sendFormData.message}
                  onChange={(e) => handleSendFormChange('message', e.target.value)}
                  placeholder="Add a message to the transaction"
                  className="w-full bg-white/5 border border-white/20 rounded-lg px-2.5 py-1.5 text-white placeholder-gray-400 focus:outline-none focus:border-blue-500 text-sm"
                />
              </div>
            </div>

            {/* Actions */}
            <div className="flex space-x-3 mt-3">
              <Button
                onClick={closeSendModal}
                variant="outline"
                className="flex-1 border-white/20 text-white hover:bg-white/10 py-1.5 text-sm"
                disabled={sending}
              >
                Cancel
              </Button>
              <Button
                onClick={handleSendConfirmation}
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-1.5 text-sm"
                disabled={sending || validatingUsername}
              >
                {sending ? (
                  <>
                    <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-white mr-1.5"></div>
                    Sending...
                  </>
                ) : validatingUsername ? (
                  <>
                    <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-white mr-1.5"></div>
                    Validating...
                  </>
                ) : (
                  'Send Tokens'
                )}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Send Confirmation Modal */}
      {showSendConfirmation && sendConfirmationData && (
        <div 
          className="fixed inset-0 z-[9999] flex items-center justify-center"
          onKeyDown={(e) => {
            if (e.key === 'Escape' && !sending) {
              closeSendModal();
            }
          }}
          tabIndex={0}
        >
          {/* Backdrop */}
          <div 
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
          />
          
          {/* Modal */}
          <div className="relative bg-gradient-to-br from-gray-900 to-gray-800 border border-white/20 rounded-xl p-6 w-full max-w-md mx-4">
            {/* Header */}
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-white text-lg font-semibold">
                {sending ? 'Sending Transaction...' : sendSuccess ? 'Transaction Complete!' : 'Send Confirmation'}
              </h3>
              <Button
                variant="ghost"
                size="sm"
                onClick={sending ? undefined : closeSendModal}
                disabled={sending}
                className="text-gray-400 hover:text-white hover:bg-white/10 p-2 disabled:cursor-not-allowed"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>
            
            {/* Confirmation Details */}
            <div className="space-y-3 mb-4">
              {sending ? (
                <div className="text-center py-4">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto mb-3"></div>
                  <p className="text-blue-400 text-sm font-medium">Processing transaction...</p>
                  <p className="text-gray-400 text-xs">Please wait, do not close this window</p>
                </div>
              ) : sendSuccess ? (
                <div className="text-center py-4">
                  <div className="text-green-500 text-4xl mb-3">✓</div>
                  <p className="text-green-400 text-sm font-medium">Transaction Successful!</p>
                  <p className="text-blue-400 text-xs mb-2">Refreshing balances...</p>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-500 mx-auto"></div>
                  <p className="text-gray-400 text-xs mt-2">Modal will close automatically</p>
                </div>
              ) : (
                <>
              <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-3 mb-3">
                <p className="text-green-400 text-sm font-medium">
                  {sendConfirmationData.sendType === 'internal' ? 'Internal transfer' : 'External Wallet'}
                </p>
                <p className="text-green-300 text-xs">
                  {sendConfirmationData.sendType === 'internal' 
                    ? 'Sending to another XITO user account' 
                    : 'Sending to an external Solana wallet'
                  }
                </p>
              </div>
              <p className="text-gray-300 text-sm">
                You are about to send {sendConfirmationData.amount} {sendConfirmationData.tokenType} to {sendConfirmationData.recipient}.
              </p>
              {sendConfirmationData.message && (
                <p className="text-gray-300 text-sm">Message: {sendConfirmationData.message}</p>
              )}
              <div className="space-y-1">
                <p className="text-gray-300 text-sm">Platform Fee: 0.1%</p>
              </div>
                </>
              )}
            </div>

            {/* Actions */}
            <div className="flex space-x-3">
              {!sendSuccess && (
              <Button
                onClick={closeSendModal}
                  disabled={sending}
                variant="outline"
                  className="flex-1 border-white/20 text-white hover:bg-white/10 disabled:cursor-not-allowed"
              >
                Cancel
              </Button>
              )}
              <Button
                onClick={sendSuccess ? closeSendModal : sendTokens}
                disabled={sending}
                className={`flex-1 ${
                  sendSuccess 
                    ? 'bg-green-600 hover:bg-green-700 text-white' 
                    : 'bg-blue-600 hover:bg-blue-700 text-white disabled:bg-blue-400 disabled:cursor-not-allowed'
                }`}
              >
                {sending ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Sending...
                  </>
                ) : sendSuccess ? (
                  'Close'
                ) : (
                  'Confirm Send'
                )}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Migration Modal */}
      {showMigrationModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[99999] flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-white/20 rounded-2xl p-6 w-full max-w-md mx-auto">
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center space-x-3">
                <div className={`p-2 rounded-lg ${
                  modalType === 'migration' ? 'bg-amber-500/20' : 
                  modalType === 'create' ? 'bg-blue-500/20' : 
                  modalType === 'export' ? 'bg-green-500/20' : 'bg-purple-500/20'
                }`}>
                  <Shield className={`h-6 w-6 ${
                    modalType === 'migration' ? 'text-amber-400' : 
                    modalType === 'create' ? 'text-blue-400' : 
                    modalType === 'export' ? 'text-green-400' : 'text-purple-400'
                  }`} />
                </div>
                <h2 className="text-xl font-semibold text-white">
                  {modalType === 'migration' ? 'Secure Your Wallet' : 
                   modalType === 'create' ? 'Create New Wallet' : 
                   modalType === 'export' ? 'Export Private Key' : 
                   modalType === 'send-nft' ? 'Send NFT' : 'Send Tokens'}
                </h2>
              </div>
              <Button
                variant="ghost"
                onClick={() => {
                  setShowMigrationModal(false);
                  
                  // Return to the appropriate previous modal instead of always resetting to migration
                  if (previousModalType === 'send') {
                    setShowSendModal(true);
                  } else if (previousModalType === 'send-nft') {
                    setShowNftSendModal(true);
                  }
                  // Don't reset modalType for other cases - preserve the current session
                  
                  // Clear all states
                  setExportedPrivateKey(''); // Clear exported private key
                  setShowPrivateKey(false); // Reset private key visibility
                  setPasskey(''); // Clear passkey
                  setConfirmPasskey(''); // Clear confirm passkey
                  setPreviousModalType(null); // Reset previous modal type
                }}
                className="text-gray-400 hover:text-white hover:bg-white/10 p-2"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>

            {/* Content based on step */}
            {migrationStep === 'info' && (
              <div className="space-y-4">
                {modalType === 'migration' ? (
                  <>
                    <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg p-4">
                      <div className="flex items-start space-x-3">
                        <AlertTriangle className="h-5 w-5 text-amber-400 mt-0.5 flex-shrink-0" />
                        <div>
                          <h3 className="text-amber-400 font-medium mb-2">Security Update Required</h3>
                          <p className="text-amber-300 text-sm">
                            Your wallet needs to be updated to the new security system. This will encrypt your private data with a passkey that only you know.
                          </p>
                        </div>
                      </div>
                    </div>
                    
                    <div className="space-y-3">
                      <h4 className="text-white font-medium">What happens during migration:</h4>
                      <ul className="text-gray-300 text-sm space-y-2">
                        <li className="flex items-start space-x-2">
                          <CheckCircle className="h-4 w-4 text-green-400 mt-0.5 flex-shrink-0" />
                          <span>Your private data will be encrypted.</span>
                        </li>
                        <li className="flex items-start space-x-2">
                          <CheckCircle className="h-4 w-4 text-green-400 mt-0.5 flex-shrink-0" />
                          <span>You'll need this passkey for all activities</span>
                        </li>
                        <li className="flex items-start space-x-2">
                          <CheckCircle className="h-4 w-4 text-green-400 mt-0.5 flex-shrink-0" />
                          <span>Your wallet will be fully secure</span>
                        </li>
                      </ul>
                    </div>
                  </>
                ) : modalType === 'send' ? (
                  <>
                    <div className="bg-purple-500/10 border border-purple-500/20 rounded-lg p-4">
                      <div className="flex items-start space-x-3">
                        <Send className="h-5 w-5 text-purple-400 mt-0.5 flex-shrink-0" />
                        <div>
                          <h3 className="text-purple-400 font-medium mb-2">Send Tokens</h3>
                          <p className="text-purple-300 text-sm">
                            Enter your passkey to authorize the token transfer. This ensures only you can send tokens from your wallet.
                          </p>
                        </div>
                      </div>
                    </div>
                    
                    <div className="space-y-3">
                      <h4 className="text-white font-medium">Transaction Details:</h4>
                      <ul className="text-gray-300 text-sm space-y-2">
                        <li className="flex items-start space-x-2">
                          <CheckCircle className="h-4 w-4 text-green-400 mt-0.5 flex-shrink-0" />
                          <span>Recipient: {sendFormData.recipientAddress}</span>
                        </li>
                        <li className="flex items-start space-x-2">
                          <CheckCircle className="h-4 w-4 text-green-400 mt-0.5 flex-shrink-0" />
                          <span>Amount: {sendFormData.amount} {sendFormData.tokenMint ? 'tokens' : 'SOL'}</span>
                        </li>
                        <li className="flex items-start space-x-2">
                          <CheckCircle className="h-4 w-4 text-green-400 mt-0.5 flex-shrink-0" />
                          <span>Type: {sendFormData.sendType === 'internal' ? 'Internal (.xito)' : 'External Wallet'}</span>
                        </li>
                      </ul>
                    </div>
                  </>
                ) : modalType === 'send-nft' ? (
                  <>
                    <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-4">
                      <div className="flex items-start space-x-3">
                        <Send className="h-5 w-5 text-blue-400 mt-0.5 flex-shrink-0" />
                        <div>
                          <h3 className="text-blue-400 font-medium mb-2">Send NFT</h3>
                          <p className="text-blue-300 text-sm">
                            Enter your passkey to authorize the NFT transfer. This ensures only you can send NFTs from your wallet.
                          </p>
                        </div>
                      </div>
                    </div>
                    
                    <div className="space-y-3">
                      <h4 className="text-white font-medium">Transaction Details:</h4>
                      <ul className="text-gray-300 text-sm space-y-2">
                        <li className="flex items-start space-x-2">
                          <CheckCircle className="h-4 w-4 text-green-400 mt-0.5 flex-shrink-0" />
                          <span>Recipient: {nftSendFormData.recipientAddress}</span>
                        </li>
                        <li className="flex items-start space-x-2">
                          <CheckCircle className="h-4 w-4 text-green-400 mt-0.5 flex-shrink-0" />
                          <span>NFT: {selectedNft?.name || 'Unknown NFT'}</span>
                        </li>
                        <li className="flex items-start space-x-2">
                          <CheckCircle className="h-4 w-4 text-green-400 mt-0.5 flex-shrink-0" />
                          <span>Type: {nftSendFormData.sendType === 'internal' ? 'Internal (.xito)' : 'External Wallet'}</span>
                        </li>
                      </ul>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-4">
                      <div className="flex items-start space-x-3">
                        <Shield className="h-5 w-5 text-blue-400 mt-0.5 flex-shrink-0" />
                        <div>
                          <h3 className="text-blue-400 font-medium mb-2">Create Secure Wallet</h3>
                          <p className="text-blue-300 text-sm">
                            Create a new Solana wallet with enhanced security. Your private data will be encrypted with a passkey that only you know.
                          </p>
                        </div>
                      </div>
                    </div>
                    
                    <div className="space-y-3">
                      <h4 className="text-white font-medium">What you'll get:</h4>
                      <ul className="text-gray-300 text-sm space-y-2">
                        <li className="flex items-start space-x-2">
                          <CheckCircle className="h-4 w-4 text-green-400 mt-0.5 flex-shrink-0" />
                          <span>A new Solana wallet address</span>
                        </li>
                        <li className="flex items-start space-x-2">
                          <CheckCircle className="h-4 w-4 text-green-400 mt-0.5 flex-shrink-0" />
                          <span>Passkey-encrypted private data</span>
                        </li>
                        <li className="flex items-start space-x-2">
                          <CheckCircle className="h-4 w-4 text-green-400 mt-0.5 flex-shrink-0" />
                          <span>Full access to all wallet features</span>
                        </li>
                      </ul>
                    </div>
                  </>
                )}

                <Button
                  onClick={() => setMigrationStep('password')}
                  className={`w-full text-white font-medium py-3 rounded-lg ${
                    modalType === 'migration' 
                      ? 'bg-amber-600 hover:bg-amber-700' 
                      : modalType === 'send'
                      ? 'bg-purple-600 hover:bg-purple-700'
                      : modalType === 'send-nft'
                      ? 'bg-blue-600 hover:bg-blue-700'
                      : 'bg-blue-600 hover:bg-blue-700'
                  }`}
                >
                  {modalType === 'migration' ? 'Continue to Setup' : 
                   modalType === 'send' ? 'Continue to Send Tokens' :
                   modalType === 'send-nft' ? 'Continue to Send NFT' :
                   'Create Wallet'}
                </Button>
              </div>
            )}

            {migrationStep === 'password' && (
              <div className="space-y-4">
                <p className="text-gray-400 text-sm text-center">
                  {modalType === 'export' 
                    ? 'Enter your passkey.'
                    : 'Set up your passkey.'
                  }
                </p>
                
                <div className="space-y-3">
                  <div>
                    <label className="block text-gray-300 text-sm mb-2">Passkey</label>
                    <input
                      type="text"
                      value={passkey}
                      onChange={(e) => {
                        const value = e.target.value.replace(/\D/g, ''); // Only allow digits
                        setPasskey(value);
                      }}
                      placeholder="Enter 6-digit passkey"
                      maxLength={6}
                      inputMode="numeric"
                      pattern="[0-9]*"
                      className="w-full bg-slate-800 border border-white/20 rounded-lg px-3 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-amber-500 text-center tracking-widest"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-gray-300 text-sm mb-2">Confirm Passkey</label>
                    <input
                      type="text"
                      value={confirmPasskey}
                      onChange={(e) => {
                        const value = e.target.value.replace(/\D/g, ''); // Only allow digits
                        setConfirmPasskey(value);
                      }}
                      placeholder="Confirm 6-digit passkey"
                      maxLength={6}
                      inputMode="numeric"
                      pattern="[0-9]*"
                      className="w-full bg-slate-800 border border-white/20 rounded-lg px-3 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-amber-500 text-center tracking-widest"
                    />
                  </div>

                  {/* Security Note */}
                  <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-3">
                    <div className="flex items-start space-x-2">
                      <AlertTriangle className="h-4 w-4 text-red-400 mt-0.5 flex-shrink-0" />
                      <p className="text-red-300 text-xs">
                        <strong>Note:</strong> We do not store your passkey and cannot be recovered if forgotten. Please keep your passkey safe.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex space-x-3">
                  <Button
                    onClick={() => {
                      // For send operations, go back to the previous modal instead of info step
                      if (modalType === 'send' || modalType === 'send-nft') {
                        safeConsole.log('Back button clicked for send operation:', { modalType, previousModalType });
                        setShowMigrationModal(false);
                        if (modalType === 'send') {
                          safeConsole.log('Setting showSendModal to true');
                          setShowSendModal(true);
                        } else if (modalType === 'send-nft') {
                          safeConsole.log('Setting showNftSendModal to true');
                          setShowNftSendModal(true);
                        }
                        // Clear states
                        setPasskey('');
                        setConfirmPasskey('');
                        setPreviousModalType(null);
                      } else if (modalType === 'export') {
                        // For export private key, close the modal completely
                        setShowMigrationModal(false);
                        // Clear export-related states
                        setExportedPrivateKey('');
                        setShowPrivateKey(false);
                        setPasskey('');
                        setConfirmPasskey('');
                        setPreviousModalType(null);
                      } else {
                        // For other operations, go back to info step
                        setMigrationStep('info');
                      }
                    }}
                    variant="outline"
                    className="flex-1 border-white/20 text-white hover:bg-white/10"
                  >
                    Back
                  </Button>
                  <Button
                    onClick={() => {
                      if (passkey !== confirmPasskey) {
                        toast({
                          title: "Passwords don't match",
                          variant: "destructive"
                        });
                        return;
                      }
                      if (!/^\d{6}$/.test(passkey)) {
                        toast({
                          title: "Invalid passkey format",
                          description: "Passkey must be exactly 6 digits",
                          variant: "destructive"
                        });
                        return;
                      }
                      setMigrationStep('processing');
                      
                      // Call appropriate function based on modal type
                      if (modalType === 'migration') {
                        migrateWallet();
                      } else if (modalType === 'create') {
                        createWalletWithPasskey(passkey);
                      } else if (modalType === 'export') {
                        exportPrivateKeyWithPasskey(passkey);
                      } else if (modalType === 'send') {
                        sendTokensWithPasskey(passkey);
                      } else if (modalType === 'send-nft') {
                        sendNft(passkey);
                      }
                    }}
                    disabled={!passkey || !confirmPasskey}
                                      className={`flex-1 text-white font-medium disabled:bg-gray-600 disabled:cursor-not-allowed ${
                    modalType === 'migration' 
                      ? 'bg-amber-600 hover:bg-amber-700' : 
                    modalType === 'create' 
                      ? 'bg-blue-600 hover:bg-blue-700' : 
                    modalType === 'export' 
                      ? 'bg-green-600 hover:bg-green-700' :
                    modalType === 'send-nft'
                      ? 'bg-blue-600 hover:bg-blue-700' :
                      'bg-purple-600 hover:bg-purple-700'
                  }`}
                >
                  {modalType === 'migration' ? 'Secure Wallet' : 
                   modalType === 'create' ? 'Create Wallet' : 
                   modalType === 'export' ? 'Export Private Key' : 
                   modalType === 'send-nft' ? 'Send NFT' : 'Send Tokens'}
                </Button>
                </div>
              </div>
            )}

            {migrationStep === 'processing' && (
              <div className="text-center space-y-4">
                <div className={`animate-spin rounded-full h-12 w-12 border-b-2 mx-auto ${
                  modalType === 'migration' ? 'border-amber-500' : 
                  modalType === 'create' ? 'border-blue-500' : 
                  modalType === 'export' ? 'border-green-500' : 
                  modalType === 'send-nft' ? 'border-blue-500' : 'border-purple-500'
                }`}></div>
                <h3 className="text-white font-medium">
                  {modalType === 'migration' ? 'Securing Your Wallet' : 
                   modalType === 'create' ? 'Creating Your Wallet' : 
                   modalType === 'export' ? 'Exporting Private Key' : 
                   modalType === 'send-nft' ? 'Sending NFT' : 'Sending Tokens'}
                </h3>
                <p className="text-gray-400 text-sm">
                  {modalType === 'migration' 
                    ? 'Please wait while we encrypt your wallet with the passkey...' :
                   modalType === 'create' 
                    ? 'Please wait while we create your new wallet...' :
                   modalType === 'export' 
                    ? 'Please wait while we decrypt your private key...' :
                   modalType === 'send-nft'
                    ? 'Please wait while we process your NFT transfer...' :
                    'Please wait while we process your transaction...'
                  }
                </p>
              </div>
            )}

            {migrationStep === 'success' && (
              <div className="text-center space-y-4">
                <div className="text-green-500 text-5xl mb-3">✓</div>
                <h3 className="text-white font-medium">
                  {modalType === 'migration' ? 'Wallet Secured!' : 
                   modalType === 'create' ? 'Wallet Created!' : 
                   modalType === 'export' ? 'Private Key Exported!' : 
                   modalType === 'send-nft' ? 'NFT Sent!' : 'Tokens Sent!'}
                </h3>
                <p className="text-gray-400 text-sm">
                  {modalType === 'migration' 
                    ? 'Your wallet has been successfully encrypted with the passkey. You can now use all wallet features.' :
                   modalType === 'create' 
                    ? 'Your new wallet has been successfully created and secured with your passkey. You can now use all XITO wallet features.' :
                   modalType === 'export' 
                    ? 'Your private key has been successfully exported. Please keep it safe and secure.' :
                   modalType === 'send-nft'
                    ? 'Your NFT has been sent successfully. The transaction is being processed on the blockchain.' :
                    'Your tokens have been sent successfully. The transaction is being processed on the blockchain.'
                  }
                </p>

                {/* Private Key Display Section - Only show for export operations */}
                {modalType === 'export' && exportedPrivateKey && (
                  <div className="mt-6 p-4 bg-gray-800/50 border border-gray-600/30 rounded-lg max-w-full overflow-hidden">
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="text-white font-medium text-sm">Private Key</h4>
                      <div className="flex items-center space-x-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setShowPrivateKey(!showPrivateKey)}
                          className="text-gray-400 hover:text-white hover:bg-white/10 p-2"
                          title={showPrivateKey ? "Hide Private Key" : "Show Private Key"}
                        >
                          {showPrivateKey ? (
                            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.878 9.878L3 3m6.878 6.878L21 21" />
                            </svg>
                          ) : (
                            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                            </svg>
                          )}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={copyPrivateKeyToClipboard}
                          className="text-gray-400 hover:text-white hover:bg-white/10 p-2"
                          title="Copy Private Key"
                        >
                          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                          </svg>
                        </Button>
                      </div>
                    </div>
                    
                    <div className="bg-gray-900/50 p-3 rounded border border-gray-600/30 max-w-full overflow-hidden">
                      {showPrivateKey ? (
                        <p className="text-green-400 font-mono text-sm break-all">{exportedPrivateKey}</p>
                      ) : (
                        <p className="text-gray-500 font-mono text-sm break-all">••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••</p>
                      )}
                    </div>
                    
                    <div className="mt-3 flex space-x-2">
                      <Button
                        onClick={downloadPrivateKeyFile}
                        className="flex-1 bg-blue-600 hover:bg-blue-700 text-white text-sm py-2 rounded"
                      >
                        <svg className="h-4 w-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.5a1 1 0 01.5.5l4.5 4.5a1 1 0 01.5.5V19a2 2 0 01-2 2z" />
                        </svg>
                        Download File
                      </Button>
                    </div>
                  </div>
                )}
                <Button
                  onClick={() => {
                    setShowMigrationModal(false);
                    setMigrationStep('info');
                    setPasskey('');
                    setConfirmPasskey('');
                    setExportedPrivateKey(''); // Clear exported private key
                    setShowPrivateKey(false); // Reset private key visibility
                    
                    // If wallet was created, close the create modal and show the new wallet
                    if (modalType === 'create' && newWallet) {
                      closeCreateModal();
                      finalizeWalletCreation();
                    }
                    
                    // If tokens were sent, close the send modal
                    if (modalType === 'send') {
                      closeSendModal();
                    }
                  }}
                  className="w-full bg-green-600 hover:bg-green-700 text-white font-medium py-3 rounded-lg"
                >
                  Continue
                </Button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Mobile Navigation Bar - Only visible on mobile */}
      <div className="sm:hidden fixed bottom-0 left-0 right-0 bg-gradient-to-r from-slate-900/95 to-slate-800/95 backdrop-blur-xl border-t border-white/20 shadow-2xl z-[9999]">
        <nav className="flex justify-around items-center h-12">
          {/* Dashboard Button */}
          <div className="flex-1 h-full flex items-center justify-center border-r border-white/10">
            <Button
              variant="ghost"
              onClick={() => navigate('/dashboard')}
              className="flex flex-col items-center text-white hover:bg-white/10 hover:text-white h-full px-2 w-full rounded-none"
            >
              <Home className="h-4 w-4 mb-1" />
              <span className="text-xs">Dashboard</span>
            </Button>
          </div>

          {/* Wallet Button - Current page (highlighted) */}
          <div className="flex-1 h-full flex items-center justify-center bg-gradient-to-r from-purple-600/20 to-cyan-600/20 border-r border-white/10">
            <Button
              variant="ghost"
              onClick={() => navigate('/wallet')}
              className="flex flex-col items-center text-white h-full px-2 w-full rounded-none hover:bg-white/10"
            >
              <WalletIcon className="h-4 w-4 mb-1" />
              <span className="text-xs">Wallet</span>
            </Button>
          </div>

          {/* XITO-AI Button */}
          <div className="flex-1 h-full flex items-center justify-center border-r border-white/10">
            <Button
              variant="ghost"
              onClick={() => navigate('/xito-ai')}
              className="flex flex-col items-center text-white hover:bg-white/10 hover:text-white h-full px-2 w-full rounded-none"
            >
              <Bot className="h-4 w-4 mb-1" />
              <span className="text-xs">XITO-AI</span>
            </Button>
          </div>

          {/* Games Button */}
          <div className="flex-1 h-full flex items-center justify-center border-r border-white/10">
            <Button
              variant="ghost"
              onClick={() => navigate('/games')}
              className="flex flex-col items-center text-white hover:bg-white/10 hover:text-white h-full px-2 w-full rounded-none"
            >
              <svg className="h-4 w-4 mb-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.828 14.828a4 4 0 01-5.656 0M9 10h1m4 0h1m-6 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span className="text-xs">Games</span>
            </Button>
          </div>          

          {/* Launchpad Button */}
          <div className="flex-1 h-full flex items-center justify-center">
            <Button
              variant="ghost"
              onClick={() => navigate('/launchpad')}
              className="flex flex-col items-center text-white hover:bg-white/10 hover:text-white h-full px-2 w-full rounded-none"
            >
              <Rocket className="h-4 w-4 mb-1" />
              <span className="text-xs">Launchpad</span>
            </Button>
          </div>
        </nav>
      </div>

            {/* NFT Details Modal */}
      {showNftDetailsModal && selectedNft && (
        <div className="fixed inset-0 z-[9999] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          {/* Backdrop - Click outside to close */}
          <div 
            className="absolute inset-0"
            onClick={closeNftDetailsModal}
          />
          <div className="bg-gray-900 border border-white/20 rounded-xl max-w-sm w-full max-h-[90vh] relative z-10 flex flex-col">
            {/* Close Button - Top Right */}
            <Button
              variant="ghost"
              size="sm"
              onClick={closeNftDetailsModal}
              className="absolute top-3 right-3 text-gray-400 hover:text-white hover:bg-white/10 p-2 z-10"
            >
              <X className="h-5 w-5" />
            </Button>

            {/* Content */}
            <div className="p-4 space-y-3 flex-1 overflow-hidden">
              {/* NFT Image */}
              <div className="text-center">
                <div className="w-24 h-24 rounded-xl mx-auto overflow-hidden bg-gradient-to-br from-blue-500 to-indigo-500 flex items-center justify-center mb-2 relative flex-shrink-0">
                  {selectedNft.imageUrl ? (
                    <>
                      {/* Loading spinner */}
                      {nftImageLoading[selectedNft.mint] !== false && (
                        <div className="absolute inset-0 flex items-center justify-center bg-gray-800/50">
                          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
                        </div>
                      )}
                      
                      {/* NFT Image */}
                      <img 
                        src={selectedNft.imageUrl} 
                        alt={selectedNft.name}
                        className="w-full h-full object-cover"
                        onLoad={() => handleNftImageLoad(selectedNft.mint)}
                        onError={() => handleNftImageError(selectedNft.mint)}
                        style={{ display: nftImageLoading[selectedNft.mint] === false ? 'block' : 'none' }}
                      />
                    </>
                  ) : null}
                  
                  {/* Fallback symbol */}
                  <div 
                    className={`w-full h-full flex items-center justify-center ${
                      selectedNft.imageUrl && nftImageLoading[selectedNft.mint] === false ? 'hidden' : 'flex'
                    }`}
                  >
                    <span className="text-white font-bold text-2xl">
                      {selectedNft.symbol.charAt(0)}
                    </span>
                  </div>
                </div>
                <h3 className="text-white text-base font-semibold mb-1">
                  {selectedNft.name}
                </h3>
                <p className="text-gray-400 text-xs mb-2">
                  {selectedNft.symbol}
                </p>
                {selectedNft.description && (
                  <p className="text-gray-300 text-xs max-w-xs mx-auto leading-relaxed line-clamp-2">
                    {selectedNft.description}
                  </p>
                )}
              </div>

              {/* NFT Attributes - Scrollable section */}
              {selectedNft.attributes && selectedNft.attributes.length > 0 && (
                <div className="bg-gray-800/50 rounded-lg p-2 flex-shrink-0">
                  <h4 className="text-white font-medium text-xs mb-2">Attributes</h4>
                  <div className="grid grid-cols-2 gap-1 max-h-20 overflow-y-auto">
                    {selectedNft.attributes.map((attr, index) => (
                      <div key={index} className="bg-gray-700/50 rounded p-1 flex-shrink-0">
                        <div className="text-purple-400 text-xs font-medium uppercase tracking-wide truncate">
                          {attr.trait_type || 'Attr'}
                        </div>
                        <div className="text-white text-xs truncate">
                          {attr.value || 'Unknown'}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="space-y-2 pt-2 flex-shrink-0">
                <Button
                  onClick={() => openNftSendModal(selectedNft)}
                  className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-medium py-2 rounded-lg transition-all duration-200 text-sm"
                >
                  <Send className="w-4 h-4 mr-2" />
                  Send NFT
                </Button>
                
                <Button
                  onClick={() => {
                    window.open(`https://explorer.solana.com/address/${selectedNft.mint}?cluster=mainnet-beta`, '_blank');
                  }}
                  variant="ghost"
                  className="w-full text-gray-400 hover:text-gray-300 hover:bg-gray-500/10 text-xs py-2"
                >
                  <ExternalLink className="w-3 h-3 mr-2" />
                  View on Explorer
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* NFT Send Modal */}
      {showNftSendModal && selectedNft && (
        <div className="fixed inset-0 z-[9999] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          {/* Backdrop - Click outside to close */}
          <div 
            className="absolute inset-0"
            onClick={closeNftSendModal}
          />
          <div className="bg-gray-900 border border-white/20 rounded-xl max-w-md w-full max-h-[90vh] overflow-y-auto relative z-10">
            {/* Close Button - Top Right */}
            <Button
              variant="ghost"
              size="sm"
              onClick={closeNftSendModal}
              className="absolute top-3 right-3 text-gray-400 hover:text-white hover:bg-white/10 p-2 z-10"
            >
              <X className="h-5 w-5" />
            </Button>

                         {/* Header */}
             <div className="text-center pt-6 pb-4">
               <h3 className="text-white text-lg font-semibold">
                 {nftSending ? 'Sending NFT...' : nftSendSuccess ? 'Transaction Complete!' : 'Send NFT'}
               </h3>
              <div className="flex items-center justify-center space-x-3 mb-4">
                <div className="w-16 h-16 rounded-xl overflow-hidden bg-gradient-to-br from-blue-500 to-indigo-500 flex items-center justify-center">
                  {selectedNft.imageUrl ? (
                    <img 
                      src={selectedNft.imageUrl} 
                      alt={selectedNft.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-white font-bold text-2xl">
                      {selectedNft.symbol.charAt(0)}
                    </span>
                  )}
                </div>
                <div className="text-left">
                  <h3 className="text-white font-semibold">{selectedNft.name}</h3>
                  <p className="text-gray-400 text-sm">{selectedNft.symbol}</p>
                </div>
                             </div>
             </div>

             {/* Form */}
            <div className="px-6 pb-6 space-y-4">
              {/* Send Type Toggle */}
              <div className="flex space-x-2 bg-white/5 rounded-lg p-1">
                <Button
                  variant={nftSendFormData.sendType === 'internal' ? 'default' : 'ghost'}
                  onClick={() => handleNftSendFormChange('sendType', 'internal')}
                  className={`flex-1 ${
                    nftSendFormData.sendType === 'internal' 
                      ? 'bg-blue-600 text-white' 
                      : 'text-gray-400 hover:text-white hover:bg-white/10'
                  }`}
                >
                  Internal (.xito)
                </Button>
                <Button
                  variant={nftSendFormData.sendType === 'external' ? 'default' : 'ghost'}
                  onClick={() => handleNftSendFormChange('sendType', 'external')}
                  className={`flex-1 ${
                    nftSendFormData.sendType === 'external' 
                      ? 'bg-blue-600 text-white' 
                      : 'text-gray-400 hover:text-white hover:bg-white/10'
                  }`}
                >
                  External Wallet
                </Button>
              </div>

              {/* Recipient Address */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  {nftSendFormData.sendType === 'internal' ? 'Username' : 'Wallet Address'}
                </label>
                <input
                  type="text"
                  value={nftSendFormData.recipientAddress}
                  onChange={(e) => handleNftSendFormChange('recipientAddress', e.target.value)}
                  placeholder={nftSendFormData.sendType === 'internal' ? 'Enter username (e.g., john.xito)' : 'Enter Solana wallet address'}
                  className="w-full px-3 py-2 bg-gray-800 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                {/* Username validation feedback for internal transfers */}
                {nftSendFormData.sendType === 'internal' && nftSendFormData.recipientAddress && (
                  <div className="mt-1">
                    {nftSendFormData.recipientAddress.endsWith('.xito') ? (
                      <div className="text-green-400 text-xs flex items-center">
                        <span className="mr-1">✓</span> Valid username format
                      </div>
                    ) : (
                      <div className="text-red-400 text-xs flex items-center">
                        <span className="mr-1">✗</span> Username must end with .xito
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Message */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Message (Optional)
                </label>
                <textarea
                  value={nftSendFormData.message}
                  onChange={(e) => handleNftSendFormChange('message', e.target.value)}
                  placeholder="Add a message..."
                  rows={3}
                  className="w-full px-3 py-2 bg-gray-800 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                />
              </div>

              {/* Send Button */}
              <Button
                onClick={handleNftSendConfirmation}
                disabled={
                  !nftSendFormData.recipientAddress || 
                  nftSending || 
                  (nftSendFormData.sendType === 'internal' && !nftSendFormData.recipientAddress.endsWith('.xito'))
                }
                className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-medium py-3 rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Send className="w-4 h-4 mr-2" />
                {nftSending ? 'Sending...' : 'Send NFT'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* NFT Send Confirmation Modal */}
      {showNftSendConfirmation && nftSendConfirmationData && (
        <div 
          className="fixed inset-0 z-[9999] flex items-center justify-center"
          onKeyDown={(e) => {
            if (e.key === 'Escape' && !nftSending) {
              closeNftSendModal();
            }
          }}
          tabIndex={0}
        >
          {/* Backdrop */}
          <div 
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
          />
          
          {/* Modal */}
          <div className="relative bg-gradient-to-br from-gray-900 to-gray-800 border border-white/20 rounded-xl p-6 w-full max-w-md mx-4">
            {/* Header */}
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-white text-lg font-semibold">
                {nftSending ? 'Sending NFT...' : nftSendSuccess ? 'Transaction Complete!' : 'Send NFT Confirmation'}
              </h3>
              <Button
                variant="ghost"
                size="sm"
                onClick={nftSending ? undefined : closeNftSendModal}
                disabled={nftSending}
                className="text-gray-400 hover:text-white hover:bg-white/10 p-2 disabled:cursor-not-allowed"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>
            
            {/* Confirmation Details */}
            <div className="space-y-3 mb-4">
              {nftSending ? (
                <div className="text-center py-4">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto mb-3"></div>
                  <p className="text-blue-400 text-sm font-medium">Processing transaction...</p>
                  <p className="text-gray-400 text-xs">Please wait, do not close this window</p>
                </div>
              ) : nftSendSuccess ? (
                <div className="text-center py-4">
                  <div className="text-green-500 text-4xl mb-3">✓</div>
                  <p className="text-green-400 text-sm font-medium">Transaction Successful!</p>
                  <p className="text-blue-400 text-xs mb-2">Refreshing collectibles...</p>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-500 mx-auto"></div>
                  <p className="text-gray-400 text-xs mt-2">Modal will close automatically</p>
                </div>
              ) : (
                <>
                  <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-3 mb-3">
                    <p className="text-blue-400 text-sm font-medium">
                      {nftSendConfirmationData.sendType === 'internal' ? 'Internal transfer' : 'External Wallet'}
                    </p>
                    <p className="text-blue-300 text-xs">
                      {nftSendConfirmationData.sendType === 'internal' 
                        ? 'Sending to another XITO user account' 
                        : 'Sending to an external Solana wallet'
                      }
                    </p>
                  </div>
                  <p className="text-gray-300 text-sm">
                    You are about to send {nftSendConfirmationData.nftName} ({nftSendConfirmationData.nftSymbol}) to {nftSendConfirmationData.recipient}.
                  </p>
                  {nftSendConfirmationData.message && (
                    <p className="text-gray-300 text-sm">Message: {nftSendConfirmationData.message}</p>
                  )}
                </>
              )}
            </div>

            {/* Actions */}
            <div className="flex space-x-3">
              {!nftSendSuccess && (
                <Button
                  onClick={closeNftSendModal}
                  disabled={nftSending}
                  variant="outline"
                  className="flex-1 border-white/20 text-white hover:bg-white/10 disabled:cursor-not-allowed"
                >
                  Cancel
                </Button>
              )}
              <Button
                onClick={nftSendSuccess ? closeNftSendModal : () => {
                  safeConsole.log('NFT Confirm & Send button clicked');
                  // Open passkey modal for NFT sending (keep confirmation modal open)
                  setPreviousModalType('send-nft');
                  setModalType('send-nft');
                  setMigrationStep('password');
                  setPasskey('');
                  setConfirmPasskey('');
                  setShowMigrationModal(true);
                  safeConsole.log('Passkey modal should be open now');
                  // Don't close confirmation modal - it will show success state
                }}
                disabled={nftSending}
                className={`flex-1 ${
                  nftSendSuccess 
                    ? 'bg-green-600 hover:bg-green-700 text-white' 
                    : 'bg-blue-600 hover:bg-blue-700 text-white disabled:bg-blue-400 disabled:cursor-not-allowed'
                }`}
              >
                {nftSendSuccess ? 'Close' : 'Confirm & Send'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Wallet;
