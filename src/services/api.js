import axios from 'axios';
import { safeConsole } from '../utils/console';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8001';
const API_BASE = `${BACKEND_URL}/api`;

// Create axios instance
const api = axios.create({
  baseURL: API_BASE,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('auth_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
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
      
      // Only redirect if we're not already on the registration page
      if (!window.location.pathname.includes('/') || window.location.pathname !== '/') {
        // Always redirect to registration page when session expires
        window.location.href = '/';
      }
    } else if (error.response?.status === 403) {
      // Forbidden - could be admin access denied or other permission issues
      safeConsole.error('Access forbidden:', error.response.data);
    } else if (error.response?.status >= 500) {
      // Server error - log for debugging
      safeConsole.error('Server error:', error.response.data);
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  generateMessage: (walletAddress, action = 'connect') =>
    api.post('/auth/generate-message', { walletAddress, action }),
  
  connect: (walletAddress, signature, message, referralCode = null) =>
    api.post('/auth/connect', { walletAddress, signature, message, referralCode }),
  
  verify: () => api.get('/auth/verify'),
  
  logout: () => api.post('/auth/logout'),
};

// Users API
export const usersAPI = {
  getProfile: () => api.get('/users/profile'),
  
  setUsername: (username, signature, message, walletAddress) =>
    api.post('/users/set-username', { username, signature, message, walletAddress }),
  
  checkUsernameAvailability: (username) =>
    api.get(`/users/check-username/${encodeURIComponent(username)}`),
  
  checkWalletUsername: (walletAddress) =>
    api.get(`/users/wallet-username/${encodeURIComponent(walletAddress)}`),
  
  getReferrals: () => api.get('/users/referrals'),
  
  joinReferral: (referralCode, signature, message, walletAddress) =>
    api.post('/users/join-referral', { referralCode, signature, message, walletAddress }),
  
  completeMintingTask: (mintingData) =>
    api.post('/users/complete-minting-task', mintingData),
  
  getContestLeaderboard: () => api.get('/contest/leaderboard'),
};

// Wallet API
export const walletAPI = {
  createWallet: (passkey) => api.post('/wallet', { passkey }),
  migrateWallet: (passkey) => api.post('/wallet/migrate', { passkey }),
  getWallet: () => api.get('/wallet'),
  sendTokens: (recipientAddress, amount, tokenMint, passkey, message, sendType) =>
    api.post('/wallet/send', { recipientAddress, amount, tokenMint, passkey, message, sendType }),
  sendNft: (recipientAddress, nftMint, passkey, message, sendType) =>
    api.post('/wallet/send-nft', { recipientAddress, nftMint, passkey, message, sendType }),
  exportPrivateKey: (passkey) => api.post('/wallet/export-private-key', { passkey }),
  validateUsername: (username) => api.post('/wallet/validate-username', { username }),
};

// Tasks API
export const tasksAPI = {
  getTasks: () => api.get('/tasks'),
  
  completeTask: (taskId, signature, message, walletAddress, platformData = null) =>
    api.post(`/tasks/complete/${taskId}`, { signature, message, walletAddress, platformData }),
  
  connectSocial: (platform, username, userId, profileData, signature, message, walletAddress) =>
    api.post(`/tasks/connect-social/${platform}`, { 
      username, 
      userId, 
      profileData, 
      signature, 
      message, 
      walletAddress 
    }),
  
  getHistory: () => api.get('/tasks/history'),
  
  // SOL balance verification methods
  verifySolBalance: (data) => api.post('/tasks/verify-sol-balance', data),
  verify1SolBalance: (data) => api.post('/tasks/verify-1-sol-balance', data),
  verify5SolBalance: (data) => api.post('/tasks/verify-5-sol-balance', data),
  verify10SolBalance: (data) => api.post('/tasks/verify-10-sol-balance', data),
};

// admin API
export const adminAPI = {
  getStats: () => {
    return api.get('/admin/stats', {
      headers: { 'X-admin-Secret': process.env.REACT_APP_admin_SECRET || 'your-admin-secret-key' }
    });
  },
  
  getUsers: (page = 1, limit = 50) => {
    return api.get(`/admin/users?page=${page}&limit=${limit}`, {
      headers: { 'X-admin-Secret': process.env.REACT_APP_admin_SECRET || 'your-admin-secret-key' }
    });
  },
  
  getTasks: () => {
    return api.get('/admin/tasks', {
      headers: { 'X-admin-Secret': process.env.REACT_APP_admin_SECRET || 'your-admin-secret-key' }
    });
  },
  
  createTask: (taskData, securityCode) => {
    return api.post('/admin/tasks', { ...taskData, securityCode }, {
      headers: { 'X-admin-Secret': process.env.REACT_APP_admin_SECRET || 'your-admin-secret-key' }
    });
  },
  
  updateTask: (taskId, taskData) => {
    return api.put(`/admin/tasks/${taskId}`, taskData, {
      headers: { 'X-admin-Secret': process.env.REACT_APP_admin_SECRET || 'your-admin-secret-key' }
    });
  },
  
  deleteTask: (taskId) => {
    return api.delete(`/admin/tasks/${taskId}`, {
      headers: { 'X-admin-Secret': process.env.REACT_APP_admin_SECRET || 'your-admin-secret-key' }
    });
  },
  
  deleteUser: (userId) => {
    return api.delete(`/admin/users/${userId}`, {
      headers: { 'X-admin-Secret': process.env.REACT_APP_admin_SECRET || 'your-admin-secret-key' }
    });
  },
  
  // Security code verification
  checkSecurityCodeExists: () => {
    return api.get('/admin/security-code-exists', {
      headers: { 'X-admin-Secret': process.env.REACT_APP_admin_SECRET || 'your-admin-secret-key' }
    });
  },
  
  verifySecurityCode: (securityCode) => {
    return api.post('/admin/verify-security-code', { securityCode }, {
      headers: { 'X-admin-Secret': process.env.REACT_APP_admin_SECRET || 'your-admin-secret-key' }
    });
  },

  // User lookup by username
  getUserByUsername: (username) => {
    return api.get(`/admin/users/${encodeURIComponent(username)}`, {
      headers: { 'X-admin-Secret': process.env.REACT_APP_admin_SECRET || 'your-admin-secret-key' }
    });
  },

  // Update user points
  updateUserPoints: (userId, points, passcode) => {
    return api.post(`/admin/users/${userId}/update-points`, { points, passcode }, {
      headers: { 'X-admin-Secret': process.env.REACT_APP_admin_SECRET || 'your-admin-secret-key' }
    });
  },

  // Security management functions
  getSecurityStats: () => {
    return api.get('/security/stats');
  },

  getBannedIPs: () => {
    return api.get('/security/banned-ips');
  },

  banIP: (ip, reason) => {
    return api.post('/security/ban-ip', { ip, reason });
  },

  unbanIP: (ip) => {
    return api.post('/security/unban-ip', { ip });
  },

  checkIP: (ip) => {
    return api.get(`/security/check-ip/${ip}`);
  },
};

// Universal Tasks API
export const universalTasksAPI = {
  initiateTask: (taskId) => api.post(`/universal-tasks/initiate/${taskId}`),
  
  verifyTask: (taskId, signature, message, walletAddress) =>
    api.post(`/universal-tasks/verify/${taskId}`, { signature, message, walletAddress }),
  
  resetTask: (taskId) =>
    api.post(`/universal-tasks/reset/${taskId}`),
  
  getTaskStatus: () => api.get('/universal-tasks/status'),
  
  getTaskHistory: () => api.get('/universal-tasks/history'),
};

// Social API
export const socialAPI = {
  getConnections: () => api.get('/connections'),
  
  connectTwitter: () => api.get('/twitter/connect'),
  
  connectDiscord: () => api.get('/discord/connect'),
  
  connectTelegram: () => api.get('/telegram/connect'),
  
  verifyTwitter: ({ signature, message, walletAddress }) => 
    api.post('/twitter/verify', { signature, message, walletAddress }),
    
  verifyDiscord: ({ signature, message, walletAddress }) => 
    api.post('/discord/verify', { signature, message, walletAddress }),
    
  verifyTelegram: ({ signature, message, walletAddress }) => 
    api.post('/telegram/verify', { signature, message, walletAddress }),
};

// Public API
export const publicAPI = {
  getStats: () => api.get('/public/stats'),
};

// Crypto Data API - All calls go through our backend
export const cryptoAPI = {
  // Get real-time crypto prices
  getPrices: (coins = ['bitcoin', 'ethereum', 'solana', 'cardano', 'polkadot']) =>
    api.post('/crypto/prices', { coins }),
  
  // Get crypto market data
  getMarketData: () =>
    api.get('/crypto/market-data'),
  
  // Get trending coins
  getTrending: () =>
    api.get('/crypto/trending'),
  
  // Get crypto news
  getNews: (filter = 'hot') =>
    api.get(`/crypto/news?filter=${filter}`),
  
  // Get historical price data for charts
  getHistorical: (coinId, timeframe) =>
    api.post('/crypto/historical', { coinId, timeframe }),
};

// AI API
export const aiAPI = {
  // Send message to AI service (OpenAI, Anthropic, or custom backend)
  chat: (message, context = []) =>
    api.post('/ai/chat', { message, context }),
  
  // Get AI-powered market analysis
  getMarketAnalysis: (coin = 'bitcoin') =>
    api.post('/ai/market-analysis', { coin }),
  
  // Get AI-powered portfolio insights
  getPortfolioInsights: (portfolio) =>
    api.post('/ai/portfolio-insights', { portfolio }),
};

// Launchpad API
export const launchpadAPI = {
  subscribe: (email) => api.post('/launchpad/subscribe', { email }),
  getSubscriptionStatus: () => api.get('/launchpad/subscription-status'),
};

// Games API
export const gamesAPI = {
  submitScore: async (gameId, gameData, signature, message, walletAddress) => {
    try {
      console.log('Submitting score:', { gameId, gameData, signature, message, walletAddress }); // Debug log
      const response = await fetch(`${API_BASE}/games/submit-score/${gameId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
        },
        body: JSON.stringify({ 
          finalGameData: gameData,
          signature: signature,
          message: message,
          walletAddress: walletAddress
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        console.error('Score submission error response:', errorData); // Debug log
        throw new Error(errorData.error || 'Failed to submit score');
      }

      return await response.json();
    } catch (error) {
      console.error('Games API Error:', error);
      throw error;
    }
  },

  getLeaderboard: async (gameId) => {
    try {
      const response = await fetch(`${API_BASE}/games/leaderboard/${gameId}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
        }
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to fetch leaderboard');
      }

      return await response.json();
    } catch (error) {
      console.error('Games API Error:', error);
      throw error;
    }
  },

  checkPlaysLeft: async (gameId) => {
    try {
      const response = await fetch(`${API_BASE}/games/plays-left/${gameId}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
        }
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to check plays left');
      }

      return await response.json();
    } catch (error) {
      console.error('Games API Error:', error);
      throw error;
    }
  },


};

export default api;