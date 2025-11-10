import React from 'react';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import { useNavigate, useLocation } from 'react-router-dom';
import { Button } from './ui/button';
import { useApp } from '../contexts/AppContext';
import { Settings, Home, ArrowLeft } from 'lucide-react';
import ContestBanner from './ContestBanner';

const Navbar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useApp();

  // Pages that should show homepage button instead of wallet button
  const homepageButtonPages = ['/blog', '/about', '/how-it-works', '/faq', '/invite-contest'];
  const shouldShowHomepageButton = homepageButtonPages.includes(location.pathname);
  
  // Pages that should show back button instead of wallet button
  const backButtonPages = ['/blog/'];
  const shouldShowBackButton = backButtonPages.some(page => location.pathname.startsWith(page));

  const handleHomepageClick = () => {
    if (user) {
      navigate('/dashboard');
    } else {
      navigate('/');
    }
  };

  const handleBackClick = () => {
    navigate('/blog');
  };

  return (
    <>
      {/* Contest Banner */}
      <ContestBanner />
      
      {/* Main Navbar */}
      <nav className="flex flex-wrap justify-between items-center mb-4 sm:mb-8 p-3 sm:p-4 bg-black border-y border-white/10 w-full fixed top-8 left-0 right-0 z-[9999]">
        {/* Left Side - Logo and Brand */}
        <div className="flex items-center">
          {/* Logo and Brand */}
          <div className="flex items-center mr-4">
            <div className="flex items-center space-x-3">
              <img 
                src="/xito-logo-x-centered.svg" 
                alt="XITO Logo" 
                className="w-8 h-8 sm:w-10 sm:h-10"
              />
              <div className="relative">
                <div className="text-2xl sm:text-3xl font-black tracking-wider relative">
                  {/* Individual letters with wave animation */}
                  <span className="inline-block animate-wave-1 bg-gradient-to-r from-purple-400 via-pink-400 to-cyan-400 bg-clip-text text-transparent">$</span>
                  <span className="inline-block animate-wave-2 bg-gradient-to-r from-purple-400 via-pink-400 to-cyan-400 bg-clip-text text-transparent">X</span>
                  <span className="inline-block animate-wave-3 bg-gradient-to-r from-purple-400 via-pink-400 to-cyan-400 bg-clip-text text-transparent">I</span>
                  <span className="inline-block animate-wave-4 bg-gradient-to-r from-purple-400 via-pink-400 to-cyan-400 bg-clip-text text-transparent">T</span>
                  <span className="inline-block animate-wave-5 bg-gradient-to-r from-purple-400 via-pink-400 to-cyan-400 bg-clip-text text-transparent">O</span>
                                
                  {/* Extended L base effect */}
                  <div className="absolute bottom-0 left-0 w-full h-1 bg-gradient-to-r from-purple-500 via-pink-500 to-cyan-500 rounded-full opacity-80"></div>
                </div>
                {/* Subtle glow */}
                <div className="absolute inset-0 text-2xl sm:text-3xl font-black tracking-wider opacity-20 blur-sm">
                  <span className="bg-gradient-to-r from-purple-400 via-pink-400 to-cyan-400 bg-clip-text text-transparent">
                    $XITO
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Center - Navigation Links */}
        <div className="hidden md:flex items-center space-x-6">
          <button
            onClick={() => navigate('/about')}
            className="text-gray-300 hover:text-white transition-colors duration-300 font-medium"
          >
            About
          </button>
          <button
            onClick={() => navigate('/how-it-works')}
            className="text-gray-300 hover:text-white transition-colors duration-300 font-medium"
          >
            How It Works
          </button>
          <button
            onClick={() => navigate('/blog')}
            className="text-gray-300 hover:text-white transition-colors duration-300 font-medium"
          >
            Blog
          </button>
          <button
            onClick={() => navigate('/faq')}
            className="text-gray-300 hover:text-white transition-colors duration-300 font-medium"
          >
            FAQ
          </button>
        </div>

        {/* Right Side - Navigation & Wallet Connection */}
        <div className="flex items-center space-x-2 sm:space-x-4">
          {/* Admin Button - Only show for admin users */}
          {user?.isAdmin && (
            <Button
              onClick={() => navigate('/admin')}
              className="bg-gradient-to-r from-red-600 to-orange-600 hover:from-red-700 hover:to-orange-700 text-white font-semibold rounded-lg transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-105 h-8 w-8 sm:h-10 sm:w-10 p-0"
              title="Admin Dashboard"
            >
              <Settings className="w-3 h-3 sm:w-4 sm:h-4" />
            </Button>
          )}
          
          {shouldShowBackButton ? (
            <Button
              onClick={handleBackClick}
              className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-semibold rounded-lg transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-105 h-8 sm:h-10 px-2 sm:px-4 text-xs sm:text-base"
            >
              <ArrowLeft className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
              Back
            </Button>
          ) : shouldShowHomepageButton ? (
            <Button
              onClick={handleHomepageClick}
              className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-semibold rounded-lg transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-105 h-8 sm:h-10 px-2 sm:px-4 text-xs sm:text-base"
            >
              <Home className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
              Homepage
            </Button>
          ) : (
            <div className="[&_.wallet-adapter-button]:!h-8 [&_.wallet-adapter-button]:sm:!h-10 [&_.wallet-adapter-button]:!py-1 [&_.wallet-adapter-button]:sm:!py-2 [&_.wallet-adapter-button]:!px-2 [&_.wallet-adapter-button]:sm:!px-4 [&_.wallet-adapter-button]:!text-xs [&_.wallet-adapter-button]:sm:!text-base">
              <WalletMultiButton className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-semibold rounded-lg transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-105" />
            </div>
          )}
        </div>
      </nav>
    </>
  );
};

export default Navbar;
