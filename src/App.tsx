import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, SkipForward, SkipBack, RefreshCcw, Gamepad2, Volume2, VolumeX, Code2 } from 'lucide-react';

const GRID_SIZE = 20;
const INITIAL_SNAKE = [{ x: 10, y: 10 }, { x: 10, y: 11 }];
const INITIAL_DIRECTION = { x: 0, y: -1 };
const INITIAL_SPEED = 150;

const TRACKS = [
  { id: 1, title: 'Synthwave Engine (AI Generated)', author: 'Cyber Grid', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3' },
  { id: 2, title: 'Neon Nights Protocol (AI Generated)', author: 'Vector System', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3' },
  { id: 3, title: 'Overdrive Array (AI Generated)', author: 'Logic Bomb', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3' },
];

export default function App() {
  // Snake State
  const [snake, setSnake] = useState<{ x: number; y: number }[]>(INITIAL_SNAKE);
  const [direction, setDirection] = useState(INITIAL_DIRECTION);
  const [food, setFood] = useState({ x: 5, y: 5 });
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [gameStarted, setGameStarted] = useState(false);
  const [highScore, setHighScore] = useState(0);
  
  // Refs
  const directionQueueRef = useRef<{x: number, y: number}[]>([]);
  const lastTickDirectionRef = useRef(INITIAL_DIRECTION);
  const gameLoopRef = useRef<NodeJS.Timeout | null>(null);

  // Music State
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.5);
  const [isMuted, setIsMuted] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const resetGame = () => {
    setSnake(INITIAL_SNAKE);
    directionQueueRef.current = [];
    lastTickDirectionRef.current = INITIAL_DIRECTION;
    setDirection(INITIAL_DIRECTION);
    setScore(0);
    setGameOver(false);
    spawnFood();
  };

  const spawnFood = useCallback(() => {
     let newFood;
     while (true) {
       newFood = { 
         x: Math.floor(Math.random() * GRID_SIZE), 
         y: Math.floor(Math.random() * GRID_SIZE) 
       };
       // Avoid spawning on snake
       // eslint-disable-next-line no-loop-func
       if (!snake.some(segment => segment.x === newFood.x && segment.y === newFood.y)) {
         break;
       }
     }
     setFood(newFood);
  }, [snake]);

  useEffect(() => {
    spawnFood();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
       // Prevent default scrolling for arrows and space
       if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
         e.preventDefault();
       }

       if (e.key === ' ' && !gameStarted) {
         setGameStarted(true);
       }

       if (e.key === ' ' && gameOver) {
         resetGame();
         return;
       }

       const tailDir = directionQueueRef.current.length > 0
         ? directionQueueRef.current[directionQueueRef.current.length - 1]
         : lastTickDirectionRef.current;

       let newDir;

       if ((e.key === 'ArrowUp' || e.key.toLowerCase() === 'w') && tailDir.y === 0) newDir = { x: 0, y: -1 };
       else if ((e.key === 'ArrowDown' || e.key.toLowerCase() === 's') && tailDir.y === 0) newDir = { x: 0, y: 1 };
       else if ((e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') && tailDir.x === 0) newDir = { x: -1, y: 0 };
       else if ((e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') && tailDir.x === 0) newDir = { x: 1, y: 0 };
       
       if (newDir && directionQueueRef.current.length < 3) {
         directionQueueRef.current.push(newDir);
       }
    };
    
    // Focus the board to ensure keys are captured if the user clicks inside the container
    const contentTarget = document.getElementById("game-board");
    contentTarget?.focus();

    window.addEventListener('keydown', handleKeyDown, { passive: false });
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameOver, gameStarted]);

  // Main game loop
  useEffect(() => {
    if (!gameStarted || gameOver) return;

    gameLoopRef.current = setInterval(() => {
      setSnake(prevSnake => {
        let dir = lastTickDirectionRef.current;
        if (directionQueueRef.current.length > 0) {
          dir = directionQueueRef.current.shift()!;
        }
        lastTickDirectionRef.current = dir;
        
        const head = prevSnake[0];
        const newHead = { x: head.x + dir.x, y: head.y + dir.y };

        // Collisions: walls
        if (newHead.x < 0 || newHead.x >= GRID_SIZE || newHead.y < 0 || newHead.y >= GRID_SIZE) {
          endGame();
          return prevSnake;
        }

        // Collisions: self
        if (prevSnake.some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
          endGame();
          return prevSnake;
        }

        const newSnake = [newHead, ...prevSnake];

        // Eat food
        if (newHead.x === food.x && newHead.y === food.y) {
          setScore(s => s + 10);
          spawnFood();
        } else {
          newSnake.pop(); // Remove tail
        }

        return newSnake;
      });
    }, Math.max(INITIAL_SPEED - (score / 10) * 2, 50));

    return () => {
      if (gameLoopRef.current) clearInterval(gameLoopRef.current);
    };
  }, [gameStarted, gameOver, food, score, spawnFood]);

  const endGame = () => {
    setGameOver(true);
    setHighScore(prev => Math.max(prev, score));
  };

  // Music Player logic
  const currentTrack = TRACKS[currentTrackIndex];

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume;
    }
  }, [volume, isMuted]);

  useEffect(() => {
    if (isPlaying && audioRef.current) {
      audioRef.current.play().catch(e => console.error("Audio playback error:", e));
    } else if (!isPlaying && audioRef.current) {
      audioRef.current.pause();
    }
  }, [isPlaying, currentTrackIndex]);

  const togglePlay = () => setIsPlaying(!isPlaying);
  
  const playNextTrack = () => {
    setCurrentTrackIndex((prev) => (prev + 1) % TRACKS.length);
    setIsPlaying(true);
  };
  
  const playPrevTrack = () => {
    setCurrentTrackIndex((prev) => (prev - 1 + TRACKS.length) % TRACKS.length);
    setIsPlaying(true);
  };

  const handleTrackEnd = () => {
    playNextTrack();
  };

  return (
    <div className="min-h-screen bg-[#050505] text-white font-sans flex flex-col items-center p-6 relative overflow-hidden bg-[radial-gradient(circle_at_50%_50%,#0f0f15_0%,#050505_100%)]">
      
      {/* Background ambient light */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-3/4 h-3/4 bg-[#00f3ff]/5 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-[#ff00ff]/5 rounded-full blur-[100px] pointer-events-none" />

      {/* Header */}
      <header className="mb-8 flex justify-between items-center z-10 w-full max-w-5xl px-2">
        <div className="flex items-center gap-4">
          <h1 className="text-2xl font-black neon-glow-cyan text-white tracking-[2px]">
            SYNTH-STRIKE
          </h1>
          <div className="bg-[#00f3ff]/10 px-3 py-1 rounded-full text-xs text-[#00f3ff]">
            BETA 0.4.2
          </div>
        </div>
      </header>

      {/* Main Layout: Game + Music Player */}
      <div className="flex flex-col xl:flex-row gap-6 items-center xl:items-stretch z-10 w-full max-w-6xl justify-center">
        
        {/* Game Area */}
        <div className="panel neon-border relative flex flex-col items-center self-center w-full max-w-lg p-6">
          
          <div className="w-full flex justify-between items-center mb-4 px-2">
            <div className="text-left">
              <div className="text-[10px] opacity-50 uppercase text-white">Current Score</div>
              <div className="text-[28px] font-black neon-glow-cyan text-white leading-none mt-1">{score.toString()}</div>
            </div>
            <div className="text-right">
              <div className="text-[10px] opacity-50 uppercase text-white">High Score</div>
              <div className="text-xl font-bold neon-glow-pink text-white leading-none mt-1">{highScore.toString()}</div>
            </div>
          </div>

          <div 
            id="game-board"
            tabIndex={0}
            className="game-container grid gap-[1px] p-[1px] relative group outline-none"
            style={{
              gridTemplateColumns: `repeat(${GRID_SIZE}, minmax(0, 1fr))`,
              gridTemplateRows: `repeat(${GRID_SIZE}, minmax(0, 1fr))`,
              width: 'min(90vw, 400px)',
              height: 'min(90vw, 400px)'
            }}
          >
            {/* Grid cells */}
            {Array.from({ length: GRID_SIZE * GRID_SIZE }).map((_, i) => {
              const x = i % GRID_SIZE;
              const y = Math.floor(i / GRID_SIZE);
              const isFood = x === food.x && y === food.y;
              const isSnakeHead = x === snake[0].x && y === snake[0].y;
              const isSnakeBody = snake.some((seg, idx) => idx !== 0 && seg.x === x && seg.y === y);

              let cellClass = "game-cell w-full h-full flex items-center justify-center";
              if (isSnakeHead) cellClass += " snake-head";
              else if (isSnakeBody) cellClass += " snake-body";
              else if (isFood) cellClass += " food animate-bounce";

              return <div key={i} className={cellClass} />;
            })}

            {/* Overlays */}
            {!gameStarted && (
              <div className="absolute inset-0 bg-[#050505]/80 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center">
                <Gamepad2 className="w-16 h-16 text-[#00f3ff] mb-4 animate-bounce" />
                <h2 className="text-2xl font-bold text-white mb-2 tracking-wide neon-glow-cyan">SYSTEM READY</h2>
                <p className="text-white/60 mb-6 text-sm max-w-[250px]">
                  Use <kbd className="bg-white/5 px-2 py-1 mx-1 rounded border border-white/10 text-white shadow-sm">W A S D</kbd> or <kbd className="bg-white/5 px-2 py-1 mx-1 rounded border border-white/10 text-white shadow-sm">Arrows</kbd> to maneuver.
                </p>
                <button 
                  onClick={() => setGameStarted(true)}
                  className="px-8 py-3 bg-[#00f3ff] text-black font-bold rounded neon-border transition-all hover:scale-105 active:scale-95 cursor-pointer"
                >
                  INITIALIZE
                </button>
              </div>
            )}

            {gameOver && (
              <div className="absolute inset-0 bg-[#000]/90 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center z-10 border border-[#ff00ff]/20 shadow-[0_0_20px_rgba(255,0,255,0.1)]">
                <h2 className="text-3xl font-black text-white mb-2 neon-glow-pink tracking-widest">
                  CRITICAL ERROR
                </h2>
                <div className="text-white/90 text-xl mb-6 flex flex-col items-center">
                  <span className="text-sm opacity-60">FINAL SCORE</span>
                  <span className="text-4xl neon-glow-cyan font-bold my-2 text-[#00f3ff]">
                    {score.toString()}
                  </span>
                </div>
                <button 
                  onClick={resetGame}
                  className="flex items-center gap-2 px-8 py-3 bg-white/5 hover:bg-white/10 text-white font-bold rounded neon-border transition-all hover:scale-105 active:scale-95 cursor-pointer"
                >
                  <RefreshCcw size={18} />
                  REBOOT
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Media Player */}
        <div className="panel neon-border w-full max-w-sm flex flex-col self-center min-h-[400px] p-6">
          <div className="flex items-center justify-between mb-8">
            <span className="flex items-center gap-2 text-white/50 text-[12px] font-bold tracking-widest uppercase">
              <Code2 size={16} /> Neural Audio Lib
            </span>
            <span className="text-xs text-[#00f3ff] bg-[#00f3ff]/10 px-2 py-1 rounded-full">
              TRK 0{currentTrackIndex + 1}
            </span>
          </div>

          <div className="flex flex-col items-center text-center mb-10 relative flex-1 justify-center">
            {/* Visualizer animation mock */}
            <div className="flex items-end h-20 gap-[2px] mb-8 opacity-90 w-full justify-center">
              {Array.from({ length: 15 }).map((_, i) => (
                <div 
                  key={i} 
                  className={`w-[6px] bg-gradient-to-t from-[#00f3ff] to-[#ff00ff] rounded-t-[3px] transition-all duration-150 ${isPlaying ? 'animate-pulse' : 'h-[20%]'}`}
                  style={{ 
                    height: isPlaying ? `${Math.random() * 80 + 20}%` : '20%',
                    animationDelay: `${i * 50}ms` 
                  }}
                />
              ))}
            </div>

            <h3 className="text-lg font-bold text-[#00f3ff] mb-1 leading-tight neon-glow-cyan">
              {currentTrack.title}
            </h3>
            <p className="text-white/50 text-[11px] uppercase tracking-wide">{currentTrack.author}</p>
          </div>

          <div className="flex flex-col gap-8 mt-auto">
            {/* Controls */}
            <div className="flex justify-center items-center gap-4">
              <button 
                onClick={playPrevTrack}
                className="w-10 h-10 flex items-center justify-center bg-white/5 border border-white/10 rounded-full hover:bg-white/10 text-white transition-all active:scale-95 cursor-pointer"
              >
                <SkipBack size={18} fill="currentColor" />
              </button>
              
              <button 
                onClick={togglePlay}
                className="w-[54px] h-[54px] flex items-center justify-center bg-[#00f3ff] text-black rounded-full border-none cursor-pointer hover:scale-105 active:scale-95 transition-all shadow-[0_0_10px_rgba(0,243,255,0.4)]"
              >
                {isPlaying ? <Pause size={24} fill="currentColor" /> : <Play size={24} fill="currentColor" className="ml-1" />}
              </button>

              <button 
                onClick={playNextTrack}
                className="w-10 h-10 flex items-center justify-center bg-white/5 border border-white/10 rounded-full hover:bg-white/10 text-white transition-all active:scale-95 cursor-pointer"
              >
                <SkipForward size={18} fill="currentColor" />
              </button>
            </div>

            {/* Volume */}
            <div className="flex items-center gap-3 px-4 py-3 bg-white/5 rounded-xl border border-white/10">
              <button onClick={() => setIsMuted(!isMuted)} className="text-white/50 hover:text-white transition-colors cursor-pointer">
                {isMuted || volume === 0 ? <VolumeX size={16} /> : <Volume2 size={16} />}
              </button>
              <input 
                type="range" 
                min="0" 
                max="1" 
                step="0.01" 
                value={isMuted ? 0 : volume}
                onChange={(e) => {
                  setVolume(parseFloat(e.target.value));
                  if (parseFloat(e.target.value) > 0) setIsMuted(false);
                }}
                className="w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:rounded-full hover:[&::-webkit-slider-thumb]:scale-125 transition-all"
              />
            </div>
          </div>

          <audio 
            ref={audioRef}
            src={currentTrack.url}
            onEnded={handleTrackEnd}
          />
        </div>

      </div>
    </div>
  );
}
