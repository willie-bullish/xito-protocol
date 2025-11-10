import React, { useState, useEffect } from 'react';
import { Card } from '../components/ui/card';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import blogAPI from '../services/blogAPI';

const Blog = () => {
  const navigate = useNavigate();
  const [blogPosts, setBlogPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Scroll to top when component mounts
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  // Fetch blog posts from API
  useEffect(() => {
    const fetchPosts = async () => {
      try {
        setLoading(true);
        console.log('🔍 Fetching blog posts from API...');
        const response = await blogAPI.getPosts();
        console.log('🔍 API response:', response);
        if (response.success) {
          console.log('🔍 Setting blog posts from API:', response.data);
          setBlogPosts(response.data);
        } else {
          console.log('🔍 API returned success: false');
          setError('Failed to fetch blog posts');
        }
      } catch (err) {
        console.error('🔍 Error fetching blog posts:', err);
        setError('Failed to load blog posts');
        // Fallback to hardcoded posts if API fails
        setBlogPosts([
    {
      id: 1,
      title: "Understanding DeFi on Solana: A Complete Guide",
      excerpt: "Learn how Solana's high-speed, low-cost blockchain is revolutionizing decentralized finance and why XITO Protocol is leading the charge in the Solana ecosystem.",
      content: "Solana has emerged as one of the most promising blockchains for DeFi applications due to its unique combination of high throughput, low fees, and fast finality. Unlike Ethereum, which can process around 15 transactions per second, Solana can handle up to 65,000 transactions per second with sub-second finality. This makes it ideal for DeFi applications that require high-frequency trading and real-time interactions. XITO Protocol leverages these advantages to create a seamless user experience for our community members.",
      readTime: "5 min read",
      category: "Education",
      date: "January 25, 2025",
      author: "XITO Team",
      image: "🔗"
    },
    {
      id: 2,
      title: "The Future of Community-Driven Protocols",
      excerpt: "Discover how XITO Protocol is pioneering a new model where community participation directly influences protocol development and rewards distribution.",
      content: "Traditional DeFi protocols often suffer from governance issues and lack of community engagement. XITO Protocol addresses these challenges by implementing a community-driven approach where every participant's actions directly impact the protocol's development. Our point system ensures that active community members are rewarded proportionally, creating a more equitable and engaged ecosystem.",
      readTime: "7 min read",
      category: "Technology",
      date: "January 23, 2025",
      author: "XITO Team",
      image: "⚡"
    },
    {
      id: 3,
      title: "Maximizing Your Airdrop Allocation: Tips & Strategies",
      excerpt: "Get expert tips on how to maximize your $XITO token allocation through strategic participation in the protocol's reward system.",
      content: "The key to maximizing your XITO airdrop allocation lies in understanding our point system and participating strategically. Focus on high-value activities like referring quality community members, maintaining consistent social media engagement, and participating in protocol governance. Remember, quality participation often yields better results than quantity.",
      readTime: "4 min read",
      category: "Strategy",
      date: "January 21, 2025",
      author: "XITO Team",
      image: "🎯"
    },
    {
      id: 4,
      title: "Solana vs Ethereum: Why We Chose Solana",
      excerpt: "An in-depth comparison of Solana and Ethereum, explaining why XITO Protocol chose Solana as its foundation for the next generation of DeFi.",
      content: "While Ethereum remains the dominant smart contract platform, Solana offers several advantages for DeFi applications. Lower transaction costs, faster settlement times, and higher throughput make Solana ideal for our community-driven protocol. The Solana ecosystem is also growing rapidly, with increasing developer adoption and institutional interest.",
      readTime: "6 min read",
      category: "Analysis",
      date: "January 19, 2025",
      author: "XITO Team",
      image: "⚖️"
    },
    {
      id: 5,
      title: "The Psychology of Airdrop Participation",
      excerpt: "Understanding the behavioral patterns that lead to successful airdrop participation and community building.",
      content: "Successful airdrop participants often share common characteristics: they're early adopters, they engage authentically with the community, and they understand the long-term value proposition. XITO Protocol rewards these behaviors through our comprehensive point system, ensuring that genuine community members are properly recognized and rewarded.",
      readTime: "5 min read",
      category: "Psychology",
      date: "January 17, 2025",
      author: "XITO Team",
      image: "🧠"
    },
    {
      id: 6,
      title: "Building Sustainable DeFi Communities",
      excerpt: "How XITO Protocol is creating a sustainable model for community-driven DeFi that benefits all participants.",
      content: "Sustainability in DeFi requires careful balance between incentives and long-term value creation. XITO Protocol's model ensures that early participants are rewarded while maintaining incentives for continued engagement. Our tokenomics are designed to create value for all stakeholders, from individual users to institutional partners.",
      readTime: "6 min read",
      category: "Sustainability",
      date: "January 15, 2025",
      author: "XITO Team",
      image: "🌱"
    }
        ]);
      } finally {
        setLoading(false);
      }
    };

    fetchPosts();
  }, []);

  const categories = ["All", "Education", "Technology", "Strategy", "Analysis", "Psychology", "Sustainability"];

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-t-2 border-white mx-auto mb-4"></div>
          <div className="text-white text-xl">Loading blog posts...</div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-400 text-xl mb-4">Error loading blog posts</div>
          <div className="text-gray-400">{error}</div>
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
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="text-center mb-12"
        >
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-purple-400 via-pink-400 to-cyan-400 mb-4">
            XITO BLOG
          </h1>
          <p className="text-xl text-gray-300 max-w-3xl mx-auto">
            Insights, analysis, and updates about DeFi, Solana, and the future of community-driven protocols
          </p>
        </motion.div>

        {/* Category Filter */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="flex flex-wrap justify-center gap-3 mb-12"
        >
          {categories.map((category) => (
            <button
              key={category}
              className="px-4 py-2 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-white hover:bg-white/20 transition-all duration-300"
            >
              {category}
            </button>
          ))}
        </motion.div>

        {/* Blog Posts Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {blogPosts.map((post, index) => (
            <motion.div
              key={post.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: index * 0.1 }}
            >
              <Card className="bg-white/10 backdrop-blur-lg border-white/20 p-6 h-full relative overflow-hidden">
                <div>
                    {/* Category and Date */}
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-xs font-medium text-purple-400 bg-purple-400/20 px-3 py-1 rounded-full">
                        {post.category}
                      </span>
                      <span className="text-xs text-gray-400">{post.date}</span>
                    </div>

                    {/* Image/Icon */}
                    <div className="mb-4">
                      {post.image && (post.image.startsWith('http') || post.image.startsWith('/storage/')) ? (
                        <img 
                          src={post.image.startsWith('/storage/') ? `https://api.xito.fun${post.image}` : post.image}
                          alt={post.title}
                          className="w-full h-32 object-cover rounded-lg shadow-md"
                          onLoad={() => {
                            console.log('✅ Image loaded successfully:', post.image);
                          }}
                          onError={(e) => {
                            console.error('❌ Image failed to load:', post.image);
                            console.error('❌ Error details:', e);
                            e.target.style.display = 'none';
                          }}
                        />
                      ) : (
                        <div className="text-4xl">{post.image}</div>
                      )}
                    </div>
                    
                    {/* Title */}
                    <h3 className="text-xl font-bold text-white mb-3">
                      {post.title}
                    </h3>
                    
                    {/* Excerpt */}
                    <p className="text-gray-300 text-sm mb-4 leading-relaxed">
                      {post.excerpt}
                    </p>

                    {/* Author and Read Time */}
                    <div className="flex items-center justify-between text-xs text-gray-400 mb-4">
                      <span>By {post.author}</span>
                      <span>{post.readTime}</span>
                    </div>
                    
                    {/* Read More Button */}
                    <button 
                      onClick={() => navigate(`/blog/${post.id}`)}
                      className="flex items-center text-purple-400 hover:text-purple-300 text-sm font-medium transition-colors duration-300"
                    >
                      <span>Read More</span>
                      <svg className="w-4 h-4 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </button>
                  </div>
                </Card>
            </motion.div>
          ))}
        </div>

        {/* Load More Button */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.5 }}
          className="text-center mt-12"
        >
          <button className="bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-700 hover:to-cyan-700 text-white font-bold px-8 py-3 rounded-lg transition-all duration-300 border border-white/20 hover:border-purple-400/50">
            Load More Articles
          </button>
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

export default Blog;
