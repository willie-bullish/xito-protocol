import { Connection, PublicKey } from '@solana/web3.js';
import bs58 from 'bs58';
import nacl from 'tweetnacl';
import { safeConsole } from '../utils/console';
import rpcService from './rpc-service';

class SolanaWalletService {
  constructor() {
    this.rpcService = rpcService;
    this.wallet = null;
    this.publicKey = null;
    this.isMobileDevice = this.checkIfMobileDevice();
    this.lastMobileRedirectUrl = null;
    this.mobileWalletName = null;
  }

  // Check if device is mobile
  checkIfMobileDevice() {
    if (typeof window !== 'undefined') {
      // More comprehensive mobile detection
      const userAgent = navigator.userAgent.toLowerCase();
      const isMobile = /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini/i.test(userAgent);
      const isTablet = /ipad|android(?=.*\b(?!.*\b(?:mobile|phone)\b))/.test(userAgent);
      
      // Check if we're in a mobile browser
      const isMobileBrowser = isMobile || isTablet;
      
      // Check if we're in a WebView (like in wallet apps)
      const isWebView = /wv|webview/i.test(userAgent);
      
      // Check if we're in Phantom's dApp browser
      const isPhantomDappBrowser = /phantom/i.test(userAgent) && isWebView;
      
      // Check if we're in Solflare's dApp browser
      const isSolflareDappBrowser = /solflare/i.test(userAgent) && isWebView;
      
      safeConsole.log('Mobile detection:', {
        userAgent: userAgent.substring(0, 100) + '...',
        isMobile,
        isTablet,
        isMobileBrowser,
        isWebView,
        isPhantomDappBrowser,
        isSolflareDappBrowser
      });
      
      return isMobileBrowser || isWebView;
    }
    return false;
  }
  
  // Check if Phantom or Solflare is installed
  isWalletInstalled() {
    // On mobile, we need to check if we're in a WebView or if deep links are available
    if (this.isMobileDevice) {
      // Check if we're in a WebView (likely inside a wallet app)
      const userAgent = navigator.userAgent.toLowerCase();
      const isWebView = /wv|webview/i.test(userAgent);
      
      if (isWebView) {
        // We're in a WebView, likely inside a wallet app
        if (process.env.NODE_ENV === 'development') {
          safeConsole.log('Detected WebView - likely in wallet app');
        }
        return true;
      }
      
      // Check if we can detect wallet extensions (some mobile browsers support them)
      const hasPhantomExtension = typeof window !== 'undefined' && window.solana && (window.solana.isPhantom || window.solana._isPhantom);
      const hasSolflareExtension = typeof window !== 'undefined' && window.solflare && (window.solflare.isSolflare || window.solflare._isSolflare);
      
      if (hasPhantomExtension || hasSolflareExtension) {
        if (process.env.NODE_ENV === 'development') {
          safeConsole.log('Mobile wallet extension detected:', { hasPhantomExtension, hasSolflareExtension });
        }
        return true;
      }
      
      // For mobile browsers without extensions, assume deep links are available
      if (process.env.NODE_ENV === 'development') {
        safeConsole.log('Mobile browser detected - assuming deep links available');
      }
      return true;
    }
    
    // Desktop browser extension check
    return (
      (typeof window !== 'undefined' && typeof window.solana !== 'undefined') ||
      (typeof window !== 'undefined' && typeof window.solflare !== 'undefined')
    );
  }

