import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authAPI, usersAPI, tasksAPI, socialAPI, universalTasksAPI } from '../services/api';
import { useToast } from '../hooks/use-toast';
import { useNavigate } from 'react-router-dom';
import { useWallet } from '@solana/wallet-adapter-react';
import bs58 from 'bs58';
import { safeConsole } from '../utils/console';

const AppContext = createContext();

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};

export const AppProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [socialConnections, setSocialConnections] = useState({});
  const [taskStatus, setTaskStatus] = useState({});
  const [loading, setLoading] = useState(false);
  const [initializing, setInitializing] = useState(true);
  const [referrals, setReferrals] = useState([]);
  const [referralCount, setReferralCount] = useState(0);
  const [verifiedReferralCount, setVerifiedReferralCount] = useState(0);
  const [premiumReferralCount, setPremiumReferralCount] = useState(0);
  const [sidebarExpanded, setSidebarExpanded] = useState(() => {
    const saved = localStorage.getItem('sidebarExpanded');
    return saved !== null ? JSON.parse(saved) : true;
  }); // Global sidebar state with localStorage persistence

  // Custom setter that also saves to localStorage
  const setSidebarExpandedWithPersistence = useCallback((value) => {
    setSidebarExpanded(value);
    localStorage.setItem('sidebarExpanded', JSON.stringify(value));
  }, []);
  const { toast } = useToast();
  const navigate = useNavigate();
  const { publicKey, signMessage, connected, connect, disconnect } = useWallet();

  // Initialize app - check for existing session
  useEffect(() => {
    initializeApp();
  }, []);

  // Note: Wallet adapter handles account changes and disconnection automatically
  // No need for manual event listeners

  // Listen for wallet disconnection - immediately clear user data
  useEffect(() => {
    if (!connected && user) {
      // Wallet disconnected - immediately clear everything
      safeConsole.log('🔌 Wallet disconnected, clearing user data immediately');
      
      setUser(null);
      setTasks([]);
      setSocialConnections({});
      setTaskStatus({});
      setReferrals([]);
      setPremiumReferralCount(0);
      setSidebarExpanded(true); // Reset sidebar to default state
      localStorage.removeItem('auth_token');
      
      // Clear all wallet adapter related data from localStorage immediately
      Object.keys(localStorage).forEach(key => {
        if (key.includes('walletAdapter') || 
            key.includes('wallet') || 
            key.includes('solana') || 
            key.includes('phantom') || 
            key.includes('solflare')) {
          localStorage.removeItem(key);
        }
      });
      
      // Redirect to registration page immediately
      window.location.href = '/';
    }
  }, [connected, user]);

  // Session refresh mechanism - check session validity every 5 minutes
  useEffect(() => {
    if (!user || !localStorage.getItem('auth_token')) return;
    
    const sessionCheckInterval = setInterval(async () => {
      try {
        const response = await authAPI.verify();
        if (!response.data.success) {
          // Session expired, clear everything and redirect
          safeConsole.log('🔄 Session expired during periodic check');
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
          
                  setUser(null);
        setTasks([]);
        setSocialConnections({});
        setTaskStatus({});
        setReferrals([]);
        setPremiumReferralCount(0);
        
        toast({
          title: "Session Expired",
          description: "Please log in again to continue",
          variant: "destructive"
        });
          
          // Redirect to registration page
          window.location.href = '/';
        }
      } catch (error) {
        safeConsole.error('Session check failed:', error);
        // On error, assume session is invalid and clear everything
        localStorage.removeItem('auth_token');
        setUser(null);
        setTasks([]);
        setSocialConnections({});
        setTaskStatus({});
        setReferrals([]);
        setPremiumReferralCount(0);
        window.location.href = '/';
      }
    }, 5 * 60 * 1000); // Check every 5 minutes
    
    return () => clearInterval(sessionCheckInterval);
  }, [user]);

  // Check for OAuth callback success
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('twitter_connected') === 'true') {
      toast({
        title: "Twitter Connected!",
        description: "Now click 'Verify' to complete the task and earn points.",
      });
      loadSocialConnections();
      // Clean URL
      window.history.replaceState({}, document.title, window.location.pathname);
    }
    if (urlParams.get('discord_connected') === 'true') {
      toast({
        title: "Discord Connected!",
        description: "Now click 'Verify' to complete the task and earn points.",
      });
      loadSocialConnections();
      // Clean URL
      window.history.replaceState({}, document.title, window.location.pathname);
    }
    if (urlParams.get('telegram_connected') === 'true') {
      toast({
        title: "Telegram Connected!",
        description: "Now click 'Verify' to complete the task and earn points.",
      });
      loadSocialConnections();
      // Clean URL
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  // Listen for popup window messages
  useEffect(() => {
    const handleMessage = (event) => {
      if (event.data && event.data.type === 'social_connected' && event.data.success) {
        const platform = event.data.platform;
        toast({
          title: `${platform.charAt(0).toUpperCase() + platform.slice(1)} Connected!`,
          description: "Now click 'Verify' to complete the task and earn points.",
        });
        loadSocialConnections();
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  const initializeApp = async () => {
    try {
      const token = localStorage.getItem('auth_token');
      if (!token) {
        setInitializing(false);
        return;
      }

      // Verify existing session
      const response = await authAPI.verify();
      if (response.data.success) {
        // Get latest user profile data (including XITOFIED status)
        const userProfileResponse = await usersAPI.getProfile();
        let userData = userProfileResponse.data.user;
        
        // Fetch tasks and update completedTasks in userData
        const tasksResponse = await tasksAPI.getTasks();
        const completedTasks = (tasksResponse.data.tasks || []).filter(t => t.completed).map(t => t.id);
        userData = { ...userData, completedTasks };
        setUser(userData);
        setTasks(tasksResponse.data.tasks);
        await loadSocialConnections();
        await loadTaskStatus();
        await loadReferrals();
        // Note: Wallet adapter handles auto-connect automatically
        // No need to manually reconnect wallet here
      } else {
        // Session verification failed but no error - clear token
        safeConsole.log('⚠️ Session verification failed, clearing token');
        localStorage.removeItem('auth_token');
      }
    } catch (error) {
      safeConsole.error('Initialize app error:', error);
      // Clear token on any error during initialization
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
    } finally {
      setInitializing(false);
    }
  };

  const loadTasks = async () => {
    try {
      const response = await tasksAPI.getTasks();
      setTasks(response.data.tasks || []);
    } catch (error) {
      safeConsole.error('Load tasks error:', error);
    }
  };

  const loadSocialConnections = useCallback(async () => {
    try {
      const response = await socialAPI.getConnections();
      setSocialConnections(response.data.connections || {});
    } catch (error) {
      safeConsole.error('Load social connections error:', error);
    }
  }, []);

  const loadTaskStatus = async () => {
    try {
      const response = await universalTasksAPI.getTaskStatus();
      setTaskStatus(response.data.taskStatus || {});
    } catch (error) {
      safeConsole.error('Load task status error:', error);
    }
  };

  const loadReferrals = useCallback(async () => {
    if (!user) return;
    
    try {
      if (process.env.NODE_ENV === 'development') {
        safeConsole.log('Loading referrals for user:', user.id, user.username);
      }
      const response = await usersAPI.getReferrals();
              safeConsole.log('Referrals response:', response.data);
      setReferrals(response.data.referrals || []);
      setReferralCount(response.data.referralCount || 0);
      setVerifiedReferralCount(response.data.verifiedReferralCount || 0);
      setPremiumReferralCount(response.data.premiumReferralCount || 0);
      if (process.env.NODE_ENV === 'development') {
        safeConsole.log('Set referrals:', response.data.referrals || []);
        safeConsole.log('Set referral counts:', {
          total: response.data.referralCount || 0,
          verified: response.data.verifiedReferralCount || 0,
          premium: response.data.premiumReferralCount || 0
        });
      }
    } catch (error) {
      safeConsole.error('Load referrals error:', error);
    }
  }, [user]);

  // Manual session refresh function
  const refreshSession = async () => {
    try {
      const token = localStorage.getItem('auth_token');
      if (!token) {
        throw new Error('No auth token found');
      }
      
      const response = await authAPI.verify();
      if (response.data.success) {
        // Update user data
        let userData = response.data.user;
        const tasksResponse = await tasksAPI.getTasks();
        const completedTasks = (tasksResponse.data.tasks || []).filter(t => t.completed).map(t => t.id);
        userData = { ...userData, completedTasks };
        setUser(userData);
        setTasks(tasksResponse.data.tasks);
        await loadSocialConnections();
        await loadTaskStatus();
        await loadReferrals();
        
        safeConsole.log('✅ Session refreshed successfully');
        return true;
      } else {
        throw new Error('Session verification failed');
      }
    } catch (error) {
      safeConsole.error('Session refresh failed:', error);
      // Clear invalid session
      localStorage.removeItem('auth_token');
      setUser(null);
      setTasks([]);
      setSocialConnections({});
      setTaskStatus({});
      setReferrals([]);
      setPremiumReferralCount(0);
      return false;
    }
  };

  // Manual wallet disconnection function
  const disconnectWallet = async () => {
    try {
      safeConsole.log('🔌 Manually disconnecting wallet...');
      
      // First disconnect the wallet adapter
      if (connected && disconnect) {
        try {
          await disconnect();
          safeConsole.log('✅ Wallet adapter disconnected successfully');
        } catch (walletError) {
          safeConsole.error('Wallet adapter disconnect error:', walletError);
        }
      }
      
      // Clear all frontend data
      safeConsole.log('🧹 Clearing frontend data...');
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
      
      // Reset state
      setUser(null);
      setTasks([]);
      setSocialConnections({});
      setTaskStatus({});
      setReferrals([]);
      setPremiumReferralCount(0);
      
      safeConsole.log('✅ Frontend data cleared successfully');
      
      // Redirect to registration page
      window.location.href = '/';
      
    } catch (error) {
      safeConsole.error('Manual wallet disconnection failed:', error);
      // Force cleanup even on error
      localStorage.removeItem('auth_token');
      setUser(null);
      setTasks([]);
      setSocialConnections({});
      setTaskStatus({});
      setReferrals([]);
      setPremiumReferralCount(0);
      window.location.href = '/';
    }
  };

  const connectWallet = async () => {
    try {
      setLoading(true);
      
      // Check if we already have a valid session
      const existingToken = localStorage.getItem('auth_token');
      if (existingToken) {
        try {
          const verifyResponse = await authAPI.verify();
          if (verifyResponse.data.success) {
            // Session is still valid, get latest user profile data
            const userProfileResponse = await usersAPI.getProfile();
            let userData = userProfileResponse.data.user;
            const tasksResponse = await tasksAPI.getTasks();
            const completedTasks = (tasksResponse.data.tasks || []).filter(t => t.completed).map(t => t.id);
            userData = { ...userData, completedTasks };
            setUser(userData);
            setTasks(tasksResponse.data.tasks);
            await loadSocialConnections();
            await loadTaskStatus();
            await loadReferrals();
            

            return;
          }
        } catch (verifyError) {
          // Session verification failed, clear token and proceed with new connection
          safeConsole.log('⚠️ Existing session invalid, proceeding with new connection');
          localStorage.removeItem('auth_token');
        }
      }
      
      if (!publicKey) {
        await connect();
      }
      if (!publicKey) {
        throw new Error('Wallet not connected');
      }
      const walletAddress = publicKey.toBase58();
      const messageResponse = await authAPI.generateMessage(walletAddress, 'connect');
      const message = messageResponse.data.message;
      if (!signMessage) throw new Error('Wallet does not support message signing');
      const signatureBytes = await signMessage(new TextEncoder().encode(message));
      const signature = bs58.encode(signatureBytes);
      const urlParams = new URLSearchParams(window.location.search);
      const referralCode = urlParams.get('ref');
      const response = await authAPI.connect(walletAddress, signature, message, referralCode);
      if (response.data.success) {
        localStorage.setItem('auth_token', response.data.token);
        
        // Get latest user profile data (including XITOFIED status)
        const userProfileResponse = await usersAPI.getProfile();
        setUser(userProfileResponse.data.user);
        
        setLoading(false);
        await loadTasks();
        await loadSocialConnections();
        await loadTaskStatus();
        await loadReferrals();
      }
    } catch (error) {
      // Handle signature rejection during login/signup
      if (error.message?.includes('User rejected') || 
          error.message?.includes('User cancelled') ||
          error.message?.includes('User denied')) {
        
        // Disconnect wallet to prevent automatic reconnection
        await disconnect();
        
        toast({ 
          title: 'Connection Cancelled', 
          description: 'Wallet connection cancelled. Click Connect Wallet to try again.', 
          variant: 'destructive' 
        });
        return;
      }
      
      let errorMessage = 'Wallet connection failed. Please try again.';
      
      if (error.message?.includes('No Solana wallet')) {
        errorMessage = 'Please install Phantom or Solflare wallet';
      } else if (error.response?.data?.error) {
        errorMessage = error.response.data.error;
      }
      
      toast({ title: 'Wallet Connection Failed', description: errorMessage, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const setUsername = async (username) => {
    setLoading(true);
    try {
      if (!publicKey) throw new Error('Wallet not connected');
      if (!signMessage) throw new Error('Wallet does not support message signing');
      const walletAddress = publicKey.toBase58();
      const messageResponse = await authAPI.generateMessage(walletAddress, 'claim-XITO-ID');
      const message = messageResponse.data.message;
      const signatureBytes = await signMessage(new TextEncoder().encode(message));
      const signature = bs58.encode(signatureBytes);
      const response = await usersAPI.setUsername(username, signature, message, walletAddress);
      if (response.data.success) {
        setUser(prev => ({ ...prev, username: response.data.username, referralCode: response.data.referralCode }));
        await loadTasks();
        toast({ title: 'XITO PROTOCOL ID Claimed!'});
        // Reload the page after successful username submission
        window.location.reload();
      }
    } catch (error) {
      safeConsole.error('Set username error:', error);
      // Show user-friendly error message
      if (error.message?.includes('User rejected')) {
        toast({
          title: "Transaction Cancelled",
          description: "You cancelled the wallet signature. Please try again.",
          variant: "destructive"
        });
      } else {
        toast({
          title: "Username Set Failed",
          description: error.response?.data?.error || "Failed to set username. Please try again.",
          variant: "destructive"
        });
      }
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const connectSocial = async (platform) => {
    try {
      const response = await socialAPI[`connect${platform.charAt(0).toUpperCase() + platform.slice(1)}`]();
      const popup = window.open(
        response.data.authUrl, 
        'social_auth', 
        'width=500,height=600,scrollbars=yes,resizable=yes,status=yes,location=yes,toolbar=no,menubar=no'
      );
      
      // Focus the popup
      if (popup) {
        popup.focus();
        
        // Check if popup was blocked
        if (popup.closed) {
          toast({
            title: "Popup Blocked",
            description: "Please allow popups for this site and try again.",
            variant: "destructive"
          });
          return;
        }
        
        // Set up a timer to check if popup is closed
        const checkClosed = setInterval(() => {
          if (popup.closed) {
            clearInterval(checkClosed);
            // Reload social connections when popup closes
            loadSocialConnections();
          }
        }, 1000);
        
        // Clear interval after 5 minutes to prevent memory leaks
        setTimeout(() => {
          clearInterval(checkClosed);
        }, 300000);
      } else {
        toast({
          title: "Popup Blocked",
          description: "Please allow popups for this site and try again.",
          variant: "destructive"
        });
      }
    } catch (error) {
      safeConsole.error('Connect social error:', error);
      throw error;
    }
  };

  const verifySocial = async (platform) => {
    try {
      if (!publicKey) throw new Error('Wallet not connected');
      if (!signMessage) throw new Error('Wallet does not support message signing');
      const walletAddress = publicKey.toBase58();
      const messageResponse = await authAPI.generateMessage(walletAddress, `verify_${platform}`);
      const message = messageResponse.data.message;
      const signatureBytes = await signMessage(new TextEncoder().encode(message));
      const signature = bs58.encode(signatureBytes);
      let response;
      if (platform === 'twitter') {
        response = await socialAPI.verifyTwitter({ signature, message, walletAddress });
      } else if (platform === 'discord') {
        response = await socialAPI.verifyDiscord({ signature, message, walletAddress });
      } else if (platform === 'telegram') {
        response = await socialAPI.verifyTelegram({ signature, message, walletAddress });
      } else {
        throw new Error('Unsupported platform');
      }
      if (response.data.success) {
        await loadSocialConnections();
        await loadTasks();
        await loadTaskStatus();
        const userResponse = await usersAPI.getProfile();
        setUser(userResponse.data.user);
        toast({ title: `${platform.charAt(0).toUpperCase() + platform.slice(1)} Verified!`, description: `You earned ${response.data.pointsEarned} points!`, variant: 'success' });
      }
      return response;
    } catch (error) {
      safeConsole.error('Verify social error:', error);
      
      // Reset task to initial state on verification failure
      const taskId = `connect_${platform}`;
      await resetTask(taskId);
      
      // Show user-friendly error message
      if (error.message?.includes('User rejected')) {
        toast({
          title: "Transaction Cancelled",
          description: "You cancelled the wallet signature. Please try again.",
          variant: "destructive"
        });
      } else {
        toast({
          title: "Verification Failed",
          description: error.response?.data?.error || "Failed to verify social connection. Please try again.",
          variant: "destructive"
        });
      }
      throw error;
    }
  };

  // Universal task initiation (Step 1: Complete button -> opens link)
  const initiateTask = async (taskId, actionUrl) => {
    try {
      const response = await universalTasksAPI.initiateTask(taskId);
      
      if (response.data.success && actionUrl) {
        window.open(actionUrl, '_blank');
      }
      
      // Refresh task status
      await loadTaskStatus();
      
      return response;
    } catch (error) {
      safeConsole.error('Initiate task error:', error);
      throw error;
    }
  };

  // Reset task to initial state
  const resetTask = async (taskId) => {
    try {
      // Call backend to reset task
      await universalTasksAPI.resetTask(taskId);
      
      // Update local state to reset the task
      setTaskStatus(prev => ({
        ...prev,
        [taskId]: { status: 'not_started' }
      }));

      // For social connection tasks, also refresh social connections
      if (taskId.startsWith('connect_')) {
        await loadSocialConnections();
      }
    } catch (error) {
      safeConsole.error('Reset task error:', error);
    }
  };

  // Universal task verification (Step 2: Verify button -> wallet signature)
  const verifyTask = async (taskId) => {
    try {
      if (!publicKey) throw new Error('Wallet not connected');
      if (!signMessage) throw new Error('Wallet does not support message signing');
      const walletAddress = publicKey.toBase58();
      const messageResponse = await authAPI.generateMessage(walletAddress, `verify_task_${taskId}`);
      const message = messageResponse.data.message;
      const signatureBytes = await signMessage(new TextEncoder().encode(message));
      const signature = bs58.encode(signatureBytes);
      const response = await universalTasksAPI.verifyTask(taskId, signature, message, walletAddress);
      if (response.data.success) {
        const userResponse = await usersAPI.getProfile();
        setUser(userResponse.data.user);
        await loadTasks();
        await loadTaskStatus();
      }
      return response;
    } catch (error) {
      safeConsole.error('Verify task error:', error);
      // Reset task to initial state on verification failure
      await resetTask(taskId);
      
      // Show user-friendly error message
      if (error.message?.includes('User rejected')) {
        toast({
          title: "Transaction Cancelled",
          description: "You cancelled the wallet signature. Please try again.",
          variant: "destructive"
        });
      } else {
        toast({
          title: "Task Verification Failed",
          description: error.response?.data?.error || "Failed to verify task. Please try again.",
          variant: "destructive"
        });
      }
      throw error;
    }
  };

  // Generic message signing function for games
  const signGameMessage = async (message) => {
    try {
      if (!publicKey) throw new Error('Wallet not connected');
      if (!signMessage) throw new Error('Wallet does not support message signing');
      
      const signatureBytes = await signMessage(new TextEncoder().encode(message));
      const signature = bs58.encode(signatureBytes);
      const walletAddress = publicKey.toBase58();
      
      return {
        signature,
        message,
        walletAddress
      };
    } catch (error) {
      safeConsole.error('Game message signing error:', error);
      throw error;
    }
  };

  const handleLogout = async () => {
    try {
      // First, disconnect the wallet properly
      if (connected && disconnect) {
        try {
          safeConsole.log('🔌 Disconnecting wallet...');
          await disconnect();
          safeConsole.log('✅ Wallet disconnected successfully');
        } catch (walletError) {
          safeConsole.error('Wallet disconnect error:', walletError);
          // Continue with logout even if wallet disconnect fails
        }
      }
      
      // Then logout from backend
      try {
        await authAPI.logout();
        safeConsole.log('✅ Backend logout successful');
      } catch (error) {
        safeConsole.error('Backend logout error:', error);
        // Continue with frontend cleanup even if backend logout fails
      }
    } catch (error) {
      safeConsole.error('Logout error:', error);
    } finally {
      // Always clear frontend data regardless of backend/logout success
      safeConsole.log('🧹 Clearing frontend data...');
      
      // Clear auth token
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
      
      // Reset state
      setUser(null);
      setTasks([]);
      setSocialConnections({});
      setTaskStatus({});
      setReferrals([]);
      setPremiumReferralCount(0);
      setSidebarExpanded(true); // Reset sidebar to default state
      
      safeConsole.log('✅ Frontend data cleared successfully');
      
      // Redirect to registration page
      window.location.href = '/';
    }
  };

  const value = {
    user,
    isAuthenticated: !!user,
    tasks,
    socialConnections,
    taskStatus,
    loading,
    initializing,
    connectWallet,
    setUsername,
    connectSocial,
    verifySocial,
    initiateTask,
    verifyTask,
    resetTask,
    signGameMessage,
    logout: handleLogout,
    refreshData: async () => {
      await loadTasks();
      await loadSocialConnections();
      await loadTaskStatus();
      if (user) {
        const response = await usersAPI.getProfile();
        setUser(response.data.user);
      }
    },
    referrals,
    referralCount,
    verifiedReferralCount,
    premiumReferralCount,
    loadReferrals,
    setUser,
    refreshSession,
    disconnectWallet,
    sidebarExpanded,
    setSidebarExpanded: setSidebarExpandedWithPersistence
  };

  return (
    <AppContext.Provider value={value}>
      {children}
    </AppContext.Provider>
  );
};