import React, { useEffect } from 'react';
import { safeConsole } from './utils/console';

const TelegramAuth = () => {
  useEffect(() => {
    safeConsole.log('🔥 Telegram Auth component loaded');
    
    const urlParams = new URLSearchParams(window.location.search);
    const state = urlParams.get('state');
    safeConsole.log('State parameter:', state);
    
    if (!state) {
      safeConsole.error('❌ No state parameter found');
      return;
    }
    
    // Build callback URL
    const apiBaseUrl = window.location.origin.replace('xito.fun', 'api.xito.fun');
    const callbackUrl = `${apiBaseUrl}/api/telegram/callback?state=${state}`;
    safeConsole.log('🎯 Callback URL:', callbackUrl);
    
    // Load Telegram widget
    const loadTelegramWidget = () => {
      const container = document.getElementById('telegram-widget-container');
      if (!container) return;
      
      // Clear any existing content
      container.innerHTML = '';
      
      // Create script element
      const script = document.createElement('script');
      script.async = true;
      script.src = 'https://telegram.org/js/telegram-widget.js?22';
      script.setAttribute('data-telegram-login', 'xito_protocol_bot'); // Your bot username
      script.setAttribute('data-size', 'large');
      script.setAttribute('data-auth-url', callbackUrl);
      script.setAttribute('data-request-access', 'write');
      script.setAttribute('data-lang', 'en');
      
      script.onload = () => safeConsole.log('✅ Telegram widget loaded');
      script.onerror = () => safeConsole.error('❌ Failed to load Telegram widget');
      
      container.appendChild(script);
    };
    
    // Load widget after a short delay to ensure DOM is ready
    setTimeout(loadTelegramWidget, 100);
  }, []);

  return (
    <div style={{
      margin: 0,
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", "Roboto", "Oxygen", "Ubuntu", "Cantarell", "Fira Sans", "Droid Sans", "Helvetica Neue", sans-serif',
      WebkitFontSmoothing: 'antialiased',
      MozOsxFontSmoothing: 'grayscale',
      background: '#000000',
      backgroundImage: 'radial-gradient(circle at center, #1a1a1a 0%, #000000 100%)',
      position: 'relative',
      overflowX: 'hidden',
      color: 'white',
      minHeight: '100vh',
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      padding: '20px',
    }}>
      {/* Black shining effects */}
      <div style={{
        content: '',
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'linear-gradient(135deg, rgba(40, 40, 40, 0.3) 0%, rgba(0, 0, 0, 0) 50%, rgba(40, 40, 40, 0.3) 100%)',
        pointerEvents: 'none',
        zIndex: 1,
      }} />
      
      <div style={{
        content: '',
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'radial-gradient(ellipse at 50% 0%, rgba(255, 255, 255, 0.1) 0%, rgba(0, 0, 0, 0) 70%)',
        pointerEvents: 'none',
        zIndex: 2,
      }} />

      <div style={{
        position: 'relative',
        zIndex: 10,
        textAlign: 'center',
        maxWidth: '500px',
        width: '100%',
        backdropFilter: 'blur(20px)',
        background: 'rgba(255, 255, 255, 0.1)',
        border: '1px solid rgba(255, 255, 255, 0.2)',
        borderRadius: '1rem',
        padding: '2rem',
        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
      }}>
        <h1 style={{
          fontSize: '2rem',
          fontWeight: 'bold',
          marginBottom: '1.5rem',
          background: 'linear-gradient(to right, #a855f7, #06b6d4)',
          WebkitBackgroundClip: 'text',
          backgroundClip: 'text',
          color: 'transparent',
          lineHeight: '1.2',
        }}>
          Connect Telegram Account
        </h1>
        
        <p style={{
          color: 'rgba(255, 255, 255, 0.8)',
          marginBottom: '2rem',
          lineHeight: '1.6',
          fontSize: '1.1rem',
        }}>
          Click the button below to connect your Telegram account to your $XITO Protocol profile.
        </p>
        
        <div 
          id="telegram-widget-container"
          style={{
            margin: '2rem 0',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            minHeight: '60px',
          }}
        >
          <div style={{
            color: 'rgba(255, 255, 255, 0.6)',
            fontStyle: 'italic',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.5rem',
          }}>
            <div style={{
              width: '20px',
              height: '20px',
              border: '2px solid rgba(255, 255, 255, 0.3)',
              borderTop: '2px solid #a855f7',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite',
            }} />
            Loading Telegram Login Widget...
          </div>
        </div>
        
        <p style={{
          color: 'rgba(255, 255, 255, 0.8)',
          marginBottom: '0',
          lineHeight: '1.6',
          fontSize: '1rem',
        }}>
          After connecting, this window will close automatically and your account will be updated.
        </p>
      </div>
      
      <style>
        {`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        `}
      </style>
    </div>
  );
};

export default TelegramAuth;