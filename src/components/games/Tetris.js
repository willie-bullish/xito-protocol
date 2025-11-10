import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { useApp } from '../../contexts/AppContext';
import { useToast } from '../../hooks/use-toast';
import { ArrowLeft, RotateCw, Pause, Play, Puzzle } from 'lucide-react';
import { gamesAPI } from '../../services/api';

const BOARD_WIDTH = 8;
const BOARD_HEIGHT = 16;
const BLOCK_SIZE = 25; // Increased block size for better visibility

// Tetris pieces (tetrominoes)
const TETROMINOES = {
  I: {
    shape: [
      [1, 1, 1, 1]
    ],
    color: '#00f5ff'
  },
  O: {
    shape: [
      [1, 1],
      [1, 1]
    ],
    color: '#ffff00'
  },
  T: {
    shape: [
      [0, 1, 0],
      [1, 1, 1]
    ],
    color: '#a000f0'
  },
  S: {
    shape: [
      [0, 1, 1],
      [1, 1, 0]
    ],
    color: '#00f000'
  },
  Z: {
    shape: [
      [1, 1, 0],
      [0, 1, 1]
    ],
    color: '#f00000'
  },
  J: {
    shape: [
      [1, 0, 0],
      [1, 1, 1]
    ],
    color: '#0000f0'
  },
  L: {
    shape: [
      [0, 0, 1],
      [1, 1, 1]
    ],
    color: '#f0a000'
  }
};

