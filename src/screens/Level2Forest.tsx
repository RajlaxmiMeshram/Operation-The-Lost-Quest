"use client";

import React, { useEffect, useState, useRef } from 'react';
import { useGameStore } from '@/store/gameStore';
import { audioEngine } from '@/audio/audioEngine';

export const Level2Forest: React.FC = () => {
  const setScreen = useGameStore((state) => state.setScreen);
  const completeLevel = useGameStore((state) => state.completeLevel);
  const updateStats = useGameStore((state) => state.updateStats);
  const mute = useGameStore((state) => state.settings.mute);
  const musicVolume = useGameStore((state) => state.settings.musicVolume);
  const sfxVolume = useGameStore((state) => state.settings.sfxVolume);

  // Gameplay local state
  const [showIntro, setShowIntro] = useState(true);
  const [showGameOver, setShowGameOver] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  const [focus, setFocus] = useState(100);
  const [collectedCrystals, setCollectedCrystals] = useState<number>(0);

  // Player position (percentage coordinates)
  const [playerPos, setPlayerPos] = useState({ x: 50, y: 85 });
  const [facing, setFacing] = useState<'left' | 'right'>('right');

  // Crystal states
  const [crystals, setCrystals] = useState({
    c1: { x: 25, y: 65, collected: false, label: 'NEAR STUMP' },
    c2: { x: 65, y: 40, collected: false, label: 'IN BUSHES' },
    c3: { x: 35, y: 20, collected: false, label: 'NEAR EXIT' },
  });

  // Distraction positions
  const distractions = [
    { x: 60, y: 75, name: 'VIDEO GAMES', icon: 'videogame_asset', label: 'DISTRACTION!' },
    { x: 15, y: 50, name: 'FAST FOOD', icon: 'fastfood', label: 'TEMPTATION!' },
    { x: 70, y: 25, name: 'NAP STATION', icon: 'hotel', label: 'SLEEP TRAP!' },
  ];

  // Locked gate position
  const exitGate = { x: 50, y: 12 };
  const druidNpc = { x: 50, y: 78 };

  useEffect(() => {
    audioEngine.updateVolume(mute, musicVolume, sfxVolume);
    audioEngine.playBgm('level');
  }, [mute, musicVolume, sfxVolume]);

  // Focus draining loop
  useEffect(() => {
    if (showIntro || showGameOver || showSuccess) return;

    const timer = setInterval(() => {
      setFocus((prev) => {
        const next = prev - 1.5;
        if (next <= 0) {
          audioEngine.playGameOver();
          setShowGameOver(true);
          return 0;
        }
        return next;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [showIntro, showGameOver, showSuccess]);

  // Player Movement & Interaction Check
  useEffect(() => {
    if (showIntro || showGameOver || showSuccess) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const step = 4;
      let dx = 0;
      let dy = 0;

      if (e.key === 'w' || e.key === 'ArrowUp') dy = -step;
      if (e.key === 's' || e.key === 'ArrowDown') dy = step;
      if (e.key === 'a' || e.key === 'ArrowLeft') { dx = -step; setFacing('left'); }
      if (e.key === 'd' || e.key === 'ArrowRight') { dx = step; setFacing('right'); }

      if (dx !== 0 || dy !== 0) {
        setPlayerPos((prev) => {
          const nextX = Math.max(10, Math.min(90, prev.x + dx));
          const nextY = Math.max(10, Math.min(90, prev.y + dy));
          
          // Collision and Proximity checks
          checkCollisions(nextX, nextY);

          return { x: nextX, y: nextY };
        });
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [playerPos, showIntro, showGameOver, showSuccess, crystals, collectedCrystals, focus]);

  const checkCollisions = (x: number, y: number) => {
    const threshold = 6; // Proximity threshold percentage

    // 1. Crystal check
    let updatedCrystals = { ...crystals };
    let cCount = collectedCrystals;
    let crystalHit = false;

    for (const [key, crystal] of Object.entries(crystals)) {
      if (crystal.collected) continue;
      const d = Math.sqrt(Math.pow(x - crystal.x, 2) + Math.pow(y - crystal.y, 2));
      if (d < threshold) {
        updatedCrystals[key as keyof typeof crystals].collected = true;
        cCount++;
        crystalHit = true;
        audioEngine.playPickup();
      }
    }

    if (crystalHit) {
      setCrystals(updatedCrystals);
      setCollectedCrystals(cCount);
      updateStats({ heartsCollected: cCount });

      if (cCount === 3) {
        // Unlock exit
        audioEngine.playSelect();
      }
    }

    // 2. Distractions check
    for (const dist of distractions) {
      const d = Math.sqrt(Math.pow(x - dist.x, 2) + Math.pow(y - dist.y, 2));
      if (d < threshold) {
        audioEngine.playDamage();
        setFocus((prev) => Math.max(0, prev - 15));
        // Push player back slightly to avoid multiple instant collisions
        setPlayerPos((prev) => ({
          x: prev.x + (prev.x > dist.x ? 6 : -6),
          y: prev.y + (prev.y > dist.y ? 6 : -6),
        }));
        break;
      }
    }

    // 3. Exit gate check
    if (cCount === 3) {
      const d = Math.sqrt(Math.pow(x - exitGate.x, 2) + Math.pow(y - exitGate.y, 2));
      if (d < threshold) {
        audioEngine.playVictory();
        setShowSuccess(true);
      }
    }
  };

  const handleRetry = () => {
    audioEngine.playSelect();
    setFocus(100);
    setCollectedCrystals(0);
    setPlayerPos({ x: 50, y: 85 });
    setCrystals({
      c1: { x: 25, y: 65, collected: false, label: 'NEAR STUMP' },
      c2: { x: 65, y: 40, collected: false, label: 'IN BUSHES' },
      c3: { x: 35, y: 20, collected: false, label: 'NEAR EXIT' },
    });
    setShowGameOver(false);
    setShowSuccess(false);
  };

  return (
    <div className="relative w-full h-full min-h-screen bg-[#0d1b11] overflow-hidden pt-16 pb-20 select-none">
      <div className="absolute inset-0 scanline-overlay crt-overlay z-50 pointer-events-none"></div>

      {/* Top AppBar */}
      <header className="fixed top-0 left-0 w-full z-40 flex justify-between items-center px-6 h-16 bg-surface border-b-4 border-secondary-container shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => { audioEngine.playSelect(); setScreen('WorldMap'); }}
            className="btn-retro bg-surface-container text-on-surface border-2 border-black px-3 py-1.5 font-label-caps text-[8px] cursor-pointer"
          >
            ⬅ MAP
          </button>
          <div className="w-10 h-10 bg-primary-container pixel-border border-2 border-black flex items-center justify-center overflow-hidden">
            <img 
              alt="Hero Sprite Thumbnail" 
              className="w-8 h-8 pixelated"
              src="https://lh3.googleusercontent.com/aida-public/AB6AXuBaU5frAa34KxnJ2lzMt85ymKA8E_N58SwO87w_HzfntqDqvsdYhniW3FOBbnTB7SIpDTjKgH4YC_bdc7zrgdpCTbdnkZCVXVfZN7e1cEf1Yet1rbeG9o1BpJ4fudErqO1ihEkXL8qJv1iOF8OS1SNX-LyaPPAoPGnJBrCeGgR_OufJ1frLJxydirzM5BR2LMYZRwZ-azSvfvsEBEY-wWLkRwFNm0jyYagYd0aGIqaVaKSTWTNsPhHsP_8gHA2ZC2oWs4CICbSjmZ2z"
            />
          </div>
          <span className="font-label-caps text-[8px] text-primary">HERO STATUS</span>
        </div>
        <div className="flex gap-4">
          <div className="flex gap-1 items-center mr-4 text-[8px]">
            <span className="font-label-caps text-on-surface-variant">HP</span>
            <div className="flex gap-1">
              <div className="w-3 h-4 bg-secondary-container"></div>
              <div className="w-3 h-4 bg-secondary-container"></div>
              <div className="w-3 h-4 bg-secondary-container"></div>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <p className="font-label-caps text-[6px] text-on-surface-variant">SCORE</p>
            <p className="font-headline-md text-sm text-primary">001250</p>
          </div>
        </div>
      </header>

      {/* Main Forest Gameplay Area */}
      <main className="relative w-full h-[calc(100vh-144px)] max-w-4xl mx-auto border-x-4 border-[#0a140d] overflow-hidden pt-4 bg-[#0d1b11]">
        
        {/* Parallax Forest Silhouettes */}
        <div className="absolute inset-0 z-0 flex items-end justify-between opacity-30 pointer-events-none">
          <div className="w-32 h-64 bg-[#0a140d]" style={{ clipPath: 'polygon(50% 0%, 0% 100%, 100% 100%)' }}></div>
          <div className="w-48 h-96 bg-[#08110a] delay-100" style={{ clipPath: 'polygon(50% 0%, 0% 100%, 100% 100%)' }}></div>
          <div className="w-40 h-80 bg-[#0a140d]" style={{ clipPath: 'polygon(50% 0%, 0% 100%, 100% 100%)' }}></div>
        </div>

        {/* Mission / HUD focus bar */}
        <div className="absolute top-4 left-1/2 -translate-x-1/2 w-80 z-30 select-none">
          <div className="bg-surface-container pixel-border p-2">
            <div className="flex justify-between items-center mb-1 text-[8px] font-label-caps">
              <span className="text-on-surface">MISSION FOCUS</span>
              <span className="text-primary">{Math.round(focus)}%</span>
            </div>
            <div className="h-4 bg-surface-container-lowest border-2 border-black p-0.5">
              <div 
                className="h-full bg-primary transition-all duration-300" 
                style={{ width: `${focus}%` }}
              ></div>
            </div>
          </div>
          <div className="mt-2 bg-[#1a1a2e] pixel-border-pink p-2 text-center border-2 border-[#ff85a2]">
            <p className="font-label-caps text-[7px] text-primary">HEART CRYSTALS: {collectedCrystals} / 3 COLLECTED</p>
          </div>
        </div>

        {/* Gameplay items placement */}
        <div className="relative w-full h-full">
          
          {/* Path graphic */}
          <svg className="absolute inset-0 w-full h-full opacity-40 pointer-events-none" preserveAspectRatio="none" viewBox="0 0 100 100">
            <path d="M 50 100 Q 30 80 50 60 T 50 20 T 50 0" fill="none" stroke="#241f13" strokeWidth="12"></path>
          </svg>

          {/* Locked exit gate at top */}
          <div 
            className="absolute z-20 flex flex-col items-center"
            style={{ left: `${exitGate.x}%`, top: `${exitGate.y}%`, transform: 'translate(-50%, -50%)' }}
          >
            <div className={`w-16 h-12 flex items-center justify-center border-4 border-black pixel-border ${collectedCrystals === 3 ? 'bg-accent/40 border-accent' : 'bg-surface-container border-surface-variant'}`}>
              <span className={`material-symbols-outlined text-2xl ${collectedCrystals === 3 ? 'text-accent' : 'text-outline'}`}>
                {collectedCrystals === 3 ? 'lock_open' : 'lock'}
              </span>
            </div>
            <span className="bg-black text-[6px] p-1 mt-1 font-label-caps">
              {collectedCrystals === 3 ? 'GATE UNLOCKED' : 'EXIT LOCKED'}
            </span>
          </div>

          {/* Heart Crystals */}
          {Object.entries(crystals).map(([key, crystal]) => (
            !crystal.collected && (
              <div
                key={key}
                className="absolute z-20 cursor-pointer animate-pulse"
                style={{ left: `${crystal.x}%`, top: `${crystal.y}%`, transform: 'translate(-50%, -50%)' }}
              >
                <div className="w-10 h-10 bg-primary-container rotate-45 border-2 border-white flex items-center justify-center pixel-border">
                  <span className="material-symbols-outlined text-white -rotate-45 text-sm">favorite</span>
                </div>
                <div className="absolute -top-6 left-1/2 -translate-x-1/2 bg-black px-1 border border-outline text-[5px] whitespace-nowrap">
                  {crystal.label}
                </div>
              </div>
            )
          ))}

          {/* Traps/Distractions */}
          {distractions.map((dist) => (
            <div
              key={dist.name}
              className="absolute z-20 flex flex-col items-center"
              style={{ left: `${dist.x}%`, top: `${dist.y}%`, transform: 'translate(-50%, -50%)' }}
            >
              <div className="bg-[#393427] p-2 border-2 border-black pixel-border flex flex-col items-center relative">
                {dist.name === 'NAP STATION' && (
                  <div className="absolute -top-4 right-0 text-primary font-bold text-[8px] flex gap-0.5 animate-pulse">
                    <span>Z</span><span className="text-[6px]">z</span><span className="text-[4px]">z</span>
                  </div>
                )}
                <span className="material-symbols-outlined text-on-surface-variant text-lg">{dist.icon}</span>
                <p className="font-label-caps text-[5px] mt-1">{dist.name}</p>
              </div>
              <div className="bg-secondary-container text-white text-[5px] p-0.5 mt-1 animate-flash">{dist.label}</div>
            </div>
          ))}

          {/* NPC Druid Guide */}
          <div 
            className="absolute z-20 flex flex-col items-center"
            style={{ left: `${druidNpc.x}%`, top: `${druidNpc.y}%`, transform: 'translate(-50%, -50%)' }}
          >
            <div className="mb-2 flex flex-col items-center">
              <div className="bg-surface-container border-2 border-primary pixel-border p-2 w-48 text-[6px] leading-relaxed shadow-[4px_4px_0_0_#000] text-center">
                <span className="text-primary font-bold block mb-1">NPC DRUID:</span>
                "Stay on the path, hero. Collect all 3 Heart Crystals to unlock the exit."
              </div>
            </div>
            <div className="w-10 h-10 bg-surface border-2 border-black overflow-hidden flex items-center justify-center pixel-border">
              <img 
                alt="Druid NPC sprite" 
                className="w-8 h-8 pixelated"
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuCqJ4Wdtnz1YliXoq04jVfRro-QUexoaJ8HcMZYOCBLoFPde9fZ_fXzCsFsiMpsFYMGjw4OxJJ2jDhLxvcqCPAcotN4RDnex02Cphn1QmfYW2_fdMcQQZ90IkfcA7XYpLj5V6HDbSN54x-9cg9vgOKW6pV7OaftIwNFvZWTfmp852WbIXhIqjtVPdcu-G-mvjYXPyf5kWxETk1Bra6Ll-xS2J1zBalaOgpHplDRvn9JJL1pp-1dGaJugP_ReoIRyOr7Xcp7MlhkSB9n"
              />
            </div>
          </div>

          {/* Player avatar sprite */}
          <div 
            className="absolute z-30 transition-all duration-100 ease-out"
            style={{ 
              left: `${playerPos.x}%`, 
              top: `${playerPos.y}%`, 
              transform: `translate(-50%, -50%) scale(${facing === 'left' ? -1 : 1}, 1)` 
            }}
          >
            <img 
              alt="Player Sprite" 
              className="w-10 h-10 pixelated"
              src="https://lh3.googleusercontent.com/aida-public/AB6AXuBJFPnN_XHFbXo1XMX7-5jLhI0l9lwlcO6r95mGTjqKH3fw6GYVXFy95avOJQca9hXfJfzzasRrjXzqO4CtdKXwQZrWDu70QiFhc6cHSA--K7uRJA9F-EnkHZVaEEGFxt5a5AopMexcOvwOqyW-x7uUX_tMBYxwL2OaCLwkQSKGq8m-55rrqM2-DnGaQQFOClFSBsxirPLzD9VUWBK4T-HUVs9_ezlAOiMLaVC_Bfp0M70t-NwwkriK0Fg8lJQxihgn_R7zdmFmBSrQ"
            />
          </div>

        </div>

        {/* Intro banner overlay */}
        {showIntro && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80">
            <div className="bg-[#1a1a2e] pixel-border border-4 border-primary p-6 text-center max-w-sm">
              <h1 className="font-headline-lg text-sm text-primary mb-2">🌲 LEVEL 2</h1>
              <h2 className="font-headline-md text-[10px] text-on-surface mb-4">FOREST OF DISTRACTIONS</h2>
              <p className="text-[7px] leading-loose text-on-surface-variant mb-6">
                Collect 3 Heart Crystals. Avoid distractions (games, food, sleep). Keep your Focus above 0%!
              </p>
              <button 
                className="bg-primary text-on-primary font-label-caps text-[8px] py-2 px-6 border-2 border-black pixel-border hover:bg-primary-container"
                onClick={() => setShowIntro(false)}
              >
                START QUEST
              </button>
            </div>
          </div>
        )}

        {/* GameOver overlay */}
        {showGameOver && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/95">
            <div className="bg-surface-container border-4 border-error p-6 text-center max-w-sm">
              <h1 className="font-headline-lg text-sm text-error mb-2 animate-flash">GAME OVER</h1>
              <p className="text-[7px] text-on-surface-variant mb-6 leading-loose">
                You lost your focus to distractions! Try again to keep going.
              </p>
              <button 
                className="bg-error text-white font-label-caps text-[8px] py-3 px-6 border-2 border-black pixel-border hover:bg-red-500"
                onClick={handleRetry}
              >
                RETRY LEVEL
              </button>
            </div>
          </div>
        )}

        {/* Success overlay */}
        {showSuccess && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/90">
            <div className="bg-surface-container-high border-4 border-primary p-6 text-center max-w-sm">
              <h1 className="font-headline-lg text-sm text-primary mb-2 animate-pulse">LEVEL COMPLETE!</h1>
              <div className="flex flex-col gap-2 my-4 text-[7px]">
                <div className="flex justify-between items-center bg-surface-container-low p-2 border border-black">
                  <span>EXPERIENCE</span>
                  <span className="text-primary">+100 XP</span>
                </div>
                <div className="flex justify-between items-center bg-surface-container-low p-2 border border-black">
                  <span>BADGE EARNED</span>
                  <span className="text-accent">Heart Badge</span>
                </div>
              </div>
              <button 
                className="w-full bg-primary text-black font-label-caps text-[8px] py-3 border-2 border-black pixel-border hover:bg-primary-container"
                onClick={() => completeLevel(2)}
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
