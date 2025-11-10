import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Input } from './ui/input';
import { Tabs, TabsList, TabsTrigger, TabsContent } from './ui/tabs';
import { useApp } from '../contexts/AppContext';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../hooks/use-toast';
import Navbar from './Navbar';
import { motion } from 'framer-motion';
import { Tilt } from 'react-tilt';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import { useWallet } from '@solana/wallet-adapter-react';
import { usersAPI, tasksAPI } from '../services/api';
import { safeConsole } from '../utils/console';
import { handleUsernameInput, validateUsername, getUsernameErrorMessage, isUsernameValidForSubmission } from '../utils/usernameValidation';
import { Home, Wallet, Bot, Rocket, CheckCircle } from 'lucide-react';

const Dashboard = () => {
  const { 
    user, 
    tasks, 
    taskStatus, 
    socialConnections, 
    loading, 
    initializing,
    setUsername, 
    connectSocial, 
    verifySocial, 
    initiateTask, 
    verifyTask, 
    referrals,
    referralCount,
    verifiedReferralCount,
    premiumReferralCount,
    loadReferrals,
    sidebarExpanded,
    setSidebarExpanded,
    setUser,
    loadTasks,
    refreshSession
  } = useApp();
  const { connected, publicKey, disconnect } = useWallet();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [usernameInput, setUsernameInput] = useState('');
  const [showUsernameForm, setShowUsernameForm] = useState(false);
  const [usernameAvailability, setUsernameAvailability] = useState(null); // null, 'available', 'taken', 'checking'
  const [usernameCheckTimeout, setUsernameCheckTimeout] = useState(null);
  const [usernameValidation, setUsernameValidation] = useState({ success: true, error: null, code: 'VALID' });
  const [processingTasks, setProcessingTasks] = useState(new Set());
  const [dashboardInitializing, setDashboardInitializing] = useState(true); // Local dashboard initializing state
  const dashboardRef = useRef(null);

  // Authentication guard - redirect if not authenticated
  useEffect(() => {
    if (!initializing && (!user || !connected)) {
      safeConsole.log('🔒 Dashboard: User not authenticated, redirecting to landing page');
      navigate('/', { replace: true });
    }
  }, [user, connected, initializing, navigate]);

  // Function to copy referral link to clipboard
  // Helper functions to categorize tasks
  const isProjectTask = (task) => {
    return task.type === 'wallet_creation' || 
           task.type === 'sol_deposit' || 
           task.type === 'sol_deposit_1' || 
           task.type === 'sol_deposit_5' || 
           task.type === 'sol_deposit_10' ||
           task.type === 'profile' ||
           task.type === 'wallet';
  };

  const isSocialTask = (task) => {
    return task.type === 'social' || 
           task.type === 'social_connection' ||
           task.platform === 'twitter' || 
           task.platform === 'discord' || 
           task.platform === 'telegram';
  };

  const handleCopyReferralLink = async () => {
    try {
      const referralLink = `${window.location.origin}?ref=${user.referralCode}.xito`;
      
      // Try modern clipboard API first
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(referralLink);
      } else {
        // Fallback for older browsers or non-secure contexts
        const textArea = document.createElement('textarea');
        textArea.value = referralLink;
        textArea.style.position = 'fixed';
        textArea.style.left = '-999999px';
        textArea.style.top = '-999999px';
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        document.execCommand('copy');
        textArea.remove();
      }
      
      toast({
        title: "Referral Link Copied!",
        variant: 'success'
      });
    } catch (err) {
      safeConsole.error('Failed to copy referral link:', err);
      toast({
        title: "Copy Failed",
        variant: "destructive"
      });
    }
  };

  useEffect(() => {
    if (!initializing && !user) {
      navigate('/');
    }
  }, [user, initializing, navigate]);

  // Listen for wallet disconnection and redirect to registration
  useEffect(() => {
    if (!connected && user) {
      // Wallet disconnected but user is still logged in
      // Redirect to registration page
      window.location.href = '/';
    }
  }, [connected, user]);

  // Load referrals data when component mounts
  useEffect(() => {
    if (user && !initializing && !loading) {
      loadReferrals();
    }
  }, [user, initializing, loading, loadReferrals]);

  // Set dashboard as ready when user data and referrals are loaded
  useEffect(() => {
    if (user && !initializing && !loading && referrals !== undefined) {
      setDashboardInitializing(false);
    }
  }, [user, initializing, loading, referrals]);

  // Reset dashboard initializing when user changes
  useEffect(() => {
    if (user && !initializing) {
      setDashboardInitializing(false);
    }
  }, [user, initializing]);

  // Check wallet task completion periodically
  useEffect(() => {
    if (!user || loading || !tasks.length) return;

    const checkWalletTask = async () => {
      try {
        const walletTask = tasks.find(task => task.id === 'create_xito_wallet');
        if (walletTask && !walletTask.completed) {
          const response = await fetch('/api/wallet', {
            headers: {
              'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
          });
          
          if (response.ok) {
            const walletData = await response.json();
            if (walletData.success && walletData.wallet) {
              // User has a wallet, verify the task automatically
              const verifyResponse = await fetch('/api/tasks/verify-wallet-task', {
                method: 'POST',
                headers: {
                  'Authorization': `Bearer ${localStorage.getItem('token')}`,
                  'Content-Type': 'application/json'
                }
              });
              
              if (verifyResponse.ok) {
                const verifyData = await verifyResponse.json();
                if (verifyData.success && !verifyData.alreadyCompleted) {
                  // Task completed, refresh tasks and user data
                  await loadTasks();
                  const userResponse = await usersAPI.getProfile();
                  setUser(userResponse.data.user);
                  
                  toast({
                    title: "🎉 Wallet Task Completed!",
                    description: `You earned ${verifyData.pointsEarned} $XITO points!`,
                    variant: 'success'
                  });
                }
              }
            }
          }
        }
      } catch (error) {
        safeConsole.error('Error checking wallet task:', error);
      }
    };

    // Check immediately and then every 30 seconds
    checkWalletTask();
    const interval = setInterval(checkWalletTask, 30000);

    return () => clearInterval(interval);
  }, [user, loading, tasks, loadTasks, setUser]);



  useEffect(() => {
    if (user && !user.username) {
      setShowUsernameForm(true);
    }
  }, [user]);

  // Username validation and availability checking
  useEffect(() => {
    if (!usernameInput || usernameInput.length < 3) {
      setUsernameAvailability(null);
      setUsernameValidation({ success: true, error: null, code: 'VALID' });
      return;
    }
    
    // Validate username format first (admins can bypass restrictions)
    const validation = validateUsername(usernameInput, user?.isAdmin);
    setUsernameValidation(validation);
    
    // Only check availability if username is valid
    if (!validation.success) {
      setUsernameAvailability(null);
      return;
    }
    
    // Clear existing timeout
    if (usernameCheckTimeout) {
      clearTimeout(usernameCheckTimeout);
    }
    
    // Set checking state
    setUsernameAvailability('checking');
    
    // Debounce the check by 500ms
    const timeout = setTimeout(async () => {
      try {
        const response = await usersAPI.checkUsernameAvailability(usernameInput);
        setUsernameAvailability(response.data.available ? 'available' : 'taken');
      } catch (error) {
        safeConsole.error('Username availability check error:', error);
        setUsernameAvailability(null);
      }
    }, 500);
    
    setUsernameCheckTimeout(timeout);
    
    return () => {
      if (timeout) clearTimeout(timeout);
    };
  }, [usernameInput]);

  // 3D parallax effect - REMOVED to stop cursor responsiveness
  // useEffect(() => {
  //   const handleMouseMove = (e) => {
  //     if (!dashboardRef.current) return;
  //     
  //     const { clientX, clientY } = e;
  //     const { innerWidth, innerHeight } = window;
  //     
  //     const moveX = (clientX - innerWidth / 2) / 50;
  //     const moveY = (clientY - innerHeight / 2) / 50;
  //     
  //     dashboardRef.current.style.transform = `translate3d(${moveX}px, ${moveY}px, 0)`;
  //   };
  //   
  //   window.addEventListener('mousemove', handleMouseMove);
  //   return () => window.removeEventListener('mousemove', handleMouseMove);
  // }, []);

  // Add enhanced animations and styles
  useEffect(() => {
    const style = document.createElement('style');
    style.textContent = `
      @keyframes ticker {
        0% { transform: translateX(0); }
        100% { transform: translateX(-50%); }
      }
      @keyframes float-slow {
        0%, 100% { transform: translateY(0px) rotate(0deg); }
        50% { transform: translateY(-20px) rotate(5deg); }
      }
      @keyframes float-medium {
        0%, 100% { transform: translateY(0px) rotate(0deg); }
        50% { transform: translateY(-15px) rotate(-5deg); }
      }
      @keyframes float-fast {
        0%, 100% { transform: translateY(0px) rotate(0deg); }
        50% { transform: translateY(-10px) rotate(10deg); }
      }
      @keyframes pulse-glow {
        0%, 100% { box-shadow: 0 0 20px rgba(168, 85, 247, 0.4); }
        50% { box-shadow: 0 0 40px rgba(168, 85, 247, 0.8); }
      }
      .ticker-track {
        will-change: transform;
      }
      .ticker-text {
        display: inline-block;
        padding-right: 2rem;
      }
      .animate-float-slow {
        animation: float-slow 6s ease-in-out infinite;
      }
      .animate-float-medium {
        animation: float-medium 4s ease-in-out infinite;
      }
      .animate-float-fast {
        animation: float-fast 3s ease-in-out infinite;
      }
      .pulse-glow {
        animation: pulse-glow 2s ease-in-out infinite;
      }
      .glass-effect {
        backdrop-filter: blur(20px);
        background: rgba(255, 255, 255, 0.1);
        border: 1px solid rgba(255, 255, 255, 0.2);
      }
      .gradient-border {
        position: relative;
        background: linear-gradient(45deg, rgba(168, 85, 247, 0.2), rgba(6, 182, 212, 0.2));
        border-radius: 1rem;
        padding: 1px;
      }
      .gradient-border::before {
        content: '';
        position: absolute;
        inset: 0;
        border-radius: 1rem;
        padding: 1px;
        background: linear-gradient(45deg, #a855f7, #06b6d4);
        mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
        mask-composite: exclude;
      }
    `;
    document.head.appendChild(style);
    return () => document.head.removeChild(style);
  }, []);

  const handleUsernameSubmit = async (e) => {
    e.preventDefault();
    
    // Validate username before submission
    if (!isUsernameValidForSubmission(usernameInput, user?.isAdmin)) {
      toast({
        title: "Invalid Username",
        description: getUsernameErrorMessage(usernameValidation),
        variant: "destructive"
      });
      return;
    }
    
    if (usernameAvailability === 'taken') {
      toast({
        title: "Username Taken",
        description: "This username is already taken. Please choose another one.",
        variant: "destructive"
      });
      return;
    }
    
    try {
      await setUsername(usernameInput.trim());
      setShowUsernameForm(false);
      setUsernameInput('');
      setUsernameAvailability(null);
      setUsernameValidation({ success: true, error: null, code: 'VALID' });
    } catch (error) {
      safeConsole.error('Username submission error:', error);
      // Error is already handled by the setUsername function in AppContext
    }
  };

  const handleTaskAction = async (task) => {
    // Set loading state for this task
    setProcessingTasks(prev => new Set(prev).add(task.id));
    
    try {
      // Handle profile task
      if (task.type === 'profile' && !user.username) {
        setShowUsernameForm(true);
        return;
      }
      
      // Handle wallet connection task
      if (task.type === 'wallet') {
        // Wallet connection is handled by WalletMultiButton component
        return;
      }
      
      // Handle wallet creation task
      if (task.type === 'wallet_creation') {
        // Navigate to wallet page for wallet creation
        navigate('/wallet');
        return;
      }
      
      // Handle SOL deposit tasks
      if (task.type === 'sol_deposit' || task.type === 'sol_deposit_1' || task.type === 'sol_deposit_5' || task.type === 'sol_deposit_10') {
        try {
          setProcessingTasks(prev => new Set(prev).add(task.id));
          
          // Determine which API method to call based on task type
          let requiredSol;
          switch (task.type) {
            case 'sol_deposit':
              requiredSol = 0.1;
              break;
            case 'sol_deposit_1':
              requiredSol = 1.0;
              break;
            case 'sol_deposit_5':
              requiredSol = 5.0;
              break;
            case 'sol_deposit_10':
              requiredSol = 10.0;
              break;
            default:
              throw new Error('Unknown SOL deposit task type');
          }
          
          const response = await tasksAPI.verifySolBalance({ taskType: task.type, requiredSol });
          const result = response.data;
          
          if (result.success) {
            toast({
              title: "🎉 SOL Balance Verified!",
              description: `You have ${result.balance.toFixed(4)} SOL. ${result.pointsAwarded} points awarded!`,
              variant: "success"
            });
            
            // Refresh user data and tasks
            await refreshSession();
            await loadTasks();
          } else {
            toast({
              title: "Insufficient SOL Balance",
              description: result.message,
              variant: "destructive"
            });
          }
        } catch (error) {
          safeConsole.error('SOL balance verification error:', error);
          toast({
            title: "Verification Failed",
            description: "Failed to verify SOL balance. Please try again.",
            variant: "destructive"
          });
        } finally {
          setProcessingTasks(prev => {
            const newSet = new Set(prev);
            newSet.delete(task.id);
            return newSet;
          });
        }
        return;
      }
      
      // Handle true social connection tasks (Twitter/Discord/Telegram connect tasks)
      if (task.type === 'social' && (task.id === 'connect_twitter' || task.id === 'connect_discord' || task.id === 'connect_telegram')) {
        // Check if user has connected this platform
        const connection = socialConnections[task.platform];
        
        if (!connection || !connection.connected) {
          // Not connected - initiate OAuth
          await connectSocial(task.platform);
        } else if (!connection.verified) {
          // Connected but not verified - verify and award points
          await verifySocial(task.platform);
        }
      } else {
        // For all other tasks, including admin-added tasks with platform values
        
        // Check if this task requires Twitter, Discord, or Telegram connection
        if (task.platform === 'twitter') {
          // Check if Twitter is connected
          const twitterConnection = socialConnections['twitter'];
          if (!twitterConnection || !twitterConnection.connected) {
            toast({
              title: "Connection Required",
              description: "Please connect your Twitter account first",
              variant: "destructive"
            });
            return;
          }
        } else if (task.platform === 'discord') {
          // Check if Discord is connected
          const discordConnection = socialConnections['discord'];
          if (!discordConnection || !discordConnection.connected) {
            toast({
              title: "Connection Required",
              description: "Please connect your Discord account first",
              variant: "destructive"
            });
            return;
          }
        } else if (task.platform === 'telegram') {
          // Check if Telegram is connected
          const telegramConnection = socialConnections['telegram'];
          if (!telegramConnection || !telegramConnection.connected) {
            toast({
              title: "Connection Required",
              description: "Please connect your Telegram account first",
              variant: "destructive"
            });
            return;
          }
        }
        
        // Universal task flow for all tasks
        const currentTaskStatus = taskStatus[task.id];
        
        if (!currentTaskStatus || currentTaskStatus.status === 'not_started') {
          // Step 1: Initiate task (opens link, marks as pending)
          await initiateTask(task.id, task.actionUrl);
        } else if (currentTaskStatus.status === 'pending_verification') {
          // Step 2: Verify task (wallet signature, award points)
          await verifyTask(task.id);
        }
      }
    } catch (error) {
      safeConsole.error('Task action error:', error);
      toast({
        title: "Task Failed",
        description: error.response?.data?.error || "Something went wrong. Please try again.",
        variant: "destructive"
      });
    } finally {
      // Clear loading state for this task
      setProcessingTasks(prev => {
        const newSet = new Set(prev);
        newSet.delete(task.id);
        return newSet;
      });
    }
  };

  const getTaskButtonConfig = (task) => {
    const isCompleted = task.completed;
    const isProcessing = processingTasks.has(task.id);
    
    // Show loading state if task is being processed
    if (isProcessing) {
      return {
        text: 'Processing...',
        className: 'bg-gradient-to-r from-yellow-600 to-orange-600 cursor-not-allowed',
        disabled: true
      };
    }
    
    // True social connection tasks (Twitter/Discord/Telegram connect tasks)
    if (task.type === 'social' && (task.id === 'connect_twitter' || task.id === 'connect_discord' || task.id === 'connect_telegram')) {
      const connection = socialConnections[task.platform];
      
      if (!connection || !connection.connected) {
        return {
          text: 'Connect',
          className: 'bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-700 hover:to-cyan-700',
          disabled: false
        };
      } else if (!connection.verified) {
        return {
          text: 'Verify & Earn Points',
          className: 'bg-gradient-to-r from-green-600 to-blue-600 hover:from-green-700 hover:to-blue-700',
          disabled: false
        };
      } else {
        return {
          text: connection.username || '✅ Done',
          className: 'text-green-400 font-semibold',
          disabled: true
        };
      }
    }

    // Universal task flow for all other tasks
    const currentTaskStatus = taskStatus[task.id];
    
    if (!currentTaskStatus || currentTaskStatus.status === 'not_started') {
      return {
        text: task.actionUrl ? 'Complete' : 'Start',
        className: 'bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-700 hover:to-cyan-700',
        disabled: false
      };
    } else if (currentTaskStatus.status === 'pending_verification') {
      return {
        text: 'Verify & Earn Points',
        className: 'bg-gradient-to-r from-green-600 to-blue-600 hover:from-green-700 hover:to-blue-700',
        disabled: false
      };
    }

    // Special handling for username task
    if (task.type === 'profile' && user.username) {
      return {
        text: `✅ ${user.username}.xito`,
        className: 'text-green-400 font-bold text-lg sm:text-xl md:text-2xl',
        disabled: true
      };
    }
    
    // Special handling for SOL deposit tasks
    if (task.type === 'sol_deposit' || task.type === 'sol_deposit_1' || task.type === 'sol_deposit_5' || task.type === 'sol_deposit_10') {
      if (task.completed) {
        return {
          text: '✅ Verified',
          className: 'text-green-400 font-semibold',
          disabled: true
        };
      } else {
        return {
          text: 'Check',
          className: 'bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-700 hover:to-cyan-700',
          disabled: false
        };
      }
    }
    
    return {
       text: '✅ Done',
      className: 'text-green-400 font-semibold',
      disabled: true
    };
  };

  const handleCopyReferral = async () => {
    const referralLink = `${window.location.origin}?ref=${user.referralCode}.xito`;
    const message = `Register for the upcoming $XITO airdrop here ${referralLink}`;
    try {
      await navigator.clipboard.writeText(message);
      toast({
        title: "Referral Link Copied!",
        variant: 'success'
      });
    } catch (err) {
      toast({
        title: "Copy Failed",
        variant: "destructive"
      });
    }
  };



  return (
    <div className="min-h-screen relative overflow-hidden w-full bg-black">
      {/* Pure black background - no gradient or animated elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[20%] left-[20%] w-1 h-1 animate-gold-dust-1">
          <div className="w-full h-full bg-yellow-400 rounded-full shadow-sm shadow-yellow-400/70"></div>
        </div>
        <div className="absolute top-[40%] left-[60%] w-0.5 h-0.5 animate-gold-dust-2">
          <div className="w-full h-full bg-amber-400 rounded-full shadow-sm shadow-amber-400/70"></div>
        </div>
        <div className="absolute top-[60%] left-[40%] w-1.5 h-1.5 animate-gold-dust-3">
          <div className="w-full h-full bg-yellow-300 rounded-full shadow-sm shadow-yellow-300/70"></div>
        </div>
        <div className="absolute top-[25%] left-[80%] w-0.5 h-0.5 animate-gold-dust-1">
          <div className="w-full h-full bg-yellow-400 rounded-full shadow-sm shadow-yellow-400/70"></div>
        </div>
        <div className="absolute top-[70%] left-[10%] w-1 h-1 animate-gold-dust-2">
          <div className="w-full h-full bg-amber-300 rounded-full shadow-sm shadow-amber-300/70"></div>
        </div>
        <div className="absolute top-[35%] left-[30%] w-0.5 h-0.5 animate-gold-dust-3">
          <div className="w-full h-full bg-yellow-500 rounded-full shadow-sm shadow-yellow-500/70"></div>
        </div>
        <div className="absolute top-[80%] left-[70%] w-1 h-1 animate-gold-dust-1">
          <div className="w-full h-full bg-amber-500 rounded-full shadow-sm shadow-amber-400/70"></div>
        </div>
        <div className="absolute top-[15%] left-[50%] w-0.5 h-0.5 animate-gold-dust-2">
          <div className="w-full h-full bg-yellow-400 rounded-full shadow-sm shadow-yellow-400/70"></div>
        </div>
        <div className="absolute top-[55%] left-[90%] w-1.5 h-1.5 animate-gold-dust-3">
          <div className="w-full h-full bg-yellow-300 rounded-full shadow-sm shadow-yellow-300/70"></div>
        </div>
      </div>

      {/* Navigation - Full width */}
      <div className="relative z-[9999] w-full px-0 py-0">
        <Navbar />
      </div>
      
      {/* Main content with sidebar layout */}
      <div className="flex relative z-1 w-full mt-20 sm:mt-24">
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

            {/* Dashboard Button - Current page (highlighted) */}
            <Button
              variant="ghost"
              onClick={() => navigate('/dashboard')}
              className="w-full justify-center text-white bg-gradient-to-r from-purple-600/20 to-cyan-600/20 hover:from-purple-600/30 hover:to-cyan-600/30 h-10 sm:h-12 px-0 group relative"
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
        <div ref={dashboardRef} className={`flex-1 w-full px-2 sm:px-4 py-2 sm:py-4 transition-all duration-300 ${
          sidebarExpanded ? 'sm:ml-64' : 'sm:ml-12 sm:ml-16'
        }`}>
          <div className={`mx-auto transition-all duration-300 ${
            sidebarExpanded ? 'max-w-4xl' : 'max-w-screen-lg'
          }`}>

          {/* Loading States - Show in main content area instead of full screen */}
          {dashboardInitializing && (
            <div className="flex items-center justify-center py-12">
              <div className="text-center">
                <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-t-2 border-white mx-auto mb-4"></div>
                <div className="text-white text-xl font-medium">Initializing...</div>
              </div>
            </div>
          )}



          {/* Show content only when not loading */}
          {!dashboardInitializing && !loading && user ? (
            <>
              {/* Welcome Message */}
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8 }}
                className="mt-4 sm:mt-6 mb-6 sm:mb-8 md:mb-10 text-center"
              >
                <div className="text-white text-xl sm:text-2xl md:text-3xl font-semibold">
                  <span className="text-white">{user.username}.xito</span>
                </div>
              </motion.div>

              {/* Username Setup */}
              {showUsernameForm && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.5 }}
                >
                  <Card className="glass-effect border-white/20 mb-6 sm:mb-8 md:mb-10 pulse-glow">
                    <CardHeader className="pb-3 sm:pb-4">
                      <CardTitle className="text-white text-lg sm:text-xl md:text-2xl font-bold bg-gradient-to-r from-purple-400 to-cyan-400 bg-clip-text text-transparent">
                        Claim Your Unique XITO ID
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <form onSubmit={handleUsernameSubmit} className="flex flex-col sm:flex-row gap-3 sm:gap-4">
                        <div className="relative flex-1">
                          <Input
                            placeholder="Choose your unique XITO ID"
                            value={usernameInput}
                            onChange={(e) => {
                              const validation = handleUsernameInput(e.target.value, setUsernameInput, user?.isAdmin);
                              setUsernameValidation(validation);
                            }}
                            className={`glass-effect border-white/30 text-white placeholder-gray-300 text-sm sm:text-base focus:ring-2 focus:ring-purple-500 focus:border-transparent pr-16 ${
                              !usernameValidation.success ? 'border-red-500 focus:ring-red-500' : ''
                            }`}
                            minLength={3}
                            maxLength={10}
                            required
                          />
                          <div className="absolute inset-y-0 right-0 flex items-center pointer-events-none">
                            <div className="flex items-center bg-gray-800/50 px-2 h-full">
                              <span className="text-gray-400 text-lg sm:text-xl font-medium italic">.xito</span>
                            </div>
                          </div>
                        </div>
                        <Button 
                          type="submit"
                          disabled={loading || !usernameValidation.success || usernameAvailability === 'taken' || usernameAvailability === 'checking'}
                          className="bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-700 hover:to-cyan-700 text-sm sm:text-base whitespace-nowrap shadow-lg hover:shadow-xl transition-all duration-300"
                        >
                          {loading ? 'Setting...' : 'Claim XITO ID'}
                        </Button>
                      </form>
                      
                      {/* Username validation and availability status */}
                      {usernameInput.length >= 3 && (
                        <div className="mt-3">
                          {!usernameValidation.success && (
                            <div className="text-red-400 text-xs sm:text-sm flex items-center">
                              <span className="mr-2">❌</span>
                              {getUsernameErrorMessage(usernameValidation)}
                            </div>
                          )}
                          {usernameValidation.success && usernameAvailability === 'checking' && (
                            <div className="text-yellow-400 text-xs sm:text-sm flex items-center">
                              <div className="w-3 h-3 border-2 border-yellow-400 border-t-transparent rounded-full animate-spin mr-2"></div>
                              Checking availability...
                            </div>
                          )}
                          {usernameValidation.success && usernameAvailability === 'available' && (
                            <div className="text-green-400 text-xs sm:text-sm flex items-center">
                              <span className="mr-2">✅</span>
                              This XITO ID is available
                            </div>
                          )}
                          {usernameValidation.success && usernameAvailability === 'taken' && (
                            <div className="text-red-400 text-xs sm:text-sm flex items-center">
                              <span className="mr-2">❌</span>
                              This XITO ID has been claimed by another user
                            </div>
                          )}
                        </div>
                      )}
                      
                      <p className="text-gray-300 text-xs sm:text-sm mt-3">
                        This will be your unique identifier on XITO protocol.
                      </p>
                    </CardContent>
                  </Card>
                </motion.div>
              )}



              {/* Stats Cards */}
              <motion.div 
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.2 }}
                className="grid grid-cols-2 gap-3 sm:gap-4 md:gap-6 mb-6 sm:mb-8 md:mb-10"
              >
                {/* Total Points Card */}
                <Card className="glass-effect border-white/20 hover:border-purple-500/40 transition-all duration-300 group h-32 sm:h-36 md:h-40">
                  <CardContent className="p-4 sm:p-6 flex flex-col items-center justify-center text-center h-full">
                    <h3 className="text-white text-sm sm:text-base md:text-lg font-bold mb-2">Total Claimable $XITO</h3>
                    <div className="text-2xl sm:text-3xl md:text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-cyan-400 flex-1 flex items-center">
                      {user.points || 0}
                    </div>
                    <p className="text-gray-300 text-xs mt-2">Ready to claim</p>
                  </CardContent>
                </Card>
                
                {/* Total Referrals Card */}
                <Card className="glass-effect border-white/20 hover:border-purple-500/40 transition-all duration-300 group h-32 sm:h-36 md:h-40">
                  <CardContent className="p-4 sm:p-6 flex flex-col items-center justify-center text-center h-full">
                    <h3 className="text-white text-sm sm:text-base md:text-lg font-bold mb-2">Referrals</h3>
                    <div className="flex items-center justify-center gap-2 mb-1 flex-1">
                      <div className="text-2xl sm:text-3xl md:text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-green-400 to-blue-400">
                        {verifiedReferralCount}<span className="text-lg text-gray-400">/{referralCount}</span>
                      </div>
                      <Button 
                        onClick={handleCopyReferral}
                        size="sm"
                        className="bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-700 hover:to-cyan-700 text-[10px] px-2 py-0.5 shadow-lg hover:shadow-xl transition-all duration-300 min-h-0 h-6 min-w-0"
                      >
                        Copy
                      </Button>
                    </div>
                    <div className="flex items-center justify-center gap-1">
                      {premiumReferralCount > 0 && (
                        <span className="text-emerald-400 text-xs flex items-center gap-1">
                          <CheckCircle className="h-3 w-3" />
                          Premium: {premiumReferralCount}
                        </span>
                      )}
                    </div>
                  </CardContent>
                </Card>

              </motion.div>
              
              {/* GET XITOFIED and XITO-AI Agent Cards */}
              <motion.div 
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.3 }}
                className="grid grid-cols-2 gap-3 sm:gap-4 md:gap-6 mb-6 sm:mb-8 md:mb-10"
              >
                {/* GET XITOFIED Card */}
                <Card className="glass-effect border-white/20 hover:border-purple-500/40 transition-all duration-300 group h-32 sm:h-36 md:h-40">
                  <CardContent className="p-3 sm:p-4 md:p-6 flex flex-col justify-center h-full">
                    <div className="flex items-center justify-between h-full">
                      <div className="flex-1">
                        <p className="text-gray-300 text-xs sm:text-sm md:text-base leading-relaxed mb-1">
                          {!user.nftMintAddress && 'Mint your XITO ID to get XITOFIED'}
                        </p>
                        {user.nftMintAddress && (
                          <p className="text-emerald-400 text-xs sm:text-sm md:text-base font-semibold leading-relaxed mb-1 sm:mb-2">
                            XITO PROTOCOL PREMIUM
                          </p>
                        )}
                        <p className="text-cyan-400 text-xs sm:text-sm md:text-base font-semibold leading-relaxed mb-2 sm:mb-3">
                          Reward: 25,000 $XITO
                        </p>
                        {!user.nftMintAddress && (
                          <Button 
                            onClick={() => window.open('https://mint-id.xito.fun', '_blank')}
                            size="sm"
                            className="bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-700 hover:to-cyan-700 text-white text-xs sm:text-sm px-2 sm:px-3 py-1 sm:py-1.5 shadow-lg hover:shadow-xl transition-all duration-300 h-6 sm:h-7 md:h-8"
                          >
                            Mint your XITO ID
                          </Button>
                        )}
                      </div>
                      
                      {/* Verification Badge */}
                      <div className="ml-2 sm:ml-3 md:ml-4">
                        {user.nftMintAddress ? (
                          // XITOFIED Badge
                          <div className="relative group">
                            <div className="bg-white border-2 border-emerald-500 rounded-full w-8 h-8 sm:w-10 sm:h-10 md:w-12 md:h-12 flex flex-col items-center justify-center shadow-lg hover:shadow-xl transition-all duration-300 group-hover:scale-105">
                              <div className="bg-emerald-500 rounded-full w-2 h-2 sm:w-2.5 sm:h-2.5 md:w-3 md:h-3 flex items-center justify-center mb-0.5">
                                <CheckCircle className="w-1 h-1 sm:w-1.5 sm:h-1.5 md:w-2 md:h-2 text-white" />
                              </div>
                              <div className="text-[4px] sm:text-[5px] md:text-[6px] font-bold text-emerald-600 leading-tight">XITOFIED</div>
                            </div>
                            <div className="absolute inset-0 rounded-full border border-emerald-200 animate-pulse opacity-60"></div>
                          </div>
                        ) : (
                          // NOT-XITOFIED Badge
                          <div className="relative group">
                            <div className="bg-white border-2 border-orange-500 rounded-full w-8 h-8 sm:w-10 sm:h-10 md:w-12 md:h-12 flex flex-col items-center justify-center shadow-lg hover:shadow-xl transition-all duration-300 group-hover:scale-105">
                              <div className="bg-orange-500 rounded-full w-2 h-2 sm:w-2.5 sm:h-2.5 md:w-3 md:h-3 flex items-center justify-center mb-0.5">
                                <svg 
                                  className="w-1 h-1 sm:w-1.5 sm:h-1.5 md:w-2 md:h-2 text-white" 
                                  fill="currentColor" 
                                  viewBox="0 0 20 20"
                                >
                                  <path 
                                    fillRule="evenodd" 
                                    d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM12z" 
                                    clipRule="evenodd" 
                                  />
                                </svg>
                              </div>
                              <div className="text-[3px] sm:text-[4px] md:text-[5px] font-bold text-orange-600 leading-tight text-center">NOT-XITOFIED</div>
                            </div>
                            <div className="absolute inset-0 rounded-full border border-orange-200 animate-pulse opacity-60"></div>
                          </div>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* XITO-AI Agent Card */}
                <Card className="glass-effect border-white/20 hover:border-purple-500/40 transition-all duration-300 group h-32 sm:h-36 md:h-40">
                  <CardContent className="p-3 sm:p-4 md:p-6 flex flex-col justify-center h-full">
                    <div className="flex flex-col sm:flex-row items-center justify-between h-full">
                      <div className="flex-1 text-center sm:text-left">
                        <h3 className="text-white text-xs sm:text-sm md:text-base font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent mb-1 sm:mb-2">
                          XITO-AI Agent
                        </h3>
                        <p className="text-purple-400 text-xs sm:text-sm md:text-base font-semibold leading-relaxed mb-2 sm:mb-3">
                          Powered by Advanced AI technology
                        </p>
                      </div>
                      
                      <Button
                        onClick={() => navigate('/xito-ai')}
                        size="sm"
                        className="w-auto mt-2 sm:mt-0 sm:ml-3 md:ml-4 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white text-[8px] sm:text-[10px] md:text-xs px-2 sm:px-2.5 md:px-3 py-1 sm:py-1.5 md:py-2 shadow-lg hover:shadow-xl transition-all duration-300 h-5 sm:h-6 md:h-7"
                      >
                        Chat with AI
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>

                             {/* Progress */}
               {(() => {
                 const completedTasksCount = user.completedTasks?.length || 0;
                 const totalTasks = tasks.length;
                 const progressPercentage = totalTasks > 0 ? (completedTasksCount / totalTasks) * 100 : 0;
                 
                 return totalTasks > 0 ? (
                   <motion.div
                     initial={{ opacity: 0, y: 30 }}
                     animate={{ opacity: 1, y: 0 }}
                     transition={{ duration: 0.8, delay: 0.4 }}
                   >
                     <Card className="glass-effect border-white/20 mb-6 sm:mb-8 md:mb-10">
                       <CardContent className="p-4 sm:p-6 md:p-8">
                         <div className="flex flex-col xs:flex-row justify-between items-start xs:items-center mb-4 sm:mb-6 gap-3 xs:gap-0">
                           <h3 className="text-white text-lg sm:text-xl md:text-2xl font-bold bg-gradient-to-r from-purple-400 to-cyan-400 bg-clip-text text-transparent">
                             Overall Progress
                           </h3>
                           <Badge className="bg-gradient-to-r from-purple-500 to-cyan-500 text-xs sm:text-sm px-3 py-1">
                             {completedTasksCount}/{totalTasks} Complete
                           </Badge>
                         </div>
                         <div className="w-full bg-gray-700/50 rounded-full h-3 sm:h-4 mb-3 sm:mb-4 overflow-hidden">
                           <div 
                             className="bg-gradient-to-r from-purple-500 to-cyan-500 h-3 sm:h-4 rounded-full transition-all duration-1000 ease-out shadow-lg"
                             style={{ width: `${progressPercentage}%` }}
                           ></div>
                         </div>
                         <p className="text-gray-300 text-sm sm:text-base">{Math.round(progressPercentage)}% of all tasks completed</p>
                       </CardContent>
                     </Card>
                   </motion.div>
                 ) : null;
               })()}

              {/* Tasks with Tabs */}
              <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.6 }}
              >
                <Card className="glass-effect border-white/20">
                  <CardHeader className="pb-4 sm:pb-6">
                    <CardTitle className="text-white text-xl sm:text-2xl md:text-3xl font-bold bg-gradient-to-r from-purple-400 to-cyan-400 bg-clip-text text-transparent">
                      Tasks
                    </CardTitle>
                    <p className="text-sm sm:text-base md:text-lg text-gray-300">Complete tasks and earn more $XITO</p>
                  </CardHeader>
                  <CardContent>
                    <Tabs defaultValue="social" className="w-full">
                      <TabsList className="grid w-full grid-cols-3 bg-black/50 border border-white/20 mb-6">
                        <TabsTrigger 
                          value="social" 
                          className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-purple-600 data-[state=active]:to-cyan-600 data-[state=active]:text-white data-[state=active]:shadow-lg text-gray-300 hover:text-white transition-all duration-300 text-xs sm:text-sm md:text-base"
                        >
                          Social Tasks
                        </TabsTrigger>
                        <TabsTrigger 
                          value="project" 
                          className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-purple-600 data-[state=active]:to-cyan-600 data-[state=active]:text-white data-[state=active]:shadow-lg text-gray-300 hover:text-white transition-all duration-300 text-xs sm:text-sm md:text-base"
                        >
                          Project Tasks
                        </TabsTrigger>
                        <TabsTrigger 
                          value="completed" 
                          className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-purple-600 data-[state=active]:to-cyan-600 data-[state=active]:text-white data-[state=active]:shadow-lg text-gray-300 hover:text-white transition-all duration-300 text-xs sm:text-sm md:text-base"
                        >
                          Completed Tasks
                        </TabsTrigger>
                      </TabsList>

                      {/* Social Tasks Tab */}
                      <TabsContent value="social" className="space-y-3 sm:space-y-4 md:space-y-5">
                        {tasks.filter(task => !task.completed && isSocialTask(task)).length === 0 ? (
                          <div className="text-center py-8 sm:py-12 md:py-16">
                            <div className="text-gray-400 text-lg sm:text-xl">No social tasks available</div>
                          </div>
                        ) : (
                          tasks.filter(task => !task.completed && isSocialTask(task)).map((task, index) => {
                            const canInteract = user.username || task.type === 'wallet';
                        
                            return (
                              <motion.div
                                key={task.id}
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ duration: 0.5, delay: index * 0.1 }}
                              >
                                <Tilt options={{ max: 3, scale: 1.01 }}>
                                  <div className="p-4 sm:p-5 rounded-xl border transition-all duration-300 hover:shadow-lg glass-effect border-white/10 hover:bg-white/10 hover:border-purple-500/30">
                                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-0">
                                      <div className="flex items-center space-x-3 sm:space-x-4">
                                        <div className="w-12 h-12 rounded-lg flex items-center justify-center text-2xl bg-black border border-white/30 shadow-lg">
                                          {task.icon.startsWith('<svg') || task.icon.startsWith('<img') ? (
                                            <span dangerouslySetInnerHTML={{ __html: task.icon }} />
                                          ) : (
                                            task.icon
                                          )}
                                        </div>
                                        <div>
                                          <h4 className="text-white text-base sm:text-lg font-bold">{task.title}</h4>
                                          <p className="text-gray-300 text-sm sm:text-base">{task.description}</p>
                                        </div>
                                      </div>
                                      <div className="flex items-center justify-between sm:justify-end space-x-3 sm:space-x-4 mt-3 sm:mt-0">
                                        {task.type !== 'profile' && (
                                          <Badge className="text-xs sm:text-sm px-3 py-1 bg-gradient-to-r from-purple-500 to-cyan-500 hover:from-purple-600 hover:to-cyan-600">
                                            {task.points} $XITO
                                          </Badge>
                                        )}
                                        
                                        {task.type === 'profile' && !user.username ? (
                                          <Button 
                                            onClick={() => setShowUsernameForm(true)}
                                            size="sm"
                                            className="bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-700 hover:to-cyan-700 text-xs sm:text-sm h-8 sm:h-9 px-3 sm:px-4 shadow-lg hover:shadow-xl transition-all duration-300"
                                          >
                                            Claim XITO ID
                                          </Button>
                                        ) : task.type === 'wallet' ? (
                                          connected ? (
                                            <div className="text-green-400 text-sm sm:text-base font-semibold flex items-center">
                                              <span className="mr-2">✅</span> Connected
                                            </div>
                                          ) : (
                                            <WalletMultiButton className="bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-700 hover:to-cyan-700 text-xs sm:text-sm h-8 sm:h-9 px-3 sm:px-4 shadow-lg hover:shadow-xl transition-all duration-300" />
                                          )
                                        ) : canInteract ? (
                                          (() => {
                                            const buttonConfig = getTaskButtonConfig(task);
                                            const isProcessing = processingTasks.has(task.id);
                                            return buttonConfig.disabled ? (
                                              <div className={`${buttonConfig.className} text-sm sm:text-base px-3 py-1 rounded-md`}>
                                                {buttonConfig.text}
                                              </div>
                                            ) : (
                                              <Button 
                                                onClick={() => handleTaskAction(task)}
                                                disabled={isProcessing}
                                                size="sm"
                                                className={`${buttonConfig.className} text-sm sm:text-base h-8 sm:h-9 px-3 sm:px-4 shadow-lg hover:shadow-xl transition-all duration-300`}
                                              >
                                                {isProcessing ? (
                                                  <div className="flex items-center gap-2">
                                                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                                    Processing...
                                                  </div>
                                                ) : (
                                                  buttonConfig.text
                                                )}
                                              </Button>
                                            );
                                          })()
                                        ) : (
                                          <div className="text-gray-500 text-sm sm:text-base">
                                            {!user.username ? 'Claim your unique XITO ID first' : 'Not available'}
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                </Tilt>
                              </motion.div>
                            );
                          })
                        )}
                      </TabsContent>

                      {/* Project Tasks Tab */}
                      <TabsContent value="project" className="space-y-3 sm:space-y-4 md:space-y-5">
                        {tasks.filter(task => !task.completed && isProjectTask(task)).length === 0 ? (
                          <div className="text-center py-8 sm:py-12 md:py-16">
                            <div className="text-gray-400 text-lg sm:text-xl">No project tasks available</div>
                          </div>
                        ) : (
                          tasks.filter(task => !task.completed && isProjectTask(task)).map((task, index) => {
                            const canInteract = user.username || task.type === 'wallet';
                        
                            return (
                              <motion.div
                                key={task.id}
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ duration: 0.5, delay: index * 0.1 }}
                              >
                                <Tilt options={{ max: 3, scale: 1.01 }}>
                                  <div className="p-4 sm:p-5 rounded-xl border transition-all duration-300 hover:shadow-lg glass-effect border-white/10 hover:bg-white/10 hover:border-purple-500/30">
                                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-0">
                                      <div className="flex items-center space-x-3 sm:space-x-4">
                                        <div className="w-12 h-12 rounded-lg flex items-center justify-center text-2xl bg-black border border-white/30 shadow-lg">
                                          {task.icon.startsWith('<svg') || task.icon.startsWith('<img') ? (
                                            <span dangerouslySetInnerHTML={{ __html: task.icon }} />
                                          ) : (
                                            task.icon
                                          )}
                                        </div>
                                        <div>
                                          <h4 className="text-white text-base sm:text-lg font-bold">{task.title}</h4>
                                          <p className="text-gray-300 text-sm sm:text-base">{task.description}</p>
                                        </div>
                                      </div>
                                      <div className="flex items-center justify-between sm:justify-end space-x-3 sm:space-x-4 mt-3 sm:mt-0">
                                        {task.type !== 'profile' && (
                                          <Badge className="text-xs sm:text-sm px-3 py-1 bg-gradient-to-r from-purple-500 to-cyan-500 hover:from-purple-600 hover:to-cyan-600">
                                            {task.points} $XITO
                                          </Badge>
                                        )}
                                        
                                        {task.type === 'profile' && !user.username ? (
                                          <Button 
                                            onClick={() => setShowUsernameForm(true)}
                                            size="sm"
                                            className="bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-700 hover:to-cyan-700 text-xs sm:text-sm h-8 sm:h-9 px-3 sm:px-4 shadow-lg hover:shadow-xl transition-all duration-300"
                                          >
                                            Claim XITO ID
                                          </Button>
                                        ) : task.type === 'wallet' ? (
                                          connected ? (
                                            <div className="text-green-400 text-sm sm:text-base font-semibold flex items-center">
                                              <span className="mr-2">✅</span> Connected
                                            </div>
                                          ) : (
                                            <WalletMultiButton className="bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-700 hover:to-cyan-700 text-xs sm:text-sm h-8 sm:h-9 px-3 sm:px-4 shadow-lg hover:shadow-xl transition-all duration-300" />
                                          )
                                        ) : canInteract ? (
                                          (() => {
                                            const buttonConfig = getTaskButtonConfig(task);
                                            const isProcessing = processingTasks.has(task.id);
                                            return buttonConfig.disabled ? (
                                              <div className={`${buttonConfig.className} text-sm sm:text-base px-3 py-1 rounded-md`}>
                                                {buttonConfig.text}
                                              </div>
                                            ) : (
                                              <Button 
                                                onClick={() => handleTaskAction(task)}
                                                disabled={isProcessing}
                                                size="sm"
                                                className={`${buttonConfig.className} text-sm sm:text-base h-8 sm:h-9 px-3 sm:px-4 shadow-lg hover:shadow-xl transition-all duration-300`}
                                              >
                                                {isProcessing ? (
                                                  <div className="flex items-center gap-2">
                                                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                                    Processing...
                                                  </div>
                                                ) : (
                                                  buttonConfig.text
                                                )}
                                              </Button>
                                            );
                                          })()
                                        ) : (
                                          <div className="text-gray-500 text-sm sm:text-base">
                                            {!user.username ? 'Claim your unique XITO ID first' : 'Not available'}
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                </Tilt>
                              </motion.div>
                            );
                          })
                        )}
                      </TabsContent>

                      {/* Completed Tasks Tab */}
                      <TabsContent value="completed" className="space-y-3 sm:space-y-4 md:space-y-5">
                        {tasks.filter(task => task.completed).length === 0 ? (
                          <div className="text-center py-8 sm:py-12 md:py-16">
                            <div className="text-gray-400 text-lg sm:text-xl">No completed tasks yet</div>
                          </div>
                        ) : (
                          tasks.filter(task => task.completed).map((task, index) => (
                            <motion.div
                              key={task.id}
                              initial={{ opacity: 0, x: -20 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ duration: 0.5, delay: index * 0.1 }}
                            >
                              <Tilt options={{ max: 3, scale: 1.01 }}>
                                <div className="p-4 sm:p-5 rounded-xl border transition-all duration-300 bg-black border-white/20">
                                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-0">
                                                                         <div className="flex items-center space-x-3 sm:space-x-4">
                                       <div className="w-12 h-12 rounded-lg flex items-center justify-center text-2xl bg-black border border-white/30 shadow-lg">
                                         {task.icon.startsWith('<svg') || task.icon.startsWith('<img') ? (
                                           <span dangerouslySetInnerHTML={{ __html: task.icon }} />
                                         ) : (
                                           task.icon
                                         )}
                                       </div>
                                      <div>
                                        <h4 className="text-white text-base sm:text-lg font-bold">{task.title}</h4>
                                        <p className="text-gray-300 text-sm sm:text-base">{task.description}</p>
                                      </div>
                                    </div>
                                    <div className="flex items-center justify-between sm:justify-end space-x-3 sm:space-x-4 mt-3 sm:mt-0">
                                      {task.type !== 'profile' && (
                                        <Badge className="text-xs sm:text-sm px-3 py-1 bg-black border border-white/20 text-white">
                                          {task.points} $XITO
                                        </Badge>
                                      )}
                                      <div className="text-green-400 text-sm sm:text-base font-semibold flex items-center">
                                        <span className="mr-2">✅</span> Completed
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              </Tilt>
                            </motion.div>
                          ))
                        )}
                      </TabsContent>
                    </Tabs>
                  </CardContent>
                </Card>
              </motion.div>

              {/* Referral Section */}
              {user.referralCode && (
                <motion.div
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.8, delay: 0.8 }}
                  className="mt-6 sm:mt-8 md:mt-10"
                >
                  <Card className="glass-effect border-white/20">
                    <CardContent className="p-4 sm:p-6 md:p-8 text-center">
                      <h3 className="text-white text-lg sm:text-xl md:text-2xl font-bold mb-3 sm:mb-4 bg-gradient-to-r from-purple-400 to-cyan-400 bg-clip-text text-transparent">
                        Refer others
                      </h3>
                      <div className="bg-black p-3 sm:p-4 md:p-5 rounded-xl mb-4 sm:mb-6 border border-white/20">
                        <div className="flex items-center justify-between gap-2">
                          <code className="text-xs sm:text-sm md:text-base font-mono text-white truncate flex-1 font-bold mb-0 min-w-0">
                            {`${window.location.origin}?ref=${user.referralCode}.xito`}
                          </code>
                          <button 
                            onClick={handleCopyReferralLink}
                            className="flex-shrink-0 p-2 hover:bg-white/10 rounded-full transition-colors"
                            title="Copy referral link"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 sm:h-5 sm:w-5 text-purple-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                            </svg>
                          </button>
                        </div>
                      </div>
                      <p className="text-gray-300 text-sm sm:text-base md:text-lg mb-4 sm:mb-6">
                        Share your referral link with friends.
                      </p>
                      
                      {/* Referral Rules */}
                      <div className="bg-black p-3 sm:p-4 rounded-xl border border-white/20 mb-4 sm:mb-6 text-left">
                        <h4 className="text-white text-sm sm:text-base md:text-lg font-bold mb-2 bg-gradient-to-r from-purple-400 to-cyan-400 bg-clip-text text-transparent">
                          How Referrals Work:
                        </h4>
                        <ul className="list-disc list-inside text-gray-300 text-sm sm:text-base md:text-lg space-y-1 sm:space-y-2">
                          <li>Friends use your code to sign up</li>
                          <li>They need to connect their Twitter account to be verified</li>
                          <li>You earn 100 $XITO after they verify their Twitter account</li>
                          <li>You earn 2,500 $XITO when they mint their XITO PROTOCOL ID NFT</li>
                         </ul>
                      </div>
                      
                      <div className="flex flex-col xs:flex-row gap-3 justify-center items-center mb-6">
                        <Button 
                          onClick={handleCopyReferral}
                          className="relative z-10 bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-700 hover:to-cyan-700 text-sm sm:text-base md:text-lg shadow-lg hover:shadow-xl transition-all duration-300 px-6 py-3"
                        >
                          Copy Referral Link
                        </Button>
                      </div>

                      {/* Referral List */}
                      {referrals.length > 0 && (
                        <div className="mt-6 text-left">
                          <h4 className="text-white text-base sm:text-lg font-bold mb-3 bg-gradient-to-r from-purple-400 to-cyan-400 bg-clip-text text-transparent">
                            Your Referrals:
                          </h4>
                          <div className="space-y-3 max-h-60 overflow-y-auto">
                            {referrals.map((referral, index) => (
                              <motion.div
                                key={index}
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ duration: 0.5, delay: index * 0.1 }}
                              >
                                <div 
                                  className={`p-4 rounded-xl border transition-all duration-300 ${
                                    referral.verified 
                                      ? 'glass-effect border-green-500/30 bg-green-600/10' 
                                      : 'glass-effect border-yellow-500/30 bg-yellow-600/10'
                                  }`}
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <div className="text-white text-sm sm:text-base font-semibold truncate">
                                      {referral.username ? `${referral.username}.xito` : `${referral.walletAddress.slice(0, 6)}...${referral.walletAddress.slice(-4)}`}
                                    </div>
                                    <div className="flex items-center gap-2">
                                      <Badge 
                                        className={`text-[10px] sm:text-xs px-1.5 sm:px-2 py-0.5 sm:py-1 whitespace-nowrap ${
                                          referral.verified 
                                            ? 'bg-green-500 hover:bg-green-600' 
                                            : 'bg-yellow-500 hover:bg-yellow-600'
                                        }`}
                                      >
                                        {referral.verified ? '✅ Verified' : '⏳ Pending'}
                                      </Badge>
                                      {referral.isPremium && (
                                        <Badge className="bg-gradient-to-r from-emerald-500 to-blue-500 text-[10px] sm:text-xs px-1.5 sm:px-2 py-0.5 sm:py-1 whitespace-nowrap">
                                          <CheckCircle className="w-3 h-3 mr-1" />
                                          Premium
                                        </Badge>
                                      )}
                                      <Badge className="bg-gradient-to-r from-purple-500 to-cyan-500 text-[10px] sm:text-xs px-1.5 sm:px-2 py-0.5 sm:py-1 whitespace-nowrap font-medium">
                                        {referral.points} $XITO
                                      </Badge>
                                    </div>
                                  </div>
                                  <div className="text-gray-300 text-xs sm:text-sm mt-1">
                                    Joined: {new Date(referral.joinedAt).toLocaleDateString()}
                                    {referral.verified && referral.verifiedAt && (
                                      <span className="ml-2">
                                        • Verified: {new Date(referral.verifiedAt).toLocaleDateString()}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </motion.div>
                            ))}
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </motion.div>
              )}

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
              
              {/* Footer spacing for mobile */}
              <div className="h-6 sm:h-8 md:h-12"></div>
              
                             {/* Extra bottom spacing for mobile navigation bar */}
               <div className="h-12 sm:h-0"></div>
             </>
           ) : !dashboardInitializing && !loading && !user ? (
             /* Wallet Connection Required */
             <div className="flex justify-center mt-12 mb-8">
               <WalletMultiButton className="bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-700 hover:to-cyan-700 text-white font-bold px-6 py-3 rounded-lg shadow-lg transition-all duration-300" />
             </div>
           ) : null}
          </div>
        </div>
      </div>

      {/* Mobile Navigation Bar - Only visible on mobile */}
      <div className="sm:hidden fixed bottom-0 left-0 right-0 bg-gradient-to-r from-slate-900/95 to-slate-800/95 backdrop-blur-xl border-t border-white/20 shadow-2xl z-[9999]">
        <nav className="flex justify-around items-center h-12">
          {/* Dashboard Button - Current page (highlighted) */}
          <div className="flex-1 h-full flex items-center justify-center bg-gradient-to-r from-purple-600/20 to-cyan-600/20 border-r border-white/10">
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

export default Dashboard;