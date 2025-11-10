import React, { useEffect, useState } from 'react';
import { Card, CardContent } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from './ui/dialog';
import { motion } from 'framer-motion';
import Navbar from './Navbar';
import { useApp } from '../contexts/AppContext';
import { safeConsole } from '../utils/console';
import { useNavigate } from 'react-router-dom';
import { useWallet } from '@solana/wallet-adapter-react';
import { launchpadAPI } from '../services/api';
import { useToast } from '../hooks/use-toast';
import { Home, Wallet, Bot, Rocket, Menu, X, Mail, CheckCircle } from 'lucide-react';

const Launchpad = () => {
  const { user, loading, initializing, sidebarExpanded, setSidebarExpanded } = useApp();
  const { connected } = useWallet();
  const navigate = useNavigate();
  const { toast } = useToast();
  
  // Email modal state
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [email, setEmail] = useState('');
  const [isSubscribing, setIsSubscribing] = useState(false);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [checkingSubscription, setCheckingSubscription] = useState(false);

  // Authentication guard - redirect if not authenticated
  useEffect(() => {
    if (!initializing && (!user || !connected)) {
      safeConsole.log('🔒 Launchpad: User not authenticated, redirecting to landing page');
      navigate('/', { replace: true });
    }
  }, [user, connected, initializing, navigate]);

  // Check subscription status when user is loaded
  useEffect(() => {
    if (user && connected && !checkingSubscription) {
      checkSubscriptionStatus();
    }
  }, [user, connected]);

  const checkSubscriptionStatus = async () => {
    try {
      setCheckingSubscription(true);
      const response = await launchpadAPI.getSubscriptionStatus();
      if (response.data.success) {
        setIsSubscribed(response.data.isSubscribed);
      }
    } catch (error) {
      safeConsole.error('Error checking subscription status:', error);
    } finally {
      setCheckingSubscription(false);
    }
  };

  const handleEmailSubmit = async (e) => {
    e.preventDefault();
    
    if (!email.trim()) {
      toast({
        title: "Email Required",
        description: "Please enter your email address.",
        variant: "destructive"
      });
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      toast({
        title: "Invalid Email",
        description: "Please enter a valid email address.",
        variant: "destructive"
      });
      return;
    }

    try {
      setIsSubscribing(true);
      const response = await launchpadAPI.subscribe(email);
      
      if (response.data.success) {
        setIsSubscribed(true);
        setShowEmailModal(false);
        setEmail('');
        toast({
          title: "Successfully Subscribed! \ud83d\ude80",
          description: "You'll be notified when the launchpad goes live.",
          duration: 5000
        });
      }
    } catch (error) {
      const errorMessage = error.response?.data?.error || 'Failed to subscribe. Please try again.';
      toast({
        title: "Subscription Failed",
        description: errorMessage,
        variant: "destructive"
      });
    } finally {
      setIsSubscribing(false);
    }
  };

  // Show loading while user data is being fetched
  if (initializing || loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white relative overflow-hidden">
      {/* Navigation - Full width */}
      <div className="relative z-[9999] w-full px-0 py-0">
        <Navbar />
      </div>
      
      {/* Background Effects */}
      <div className="absolute inset-0 bg-gradient-to-br from-purple-900/20 via-transparent to-cyan-900/20 pointer-events-none"></div>
      <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-purple-500/10 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-1/4 right-1/4 w-64 h-64 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none"></div>

      {/* Main Layout */}
      <div className="flex relative z-10 mt-28 sm:mt-32">
        {/* Desktop Sidebar */}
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
                {!sidebarExpanded && (
                  <div className="absolute left-full ml-2 px-2 py-1 bg-black text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none whitespace-nowrap z-50">
                    Games
                  </div>
                )}
              </Button>              

              {/* Launchpad Button - Current page (highlighted) */
              }
              <Button
                variant="ghost"
                className="w-full justify-center text-white bg-gradient-to-r from-purple-600/20 to-cyan-600/20 hover:from-purple-600/30 hover:to-cyan-600/30 h-10 sm:h-12 px-0 group relative"
                title="Launchpad"
              >
                <div className="flex items-center space-x-3">
                  <Rocket className="h-4 w-4 sm:h-5 sm:w-5 text-purple-400" />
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
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center mb-8"
          >
            <div className="flex flex-col sm:flex-row items-center justify-center mb-4 gap-2 sm:gap-0">
              <h1 className="text-2xl xs:text-3xl sm:text-4xl md:text-5xl font-black bg-gradient-to-r from-purple-400 via-pink-400 to-cyan-400 bg-clip-text text-transparent text-center sm:text-left">
                XITO LAUNCHPAD
              </h1>
            </div>
          </motion.div>

          {/* Coming Soon Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="flex items-center justify-center min-h-[400px] sm:min-h-[500px] px-4 py-6 sm:py-8 pb-20 sm:pb-8"
          >
            <Card className="max-w-lg w-full mx-auto bg-gradient-to-br from-gray-800/90 to-gray-900/90 border border-gray-700/50 backdrop-blur-xl shadow-2xl">
              <CardContent className="p-6 sm:p-8 md:p-10 text-center">
                {/* Title */}
                <h2 className="text-2xl sm:text-3xl font-bold text-white mb-4">
                  Coming Soon
                </h2>

                {/* Features Preview */}
                <div className="text-left mb-8 space-y-3">
                  <div className="flex items-start space-x-3">
                    <div className="w-2 h-2 bg-purple-400 rounded-full mt-2 flex-shrink-0"></div>
                    <span className="text-gray-300 text-sm"><strong>Fair Token Launch</strong> - Launch your meme coin with zero upfront costs</span>
                  </div>
                  <div className="flex items-start space-x-3">
                    <div className="w-2 h-2 bg-cyan-400 rounded-full mt-2 flex-shrink-0"></div>
                    <span className="text-gray-300 text-sm"><strong>Early Investment</strong> - Discover and invest in tokens before they pump</span>
                  </div>
                  <div className="flex items-start space-x-3">
                    <div className="w-2 h-2 bg-pink-400 rounded-full mt-2 flex-shrink-0"></div>
                    <span className="text-gray-300 text-sm"><strong>XITOFIED Benefits</strong> - Premium features and exclusive launches</span>
                  </div>
                </div>

                {/* Notify Button */}
                <Button
                  onClick={() => setShowEmailModal(true)}
                  className={`w-full font-semibold py-3 px-6 rounded-lg transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-105 ${
                    isSubscribed 
                      ? 'bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600' 
                      : 'bg-gradient-to-r from-purple-500 to-cyan-500 hover:from-purple-600 hover:to-cyan-600'
                  } text-white`}
                  disabled={isSubscribed || checkingSubscription}
                >
                  {isSubscribed ? (
                    <>
                      <CheckCircle className="w-5 h-5 mr-2" />
                      Subscribed
                    </>
                  ) : (
                    <>
                      <Rocket className="w-5 h-5 mr-2" />
                      Get Notified
                    </>
                  )}
                </Button>

                {/* Footer */}
                <p className="text-xs text-gray-500 mt-6">
                  The next generation of meme coin launches is coming to XITO PROTOCOL.
                </p>
              </CardContent>
            </Card>
          </motion.div>
          </div>
        </div>
      </div>

      {/* Mobile Navigation Bar - Dashboard order */}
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

          {/* Launchpad Button - current (highlighted) */}
          <div className="flex-1 h-full flex items-center justify-center bg-gradient-to-r from-purple-600/20 to-cyan-600/20">
            <Button
              variant="ghost"
              className="flex flex-col items-center text-white h-full px-2 w-full rounded-none"
            >
              <Rocket className="h-4 w-4 mb-1 text-purple-400" />
              <span className="text-xs">Launchpad</span>
            </Button>
          </div>
        </nav>
      </div>

      {/* Email Subscription Modal */}
      <Dialog open={showEmailModal} onOpenChange={setShowEmailModal}>
        <DialogContent className="bg-gradient-to-br from-gray-800/95 to-gray-900/95 border border-gray-700/50 backdrop-blur-xl text-white max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-white flex items-center">
              <Mail className="w-5 h-5 mr-2 text-purple-400" />
              Get Launch Notifications
            </DialogTitle>
            <DialogDescription className="text-gray-300">
              Be the first to know when XITO Launchpad goes live! Enter your email to get notified about the launch and exclusive early access opportunities.
            </DialogDescription>
          </DialogHeader>
          
          <form onSubmit={handleEmailSubmit} className="space-y-4 mt-4">
            <div>
              <Input
                type="email"
                placeholder="Enter your email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="bg-white/10 border-white/20 text-white placeholder:text-gray-400 focus:border-purple-400"
                disabled={isSubscribing}
                autoFocus
              />
            </div>
            
            <div className="flex space-x-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowEmailModal(false)}
                className="flex-1 border-white/20 text-white hover:bg-white/10"
                disabled={isSubscribing}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="flex-1 bg-gradient-to-r from-purple-500 to-cyan-500 hover:from-purple-600 hover:to-cyan-600 text-white"
                disabled={isSubscribing || !email.trim()}
              >
                {isSubscribing ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Subscribing...
                  </>
                ) : (
                  <>
                    <Rocket className="w-4 h-4 mr-2" />
                    Subscribe
                  </>
                )}
              </Button>
            </div>
          </form>
          
          <p className="text-xs text-gray-500 mt-4 text-center">
            Your email will only be used for launch notifications. We respect your privacy.
          </p>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Launchpad;
