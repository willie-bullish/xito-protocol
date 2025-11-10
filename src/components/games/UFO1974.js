import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { useApp } from '../../contexts/AppContext';
import { useToast } from '../../hooks/use-toast';
import { ArrowLeft, Zap, Target, Timer, Pause, Play, Plane } from 'lucide-react';
import { gamesAPI } from '../../services/api';

const UFO1974 = () => {
  const { user, signGameMessage } = useApp();
  const { toast } = useToast();
  const navigate = useNavigate();
  const { gameId } = useParams();

  // Add global CSS to disable text selection
  useEffect(() => {
    const style = document.createElement('style');
    style.textContent = `
      .ufo-game-container * {
        -webkit-user-select: none !important;
        -moz-user-select: none !important;
        -ms-user-select: none !important;
        user-select: none !important;
        -webkit-touch-callout: none !important;
        -webkit-tap-highlight-color: transparent !important;
      }
    `;
    document.head.appendChild(style);
    
    return () => {
      document.head.removeChild(style);
    };
  }, []);
  
  const canvasRef = useRef(null);
  const gameLoopRef = useRef();
  const lastTimeRef = useRef(0);
  
  const [gameStarted, setGameStarted] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [paused, setPaused] = useState(false);
  const [startTime, setStartTime] = useState(null);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [score, setScore] = useState(0);
  const [level, setLevel] = useState(1);
  const [lives, setLives] = useState(3);
  const [gameData, setGameData] = useState({
    startTime: null,
    gameDuration: 0,
    score: 0,
    level: 1,
    lives: 3,
    enemiesDestroyed: 0,
    shotsFired: 0,
    shotsHit: 0
  });

  // Game state
  const [player, setPlayer] = useState({ x: 400, y: 500, width: 40, height: 40, speed: 5 });
  const [bullets, setBullets] = useState([]);
  const [enemies, setEnemies] = useState([]);
  const [keys, setKeys] = useState({ left: false, right: false, up: false, down: false });
  const [lastShot, setLastShot] = useState(0);
  const [enemiesDestroyed, setEnemiesDestroyed] = useState(0);
  const [shotsFired, setShotsFired] = useState(0);
  const [shotsHit, setShotsHit] = useState(0);
  const [canvasHeight, setCanvasHeight] = useState(500);
  const [isAnimatingEntry, setIsAnimatingEntry] = useState(false);
  const [playsLeft, setPlaysLeft] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  // Game state hashing function (cryptographically secure)
  const generateGameStateHash = async (gameState) => {
    const stateString = JSON.stringify(gameState, Object.keys(gameState).sort());
    const encoder = new TextEncoder();
    const data = encoder.encode(stateString);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  };

  const CANVAS_WIDTH = 800;
  const CANVAS_HEIGHT = 500; // Desktop height
  const MOBILE_CANVAS_HEIGHT = 320; // Reduced height for mobile to fit controls
  const BULLET_SPEED = 15;
  const ENEMY_SPEED = 2;
  const SHOT_COOLDOWN = 100; // milliseconds - proper spacing between shots

  // Calculate score based on enemies destroyed
  const calculateScore = () => {
    if (enemiesDestroyed >= 500) return 100;
    if (enemiesDestroyed >= 300) return 50;
    if (enemiesDestroyed >= 200) return 40;
    if (enemiesDestroyed >= 100) return 20;
    return 0; // Less than 100 enemies = no points
  };

  useEffect(() => {
    if (gameStarted && !gameOver && !paused) {
      const timer = setInterval(() => {
        setElapsedTime(prev => prev + 1);
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [gameStarted, gameOver, paused]);

  // Check plays left on component mount
  useEffect(() => {
    const checkPlaysLeft = async () => {
      try {
        const response = await gamesAPI.checkPlaysLeft('ufo1974');
        setPlaysLeft(response.playsLeft);
      } catch (error) {
        console.error('Error checking plays left:', error);
      } finally {
        setIsLoading(false);
      }
    };
    checkPlaysLeft();
  }, []);

  // Handle responsive canvas height
  useEffect(() => {
    const updateCanvasHeight = () => {
      setCanvasHeight(window.innerWidth < 640 ? MOBILE_CANVAS_HEIGHT : CANVAS_HEIGHT);
    };

    updateCanvasHeight();
    window.addEventListener('resize', updateCanvasHeight);
    return () => window.removeEventListener('resize', updateCanvasHeight);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (!gameStarted || gameOver || paused) return;
      
      switch (e.code) {
        case 'ArrowLeft':
        case 'KeyA':
          e.preventDefault();
          setKeys(prev => ({ ...prev, left: true }));
          break;
        case 'ArrowRight':
        case 'KeyD':
          e.preventDefault();
          setKeys(prev => ({ ...prev, right: true }));
          break;
        case 'ArrowUp':
        case 'KeyW':
          e.preventDefault();
          setKeys(prev => ({ ...prev, up: true }));
          break;
        case 'ArrowDown':
        case 'KeyS':
          e.preventDefault();
          setKeys(prev => ({ ...prev, down: true }));
          break;
      }
    };

    const handleKeyUp = (e) => {
      switch (e.code) {
        case 'ArrowLeft':
        case 'KeyA':
          setKeys(prev => ({ ...prev, left: false }));
          break;
        case 'ArrowRight':
        case 'KeyD':
          setKeys(prev => ({ ...prev, right: false }));
          break;
        case 'ArrowUp':
        case 'KeyW':
          setKeys(prev => ({ ...prev, up: false }));
          break;
        case 'ArrowDown':
        case 'KeyS':
          setKeys(prev => ({ ...prev, down: false }));
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [gameStarted, gameOver]);

  const startGame = () => {
    setGameStarted(true);
    setGameOver(false);
    setPaused(false);
    setStartTime(Date.now());
    setElapsedTime(0);
    setScore(0);
    setLevel(1);
    setLives(3);
    setIsAnimatingEntry(true);
    
    // Start player below screen for slide-up animation
    setPlayer({ 
      x: CANVAS_WIDTH / 2 - 20, 
      y: canvasHeight + 60, // Start below the canvas
      width: 40, 
      height: 40, 
      speed: 5,
      targetY: canvasHeight - 80 // Final position
    });
    
    setBullets([]);
    setEnemies([]);
    setKeys({ left: false, right: false, up: false, down: false });
    setLastShot(0);
    setEnemiesDestroyed(0);
    setShotsFired(0);
    setShotsHit(0);
    setGameData({
      startTime: Date.now(),
      gameDuration: 0,
      score: 0,
      level: 1,
      lives: 3,
      enemiesDestroyed: 0,
      shotsFired: 0,
      shotsHit: 0
    });

    // Animate player sliding up
    const entryInterval = setInterval(() => {
      setPlayer(prev => {
        const newY = prev.y - 8; // Slide up speed
        if (newY <= prev.targetY) {
          clearInterval(entryInterval);
          setIsAnimatingEntry(false);
          return { ...prev, y: prev.targetY };
        }
        return { ...prev, y: newY };
      });
    }, 50); // 50ms intervals for smooth animation
  };

  const spawnEnemy = () => {
    // Don't spawn enemies during entry animation
    if (isAnimatingEntry) return;
    
    const enemy = {
      x: Math.random() * (CANVAS_WIDTH - 30),
      y: -30,
      width: 30,
      height: 30,
      speed: ENEMY_SPEED + Math.random() * 2,
      health: 1
    };
    setEnemies(prev => [...prev, enemy]);
  };

  const fireBullet = () => {
    // Don't fire during entry animation
    if (isAnimatingEntry) return;
    
    const now = Date.now();
    
    // Create bullet at current player position
    const bullet = {
      x: player.x + player.width / 2 - 2,
      y: player.y,
      width: 4,
      height: 10,
      speed: BULLET_SPEED,
      id: now // Add unique ID to prevent overlap
    };
    
    setBullets(prev => [...prev, bullet]);
    setLastShot(now);
    setShotsFired(prev => prev + 1);
    setGameData(prev => ({ ...prev, shotsFired: prev.shotsFired + 1 }));
  };

  const updatePlayer = () => {
    // Don't allow player movement during entry animation
    if (isAnimatingEntry) return;
    
    setPlayer(prev => {
      let newX = prev.x;
      let newY = prev.y;
      
      if (keys.left && newX > 0) newX -= prev.speed;
      if (keys.right && newX < CANVAS_WIDTH - prev.width) newX += prev.speed;
      if (keys.up && newY > 0) newY -= prev.speed;
      if (keys.down && newY < canvasHeight - prev.height) newY += prev.speed;
      
      return { ...prev, x: newX, y: newY };
    });
  };

  const updateBullets = () => {
    setBullets(prev => prev
      .filter(bullet => bullet.y > -bullet.height)
      .map(bullet => ({
        ...bullet,
        y: bullet.y - bullet.speed
      }))
    );
  };

  const updateEnemies = () => {
    setEnemies(prev => prev.filter(enemy => enemy.y < canvasHeight + enemy.height));
    setEnemies(prev => prev.map(enemy => ({
      ...enemy,
      y: enemy.y + enemy.speed
    })));
  };

  const checkCollisions = () => {
    // Bullet-Enemy collisions
    setBullets(prev => {
      const newBullets = [...prev];
      setEnemies(prevEnemies => {
        const newEnemies = [...prevEnemies];
        
        for (let i = newBullets.length - 1; i >= 0; i--) {
          const bullet = newBullets[i];
          for (let j = newEnemies.length - 1; j >= 0; j--) {
            const enemy = newEnemies[j];
            
            if (bullet.x < enemy.x + enemy.width &&
                bullet.x + bullet.width > enemy.x &&
                bullet.y < enemy.y + enemy.height &&
                bullet.y + bullet.height > enemy.y) {
              
              // Collision detected
              newBullets.splice(i, 1);
              newEnemies.splice(j, 1);
              
              setScore(prev => prev + 1);
              setEnemiesDestroyed(prev => prev + 1);
              setShotsHit(prev => prev + 1);
              setGameData(prev => ({ 
                ...prev, 
                enemiesDestroyed: prev.enemiesDestroyed + 1,
                shotsHit: prev.shotsHit + 1,
                score: prev.score + 1
              }));
              break;
            }
          }
        }
        
        return newEnemies;
      });
      
      return newBullets;
    });

    // Player-Enemy collisions
    setEnemies(prev => {
      const newEnemies = [...prev];
      for (let i = newEnemies.length - 1; i >= 0; i--) {
        const enemy = newEnemies[i];
        
        if (player.x < enemy.x + enemy.width &&
            player.x + player.width > enemy.x &&
            player.y < enemy.y + enemy.height &&
            player.y + player.height > enemy.y) {
          
          // Player hit by enemy
          newEnemies.splice(i, 1);
          setLives(prev => prev - 1);
          setGameData(prev => ({ ...prev, lives: prev.lives - 1 }));
          
          if (lives <= 1) {
            setGameOver(true);
            const gameDuration = Date.now() - startTime;
            
            // Generate game state hash for validation
            const gameState = {
              enemiesDestroyed: enemiesDestroyed,
              survivalTime: elapsedTime,
              level: level,
              score: score,
              shotsFired: shotsFired,
              shotsHit: shotsHit,
              accuracy: shotsFired > 0 ? (shotsHit / shotsFired * 100).toFixed(1) : 0,
              gameOver: true
            };
            
            generateGameStateHash(gameState).then(hash => {
              setGameData(prev => ({ 
                ...prev, 
                gameDuration: gameDuration,
                score: score,
                level: level,
                lives: 0,
                gameStateHash: hash
              }));
            });
          }
        }
      }
      return newEnemies;
    });
  };

  const updateLevel = () => {
    const newLevel = Math.floor(enemiesDestroyed / 10) + 1;
    if (newLevel !== level) {
      setLevel(newLevel);
      setGameData(prev => ({ ...prev, level: newLevel }));
    }
  };

     const gameLoop = useCallback((currentTime) => {
     if (!gameStarted || gameOver || paused) return;
     
     if (!lastTimeRef.current) lastTimeRef.current = currentTime;
     const deltaTime = currentTime - lastTimeRef.current;
     lastTimeRef.current = currentTime;
     
     // Update game state
     updatePlayer();
     updateBullets();
     updateEnemies();
     checkCollisions();
     updateLevel();
     
     // Spawn enemies
     if (Math.random() < 0.02 + (level * 0.005)) {
       spawnEnemy();
     }
     
     // Automatic shooting - fire at controlled intervals only
     const now = Date.now();
     if (now - lastShot >= SHOT_COOLDOWN) {
       fireBullet();
     }
     
     gameLoopRef.current = requestAnimationFrame(gameLoop);
   }, [gameStarted, gameOver, paused, keys, level, lives, score, startTime, lastShot]);

  useEffect(() => {
    if (gameStarted && !gameOver && !paused) {
      gameLoopRef.current = requestAnimationFrame(gameLoop);
    }
    
    return () => {
      if (gameLoopRef.current) {
        cancelAnimationFrame(gameLoopRef.current);
      }
    };
  }, [gameLoop, gameStarted, gameOver, paused]);

  const togglePause = () => {
    if (!gameStarted || gameOver) return;
    setPaused(prev => !prev);
    if (gameLoopRef.current) {
      cancelAnimationFrame(gameLoopRef.current);
    }
  };

  const renderGame = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, CANVAS_WIDTH, canvasHeight);
    
    // Draw dark night sky background with gradient
    const gradient = ctx.createLinearGradient(0, 0, 0, canvasHeight);
    gradient.addColorStop(0, '#001122');
    gradient.addColorStop(0.5, '#000611');
    gradient.addColorStop(1, '#000000');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, CANVAS_WIDTH, canvasHeight);
    
    // Draw twinkling stars
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 80; i++) {
      const x = (i * 47) % CANVAS_WIDTH;
      const y = (i * 83 + Math.sin(elapsedTime * 0.1 + i) * 2) % canvasHeight;
      const brightness = 0.3 + Math.sin(elapsedTime * 0.05 + i * 0.3) * 0.7;
      ctx.globalAlpha = brightness;
      
      // Different star sizes
      const size = i % 3 === 0 ? 2 : 1;
      ctx.fillRect(x, y, size, size);
      
      // Some stars have a glow effect
      if (i % 5 === 0) {
        ctx.globalAlpha = brightness * 0.3;
        ctx.fillRect(x - 1, y - 1, size + 2, size + 2);
      }
    }
    ctx.globalAlpha = 1;
    
    // Draw distant planets/nebulae
    ctx.globalAlpha = 0.1;
    ctx.fillStyle = '#4444aa';
    ctx.beginPath();
    ctx.arc(CANVAS_WIDTH * 0.8, canvasHeight * 0.2, 30, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.fillStyle = '#aa4444';
    ctx.beginPath();
    ctx.arc(CANVAS_WIDTH * 0.2, canvasHeight * 0.7, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    
    // Draw player fighter jet (modern F-16 style)
    ctx.save();
    ctx.translate(player.x + player.width / 2, player.y + player.height / 2);
    
    // Main fuselage (sleek body)
    ctx.fillStyle = '#c0c0c0'; // Silver/gray
    ctx.beginPath();
    ctx.ellipse(0, 0, player.width * 0.3, player.height * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // Nose cone (pointed front)
    ctx.fillStyle = '#e0e0e0';
    ctx.beginPath();
    ctx.moveTo(0, -player.height/2);
    ctx.lineTo(-player.width * 0.2, -player.height * 0.2);
    ctx.lineTo(player.width * 0.2, -player.height * 0.2);
    ctx.closePath();
    ctx.fill();
    
    // Main wings (swept back)
    ctx.fillStyle = '#a0a0a0';
    ctx.beginPath();
    // Left wing
    ctx.moveTo(-player.width * 0.2, 0);
    ctx.lineTo(-player.width * 0.7, player.height * 0.15);
    ctx.lineTo(-player.width * 0.5, player.height * 0.3);
    ctx.lineTo(-player.width * 0.1, player.height * 0.1);
    ctx.closePath();
    ctx.fill();
    
    // Right wing
    ctx.beginPath();
    ctx.moveTo(player.width * 0.2, 0);
    ctx.lineTo(player.width * 0.7, player.height * 0.15);
    ctx.lineTo(player.width * 0.5, player.height * 0.3);
    ctx.lineTo(player.width * 0.1, player.height * 0.1);
    ctx.closePath();
    ctx.fill();
    
    // Tail fins
    ctx.fillStyle = '#909090';
    ctx.beginPath();
    ctx.moveTo(0, player.height * 0.2);
    ctx.lineTo(-player.width * 0.15, player.height * 0.5);
    ctx.lineTo(0, player.height * 0.4);
    ctx.lineTo(player.width * 0.15, player.height * 0.5);
    ctx.closePath();
    ctx.fill();
    
    // Cockpit canopy
    ctx.fillStyle = '#1a1a2e'; // Dark blue/black
    ctx.beginPath();
    ctx.ellipse(0, -player.height * 0.15, player.width * 0.15, player.height * 0.15, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // Engine exhausts (glowing)
    ctx.fillStyle = '#ff6600'; // Orange glow
    ctx.beginPath();
    ctx.ellipse(-player.width * 0.1, player.height * 0.35, 3, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(player.width * 0.1, player.height * 0.35, 3, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // Wing tip lights
    ctx.fillStyle = '#00ff00'; // Green navigation light
    ctx.beginPath();
    ctx.arc(-player.width * 0.6, player.height * 0.2, 2, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.fillStyle = '#ff0000'; // Red navigation light
    ctx.beginPath();
    ctx.arc(player.width * 0.6, player.height * 0.2, 2, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.restore();
    
     // Draw bullets with glow effect (individual projectiles)
     bullets.forEach((bullet, index) => {
       ctx.save();
       
       // Main bullet body (elliptical for better appearance)
       ctx.shadowColor = '#ffff00';
       ctx.shadowBlur = 8;
       ctx.fillStyle = '#ffff00';
       ctx.beginPath();
       ctx.ellipse(bullet.x + bullet.width/2, bullet.y + bullet.height/2, bullet.width/2, bullet.height/2, 0, 0, Math.PI * 2);
       ctx.fill();
       
       // Bullet core (brighter center)
       ctx.fillStyle = '#ffffff';
       ctx.beginPath();
       ctx.ellipse(bullet.x + bullet.width/2, bullet.y + bullet.height/2, bullet.width/3, bullet.height/3, 0, 0, Math.PI * 2);
       ctx.fill();
       
       // Bullet trail (shorter, more defined)
       ctx.globalAlpha = 0.4;
       ctx.fillStyle = '#ffaa00';
       ctx.fillRect(bullet.x + 1, bullet.y + bullet.height, bullet.width - 2, 3);
       
       ctx.restore();
     });
    
    // Draw enemy UFOs with more detail
    enemies.forEach(enemy => {
      ctx.save();
      ctx.translate(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2);
      
      // UFO main body
      ctx.fillStyle = '#ff4444';
      ctx.beginPath();
      ctx.ellipse(0, 0, enemy.width/2, enemy.height/3, 0, 0, Math.PI * 2);
      ctx.fill();
      
      // UFO dome
      ctx.fillStyle = '#ff6666';
      ctx.beginPath();
      ctx.ellipse(0, -enemy.height/4, enemy.width/3, enemy.height/4, 0, 0, Math.PI * 2);
      ctx.fill();
      
      // UFO lights
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 4; i++) {
        const angle = (i / 4) * Math.PI * 2 + elapsedTime * 0.1;
        const lightX = Math.cos(angle) * enemy.width/2.5;
        const lightY = Math.sin(angle) * enemy.height/6;
        ctx.beginPath();
        ctx.arc(lightX, lightY, 2, 0, Math.PI * 2);
        ctx.fill();
      }
      
      // Glow effect
      ctx.globalAlpha = 0.3;
      ctx.shadowColor = '#ff4444';
      ctx.shadowBlur = 15;
      ctx.fillStyle = '#ff4444';
      ctx.beginPath();
      ctx.ellipse(0, 0, enemy.width/2 + 5, enemy.height/3 + 3, 0, 0, Math.PI * 2);
      ctx.fill();
      
      ctx.restore();
    });
    
    // Draw HUD elements
    ctx.fillStyle = '#00ff88';
    ctx.font = 'bold 16px monospace';
    ctx.fillText(`SCORE: ${score.toLocaleString()}`, 10, 25);
    ctx.fillText(`LEVEL: ${level}`, 10, 45);
    
    // Lives display with heart symbols
    ctx.fillStyle = '#ff4444';
    ctx.fillText('LIVES:', 10, 65);
    for (let i = 0; i < lives; i++) {
      ctx.fillText('♥', 70 + i * 20, 65);
    }
    
    ctx.fillStyle = '#ffffff';
    ctx.font = '14px monospace';
    ctx.fillText(`TIME: ${Math.floor(elapsedTime)}s`, 10, 85);
    ctx.fillText(`ENEMIES: ${enemiesDestroyed}`, 10, 105);
    
    // Accuracy display
    const accuracy = shotsFired > 0 ? Math.round((shotsHit / shotsFired) * 100) : 0;
    ctx.fillText(`ACCURACY: ${accuracy}%`, 10, 125);
    
  }, [player, bullets, enemies, score, level, lives, elapsedTime, enemiesDestroyed, shotsFired, shotsHit, canvasHeight, isAnimatingEntry]);

  useEffect(() => {
    if (gameStarted) {
      renderGame();
    }
  }, [renderGame, gameStarted]);

  const submitScore = async () => {
    if (!user || !user.id) {
      toast({ title: 'Error', description: 'User not authenticated', variant: 'destructive' });
      return;
    }

    try {
      setIsLoading(true);
      
      // Create message for signature
      const timestamp = Date.now();
      const message = `Submit UFO 2097 Score\nEnemies Destroyed: ${enemiesDestroyed}\nScore: ${calculateScore()}\nTimestamp: ${timestamp}`;

      // Use AppContext signGameMessage (same as dashboard approach)
      const { signature, walletAddress } = await signGameMessage(message);

      // Create final game data
      const finalGameData = {
        finalScore: calculateScore(),
        gameType: 'ufo1974',
        enemiesDestroyed: enemiesDestroyed,
        survivalTime: elapsedTime,
        level: level,
        accuracy: shotsFired > 0 ? (shotsHit / shotsFired * 100).toFixed(1) : 0,
        gameDuration: gameData.gameDuration,
        gameStateHash: gameData.gameStateHash,
        timestamp: timestamp,
        signature: signature,
        message: message,
        walletAddress: walletAddress
      };

      const response = await gamesAPI.submitScore('ufo1974', finalGameData, signature, message, walletAddress);
      
      if (response.success) {
        // Update plays left
        const playsResponse = await gamesAPI.checkPlaysLeft('ufo1974');
        setPlaysLeft(playsResponse.playsLeft);
        
        toast({ 
          title: 'Score Submitted!', 
          description: `You earned ${response.pointsAwarded} points! ${playsResponse.playsLeft} plays left today.`,
          variant: 'success'
        });
        navigate('/games');
      } else {
        if (response.error?.includes('XITOFIED') || response.error?.includes('daily limit')) {
          // Handle play limit error
          setPlaysLeft(0);
          toast({ 
            title: 'Daily Limit Reached', 
            description: 'Get XITOFIED to play 10 times per day instead of just 2!', 
            variant: 'destructive' 
          });
        } else if (response.error?.includes('Cooldown period active')) {
          // Handle cooldown error
          toast({ 
            title: 'Cooldown Active', 
            description: response.error, 
            variant: 'destructive' 
          });
        } else {
          toast({ 
            title: 'Submission Failed', 
            description: response.error || 'Failed to submit score', 
            variant: 'destructive' 
          });
        }
      }
    } catch (error) {
      console.error('Score submission error:', error);
      if (error.response?.status === 403 || error.message?.includes('XITOFIED')) {
        // Handle play limit error
        setPlaysLeft(0);
        toast({ 
          title: 'Daily Limit Reached', 
          description: 'Get XITOFIED to play 10 times per day instead of just 2!', 
          variant: 'destructive' 
        });
      } else if (error.message?.includes('User rejected') || error.message?.includes('cancelled')) {
        toast({
          title: 'Signature Cancelled',
          description: 'Please approve the signature request to submit your score',
          variant: 'destructive'
        });
      } else {
        toast({
          title: 'Submission Failed',
          description: error.message || 'Failed to submit score. Please try again.',
          variant: 'destructive'
        });
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Show loading state
  if (isLoading) {
    return (
      <div className="min-h-screen bg-black text-white relative overflow-hidden flex items-center justify-center">
        <div className="absolute inset-0 bg-gradient-to-br from-gray-900/30 via-black to-gray-900/30 pointer-events-none"></div>
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-red-500/5 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-orange-500/5 rounded-full blur-3xl pointer-events-none"></div>
        
        <div className="text-center relative z-10">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-r from-red-500/20 to-orange-500/20 border border-red-500/30 flex items-center justify-center">
            <Zap className="w-8 h-8 text-red-400 animate-pulse" />
          </div>
          <h2 className="text-2xl font-bold text-white mb-2">Loading UFO 2097...</h2>
          <div className="flex items-center justify-center space-x-1">
            <div className="w-2 h-2 bg-red-400 rounded-full animate-bounce"></div>
            <div className="w-2 h-2 bg-orange-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
            <div className="w-2 h-2 bg-red-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div 
      className="ufo-game-container min-h-screen bg-black text-white relative overflow-hidden"
      style={{
        WebkitUserSelect: 'none',
        MozUserSelect: 'none',
        msUserSelect: 'none',
        userSelect: 'none',
        WebkitTouchCallout: 'none',
        WebkitTapHighlightColor: 'transparent'
      }}
      onSelectStart={(e) => e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
      onContextMenu={(e) => e.preventDefault()}
      onCopy={(e) => e.preventDefault()}
      onCut={(e) => e.preventDefault()}
      onPaste={(e) => e.preventDefault()}
    >
      {/* Professional Background Effects */}
      <div className="absolute inset-0 bg-gradient-to-br from-gray-900/30 via-black to-gray-900/30 pointer-events-none"></div>
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-red-500/5 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-orange-500/5 rounded-full blur-3xl pointer-events-none"></div>
      
      <div 
        className="container mx-auto max-w-6xl px-2 sm:px-4 py-1 sm:py-2 relative z-10"
        style={{
          WebkitUserSelect: 'none',
          MozUserSelect: 'none',
          msUserSelect: 'none',
          userSelect: 'none',
          WebkitTouchCallout: 'none',
          WebkitTapHighlightColor: 'transparent'
        }}
        onSelectStart={(e) => e.preventDefault()}
        onDragStart={(e) => e.preventDefault()}
        onContextMenu={(e) => e.preventDefault()}
        onCopy={(e) => e.preventDefault()}
        onCut={(e) => e.preventDefault()}
        onPaste={(e) => e.preventDefault()}
      >
        {/* Professional Header - Reduced height */}
        <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-0 sm:justify-between mb-2 sm:mb-4">
          <Button
            variant="ghost"
            onClick={() => navigate('/games')}
            className="text-white hover:bg-white/10 px-2 sm:px-3 py-1 rounded-lg transition-all duration-300 text-sm"
          >
            <ArrowLeft className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
            <span className="font-medium">Back to Games</span>
          </Button>
          
          <div className="text-center order-first sm:order-none">
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold bg-gradient-to-r from-red-400 via-orange-400 to-red-400 bg-clip-text text-transparent">
              UFO 2097
            </h1>
            <p className="text-gray-400 text-xs sm:text-sm mt-1 hidden sm:block">Space Combat Simulator</p>
          </div>
          
          <div className="flex items-center gap-1 sm:gap-2 text-white">
            <div className="flex items-center gap-1 bg-black/40 px-2 py-1 rounded-lg border border-gray-800/50">
              <Timer className="w-3 h-3 sm:w-4 sm:h-4 text-red-400" />
              <span className="font-mono text-xs sm:text-sm">{Math.floor(elapsedTime)}s</span>
            </div>
            <div className="flex items-center gap-1 bg-black/40 px-2 py-1 rounded-lg border border-gray-800/50">
              <Target className="w-3 h-3 sm:w-4 sm:h-4 text-orange-400" />
              <span className="font-bold text-xs sm:text-sm">L{level}</span>
            </div>
            <Button
              onClick={togglePause}
              className="bg-gray-800 hover:bg-gray-700 border border-gray-700 px-2 py-1 text-xs sm:text-sm"
              disabled={!gameStarted || gameOver}
            >
              {paused ? (
                <><Play className="w-3 h-3 mr-1" /> <span className="hidden sm:inline">Resume</span></>
              ) : (
                <><Pause className="w-3 h-3 mr-1" /> <span className="hidden sm:inline">Pause</span></>
              )}
            </Button>
          </div>
        </div>

        {/* Full-width Game Canvas - Reduced padding */}
        <div className="flex justify-center px-2 sm:px-4">
          <Card 
            className="bg-black/60 border border-gray-800/50 backdrop-blur-sm p-1 sm:p-2 md:p-4 max-w-5xl w-full"
            style={{
              WebkitUserSelect: 'none',
              MozUserSelect: 'none',
              msUserSelect: 'none',
              userSelect: 'none',
              WebkitTouchCallout: 'none',
              WebkitTapHighlightColor: 'transparent'
            }}
            onSelectStart={(e) => e.preventDefault()}
            onDragStart={(e) => e.preventDefault()}
            onContextMenu={(e) => e.preventDefault()}
            onCopy={(e) => e.preventDefault()}
            onCut={(e) => e.preventDefault()}
            onPaste={(e) => e.preventDefault()}
          >
            <CardContent className="p-0">
              {!gameStarted ? (
                <div className="text-center py-8 sm:py-12">
                                     <div className="mb-4 sm:mb-6">
                     <div className="w-16 h-16 sm:w-20 sm:h-20 mx-auto mb-3 sm:mb-4 rounded-2xl bg-gradient-to-r from-red-500/20 to-orange-500/20 border border-red-500/30 flex items-center justify-center">
                       <Zap className="w-8 h-8 sm:w-10 sm:h-10 text-red-400" />
                     </div>
                     <h2 className="text-xl sm:text-2xl md:text-3xl font-bold text-white mb-3 sm:mb-4">Ready for Space Combat?</h2>
                     <p className="text-gray-300 text-sm sm:text-base leading-relaxed max-w-md mx-auto px-4 text-center">
                      Destroy enemy UFOs and survive as long as possible!
                     </p>
                     
                     {/* Scoring Information */}
                     <div className="bg-black/40 rounded-xl p-3 sm:p-4 mt-4 mx-4 border border-gray-800/50">
                       <h3 className="text-sm sm:text-base font-bold text-cyan-400 mb-2">Scoring System:</h3>
                       <div className="text-xs sm:text-sm text-gray-300 space-y-1">
                         <p>100+ enemies: <span className="text-green-400">20 $XITO</span></p>
                         <p>200+ enemies: <span className="text-blue-400">40 $XITO</span></p>
                         <p>300+ enemies: <span className="text-purple-400">50 $XITO</span></p>
                         <p>500+ enemies: <span className="text-orange-400">100 $XITO</span></p>
                       </div>
                     </div>

                     {playsLeft !== null && (
                       <div className="text-sm sm:text-base text-gray-300 mb-4 text-center">
                         Plays Left Today: <span className="font-bold text-green-400">{playsLeft}</span>
                         {!user?.nftMintAddress && playsLeft < 3 && (
                           <div className="mt-2 text-yellow-400">
                             Get XITOFIED to play 10 times per day instead of just 2!
                           </div>
                         )}
                       </div>
                     )}
                   </div>
                  
                  {/* Desktop Controls */}
                  <div className="hidden sm:block mb-4">
                    {playsLeft === 0 ? (
                      !user?.nftMintAddress ? (
                        <div className="space-y-4">
                          <p className="text-red-400 font-semibold">Daily limit reached!</p>
                          <Button
                            onClick={() => window.open('https://mint-id.xito.fun', '_blank')}
                            className="bg-gradient-to-r from-purple-500 to-cyan-500 hover:from-purple-600 hover:to-cyan-600 hover:shadow-lg hover:shadow-purple-500/25 px-8 py-3 text-lg font-semibold text-white transition-all duration-300 transform hover:scale-105"
                          >
                            Get XITOFIED
                          </Button>
                        </div>
                      ) : (
                        <p className="text-red-400 font-semibold">Daily limit reached! Come back tomorrow.</p>
                      )
                    ) : (
                      <Button 
                        onClick={startGame} 
                        className="bg-gradient-to-r from-red-500 to-orange-500 hover:shadow-lg hover:shadow-red-500/25 px-8 py-3 text-lg font-semibold"
                      >
                        Start Mission
                      </Button>
                    )}
                  </div>
                  
                  {/* Mobile Controls */}
                  <div className="sm:hidden">
                    {playsLeft === 0 ? (
                      !user?.nftMintAddress ? (
                        <div className="space-y-4 mb-4">
                          <p className="text-red-400 font-semibold">Daily limit reached!</p>
                          <Button
                            onClick={() => window.open('https://mint-id.xito.fun', '_blank')}
                            className="bg-gradient-to-r from-purple-500 to-cyan-500 hover:from-purple-600 hover:to-cyan-600 hover:shadow-lg hover:shadow-purple-500/25 px-6 py-3 text-base font-semibold text-white transition-all duration-300 transform hover:scale-105"
                          >
                            Get XITOFIED
                          </Button>
                        </div>
                      ) : (
                        <p className="text-red-400 font-semibold mb-4">Daily limit reached! Come back tomorrow.</p>
                      )
                    ) : (
                      <Button 
                        onClick={startGame} 
                        className="bg-gradient-to-r from-red-500 to-orange-500 hover:shadow-lg hover:shadow-red-500/25 px-6 py-3 text-base font-semibold mb-4"
                      >
                        Start Mission
                      </Button>
                    )}
                    <div className="text-xs text-gray-400 mb-2">Mobile Controls:</div>
                    <div className="text-xs text-gray-300">Use on-screen buttons to play</div>
                  </div>
                </div>
              ) : gameOver ? (
                <div className="text-center py-8 sm:py-12">
                  <div className="mb-4 sm:mb-6">
                    <div className="w-16 h-16 sm:w-20 sm:h-20 mx-auto mb-3 sm:mb-4 rounded-2xl bg-gradient-to-r from-red-500/20 to-orange-500/20 border border-red-500/30 flex items-center justify-center">
                      <svg className="w-8 h-8 sm:w-10 sm:h-10 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                      </svg>
                    </div>
                    <h2 className="text-xl sm:text-2xl md:text-3xl font-bold text-white mb-3 sm:mb-4">Mission Failed!</h2>
                                         <div className="bg-black/40 rounded-2xl p-3 sm:p-4 mb-4 sm:mb-6 border border-gray-800/50">
                       <p className="text-lg sm:text-xl font-bold text-red-400 mb-1 sm:mb-2">Final Score: {score.toLocaleString()} </p>
                       <p className="text-sm sm:text-base text-gray-300">Survival Time: {Math.floor(elapsedTime)}s</p>
                       <p className="text-sm sm:text-base text-gray-300">Enemies Destroyed: {enemiesDestroyed}</p>
                       <p className="text-sm sm:text-base text-gray-300">Level Reached: {level}</p>
                       <p className="text-lg sm:text-xl font-bold text-cyan-400 mt-2">Rewards Earned: {calculateScore()} $XITO</p>
                     </div>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2 sm:gap-4 justify-center">
                    <Button 
                      onClick={startGame} 
                      className="bg-gradient-to-r from-red-500 to-orange-500 hover:shadow-lg hover:shadow-red-500/25 px-6 py-3"
                    >
                      Try Again
                    </Button>
                    <Button 
                      onClick={submitScore} 
                      className="bg-gradient-to-r from-green-500 to-emerald-500 hover:shadow-lg hover:shadow-green-500/25 px-6 py-3"
                    >
                      Submit Score
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="text-center">
                  <canvas
                    ref={canvasRef}
                    width={CANVAS_WIDTH}
                    height={canvasHeight}
                    className="border border-gray-700 bg-black rounded-lg shadow-2xl w-full max-w-full"
                    style={{ 
                      maxWidth: '100%', 
                      height: `${canvasHeight}px`,
                      aspectRatio: `${CANVAS_WIDTH} / ${canvasHeight}`,
                      WebkitUserSelect: 'none',
                      MozUserSelect: 'none',
                      msUserSelect: 'none',
                      userSelect: 'none',
                      WebkitTouchCallout: 'none',
                      WebkitTapHighlightColor: 'transparent'
                    }}
                    onSelectStart={(e) => e.preventDefault()}
                    onDragStart={(e) => e.preventDefault()}
                    onContextMenu={(e) => e.preventDefault()}
                    onCopy={(e) => e.preventDefault()}
                    onCut={(e) => e.preventDefault()}
                    onPaste={(e) => e.preventDefault()}
                  />
                  
                  {/* Mobile Controls */}
                  <div className="sm:hidden mt-2">
                    <div className="flex flex-col items-center">
                      {/* Mobile Touch Controls - Compact */}
                      <div className="bg-black/40 rounded-lg p-3 border border-gray-800/50">
                        {/* Up button */}
                        <div className="flex justify-center mb-2">
                          <button 
                            className="w-10 h-10 bg-gray-800/50 rounded flex items-center justify-center text-white border border-gray-700 text-lg font-bold hover:bg-gray-700/50 transition-colors select-none"
                            onTouchStart={() => setKeys(prev => ({ ...prev, up: true }))}
                            onTouchEnd={() => setKeys(prev => ({ ...prev, up: false }))}
                            onMouseDown={() => setKeys(prev => ({ ...prev, up: true }))}
                            onMouseUp={() => setKeys(prev => ({ ...prev, up: false }))}
                            onContextMenu={(e) => e.preventDefault()}
                            style={{ WebkitUserSelect: 'none', userSelect: 'none' }}
                            disabled={!gameStarted || gameOver || paused}
                          >
                            ↑
                          </button>
                        </div>
                        
                        {/* Middle row - Left, Right */}
                        <div className="flex justify-center space-x-10 mb-2">
                          <button 
                            className="w-10 h-10 bg-gray-800/50 rounded flex items-center justify-center text-white border border-gray-700 text-lg font-bold hover:bg-gray-700/50 transition-colors select-none"
                            onTouchStart={() => setKeys(prev => ({ ...prev, left: true }))}
                            onTouchEnd={() => setKeys(prev => ({ ...prev, left: false }))}
                            onMouseDown={() => setKeys(prev => ({ ...prev, left: true }))}
                            onMouseUp={() => setKeys(prev => ({ ...prev, left: false }))}
                            onContextMenu={(e) => e.preventDefault()}
                            style={{ WebkitUserSelect: 'none', userSelect: 'none' }}
                            disabled={!gameStarted || gameOver || paused}
                          >
                            ←
                          </button>
                          <button 
                            className="w-10 h-10 bg-gray-800/50 rounded flex items-center justify-center text-white border border-gray-700 text-lg font-bold hover:bg-gray-700/50 transition-colors select-none"
                            onTouchStart={() => setKeys(prev => ({ ...prev, right: true }))}
                            onTouchEnd={() => setKeys(prev => ({ ...prev, right: false }))}
                            onMouseDown={() => setKeys(prev => ({ ...prev, right: true }))}
                            onMouseUp={() => setKeys(prev => ({ ...prev, right: false }))}
                            onContextMenu={(e) => e.preventDefault()}
                            style={{ WebkitUserSelect: 'none', userSelect: 'none' }}
                            disabled={!gameStarted || gameOver || paused}
                          >
                            →
                          </button>
                        </div>
                        
                        {/* Down button */}
                        <div className="flex justify-center">
                          <button 
                            className="w-10 h-10 bg-gray-800/50 rounded flex items-center justify-center text-white border border-gray-700 text-lg font-bold hover:bg-gray-700/50 transition-colors select-none"
                            onTouchStart={() => setKeys(prev => ({ ...prev, down: true }))}
                            onTouchEnd={() => setKeys(prev => ({ ...prev, down: false }))}
                            onMouseDown={() => setKeys(prev => ({ ...prev, down: true }))}
                            onMouseUp={() => setKeys(prev => ({ ...prev, down: false }))}
                            onContextMenu={(e) => e.preventDefault()}
                            style={{ WebkitUserSelect: 'none', userSelect: 'none' }}
                            disabled={!gameStarted || gameOver || paused}
                          >
                            ↓
                          </button>
                        </div>
                      </div>
                      
                      <div className="text-xs text-gray-400 mt-2">
                        Move: Arrow buttons | Auto-Fire: Enabled
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default UFO1974;
