import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../contexts/AppContext';
import { useToast } from '../hooks/use-toast';
import Navbar from './Navbar';
import { motion } from 'framer-motion';
import { Gamepad2, Trophy, Star, Zap, Target, Puzzle, Home, Wallet, Bot, Rocket } from 'lucide-react';

const Games = () => {
  const { user, loading, initializing, sidebarExpanded, setSidebarExpanded } = useApp();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [games, setGames] = useState([
    {
      id: 'tetris',
      name: 'Tetris',
      description: 'Block-stacking puzzle game!',
      icon: <Puzzle className="w-8 h-8" />,
      difficulty: 'Medium',
      maxScore: 60,
      pointsMultiplier: 2,
      color: 'from-blue-500 to-cyan-500',
      bgColor: 'bg-blue-500/10',
      borderColor: 'border-blue-500/30'
    },
    {
      id: 'sudoku',
      name: 'Sudoku',
      description: 'Fill the grid with numbers!',
      icon: <Target className="w-8 h-8" />,
      difficulty: 'Hard',
      maxScore: 60,
      pointsMultiplier: 5,
      color: 'from-green-500 to-emerald-500',
      bgColor: 'bg-green-500/10',
      borderColor: 'border-green-500/30'
    },
    {
      id: 'solitaire',
      name: 'Solitaire',
      description: 'Arrange cards in ascending order.',
      icon: <Star className="w-8 h-8" />,
      difficulty: 'Easy',
      maxScore: 250,
      pointsMultiplier: 1,
      color: 'from-purple-500 to-pink-500',
      bgColor: 'bg-purple-500/10',
      borderColor: 'border-purple-500/30'
    },
    {
      id: 'ufo1974',
      name: 'UFO 2097',
      description: 'Destroy enemy ships and survive!',
      icon: <Zap className="w-8 h-8" />,
      difficulty: 'Hard',
      maxScore: 100,
      pointsMultiplier: 5,
      color: 'from-red-500 to-orange-500',
      bgColor: 'bg-red-500/10',
      borderColor: 'border-red-500/30'
    }
  ]);

  // Authentication guard - redirect if not authenticated
  useEffect(() => {
    if (!initializing && (!user || !user.id)) {
      navigate('/', { replace: true });
    }
  }, [user, initializing, navigate]);

  const handleGameSelect = (gameId) => {
    navigate(`/games/${gameId}`);
  };



  if (loading || initializing) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-t-2 border-white mx-auto mb-4"></div>
          <div className="text-white text-xl">Loading games...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white relative overflow-hidden">
      {/* Navigation - Full width */}
      <div className="relative z-[9999] w-full px-0 py-0">
        <Navbar />
      </div>
      
      {/* Professional Background Effects */}
      <div className="absolute inset-0 bg-gradient-to-br from-gray-900/50 via-black to-gray-900/50 pointer-events-none"></div>
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-500/5 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-500/5 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-gradient-radial from-white/2 via-transparent to-transparent rounded-full pointer-events-none"></div>

      {/* Main Layout */}
      <div className="flex relative z-10 mt-28 sm:mt-32">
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

            {/* Games Button - Current page (highlighted) */}
            <Button
              variant="ghost"
              className="w-full justify-center text-white bg-gradient-to-r from-purple-600/20 to-cyan-600/20 hover:from-purple-600/30 hover:to-cyan-600/30 h-10 sm:h-12 px-0 group relative"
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
            {/* Professional Header */}
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="text-center mb-6 sm:mb-12"
            >
              <div className="flex items-center justify-center mb-4 sm:mb-6">
                <div className="p-3 sm:p-4 rounded-xl sm:rounded-2xl bg-gradient-to-r from-blue-600/20 to-purple-600/20 border border-white/10 backdrop-blur-sm">
                  <Gamepad2 className="w-10 h-10 sm:w-16 sm:h-16 text-blue-400" />
                </div>
                <div className="ml-4 sm:ml-6 text-left">
                  <h1 className="text-3xl sm:text-5xl md:text-6xl font-bold bg-gradient-to-r from-purple-400 via-pink-400 to-cyan-400 bg-clip-text text-transparent">
                    XITO GAMES
                  </h1>
                </div>
              </div>
            </motion.div>

            {/* Professional Games Grid */}
            <div className="grid grid-cols-2 gap-4 sm:gap-6 md:gap-8 max-w-6xl mx-auto">
              {games.map((game, index) => (
                <motion.div
                  key={game.id}
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: index * 0.1 }}
                >
                  <Card 
                    className="group relative overflow-hidden bg-black/40 border border-gray-800/50 hover:border-gray-600/70 transition-all duration-500 cursor-pointer backdrop-blur-sm"
                    onClick={() => handleGameSelect(game.id)}
                  >
                    {/* Card Background Gradient */}
                    <div className={`absolute inset-0 bg-gradient-to-br ${game.color} opacity-5 group-hover:opacity-10 transition-opacity duration-500`}></div>
                    
                    <CardHeader className="relative z-10 pb-4 sm:pb-6">
                      <div className="flex items-center justify-center mb-3 sm:mb-4">
                        <div className={`p-2 sm:p-3 md:p-4 rounded-xl sm:rounded-2xl bg-gradient-to-r ${game.color} shadow-lg`}>
                          <div className="w-6 h-6 sm:w-7 sm:h-7 md:w-8 md:h-8">
                            {React.cloneElement(game.icon, { className: "w-full h-full" })}
                          </div>
                        </div>
                      </div>
                      
                      <CardTitle className="text-lg sm:text-xl md:text-2xl font-bold text-white mb-2 group-hover:text-blue-300 transition-colors duration-300">
                        {game.name}
                      </CardTitle>
                      
                      <div className="min-h-12 sm:min-h-16 flex items-center justify-center">
                        <p className="text-gray-300 leading-relaxed text-xs sm:text-sm text-center">
                          {game.description}
                        </p>
                      </div>
                    </CardHeader>
                    
                    <CardContent className="relative z-10 pt-0">
                      <div className="flex items-center justify-center mb-4 sm:mb-6 text-xs sm:text-sm">
                        <div className="flex items-center text-gray-400">
                          <Trophy className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2 text-yellow-500" />
                          <span className="hidden sm:inline">Max: {game.maxScore} $XITO</span>
                          <span className="sm:hidden">{game.maxScore} $XITO</span>
                        </div>
                      </div>
                      
                      <Button 
                        className={`w-full h-10 sm:h-12 bg-gradient-to-r ${game.color} hover:shadow-lg hover:shadow-${game.color.split('-')[1]}-500/25 transition-all duration-300 font-semibold text-white border-0 text-sm sm:text-base`}
                        onClick={() => handleGameSelect(game.id)}
                      >
                        <span className="mr-1 sm:mr-2">Launch</span>
                        <svg className="w-3 h-3 sm:w-4 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                        </svg>
                      </Button>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>

            {/* Extra bottom spacing for mobile navigation bar */}
            <div className="h-12 sm:h-0"></div>
          </div>
        </div>
      </div>

      {/* Mobile Navigation Bar - Only visible on mobile (Dashboard order) */}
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

          {/* Games Button - current page (highlighted) */}
          <div className="flex-1 h-full flex items-center justify-center bg-gradient-to-r from-purple-600/20 to-cyan-600/20 border-r border-white/10">
            <Button
              variant="ghost"
              className="flex flex-col items-center text-white h-full px-2 w-full rounded-none"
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

export default Games;
