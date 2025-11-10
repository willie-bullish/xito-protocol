import React from 'react';
import { Card } from '../components/ui/card';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { Users, Zap, Shield, Globe, Target, Heart } from 'lucide-react';

const About = () => {
  const navigate = useNavigate();
  
  // Scroll to top when component mounts
  React.useEffect(() => {
    window.scrollTo(0, 0);
  }, []);
  
  const values = [
    {
      icon: <Users className="w-8 h-8" />,
      title: "Community First",
      description: "We believe that the best protocols are built by and for the community. Every decision we make prioritizes our community's needs and feedback."
    },
    {
      icon: <Zap className="w-8 h-8" />,
      title: "Innovation",
      description: "We're constantly pushing the boundaries of what's possible in DeFi, creating new ways for users to earn and participate in the ecosystem."
    },
    {
      icon: <Shield className="w-8 h-8" />,
      title: "Security",
      description: "Your safety is our top priority. We implement industry-leading security practices and conduct regular audits to protect our users."
    },
    {
      icon: <Globe className="w-8 h-8" />,
      title: "Accessibility",
      description: "DeFi should be accessible to everyone. We're building tools and interfaces that make complex financial products simple to use."
    },
    {
      icon: <Target className="w-8 h-8" />,
      title: "Transparency",
      description: "We maintain complete transparency in our operations, from tokenomics to governance decisions, ensuring our community is always informed."
    },
    {
      icon: <Heart className="w-8 h-8" />,
      title: "Sustainability",
      description: "We're building for the long term, creating sustainable economic models that benefit all participants in the XITO ecosystem."
    }
  ];

  const team = [
    {
      name: "Alex Chen",
      role: "Founder & CEO",
      description: "Former DeFi researcher with 5+ years in blockchain technology. Led development of several successful DeFi protocols.",
      image: "👨‍💼"
    },
    {
      name: "Sarah Johnson",
      role: "CTO",
      description: "Solana expert and smart contract developer. Previously worked at major blockchain companies building scalable DeFi solutions.",
      image: "👩‍💻"
    },
    {
      name: "Marcus Rodriguez",
      role: "Head of Community",
      description: "Community building specialist with extensive experience in crypto communities. Passionate about user engagement and growth.",
      image: "👨‍🎨"
    },
    {
      name: "Dr. Emily Watson",
      role: "Head of Security",
      description: "Cybersecurity expert with PhD in Computer Science. Ensures XITO Protocol maintains the highest security standards.",
      image: "👩‍🔬"
    }
  ];

  const milestones = [
    {
      year: "2025 Q2",
      title: "Protocol Conception",
      description: "Initial research and development of XITO Protocol concept, focusing on community-driven DeFi solutions."
    },
    {
      year: "2025 Q3",
      title: "Beta Launch",
      description: "Launch of XITO Protocol beta with core features including wallet connection, point system, and basic rewards."
    },
    {
      year: "2025 Q3",
      title: "Community Growth",
      description: "Expansion of community features, social media integration, and referral system implementation."
    },
    {
      year: "2025 Q3/Q4",
      title: "Token Launch",
      description: "Official launch of $XITO token with airdrop distribution to eligible and XITOFIED community members."
    },
    {
      year: "2025 Q4 and beyond",
      title: "Ecosystem Expansion",
      description: "Introduction of advanced DeFi features, governance mechanisms, and partnerships with other protocols."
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
        {/* Hero Section */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="text-center mb-16"
        >
              <h1 className="text-2xl xs:text-3xl sm:text-4xl md:text-5xl font-black bg-gradient-to-r from-purple-400 via-pink-400 to-cyan-400 bg-clip-text text-transparent text-center sm:text-left">
                ABOUT XITO PROTOCOL
              </h1>
          <p className="text-xl text-gray-300 max-w-4xl mx-auto leading-relaxed">
            We're revolutionizing DeFi by putting community at the center of everything we do. 
            XITO Protocol is more than just another DeFi platform – it's a movement towards 
            a more inclusive, sustainable, and community-driven financial future.
          </p>
        </motion.div>

        {/* Mission Statement */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="mb-16"
        >
          <Card className="bg-gradient-to-r from-purple-600/20 to-cyan-600/20 backdrop-blur-lg border-white/20 p-8 sm:p-12">
             <h2 className="text-3xl sm:text-4xl font-bold text-white mb-6 text-center">
              Our Mission
            </h2>
            <p className="text-lg text-gray-300 text-center leading-relaxed max-w-4xl mx-auto">
              To democratize access to DeFi by creating a community-driven protocol that rewards 
              participation, fosters innovation, and builds sustainable value for all stakeholders. 
              We believe that the future of finance lies in the hands of the community, not just 
              a select few institutions.
            </p>
          </Card>
        </motion.div>

        {/* Values Section */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.3 }}
          className="mb-16"
        >
          <h2 className="text-3xl sm:text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-green-400 to-blue-400 mb-12 text-center">
            Our Values
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {values.map((value, index) => (
              <Card key={index} className="bg-white/10 backdrop-blur-lg border-white/20 p-6 h-full">
                  <div className="text-purple-400 mb-4">{value.icon}</div>
                  <h3 className="text-xl font-bold text-white mb-3">{value.title}</h3>
                  <p className="text-gray-300 leading-relaxed">{value.description}</p>
                </Card>
            ))}
          </div>
        </motion.div>

        {/* Roadmap Section */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.5 }}
          className="mb-16"
        >
          <h2 className="text-3xl sm:text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-pink-400 to-purple-400 mb-12 text-center">
            Our Roadmap
          </h2>
          <div className="space-y-8">
            {milestones.map((milestone, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, x: index % 2 === 0 ? -50 : 50 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.8, delay: 0.6 + index * 0.1 }}
              >
                <Card className="bg-white/10 backdrop-blur-lg border-white/20 p-6">
                    <div className="flex flex-col md:flex-row md:items-center gap-4">
                      <div className="flex-shrink-0">
                        <span className="text-2xl font-bold text-purple-400 bg-purple-400/20 px-4 py-2 rounded-lg">
                          {milestone.year}
                        </span>
                      </div>
                      <div className="flex-1">
                        <h3 className="text-xl font-bold text-white mb-2">{milestone.title}</h3>
                        <p className="text-gray-300 leading-relaxed">{milestone.description}</p>
                      </div>
                    </div>
                  </Card>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* Call to Action */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.7 }}
          className="text-center"
        >
          <Card className="bg-gradient-to-r from-purple-600/20 to-cyan-600/20 backdrop-blur-lg border-white/20 p-8 sm:p-12">
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-6">
              Join the XITO Revolution
            </h2>
            <p className="text-lg text-gray-300 mb-8 max-w-3xl mx-auto">
              Be part of the future of DeFi. Connect your wallet, start earning points, 
              and help us build a more inclusive financial ecosystem.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <a
                href="/"
                className="bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-700 hover:to-cyan-700 text-white font-bold px-8 py-4 rounded-lg transition-all duration-300 text-lg"
              >
                Get Started Now
              </a>
              <a
                href="/faq"
                className="bg-white/10 hover:bg-white/20 text-white font-bold px-8 py-4 rounded-lg transition-all duration-300 text-lg border border-white/20"
              >
                Learn More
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

export default About;