const Tetris = () => {
  const { user, signGameMessage } = useApp();
  const { toast } = useToast();
  const navigate = useNavigate();
  const { gameId } = useParams();
  
  // Debug: Check user data
  console.log('Tetris user data:', {
    user,
    nftMintAddress: user?.nftMintAddress,
    verification_status: user?.verification_status,
    isXitofied: !!user?.nftMintAddress
  });
  
  const [board, setBoard] = useState(createEmptyBoard());
  const [currentPiece, setCurrentPiece] = useState(null);
  const [currentPosition, setCurrentPosition] = useState({ x: 0, y: 0 });
  const [score, setScore] = useState(0);
  const [level, setLevel] = useState(1);
  const [lines, setLines] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [paused, setPaused] = useState(false);
  const [gameStarted, setGameStarted] = useState(false);
  const [gameData, setGameData] = useState({
    startTime: null,
    moves: 0,
    rotations: 0,
    drops: 0,
    linesCleared: 0,
    gameDuration: 0
  });
  
  // Play limits state
  const [playsLeft, setPlaysLeft] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  
  const gameLoopRef = useRef();
  const dropTimeRef = useRef(0);
  const lastTimeRef = useRef(0);

  // Game state hashing function (cryptographically secure)
  const generateGameStateHash = async (gameState) => {
    const stateString = JSON.stringify(gameState, Object.keys(gameState).sort());
    const encoder = new TextEncoder();
    const data = encoder.encode(stateString);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  };

  function createEmptyBoard() {
    return Array.from({ length: BOARD_HEIGHT }, () => Array(BOARD_WIDTH).fill(0));
  }

  function getRandomPiece() {
    const pieces = Object.keys(TETROMINOES);
    const randomPiece = pieces[Math.floor(Math.random() * pieces.length)];
    return {
      type: randomPiece,
      shape: TETROMINOES[randomPiece].shape,
      color: TETROMINOES[randomPiece].color
    };
  }

  function isValidMove(piece, position, board) {
    for (let y = 0; y < piece.shape.length; y++) {
      for (let x = 0; x < piece.shape[y].length; x++) {
        if (piece.shape[y][x]) {
          const newX = position.x + x;
          const newY = position.y + y;
          
          if (newX < 0 || newX >= BOARD_WIDTH || newY >= BOARD_HEIGHT) {
            return false;
          }
          
          if (newY >= 0 && board[newY][newX]) {
            return false;
          }
        }
      }
    }
    return true;
  }

  function placePiece(piece, position, board) {
    const newBoard = board.map(row => [...row]);
    
    for (let y = 0; y < piece.shape.length; y++) {
      for (let x = 0; x < piece.shape[y].length; x++) {
        if (piece.shape[y][x]) {
          const newY = position.y + y;
          const newX = position.x + x;
          if (newY >= 0) {
            newBoard[newY][newX] = piece.color;
          }
        }
      }
    }
    
    return newBoard;
  }

  function clearLines(board) {
    const newBoard = board.filter(row => row.some(cell => cell === 0));
    const linesCleared = BOARD_HEIGHT - newBoard.length;
    
    while (newBoard.length < BOARD_HEIGHT) {
      newBoard.unshift(Array(BOARD_WIDTH).fill(0));
    }
    
    return { newBoard, linesCleared };
  }

  function rotatePiece(piece) {
    const rotated = piece.shape[0].map((_, i) => piece.shape.map(row => row[i]).reverse());
    return { ...piece, shape: rotated };
  }

  function dropPiece() {
    if (!currentPiece || gameOver || paused) return;
    
    const newPosition = { ...currentPosition, y: currentPosition.y + 1 };
    
    if (isValidMove(currentPiece, newPosition, board)) {
      setCurrentPosition(newPosition);
      setGameData(prev => ({ ...prev, drops: prev.drops + 1 }));
    } else {
      // Place the piece
      const newBoard = placePiece(currentPiece, currentPosition, board);
      const { newBoard: clearedBoard, linesCleared } = clearLines(newBoard);
      
      setBoard(clearedBoard);
      setLines(prev => prev + linesCleared);
      
      // Update score - 1 point per line cleared
      const newScore = score + linesCleared;
      setScore(newScore);
      
      // Update level
      const newLevel = Math.floor((lines + linesCleared) / 10) + 1;
      setLevel(newLevel);
      
      // Update game data
      setGameData(prev => ({ 
        ...prev, 
        linesCleared: prev.linesCleared + linesCleared 
      }));
      
      // Spawn new piece
      const newPiece = getRandomPiece();
      const newPiecePosition = { x: Math.floor(BOARD_WIDTH / 2) - Math.floor(newPiece.shape[0].length / 2), y: 0 };
      
      if (isValidMove(newPiece, newPiecePosition, clearedBoard)) {
        setCurrentPiece(newPiece);
        setCurrentPosition(newPiecePosition);
      } else {
        setGameOver(true);
      }
    }
  }

  function movePiece(direction) {
    if (!currentPiece || gameOver || paused) return;
    
    const newPosition = { ...currentPosition };
    if (direction === 'left') newPosition.x -= 1;
    if (direction === 'right') newPosition.x += 1;
    
    if (isValidMove(currentPiece, newPosition, board)) {
      setCurrentPosition(newPosition);
      setGameData(prev => ({ ...prev, moves: prev.moves + 1 }));
    }
  }

  function rotateCurrentPiece() {
    if (!currentPiece || gameOver || paused) return;
    
    const rotatedPiece = rotatePiece(currentPiece);
    if (isValidMove(rotatedPiece, currentPosition, board)) {
      setCurrentPiece(rotatedPiece);
      setGameData(prev => ({ ...prev, rotations: prev.rotations + 1 }));
    }
  }

  function hardDrop() {
    if (!currentPiece || gameOver || paused) return;
    
    let dropDistance = 0;
    let newPosition = { ...currentPosition };
    
    while (isValidMove(currentPiece, { ...newPosition, y: newPosition.y + 1 }, board)) {
      newPosition.y += 1;
      dropDistance += 1;
    }
    
    setCurrentPosition(newPosition);
    setGameData(prev => ({ ...prev, drops: prev.drops + dropDistance }));
    dropPiece();
  }

  const gameLoop = useCallback((currentTime) => {
    if (!gameStarted || gameOver || paused) {
      if (gameLoopRef.current) {
        cancelAnimationFrame(gameLoopRef.current);
        gameLoopRef.current = null;
      }
      return;
    }
    
    if (!lastTimeRef.current) {
      lastTimeRef.current = currentTime;
    }

    const deltaTime = currentTime - lastTimeRef.current;
    dropTimeRef.current += deltaTime;
    
    const dropInterval = Math.max(200, 1000 - (level - 1) * 100); // Adjusted speed progression
    
    if (dropTimeRef.current > dropInterval) {
      dropPiece();
      dropTimeRef.current = 0;
      lastTimeRef.current = currentTime;
    } else {
      lastTimeRef.current = currentTime;
    }
    
    gameLoopRef.current = requestAnimationFrame(gameLoop);
  }, [gameStarted, gameOver, paused, level, dropPiece]);

  useEffect(() => {
    if (gameStarted && !gameOver && !paused) {
      if (!gameLoopRef.current) {
        gameLoopRef.current = requestAnimationFrame(gameLoop);
      }
    } else {
      if (gameLoopRef.current) {
        cancelAnimationFrame(gameLoopRef.current);
        gameLoopRef.current = null;
      }
      lastTimeRef.current = 0;
      dropTimeRef.current = 0;
    }
    
    return () => {
      if (gameLoopRef.current) {
        cancelAnimationFrame(gameLoopRef.current);
        gameLoopRef.current = null;
      }
    };
  }, [gameLoop, gameStarted, gameOver, paused]);

  const handleKeyDown = useCallback((e) => {
    if (!gameStarted || gameOver) return;
    
    switch (e.key) {
      case 'ArrowLeft':
        e.preventDefault?.();
        movePiece('left');
        break;
      case 'ArrowRight':
        e.preventDefault?.();
        movePiece('right');
        break;
      case 'ArrowDown':
        e.preventDefault?.();
        dropPiece();
        break;
      case 'ArrowUp':
        e.preventDefault?.();
        rotateCurrentPiece();
        break;
      case ' ':
        e.preventDefault?.();
        hardDrop();
        break;
      case 'p':
      case 'P':
        e.preventDefault?.();
        setPaused(!paused);
        break;
    }
  }, [gameStarted, gameOver, paused, movePiece, dropPiece, rotateCurrentPiece, hardDrop]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  // Check plays left on component mount
  useEffect(() => {
    checkPlaysLeft();
  }, []);

  const checkPlaysLeft = async () => {
    if (!user || !user.id) {
      setIsLoading(false);
      return;
    }
    
    try {
      const response = await gamesAPI.checkPlaysLeft('tetris');
      setPlaysLeft(response.playsLeft);
    } catch (error) {
      console.error('Error checking plays left:', error);
      toast({
        title: 'Error',
        description: 'Failed to check daily plays. Please try again.',
        variant: 'destructive'
      });
    } finally {
      setIsLoading(false);
    }
  };

  const startGame = () => {
    // Check play limits before starting
    if (playsLeft === 0) {
      toast({
        title: 'Daily Limit Reached',
        description: user?.nftMintAddress ? 
          'You\'ve played 10 times today. Come back tomorrow!' : 
          'You\'ve played 2 times today. Get XITOFIED for more plays!',
        variant: 'destructive'
      });
      return;
    }

    setBoard(createEmptyBoard());
    setScore(0);
    setLevel(1);
    setLines(0);
    setGameOver(false);
    setPaused(false);
    setGameStarted(true);
    
    const newPiece = getRandomPiece();
    const newPosition = { x: Math.floor(BOARD_WIDTH / 2) - Math.floor(newPiece.shape[0].length / 2), y: 0 };
    
    setCurrentPiece(newPiece);
    setCurrentPosition(newPosition);
    setGameData({
      startTime: Date.now(),
      moves: 0,
      rotations: 0,
      drops: 0,
      linesCleared: 0,
      gameDuration: 0
    });
  };

  const submitScore = async () => {
    if (!user || !user.id) {
      toast({ title: 'Error', description: 'User not authenticated', variant: 'destructive' });
      return;
    }

    try {
      setIsLoading(true);
      
      // Create message to sign
      const timestamp = Date.now();
      const finalScore = calculateScore();
      const message = `Submit Tetris Score\nScore: ${finalScore}\nLevel: ${level}\nLines: ${lines}\nTimestamp: ${timestamp}`;

      // Use AppContext signGameMessage (same as dashboard approach)
      const { signature, walletAddress } = await signGameMessage(message);

      // Generate game state hash for validation
      const gameState = {
        board: board,
        score: score,
        level: level,
        lines: lines,
        gameOver: gameOver
      };
      const gameStateHash = await generateGameStateHash(gameState);

      // Create game data object
      const finalGameData = {
        finalScore: finalScore,
        gameType: 'tetris',
        level: level,
        lines: lines,
        moves: gameData.moves,
        rotations: gameData.rotations,
        drops: gameData.drops,
        gameDuration: Date.now() - gameData.startTime,
        gameStateHash: gameStateHash,
        timestamp,
        signature: signature,
        message: message,
        walletAddress: walletAddress
      };

      const response = await gamesAPI.submitScore('tetris', finalGameData, signature, message, walletAddress);
      
      if (response.success) {
        setPlaysLeft(response.playsLeft);
        toast({ 
          title: 'Score Submitted!', 
          description: `You earned ${response.pointsAwarded} points! ${response.playsLeft} plays left today.`,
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
      if (error.response?.status === 403) {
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

  const calculateScore = () => {
    // Tetris scoring: points based on lines cleared and level
    // Using the same system as Sudoku: 20/40/60 points based on difficulty/performance
    if (lines === 0) return 20; // Base score for playing
    
    if (lines >= 20) return 60; // High performance
    if (lines >= 10) return 40; // Medium performance
    return 20; // Basic performance
  };

  const renderBoard = () => {
    const displayBoard = board.map(row => [...row]);
    
    if (currentPiece && !gameOver) {
      for (let y = 0; y < currentPiece.shape.length; y++) {
        for (let x = 0; x < currentPiece.shape[y].length; x++) {
          if (currentPiece.shape[y][x]) {
            const newY = currentPosition.y + y;
            const newX = currentPosition.x + x;
            if (newY >= 0 && newY < BOARD_HEIGHT && newX >= 0 && newX < BOARD_WIDTH) {
              displayBoard[newY][newX] = currentPiece.color;
            }
          }
        }
      }
    }

    return (
      <div className="border-2 border-gray-600 bg-black">
        {displayBoard.map((row, y) => (
          <div key={y} className="flex">
            {row.map((cell, x) => (
              <div
                key={`${y}-${x}`}
                className="border border-gray-800 w-5 h-5 sm:w-6 sm:h-6 md:w-7 md:h-7 lg:w-8 lg:h-8"
                style={{
                  backgroundColor: cell || 'transparent'
                }}
              />
            ))}
          </div>
        ))}
      </div>
    );
  };

  // Show loading state
  if (isLoading) {
    return (
      <div className="min-h-screen bg-black text-white relative overflow-hidden flex items-center justify-center">
        <div className="absolute inset-0 bg-gradient-to-br from-gray-900/30 via-black to-gray-900/30 pointer-events-none"></div>
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-500/5 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-cyan-500/5 rounded-full blur-3xl pointer-events-none"></div>
        
        <div className="text-center relative z-10">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-r from-blue-500/20 to-cyan-500/20 border border-blue-500/30 flex items-center justify-center">
            <Puzzle className="w-8 h-8 text-blue-400 animate-pulse" />
          </div>
          <h2 className="text-2xl font-bold text-white mb-2">Loading Tetris...</h2>
          <div className="flex items-center justify-center space-x-1">
            <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce"></div>
            <div className="w-2 h-2 bg-cyan-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
            <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen bg-black text-white relative overflow-hidden">
      {/* Professional Background Effects */}
      <div className="absolute inset-0 bg-gradient-to-br from-gray-900/30 via-black to-gray-900/30 pointer-events-none"></div>
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-500/5 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-cyan-500/5 rounded-full blur-3xl pointer-events-none"></div>
      
      <div className="container mx-auto max-w-6xl p-2 sm:p-4 relative z-10 h-full flex flex-col">
        {/* Professional Header */}
        <div className="flex items-center justify-between mb-1 sm:mb-2">
          <Button
            variant="ghost"
            onClick={() => navigate('/games')}
            className="text-white hover:bg-white/10 px-4 py-2 rounded-lg transition-all duration-300"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            <span className="font-medium">Back to Games</span>
          </Button>
          
          <div className="text-center">
            <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold bg-gradient-to-r from-blue-400 via-cyan-400 to-blue-400 bg-clip-text text-transparent">
              Tetris
            </h1>
          </div>
          
          <Button
            variant="ghost"
            onClick={() => setPaused(!paused)}
            className="text-white hover:bg-white/10 px-4 py-2 rounded-lg transition-all duration-300"
            disabled={!gameStarted || gameOver}
          >
            {paused ? <Play className="w-5 h-5" /> : <Pause className="w-5 h-5" />}
          </Button>
        </div>

        {/* Full-width Game Board */}
        <div className="flex justify-center flex-1 -mt-2 sm:-mt-4">
          <Card className="bg-black/60 border border-gray-800/50 backdrop-blur-sm p-2 sm:p-4 md:p-8 max-w-4xl w-full flex flex-col">
            <CardContent className="p-0 flex-1 flex flex-col">
              {!gameStarted ? (
                <div className="text-center py-8 sm:py-12">
                  <div className="mb-8">
                    <div className="w-20 h-20 mx-auto mb-4 rounded-2xl bg-gradient-to-r from-blue-500/20 to-cyan-500/20 border border-blue-500/30 flex items-center justify-center">
                      <Puzzle className="w-10 h-10 text-blue-400" />
                    </div>
                    <h2 className="text-3xl font-bold text-white mb-4">Ready to Play Tetris?</h2>
                    <p className="text-gray-300 text-lg leading-relaxed max-w-md mx-auto mb-4 text-center">
                      Block-stacking puzzle game! Use arrow keys to move, space to rotate, and down arrow to drop faster. 
                      Clear lines to score points and advance levels!
                    </p>
                    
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
                  
                  {playsLeft === 0 ? (
                    user?.nftMintAddress ? (
                      <div className="text-center">
                        <div className="text-red-400 mb-4">You've reached your daily limit of 10 plays.</div>
                        <Button 
                          disabled
                          className="bg-gray-700 px-4 sm:px-8 py-2 sm:py-3 text-base sm:text-lg font-semibold cursor-not-allowed"
                        >
                          Come back tomorrow
                        </Button>
                      </div>
                    ) : (
                      <div className="text-center">
                        <Button 
                          onClick={() => window.open('https://mint-id.xito.fun', '_blank')}
                          className="bg-gradient-to-r from-purple-500 to-cyan-500 hover:from-purple-600 hover:to-cyan-600 hover:shadow-lg hover:shadow-purple-500/25 px-4 sm:px-8 py-2 sm:py-3 text-base sm:text-lg font-semibold text-white transition-all duration-300 transform hover:scale-105"
                        >
                          Get XITOFIED
                        </Button>
                      </div>
                    )
                  ) : (
                    <Button 
                      onClick={startGame} 
                      className="bg-gradient-to-r from-blue-500 to-cyan-500 hover:shadow-lg hover:shadow-blue-500/25 px-8 py-3 text-lg font-semibold"
                    >
                      Start Game
                    </Button>
                  )}
                </div>
              ) : gameOver ? (
                <div className="text-center py-8 sm:py-12">
                  <div className="mb-8">
                    <div className="w-20 h-20 mx-auto mb-4 rounded-2xl bg-gradient-to-r from-red-500/20 to-orange-500/20 border border-red-500/30 flex items-center justify-center">
                      <svg className="w-10 h-10 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                      </svg>
                    </div>
                    <h2 className="text-3xl font-bold text-white mb-4">Game Over!</h2>
                    <div className="bg-black/40 rounded-2xl p-6 mb-6 border border-gray-800/50">
                      <p className="text-2xl font-bold text-blue-400 mb-2">Final Score: {score.toLocaleString()}</p>
                      <p className="text-gray-300">Lines Cleared: {lines}</p>
                      <p className="text-gray-300">Level Reached: {level}</p>
                      <p className="text-green-400 font-semibold mt-2">Rewards Earned: {calculateScore()} $XITO</p>
                    </div>
                  </div>
                  <div className="space-x-4">
                    <Button 
                      onClick={startGame} 
                      className="bg-gradient-to-r from-blue-500 to-cyan-500 hover:shadow-lg hover:shadow-blue-500/25 px-6 py-3"
                    >
                      Play Again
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
                <div className="text-center relative">
                  {paused && (
                    <div className="absolute inset-0 bg-black/80 flex items-center justify-center z-10 rounded-lg">
                      <div className="text-center">
                        <div className="text-white text-3xl font-bold mb-2">PAUSED</div>
                        <p className="text-gray-400">Press P to resume</p>
                      </div>
                    </div>
                  )}
                  
                  <div className="flex flex-col lg:flex-row items-center justify-center gap-4 flex-1">
                    {/* Game Board and Stats */}
                    <div className="flex flex-col items-center">
                      {renderBoard()}
                      
                      {/* Game Stats */}
                      <div className="mt-1 sm:mt-2 flex items-center justify-center space-x-3 sm:space-x-6 text-xs sm:text-sm">
                        <div className="text-blue-400">Score: {score}</div>
                        <div className="text-green-400">Level: {level}</div>
                      </div>
                    </div>

                    {/* Desktop Controls - Right side */}
                    <div className="hidden lg:flex flex-col gap-4">
                      {/* Keyboard Instructions - Desktop */}
                      <div className="bg-black/40 rounded-lg p-4 border border-gray-800/50 text-left w-36">
                        <h3 className="text-white font-semibold mb-3 text-sm">Controls</h3>
                        <div className="text-sm text-gray-300 space-y-2">
                          <div className="flex items-center">
                            <span className="bg-gray-800 px-2 py-1 rounded mr-2 text-xs">←</span>
                            <span>Move Left</span>
                          </div>
                          <div className="flex items-center">
                            <span className="bg-gray-800 px-2 py-1 rounded mr-2 text-xs">→</span>
                            <span>Move Right</span>
                          </div>
                          <div className="flex items-center">
                            <span className="bg-gray-800 px-2 py-1 rounded mr-2 text-xs">↓</span>
                            <span>Move Down</span>
                          </div>
                          <div className="flex items-center">
                            <span className="bg-gray-800 px-2 py-1 rounded mr-2 text-xs">↑</span>
                            <span>Rotate</span>
                          </div>
                          <div className="flex items-center">
                            <span className="bg-gray-800 px-2 py-1 rounded mr-2 text-xs">Space</span>
                            <span>Hard Drop</span>
                          </div>
                          <div className="flex items-center">
                            <span className="bg-gray-800 px-2 py-1 rounded mr-2 text-xs">P</span>
                            <span>Pause</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Mobile Controls - Below game board */}
                  <div className="lg:hidden mt-2">
                    <div className="flex flex-col items-center">
                      {/* Mobile Touch Controls - Compact */}
                      <div className="bg-black/40 rounded-lg p-3 border border-gray-800/50">
                        {/* Up button */}
                        <div className="flex justify-center mb-2">
                          <button 
                            className="w-10 h-10 bg-gray-800/50 rounded flex items-center justify-center text-white border border-gray-700 text-lg font-bold hover:bg-gray-700/50 transition-colors select-none"
                            onClick={() => handleKeyDown({ key: 'ArrowUp' })}
                            onContextMenu={(e) => e.preventDefault()}
                            style={{ WebkitUserSelect: 'none', userSelect: 'none' }}
                          >
                            ↑
                          </button>
                        </div>
                        
                        {/* Middle row - Left, Right */}
                        <div className="flex justify-center space-x-10 mb-2">
                          <button 
                            className="w-10 h-10 bg-gray-800/50 rounded flex items-center justify-center text-white border border-gray-700 text-lg font-bold hover:bg-gray-700/50 transition-colors select-none"
                            onClick={() => handleKeyDown({ key: 'ArrowLeft' })}
                            onContextMenu={(e) => e.preventDefault()}
                            style={{ WebkitUserSelect: 'none', userSelect: 'none' }}
                          >
                            ←
                          </button>
                          <button 
                            className="w-10 h-10 bg-gray-800/50 rounded flex items-center justify-center text-white border border-gray-700 text-lg font-bold hover:bg-gray-700/50 transition-colors select-none"
                            onClick={() => handleKeyDown({ key: 'ArrowRight' })}
                            onContextMenu={(e) => e.preventDefault()}
                            style={{ WebkitUserSelect: 'none', userSelect: 'none' }}
                          >
                            →
                          </button>
                        </div>
                        
                        {/* Down button */}
                        <div className="flex justify-center">
                          <button 
                            className="w-10 h-10 bg-gray-800/50 rounded flex items-center justify-center text-white border border-gray-700 text-lg font-bold hover:bg-gray-700/50 transition-colors select-none"
                            onClick={() => handleKeyDown({ key: 'ArrowDown' })}
                            onContextMenu={(e) => e.preventDefault()}
                            style={{ WebkitUserSelect: 'none', userSelect: 'none' }}
                          >
                            ↓
                          </button>
                        </div>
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

export default Tetris;
