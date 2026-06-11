"use client";

import React, { useEffect, useState, useRef } from 'react';
import { useGameStore } from '@/store/gameStore';
import { audioEngine } from '@/audio/audioEngine';

interface GameEntity {
  id: number;
  type: 'letter' | 'obstacle';
  lane: number;
  y: number; // y coordinate in percentage from top (0% to 100%)
}

export const Level3ChaosCity: React.FC = () => {
  const setScreen = useGameStore((state) => state.setScreen);
  const completeLevel = useGameStore((state) => state.completeLevel);
  const updateStats = useGameStore((state) => state.updateStats);
  const mute = useGameStore((state) => state.settings.mute);
  const musicVolume = useGameStore((state) => state.settings.musicVolume);
  const sfxVolume = useGameStore((state) => state.settings.sfxVolume);

  // local overlay states
  const [showIntro, setShowIntro] = useState(true);
  const [showGameOver, setShowGameOver] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  // Game stats
  const [timer, setTimer] = useState(60);
  const [letters, setLetters] = useState(0);
  const [lives, setLives] = useState(5);
  const [score, setScore] = useState(1420);

  // Player position (lane index: 0, 1, 2)
  const [playerLane, setPlayerLane] = useState(1);
  const lanePercentages = [15, 50, 85]; // left, center, right percentages

  // Entities falling down the screen
  const [entities, setEntities] = useState<GameEntity[]>([]);
  const entityIdRef = useRef(0);

  // Screen shake / hit effect
  const [shake, setShake] = useState(false);
  const [flash, setFlash] = useState(false);

  useEffect(() => {
    audioEngine.updateVolume(mute, musicVolume, sfxVolume);
    audioEngine.playBgm('boss');
  }, [mute, musicVolume, sfxVolume]);

  // Main 60-second Timer Loop
  useEffect(() => {
    if (showIntro || showGameOver || showSuccess) return;

    const interval = setInterval(() => {
      setTimer((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          if (letters < 5) {
            audioEngine.playGameOver();
            setShowGameOver(true);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [showIntro, showGameOver, showSuccess, letters]);

  // Entity Spawner Loop
  useEffect(() => {
    if (showIntro || showGameOver || showSuccess) return;

    const spawner = setInterval(() => {
      const isObstacle = Math.random() > 0.4;
      const targetLane = Math.floor(Math.random() * 3);
      
      const newEntity: GameEntity = {
        id: entityIdRef.current++,
        type: isObstacle ? 'obstacle' : 'letter',
        lane: targetLane,
        y: 0,
      };
      
      setEntities((prev) => [...prev, newEntity]);
    }, 1200);

    return () => clearInterval(spawner);
  }, [showIntro, showGameOver, showSuccess]);

  // Physics & Collision Update Loop
  useEffect(() => {
    if (showIntro || showGameOver || showSuccess) return;

    const physics = setInterval(() => {
      setEntities((prevEntities) => {
        const nextEntities: GameEntity[] = [];

        for (const ent of prevEntities) {
          const nextY = ent.y + 2.5; // fall speed percentage

          // Collision Check: Player is at y = 80
          if (nextY >= 75 && nextY <= 85 && ent.lane === playerLane) {
            // Trigger Collision
            if (ent.type === 'letter') {
              audioEngine.playPickup();
              setLetters((l) => {
                const nextL = l + 1;
                if (nextL >= 5) {
                  audioEngine.playVictory();
                  setShowSuccess(true);
                }
                return nextL;
              });
              setScore((s) => s + 200);
            } else {
              audioEngine.playDamage();
              setLives((lvl) => {
                const nextLvl = lvl - 1;
                if (nextLvl <= 0) {
                  audioEngine.playGameOver();
                  setShowGameOver(true);
                  return 0;
                }
                return nextLvl;
              });
              setShake(true);
              setFlash(true);
              setTimeout(() => { setShake(false); setFlash(false); }, 200);
            }
            continue; // Collided entities disappear
          }

          if (nextY < 100) {
            nextEntities.push({ ...ent, y: nextY });
          }
        }

        return nextEntities;
      });
    }, 30); // 30ms ticks (~33 fps)

    return () => clearInterval(physics);
  }, [playerLane, showIntro, showGameOver, showSuccess]);

  // Key Event Listeners for Player Control
  useEffect(() => {
    if (showIntro || showGameOver || showSuccess) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') && playerLane > 0) {
        audioEngine.playBlip();
        setPlayerLane((prev) => prev - 1);
      }
      if ((e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') && playerLane < 2) {
        audioEngine.playBlip();
        setPlayerLane((prev) => prev + 1);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [playerLane, showIntro, showGameOver, showSuccess]);

  const handleRetry = () => {
    audioEngine.playSelect();
    setTimer(60);
    setLetters(0);
    setLives(5);
    setPlayerLane(1);
    setEntities([]);
    setShowGameOver(false);
    setShowSuccess(false);
    setShowIntro(false);
  };

  return (
    <div className="relative w-full h-full min-h-screen bg-[#110e04] select-none text-on-surface">
      <div className="crt-overlay fixed inset-0 z-50 pointer-events-none"></div>

      {/* Top AppBar */}
      <header className="fixed top-0 left-0 w-full z-40 flex justify-between items-center px-margin h-16 bg-surface border-b-4 border-secondary-container shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => { audioEngine.playSelect(); setScreen('WorldMap'); }}
            className="btn-retro bg-surface-container text-on-surface border-2 border-black px-3 py-1.5 font-label-caps text-[8px] cursor-pointer"
          >
            ⬅ MAP
          </button>
          <div className="w-10 h-10 bg-primary-container border-2 border-primary overflow-hidden">
            <img 
              alt="Hero Portrait" 
              className="w-full h-full object-contain pixelated"
              src="https://lh3.googleusercontent.com/aida-public/AB6AXuCbx4OHvE4B57JBTfFBCPjisj3o5AOYFpA77qx2w9fiblBvEZy-kjJgL8zEuK8W6bMi0UHbN73Am4-I6mUUyqgvdKJdwAnTszoo2lpbglYr1jIsgqJ2-7dpTkA_WrBIHbNX50EN8otwasDSEqw94mu0thgBQhMJ9VEwSUmb3BbxuwISCLXI7Ph-pSAz0KKLW2Y8AvjYMdOe6hQOeLvJS4hBrxMonUeh_jOLrxoNCl4azryi2776QhUAQVKiUFf6mDWh5OMlGR_pihbJ"
            />
          </div>
          <h1 className="font-label-caps text-label-caps text-primary text-[8px]">HERO STATUS</h1>
        </div>
        <div className="flex items-center gap-4">
          <span className="material-symbols-outlined text-primary text-xl">swords</span>
        </div>
      </header>

      {/* Main Container */}
      <main className="pt-16 pb-20 h-screen flex relative overflow-hidden bg-black">
        
        {/* Left Sidebar: Instructions */}
        <aside className="w-80 h-full bg-surface-container border-r-4 border-secondary-container p-6 flex flex-col gap-6 z-20">
          <div className="border-4 border-primary p-4 bg-surface shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
            <h2 className="font-headline-md text-primary text-[10px] mb-4 leading-tight">URGENT MESSAGE</h2>
            <p className="text-[7px] leading-loose text-on-surface-variant">
              The Evil Boredom Monster is getting stronger. Reach Crystal Castle before sunset.
            </p>
          </div>

          <div className="flex-1 border-4 border-outline p-4 bg-surface-container-low dither-bg">
            <h3 className="font-label-caps text-[8px] text-secondary mb-4">OBJECTIVES</h3>
            <ul className="space-y-4 text-[7px]">
              <li className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-sm">
                  {letters >= 5 ? 'check_box' : 'check_box_outline_blank'}
                </span>
                <span>COLLECT 5 MAGIC LETTERS ({letters}/5)</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-sm">check_box_outline_blank</span>
                <span>AVOID SPEED OBSTACLES</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-sm">check_box_outline_blank</span>
                <span>REACH THE CITY EXIT (60s)</span>
              </li>
            </ul>
          </div>

          {/* Minimap preview */}
          <div className="h-28 w-full border-4 border-secondary-container bg-black overflow-hidden relative">
            <img 
              className="w-full h-full object-cover opacity-50" 
              alt="Cyberpunk city skyline"
              src="https://lh3.googleusercontent.com/aida-public/AB6AXuBKdasqgp2bP3dJRJhn8coNRz45Dn29S4zT3jWotpUkC4LTrFeexJPTzL0DhzQiALVZEiHHWuxU8zz6pFdA03ugiaB8BYC_YQtWd41z3Bfpj62e-GO6IF8j5VRm2S-52mcGWglHsn91uJQ4WHewUxnWSqwr0eYHl890Ng7hPu2DGYMcTIDU84qDxs2Pm1B8h-V7KPm-ayMAhdzue1VPgdd9r2Y8wOasGT41atr0g6EMdhVivkuSIuKNnn6G8ICnmdPPM9x0U-uHCbf5"
            />
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="font-label-caps text-secondary text-[8px] animate-pulse">MINIMAP</span>
            </div>
          </div>
        </aside>

        {/* Center: Interactive Runner Screen */}
        <section 
          className={`flex-1 relative bg-[#1a1a2e] overflow-hidden border-r-4 border-secondary-container transition-colors duration-100 ${
            flash ? 'bg-red-900/60' : ''
          } ${shake ? 'animate-shake' : ''}`}
        >
          {/* Parallax Skyline */}
          <div className="absolute inset-x-0 top-0 h-48 opacity-30 z-0 bg-repeat-x bg-cover pointer-events-none" style={{ backgroundImage: "url('https://lh3.googleusercontent.com/aida-public/AB6AXuDlvqB3NE50-c0o59tSK3_pOq7NIa9m9oi_5i007dNihMih2y69hldRPNlORqTjBGr1mkvQIS73p2G1KBDrMtP0o88V4r9AMHNwPXhR3bWqkavP_ibseEXW-wdLiSZnU0gKpN6pf7l-fNVpXAa1qAe-ArR3M-j771B-TPiudrjOOoANtmaBct90PXIMQHV4j9iPawLA-QSOmaRq_4iEFjwN0nGO2tR-ixEOqQAv8QwiTDWbVLFu_rraSnvyC-kWTWA4OkrbV1QQzpvf')" }}></div>

          {/* Lane Dividers */}
          <div className="absolute inset-y-0 left-1/3 w-0.5 border-l-2 border-dashed border-primary-container/20"></div>
          <div className="absolute inset-y-0 right-1/3 w-0.5 border-l-2 border-dashed border-primary-container/20"></div>

          {/* Road markings scrolling animation */}
          <div className="absolute inset-0 z-0 road-scroll opacity-25"></div>

          {/* Runner Entities (Love Letters & Obstacles) */}
          {entities.map((ent) => (
            <div
              key={ent.id}
              className="absolute z-20 -translate-x-1/2 -translate-y-1/2 flex items-center justify-center transition-all duration-300"
              style={{
                left: `${lanePercentages[ent.lane]}%`,
                top: `${ent.y}%`,
              }}
            >
              {ent.type === 'letter' ? (
                <span className="material-symbols-outlined text-primary text-4xl animate-bounce">mail</span>
              ) : (
                <div className="w-16 h-10 bg-secondary-container border-4 border-black pixel-border flex items-center justify-center shadow-lg">
                  <span className="material-symbols-outlined text-white text-md">warning</span>
                </div>
              )}
            </div>
          ))}

          {/* Player Car Sprite */}
          <div 
            className="absolute bottom-16 -translate-x-1/2 w-16 h-24 transition-all duration-150 ease-out z-30"
            style={{ left: `${lanePercentages[playerLane]}%` }}
          >
            <div className="w-full h-full bg-primary-container border-4 border-black relative pixel-border shadow-[4px_4px_0_0_#000]">
              <div className="absolute top-2 left-2 right-2 h-4 bg-black/40"></div>
              <div className="absolute bottom-2 left-1 right-1 h-2 bg-secondary"></div>
              {/* Particles */}
              <div className="absolute -bottom-4 left-4 w-2 h-2 bg-primary animate-ping"></div>
              <div className="absolute -bottom-6 left-8 w-2 h-2 bg-secondary animate-ping delay-75"></div>
            </div>
          </div>

          {/* Touch Controls (Mobile fallback) */}
          <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex items-center gap-12 z-40 md:hidden">
            <div className="flex gap-4">
              <button 
                onClick={() => playerLane > 0 && setPlayerLane((prev) => prev - 1)}
                className="w-16 h-16 bg-surface-container border-4 border-primary pixel-btn-shadow flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-primary">arrow_back</span>
              </button>
              <button 
                onClick={() => playerLane < 2 && setPlayerLane((prev) => prev + 1)}
                className="w-16 h-16 bg-surface-container border-4 border-primary pixel-btn-shadow flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-primary">arrow_forward</span>
              </button>
            </div>
          </div>
        </section>

        {/* Right Sidebar: HUD */}
        <aside className="w-80 h-full bg-surface-container border-l-4 border-secondary-container p-6 flex flex-col gap-6 z-20">
          {/* Hearts */}
          <div className="space-y-2">
            <label className="font-label-caps text-[8px] text-secondary">HULL INTEGRITY</label>
            <div className="flex gap-1.5">
              {[...Array(5)].map((_, i) => (
                <span 
                  key={i} 
                  className={`material-symbols-outlined text-xl ${i < lives ? 'text-secondary-container' : 'text-secondary opacity-30'}`}
                >
                  favorite
                </span>
              ))}
            </div>
          </div>

          {/* Stats Box */}
          <div className="grid grid-cols-1 gap-4">
            {/* Letters count */}
            <div className="bg-surface border-4 border-outline p-4 shadow-[4px_4px_0_0_#000]">
              <div className="flex justify-between items-center mb-2">
                <span className="text-[7px] font-label-caps">LETTERS</span>
                <span className="text-primary-container font-headline-md text-sm">{letters}/5</span>
              </div>
              <div className="w-full h-4 bg-surface-container-highest border-2 border-black">
                <div className="h-full bg-primary-container transition-all" style={{ width: `${(letters / 5) * 100}%` }}></div>
              </div>
            </div>

            {/* Timer */}
            <div className="bg-surface border-4 border-outline p-4 shadow-[4px_4px_0_0_#000]">
              <div className="flex justify-between items-center mb-2">
                <span className="text-[7px] font-label-caps">TIMER</span>
                <span className="text-secondary font-headline-md text-sm">{timer}s</span>
              </div>
              <div className="w-full h-2 bg-surface-container-highest overflow-hidden">
                <div className="h-full bg-secondary" style={{ width: `${(timer / 60) * 100}%` }}></div>
              </div>
            </div>

            {/* Score */}
            <div className="bg-surface border-4 border-primary p-4 shadow-[4px_4px_0_0_#000]">
              <div className="text-[7px] font-label-caps mb-1">SCORE</div>
              <div className="text-lg text-primary-container font-headline-lg tabular-nums">
                {score.toString().padStart(6, '0')}
              </div>
            </div>
          </div>

          {/* Distance */}
          <div className="mt-auto border-4 border-secondary-container p-4 bg-black flex flex-col items-center">
            <span className="text-[6px] font-label-caps text-secondary mb-4">DISTANCE TO CASTLE</span>
            <div className="relative w-full h-8 bg-surface-container flex items-center px-1">
              <div 
                className="absolute w-6 h-6 flex items-center justify-center bg-primary border-2 border-black z-10 transition-all duration-300"
                style={{ left: `${Math.min(85, (letters / 5) * 80)}%` }}
              >
                <span className="material-symbols-outlined text-[10px] text-on-primary">directions_car</span>
              </div>
              <div className="h-1 w-full bg-outline/20"></div>
              <div className="absolute right-1 w-8 h-8 flex items-center justify-center text-primary-container">
                <span className="material-symbols-outlined text-xl">fort</span>
              </div>
            </div>
          </div>
        </aside>

        {/* Intro overlay */}
        {showIntro && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80">
            <div className="bg-[#1a1a2e] pixel-border border-4 border-primary p-6 text-center max-w-sm">
              <h1 className="font-headline-lg text-sm text-primary mb-2">🚗 LEVEL 3</h1>
              <h2 className="font-headline-md text-[10px] text-on-surface mb-4">CHAOS CITY SPEEDWAY</h2>
              <p className="text-[7px] leading-loose text-on-surface-variant mb-6">
                Avoid obstacles by switching lanes with Left/Right arrow keys (or A/D). Collect 5 Magic Letters before the 60-second timer hits 0!
              </p>
              <button 
                className="bg-primary text-on-primary font-label-caps text-[8px] py-2 px-6 border-2 border-black pixel-border hover:bg-primary-container"
                onClick={() => setShowIntro(false)}
              >
                START RACE
              </button>
            </div>
          </div>
        )}

        {/* Gameover overlay */}
        {showGameOver && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/95">
            <div className="bg-surface-container border-4 border-error p-6 text-center max-w-sm animate-glitch">
              <h1 className="font-headline-lg text-sm text-error mb-2 animate-flash">GAME OVER</h1>
              <p className="text-[7px] text-on-surface-variant mb-6 leading-loose">
                You crashed too many times or ran out of time! Try again.
              </p>
              <button 
                className="bg-error text-white font-label-caps text-[8px] py-3 px-6 border-2 border-black pixel-border hover:bg-red-500"
                onClick={handleRetry}
              >
                RESTART RACE
              </button>
            </div>
          </div>
        )}

        {/* Success overlay */}
        {showSuccess && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/90">
            <div className="bg-surface-container-high border-4 border-primary p-6 text-center max-w-sm">
              <h1 className="font-headline-lg text-sm text-primary mb-2 animate-pulse">STAGE CLEAR!</h1>
              <p className="text-[7px] text-on-surface-variant mb-6">
                You've escaped the chaos city speedway. Crystal Castle is ahead!
              </p>
              <button 
                className="w-full bg-primary text-black font-label-caps text-[8px] py-3 border-2 border-black pixel-border hover:bg-primary-container"
                onClick={() => completeLevel(3)}
              >
                NEXT LEVEL
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Global Footer Navigation */}
      <nav className="fixed bottom-0 left-0 w-full z-40 flex justify-around items-center h-20 px-4 bg-surface-container border-t-4 border-secondary-container shadow-[0px_-4px_0px_0px_rgba(0,0,0,1)]">
        <a 
          onClick={() => { audioEngine.playBlip(); setScreen('WorldMap'); }}
          className="flex flex-col items-center justify-center text-on-surface-variant opacity-85 p-1 hover:bg-surface-variant transition-colors cursor-pointer"
        >
          <span className="material-symbols-outlined">map</span>
          <span className="font-label-caps text-[8px]">MAP</span>
        </a>
        <a 
          onClick={() => { audioEngine.playBlip(); setScreen('InventoryScreen'); }}
          className="flex flex-col items-center justify-center text-on-surface-variant opacity-85 p-1 hover:bg-surface-variant transition-colors cursor-pointer"
        >
          <span className="material-symbols-outlined">backpack</span>
          <span className="font-label-caps text-[8px]">BAG</span>
        </a>
        <a 
          onClick={() => { audioEngine.playBlip(); setScreen('PauseScreen'); }}
          className="flex flex-col items-center justify-center text-on-surface-variant opacity-85 p-1 hover:bg-surface-variant transition-colors cursor-pointer"
        >
          <span className="material-symbols-outlined">settings</span>
          <span className="font-label-caps text-[8px]">SETTINGS</span>
        </a>
      </nav>
    </div>
  );
};
