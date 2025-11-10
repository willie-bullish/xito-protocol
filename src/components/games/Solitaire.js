import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { useApp } from '../../contexts/AppContext';
import { useToast } from '../../hooks/use-toast';
import { ArrowLeft, Timer, CheckCircle, RotateCw, Star, Pause, Play } from 'lucide-react';
import { gamesAPI } from '../../services/api';

const Solitaire = () => {
  const { user, signGameMessage } = useApp();
  const { toast } = useToast();
  const navigate = useNavigate();
  const { gameId } = useParams();
  
  const [tableau, setTableau] = useState([[], [], [], [], [], [], []]);
  const [foundations, setFoundations] = useState([[], [], [], []]);
  const [stock, setStock] = useState([]);
  const [waste, setWaste] = useState([]);
  const [selectedCard, setSelectedCard] = useState(null);
  const [gameStarted, setGameStarted] = useState(false);
  const [gameCompleted, setGameCompleted] = useState(false);
  const [paused, setPaused] = useState(false);
  const [startTime, setStartTime] = useState(null);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [moves, setMoves] = useState(0);
  const [gameData, setGameData] = useState({
    startTime: null,
    completionTime: 0,
    moves: 0,
    gameDuration: 0
  });
  const [isInitialized, setIsInitialized] = useState(false);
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

  // Card suits and values
  const suits = ['hearts', 'diamonds', 'clubs', 'spades'];
  const values = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

  useEffect(() => {
    if (gameStarted && !gameCompleted && !paused) {
      const timer = setInterval(() => {
        setElapsedTime(prev => prev + 1);
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [gameStarted, gameCompleted, paused]);

  const createDeck = () => {
    const newDeck = [];
    suits.forEach(suit => {
      values.forEach(value => {
        newDeck.push({
          suit,
          value,
          color: suit === 'hearts' || suit === 'diamonds' ? 'red' : 'black',
          faceUp: false,
          id: `${suit}-${value}` // Add unique ID for validation
        });
      });
    });
    
    // Validate deck has exactly 52 unique cards
    if (newDeck.length !== 52) {
      console.error('Invalid deck size:', newDeck.length);
    }
    
    const uniqueCards = new Set(newDeck.map(card => card.id));
    if (uniqueCards.size !== 52) {
      console.error('Duplicate cards found in deck!', newDeck.length - uniqueCards.size, 'duplicates');
    }
    
    console.log('Deck created:', {
      totalCards: newDeck.length,
      uniqueCards: uniqueCards.size,
      isValid: newDeck.length === 52 && uniqueCards.size === 52
    });
    
    return shuffleDeck(newDeck);
  };

  const shuffleDeck = (deck) => {
    const shuffled = [...deck];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  };

  const dealCards = (deck) => {
    // Create a copy of the deck to avoid modifying the original
    const deckCopy = [...deck];
    const newTableau = [[], [], [], [], [], [], []];
    const newStock = [];
    
    // Deal cards to tableau (28 cards total: 1+2+3+4+5+6+7)
    for (let i = 0; i < 7; i++) {
      for (let j = i; j < 7; j++) {
        if (deckCopy.length === 0) {
          console.error('Ran out of cards during dealing!');
          break;
        }
        const card = deckCopy.pop();
        card.faceUp = i === j; // Only top card is face up
        newTableau[j].push(card);
      }
    }
    
    // Remaining cards go to stock (should be 24 cards)
    newStock.push(...deckCopy);
    
    console.log('Cards dealt:', {
      tableauCards: newTableau.flat().length,
      stockCards: newStock.length,
      totalCards: newTableau.flat().length + newStock.length
    });
    
    return { newTableau, newStock };
  };

  const startNewGame = () => {
    console.log('🎮 Starting new game...');
    
    const newDeck = createDeck();
    const { newTableau, newStock } = dealCards(newDeck);
    
    // Validate the deal immediately
    const allCards = [...newTableau.flat(), ...newStock];
    const cardIds = allCards.map(card => card.id);
    const uniqueCardIds = new Set(cardIds);
    
    console.log('Initial deal validation:', {
      expectedCards: 52,
      actualCards: allCards.length,
      uniqueCards: uniqueCardIds.size,
      isValid: allCards.length === 52 && uniqueCardIds.size === 52
    });
    
    if (allCards.length !== 52 || uniqueCardIds.size !== 52) {
      console.error('Invalid deal detected!');
      
      // Find duplicates in initial deal
      const cardCounts = {};
      cardIds.forEach(id => cardCounts[id] = (cardCounts[id] || 0) + 1);
      const duplicateCards = Object.entries(cardCounts).filter(([id, count]) => count > 1);
      if (duplicateCards.length > 0) {
        console.error('Duplicate cards in initial deal:', duplicateCards);
      }
      
      // Regenerate
      startNewGame();
      return;
    }
    
    console.log('✅ Valid deal, setting state...');
    
    // Set the state
    setTableau(newTableau);
    setFoundations([[], [], [], []]);
    setStock(newStock);
    setWaste([]);
    setSelectedCard(null);
    setGameStarted(false);
    setGameCompleted(false);
    setPaused(false);
    setStartTime(null);
    setElapsedTime(0);
    setMoves(0);
    setGameData({
      startTime: null,
      completionTime: 0,
      moves: 0,
      gameDuration: 0
    });
    setIsInitialized(true);
    
    console.log('✅ State set, game initialized');
  };

  const startGame = () => {
    setGameStarted(true);
    setStartTime(Date.now());
    setGameData(prev => ({ ...prev, startTime: Date.now() }));
  };

  const togglePause = () => {
    if (!gameStarted || gameCompleted) return;
    setPaused(prev => !prev);
  };

  const canPlaceOnFoundation = (card, foundationIndex) => {
    const foundation = foundations[foundationIndex];
    if (foundation.length === 0) {
      return card.value === 'A';
    }
    const topCard = foundation[foundation.length - 1];
    return card.suit === topCard.suit && values.indexOf(card.value) === values.indexOf(topCard.value) + 1;
  };

  const canPlaceOnTableau = (card, tableauIndex) => {
    const pile = tableau[tableauIndex];
    if (pile.length === 0) {
      return card.value === 'K';
    }
    const topCard = pile[pile.length - 1];
    return card.color !== topCard.color && values.indexOf(card.value) === values.indexOf(topCard.value) - 1;
  };

  const drawFromStock = () => {
    if (stock.length === 0) {
      // Reset stock from waste
      const newStock = [...waste].reverse().map(card => ({ ...card, faceUp: false }));
      console.log('Resetting stock from waste:', newStock.length, 'cards');
      setStock(newStock);
      setWaste([]);
    } else {
      const drawnCard = stock[stock.length - 1];
      const newStock = stock.slice(0, -1);
      const newWaste = [...waste, { ...drawnCard, faceUp: true }];
      
      console.log('Drawing card from stock:', drawnCard.id);
      
      setStock(newStock);
      setWaste(newWaste);
      setMoves(prev => prev + 1);
      setGameData(prev => ({ ...prev, moves: prev.moves + 1 }));
    }
    
    // Validate after move
    setTimeout(validateGameState, 0);
  };

  const handleCardClick = (card, source, sourceIndex, cardIndex) => {
    if (!gameStarted || gameCompleted || paused) return;
    
    if (selectedCard) {
      // Try to place selected card
      const success = tryPlaceCard(selectedCard.card, selectedCard.source, selectedCard.sourceIndex, selectedCard.cardIndex, source, sourceIndex);
      if (success) {
        setSelectedCard(null);
      } else {
        // If placement failed, try to select the clicked card instead
        if (card && card.faceUp) {
          setSelectedCard({ card, source, sourceIndex, cardIndex });
        } else {
          setSelectedCard(null);
        }
      }
    } else {
      // Select card
      if (card && card.faceUp) {
        setSelectedCard({ card, source, sourceIndex, cardIndex });
      }
    }
  };

  // Handle clicking on empty foundation or tableau spaces
  const handleEmptySpaceClick = (source, sourceIndex) => {
    if (!gameStarted || gameCompleted || paused || !selectedCard) return;
    
    const success = tryPlaceCard(selectedCard.card, selectedCard.source, selectedCard.sourceIndex, selectedCard.cardIndex, source, sourceIndex);
    if (success) {
      setSelectedCard(null);
    }
  };

  const tryPlaceCard = (card, fromSource, fromSourceIndex, fromCardIndex, toSource, toSourceIndex) => {
    let canPlace = false;
    
    if (paused) return false;
    if (toSource === 'foundation') {
      canPlace = canPlaceOnFoundation(card, toSourceIndex);
    } else if (toSource === 'tableau') {
      canPlace = canPlaceOnTableau(card, toSourceIndex);
    }
    
    if (canPlace) {
      let cardsToMove = [];
      let newTableau = [...tableau];
      let newFoundations = [...foundations];
      let newStock = [...stock];
      let newWaste = [...waste];
      
      // Remove card(s) from source and determine what cards to move
      if (fromSource === 'tableau') {
        const sourcePile = [...tableau[fromSourceIndex]];
        // Get the cards to move (from clicked card to end of pile)
        cardsToMove = sourcePile.slice(fromCardIndex);
        
        // Remove the moved cards from source
        const newSource = sourcePile.slice(0, fromCardIndex);
        
        // Flip the top card if it exists and is face down
        if (newSource.length > 0 && !newSource[newSource.length - 1].faceUp) {
          newSource[newSource.length - 1].faceUp = true;
        }
        
        newTableau[fromSourceIndex] = newSource;
        
      } else if (fromSource === 'foundation') {
        cardsToMove = [card];
        const newSource = [...foundations[fromSourceIndex]];
        newSource.pop();
        newFoundations[fromSourceIndex] = newSource;
        
      } else if (fromSource === 'waste') {
        cardsToMove = [card];
        newWaste = waste.slice(0, -1);
      }
      
      // Add card(s) to destination
      if (toSource === 'foundation') {
        // Foundations only accept single cards
        if (cardsToMove.length === 1) {
          newFoundations[toSourceIndex] = [...foundations[toSourceIndex], cardsToMove[0]];
        } else {
          console.error('Cannot move multiple cards to foundation');
          return false;
        }
      } else if (toSource === 'tableau') {
        newTableau[toSourceIndex] = [...tableau[toSourceIndex], ...cardsToMove];
      }
      
      console.log('Card move:', {
        from: `${fromSource}[${fromSourceIndex}][${fromCardIndex}]`,
        to: `${toSource}[${toSourceIndex}]`,
        cardsMovedCount: cardsToMove.length,
        cardIds: cardsToMove.map(c => c.id)
      });
      
      // Update all states atomically
      setTableau(newTableau);
      setFoundations(newFoundations);
      setStock(newStock);
      setWaste(newWaste);
      setMoves(prev => prev + 1);
      setGameData(prev => ({ ...prev, moves: prev.moves + 1 }));
      
      // Validate after all state updates
      setTimeout(() => {
        console.log('🔄 Validating after card move...');
        validateGameState();
        checkWinCondition();
      }, 0);
      
      return true;
    }
    
    return false;
  };

  const validateGameState = () => {
    const allCards = [
      ...tableau.flat(),
      ...foundations.flat(),
      ...stock,
      ...waste
    ];
    
    const cardIds = allCards.map(card => card.id);
    const uniqueCardIds = new Set(cardIds);
    
    const validation = {
      totalCards: allCards.length,
      uniqueCards: uniqueCardIds.size,
      expectedCards: 52,
      isValid: allCards.length === 52 && uniqueCardIds.size === 52,
      duplicates: cardIds.length - uniqueCardIds.size
    };
    
    // Log validation even when valid for debugging
    console.log('🔍 Game state validation:', validation);
    
    if (!validation.isValid) {
      console.error('❌ INVALID GAME STATE:', validation);
      console.error('Card distribution:', {
        tableau: tableau.map(pile => pile.length),
        foundations: foundations.map(pile => pile.length),
        stock: stock.length,
        waste: waste.length
      });
      
      // Find duplicates
      const cardCounts = {};
      cardIds.forEach(id => cardCounts[id] = (cardCounts[id] || 0) + 1);
      const duplicateCards = Object.entries(cardCounts).filter(([id, count]) => count > 1);
      if (duplicateCards.length > 0) {
        console.error('Duplicate cards found:', duplicateCards);
        
        // Show where each duplicate card is located
        duplicateCards.forEach(([cardId, count]) => {
          console.error(`Card ${cardId} appears ${count} times:`);
          
          tableau.forEach((pile, pileIndex) => {
            pile.forEach((card, cardIndex) => {
              if (card.id === cardId) {
                console.error(`  - tableau[${pileIndex}][${cardIndex}]`);
              }
            });
          });
          
          foundations.forEach((pile, pileIndex) => {
            pile.forEach((card, cardIndex) => {
              if (card.id === cardId) {
                console.error(`  - foundations[${pileIndex}][${cardIndex}]`);
              }
            });
          });
          
          stock.forEach((card, cardIndex) => {
            if (card.id === cardId) {
              console.error(`  - stock[${cardIndex}]`);
            }
          });
          
          waste.forEach((card, cardIndex) => {
            if (card.id === cardId) {
              console.error(`  - waste[${cardIndex}]`);
            }
          });
        });
      }
      
      // Find missing cards
      const expectedCardIds = [];
      suits.forEach(suit => {
        values.forEach(value => {
          expectedCardIds.push(`${suit}-${value}`);
        });
      });
      
      const missingCards = expectedCardIds.filter(id => !cardIds.includes(id));
      if (missingCards.length > 0) {
        console.error('Missing cards:', missingCards);
      }
    }
    
    return validation.isValid;
  };

  const checkWinCondition = async () => {
    const allCardsInFoundations = foundations.every(foundation => foundation.length === 13);
    
    if (allCardsInFoundations && gameStarted && !gameCompleted) {
      console.log('🎉 Solitaire game completed!');
      setGameCompleted(true);
      const completionTime = Date.now() - startTime;
      
      // Generate game state hash for validation
      const gameState = {
        foundations: foundations,
        tableau: tableau,
        stock: stock,
        waste: waste
      };
      const gameStateHash = await generateGameStateHash(gameState);
      
      setGameData(prev => ({ 
        ...prev, 
        completionTime: completionTime,
        moves: moves + 1,
        gameStateHash: gameStateHash
      }));
    }
  };



  const submitScore = async () => {
    if (!user || !user.id) {
      toast({ title: 'Error', description: 'User not authenticated', variant: 'destructive' });
      return;
    }

    if (!gameCompleted) {
      toast({ title: 'Error', description: 'Complete the game to submit score', variant: 'destructive' });
      return;
    }

    if (playsLeft <= 0) {
      toast({ title: 'Daily Limit Reached', description: 'Come back tomorrow for more plays!', variant: 'destructive' });
      return;
    }

    try {
      setIsLoading(true);
      
      const timestamp = Date.now();
      const finalScore = calculateScore();
      
      // Create message to sign
      const message = `Submit Solitaire Score
Score: ${finalScore}
Moves: ${moves}
Time: ${Math.floor(elapsedTime)}s
Timestamp: ${timestamp}`;

      // Use AppContext signGameMessage (same as dashboard approach)
      const { signature, walletAddress } = await signGameMessage(message);

      // Prepare final game data
      const finalGameData = {
        finalScore,
        gameType: 'solitaire',
        completed: gameCompleted,
        elapsedTime: Math.floor(elapsedTime),
        moves: moves,
        gameDuration: Math.floor(elapsedTime),
        gameStateHash: gameData.gameStateHash, // Include game state hash
        timestamp,
        signature: signature,
        message: message,
        walletAddress: walletAddress
      };

      console.log('Submitting score with data:', finalGameData);

      // Submit to backend
      const result = await gamesAPI.submitScore('solitaire', finalGameData, signature, message, walletAddress);
      
      if (result.success) {
        // Update plays left
        setPlaysLeft(prev => prev - 1);
        
        toast({ 
          title: 'Score Submitted!', 
          description: `You earned ${finalScore} points!`,
          variant: 'success'
        });
        
        // Navigate to dashboard after a short delay
        setTimeout(() => {
          navigate('/dashboard');
        }, 2000);
      } else {
        throw new Error(result.error || 'Failed to submit score');
      }

    } catch (error) {
      console.error('Score submission error:', error);
      
      if (error.message.includes('daily limit') || error.message.includes('XITOFIED') || error.response?.status === 403) {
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
        // Handle cooldown error specifically
        if (error.message && error.message.includes('Cooldown period active')) {
          toast({
            title: 'Cooldown Active',
            description: error.message,
            variant: 'destructive'
          });
        } else {
          toast({
            title: 'Submission Failed',
            description: error.message || 'Failed to submit score. Please try again.',
            variant: 'destructive'
          });
        }
      }
    } finally {
      setIsLoading(false);
    }
  };

  const calculateScore = () => {
    // 250 points for completing the game
    return gameCompleted ? 250 : 0;
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const checkPlaysLeft = async (gameType) => {
    try {
      console.log(`🔍 Checking plays left for ${gameType}...`);
      const response = await gamesAPI.checkPlaysLeft(gameType);
      console.log(`✅ ${gameType} plays response:`, response);
      setPlaysLeft(response.playsLeft);
    } catch (error) {
      console.error(`❌ Error checking plays left for ${gameType}:`, error);
      setPlaysLeft(0);
    } finally {
      setIsLoading(false);
    }
  };

  const renderCard = (card, source, sourceIndex, cardIndex) => {
    if (!card.faceUp) {
      return (
        <div
          key={`${source}-${sourceIndex}-${cardIndex}`}
          className="w-7 h-10 sm:w-10 sm:h-14 md:w-12 md:h-16 bg-blue-600 border border-gray-300 rounded-md flex items-center justify-center text-white text-xs cursor-pointer hover:bg-blue-700 transition-colors"
          onClick={() => handleCardClick(card, source, sourceIndex, cardIndex)}
        >
          🂠
        </div>
      );
    }

    const isSelected = selectedCard && 
      selectedCard.source === source && 
      selectedCard.sourceIndex === sourceIndex && 
      selectedCard.cardIndex === cardIndex;

    return (
      <div
        key={`${source}-${sourceIndex}-${cardIndex}`}
        className={`
          w-7 h-10 sm:w-10 sm:h-14 md:w-12 md:h-16 border border-gray-300 rounded-md flex flex-col items-center justify-center cursor-pointer
          ${card.color === 'red' ? 'text-red-600' : 'text-black'}
          ${isSelected ? 'ring-2 ring-yellow-400' : ''}
          bg-white hover:bg-gray-50 transition-all
        `}
        onClick={() => handleCardClick(card, source, sourceIndex, cardIndex)}
      >
        <div className="text-xs sm:text-xs md:text-sm font-bold">{card.value}</div>
        <div className="text-xs sm:text-xs md:text-sm">{getSuitSymbol(card.suit)}</div>
      </div>
    );
  };

  const getSuitSymbol = (suit) => {
    const symbols = {
      hearts: '♥',
      diamonds: '♦',
      clubs: '♣',
      spades: '♠'
    };
    return symbols[suit];
  };

  const renderPile = (cards, source, sourceIndex) => {
    return (
      <div className="min-h-[3rem] sm:min-h-[4rem] md:min-h-[5rem] flex flex-col items-center">
        {cards.length === 0 ? (
          <div 
            className="w-7 h-10 sm:w-10 sm:h-14 md:w-12 md:h-16 border-2 border-dashed border-gray-600 rounded-md flex items-center justify-center cursor-pointer hover:border-gray-500 transition-colors bg-gray-800/20"
            onClick={() => handleEmptySpaceClick('tableau', sourceIndex)}
          >
            <div className="text-gray-500 text-xs">K</div>
          </div>
        ) : (
          cards.map((card, index) => (
            <div 
              key={index} 
              style={{ 
                marginTop: index > 0 ? '-1.2rem' : '0' 
              }}
              className="sm:mt-[-2.2rem] md:mt-[-3rem]"
            >
              {renderCard(card, source, sourceIndex, index)}
            </div>
          ))
        )}
      </div>
    );
  };

  // Check plays left on component mount
  useEffect(() => {
    checkPlaysLeft('solitaire');
  }, []);

  // Initialize game on component mount
  useEffect(() => {
    if (!isInitialized) {
      console.log('🎯 Component mounted, initializing game...');
      startNewGame();
    }
  }, [isInitialized]);

  // Check win condition whenever foundations change
  useEffect(() => {
    if (gameStarted && !gameCompleted && foundations.length > 0) {
      checkWinCondition();
    }
  }, [foundations, gameStarted, gameCompleted]);

  // Show loading state
  if (isLoading) {
    return (
      <div className="min-h-screen bg-black text-white relative overflow-hidden flex items-center justify-center">
        <div className="absolute inset-0 bg-gradient-to-br from-gray-900/30 via-black to-gray-900/30 pointer-events-none"></div>
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-purple-500/5 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-pink-500/5 rounded-full blur-3xl pointer-events-none"></div>
        
        <div className="text-center relative z-10">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-r from-purple-500/20 to-pink-500/20 border border-purple-500/30 flex items-center justify-center">
            <Star className="w-8 h-8 text-purple-400 animate-pulse" />
          </div>
          <h2 className="text-2xl font-bold text-white mb-2">Loading Solitaire...</h2>
          <div className="flex items-center justify-center space-x-1">
            <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce"></div>
            <div className="w-2 h-2 bg-pink-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
            <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white relative overflow-hidden">
      {/* Professional Background Effects */}
      <div className="absolute inset-0 bg-gradient-to-br from-gray-900/30 via-black to-gray-900/30 pointer-events-none"></div>
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-purple-500/5 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-pink-500/5 rounded-full blur-3xl pointer-events-none"></div>
      
      <div className="container mx-auto max-w-6xl px-2 sm:px-4 py-1 sm:py-2 relative z-10">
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
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold bg-gradient-to-r from-purple-400 via-pink-400 to-purple-400 bg-clip-text text-transparent">
              Solitaire
            </h1>
          </div>
          
          <div className="flex items-center gap-1 sm:gap-2 text-white">
            <div className="flex items-center gap-1 bg-black/40 px-2 py-1 rounded-lg border border-gray-800/50">
              <Timer className="w-3 h-3 sm:w-4 sm:h-4 text-purple-400" />
              <span className="font-mono text-xs sm:text-sm">{formatTime(elapsedTime)}</span>
            </div>
            <Button
              onClick={togglePause}
              className="bg-gray-800 hover:bg-gray-700 border border-gray-700 px-2 py-1 text-xs sm:text-sm"
              disabled={!gameStarted || gameCompleted}
            >
              {paused ? (
                <><Play className="w-3 h-3 mr-1" /> <span className="hidden sm:inline">Resume</span></>
              ) : (
                <><Pause className="w-3 h-3 mr-1" /> <span className="hidden sm:inline">Pause</span></>
              )}
            </Button>
          </div>
        </div>

        {/* Full-width Game Board - Reduced padding */}
        <div className="flex justify-center">
          <Card className="bg-black/60 border border-gray-800/50 backdrop-blur-sm p-1 sm:p-2 md:p-4 max-w-5xl w-full">
            <CardContent className="p-0 overflow-x-auto">
              {!gameStarted ? (
                <div className="text-center py-8 sm:py-12">
                  <div className="mb-4 sm:mb-6">
                    <div className="w-16 h-16 sm:w-20 sm:h-20 mx-auto mb-3 sm:mb-4 rounded-2xl bg-gradient-to-r from-purple-500/20 to-pink-500/20 border border-purple-500/30 flex items-center justify-center">
                      <Star className="w-8 h-8 sm:w-10 sm:h-10 text-purple-400" />
                    </div>
                    <h2 className="text-xl sm:text-2xl md:text-3xl font-bold text-white mb-3 sm:mb-4">Ready to Play Solitaire?</h2>
                    <p className="text-gray-300 text-lg leading-relaxed max-w-md mx-auto text-center">
                      Arrange all cards in ascending order by suit in the foundation piles. 
                      Use strategy and skill to complete the game!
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
                      <Button 
                        disabled 
                        className="bg-gray-600 cursor-not-allowed px-8 py-3 text-lg font-semibold"
                      >
                        Come back tomorrow
                      </Button>
                    ) : (
                      <Button 
                        onClick={() => window.open('https://mint-id.xito.fun', '_blank')}
                        className="bg-gradient-to-r from-purple-500 to-cyan-500 hover:shadow-lg hover:shadow-purple-500/25 px-8 py-3 text-lg font-semibold"
                      >
                        Get XITOFIED
                      </Button>
                    )
                  ) : (
                    <Button 
                      onClick={startGame} 
                      className="bg-gradient-to-r from-purple-500 to-pink-500 hover:shadow-lg hover:shadow-purple-500/25 px-8 py-3 text-lg font-semibold"
                    >
                      Start Game
                    </Button>
                  )}
                  
                  {playsLeft === 0 && !user?.nftMintAddress && (
                    <div className="mt-4 p-4 bg-purple-900/20 rounded-xl border border-purple-500/30">
                      <p className="text-purple-300 text-sm">
                        You've reached your daily limit of 2 plays. Get XITOFIED to play 10 times a day!
                      </p>
                    </div>
                  )}
                </div>
              ) : gameCompleted ? (
                <div className="text-center py-8 sm:py-12">
                  <div className="mb-4 sm:mb-6">
                    <div className="w-16 h-16 sm:w-20 sm:h-20 mx-auto mb-3 sm:mb-4 rounded-2xl bg-gradient-to-r from-green-500/20 to-emerald-500/20 border border-green-500/30 flex items-center justify-center">
                      <CheckCircle className="w-8 h-8 sm:w-10 sm:h-10 text-green-400" />
                    </div>
                    <h2 className="text-xl sm:text-2xl md:text-3xl font-bold text-white mb-3 sm:mb-4">You Won!</h2>
                    <div className="bg-black/40 rounded-2xl p-3 sm:p-4 mb-4 sm:mb-6 border border-gray-800/50">
                      <p className="text-lg sm:text-xl font-bold text-purple-400 mb-1 sm:mb-2">Time: {formatTime(elapsedTime)}</p>
                      <p className="text-sm sm:text-base text-gray-300">Moves: {moves}</p>
                      <p className="text-sm sm:text-base text-gray-300">Score: {calculateScore()}</p>
                    </div>
                  </div>
                  <div className="space-x-4">
                    <Button 
                      onClick={startNewGame} 
                      className="bg-gradient-to-r from-purple-500 to-pink-500 hover:shadow-lg hover:shadow-purple-500/25 px-6 py-3"
                    >
                      New Game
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
                <div className="space-y-6">
                  {/* Stock and Waste */}
                  <div className="flex justify-between items-center">
                    <div className="flex items-center space-x-4">
                      <div className="text-center">
                        <div
                          className="w-7 h-10 sm:w-10 sm:h-14 md:w-12 md:h-16 bg-blue-600 border border-gray-300 rounded-md flex items-center justify-center text-white text-xs cursor-pointer hover:bg-blue-700 transition-colors"
                          onClick={drawFromStock}
                        >
                          🂠
                        </div>
                        <p className="text-white text-xs mt-1">Stock ({stock.length})</p>
                      </div>
                      <div className="text-center">
                        <div className="w-7 h-10 sm:w-10 sm:h-14 md:w-12 md:h-16 flex items-center justify-center">
                          {waste.length > 0 ? (
                            renderCard(waste[waste.length - 1], 'waste', 0, waste.length - 1)
                          ) : (
                            <div className="w-7 h-10 sm:w-10 sm:h-14 md:w-12 md:h-16 border-2 border-dashed border-gray-600 rounded-md flex items-center justify-center bg-gray-800/20">
                              <div className="text-gray-500 text-xs">Waste</div>
                            </div>
                          )}
                        </div>
                        <p className="text-white text-xs mt-1">Waste</p>
                      </div>
                    </div>
                    
                    {/* Foundations */}
                    <div className="flex space-x-2">
                      {foundations.map((foundation, index) => (
                        <div key={index} className="text-center">
                          <div 
                            className="w-7 h-10 sm:w-10 sm:h-14 md:w-12 md:h-16 border-2 border-dashed border-gray-400 rounded-md flex items-center justify-center cursor-pointer hover:border-gray-300 transition-colors"
                            onClick={() => foundation.length === 0 ? handleEmptySpaceClick('foundation', index) : null}
                          >
                            {foundation.length > 0 ? (
                              renderCard(foundation[foundation.length - 1], 'foundation', index, foundation.length - 1)
                            ) : (
                              <div className="text-gray-500 text-xs">♠</div>
                            )}
                          </div>
                          <p className="text-white text-xs mt-1">{index + 1}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Tableau */}
                  <div className="grid grid-cols-7 gap-2">
                    {tableau.map((pile, index) => (
                      <div key={index} className="text-center">
                        {renderPile(pile, 'tableau', index)}
                        <p className="text-white text-xs mt-1">Pile {index + 1}</p>
                      </div>
                    ))}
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

export default Solitaire;
