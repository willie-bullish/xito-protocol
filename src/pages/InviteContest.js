import React, { useState, useEffect } from 'react';
import { Card } from '../components/ui/card';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { Trophy, Users, Star, Gift, Crown, Medal, Award, Target, CheckCircle, Info } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { usersAPI } from '../services/api';

const InviteContest = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useApp();
  const [leaderboard, setLeaderboard] = useState([]);
  const [userStats, setUserStats] = useState(null);
  const [contestInfo, setContestInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const entriesPerPage = 20;
  const [showRewardBreakdown, setShowRewardBreakdown] = useState(null);

  // Scroll to top when component mounts
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  // Load leaderboard data
  useEffect(() => {
    loadLeaderboard();
  }, []);

  const loadLeaderboard = async (page = 1) => {
    try {
      setLoading(true);
      const response = await usersAPI.getContestLeaderboard();
      const allLeaderboard = response.data.leaderboard || [];
      
      // Calculate pagination
      const totalEntries = allLeaderboard.length;
      const totalPages = Math.ceil(totalEntries / entriesPerPage);
      setTotalPages(totalPages);
      
      // Get current page entries
      const startIndex = (page - 1) * entriesPerPage;
      const endIndex = startIndex + entriesPerPage;
      const currentPageEntries = allLeaderboard.slice(startIndex, endIndex);
      
      // Update ranks for current page
      const paginatedLeaderboard = currentPageEntries.map((entry, index) => ({
        ...entry,
        rank: startIndex + index + 1
      }));
      
      setLeaderboard(paginatedLeaderboard);
      if (response.data.userStats) {
        setUserStats(response.data.userStats);
      }
      if (response.data.contestInfo) {
        setContestInfo(response.data.contestInfo);
      }
    } catch (error) {
      console.error('Failed to load leaderboard:', error);
      setError('Failed to load leaderboard data');
    } finally {
      setLoading(false);
    }
  };

  const formatNumber = (num) => {
    if (num >= 1000000000) return (num / 1000000000).toFixed(1) + 'B';
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toString();
  };


  // Calculate reward breakdown for a user
  const calculateRewardBreakdown = (user, contestInfo) => {
    const PRIZE_POOL = 50000;
    const PREMIUM_PERCENTAGE = 0.65;
    const VERIFIED_PERCENTAGE = 0.35;
    
    const premiumReferrals = user.premiumReferrals || 0;
    const verifiedReferrals = user.verifiedReferrals || 0;
    const totalPremiumReferrals = contestInfo?.totalPremiumReferrals || 0;
    const totalVerifiedReferrals = contestInfo?.totalVerifiedReferrals || 0;
    
    let premiumReward = 0;
    let verifiedReward = 0;
    
    if (totalPremiumReferrals > 0) {
      premiumReward = (PREMIUM_PERCENTAGE * PRIZE_POOL * premiumReferrals) / totalPremiumReferrals;
    }
    
    if (totalVerifiedReferrals > 0) {
      verifiedReward = (VERIFIED_PERCENTAGE * PRIZE_POOL * verifiedReferrals) / totalVerifiedReferrals;
    }
    
    return {
      premiumReward: Math.round(premiumReward * 100) / 100,
      verifiedReward: Math.round(verifiedReward * 100) / 100,
      totalReward: Math.round((premiumReward + verifiedReward) * 100) / 100
    };
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const getRankIcon = (rank) => {
    if (rank === 1) {
      return (
        <div className="flex items-center justify-center w-full h-6">
          <div className="text-xl sm:text-2xl">🥇</div>
        </div>
      );
    }
    if (rank === 2) {
      return (
        <div className="flex items-center justify-center w-full h-6">
          <div className="text-xl sm:text-2xl">🥈</div>
        </div>
      );
    }
    if (rank === 3) {
      return (
        <div className="flex items-center justify-center w-full h-6">
          <div className="text-xl sm:text-2xl">🥉</div>
        </div>
      );
    }
    return <span className="text-xs sm:text-sm font-bold text-gray-400">#{rank}</span>;
  };

  // Special function for large rank numbers (user's dedicated display)
  const getLargeRankDisplay = (rank) => {
    if (rank === 1) {
      return (
        <div className="flex items-center justify-center w-full h-8">
          <div className="text-2xl sm:text-3xl">🥇</div>
        </div>
      );
    }
    if (rank === 2) {
      return (
        <div className="flex items-center justify-center w-full h-8">
          <div className="text-2xl sm:text-3xl">🥈</div>
        </div>
      );
    }
    if (rank === 3) {
      return (
        <div className="flex items-center justify-center w-full h-8">
          <div className="text-2xl sm:text-3xl">🥉</div>
        </div>
      );
    }
    
    // For large numbers, use compact formatting with tooltips
    if (rank >= 1000000) {
      return (
        <span 
          className="text-xs font-bold text-gray-400 cursor-help" 
          title={`Exact rank: #${rank.toLocaleString()}`}
        >
          #{Math.floor(rank / 1000000)}M+
        </span>
      );
    }
    if (rank >= 1000) {
      return (
        <span 
          className="text-xs font-bold text-gray-400 cursor-help" 
          title={`Exact rank: #${rank.toLocaleString()}`}
        >
          #{Math.floor(rank / 1000)}K+
        </span>
      );
    }
    if (rank >= 100) {
      return <span className="text-xs font-bold text-gray-400">#{rank}</span>;
    }
    
    return <span className="text-sm font-bold text-gray-400">#{rank}</span>;
  };

  const getRankColor = (rank) => {
    if (rank === 1) return 'from-yellow-400/20 to-yellow-600/20 border-yellow-400/30';
    if (rank === 2) return 'from-gray-300/20 to-gray-500/20 border-gray-300/30';
    if (rank === 3) return 'from-amber-400/20 to-amber-600/20 border-amber-400/30';
    if (rank <= 10) return 'from-purple-400/20 to-purple-600/20 border-purple-400/30';
    return 'from-gray-600/20 to-gray-800/20 border-gray-600/30';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-black relative overflow-hidden">
        <div className="relative z-[9999] w-full px-0 py-0">
          <Navbar />
        </div>
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-white text-xl">Loading leaderboard...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black relative overflow-hidden">
      {/* Navigation */}
      <div className="relative z-[9999] w-full px-0 py-0">
        <Navbar />
      </div>

      {/* Main content */}
      <div className="relative z-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-8 mt-28 sm:mt-32">
        {/* Hero Section */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="text-center mb-12"
        >
          <h1 className="text-2xl xs:text-3xl sm:text-4xl md:text-5xl font-black bg-gradient-to-r from-purple-400 via-pink-400 to-cyan-400 bg-clip-text text-transparent text-center">
            INVITE CONTEST
          </h1>
          <p className="text-xl text-gray-300 max-w-4xl mx-auto leading-relaxed mt-4">
            Join and earn your share of the <span className="text-green-400 font-bold">50,000 USDC</span> prize pool!
          </p>
          {!isAuthenticated && (
            <div className="mt-8">
              <button
                onClick={() => navigate('/')}
                className="bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-700 hover:to-cyan-700 text-white font-bold px-8 py-4 rounded-lg transition-all duration-300 text-lg"
              >
                Join Now
              </button>
            </div>
          )}
        </motion.div>

        {/* Prize Pool Info */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="mb-12"
        >
          <Card className="bg-gradient-to-r from-green-600/20 to-emerald-600/20 backdrop-blur-lg border-green-400/30 p-8">
            <div className="text-center">
              <div className="flex items-center justify-center mb-4">
                <h2 className="text-3xl font-bold text-white">50,000 USDC Total Prize Pool</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
                <div className="bg-white/10 rounded-lg p-4">
                  <div className="flex items-center justify-center mb-2">
                    <div className="relative group mr-2">
                      <div className="bg-white border-2 border-emerald-500 rounded-full w-8 h-8 flex flex-col items-center justify-center shadow-lg">
                        <div className="bg-emerald-500 rounded-full w-2.5 h-2.5 flex items-center justify-center mb-0.5">
                          <CheckCircle className="w-1.5 h-1.5 text-white" />
                        </div>
                        <div className="text-[4px] font-bold text-emerald-600 leading-tight">XITOFIED</div>
                      </div>
                      <div className="absolute inset-0 rounded-full border border-emerald-200 animate-pulse opacity-60"></div>
                    </div>
                    <span className="text-lg font-bold text-white">XITOFIED Referrals</span>
                  </div>
                  <div className="text-2xl font-bold text-yellow-400">65%</div>
                  <div className="text-green-400 font-bold">32,500 USDC</div>
                </div>
                <div className="bg-white/10 rounded-lg p-4">
                  <div className="flex items-center justify-center mb-2">
                    <span className="text-lg font-bold text-white">Verified Referrals</span>
                  </div>
                  <div className="text-2xl font-bold text-blue-400">35%</div>
                  <div className="text-green-400 font-bold">17,500 USDC</div>
                </div>
              </div>
            </div>
          </Card>
        </motion.div>



        {/* Leaderboard */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.4 }}
          className="mb-12"
        >
          <div className="flex items-center justify-center mb-8">
            <Trophy className="w-8 h-8 text-yellow-400 mr-3" />
            <h2 className="text-3xl font-bold text-white">Contest Leaderboard</h2>
          </div>

          {error ? (
            <Card className="bg-red-600/20 backdrop-blur-lg border-red-400/30 p-8 text-center">
              <div className="text-red-400 text-lg">{error}</div>
            </Card>
          ) : (
            <div className="space-y-3">
              {/* Header Row */}
              <Card className="bg-gradient-to-r from-purple-600/20 to-cyan-600/20 backdrop-blur-lg border-purple-400/30 p-2 sm:p-4">
                <div className="flex items-center justify-between text-xs sm:text-sm font-bold text-gray-300">
                  <div className="flex items-center justify-between flex-1">
                    <div className="flex items-center">
                      <div className="w-6 sm:w-8 text-center"></div>
                      <div className="w-16 sm:w-24 min-w-0">Username</div>
                    </div>
                    <div className="flex items-center mr-2 sm:mr-4">
                      <div className="w-10 sm:w-16 text-center">Total</div>
                      <div className="w-10 sm:w-16 text-center ml-2 sm:ml-8">Verified</div>
                      <div className="w-10 sm:w-16 text-center ml-2 sm:ml-8">Premium</div>
                    </div>
                  </div>
                  <div className="w-20 sm:w-32 text-right">Reward</div>
                </div>
              </Card>

              {/* User's Row (if authenticated) - Special highlight */}
              {isAuthenticated && userStats && (
                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.5 }}
                >
                  <Card className="bg-gradient-to-r from-green-600/30 to-emerald-600/30 backdrop-blur-lg border-green-400/50 p-2 sm:p-4 border-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center justify-between flex-1">
                        <div className="flex items-center">
                          <div className="w-12 sm:w-16 text-center flex-shrink-0">
                            {getLargeRankDisplay(userStats.rank)}
                          </div>
                          <div className="w-16 sm:w-24 min-w-0 ml-1">
                            <div className="text-xs sm:text-lg font-bold text-white truncate">
                              {user?.username || 'Anonymous'}.xito
                            </div>
                            <div className="text-xs text-green-300">You</div>
                          </div>
                        </div>
                        <div className="flex items-center mr-2 sm:mr-4">
                          <div className="w-10 sm:w-16 text-center">
                            <div className="text-xs sm:text-lg font-bold text-white">{userStats.totalReferrals}</div>
                          </div>
                          <div className="w-10 sm:w-16 text-center ml-2 sm:ml-8">
                            <div className="text-xs sm:text-lg font-bold text-blue-400">{userStats.verifiedReferrals}</div>
                          </div>
                          <div className="w-10 sm:w-16 text-center ml-2 sm:ml-8">
                            <div className="text-xs sm:text-lg font-bold text-yellow-400">{userStats.premiumReferrals}</div>
                          </div>
                        </div>
                      </div>
                      <div className="w-20 sm:w-32 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <div className="text-xs sm:text-lg font-bold text-green-400">
                            {userStats.estimatedReward >= 1000 ? 
                              `${formatNumber(userStats.estimatedReward)} USDC` : 
                              `${userStats.estimatedReward} USDC`
                            }
                          </div>
                          <button
                            onClick={() => setShowRewardBreakdown(userStats)}
                            className="text-green-400 hover:text-green-300 transition-colors"
                            title="View reward breakdown"
                          >
                            <Info className="w-3 h-3 sm:w-4 sm:h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </Card>
                </motion.div>
              )}
              
              {leaderboard.map((entry, index) => (
                <motion.div
                  key={entry.userId || index}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.5, delay: index * 0.05 }}
                >
                  <Card className={`bg-gradient-to-r ${getRankColor(entry.rank)} backdrop-blur-lg border p-2 sm:p-4`}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center justify-between flex-1">
                        <div className="flex items-center">
                          <div className="w-10 sm:w-14 text-center flex-shrink-0">
                            {getRankIcon(entry.rank)}
                          </div>
                          <div className="w-16 sm:w-24 min-w-0 ml-1">
                            <div className="text-xs sm:text-lg font-bold text-white truncate">
                              {entry.username || 'Anonymous'}.xito
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center mr-2 sm:mr-4">
                          <div className="w-10 sm:w-16 text-center">
                            <div className="text-xs sm:text-lg font-bold text-white">{entry.totalReferrals}</div>
                          </div>
                          <div className="w-10 sm:w-16 text-center ml-2 sm:ml-8">
                            <div className="text-xs sm:text-lg font-bold text-blue-400">{entry.verifiedReferrals}</div>
                          </div>
                          <div className="w-10 sm:w-16 text-center ml-2 sm:ml-8">
                            <div className="text-xs sm:text-lg font-bold text-yellow-400">{entry.premiumReferrals}</div>
                          </div>
                        </div>
                      </div>
                      <div className="w-20 sm:w-32 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <div className="text-xs sm:text-lg font-bold text-green-400">
                            {entry.estimatedReward >= 1000 ? 
                              `${formatNumber(entry.estimatedReward)} USDC` : 
                              `${entry.estimatedReward} USDC`
                            }
                          </div>
                          <button
                            onClick={() => setShowRewardBreakdown(entry)}
                            className="text-green-400 hover:text-green-300 transition-colors"
                            title="View reward breakdown"
                          >
                            <Info className="w-3 h-3 sm:w-4 sm:h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </Card>
                </motion.div>
              ))}
            </div>
          )}

          {/* Pagination Controls */}
          {!error && totalPages > 1 && (
            <div className="flex items-center justify-center mt-8 space-x-2">
              <button
                onClick={() => {
                  setCurrentPage(prev => Math.max(1, prev - 1));
                  loadLeaderboard(Math.max(1, currentPage - 1));
                }}
                disabled={currentPage === 1}
                className="px-4 py-2 bg-white/10 hover:bg-white/20 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg transition-all duration-300"
              >
                Previous
              </button>
              
              <div className="flex items-center space-x-2">
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let pageNum;
                  if (totalPages <= 5) {
                    pageNum = i + 1;
                  } else if (currentPage <= 3) {
                    pageNum = i + 1;
                  } else if (currentPage >= totalPages - 2) {
                    pageNum = totalPages - 4 + i;
                  } else {
                    pageNum = currentPage - 2 + i;
                  }
                  
                  return (
                    <button
                      key={pageNum}
                      onClick={() => {
                        setCurrentPage(pageNum);
                        loadLeaderboard(pageNum);
                      }}
                      className={`px-3 py-2 rounded-lg transition-all duration-300 ${
                        currentPage === pageNum
                          ? 'bg-purple-600 text-white'
                          : 'bg-white/10 hover:bg-white/20 text-white'
                      }`}
                    >
                      {pageNum}
                    </button>
                  );
                })}
              </div>
              
              <button
                onClick={() => {
                  setCurrentPage(prev => Math.min(totalPages, prev + 1));
                  loadLeaderboard(Math.min(totalPages, currentPage + 1));
                }}
                disabled={currentPage === totalPages}
                className="px-4 py-2 bg-white/10 hover:bg-white/20 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg transition-all duration-300"
              >
                Next
              </button>
            </div>
          )}

          {/* Page Info */}
          {!error && totalPages > 1 && (
            <div className="text-center mt-4 text-gray-400 text-sm">
              Page {currentPage} of {totalPages} • Showing {((currentPage - 1) * entriesPerPage) + 1}-{Math.min(currentPage * entriesPerPage, leaderboard.length + (currentPage - 1) * entriesPerPage)} of {leaderboard.length + (currentPage - 1) * entriesPerPage} entries
            </div>
          )}
        </motion.div>

        {/* Rules Section */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.5 }}
          className="mb-12"
        >
          <Card className="bg-white/10 backdrop-blur-lg border-white/20 p-8">
            <h3 className="text-2xl font-bold text-white mb-6 text-center">Contest Rules</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div>
                <h4 className="text-lg font-bold text-purple-400 mb-3">Reward Distribution</h4>
                <ul className="space-y-2 text-gray-300">
                  <li>• 65% of prize pool for premium referrals</li>
                  <li>• 35% of prize pool for verified referrals</li>
                  <li>• Rewards calculated based on your share of total referrals</li>
                </ul>
              </div>
              <div>
                <h4 className="text-lg font-bold text-cyan-400 mb-3">How to Participate</h4>
                <ul className="space-y-2 text-gray-300">
                  <li>• Join the contest and share your referral code with friends</li>
                  <li>• Earn points when friends join and verify</li>
                  <li>• XITOFIED referrals (XITO ID holders) earn more rewards</li>
                </ul>
              </div>
            </div>
          </Card>
        </motion.div>

        {/* Social Media Links and Footer */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.6 }}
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

      {/* Reward Breakdown Popup */}
      {showRewardBreakdown && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[10001] p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="bg-gradient-to-br from-slate-800 to-slate-900 border border-white/20 rounded-xl p-6 max-w-md w-full"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-white">Reward Breakdown</h3>
              <button
                onClick={() => setShowRewardBreakdown(null)}
                className="text-gray-400 hover:text-white transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <div className="space-y-4">
              <div className="bg-white/5 rounded-lg p-4">
                <div className="text-sm text-gray-300 mb-2">Username</div>
                <div className="text-lg font-semibold text-white">
                  {showRewardBreakdown.username || 'Anonymous'}.xito
                </div>
              </div>
              
              <div className="space-y-3">
                <div className="flex justify-between items-center py-2 border-b border-white/10">
                  <div className="text-sm text-gray-300">Premium Referrals (65%)</div>
                  <div className="text-sm font-semibold text-yellow-400">
                    {showRewardBreakdown.premiumReferrals || 0}
                  </div>
                </div>
                
                <div className="flex justify-between items-center py-2 border-b border-white/10">
                  <div className="text-sm text-gray-300">Verified Referrals (35%)</div>
                  <div className="text-sm font-semibold text-blue-400">
                    {showRewardBreakdown.verifiedReferrals || 0}
                  </div>
                </div>
                
                <div className="bg-white/5 rounded-lg p-4">
                  {(() => {
                    const breakdown = calculateRewardBreakdown(showRewardBreakdown, contestInfo);
                    return (
                      <div className="space-y-2">
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-gray-300">Premium Reward:</span>
                          <span className="text-sm font-semibold text-yellow-400">
                            {breakdown.premiumReward} USDC
                          </span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-gray-300">Verified Reward:</span>
                          <span className="text-sm font-semibold text-blue-400">
                            {breakdown.verifiedReward} USDC
                          </span>
                        </div>
                        <div className="border-t border-white/20 pt-2">
                          <div className="flex justify-between items-center">
                            <span className="text-lg font-bold text-white">Total Reward:</span>
                            <span className="text-lg font-bold text-green-400">
                              {breakdown.totalReward} USDC
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>
              
              <div className="text-xs text-gray-400 text-center">
                Formula: totalReward = premiumReward + verifiedReward
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
};

export default InviteContest;