import React, { useEffect, useState, useRef } from 'react';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { useApp } from '../contexts/AppContext';
import { safeConsole } from '../utils/console';
import { useNavigate } from 'react-router-dom';
import Navbar from './Navbar';
import { motion } from 'framer-motion';
import { Tilt } from 'react-tilt';
import { publicAPI } from '../services/api';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import { useWallet } from '@solana/wallet-adapter-react';

// Helper function to format numbers in K and M format
const formatNumber = (num) => {
  if (num < 1000) return num;
  if (num < 1000000) return (num / 1000).toFixed(1).replace(/\.0$/, '') + 'K';
  return (num / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
};

const WaitlistLanding = () => {
  const { user, connectWallet, loading, initializing } = useApp();
  const { connected, publicKey, signMessage } = useWallet();
  const navigate = useNavigate();
  const [countdown, setCountdown] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  const [stats, setStats] = useState({
    usersJoined: 18547,
    avgPointsPerUser: 47823,
    tasksCompleted: 52934
  });
  const heroRef = useRef(null);
  // Mobile detection
  const isMobile = typeof navigator !== 'undefined' && /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini/i.test(navigator.userAgent.toLowerCase());
  // Track if wallet is connected but not verified (user not authenticated)
  const [walletConnected, setWalletConnected] = useState(false);
  
  // Fetch real stats from the backend
  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await publicAPI.getStats();
        if (response.data) {
          setStats({
            usersJoined: response.data.usersJoined || stats.usersJoined,
            avgPointsPerUser: response.data.avgPointsPerUser || stats.avgPointsPerUser,
            tasksCompleted: response.data.tasksCompleted || stats.tasksCompleted
          });
        }
      } catch (error) {
        safeConsole.error('Failed to fetch stats:', error);
        // Keep the default values if API fails
      }
    };
    
    fetchStats();
  }, []);
  
  // Countdown timer for airdrop deadline
  useEffect(() => {
    const airdropEndDate = new Date('2025-10-10T13:00:00');
    
    const updateCountdown = () => {
      const now = new Date();
      const difference = airdropEndDate - now;
      
      if (difference > 0) {
        setCountdown({
          days: Math.floor(difference / (1000 * 60 * 60 * 24)),
          hours: Math.floor((difference / (1000 * 60 * 60)) % 24),
          minutes: Math.floor((difference / (1000 * 60)) % 60),
          seconds: Math.floor((difference / 1000) % 60)
        });
      }
    };
    
    updateCountdown();
    const timer = setInterval(updateCountdown, 1000);
    
    return () => clearInterval(timer);
  }, []);
  
  // 3D parallax effect - REMOVED to stop cursor responsiveness
  // useEffect(() => {
  //   const handleMouseMove = (e) => {
  //     if (!heroRef.current) return;
  //     
  //     const { clientX, clientY } = e;
  //     const { innerWidth, innerHeight } = window;
  //     
  //     const moveX = (clientX - innerWidth / 2) / 25;
  //     const moveY = (clientY - innerHeight / 2) / 25;
  //     
  //     heroRef.current.style.transform = `translate3d(${moveX}px, ${moveY}px, 0)`;
  //   };
  //   
  //   window.addEventListener('mousemove', handleMouseMove);
  //   return () => window.removeEventListener('mousemove', handleMouseMove);
  // }, []);

  // Redirect to dashboard if user is already connected
  useEffect(() => {
    if (user && !initializing) {
      navigate('/dashboard');
    }
  }, [user, initializing, navigate]);

  useEffect(() => {
    if (isMobile && connected && publicKey && !user) {
      setWalletConnected(true);
    } else {
      setWalletConnected(false);
    }
  }, [isMobile, connected, publicKey, user]);

  // Handle wallet connection and authentication
  useEffect(() => {
    // Only check for existing session when wallet is connected
    if (connected && publicKey && !user && !loading && signMessage) {
      // Check if we have a stored auth token first
      const storedToken = localStorage.getItem('auth_token');
      if (storedToken) {
        // Try to verify existing session first
        import('../services/api').then(({ authAPI }) => {
          authAPI.verify().then(response => {
            if (response.data.success) {
              // Session is still valid, restore user
              window.location.href = '/dashboard';
            }
            // If session expired, don't auto-trigger - let user click Sign Message button
          }).catch(() => {
            // Session verification failed, don't auto-trigger - let user click Sign Message button
          });
        });
      }
      // No stored token, don't auto-trigger - let user click Sign Message button
    }
  }, [connected, publicKey, user, loading, signMessage]);

  if (initializing) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center relative overflow-hidden">
        {/* Simple loading on black background - consistent with Dashboard */}
        <div className="relative z-10 text-center">
          <div className="relative">
            <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-t-2 border-white mx-auto mb-4"></div>
            <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-12 h-12 bg-gradient-to-r from-purple-500 to-cyan-500 rounded-full blur-md opacity-75"></div>
          </div>
          <div className="text-white text-xl font-medium">Initializing...</div>
        </div>
      </div>
    );
  }

  const isWalletInstalled = () => {
    return (
      (typeof window !== 'undefined' && typeof window.solana !== 'undefined') ||
      (typeof window !== 'undefined' && typeof window.solflare !== 'undefined')
    );
  };

  const getWalletName = () => {
    if (typeof window === 'undefined') return 'Solana Wallet';
    
    if (window.solana && window.solana.isPhantom) {
      return 'Phantom';
    }
    
    if (window.solflare && window.solflare.isSolflare) {
      return 'Solflare';
    }

    return 'Solana Wallet';
  };

  return (
    <div className="min-h-screen relative overflow-hidden w-full">
      {/* Pure black background - no gradient elements */}
      
      {/* No floating elements - pure black background */}

      {/* Navigation - Full width */}
      <div className="relative z-[9999] w-full px-0 py-0">
        <Navbar />
      </div>
      
      {/* Main content with max width - added top padding for fixed navbar and contest banner */}
      <div className="relative z-1 w-full max-w-screen-lg mx-auto px-2 sm:px-4 py-4 sm:py-6 mt-16 sm:mt-20">

        {/* Hero Content */}
        <div ref={heroRef} className="text-center mb-8 sm:mb-12 md:mb-16 w-full max-w-full sm:max-w-2xl mx-auto pt-4 sm:pt-8 md:pt-10 transition-transform duration-300 ease-out">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-black text-transparent bg-clip-text bg-gradient-to-r from-purple-400 via-pink-400 to-cyan-400 mb-3 sm:mb-4 md:mb-6 leading-tight">
              XITO PROTOCOL
            </h1>
            <div className="relative inline-block">
              <h2 className="text-xs sm:text-sm md:text-base font-medium text-gray-400 italic mb-4 sm:mb-6 md:mb-8">
                The first community-driven, all-in-one DeFi protocol on SOLANA
              </h2>
            </div>
          </motion.div>
          
          {/* Countdown Timer */}
          <div className="mb-8 sm:mb-10 md:mb-12">
            <p className="text-white text-base sm:text-lg md:text-xl mb-4 font-bold">AIRDROP REGISTRATION ENDS IN:</p>
            <div className="flex justify-center space-x-3 sm:space-x-5 md:space-x-6 max-w-3xl mx-auto">
              <div className="bg-white/10 backdrop-blur-md px-4 py-3 sm:px-6 sm:py-5 md:px-8 md:py-6 rounded-xl shadow-lg border border-white/10 w-24 sm:w-32 md:w-36">
                <div className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold text-white">{countdown.days}</div>
                <div className="text-sm sm:text-base md:text-lg text-gray-300 font-medium">Days</div>
              </div>
              <div className="bg-white/10 backdrop-blur-md px-4 py-3 sm:px-6 sm:py-5 md:px-8 md:py-6 rounded-xl shadow-lg border border-white/10 w-24 sm:w-32 md:w-36">
                <div className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold text-white">{countdown.hours}</div>
                <div className="text-sm sm:text-base md:text-lg text-gray-300 font-medium">Hours</div>
              </div>
              <div className="bg-white/10 backdrop-blur-md px-4 py-3 sm:px-6 sm:py-5 md:px-8 md:py-6 rounded-xl shadow-lg border border-white/10 w-24 sm:w-32 md:w-36">
                <div className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold text-white">{countdown.minutes}</div>
                <div className="text-sm sm:text-base md:text-lg text-gray-300 font-medium">Minutes</div>
              </div>
              <div className="bg-white/10 backdrop-blur-md px-4 py-3 sm:px-6 sm:py-5 md:px-8 md:py-6 rounded-xl shadow-lg border border-white/10 w-24 sm:w-32 md:w-36">
                <div className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold text-white">{countdown.seconds}</div>
                <div className="text-sm sm:text-base md:text-lg text-gray-300 font-medium">Seconds</div>
              </div>
            </div>
          </div>

          {/* Wallet Connect Button */}
          <div className="flex justify-center mt-6 mb-1">
            {connected && !user ? (
              <Button
                className="bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-700 hover:to-cyan-700 text-white font-bold px-4 sm:px-6 py-3 rounded-lg transition-all duration-300 text-xs sm:text-sm md:text-base"
                onClick={connectWallet}
                disabled={loading}
              >
                {loading ? 'Authenticating...' : '✍️ Sign Message'}
              </Button>
            ) : (
              <WalletMultiButton 
                className="bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-700 hover:to-cyan-700 text-white font-bold px-4 sm:px-6 py-3 rounded-lg transition-all duration-300 text-xs sm:text-sm md:text-base relative overflow-hidden group transform hover:-translate-y-1 active:translate-y-0 border-t border-l border-white/20 border-b-4 border-r-4 border-b-purple-900 border-r-purple-900 hover:border-b-2 hover:border-r-2 active:border-b active:border-r"
              >
                <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                <span className="flex items-center justify-center relative z-10">
                  <span className="mr-1 text-yellow-300">🚀</span>
                  <span className="whitespace-nowrap">Connect Wallet to Join</span>
                </span>
                <div className="absolute -bottom-1 -right-1 w-12 h-12 bg-white/5 rounded-full blur-xl group-hover:bg-cyan-400/20 transition-all duration-300"></div>
              </WalletMultiButton>
            )}
          </div>

          
        </div>

        {/* Stats Section */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="mb-8 sm:mb-12 md:mb-16"
        >
          <h3 className="text-sm sm:text-base md:text-lg lg:text-xl xl:text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-orange-400 mb-4 sm:mb-6 md:mb-8 text-center whitespace-nowrap">PROTOCOL ACTIVITIES STATISTICS</h3>
          <p className="text-base text-gray-300 max-w-2xl mx-auto mb-8">Track our growing community engagement and see the impact of your participation in the XITO ecosystem.</p>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6 md:gap-8">
            <Tilt options={{ max: 15, scale: 1.05 }}>
              <Card className="bg-white/10 backdrop-blur-lg border-white/20 p-4 sm:p-6 md:p-8 text-center transform hover:scale-105 transition-all duration-300 h-full relative overflow-hidden group w-full max-w-md mx-auto">
                <div className="absolute inset-0 bg-gradient-to-br from-purple-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                <div className="text-2xl sm:text-3xl md:text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-cyan-400 mb-1 sm:mb-2 relative z-10">
                  {stats.usersJoined.toLocaleString()}
                </div>
                <div className="text-white font-semibold text-sm sm:text-base md:text-lg relative z-10">Users Joined</div>
                <div className="text-xs text-gray-400 mt-2 relative z-10">Growing daily</div>
              </Card>
            </Tilt>
            
            <Tilt options={{ max: 15, scale: 1.05 }}>
              <Card className="bg-white/10 backdrop-blur-lg border-white/20 p-4 sm:p-6 md:p-8 text-center transform hover:scale-105 transition-all duration-300 h-full relative overflow-hidden group w-full max-w-md mx-auto">
                <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                <div className="text-2xl sm:text-3xl md:text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-400 mb-1 sm:mb-2 relative z-10">
                  {formatNumber(stats.avgPointsPerUser)}
                </div>
                <div className="text-white font-semibold text-sm sm:text-base md:text-lg relative z-10">Avg Points per User</div>
                <div className="text-xs text-gray-400 mt-2 relative z-10">Community engagement level</div>
              </Card>
            </Tilt>
            
            <Tilt options={{ max: 15, scale: 1.05 }}>
              <Card className="bg-white/10 backdrop-blur-lg border-white/20 p-4 sm:p-6 md:p-8 text-center transform hover:scale-105 transition-all duration-300 h-full relative overflow-hidden group w-full max-w-md mx-auto">
                <div className="absolute inset-0 bg-gradient-to-br from-pink-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                <div className="text-2xl sm:text-3xl md:text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-pink-400 to-purple-400 mb-1 sm:mb-2 relative z-10">
                  {stats.tasksCompleted.toLocaleString()}
                </div>
                <div className="text-white font-semibold text-sm sm:text-base md:text-lg relative z-10">Tasks Completed</div>
                <div className="text-xs text-gray-400 mt-2 relative z-10">Engagement increasing</div>
              </Card>
            </Tilt>
            
            <Tilt options={{ max: 15, scale: 1.05 }}>
              <Card className="bg-white/10 backdrop-blur-lg border-white/20 p-4 sm:p-6 md:p-8 text-center transform hover:scale-105 transition-all duration-300 h-full relative overflow-hidden group w-full max-w-md mx-auto">
                <div className="absolute inset-0 bg-gradient-to-br from-amber-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                <div className="text-2xl sm:text-3xl md:text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-orange-400 mb-1 sm:mb-2 relative z-10">
                  $5M
                </div>
                <div className="text-white font-semibold text-sm sm:text-base md:text-lg relative z-10">Airdrop Value</div>
                <div className="text-xs text-gray-400 mt-2 relative z-10">Estimated total airdrop value at $100M FDV</div>
              </Card>
            </Tilt>
          </div> 
        </motion.div>

        {/* Features Preview */}
        <div className="text-center mt-8 sm:mt-12 md:mt-16">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <h3 className="text-sm sm:text-base md:text-lg lg:text-xl xl:text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-cyan-400 mb-4 sm:mb-6 md:mb-8 whitespace-nowrap">BOOST YOUR AIRDROP ALLOCATION</h3>
            <p className="text-base text-gray-300 max-w-2xl mx-auto mb-8">Complete simple tasks to increase your points and maximize your $XITO airdrop allocation!</p>
          </motion.div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6 md:gap-8 max-w-5xl mx-auto px-2">
            <Tilt options={{ max: 15, scale: 1.05 }} className="bg-white/10 backdrop-blur-md rounded-xl border border-white/20 p-4 sm:p-5 md:p-6 group cursor-pointer hover:border-purple-500/50 transition-all duration-300">
              <div className="text-3xl sm:text-4xl md:text-5xl mb-2 sm:mb-3 md:mb-4 group-hover:scale-110 transition-transform duration-300 relative">
                <span className="relative z-10">
                  <svg width="40" height="40" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M32.8125 5H7.1875C5.97938 5 5 5.97938 5 7.1875V32.8125C5 34.0206 5.97938 35 7.1875 35H32.8125C34.0206 35 35 34.0206 35 32.8125V7.1875C35 5.97938 34.0206 5 32.8125 5Z" stroke="#A78BFA" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    <path d="M15 20C17.7614 20 20 17.7614 20 15C20 12.2386 17.7614 10 15 10C12.2386 10 10 12.2386 10 15C10 17.7614 12.2386 20 15 20Z" stroke="#A78BFA" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    <path d="M25.8346 10.8335H25.8513" stroke="#A78BFA" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
                    <path d="M25.8346 15.8335H25.8513" stroke="#A78BFA" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
                    <path d="M25.0013 25.8335L30.0013 30.8335" stroke="#A78BFA" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    <path d="M30.0013 25.8335L25.0013 30.8335" stroke="#A78BFA" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </span>
                <div className="absolute inset-0 bg-purple-500/20 rounded-full blur-md z-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
              </div>
              <div className="text-white text-sm sm:text-base md:text-lg font-bold mb-1">Connect Wallet</div>
              <div className="text-purple-400 text-xs sm:text-sm font-medium">+100 Points</div>
              <div className="mt-2 text-xs text-gray-400">Required for all tasks</div>
            </Tilt>
            
            <Tilt options={{ max: 15, scale: 1.05 }} className="bg-white/10 backdrop-blur-md rounded-xl border border-white/20 p-4 sm:p-5 md:p-6 group cursor-pointer hover:border-cyan-500/50 transition-all duration-300">
              <div className="text-3xl sm:text-4xl md:text-5xl mb-2 sm:mb-3 md:mb-4 group-hover:scale-110 transition-transform duration-300 relative">
                <span className="relative z-10">
                  <svg width="40" height="40" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" fill="#FFFFFF"/>
                  </svg>
                </span>
                <div className="absolute inset-0 bg-cyan-500/20 rounded-full blur-md z-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
              </div>
              <div className="text-white text-sm sm:text-base md:text-lg font-bold mb-1">Link Twitter</div>
              <div className="text-cyan-400 text-xs sm:text-sm font-medium">+50 Points</div>
              <div className="mt-2 text-xs text-gray-400">Follow & Retweet</div>
            </Tilt>
            
            <Tilt options={{ max: 15, scale: 1.05 }} className="bg-white/10 backdrop-blur-md rounded-xl border border-white/20 p-4 sm:p-5 md:p-6 group cursor-pointer hover:border-pink-500/50 transition-all duration-300">
              <div className="text-3xl sm:text-4xl md:text-5xl mb-2 sm:mb-3 md:mb-4 group-hover:scale-110 transition-transform duration-300 relative">
                <span className="relative z-10">
                  <svg width="40" height="40" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M33.3327 8.33333C33.3327 8.33333 30.2577 5.95 26.666 5.5L26.3327 6.16667C29.5827 7.08333 31.0827 8.41667 32.666 10C29.9993 8.66667 27.3327 7.33333 23.3327 7.33333C19.3327 7.33333 16.666 8.66667 13.9993 10C15.5827 8.41667 17.416 6.91667 20.3327 6.16667L19.9993 5.5C16.0827 6.08333 13.3327 8.33333 13.3327 8.33333C13.3327 8.33333 9.83268 13.5833 9.16602 24.0833C13.1661 28.9167 19.166 28.9167 19.166 28.9167L20.3327 27.4167C18.166 26.75 15.8327 25.5 13.9993 23.0833C16.0827 24.5833 19.166 26.0833 23.9993 26.0833C28.8327 26.0833 31.916 24.5833 33.9993 23.0833C32.166 25.5 29.8327 26.75 27.666 27.4167L28.8327 28.9167C28.8327 28.9167 34.8327 28.9167 38.8327 24.0833C38.166 13.5833 34.666 8.33333 33.3327 8.33333ZM16.666 21.6667C15.3327 21.6667 14.166 20.3333 14.166 18.75C14.166 17.1667 15.3327 15.8333 16.666 15.8333C17.9993 15.8333 19.166 17.1667 19.166 18.75C19.166 20.3333 17.9993 21.6667 16.666 21.6667ZM26.666 21.6667C25.3327 21.6667 24.166 20.3333 24.166 18.75C24.166 17.1667 25.3327 15.8333 26.666 15.8333C27.9993 15.8333 29.166 17.1667 29.166 18.75C29.166 20.3333 27.9993 21.6667 26.666 21.6667Z" fill="#7299ee"/>
                  </svg>
                </span>
                <div className="absolute inset-0 bg-pink-500/20 rounded-full blur-md z-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
              </div>
              <div className="text-white text-sm sm:text-base md:text-lg font-bold mb-1">Join Discord</div>
              <div className="text-pink-400 text-xs sm:text-sm font-medium">+50 Points</div>
              <div className="mt-2 text-xs text-gray-400">Verify & Participate</div>
            </Tilt>
            
            <Tilt options={{ max: 15, scale: 1.05 }} className="bg-white/10 backdrop-blur-md rounded-xl border border-white/20 p-4 sm:p-5 md:p-6 group cursor-pointer hover:border-amber-500/50 transition-all duration-300">
              <div className="text-3xl sm:text-4xl md:text-5xl mb-2 sm:mb-3 md:mb-4 group-hover:scale-110 transition-transform duration-300 relative">
                <span className="relative z-10">
                  <svg width="40" height="40" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M26.6667 18.3333C29.4281 18.3333 31.6667 16.0947 31.6667 13.3333C31.6667 10.5719 29.4281 8.33333 26.6667 8.33333C23.9053 8.33333 21.6667 10.5719 21.6667 13.3333C21.6667 16.0947 23.9053 18.3333 26.6667 18.3333Z" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    <path d="M13.3333 21.6667C16.0947 21.6667 18.3333 19.428 18.3333 16.6667C18.3333 13.9053 16.0947 11.6667 13.3333 11.6667C10.572 11.6667 8.33333 13.9053 8.33333 16.6667C8.33333 19.428 10.572 21.6667 13.3333 21.6667Z" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    <path d="M21.6667 31.6667V28.3333C21.6667 26.4924 20.9643 24.7277 19.7141 23.4775C18.4638 22.2272 16.6992 21.5248 14.8583 21.5248H11.8083C9.96742 21.5248 8.20276 22.2272 6.95251 23.4775C5.70226 24.7277 4.99984 26.4924 4.99984 28.3333V31.6667" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    <path d="M35 31.6667V28.3333C34.9994 26.8029 34.4719 25.3208 33.5011 24.1382C32.5304 22.9555 31.1778 22.1439 29.6667 21.8333" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </span>
                <div className="absolute inset-0 bg-amber-500/20 rounded-full blur-md z-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
              </div>
              <div className="text-white text-sm sm:text-base md:text-lg font-bold mb-1">Refer Friends</div>
              <div className="text-amber-400 text-xs sm:text-sm font-medium">+100 Points/Referral</div>
              <div className="mt-2 text-xs text-gray-400">Unlimited referrals</div>
            </Tilt>
          </div>
        </div>
        
        {/* Social Media Links and Footer */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="mt-12 sm:mt-16 md:mt-20 pb-8 text-center"
        >
          <div className="flex justify-center items-center gap-6 mb-6">
            {/* Twitter/X Icon */}
            <a 
              href="https://twitter.com/intent/follow?screen_name=xito_protocol" 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-white hover:text-cyan-400 transition-colors duration-300"
            >
              <div className="w-8 h-8 sm:w-10 sm:h-10">
                <svg width="100%" height="100%" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                </svg>
              </div>
            </a>
            
            
            {/* Telegram Icon */}
            <a 
              href="https://t.me/xito_protocol" 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-white hover:text-[#0088cc] transition-colors duration-300"
            >
              <div className="w-8 h-8 sm:w-10 sm:h-10">
                <svg width="100%" height="100%" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                  <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.96 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.244-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/>
                </svg>
              </div>
            </a>
          </div>
          
          {/* Quick Links */}
          <div className="flex flex-wrap justify-center gap-8 mb-8">
            <button 
              onClick={() => navigate('/about')}
              className="text-gray-300 hover:text-white transition-all duration-300 text-sm font-medium hover:scale-105"
            >
              About
            </button>
            <button 
              onClick={() => navigate('/how-it-works')}
              className="text-gray-300 hover:text-white transition-all duration-300 text-sm font-medium hover:scale-105"
            >
              How It Works
            </button>
            <button 
              onClick={() => navigate('/blog')}
              className="text-gray-300 hover:text-white transition-all duration-300 text-sm font-medium hover:scale-105"
            >
              Blog
            </button>
            <button 
              onClick={() => navigate('/faq')}
              className="text-gray-300 hover:text-white transition-all duration-300 text-sm font-medium hover:scale-105"
            >
              FAQ
            </button>
          </div>
          
          {/* Enhanced Footer */}
          <div className="text-center space-y-3">
            <div className="text-gray-300 text-sm font-medium">
              &copy; {new Date().getFullYear()} XITO Protocol. All rights reserved.
            </div>
            <div className="text-gray-500 text-xs">
              Powered by Solana •  Built with Innovation
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default WaitlistLanding;