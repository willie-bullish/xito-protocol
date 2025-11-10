import React, { useState } from 'react';
import { Card } from '../components/ui/card';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { ChevronRight, Wallet, Users, Target, Gift, TrendingUp, Shield, Zap, CheckCircle } from 'lucide-react';

const HowItWorks = () => {
  const navigate = useNavigate();
  const [activeStep, setActiveStep] = useState(0);

  // Scroll to top when component mounts
  React.useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const steps = [
    {
      number: 1,
      title: "Connect Your Wallet",
      description: "Start by connecting your Solana wallet to our platform. We support all major Solana wallets including Phantom, Solflare, and more.",
      details: [
        "Download and set up a Solana wallet if you don't have one",
        "Click the 'Connect Wallet' button on our homepage",
        "Authorize the connection in your wallet",
        "Complete the verification process"
      ],
      icon: <Wallet className="w-8 h-8" />,
      color: "from-purple-500 to-purple-600"
    },
    {
      number: 2,
      title: "Link Social Media",
      description: "Connect your social media accounts to start engaging with our community and participating in activities.",
      details: [
        "Link your Twitter/X account for social engagement",
        "Join our Discord server for community discussions",
        "Follow our official Telegram channel",
        "Verify your accounts to unlock full features"
      ],
      icon: <CheckCircle className="w-8 h-8" />,
      color: "from-cyan-500 to-cyan-600"
    },
    {
      number: 3,
      title: "Complete Tasks",
      description: "Engage with various tasks and activities to increase your participation and airdrop allocation.",
      details: [
        "Daily check-ins for consistent engagement",
        "Social media interactions and content sharing",
        "Community participation and discussions",
        "Special events and challenges"
      ],
      icon: <Target className="w-8 h-8" />,
      color: "from-pink-500 to-pink-600"
    },
    {
      number: 4,
      title: "Refer Friends",
      description: "Invite friends to join XITO Protocol and earn rewards for each successful referral.",
      details: [
        "Share your unique referral link",
        "Friends sign up using your link",
        "Earn rewards for each successful referral",
        "Unlimited referrals allowed"
      ],
      icon: <Users className="w-8 h-8" />,
      color: "from-green-500 to-green-600"
    },
    {
      number: 5,
      title: "Claim Your Airdrop",
      description: "Receive your $XITO token allocation based on your participation level and engagement.",
      details: [
        "Airdrop distribution after registration period ends",
        "Token allocation based on your participation",
        "Higher participation = larger allocation",
        "Tokens distributed directly to your wallet"
      ],
      icon: <Gift className="w-8 h-8" />,
      color: "from-yellow-500 to-orange-600"
    }
  ];

  const features = [
    {
      icon: <Shield className="w-6 h-6" />,
      title: "Secure & Safe",
      description: "Built on Solana's secure blockchain with industry-standard security practices"
    },
    {
      icon: <Zap className="w-6 h-6" />,
      title: "Fast & Efficient",
      description: "Lightning-fast transactions with minimal fees thanks to Solana's high-performance network"
    },
    {
      icon: <Users className="w-6 h-6" />,
      title: "Community Driven",
      description: "Every decision is made with the community's best interests in mind"
    }
  ];


  return (
    <div className="min-h-screen bg-black relative overflow-hidden">
      {/* Navigation */}
      <div className="relative z-[9999] w-full px-0 py-0">
        <Navbar />
      </div>

      {/* Main content */}
      <div className="relative z-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-8 mt-28 sm:mt-32">
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="text-center mb-16"
        >
              <h1 className="text-2xl xs:text-3xl sm:text-4xl md:text-5xl font-black bg-gradient-to-r from-purple-400 via-pink-400 to-cyan-400 bg-clip-text text-transparent text-center sm:text-left">
                HOW XITO PROTOCOL WORKS
              </h1>
          <p className="text-xl text-gray-300 max-w-4xl mx-auto leading-relaxed">
            Learn how to maximize your airdrop allocation through our simple, 
            community-driven approach. Follow these steps to get started!
          </p>
        </motion.div>

        {/* Step Navigation */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="mb-12"
        >
          <div className="flex flex-wrap justify-center gap-4">
            {steps.map((step, index) => (
              <button
                key={index}
                onClick={() => setActiveStep(index)}
                className={`px-4 py-2 rounded-lg font-semibold transition-all duration-300 ${
                  activeStep === index
                    ? 'bg-gradient-to-r from-purple-600 to-cyan-600 text-white'
                    : 'bg-white/10 text-gray-300 hover:bg-white/20'
                }`}
              >
                Step {step.number}
              </button>
            ))}
          </div>
        </motion.div>

        {/* Active Step Details */}
        <motion.div 
          key={activeStep}
          initial={{ opacity: 0, x: 50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-16"
        >
          <Card className="bg-gradient-to-r from-purple-600/20 to-cyan-600/20 backdrop-blur-lg border-white/20 p-8 sm:p-12">
              <div className="flex flex-col lg:flex-row items-center gap-8">
                <div className="flex-shrink-0">
                  <div className={`w-20 h-20 rounded-full bg-gradient-to-r ${steps[activeStep].color} flex items-center justify-center text-white mb-4`}>
                    {steps[activeStep].icon}
                  </div>
                </div>
                
                <div className="flex-1">
                  <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
                    {steps[activeStep].title}
                  </h2>
                  <p className="text-lg text-gray-300 mb-6 leading-relaxed">
                    {steps[activeStep].description}
                  </p>
                  
                  <div className="space-y-3">
                    {steps[activeStep].details.map((detail, index) => (
                      <div key={index} className="flex items-start gap-3">
                        <ChevronRight className="w-5 h-5 text-purple-400 mt-0.5 flex-shrink-0" />
                        <span className="text-gray-300">{detail}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </Card>
        </motion.div>


        {/* Features */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.5 }}
          className="mb-16"
        >
          <h2 className="text-3xl sm:text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-400 mb-12 text-center">
            Why Choose XITO Protocol?
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <Card key={index} className="bg-white/10 backdrop-blur-lg border-white/20 p-8 text-center h-full">
                  <div className="text-cyan-400 mb-4 flex justify-center">{feature.icon}</div>
                  <h3 className="text-xl font-bold text-white mb-4">{feature.title}</h3>
                  <p className="text-gray-300 leading-relaxed">{feature.description}</p>
                </Card>
            ))}
          </div>
        </motion.div>

        {/* Call to Action */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.6 }}
          className="text-center"
        >
          <Card className="bg-gradient-to-r from-purple-600/20 to-cyan-600/20 backdrop-blur-lg border-white/20 p-8 sm:p-12">
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-6">
              Ready to Start Earning?
            </h2>
            <p className="text-lg text-gray-300 mb-8 max-w-3xl mx-auto">
              Join thousands of community members who are already earning points 
              and building the future of DeFi together.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <a
                href="/"
                className="bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-700 hover:to-cyan-700 text-white font-bold px-8 py-4 rounded-lg transition-all duration-300 text-lg"
              >
                Connect Wallet Now
              </a>
              <a
                href="/faq"
                className="bg-white/10 hover:bg-white/20 text-white font-bold px-8 py-4 rounded-lg transition-all duration-300 text-lg border border-white/20"
              >
                Have Questions?
              </a>
            </div>
          </Card>
        </motion.div>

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

export default HowItWorks;
