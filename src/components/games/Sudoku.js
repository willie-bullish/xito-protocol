import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { useApp } from '../../contexts/AppContext';
import { useToast } from '../../hooks/use-toast';
import { ArrowLeft, RotateCw, Timer, CheckCircle, Target, Pause, Play } from 'lucide-react';
import { gamesAPI } from '../../services/api';

const Sudoku = () => {
  const { user, signGameMessage } = useApp();
  const { toast } = useToast();
  const navigate = useNavigate();
  const { gameId } = useParams();
  
  const [board, setBoard] = useState([]);
  const [solution, setSolution] = useState([]);
  const [selectedCell, setSelectedCell] = useState(null);
  const [gameStarted, setGameStarted] = useState(false);
  const [gameCompleted, setGameCompleted] = useState(false);
  const [paused, setPaused] = useState(false);
  const [startTime, setStartTime] = useState(null);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [difficulty, setDifficulty] = useState('medium');
  const [mistakes, setMistakes] = useState(0);
  const [hints, setHints] = useState(0);
  const [playsLeft, setPlaysLeft] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [gameData, setGameData] = useState({
    startTime: null,
    completionTime: 0,
    mistakes: 0,
    hints: 0,
    difficulty: 'medium'
  });

  // Game state hashing function (cryptographically secure)
  const generateGameStateHash = async (gameState) => {
    const stateString = JSON.stringify(gameState, Object.keys(gameState).sort());
    const encoder = new TextEncoder();
    const data = encoder.encode(stateString);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  };

  // Sample Sudoku puzzles with different sizes
  const samplePuzzles = {
    easy: {
      board: [
        [5,0,0,0,2],
        [0,1,0,3,0],
        [0,0,4,0,0],
        [0,2,0,1,0],
        [1,0,0,0,3]
      ],
      solution: [
        [5,3,1,4,2],
        [2,1,5,3,4],
        [3,5,4,2,1],
        [4,2,3,1,5],
        [1,4,2,5,3]
      ]
    },
    medium: {
      board: [
        [0,0,4,0,0,0,1],
        [0,2,0,5,0,3,0],
        [3,0,0,0,0,0,4],
        [0,3,0,4,0,2,0],
        [2,0,0,0,0,0,3],
        [0,4,0,2,0,6,0],
        [6,0,0,0,3,0,0]
      ],
      solution: [
        [5,6,4,3,2,7,1],
        [1,2,7,5,4,3,6],
        [3,7,5,1,6,2,4],
        [7,3,1,4,5,2,8],
        [2,5,6,7,1,4,3],
        [8,4,3,2,7,6,5],
        [6,1,2,8,3,5,7]
      ]
    },
    hard: {
      board: [
        [0,0,0,6,0,0,4,0,0],
        [7,0,0,0,0,3,6,0,0],
        [0,0,0,0,9,1,0,8,0],
        [0,0,0,0,0,0,0,0,0],
        [0,5,0,1,8,0,0,0,3],
        [0,0,0,3,0,6,0,4,5],
        [0,4,0,2,0,0,0,6,0],
        [9,0,3,0,0,0,0,0,0],
        [0,2,0,0,0,0,1,0,0]
      ],
      solution: [
        [5,8,1,6,7,2,4,3,9],
        [7,9,2,8,4,3,6,5,1],
        [3,6,4,5,9,1,7,8,2],
        [4,3,8,9,5,7,2,1,6],
        [2,5,6,1,8,4,9,7,3],
        [1,7,9,3,2,6,8,4,5],
        [8,4,5,2,1,9,3,6,7],
        [9,1,3,7,6,8,5,2,4],
        [6,2,7,4,3,5,1,9,8]
      ]
    }
  };

  // Check plays left on mount
  useEffect(() => {
    const checkPlaysLeft = async () => {
      try {
        const response = await gamesAPI.checkPlaysLeft('sudoku');
        setPlaysLeft(response.playsLeft);
      } catch (error) {
        console.error('Error checking plays left:', error);
      } finally {
        setIsLoading(false);
      }
    };
    checkPlaysLeft();
  }, []);

  useEffect(() => {
    if (gameStarted && !gameCompleted && !paused) {
      const timer = setInterval(() => {
        setElapsedTime(prev => prev + 1);
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [gameStarted, gameCompleted, paused]);

  const generateNewGame = (selectedDifficulty = 'medium') => {
    const puzzle = samplePuzzles[selectedDifficulty];
    setBoard(puzzle.board.map(row => [...row]));
    setSolution(puzzle.solution.map(row => [...row]));
    setSelectedCell(null);
    setGameStarted(false);
    setGameCompleted(false);
    setStartTime(null);
    setElapsedTime(0);
    setDifficulty(selectedDifficulty);
    setMistakes(0);
    setHints(0);
    setGameData({
      startTime: null,
      completionTime: 0,
      mistakes: 0,
      hints: 0,
      difficulty: selectedDifficulty
    });
  };

  const startGame = async () => {
    try {
      // Check plays left
      const response = await gamesAPI.checkPlaysLeft('sudoku');
      const remaining = response.playsLeft;
      setPlaysLeft(remaining);

      if (remaining <= 0) {
        if (user?.nftMintAddress) {
          toast({
            title: 'Daily Limit Reached',
            description: 'You have reached your daily limit of 10 plays. Come back tomorrow!',
            variant: 'destructive'
          });
        } else {
          toast({
            title: 'Daily Limit Reached',
            description: 'Get XITOFIED to play 10 times per day instead of just 2!',
            variant: 'destructive'
          });
        }
        return;
      }

      setGameStarted(true);
      setStartTime(Date.now());
      setGameData(prev => ({ ...prev, startTime: Date.now() }));
    } catch (error) {
      console.error('Error starting game:', error);
      toast({
        title: 'Error',
        description: 'Failed to start game. Please try again.',
        variant: 'destructive'
      });
    }
  };

  const togglePause = () => {
    if (!gameStarted || gameCompleted) return;
    setPaused(prev => !prev);
  };

  const getNumberPadSize = (difficulty) => {
    switch (difficulty) {
      case 'easy': return 5;
      case 'medium': return 7;
      case 'hard': return 9;
      default: return 9;
    }
  };

  const getBoardSize = (difficulty) => {
    switch (difficulty) {
      case 'easy': return 5;
      case 'medium': return 7;
      case 'hard': return 9;
      default: return 9;
    }
  };

  const getBoxSize = (difficulty) => {
    switch (difficulty) {
      case 'easy': return { rows: 2, cols: 3 }; // 2x3 boxes for 5x5
      case 'medium': return { rows: 2, cols: 4 }; // 2x4 boxes for 7x7
      case 'hard': return { rows: 3, cols: 3 }; // 3x3 boxes for 9x9
      default: return { rows: 3, cols: 3 };
    }
  };

      const isValidMove = (row, col, value) => {
      const size = getBoardSize(difficulty);
      // Only check if the value is within the valid range for the current difficulty
      return value >= 1 && value <= size;
    };

  const handleCellClick = (row, col) => {
    if (!gameStarted || gameCompleted || paused) return;
    
    // Only allow clicking on empty cells or user-filled cells
    const originalValue = samplePuzzles[difficulty].board[row][col];
    if (originalValue === 0) {
      setSelectedCell({ row, col });
    }
  };

  const handleNumberInput = (number) => {
    if (!selectedCell || !gameStarted || gameCompleted || paused) return;
    
    const { row, col } = selectedCell;
    const originalValue = samplePuzzles[difficulty].board[row][col];
    
    if (originalValue !== 0) return; // Can't modify original numbers
    
    const newBoard = board.map(row => [...row]);
    
    if (number === 0) {
      // Clear cell
      newBoard[row][col] = 0;
    } else {
      // Check if move is valid
      if (isValidMove(row, col, number)) {
        newBoard[row][col] = number;
      } else {
        // Only show error for numbers outside the valid range
        toast({ 
          title: 'Invalid Number', 
          description: `Please enter a number from 1 to ${getBoardSize(difficulty)}.`, 
          variant: 'destructive' 
        });
        return;
      }
    }
    
    setBoard(newBoard);
    checkCompletion(newBoard);
  };

  const checkCompletion = async (currentBoard) => {
    const size = getBoardSize(difficulty);
    
    // Check if all cells are filled
    for (let row = 0; row < size; row++) {
      for (let col = 0; col < size; col++) {
        if (currentBoard[row][col] === 0) return;
      }
    }
    
    // Check if solution is correct
    for (let row = 0; row < size; row++) {
      for (let col = 0; col < size; col++) {
        if (currentBoard[row][col] !== solution[row][col]) return;
      }
    }
    
    // Game completed!
    setGameCompleted(true);
    const completionTime = Date.now() - startTime;
    
    // Generate game state hash for validation
    const gameState = {
      board: currentBoard,
      solution: solution,
      difficulty: difficulty,
      completed: true,
      mistakes: mistakes,
      hints: hints
    };
    const gameStateHash = await generateGameStateHash(gameState);
    
    setGameData(prev => ({ 
      ...prev, 
      completionTime: completionTime,
      mistakes: mistakes,
      hints: hints,
      gameStateHash: gameStateHash
    }));
  };

  const getHint = () => {
    if (!selectedCell || !gameStarted || gameCompleted || paused) return;
    
    const { row, col } = selectedCell;
    const originalValue = samplePuzzles[difficulty].board[row][col];
    
    if (originalValue !== 0) return; // Can't hint original numbers
    
    const correctValue = solution[row][col];
    const newBoard = board.map(row => [...row]);
    newBoard[row][col] = correctValue;
    
    setBoard(newBoard);
    setHints(prev => prev + 1);
    setGameData(prev => ({ ...prev, hints: prev.hints + 1 }));
    setSelectedCell(null);
    
    checkCompletion(newBoard);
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
      const message = `Submit Sudoku Score\nDifficulty: ${difficulty}\nScore: ${calculateScore()}\nTimestamp: ${timestamp}`;

      // Use AppContext signGameMessage (same as dashboard approach)
      const { signature, walletAddress } = await signGameMessage(message);

      // Create game data object
      const finalGameData = {
        finalScore: calculateScore(),
        gameType: 'sudoku',
        difficulty: difficulty,
        completed: gameCompleted,
        board: board,
        solution: solution,
        mistakes,
        hints,
        elapsedTime,
        gameStateHash: gameData.gameStateHash,
        timestamp,
        signature: signature,
        message: message,
        walletAddress: walletAddress
      };

      const response = await gamesAPI.submitScore('sudoku', finalGameData, signature, message, walletAddress);
      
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
    if (!gameCompleted) return 0;
    
    // Apply difficulty multiplier
    switch (difficulty) {
      case 'easy': return 20;    // 20 points
      case 'medium': return 40;  // 40 points
      case 'hard': return 60;    // 60 points
      default: return 1;
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const renderCell = (value, row, col) => {
    const originalValue = samplePuzzles[difficulty].board[row][col];
    const isSelected = selectedCell && selectedCell.row === row && selectedCell.col === col;
    const isOriginal = originalValue !== 0;
    const isCorrect = value !== 0 && value === solution[row][col];
    const isIncorrect = value !== 0 && value !== solution[row][col];
    
    return (
      <div
                  key={`${row}-${col}`}
          className={`
           ${difficulty === 'easy' 
             ? 'w-[calc((min(280px,70vw)-16px)/5)] h-[calc((min(280px,70vw)-16px)/5)] sm:w-[70px] sm:h-[70px] text-xl sm:text-3xl' 
             : difficulty === 'medium' 
             ? 'w-[calc((min(280px,70vw)-16px)/7)] h-[calc((min(280px,70vw)-16px)/7)] sm:w-[50px] sm:h-[50px] text-lg sm:text-2xl' 
             : 'w-[calc((min(280px,70vw)-16px)/9)] h-[calc((min(280px,70vw)-16px)/9)] sm:w-10 sm:h-10 text-base sm:text-lg'
           } border border-gray-600 flex items-center justify-center cursor-pointer font-bold transition-all duration-200
            ${isSelected ? 'bg-green-500 text-white border-green-400' : 'bg-gray-800 text-white border-gray-600'}
            ${isOriginal ? 'font-bold bg-gray-700 text-gray-300 border-gray-500' : ''}
          ${isIncorrect ? 'bg-red-500/20 text-red-400 border-red-400' : ''}
          ${isCorrect && !isOriginal ? 'bg-green-500/20 text-green-400 border-green-400' : ''}
          hover:bg-gray-600 hover:border-gray-400
        `}
        onClick={() => handleCellClick(row, col)}
      >
        {value !== 0 ? value : ''}
      </div>
    );
  };

  if (board.length === 0) {
    generateNewGame();
  }

  // Show loading state
  if (isLoading) {
    return (
      <div className="min-h-screen bg-black text-white relative overflow-hidden flex items-center justify-center">
        <div className="absolute inset-0 bg-gradient-to-br from-gray-900/30 via-black to-gray-900/30 pointer-events-none"></div>
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-green-500/5 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none"></div>
        
        <div className="text-center relative z-10">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-r from-green-500/20 to-emerald-500/20 border border-green-500/30 flex items-center justify-center">
            <Target className="w-8 h-8 text-green-400 animate-pulse" />
          </div>
          <h2 className="text-2xl font-bold text-white mb-2">Loading Sudoku...</h2>
          <div className="flex items-center justify-center space-x-1">
            <div className="w-2 h-2 bg-green-400 rounded-full animate-bounce"></div>
            <div className="w-2 h-2 bg-emerald-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
            <div className="w-2 h-2 bg-green-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white relative overflow-hidden">
      {/* Professional Background Effects */}
      <div className="absolute inset-0 bg-gradient-to-br from-gray-900/30 via-black to-gray-900/30 pointer-events-none"></div>
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-green-500/5 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none"></div>
      
      <div className="container mx-auto max-w-6xl px-2 sm:px-4 py-2 sm:py-4 relative z-10">
        {/* Professional Header */}
        <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-0 sm:justify-between mb-4 sm:mb-8">
          <Button
            variant="ghost"
            onClick={() => navigate('/games')}
            className="text-white hover:bg-white/10 px-2 sm:px-4 py-1 sm:py-2 rounded-lg transition-all duration-300 text-sm sm:text-base"
          >
            <ArrowLeft className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
            <span className="font-medium">Back to Games</span>
          </Button>
          
          <div className="text-center order-first sm:order-none">
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold bg-gradient-to-r from-green-400 via-emerald-400 to-green-400 bg-clip-text text-transparent">
              Sudoku
            </h1>
          </div>
          
          <div className="flex items-center gap-2 sm:gap-4 text-white">
            <div className="flex items-center gap-1 sm:gap-2 bg-black/40 px-2 sm:px-4 py-1 sm:py-2 rounded-lg border border-gray-800/50">
              <Timer className="w-4 h-4 sm:w-5 sm:h-5 text-green-400" />
              <span className="font-mono text-sm sm:text-lg">{formatTime(elapsedTime)}</span>
            </div>
            <Button
              onClick={togglePause}
              className="bg-gray-800 hover:bg-gray-700 border border-gray-700 px-2 sm:px-4 py-1 sm:py-2 text-sm sm:text-base"
              disabled={!gameStarted || gameCompleted}
            >
              {paused ? (
                <><Play className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" /> Resume</>
              ) : (
                <><Pause className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" /> Pause</>
              )}
            </Button>
          </div>
        </div>

        {/* Full-width Game Board */}
        <div className="flex justify-center">
          <Card className="bg-black/60 border border-gray-800/50 backdrop-blur-sm p-2 sm:p-4 md:p-8 max-w-4xl w-full">
            <CardContent className="p-0 overflow-x-auto">
              {!gameStarted ? (
                <div className="text-center py-8 sm:py-16">
                  <div className="mb-4 sm:mb-8">
                    <h2 className="text-2xl sm:text-3xl font-bold text-white mb-2 sm:mb-4">Choose Difficulty</h2>
                    <p className="text-gray-300 text-base sm:text-lg leading-relaxed max-w-md mx-auto mb-4 sm:mb-8 px-4 text-center">
                      Select your challenge level. Higher difficulties offer more points but require more skill!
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
                  <div className="space-y-2 sm:space-y-4 mb-4 sm:mb-8 max-w-sm mx-auto px-4">
                    {['easy', 'medium', 'hard'].map((diff) => (
                      <Button
                        key={diff}
                        onClick={() => generateNewGame(diff)}
                        className={`w-full h-10 sm:h-12 text-base sm:text-lg font-semibold transition-all duration-300 ${
                          difficulty === diff 
                            ? 'bg-gradient-to-r from-green-500 to-emerald-500 hover:shadow-lg hover:shadow-green-500/25' 
                            : 'bg-gray-800 hover:bg-gray-700 border border-gray-700'
                        }`}
                      >
                        {diff.charAt(0).toUpperCase() + diff.slice(1)}
                        {diff === 'easy' && ' (20 Points)'}
                        {diff === 'medium' && ' (40 Points)'}
                        {diff === 'hard' && ' (60 Points)'}
                      </Button>
                    ))}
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
                      className="bg-gradient-to-r from-green-500 to-emerald-500 hover:shadow-lg hover:shadow-green-500/25 px-4 sm:px-8 py-2 sm:py-3 text-base sm:text-lg font-semibold"
                      disabled={!difficulty}
                    >
                      Start Game
                    </Button>
                  )}
                </div>
              ) : gameCompleted ? (
                <div className="text-center py-8 sm:py-16">
                  <div className="mb-4 sm:mb-8">
                    <div className="w-16 h-16 sm:w-20 sm:h-20 mx-auto mb-3 sm:mb-4 rounded-2xl bg-gradient-to-r from-green-500/20 to-emerald-500/20 border border-green-500/30 flex items-center justify-center">
                      <CheckCircle className="w-8 h-8 sm:w-10 sm:h-10 text-green-400" />
                    </div>
                    <h2 className="text-2xl sm:text-3xl font-bold text-white mb-3 sm:mb-4">Puzzle Complete!</h2>
                    <div className="bg-black/40 rounded-2xl p-4 sm:p-6 mb-4 sm:mb-6 border border-gray-800/50 mx-4">
                      <p className="text-xl sm:text-2xl font-bold text-green-400 mb-2">Time: {formatTime(elapsedTime)}</p>
                      <p className="text-sm sm:text-base text-gray-300">Difficulty: {difficulty.charAt(0).toUpperCase() + difficulty.slice(1)}</p>
                      <p className="text-sm sm:text-base text-gray-300">Mistakes: {mistakes}</p>
                      <p className="text-sm sm:text-base text-gray-300">Hints Used: {hints}/3</p>
                      <p className="text-lg sm:text-xl font-bold text-cyan-400 mt-2">Score: {calculateScore()} points</p>
                    </div>
                  </div>
                  <div className="space-x-2 sm:space-x-4">
                    <Button 
                      onClick={() => generateNewGame(difficulty)} 
                      className="bg-gradient-to-r from-green-500 to-emerald-500 hover:shadow-lg hover:shadow-green-500/25 px-3 sm:px-6 py-2 sm:py-3 text-sm sm:text-base"
                    >
                      New Game
                    </Button>
                    <Button 
                      onClick={submitScore} 
                      className="bg-gradient-to-r from-blue-500 to-cyan-500 hover:shadow-lg hover:shadow-blue-500/25 px-3 sm:px-6 py-2 sm:py-3 text-sm sm:text-base"
                    >
                      Submit Score
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center">
                  <div className="flex flex-row items-start gap-2 sm:gap-4">
                    {/* Left side - Game Board and Controls */}
                    <div>
                      {/* Game Board */}
                      <div className="w-[min(280px,70vw)] h-[min(280px,70vw)] sm:w-[360px] sm:h-[360px] border-2 border-gray-700 bg-black/40 rounded-lg p-2 shadow-2xl flex items-center justify-center">
                        <div className={`grid ${difficulty === 'easy' ? 'grid-cols-5' : difficulty === 'medium' ? 'grid-cols-7' : 'grid-cols-9'} gap-0`}>
                          {board.map((row, rowIndex) =>
                            row.map((cell, colIndex) => (
                              <div key={`${rowIndex}-${colIndex}`}>
                                {renderCell(cell, rowIndex, colIndex)}
                              </div>
                            ))
                          )}
                        </div>
                      </div>

                      {/* Professional Number Pad */}
                      <div className="mt-2 sm:mt-4">
                        <div className={difficulty === 'easy' ? 'grid grid-cols-5 gap-1' : difficulty === 'medium' ? 'grid grid-cols-7 gap-1' : 'grid grid-cols-9 gap-1'}>
                          {Array.from({ length: getNumberPadSize(difficulty) }, (_, i) => i + 1).map((num) => (
                            <Button
                              key={num}
                              onClick={() => handleNumberInput(num)}
                              className={`${difficulty === 'easy' ? 'w-[calc((min(280px,70vw)-24px)/5)] h-[calc((min(280px,70vw)-24px)/5)] sm:w-[70px] sm:h-[70px] text-xl sm:text-3xl' : difficulty === 'medium' ? 'w-[calc((min(280px,70vw)-24px)/7)] h-[calc((min(280px,70vw)-24px)/7)] sm:w-[50px] sm:h-[50px] text-lg sm:text-2xl' : 'w-[calc((min(280px,70vw)-24px)/9)] h-[calc((min(280px,70vw)-24px)/9)] sm:w-10 sm:h-10 text-base sm:text-lg'} bg-gray-800 hover:bg-gray-700 text-white font-bold border border-gray-700 transition-all duration-300 hover:border-green-500/50`}
                            >
                              {num}
                            </Button>
                          ))}
                        </div>
                        
                        {/* Professional Control Buttons */}
                        <div className="mt-2 flex justify-between">
                          <Button
                            onClick={() => handleNumberInput(0)}
                            className="bg-gray-800 hover:bg-gray-700 border border-gray-700 px-2 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm"
                          >
                            Clear
                          </Button>
                          <Button
                            onClick={getHint}
                            className="bg-gradient-to-r from-yellow-500 to-orange-500 hover:shadow-lg hover:shadow-yellow-500/25 px-2 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm"
                            disabled={!selectedCell}
                          >
                            Hint ({3 - hints})
                          </Button>
                        </div>
                      </div>
                    </div>

                    {/* Right side - Brief Instructions */}
                    <div className="flex flex-col gap-2">
                      <div className="bg-black/40 rounded-lg p-2 border border-gray-800/50 text-left w-[min(80px,20vw)] sm:w-24">
                        <div className="text-[8px] sm:text-[10px] text-gray-300 space-y-1">
                          <div>• Fill 1-9</div>
                          <div>• No repeats</div>
                          <div>• Use hints: {3 - hints}</div>
                        </div>
                      </div>
                      <div className="bg-black/40 rounded-lg p-2 border border-gray-800/50 text-left w-[min(80px,20vw)] sm:w-24">
                        <div className="text-[8px] sm:text-[10px] text-gray-300">
                          Score: {calculateScore()}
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

export default Sudoku;