  // Wait for wallet extensions to initialize
  async waitForWalletExtensions(maxWaitMs = 2000) {
    const startTime = Date.now();
    
    while (Date.now() - startTime < maxWaitMs) {
      if (this.isWalletInstalled()) {
        return true;
      }
      // Wait 100ms before checking again
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    
    return this.isWalletInstalled();
  }

  // Get available wallet
  getWallet() {
    if (typeof window === 'undefined') return null;
    
    // Check for Phantom wallet
    // Sometimes the isPhantom property might not be immediately available
    if (window.solana) {
      if (window.solana.isPhantom || window.solana._isPhantom) {
        if (process.env.NODE_ENV === 'development') {
          safeConsole.log('Phantom wallet detected');
        }
        return window.solana;
      }
    }
    
    // Check for Solflare wallet
    if (window.solflare) {
      if (window.solflare.isSolflare || window.solflare._isSolflare) {
        if (process.env.NODE_ENV === 'development') {
          safeConsole.log('Solflare wallet detected');
        }
        return window.solflare;
      }
    }

    // Check for generic Solana wallet adapter
    if (window.solana) {
      if (process.env.NODE_ENV === 'development') {
        safeConsole.log('Generic Solana wallet detected');
      }
      return window.solana;
    }

    // Check for wallet in local storage
    const lastWalletName = localStorage.getItem('lastWalletName');
    if (lastWalletName === 'Phantom' && window.solana) {
      return window.solana;
    } else if (lastWalletName === 'Solflare' && window.solflare) {
      return window.solflare;
    }

    return null;
  }

  // Get wallet name for display
  getWalletName() {
    // For mobile, return stored wallet name if available
    if (this.isMobileDevice && this.mobileWalletName) {
      return this.mobileWalletName;
    }
    
    // Return name from stored preference if we don't have a wallet yet
    if (this.isMobileDevice && localStorage.getItem('lastMobileWalletName')) {
      return localStorage.getItem('lastMobileWalletName');
    }
    
    // Check for stored wallet name first
    const storedWalletName = localStorage.getItem('lastWalletName');
    if (process.env.NODE_ENV === 'development') {
      safeConsole.log('Stored wallet name:', storedWalletName);
    }
    
    if (typeof window === 'undefined') return 'Solana Wallet';
    
    // Check which wallet is actually available
    const hasPhantom = window.solana && (window.solana.isPhantom || window.solana._isPhantom);
    const hasSolflare = window.solflare && (window.solflare.isSolflare || window.solflare._isSolflare);
    
    if (process.env.NODE_ENV === 'development') {
      safeConsole.log('Wallet detection - Phantom:', hasPhantom, 'Solflare:', hasSolflare);
    }
    
    if (hasPhantom) {
      const walletName = 'Phantom';
      localStorage.setItem('lastWalletName', walletName);
      if (process.env.NODE_ENV === 'development') {
        safeConsole.log('Returning Phantom wallet name');
      }
      return walletName;
    }
    
    if (hasSolflare) {
      const walletName = 'Solflare';
      localStorage.setItem('lastWalletName', walletName);
      if (process.env.NODE_ENV === 'development') {
        safeConsole.log('Returning Solflare wallet name');
      }
      return walletName;
    }

    if (process.env.NODE_ENV === 'development') {
      safeConsole.log('No specific wallet detected, returning generic name');
    }
    return 'Solana Wallet';
  }

  // Eagerly connect to an already-approved wallet
  async connectEagerly() {
    try {
      const wallet = this.getWallet();
      if (!wallet) {
        return null;
      }

      // Attempt to connect without prompting the user
      const response = await wallet.connect({ onlyIfTrusted: true });
      if (!response.publicKey) {
        return null;
      }

      this.wallet = wallet;
      this.publicKey = response.publicKey;
      if (process.env.NODE_ENV === 'development') {
        safeConsole.log('Eagerly connected to wallet:', {
          publicKey: this.publicKey.toString(),
          wallet: this.getWalletName(),
        });
      }

      return this.publicKey.toString();
    } catch (error) {
      // This is expected if the user hasn't connected before
      if (process.env.NODE_ENV === 'development') {
        safeConsole.log('Eager connect failed:', error.message);
      }
      return null;
    }
  }

  // Generate state for deep linking to prevent CSRF attacks
  generateState() {
    const array = new Uint8Array(32);
    crypto.getRandomValues(array);
    return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
  }

  // Save the current URL for returning from mobile wallet
  saveCurrentUrlForReturn() {
    const currentUrl = window.location.href.split('?')[0]; // Remove query params
    return encodeURIComponent(currentUrl);
  }

  // Create deep link URL for Phantom mobile
  createPhantomDeepLink(action = 'connect', payload = {}) {
    const state = this.generateState();
    localStorage.setItem('walletLinkState', state);
    const returnUrl = this.saveCurrentUrlForReturn();
    
    if (process.env.NODE_ENV === 'development') {
      safeConsole.log('Creating Phantom deep link:', { action, returnUrl, state });
    }
    
    // For connection, we just need the basic URL
    if (action === 'connect') {
      const deepLink = `https://phantom.app/ul/v1/connect?app_url=${returnUrl}&redirect_link=${returnUrl}&dapp_encryption_public_key=null&state=${state}`;
      if (process.env.NODE_ENV === 'development') {
        safeConsole.log('Phantom connect deep link:', deepLink);
      }
      return deepLink;
    }
    
    // For signing, include the message
    else if (action === 'signMessage' && payload.message) {
      // Convert Uint8Array to base64 string
      const messageString = Array.from(payload.message).map(byte => String.fromCharCode(byte)).join('');
      const encodedMessage = btoa(messageString);
      
      const deepLink = `https://phantom.app/ul/v1/signMessage?app_url=${returnUrl}&redirect_link=${returnUrl}&message=${encodeURIComponent(encodedMessage)}&state=${state}`;
      if (process.env.NODE_ENV === 'development') {
        safeConsole.log('Phantom sign deep link:', deepLink);
      }
      return deepLink;
    }
    
    return null;
  }

  // Create deep link URL for Solflare mobile
  createSolflareDeepLink(action = 'connect', payload = {}) {
    const returnUrl = this.saveCurrentUrlForReturn();
    
    // For connection
    if (action === 'connect') {
      return `https://solflare.com/ul/v1/connect?app_url=${returnUrl}&redirect_link=${returnUrl}`;
    }
    
    // For signing
    else if (action === 'signMessage' && payload.message) {
      const encodedMessage = encodeURIComponent(btoa(String.fromCharCode.apply(null, payload.message)));
      return `https://solflare.com/ul/v1/signMessage?app_url=${returnUrl}&redirect_link=${returnUrl}&message=${encodedMessage}`;
    }
    
    return null;
  }

  // Open mobile wallet app with the provided deep link
  openMobileWallet(deepLink, walletName) {
    if (!deepLink) return false;
    
    // Store info about this redirect for when we return
    this.lastMobileRedirectUrl = window.location.href;
    this.mobileWalletName = walletName;
    localStorage.setItem('lastMobileWalletName', walletName);
    
    // Open the wallet in a new tab
    window.location.href = deepLink;
    return true;
  }

  // Open wallet selection dialog for mobile
  async openMobileWalletSelector() {
    return new Promise((resolve) => {
      // Create a simple modal for wallet selection
      const modal = document.createElement('div');
      modal.style = 'position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.8); z-index: 9999; display: flex; flex-direction: column; align-items: center; justify-content: center;';
      
      const modalContent = document.createElement('div');
      modalContent.style = 'background: #1a1a2e; border-radius: 16px; padding: 24px; width: 80%; max-width: 400px; text-align: center;';
      
      const title = document.createElement('h3');
      title.innerText = 'Select Your Wallet';
      title.style = 'color: white; margin-bottom: 20px; font-size: 18px;';
      
      const phantomBtn = document.createElement('button');
      phantomBtn.innerText = 'Phantom';
      phantomBtn.style = 'background: linear-gradient(to right, #7a51db, #9f7fe6); color: white; border: none; border-radius: 8px; padding: 12px; width: 100%; margin-bottom: 12px; font-weight: bold;';
      
      const solflareBtn = document.createElement('button');
      solflareBtn.innerText = 'Solflare';
      solflareBtn.style = 'background: linear-gradient(to right, #ff8a00, #ff6b2b); color: white; border: none; border-radius: 8px; padding: 12px; width: 100%; margin-bottom: 12px; font-weight: bold;';
      
      const cancelBtn = document.createElement('button');
      cancelBtn.innerText = 'Cancel';
      cancelBtn.style = 'background: rgba(255,255,255,0.1); color: white; border: none; border-radius: 8px; padding: 12px; width: 100%; font-weight: bold;';
      
      // Add click handlers
      phantomBtn.onclick = () => {
        document.body.removeChild(modal);
        resolve('phantom');
      };
      
      solflareBtn.onclick = () => {
        document.body.removeChild(modal);
        resolve('solflare');
      };
      
      cancelBtn.onclick = () => {
        document.body.removeChild(modal);
        resolve(null);
      };
      
      // Assemble modal
      modalContent.appendChild(title);
      modalContent.appendChild(phantomBtn);
      modalContent.appendChild(solflareBtn);
      modalContent.appendChild(cancelBtn);
      modal.appendChild(modalContent);
      
      document.body.appendChild(modal);
    });
  }
  
  // Connect wallet - now with mobile support
  async connect() {
    try {
      // Check if we're in a wallet's dApp browser
      const dappBrowserInfo = this.isInWalletDappBrowser();
      
      if (process.env.NODE_ENV === 'development') {
        safeConsole.log('dApp browser info:', dappBrowserInfo);
      }
      
      // If we're in a dApp browser, use the desktop flow (with popups)
      if (dappBrowserInfo.isInDappBrowser) {
        if (process.env.NODE_ENV === 'development') {
          safeConsole.log('Using desktop flow for dApp browser:', dappBrowserInfo.wallet);
        }
        
        // Use desktop flow for dApp browsers
        const wallet = this.getWallet();
        
        if (!wallet) {
          throw new Error('No Solana wallet found. Please install Phantom or Solflare wallet.');
        }

        if (process.env.NODE_ENV === 'development') {
          safeConsole.log('Attempting to connect to wallet:', this.getWalletName());
          safeConsole.log('Wallet object:', wallet);
          safeConsole.log('Wallet connect method:', typeof wallet.connect);
        }

        // Connect to wallet
        const response = await wallet.connect();
        
        if (process.env.NODE_ENV === 'development') {
          safeConsole.log('Wallet connect response:', response);
          safeConsole.log('Response publicKey:', response?.publicKey);
          safeConsole.log('Response type:', typeof response);
        }
        
        // Handle different response formats from different wallets
        let publicKey = null;
        
        if (response.publicKey) {
          // Standard format (Phantom)
          publicKey = response.publicKey;
          if (process.env.NODE_ENV === 'development') {
            safeConsole.log('Standard publicKey format detected');
          }
        } else if (response.public_key) {
          // Alternative format (some wallets use snake_case)
          publicKey = response.public_key;
          if (process.env.NODE_ENV === 'development') {
            safeConsole.log('Alternative public_key format detected');
          }
        } else if (response.key) {
          // Another possible format
          publicKey = response.key;
          if (process.env.NODE_ENV === 'development') {
            safeConsole.log('Key format detected');
          }
        } else if (response === true) {
          // Solflare returns true on successful connection, get public key from wallet
          if (process.env.NODE_ENV === 'development') {
            safeConsole.log('Solflare format detected (connect returned true)');
          }
          if (wallet.publicKey) {
            publicKey = wallet.publicKey;
            if (process.env.NODE_ENV === 'development') {
              safeConsole.log('Got public key from wallet.publicKey');
            }
          } else if (wallet.public_key) {
            publicKey = wallet.public_key;
            if (process.env.NODE_ENV === 'development') {
              safeConsole.log('Got public key from wallet.public_key');
            }
          } else {
            if (process.env.NODE_ENV === 'development') {
              safeConsole.log('Wallet object after connect:', wallet);
              safeConsole.log('Wallet publicKey property:', wallet.publicKey);
              safeConsole.log('Wallet public_key property:', wallet.public_key);
            }
          }
        } else if (response && typeof response === 'object') {
          // Check if response itself is the public key
          if (process.env.NODE_ENV === 'development') {
            safeConsole.log('Response keys:', Object.keys(response));
          }
          if (response.toString && response.toString().length > 30) {
            // Might be a PublicKey object
            publicKey = response;
            if (process.env.NODE_ENV === 'development') {
              safeConsole.log('PublicKey object format detected');
            }
          }
        }
        
        if (!publicKey) {
          if (process.env.NODE_ENV === 'development') {
            safeConsole.log('No public key in response. Full response:', response);
            safeConsole.log('Wallet object after failed connection:', wallet);
          }
          throw new Error('Failed to connect to wallet. No public key received.');
        }

        this.wallet = wallet;
        this.publicKey = publicKey;
        
        const walletName = this.getWalletName();
        localStorage.setItem('lastWalletName', walletName);
        
        if (process.env.NODE_ENV === 'development') {
          safeConsole.log('Connected to wallet:', {
            publicKey: this.publicKey.toString(),
            wallet: walletName
          });
        }

        return this.publicKey.toString();
      }
      
      // Wait for wallet extensions to initialize (desktop only)
      if (!this.isMobileDevice) {
        await this.waitForWalletExtensions();
      }
      
      // For mobile devices that don't support extensions
      if (this.isMobileDevice) {
        if (process.env.NODE_ENV === 'development') {
          safeConsole.log('Mobile device detected, using mobile wallet flow');
        }
        
        // First, check if we just returned from a mobile wallet connection
        const urlParams = new URLSearchParams(window.location.search);
        
        // Process a return from Phantom
        if (urlParams.has('phantom_encryption_public_key')) {
          if (process.env.NODE_ENV === 'development') {
            safeConsole.log('Processing Phantom return');
          }
          
          const errorCode = urlParams.get('errorCode');
          if (errorCode) {
            throw new Error(`Wallet connection failed: ${errorCode}`);
          }
          
          const phantomPublicKey = urlParams.get('public_key');
          if (phantomPublicKey) {
            // Clean up the URL
            window.history.replaceState({}, document.title, window.location.pathname);
            
            // Set the wallet
            this.mobileWalletName = 'Phantom';
            this.publicKey = new PublicKey(phantomPublicKey);
            
            if (process.env.NODE_ENV === 'development') {
              safeConsole.log('Successfully connected to Phantom mobile:', phantomPublicKey);
            }
            
            return phantomPublicKey;
          }
        }
        
        // Process a return from Solflare
        if (urlParams.has('solflare_response')) {
          if (process.env.NODE_ENV === 'development') {
            safeConsole.log('Processing Solflare return');
          }
          
          const response = JSON.parse(decodeURIComponent(urlParams.get('solflare_response')));
          if (response.public_key) {
            // Clean up the URL
            window.history.replaceState({}, document.title, window.location.pathname);
            
            // Set the wallet
            this.mobileWalletName = 'Solflare';
            this.publicKey = new PublicKey(response.public_key);
            
            if (process.env.NODE_ENV === 'development') {
              safeConsole.log('Successfully connected to Solflare mobile:', response.public_key);
            }
            
            return response.public_key;
          }
          
          if (response.error) {
            throw new Error(`Wallet connection failed: ${response.error}`);
          }
        }
        
        // If not returning from a wallet, show wallet selection
        if (process.env.NODE_ENV === 'development') {
          safeConsole.log('Not returning from wallet, showing wallet selector');
        }
        
        const selectedWallet = await this.openMobileWalletSelector();
        
        if (!selectedWallet) {
          throw new Error('Wallet selection cancelled');
        }
        
        let deepLink;
        if (selectedWallet === 'phantom') {
          deepLink = this.createPhantomDeepLink('connect');
          if (process.env.NODE_ENV === 'development') {
            safeConsole.log('Opening Phantom deep link for connection');
          }
          this.openMobileWallet(deepLink, 'Phantom');
        } else if (selectedWallet === 'solflare') {
          deepLink = this.createSolflareDeepLink('connect');
          if (process.env.NODE_ENV === 'development') {
            safeConsole.log('Opening Solflare deep link for connection');
          }
          this.openMobileWallet(deepLink, 'Solflare');
        }
        
        // The connection will complete when the user returns from the wallet app
        // For now, we'll throw an error to halt execution
        throw new Error('WALLET_REDIRECT_IN_PROGRESS');
      }
      
      // Desktop flow remains the same
      const wallet = this.getWallet();
      
      if (!wallet) {
        throw new Error('No Solana wallet found. Please install Phantom or Solflare wallet.');
      }

      if (process.env.NODE_ENV === 'development') {
        safeConsole.log('Attempting to connect to wallet:', this.getWalletName());
        safeConsole.log('Wallet object:', wallet);
        safeConsole.log('Wallet connect method:', typeof wallet.connect);
      }

      // Connect to wallet
      const response = await wallet.connect();
      
      if (process.env.NODE_ENV === 'development') {
        safeConsole.log('Wallet connect response:', response);
        safeConsole.log('Response publicKey:', response?.publicKey);
        safeConsole.log('Response type:', typeof response);
      }
      
      // Handle different response formats from different wallets
      let publicKey = null;
      
      if (response.publicKey) {
        // Standard format (Phantom)
        publicKey = response.publicKey;
        if (process.env.NODE_ENV === 'development') {
          safeConsole.log('Standard publicKey format detected');
        }
      } else if (response.public_key) {
        // Alternative format (some wallets use snake_case)
        publicKey = response.public_key;
        if (process.env.NODE_ENV === 'development') {
          safeConsole.log('Alternative public_key format detected');
        }
      } else if (response.key) {
        // Another possible format
        publicKey = response.key;
        if (process.env.NODE_ENV === 'development') {
          safeConsole.log('Key format detected');
        }
      } else if (response === true) {
        // Solflare returns true on successful connection, get public key from wallet
        if (process.env.NODE_ENV === 'development') {
          safeConsole.log('Solflare format detected (connect returned true)');
        }
        if (wallet.publicKey) {
          publicKey = wallet.publicKey;
          if (process.env.NODE_ENV === 'development') {
            safeConsole.log('Got public key from wallet.publicKey');
          }
        } else if (wallet.public_key) {
          publicKey = wallet.public_key;
          if (process.env.NODE_ENV === 'development') {
            safeConsole.log('Got public key from wallet.public_key');
          }
        } else {
          if (process.env.NODE_ENV === 'development') {
            safeConsole.log('Wallet object after connect:', wallet);
            safeConsole.log('Wallet publicKey property:', wallet.publicKey);
            safeConsole.log('Wallet public_key property:', wallet.public_key);
          }
        }
      } else if (response && typeof response === 'object') {
        // Check if response itself is the public key
        if (process.env.NODE_ENV === 'development') {
          safeConsole.log('Response keys:', Object.keys(response));
        }
        if (response.toString && response.toString().length > 30) {
          // Might be a PublicKey object
          publicKey = response;
          if (process.env.NODE_ENV === 'development') {
            safeConsole.log('PublicKey object format detected');
          }
        }
      }
      
      if (!publicKey) {
        if (process.env.NODE_ENV === 'development') {
          safeConsole.log('No public key in response. Full response:', response);
          safeConsole.log('Wallet object after failed connection:', wallet);
        }
        throw new Error('Failed to connect to wallet. No public key received.');
      }

      this.wallet = wallet;
      this.publicKey = publicKey;
      
      const walletName = this.getWalletName();
      localStorage.setItem('lastWalletName', walletName);
      
      if (process.env.NODE_ENV === 'development') {
        safeConsole.log('Connected to wallet:', {
          publicKey: this.publicKey.toString(),
          wallet: walletName
        });
      }

      return this.publicKey.toString();
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        safeConsole.error('Wallet connection error:', error);
      }
      
      // Don't propagate the redirect "error" as it's expected
      if (error.message === 'WALLET_REDIRECT_IN_PROGRESS') {
        // This prevents further execution
        return new Promise(() => {}); 
      }
      
      throw error;
    }
  }

