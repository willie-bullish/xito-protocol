import React from "react";
import "./App.css";
import "./components/animations.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AppProvider } from "./contexts/AppContext";
import { Toaster } from "./components/ui/toaster";
import WaitlistLanding from "./components/WaitlistLanding";
import Dashboard from "./components/Dashboard";
import AdminDashboard from "./components/AdminDashboard";
import TelegramAuth from "./TelegramAuth";
import Wallet from "./components/Wallet";
import XitoAI from "./components/XitoAI";
import Launchpad from "./components/Launchpad";
import Games from "./components/Games";
import Tetris from "./components/games/Tetris";
import Sudoku from "./components/games/Sudoku";
import Solitaire from "./components/games/Solitaire";
import UFO1974 from "./components/games/UFO1974";
import Blog from "./pages/Blog";
import BlogArticle from "./pages/BlogArticle";
import FAQ from "./pages/FAQ";
import About from "./pages/About";
import HowItWorks from "./pages/HowItWorks";
import InviteContest from "./pages/InviteContest";
import { ConnectionProvider, WalletProvider } from '@solana/wallet-adapter-react';
import { WalletModalProvider } from '@solana/wallet-adapter-react-ui';
import { PhantomWalletAdapter } from '@solana/wallet-adapter-wallets';
import { SolflareWalletAdapter } from '@solana/wallet-adapter-wallets';
import { WalletConnectWalletAdapter } from '@solana/wallet-adapter-walletconnect';
import { clusterApiUrl } from '@solana/web3.js';
import '@solana/wallet-adapter-react-ui/styles.css';

// Define separate wallet arrays for mobile and desktop
// Mobile wallets - intentionally empty to hide wallet options on mobile
const mobileWallets = [];

// Desktop wallets - full set of options for desktop users
const desktopWallets = [
  new PhantomWalletAdapter(),
  new SolflareWalletAdapter(),
  new WalletConnectWalletAdapter({ network: 'mainnet-beta' }),
];

// More reliable mobile detection function
const isMobileDevice = () => {
  if (typeof window === 'undefined') return false;
  
  const userAgent = window.navigator.userAgent || window.navigator.vendor || window.opera;
  return (/android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini|mobile|tablet|ipad|android|android 3.0|xoom|sch-i800|playbook|tablet|kindle/i.test(userAgent));
};

function App() {
  const endpoint = clusterApiUrl('mainnet-beta');
  const isMobile = isMobileDevice();
  
  // Use empty array for mobile, full array for desktop
  const wallets = isMobile ? [] : desktopWallets;
  
  return (
    <div className="App">
      <ConnectionProvider endpoint={endpoint}>
        <WalletProvider wallets={wallets} autoConnect>
          <WalletModalProvider>
            <BrowserRouter>
              <AppProvider>
                        <Routes>
          <Route path="/" element={<WaitlistLanding />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/telegram-auth" element={<TelegramAuth />} />
          <Route path="/wallet" element={<Wallet />} />
          <Route path="/xito-ai" element={<XitoAI />} />
          <Route path="/launchpad" element={<Launchpad />} />
          <Route path="/games" element={<Games />} />
          <Route path="/games/tetris" element={<Tetris />} />
          <Route path="/games/sudoku" element={<Sudoku />} />
          <Route path="/games/solitaire" element={<Solitaire />} />
          <Route path="/games/ufo1974" element={<UFO1974 />} />
          <Route path="/blog" element={<Blog />} />
          <Route path="/blog/:id" element={<BlogArticle />} />
          <Route path="/faq" element={<FAQ />} />
          <Route path="/about" element={<About />} />
          <Route path="/how-it-works" element={<HowItWorks />} />
          <Route path="/invite-contest" element={<InviteContest />} />
        </Routes>
                <Toaster />
              </AppProvider>
            </BrowserRouter>
          </WalletModalProvider>
        </WalletProvider>
      </ConnectionProvider>
    </div>
  );
}

export default App;