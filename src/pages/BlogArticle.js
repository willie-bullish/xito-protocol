import React, { useState, useEffect } from 'react';
import { Card } from '../components/ui/card';
import { motion } from 'framer-motion';
import { useNavigate, useParams } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { ArrowLeft } from 'lucide-react';
import blogAPI from '../services/blogAPI';

const BlogArticle = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const [article, setArticle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Scroll to top when component mounts
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  // Fetch individual article
  useEffect(() => {
    const fetchArticle = async () => {
      try {
        setLoading(true);
        const response = await blogAPI.getPost(id);
        if (response.success) {
          setArticle(response.data);
        } else {
          setError('Article not found');
        }
      } catch (err) {
        console.error('Error fetching article:', err);
        setError('Failed to load article');
        // Fallback to hardcoded article if API fails
        const hardcodedArticles = [
          {
            id: 1,
            title: "Understanding DeFi on Solana: A Complete Guide",
            excerpt: "Learn how Solana's high-speed, low-cost blockchain is revolutionizing decentralized finance and why XITO Protocol is leading the charge in the Solana ecosystem.",
            content: "Solana has emerged as one of the most promising blockchains for DeFi applications due to its unique combination of high throughput, low fees, and fast finality. Unlike Ethereum, which can process around 15 transactions per second, Solana can handle up to 65,000 transactions per second with sub-second finality. This makes it ideal for DeFi applications that require high-frequency trading and real-time interactions. XITO Protocol leverages these advantages to create a seamless user experience for our community members.\n\n## Why Solana for DeFi?\n\nSolana's architecture provides several key advantages for DeFi applications:\n\n- **High Throughput**: Process thousands of transactions per second\n- **Low Fees**: Transaction costs are fractions of a penny\n- **Fast Finality**: Near-instant transaction confirmation\n- **Scalability**: Can handle growing user bases without congestion\n\n## XITO Protocol's Approach\n\nXITO Protocol is built specifically for Solana's ecosystem, taking advantage of these technical benefits to create a more accessible and efficient DeFi experience. Our community-driven approach ensures that users can participate in the ecosystem without the high costs and slow transactions that plague other blockchains.\n\n## The Future of DeFi\n\nAs Solana continues to grow and mature, we expect to see even more innovative DeFi applications. XITO Protocol is positioned to be at the forefront of this revolution, providing our community with cutting-edge tools and opportunities in the decentralized finance space.",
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
            content: "Traditional DeFi protocols often suffer from governance issues and lack of community engagement. XITO Protocol addresses these challenges by implementing a community-driven approach where every participant's actions directly impact the protocol's development. Our point system ensures that active community members are rewarded proportionally, creating a more equitable and engaged ecosystem.\n\n## The Problem with Traditional Protocols\n\nMost DeFi protocols today are controlled by a small group of developers or token holders, leading to:\n\n- Centralized decision-making\n- Limited community input\n- Unequal reward distribution\n- Lack of transparency\n\n## XITO's Solution\n\nXITO Protocol flips this model by:\n\n- **Community Governance**: All major decisions are made by the community\n- **Transparent Operations**: Every action is visible and verifiable\n- **Fair Rewards**: Participation directly correlates with rewards\n- **Inclusive Design**: Anyone can contribute and benefit\n\n## Building the Future\n\nWe believe that the future of DeFi lies in truly decentralized, community-driven protocols. XITO Protocol is our contribution to this vision, creating a model that others can follow and improve upon.",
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
            content: "The key to maximizing your XITO airdrop allocation lies in understanding our point system and participating strategically. Focus on high-value activities like referring quality community members, maintaining consistent social media engagement, and participating in protocol governance. Remember, quality participation often yields better results than quantity.\n\n## Strategic Participation\n\nHere are the most effective strategies for maximizing your allocation:\n\n### 1. Early Engagement\n- Join the community as early as possible\n- Complete all initial setup tasks\n- Start building your reputation early\n\n### 2. Consistent Activity\n- Daily check-ins and interactions\n- Regular social media engagement\n- Active participation in discussions\n\n### 3. Quality Referrals\n- Focus on referring engaged users\n- Help new members get started\n- Build a strong referral network\n\n### 4. Community Leadership\n- Participate in governance discussions\n- Help other community members\n- Contribute valuable content and insights\n\n## Long-term Thinking\n\nRemember that XITO Protocol is designed for long-term success. The most successful participants are those who think beyond just the airdrop and focus on building a sustainable, engaged community.",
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
            content: "While Ethereum remains the dominant smart contract platform, Solana offers several advantages for DeFi applications. Lower transaction costs, faster settlement times, and higher throughput make Solana ideal for our community-driven protocol. The Solana ecosystem is also growing rapidly, with increasing developer adoption and institutional interest.\n\n## Technical Comparison\n\n### Transaction Speed\n- **Ethereum**: ~15 TPS\n- **Solana**: ~65,000 TPS\n\n### Transaction Costs\n- **Ethereum**: $5-50+ per transaction\n- **Solana**: $0.00025 per transaction\n\n### Finality Time\n- **Ethereum**: 6+ minutes\n- **Solana**: <1 second\n\n## Why Solana for XITO Protocol\n\n### 1. Cost Efficiency\nOur community members can participate without worrying about high gas fees, making DeFi accessible to everyone.\n\n### 2. Speed\nFast transactions mean better user experience and more responsive applications.\n\n### 3. Scalability\nSolana can handle our growing community without performance degradation.\n\n### 4. Developer Ecosystem\nRich tooling and growing developer community make it easier to build and maintain our protocol.\n\n## The Future\n\nAs both networks continue to evolve, we believe Solana's technical advantages make it the better choice for community-driven DeFi protocols like XITO.",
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
            content: "Successful airdrop participants often share common characteristics: they're early adopters, they engage authentically with the community, and they understand the long-term value proposition. XITO Protocol rewards these behaviors through our comprehensive point system, ensuring that genuine community members are properly recognized and rewarded.\n\n## Common Traits of Successful Participants\n\n### 1. Early Adoption\nSuccessful participants join projects early, often before they become mainstream. This early engagement shows genuine interest and commitment.\n\n### 2. Authentic Engagement\nRather than just going through the motions, successful participants genuinely engage with the community, share valuable insights, and help others.\n\n### 3. Long-term Thinking\nThey understand that airdrops are just the beginning of a longer journey with the protocol and community.\n\n### 4. Quality over Quantity\nInstead of trying to maximize every possible point, they focus on meaningful contributions that add real value.\n\n## Building a Strong Community\n\nXITO Protocol's design encourages these positive behaviors by:\n\n- Rewarding early adopters with higher allocations\n- Recognizing quality contributions over quantity\n- Creating opportunities for meaningful engagement\n- Building a culture of mutual support and collaboration\n\n## The XITO Advantage\n\nOur protocol is designed to attract and reward the kind of participants who build strong, sustainable communities. This creates a positive feedback loop where quality participants attract more quality participants.",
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
            content: "Sustainability in DeFi requires careful balance between incentives and long-term value creation. XITO Protocol's model ensures that early participants are rewarded while maintaining incentives for continued engagement. Our tokenomics are designed to create value for all stakeholders, from individual users to institutional partners.\n\n## The Sustainability Challenge\n\nMany DeFi protocols struggle with sustainability because they:\n\n- Focus only on short-term incentives\n- Don't create lasting value for participants\n- Lack mechanisms for continued engagement\n- Have unsustainable tokenomics\n\n## XITO's Sustainable Model\n\n### 1. Balanced Incentives\nWe reward early participants while ensuring new members can still benefit from joining later.\n\n### 2. Long-term Value Creation\nOur protocol creates ongoing value through governance, community building, and ecosystem development.\n\n### 3. Sustainable Tokenomics\nOur token distribution and economic model are designed for long-term success.\n\n### 4. Community Ownership\nAs the community grows, ownership and control gradually shift to community members.\n\n## Building for the Future\n\nXITO Protocol isn't just about the initial airdrop - it's about building a sustainable ecosystem that will continue to provide value for years to come. Our community-driven approach ensures that the protocol evolves with the needs and desires of its participants.\n\n## Join the Movement\n\nBy participating in XITO Protocol, you're not just earning tokens - you're helping to build the future of community-driven DeFi. Every action you take contributes to a more sustainable, equitable, and innovative financial ecosystem.",
            readTime: "6 min read",
            category: "Sustainability",
            date: "January 15, 2025",
            author: "XITO Team",
            image: "🌱"
          }
        ];
        
        const foundArticle = hardcodedArticles.find(article => article.id === parseInt(id));
        if (foundArticle) {
          setArticle(foundArticle);
        } else {
          setError('Article not found');
        }
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      fetchArticle();
    }
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-t-2 border-white mx-auto mb-4"></div>
          <div className="text-white text-xl">Loading article...</div>
        </div>
      </div>
    );
  }

  if (error || !article) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-400 text-xl mb-4">Article not found</div>
          <button 
            onClick={() => navigate('/blog')}
            className="text-purple-400 hover:text-purple-300 transition-colors duration-300"
          >
            ← Back to Blog
          </button>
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
      <div className="relative z-1 w-full max-w-4xl mx-auto px-4 sm:px-6 py-8 mt-28 sm:mt-32">

        {/* Article Header */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="mb-12"
        >
          {/* Category and Date */}
          <div className="flex items-center justify-between mb-6">
            <span className="text-sm font-medium text-purple-400 bg-purple-400/20 px-3 py-1 rounded-full">
              {article.category}
            </span>
            <span className="text-sm text-gray-400">{article.date}</span>
          </div>

          {/* Image/Icon */}
          <div className="mb-8 text-center">
            {article.image && (article.image.startsWith('http') || article.image.startsWith('/storage/')) ? (
              <img 
                src={article.image.startsWith('/storage/') ? `https://api.xito.fun${article.image}` : article.image}
                alt={article.title}
                className="max-w-full h-auto max-h-96 mx-auto rounded-lg shadow-lg"
                onLoad={() => {
                  console.log('✅ Article image loaded successfully:', article.image);
                }}
                onError={(e) => {
                  console.error('❌ Article image failed to load:', article.image);
                  console.error('❌ Error details:', e);
                  e.target.style.display = 'none';
                }}
              />
            ) : (
              <div className="text-6xl">{article.image}</div>
            )}
          </div>
          
          {/* Title */}
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 via-pink-400 to-cyan-400 mb-8 leading-tight text-center">
            {article.title}
          </h1>
          
          {/* Author and Read Time */}
          <div className="flex items-center gap-4 text-lg text-gray-400 mb-12 text-left">
            <span>By {article.author}</span>
            <span>•</span>
            <span>{article.readTime}</span>
          </div>
        </motion.div>

        {/* Article Content */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.4 }}
          className="mb-16"
        >
          <div className="prose prose-invert max-w-none text-left">
            <div className="text-base text-gray-200 leading-relaxed whitespace-pre-line font-light text-left">
              {article.content}
            </div>
          </div>
        </motion.div>

        {/* Back to Blog Button */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.6 }}
          className="text-center border-t border-white/10 pt-12"
        >
          <button
            onClick={() => navigate('/blog')}
            className="inline-flex items-center text-purple-400 hover:text-purple-300 transition-colors duration-300 text-lg font-medium"
          >
            <ArrowLeft className="w-5 h-5 mr-2" />
            Back to All Articles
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

export default BlogArticle;
