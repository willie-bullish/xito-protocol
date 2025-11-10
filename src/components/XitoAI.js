import React, { useState, useRef, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Badge } from './ui/badge';
import { motion } from 'framer-motion';
import Navbar from './Navbar';
import { Send, Bot, Sparkles, TrendingUp, Coins, Globe, Zap, RefreshCw, AlertCircle, Lock, Home, Wallet, Menu, X, ChevronRight, ChevronLeft, Rocket, CheckCircle, Crown } from 'lucide-react';
import { cryptoAPI, aiAPI } from '../services/api';
import CryptoChart from './CryptoChart';
import { safeConsole } from '../utils/console';
import { useApp } from '../contexts/AppContext';
import { useNavigate } from 'react-router-dom';
import { useWallet } from '@solana/wallet-adapter-react';

const XitoAI = () => {
  const { user, loading: userLoading, initializing, sidebarExpanded, setSidebarExpanded } = useApp();
  const { connected } = useWallet();
  const navigate = useNavigate();
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [currentModel, setCurrentModel] = useState('XITO-AI');
  const [showQuickQuestions, setShowQuickQuestions] = useState(true);
  const [messageCount, setMessageCount] = useState(0); // Track messages for non-XITOFIED users
  const [showPremiumOverlay, setShowPremiumOverlay] = useState(false);
  const [aiInitializing, setAiInitializing] = useState(true); // Local AI page initializing state
  const [cryptoData, setCryptoData] = useState({
    prices: {},
    marketData: {},
    trending: [],
    news: [],
    lastUpdated: null
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const messagesEndRef = useRef(null);

  // Check if user is XITOFIED (has NFT)
  const isXitofied = user?.nftMintAddress ? true : false;
  const canSendMessage = isXitofied || messageCount === 0;

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Authentication guard - redirect if not authenticated
  useEffect(() => {
    if (!initializing && (!user || !connected)) {
      safeConsole.log('🔒 XitoAI: User not authenticated, redirecting to landing page');
      navigate('/', { replace: true });
    }
  }, [user, connected, initializing, navigate]);

  // Set AI page as ready when user data is loaded
  useEffect(() => {
    if (user && !initializing && !userLoading) {
      setAiInitializing(false);
    }
  }, [user, initializing, userLoading]);

  // Reset AI initializing when user changes
  useEffect(() => {
    if (user && !initializing) {
      setAiInitializing(false);
    }
  }, [user, initializing]);

  // Fetch real crypto data
  const fetchCryptoData = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const [prices, marketData, trending, news] = await Promise.all([
        cryptoAPI.getPrices(),
        cryptoAPI.getMarketData(),
        cryptoAPI.getTrending(),
        cryptoAPI.getNews()
      ]);

      // Debug: Log the actual data structure
      safeConsole.log('Crypto API Responses:', {
        prices: prices.data,
        marketData: marketData.data,
        trending: trending.data,
        news: news.data
      });

      setCryptoData({
        prices: prices.data || {},
        marketData: marketData.data || {},
        trending: trending.data?.coins || [],
        news: news.data?.results || [],
        lastUpdated: new Date()
      });
    } catch (err) {
      safeConsole.error('Failed to fetch crypto data:', err);
      setError('Failed to fetch real-time data. Using cached information.');
      // Fallback to mock data if APIs fail
      setCryptoData(prev => ({
        ...prev,
        lastUpdated: new Date()
      }));
    } finally {
      setLoading(false);
    }
  };

  // Fetch data on component mount
  // Removed automatic data fetching to prevent rate limiting
  // Data will be fetched through AI responses when needed
  // useEffect(() => {
  //   fetchCryptoData();
  //   
  //   // Refresh data every 5 minutes
  //   const interval = setInterval(fetchCryptoData, 5 * 60 * 1000);
  //   return () => clearInterval(interval);
  // }, []);

  // Don't add automatic welcome message anymore - quick questions will be shown instead

  const handleSendMessage = async () => {
    if (!inputMessage.trim()) return;

    // Check if user can send message
    if (!canSendMessage) {
      setShowPremiumOverlay(true);
      return;
    }

    // Hide quick questions after first user interaction
    if (showQuickQuestions) {
      setShowQuickQuestions(false);
    }

    // Increment message count for non-XITOFIED users
    if (!isXitofied) {
      setMessageCount(prev => prev + 1);
    }

    const userMessage = {
      id: Date.now(),
      type: 'user',
      content: inputMessage,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    setIsTyping(true);

    try {
      // Try to get AI response first
      const aiResponse = await getAIResponse(inputMessage);
      setMessages(prev => [...prev, {
        id: Date.now() + 1,
        type: 'ai',
        content: aiResponse,
        timestamp: new Date()
      }]);
    } catch (err) {
      safeConsole.error('AI response failed:', err);
      // Provide a simple fallback message since we removed local crypto data
      const fallbackResponse = 'I apologize, but I\'m currently experiencing connectivity issues. Please try again in a moment for real-time crypto data and insights.';
      setMessages(prev => [...prev, {
        id: Date.now() + 1,
        type: 'ai',
        content: fallbackResponse,
        timestamp: new Date()
      }]);
    } finally {
      setIsTyping(false);
    }
  };

  const getAIResponse = async (message) => {
    try {
      // Try to use AI API if available
      const response = await aiAPI.chat(message, messages.slice(-5));
      
      // Log the response for debugging
      safeConsole.log('AI API Response:', response.data);
      
      if (response.data?.response) {
        // Store the model used for this response
        setCurrentModel(response.data.model || 'Unknown');
        return response.data.response;
      } else if (response.data?.error) {
        throw new Error(response.data.error);
      } else {
        return 'I apologize, but I\'m having trouble processing your request right now.';
      }
    } catch (err) {
      safeConsole.error('AI API failed:', err);
      // If AI API fails, throw error to trigger fallback
      setCurrentModel('Fallback');
      throw err;
    }
  };

  // Note: This function is now disabled - all responses come from AI backend
  const generateEnhancedResponse = (message) => {
    // All crypto queries are now handled by the AI backend with real-time data
    return null; // This will trigger the AI API call instead
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleQuickQuestionClick = async (question) => {
    // Check if user can send message
    if (!canSendMessage) {
      setShowPremiumOverlay(true);
      return;
    }

    setShowQuickQuestions(false);
    
    // Increment message count for non-XITOFIED users
    if (!isXitofied) {
      setMessageCount(prev => prev + 1);
    }
    
    // Add user message
    const userMessage = {
      id: Date.now(),
      type: 'user',
      content: question,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setIsTyping(true);

    try {
      // Get AI response
      const aiResponse = await getAIResponse(question);
      setMessages(prev => [...prev, {
        id: Date.now() + 1,
        type: 'ai',
        content: aiResponse,
        timestamp: new Date()
      }]);
    } catch (err) {
      safeConsole.error('AI response failed:', err);
      const fallbackResponse = 'I apologize, but I\'m currently experiencing connectivity issues. Please try again in a moment for real-time crypto data and insights.';
      setMessages(prev => [...prev, {
        id: Date.now() + 1,
        type: 'ai',
        content: fallbackResponse,
        timestamp: new Date()
      }]);
    } finally {
      setIsTyping(false);
    }
  };

  // Helper function to extract chart data from AI response
  const extractChartData = (content) => {
    // Look for CHART_DATA: followed by JSON data
    const chartDataMatch = content.match(/CHART_DATA:(\{.+\})/);
    if (chartDataMatch) {
      try {
        const jsonString = chartDataMatch[1];
        safeConsole.log('🔍 Extracted chart JSON length:', jsonString.length);
        const parsedData = JSON.parse(jsonString);
        safeConsole.log('✅ Successfully parsed chart data:', {
          coin: parsedData.data?.coin,
          timeframe: parsedData.data?.timeframe,
          dataPoints: parsedData.data?.prices?.length
        });
        return parsedData;
      } catch (error) {
        safeConsole.error('❌ Failed to parse chart data:', error);
        safeConsole.log('Raw chart data:', chartDataMatch[1].substring(0, 200) + '...');
        return null;
      }
    }
    safeConsole.log('🔍 No chart data found in response');
    return null;
  };

  // Helper function to clean content from chart data
  const cleanContentForDisplay = (content) => {
    return content.replace(/CHART_DATA:\{.+\}/g, '').trim();
  };

  // Handle navigation to minting page
  const handleGoToMinting = () => {
    // Open minting website in new tab
    window.open('https://mint-id.xito.fun', '_blank');
  };

  const quickQuestions = [
    'What are the top 5 gainers today?',
    'Show me Bitcoin chart for the past 1 week',
    'What\'s the current Bitcoin price?',
    'Top volume leaders right now',
    'Show me Solana price chart',
    'Show me trending tokens on Solana'
  ];

  // Generate real-time crypto updates from API data
  const getRealTimeUpdates = () => {
    const updates = [];
    
    if (cryptoData.prices.bitcoin) {
      const btc = cryptoData.prices.bitcoin;
      const change = btc.usd_24h_change;
      updates.push({
        id: 1,
        title: `Bitcoin ${change > 0 ? 'Surges' : 'Drops'} to $${btc.usd?.toLocaleString()}`,
        change: `${change > 0 ? '+' : ''}${change?.toFixed(2)}%`,
        trend: change > 0 ? 'up' : 'down'
      });
    }
    
    if (cryptoData.prices.ethereum) {
      const eth = cryptoData.prices.ethereum;
      const change = eth.usd_24h_change;
      updates.push({
        id: 2,
        title: `Ethereum ${change > 0 ? 'Gains' : 'Loses'} to $${eth.usd?.toLocaleString()}`,
        change: `${change > 0 ? '+' : ''}${change?.toFixed(2)}%`,
        trend: change > 0 ? 'up' : 'down'
      });
    }
    
    if (cryptoData.prices.solana) {
      const sol = cryptoData.prices.solana;
      const change = sol.usd_24h_change;
      updates.push({
        id: 3,
        title: `Solana ${change > 0 ? 'Rises' : 'Falls'} to $${sol.usd?.toLocaleString()}`,
        change: `${change > 0 ? '+' : ''}${change?.toFixed(2)}%`,
        trend: change > 0 ? 'up' : 'down'
      });
    }
    
    // Add market cap info
    if (cryptoData.marketData.total_market_cap) {
      const totalCap = cryptoData.marketData.total_market_cap.usd;
      updates.push({
        id: 4,
        title: `Total Market Cap: $${(totalCap / 1e12).toFixed(2)}T`,
        change: 'Live',
        trend: 'neutral'
      });
    }
    
    return updates.length > 0 ? updates : [
      { id: 1, title: 'Loading market data...', change: '...', trend: 'neutral' },
      { id: 2, title: 'Please refresh to get live updates', change: '...', trend: 'neutral' }
    ];
  };

  // Real-time updates now come from AI backend only
  // const realTimeUpdates = getRealTimeUpdates();

  // Show loading state while user data is loading
  if (userLoading) {
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-400 mx-auto mb-4"></div>
          <p className="text-white">Loading XITO-AI...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white">
      {/* Navigation - Full width */}
      <div className="relative z-[9999] w-full px-0 py-0">
      <Navbar />
      </div>
      
      {/* Show initializing state */}
      {aiInitializing && (
        <div className="flex items-center justify-center py-20">
          <div className="text-center">
            <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-t-2 border-purple-400 mx-auto mb-4"></div>
            <div className="text-white text-xl font-medium">Initializing...</div>
          </div>
        </div>
      )}

      {/* Show main content only when not initializing */}
      {!aiInitializing && (
        <div className="flex relative z-10 w-full pt-14">
        {/* Left Sidebar - Responsive and Collapsible */}
        <div className={`transition-all duration-300 ease-in-out fixed top-14 left-0 z-40 ${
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

            {/* Wallet Button */}
            <Button
              variant="ghost"
              onClick={() => navigate('/wallet')}
              className="w-full justify-center text-white hover:bg-white/10 hover:text-white h-10 sm:h-12 px-0 group relative"
              title="Wallet"
            >
              <div className="flex items-center space-x-3">
                <Wallet className="h-4 w-4 sm:h-5 sm:w-5" />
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

            {/* XITO-AI Button - Current page (highlighted) */}
            <Button
              variant="ghost"
              className="w-full justify-center text-white bg-gradient-to-r from-purple-600/20 to-cyan-600/20 hover:from-purple-600/30 hover:to-cyan-600/30 h-10 sm:h-12 px-0 group relative"
              title="XITO-AI"
            >
              <div className="flex items-center space-x-3">
                <Bot className="h-4 w-4 sm:h-5 sm:w-5 text-purple-400" />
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

        {/* Main Content Area */}
        <div className={`flex-1 transition-all duration-300 ease-in-out ${
          sidebarExpanded ? 'sm:ml-64' : 'sm:ml-12 lg:ml-16'
        } p-4 sm:p-6 lg:p-8 mt-12 sm:mt-8`}>
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center mb-8"
        >
          <div className="flex items-center justify-center mb-4">
            <div className="relative">
              <Bot className="w-12 h-12 text-purple-400 mr-3" />
              <Sparkles className="absolute -top-2 -right-2 w-6 h-6 text-yellow-400 animate-pulse" />
            </div>
            <h1 className="text-4xl sm:text-5xl font-black bg-gradient-to-r from-purple-400 via-pink-400 to-cyan-400 bg-clip-text text-transparent">
              XITO AI
            </h1>
          </div>
          <p className="text-lg text-gray-300 max-w-2xl mx-auto">
            Your intelligent crypto companion. Get real-time insights, market updates, and expert analysis.
          </p>
          <div className="mt-4 flex items-center justify-center space-x-4">
            <Badge variant="outline" className="bg-purple-900/20 border-purple-500/30 text-purple-300">
              <Bot className="w-3 h-3 mr-2" />
              {currentModel}
            </Badge>
            
            {/* Premium Status Badge */}
            {isXitofied ? (
              <Badge variant="outline" className="bg-emerald-900/20 border-emerald-500/30 text-emerald-300">
                <CheckCircle className="w-3 h-3 mr-2" />
                XITOFIED
              </Badge>
            ) : null}
          </div>
        </motion.div>

        {/* For Non-XITOFIED Users - Show Centered Access Message */}
        {!isXitofied ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="flex items-center justify-center min-h-[400px] sm:min-h-[500px] px-4 py-6 sm:py-8 pb-20 sm:pb-8"
          >
            <Card className="max-w-sm sm:max-w-md w-full mx-auto bg-gradient-to-br from-gray-800/90 to-gray-900/90 border border-gray-700/50 backdrop-blur-xl shadow-2xl">
              <CardContent className="p-4 sm:p-6 md:p-8 text-center">
                {/* Lock Icon */}
                <div className="bg-gradient-to-r from-purple-500 to-cyan-500 w-12 h-12 sm:w-16 sm:h-16 rounded-full flex items-center justify-center mx-auto mb-4 sm:mb-6">
                  <Lock className="w-6 h-6 sm:w-8 sm:h-8 text-white" />
                </div>

                {/* Title */}
                <h3 className="text-xl sm:text-2xl font-bold text-white mb-3 sm:mb-4 px-2">
                Access Denied
                </h3>

                {/* Description */}
                <p className="text-sm sm:text-base text-gray-300 mb-4 sm:mb-6 leading-relaxed px-2">
                  This AI page is exclusively accessible to <strong className="text-yellow-400">XITOFIED</strong> users. 
                  Get your XITO PROTOCOL ID to unlock unlimited AI chat and premium features.
                </p>

                {/* Benefits */}
                <div className="text-left mb-6 sm:mb-8 space-y-2 sm:space-y-3 px-2">
                  <div className="flex items-start space-x-2 sm:space-x-3">
                    <div className="w-2 h-2 bg-green-400 rounded-full mt-1.5 sm:mt-2 flex-shrink-0"></div>
                    <span className="text-gray-300 text-xs sm:text-sm"><strong>Unlimited AI Chat</strong> - Ask as many questions as you want</span>
                  </div>
                  <div className="flex items-start space-x-2 sm:space-x-3">
                    <div className="w-2 h-2 bg-green-400 rounded-full mt-1.5 sm:mt-2 flex-shrink-0"></div>
                    <span className="text-gray-300 text-xs sm:text-sm"><strong>Interactive Price Charts</strong> - Professional crypto analysis</span>
                  </div>
                  <div className="flex items-start space-x-2 sm:space-x-3">
                    <div className="w-2 h-2 bg-green-400 rounded-full mt-1.5 sm:mt-2 flex-shrink-0"></div>
                    <span className="text-gray-300 text-xs sm:text-sm"><strong>Real-time Market Data</strong> - Latest trends & insights</span>
                  </div>
                  <div className="flex items-start space-x-2 sm:space-x-3">
                    <div className="w-2 h-2 bg-purple-400 rounded-full mt-1.5 sm:mt-2 flex-shrink-0"></div>
                    <span className="text-gray-300 text-xs sm:text-sm"><strong>25,000 $XITO Bonus</strong> - Exclusive reward</span>
                  </div>
                </div>

                {/* Get XITOFIED Button */}
                <div className="px-2">
                  <Button
                    onClick={handleGoToMinting}
                    className="w-full bg-gradient-to-r from-purple-500 to-cyan-500 hover:from-purple-600 hover:to-cyan-600 text-white font-semibold py-2.5 sm:py-3 px-4 sm:px-6 rounded-lg transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-105 text-sm sm:text-base"
                  >
                    <CheckCircle className="w-4 h-4 sm:w-5 sm:h-5 mr-1.5 sm:mr-2" />
                    Get XITOFIED
                  </Button>
                </div>

                {/* Footer */}
                <p className="text-xs text-gray-500 mt-4 sm:mt-6 px-2 leading-relaxed">
                  Mint your XITO PROTOCOL ID to become a premium XITO PROTOCOL member
                </p>
              </CardContent>
            </Card>
          </motion.div>
        ) : (
                    <>
          {/* Chat Interface for XITOFIED Users - No Container */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="w-full"
        >
            <div className="flex flex-col space-y-4 pb-16 sm:pb-4">
                {/* Messages */}
                <div className="space-y-4 mb-4">
                  {/* Quick Questions (shown when no messages and should be displayed) */}
                  {messages.length === 0 && showQuickQuestions && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="space-y-4"
                    >
                      {/* Welcome Message */}
                      <div className="flex justify-start">
                        <div className="max-w-[80%] p-3 rounded-lg bg-gray-700/50 text-gray-100 border border-gray-600/50">
                          <div className="text-sm text-left">
                            <strong className="font-semibold text-white">Hello! I'm XITO AI, your crypto companion.</strong>
                            <br />
                            I can help you with real-time crypto updates, market insights, and trending analysis.
                            <br />
                            <span className="text-purple-300">Choose a quick question below to get started:</span>
                          </div>
                          <p className="text-xs opacity-60 mt-1">
                            {new Date().toLocaleTimeString()}
                          </p>
                        </div>
                      </div>

                      {/* Quick Questions */}
                      <div className="space-y-2">
                        {quickQuestions.map((question, index) => (
                          <motion.button
                            key={index}
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: index * 0.1 }}
                            onClick={() => handleQuickQuestionClick(question)}
                            className="block w-full text-left p-2 transition-all duration-200 hover:opacity-80 group"
                          >
                            <div className="flex items-center">
                              <Sparkles className="w-4 h-4 mr-2 text-purple-400/60 group-hover:text-purple-300" />
                              <span className="text-sm text-gray-400 group-hover:text-gray-300">
                                {question}
                              </span>
                            </div>
                          </motion.button>
                        ))}
                      </div>
                    </motion.div>
                  )}

                  {messages.map((message) => {
                    // Extract chart data and clean content for AI messages
                    const chartData = message.type === 'ai' ? extractChartData(message.content) : null;
                    const displayContent = message.type === 'ai' ? cleanContentForDisplay(message.content) : message.content;
                    
                    // Debug logging
                    if (message.type === 'ai') {
                      safeConsole.log('🔍 Processing AI message:', {
                        hasChartData: !!chartData,
                        contentLength: message.content.length,
                        containsChartKeyword: message.content.includes('CHART_DATA:')
                      });
                    }
                    
                    return (
                      <motion.div
                        key={message.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}
                      >
                        <div className={`max-w-[80%] ${message.type === 'user' ? '' : 'w-full'}`}>
                          {/* Message Content */}
                          <div className={`p-3 rounded-lg ${
                            message.type === 'user' 
                              ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white' 
                              : 'bg-gray-700/50 text-gray-100 border border-gray-600/50'
                          }`}>
                            <div className="text-sm whitespace-pre-wrap text-left">
                              {displayContent.split('\n').map((line, index) => {
                                // Enhanced markdown rendering for bold text and colors
                                const boldRegex = /\*\*(.*?)\*\*/g;
                                const greenRegex = /\[GREEN\](.*?)\[\/GREEN\]/g;
                                const redRegex = /\[RED\](.*?)\[\/RED\]/g;
                                const blueRegex = /\[BLUE\](.*?)\[\/BLUE\]/g;
                                
                                // First handle color codes, then bold
                                let processedLine = line
                                  .replace(greenRegex, '<span class="text-green-400 font-medium">$1</span>')
                                  .replace(redRegex, '<span class="text-red-400 font-medium">$1</span>')
                                  .replace(blueRegex, '<span class="text-blue-400 font-medium">$1</span>');
                                
                                const parts = processedLine.split(boldRegex);
                                
                                return (
                                  <div key={index} className={`${index > 0 ? 'mt-1' : ''} text-left`}>
                                    {parts.map((part, partIndex) => {
                                      // Every odd index is content that was inside **bold**
                                      if (partIndex % 2 === 1) {
                                        // Check if this bold part contains HTML (color codes)
                                        if (part.includes('<span class=')) {
                                          return <strong key={partIndex} className="font-semibold text-white" dangerouslySetInnerHTML={{__html: part}} />;
                                        }
                                        return <strong key={partIndex} className="font-semibold text-white">{part}</strong>;
                                      }
                                      // Check if this regular part contains HTML (color codes)
                                      if (part.includes('<span class=')) {
                                        return <span key={partIndex} dangerouslySetInnerHTML={{__html: part}} />;
                                      }
                                      return <span key={partIndex}>{part}</span>;
                                    })}
                                  </div>
                                );
                              })}
                            </div>
                            <p className="text-xs opacity-60 mt-1">
                              {message.timestamp.toLocaleTimeString()}
                            </p>
                          </div>
                          
                          {/* Chart Component (if chart data exists) */}
                          {chartData ? (
                            <motion.div
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ delay: 0.2 }}
                              className="mt-3"
                            >
                              <CryptoChart chartData={chartData} />
                            </motion.div>
                          ) : message.type === 'ai' && message.content.includes('CHART_DATA:') && (
                            <div className="mt-3 p-3 bg-yellow-900/20 border border-yellow-500/30 rounded-lg">
                              <p className="text-yellow-400 text-sm">
                                📊 Chart data detected but failed to parse. Check console for details.
                              </p>
                            </div>
                          )}
                        </div>
                      </motion.div>
                    );
                  })}
                  
                  {isTyping && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="flex justify-start"
                    >
                      <div className="bg-gray-700/50 text-gray-100 border border-gray-600/50 p-3 rounded-lg">
                        <div className="flex space-x-1">
                          <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                          <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                          <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                        </div>
                      </div>
                    </motion.div>
                  )}
                  
                  <div ref={messagesEndRef} />
                </div>

                {/* Input */}
                <div className="flex space-x-2">
                  <Input
                    value={inputMessage}
                    onChange={(e) => setInputMessage(e.target.value)}
                    onKeyPress={handleKeyPress}
                    placeholder={canSendMessage ? "Ask me about crypto, markets, or anything..." : "Get XITOFIED to continue chatting..."}
                    className="flex-1 bg-gray-800/50 border-gray-600/50 text-white placeholder-gray-400 focus:border-purple-500 focus:ring-purple-500"
                    disabled={isTyping || !canSendMessage}
                  />
                  <Button
                    onClick={canSendMessage ? handleSendMessage : () => setShowPremiumOverlay(true)}
                    disabled={isTyping || (!canSendMessage && !inputMessage.trim())}
                    className={`text-white px-4 py-2 rounded-lg transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed ${canSendMessage 
                      ? 'bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700' 
                      : 'bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-700 hover:to-cyan-700'
                    }`}
                  >
                    {canSendMessage ? <Send className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                  </Button>
                </div>
            </div>
          </motion.div>
          </>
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
              className="flex flex-col items-center text-white h-full px-2 w-full rounded-none hover:bg-white/10"
            >
              <Home className="h-4 w-4 mb-1" />
              <span className="text-xs">Dashboard</span>
            </Button>
          </div>

          {/* Wallet Button */}
          <div className="flex-1 h-full flex items-center justify-center border-r border-white/10">
            <Button
              variant="ghost"
              onClick={() => navigate('/wallet')}
              className="flex flex-col items-center text-white hover:bg-white/10 hover:text-white h-full px-2 w-full rounded-none"
            >
              <Wallet className="h-4 w-4 mb-1" />
              <span className="text-xs">Wallet</span>
            </Button>
          </div>

          {/* XITO-AI Button - Current page (highlighted) */}
          <div className="flex-1 h-full flex items-center justify-center bg-gradient-to-r from-purple-600/20 to-cyan-600/20 border-r border-white/10">
            <Button
              variant="ghost"
              className="flex flex-col items-center text-white h-full px-2 w-full rounded-none"
            >
              <Bot className="h-4 w-4 mb-1 text-purple-400" />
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
    </div>
  );
};

export default XitoAI;