  // Disconnect wallet
  async disconnect() {
    try {
      if (this.wallet && typeof this.wallet.disconnect === 'function') {
        await this.wallet.disconnect();
      }
      this.wallet = null;
      this.publicKey = null;
      safeConsole.log('Wallet disconnected');
      return true;
    } catch (error) {
      safeConsole.error('Wallet disconnect error:', error);
      return false;
    }
  }

  // Get current account
  async getCurrentAccount() {
    try {
      const wallet = this.getWallet();
      
      if (!wallet) {
        return null;
      }

      // Check if wallet is connected
      if (wallet.isConnected && wallet.publicKey) {
        this.wallet = wallet;
        this.publicKey = wallet.publicKey;
        return wallet.publicKey.toString();
      }

      return null;
    } catch (error) {
      safeConsole.error('Get current account error:', error);
      return null;
    }
  }

  // Sign message - now with mobile support
  async signMessage(message) {
    try {
      // Check if we're in a wallet's dApp browser
      const dappBrowserInfo = this.isInWalletDappBrowser();
      
      // If we're in a dApp browser, use the desktop flow (with popups)
      if (dappBrowserInfo.isInDappBrowser) {
        if (process.env.NODE_ENV === 'development') {
          safeConsole.log('Using desktop signing flow for dApp browser:', dappBrowserInfo.wallet);
        }
        
        // Use desktop flow for dApp browsers
        if (!this.wallet || !this.publicKey) {
          throw new Error('Wallet not connected. Please connect your wallet first.');
        }

        // Convert message to Uint8Array
        const messageBytes = new TextEncoder().encode(message);
        
        if (process.env.NODE_ENV === 'development') {
          safeConsole.log('Signing message with wallet:', this.getWalletName());
        }
        
        // Sign message - Phantom returns signature directly
        const signedMessage = await this.wallet.signMessage(messageBytes, 'utf8');
        
        if (process.env.NODE_ENV === 'development') {
          safeConsole.log('Raw signed message:', signedMessage);
          safeConsole.log('Signed message type:', typeof signedMessage);
          safeConsole.log('Signed message constructor:', signedMessage?.constructor?.name);
          if (signedMessage && typeof signedMessage === 'object') {
            safeConsole.log('Signed message keys:', Object.keys(signedMessage));
          }
        }
        
        let signature;
        
        // Handle different wallet signature formats
        if (signedMessage.signature) {
          // Phantom wallet format
          signature = signedMessage.signature;
          if (process.env.NODE_ENV === 'development') {
            safeConsole.log('Phantom signature format detected');
          }
        } else if (signedMessage instanceof Uint8Array) {
          // Direct signature format
          signature = signedMessage;
          if (process.env.NODE_ENV === 'development') {
            safeConsole.log('Direct Uint8Array signature format detected');
          }
        } else if (typeof signedMessage === 'string') {
          // String signature format (some wallets return base58 directly)
          signature = signedMessage;
          if (process.env.NODE_ENV === 'development') {
            safeConsole.log('String signature format detected');
          }
        } else if (signedMessage && typeof signedMessage === 'object') {
          // Object format - try to extract signature from various possible properties
          if (signedMessage.signature) {
            signature = signedMessage.signature;
            if (process.env.NODE_ENV === 'development') {
              safeConsole.log('Object signature format detected (signature property)');
            }
          } else if (signedMessage.sig) {
            signature = signedMessage.sig;
            if (process.env.NODE_ENV === 'development') {
              safeConsole.log('Object signature format detected (sig property)');
            }
          } else if (signedMessage.data) {
            signature = signedMessage.data;
            if (process.env.NODE_ENV === 'development') {
              safeConsole.log('Object signature format detected (data property)');
            }
          } else {
            if (process.env.NODE_ENV === 'development') {
              safeConsole.log('Unknown object signature format:', signedMessage);
            }
            throw new Error('Unexpected signature format from wallet');
          }
        } else {
          if (process.env.NODE_ENV === 'development') {
            safeConsole.log('Unexpected signature format:', signedMessage);
          }
          throw new Error('Unexpected signature format from wallet');
        }

        // Convert to Uint8Array if needed
        if (typeof signature === 'string') {
          signature = bs58.decode(signature);
        }

        // Return base58 encoded signature
        const base58Signature = bs58.encode(signature);
        if (process.env.NODE_ENV === 'development') {
          safeConsole.log('Final base58 signature:', base58Signature);
        }
        
        return base58Signature;
      }
      
      // For mobile devices
      if (this.isMobileDevice && this.publicKey) {
        if (process.env.NODE_ENV === 'development') {
          safeConsole.log('Mobile device detected for signing');
        }
        
        // First check if we're returning from a signature request
        const urlParams = new URLSearchParams(window.location.search);
        
        // Process return from Phantom
        if (urlParams.has('phantom_encryption_public_key')) {
          if (process.env.NODE_ENV === 'development') {
            safeConsole.log('Processing Phantom signature return');
          }
          
          // Check for errors
          const errorCode = urlParams.get('errorCode');
          if (errorCode) {
            throw new Error(`Signature failed: ${errorCode}`);
          }
          
          // Get signature
          const phantomSignature = urlParams.get('signature');
          if (phantomSignature) {
            // Clean up the URL
            window.history.replaceState({}, document.title, window.location.pathname);
            
            if (process.env.NODE_ENV === 'development') {
              safeConsole.log('Successfully got Phantom signature');
            }
            
            // Parse and return the signature
            const signature = phantomSignature;
            return signature;
          }
        }
        
        // Process return from Solflare
        if (urlParams.has('solflare_response')) {
          if (process.env.NODE_ENV === 'development') {
            safeConsole.log('Processing Solflare signature return');
          }
          
          const response = JSON.parse(decodeURIComponent(urlParams.get('solflare_response')));
          if (response.signature) {
            // Clean up the URL
            window.history.replaceState({}, document.title, window.location.pathname);
            
            if (process.env.NODE_ENV === 'development') {
              safeConsole.log('Successfully got Solflare signature');
            }
            
            // Return the signature
            return response.signature;
          }
          
          if (response.error) {
            throw new Error(`Signature failed: ${response.error}`);
          }
        }
        
        // Not returning from a wallet, launch the mobile wallet
        // Use the previously selected wallet or prompt again
        let walletChoice = localStorage.getItem('lastMobileWalletName')?.toLowerCase();
        
        if (!walletChoice) {
          if (process.env.NODE_ENV === 'development') {
            safeConsole.log('No stored wallet choice, prompting user');
          }
          walletChoice = await this.openMobileWalletSelector();
          if (!walletChoice) {
            throw new Error('Wallet selection cancelled');
          }
        }
        
        // Convert message to Uint8Array
        const messageBytes = new TextEncoder().encode(message);
        
        if (process.env.NODE_ENV === 'development') {
          safeConsole.log('Preparing to sign with mobile wallet:', walletChoice);
        }
        
        // Prepare and send the signing request
        let deepLink;
        if (walletChoice === 'phantom') {
          deepLink = this.createPhantomDeepLink('signMessage', { message: messageBytes });
          if (process.env.NODE_ENV === 'development') {
            safeConsole.log('Opening Phantom for signing');
          }
          this.openMobileWallet(deepLink, 'Phantom');
        } else if (walletChoice === 'solflare') {
          deepLink = this.createSolflareDeepLink('signMessage', { message: messageBytes });
          if (process.env.NODE_ENV === 'development') {
            safeConsole.log('Opening Solflare for signing');
          }
          this.openMobileWallet(deepLink, 'Solflare');
        }
        
        // This is a redirect, so throw to stop execution
        throw new Error('WALLET_REDIRECT_IN_PROGRESS');
      }
      
      // Desktop flow
      if (!this.wallet || !this.publicKey) {
        throw new Error('Wallet not connected. Please connect your wallet first.');
      }

      // Convert message to Uint8Array
      const messageBytes = new TextEncoder().encode(message);
      
      if (process.env.NODE_ENV === 'development') {
        safeConsole.log('Signing message with wallet:', this.getWalletName());
      }
      
      // Sign message - Phantom returns signature directly
      const signedMessage = await this.wallet.signMessage(messageBytes, 'utf8');
      
      if (process.env.NODE_ENV === 'development') {
        safeConsole.log('Raw signed message:', signedMessage);
        safeConsole.log('Signed message type:', typeof signedMessage);
        safeConsole.log('Signed message constructor:', signedMessage?.constructor?.name);
        if (signedMessage && typeof signedMessage === 'object') {
          safeConsole.log('Signed message keys:', Object.keys(signedMessage));
        }
      }
      
      let signature;
      
      // Handle different wallet signature formats
      if (signedMessage.signature) {
        // Phantom wallet format
        signature = signedMessage.signature;
        if (process.env.NODE_ENV === 'development') {
          safeConsole.log('Phantom signature format detected');
        }
      } else if (signedMessage instanceof Uint8Array) {
        // Direct signature format
        signature = signedMessage;
        if (process.env.NODE_ENV === 'development') {
          safeConsole.log('Direct Uint8Array signature format detected');
        }
      } else if (typeof signedMessage === 'string') {
        // String signature format (some wallets return base58 directly)
        signature = signedMessage;
        if (process.env.NODE_ENV === 'development') {
          safeConsole.log('String signature format detected');
        }
      } else if (signedMessage && typeof signedMessage === 'object') {
        // Object format - try to extract signature from various possible properties
        if (signedMessage.signature) {
          signature = signedMessage.signature;
          if (process.env.NODE_ENV === 'development') {
            safeConsole.log('Object signature format detected (signature property)');
          }
        } else if (signedMessage.sig) {
          signature = signedMessage.sig;
          if (process.env.NODE_ENV === 'development') {
            safeConsole.log('Object signature format detected (sig property)');
          }
        } else if (signedMessage.data) {
          signature = signedMessage.data;
          if (process.env.NODE_ENV === 'development') {
            safeConsole.log('Object signature format detected (data property)');
          }
        } else {
          if (process.env.NODE_ENV === 'development') {
            safeConsole.log('Unknown object signature format:', signedMessage);
          }
          throw new Error('Unexpected signature format from wallet');
        }
      } else {
        if (process.env.NODE_ENV === 'development') {
          safeConsole.log('Unexpected signature format:', signedMessage);
        }
        throw new Error('Unexpected signature format from wallet');
      }

      // Convert to Uint8Array if needed
      if (typeof signature === 'string') {
        signature = bs58.decode(signature);
      }

      // Return base58 encoded signature
      const base58Signature = bs58.encode(signature);
      if (process.env.NODE_ENV === 'development') {
        safeConsole.log('Final base58 signature:', base58Signature);
      }
      
      return base58Signature;
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        safeConsole.error('Message signing error:', error);
      }
      
      // Don't propagate the redirect "error" as it's expected
      if (error.message === 'WALLET_REDIRECT_IN_PROGRESS') {
        // This prevents further execution
        return new Promise(() => {}); 
      }
      
      throw error;
    }
  }

  // Verify signature (client-side verification)
  verifySignature(message, signature, publicKey) {
    try {
      const messageBytes = new TextEncoder().encode(message);
      const signatureBytes = bs58.decode(signature);
      const publicKeyBytes = new PublicKey(publicKey).toBytes();

      return nacl.sign.detached.verify(messageBytes, signatureBytes, publicKeyBytes);
    } catch (error) {
      safeConsole.error('Signature verification error:', error);
      return false;
    }
  }

  // Listen to account changes  
  onAccountChange(callback) {
    const wallet = this.getWallet();
    if (!wallet) return;

    wallet.on('accountChanged', (publicKey) => {
      if (publicKey) {
        this.publicKey = publicKey;
        callback(publicKey.toString());
      } else {
        this.disconnect();
        callback(null);
      }
    });
  }

  // Listen to wallet connection changes
  onConnect(callback) {
    const wallet = this.getWallet();
    if (!wallet) return;

    wallet.on('connect', (publicKey) => {
      this.publicKey = publicKey;
      callback(publicKey.toString());
    });
  }

  // Listen to wallet disconnection
  onDisconnect(callback) {
    const wallet = this.getWallet();
    if (!wallet) return;

    wallet.on('disconnect', () => {
      this.disconnect();
      callback();
    });
  }

  // Disconnect wallet
  async disconnect() {
    try {
      if (this.wallet && this.wallet.disconnect) {
        await this.wallet.disconnect();
      }
    } catch (error) {
      safeConsole.error('Disconnect error:', error);
    }
    
    this.wallet = null;
    this.publicKey = null;
  }

  // Get network info
  async getNetwork() {
    try {
      const connection = await this.rpcService.getConnection();
      const version = await connection.getVersion();
      return {
        cluster: 'mainnet-beta', // or devnet, testnet
        version: version['solana-core']
      };
    } catch (error) {
      safeConsole.error('Get network error:', error);
      return null;
    }
  }

  // Get balance
  async getBalance(publicKey) {
    try {
      const pubKey = new PublicKey(publicKey || this.publicKey);
      const connection = await this.rpcService.getConnection();
      const balance = await connection.getBalance(pubKey);
      return balance / 1e9; // Convert lamports to SOL
    } catch (error) {
      safeConsole.error('Get balance error:', error);
      return 0;
    }
  }

  // Format Solana address for display
  formatAddress(address) {
    if (!address) return '';
    return `${address.slice(0, 4)}***${address.slice(-3)}`;
  }

  // Check if we're in a wallet's dApp browser
  isInWalletDappBrowser() {
    if (typeof window !== 'undefined') {
      const userAgent = navigator.userAgent.toLowerCase();
      const isWebView = /wv|webview/i.test(userAgent);
      
      // Check if we're in Phantom's dApp browser
      const isPhantomDappBrowser = /phantom/i.test(userAgent) && isWebView;
      
      // Check if we're in Solflare's dApp browser
      const isSolflareDappBrowser = /solflare/i.test(userAgent) && isWebView;
      
      if (process.env.NODE_ENV === 'development') {
        safeConsole.log('dApp browser detection:', {
          isWebView,
          isPhantomDappBrowser,
          isSolflareDappBrowser
        });
      }
      
      return {
        isInDappBrowser: isPhantomDappBrowser || isSolflareDappBrowser,
        wallet: isPhantomDappBrowser ? 'phantom' : isSolflareDappBrowser ? 'solflare' : null
      };
    }
    return { isInDappBrowser: false, wallet: null };
  }
}

// Create singleton instance
const walletService = new SolanaWalletService();

export default walletService;