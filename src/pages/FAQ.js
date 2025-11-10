import React, { useState } from 'react';
import { Card } from '../components/ui/card';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { ChevronDown, ChevronUp } from 'lucide-react';

const FAQ = () => {
  const navigate = useNavigate();
  const [openItems, setOpenItems] = useState(new Set());

  // Scroll to top when component mounts
  React.useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const toggleItem = (index) => {
    const newOpenItems = new Set(openItems);
    if (newOpenItems.has(index)) {
      newOpenItems.delete(index);
    } else {
      newOpenItems.add(index);
    }
    setOpenItems(newOpenItems);
  };

  const faqData = [
    {
      category: "General",
      questions: [
        {
          question: "What is XITO Protocol?",
          answer: "XITO Protocol is the first community-driven, all-in-one DeFi protocol on Solana that rewards users for their participation and engagement in the ecosystem. We're building a sustainable model where community members earn points through various activities and receive $XITO token allocations based on their participation level."
        },
        {
          question: "How is XITO different from other DeFi protocols?",
          answer: "Unlike traditional DeFi protocols that focus solely on financial products, XITO Protocol emphasizes community engagement and participation. Our point system rewards users for social media engagement, referrals, and community activities, creating a more inclusive and sustainable ecosystem."
        },
        {
          question: "Is XITO Protocol safe to use?",
          answer: "Yes, XITO Protocol is built on Solana's secure blockchain infrastructure. We implement industry-standard security practices, conduct regular audits, and maintain transparent operations. All smart contracts are open-source and audited by reputable security firms."
        }
      ]
    },
    {
      category: "Airdrop & Rewards",
      questions: [
        {
          question: "How do I participate in the XITO airdrop?",
          answer: "To participate in the XITO airdrop, simply connect your Solana wallet to our platform, complete the verification process, and start earning points through various activities like social media engagement, referrals, and community participation."
        },
        {
          question: "How are points calculated?",
          answer: "Points are calculated based on your engagement level: Wallet connection (+100 points), Social media linking (+50 points each), Referrals (+100 points per referral), Daily check-ins (+10 points), and various community activities (+25-50 points each)."
        },
        {
          question: "When will the airdrop be distributed?",
          answer: "The airdrop registration period ends on September 30, 2025. Token distribution will occur shortly after the registration period closes, with exact dates announced through our official channels."
        },
        {
          question: "Is there a minimum wallet balance required?",
          answer: "No, there's no minimum wallet balance required to participate in the XITO airdrop. You just need a Solana wallet to connect to our platform and start earning points."
        },
        {
          question: "Can I increase my airdrop allocation?",
          answer: "Yes! You can increase your allocation by earning more points through referrals, consistent social media engagement, participating in community activities, and maintaining long-term engagement with the protocol."
        }
      ]
    },
    {
      category: "Technical",
      questions: [
        {
          question: "Which wallets are supported?",
          answer: "XITO Protocol supports all major Solana wallets including Phantom, Solflare, Backpack, and WalletConnect-compatible wallets. We're constantly adding support for new wallets based on community demand."
        },
        {
          question: "What are the transaction fees?",
          answer: "Transaction fees on Solana are extremely low, typically less than $0.01 per transaction. XITO Protocol doesn't charge any additional fees for participation or point earning activities."
        },
        {
          question: "Is my personal data secure?",
          answer: "Yes, we take data privacy seriously. We only collect necessary information for verification purposes and never share personal data with third parties. All data is encrypted and stored securely."
        },
        {
          question: "What happens if I lose access to my wallet?",
          answer: "Unfortunately, if you lose access to your wallet, we cannot recover your points or airdrop allocation. We strongly recommend backing up your wallet seed phrase and storing it securely offline."
        }
      ]
    },
    {
      category: "Community",
      questions: [
        {
          question: "How can I get involved in the community?",
          answer: "Join our Discord server, follow us on Twitter, participate in community discussions, share content about XITO Protocol, and refer friends to earn additional points and help grow our community."
        },
        {
          question: "Are there any community guidelines?",
          answer: "Yes, we have community guidelines that promote respectful interaction, constructive feedback, and positive engagement. Spam, harassment, or malicious behavior will result in account suspension."
        },
        {
          question: "How can I stay updated on XITO news?",
          answer: "Follow our official Twitter account @xito_protocol, join our Discord server, subscribe to our newsletter, and check our blog regularly for the latest updates and announcements."
        },
        {
          question: "Can I contribute to XITO Protocol development?",
          answer: "Yes! We welcome community contributions. You can contribute by reporting bugs, suggesting features, creating content, or even contributing code. Check our GitHub repository for more information."
        }
      ]
    }
  ];

  return (
    <div className="min-h-screen bg-black relative overflow-hidden">
      {/* Navigation */}
      <div className="relative z-[9999] w-full px-0 py-0">
        <Navbar />
      </div>

      {/* Main content */}
      <div className="relative z-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-8 mt-28 sm:mt-32">
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="text-center mb-12"
        >
              <h1 className="text-2xl xs:text-3xl sm:text-4xl md:text-5xl font-black bg-gradient-to-r from-purple-400 via-pink-400 to-cyan-400 bg-clip-text text-transparent text-center sm:text-left">
                FREQUENTLY ASKED QUESTIONS
              </h1>
          <p className="text-xl text-gray-300 max-w-3xl mx-auto">
            Find answers to common questions about XITO Protocol, airdrops, and how to maximize your rewards
          </p>
        </motion.div>

        {/* FAQ Categories */}
        <div className="space-y-12">
          {faqData.map((category, categoryIndex) => (
            <motion.div
              key={category.category}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: categoryIndex * 0.1 }}
            >
              <h2 className="text-2xl sm:text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-cyan-400 mb-6">
                {category.category}
              </h2>
              
              <div className="space-y-4">
                {category.questions.map((item, questionIndex) => {
                  const globalIndex = `${categoryIndex}-${questionIndex}`;
                  const isOpen = openItems.has(globalIndex);
                  
                  return (
                    <Card key={questionIndex} className="bg-white/10 backdrop-blur-lg border-white/20 overflow-hidden">
                        <button
                          onClick={() => toggleItem(globalIndex)}
                          className="w-full p-6 text-left"
                        >
                          <div className="flex items-center justify-between">
                            <h3 className="text-lg sm:text-xl font-bold text-white pr-4">
                              {item.question}
                            </h3>
                            <div className="flex-shrink-0">
                              {isOpen ? (
                                <ChevronUp className="w-5 h-5 text-purple-400" />
                              ) : (
                                <ChevronDown className="w-5 h-5 text-gray-400" />
                              )}
                            </div>
                          </div>
                        </button>
                        
                        {isOpen && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.3 }}
                            className="px-6 pb-6"
                          >
                            <div className="border-t border-white/10 pt-4">
                              <p className="text-gray-300 leading-relaxed">
                                {item.answer}
                              </p>
                            </div>
                          </motion.div>
                        )}
                      </Card>
                  );
                })}
              </div>
            </motion.div>
          ))}
        </div>

        {/* Contact Support */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.5 }}
          className="mt-16 text-center"
        >
          <Card className="bg-gradient-to-r from-purple-600/20 to-cyan-600/20 backdrop-blur-lg border-white/20 p-8">
            <h3 className="text-2xl font-bold text-white mb-4">
              Still have questions?
            </h3>
            <p className="text-gray-300 mb-6">
              Can't find what you're looking for? Our support team is here to help!
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <a
                href="https://discord.gg/tPWR8bEe3s"
                target="_blank"
                rel="noopener noreferrer"
                className="bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-700 hover:to-cyan-700 text-white font-bold px-6 py-3 rounded-lg transition-all duration-300"
              >
                Join Discord
              </a>
              <a
                href="https://twitter.com/xito_protocol"
                target="_blank"
                rel="noopener noreferrer"
                className="bg-white/10 hover:bg-white/20 text-white font-bold px-6 py-3 rounded-lg transition-all duration-300 border border-white/20"
              >
                Contact on Twitter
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

export default FAQ;
