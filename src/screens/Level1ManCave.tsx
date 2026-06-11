"use client";

import React, { useEffect, useState, useRef } from 'react';
import { useGameStore } from '@/store/gameStore';
import { audioEngine } from '@/audio/audioEngine';

export const Level1ManCave: React.FC = () => {
  const setScreen = useGameStore((state) => state.setScreen);
  const completeLevel = useGameStore((state) => state.completeLevel);
  const addItem = useGameStore((state) => state.addItem);
  const mute = useGameStore((state) => state.settings.mute);
  const musicVolume = useGameStore((state) => state.settings.musicVolume);
  const sfxVolume = useGameStore((state) => state.settings.sfxVolume);

  // local states for notification overlay
  const [showPhoneOverlay, setShowPhoneOverlay] = useState(true);
  const [showCompleteOverlay, setShowCompleteOverlay] = useState(false);

  // Player position states (percentage coordinates)
  const [playerPos, setPlayerPos] = useState({ x: 50, y: 50 });
  const [facing, setFacing] = useState<'left' | 'right'>('right');

  // Interactive items
  const [npcState, setNpcState] = useState({ talked: false, showBubble: false });
  const [itemsCollected, setItemsCollected] = useState({ pc: false, pizza: false, wardrobe: false });
  
  // Total collection tracker
  const itemsCount = (itemsCollected.pc ? 1 : 0) + (itemsCollected.pizza ? 1 : 0) + (itemsCollected.wardrobe ? 1 : 0);
  const mapReceived = npcState.talked;
  const levelCompleted = itemsCount === 3 && mapReceived;

  // Active overlay warning for proximity
  const [activePrompt, setActivePrompt] = useState<string | null>(null);

  // Proximity definition positions
  const spots = {
    npc: { x: 20, y: 70, label: 'NPC best friend', key: 'npc' },
    pc: { x: 80, y: 20, label: 'PC desktop computer', key: 'pc' },
    pizza: { x: 70, y: 65, label: 'Leftover pizza box', key: 'pizza' },
    wardrobe: { x: 20, y: 30, label: 'Old wooden wardrobe', key: 'wardrobe' },
    exit: { x: 50, y: 45, label: 'Exit door', key: 'exit' },
  };

  useEffect(() => {
    audioEngine.updateVolume(mute, musicVolume, sfxVolume);
    audioEngine.playBgm('level');
  }, [mute, musicVolume, sfxVolume]);

  // Handle Keyboard Movement
  useEffect(() => {
    if (showPhoneOverlay || showCompleteOverlay) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const step = 4; // movement step percentage
      let dx = 0;
      let dy = 0;

      if (e.key === 'w' || e.key === 'ArrowUp') dy = -step;
      if (e.key === 's' || e.key === 'ArrowDown') dy = step;
      if (e.key === 'a' || e.key === 'ArrowLeft') { dx = -step; setFacing('left'); }
      if (e.key === 'd' || e.key === 'ArrowRight') { dx = step; setFacing('right'); }

      if (dx !== 0 || dy !== 0) {
        setPlayerPos((prev) => {
          const nextX = Math.max(5, Math.min(90, prev.x + dx));
          const nextY = Math.max(15, Math.min(85, prev.y + dy));
          return { x: nextX, y: nextY };
        });
      }

      // Interaction trigger with Space or 'A' key
      if (e.key === ' ' || e.key.toLowerCase() === 'a') {
        handleInteract();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [playerPos, showPhoneOverlay, showCompleteOverlay, npcState, itemsCollected]);

  // Check proximity for prompt helper
  useEffect(() => {
    let nearSpot: string | null = null;
    const threshold = 10; // distance threshold

    for (const [key, spot] of Object.entries(spots)) {
      if (key === 'exit' && !levelCompleted) continue;
      
      const dist = Math.sqrt(Math.pow(playerPos.x - spot.x, 2) + Math.pow(playerPos.y - spot.y, 2));
      if (dist < threshold) {
        if (key === 'pc' && itemsCollected.pc) continue;
        if (key === 'pizza' && itemsCollected.pizza) continue;
        if (key === 'wardrobe' && itemsCollected.wardrobe) continue;
        nearSpot = key;
        break;
      }
    }
    setActivePrompt(nearSpot);
  }, [playerPos, itemsCollected, npcState, levelCompleted]);

  const handleInteract = () => {
    if (!activePrompt) return;

    if (activePrompt === 'npc') {
      audioEngine.playSelect();
      setNpcState({ talked: true, showBubble: true });
      setTimeout(() => {
        setNpcState((prev) => ({ ...prev, showBubble: false }));
      }, 5000);
    } else if (activePrompt === 'pc') {
      audioEngine.playPickup();
      setItemsCollected((prev) => ({ ...prev, pc: true }));
      addItem({
        id: 'letter',
        name: 'MAGIC LETTER',
        description: 'A mysterious note written in neon ink. Restores +20 HP.',
        category: 'Magic Items',
        icon: 'mail',
        rarity: 'RARE',
        effectValue: 20
      });
    } else if (activePrompt === 'pizza') {
      audioEngine.playPickup();
      setItemsCollected((prev) => ({ ...prev, pizza: true }));
      addItem({
        id: 'choco',
        name: 'CHOCOLATE',
        description: 'Sweet retro pixels. Restores +15 HP.',
        category: 'Food',
        icon: 'cake',
        rarity: 'COMMON',
        effectValue: 15
      });
    } else if (activePrompt === 'wardrobe') {
      audioEngine.playPickup();
      setItemsCollected((prev) => ({ ...prev, wardrobe: true }));
      addItem({
        id: 'soda',
        name: 'ENERGY DRINK',
        description: 'Carbonated lightning in a red can. Boosts Energy by +40.',
        category: 'Power Ups',
        icon: 'local_bar',
        rarity: 'COMMON',
        effectValue: 40
      });
    } else if (activePrompt === 'exit' && levelCompleted) {
      audioEngine.playVictory();
      setShowCompleteOverlay(true);
    }
  };

  const dismissNotification = () => {
    audioEngine.playSelect();
    setShowPhoneOverlay(false);
  };

  return (
    <div className="flex gap-8 w-full max-w-7xl h-[650px] p-6 mx-auto bg-black border-4 border-primary/20 pixel-border relative text-on-surface">
      <div className="crt-overlay fixed inset-0 z-50 pointer-events-none"></div>

      {/* Left Sidebar: Controls & Instructions */}
      <aside className="w-64 flex flex-col gap-6 select-none">
        <div className="bg-surface-container border-4 border-black p-4 pixel-border">
          <h3 className="text-primary text-[10px] mb-4">CONTROLS</h3>
          <div className="space-y-4 text-[8px] leading-relaxed">
            <div className="flex items-center gap-2">
              <span className="bg-black text-white px-2 py-1">WASD / ARROWS</span>
              <span>MOVE HERO</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="bg-black text-white px-2 py-1">A / SPACE</span>
              <span>INTERACT</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="bg-black text-white px-2 py-1">I</span>
              <span>INVENTORY</span>
            </div>
          </div>
        </div>
        
        <div className="bg-surface-container border-4 border-black p-4 pixel-border flex-grow">
          <h3 className="text-primary text-[10px] mb-4">TUTORIAL</h3>
          <p className="text-[7px] leading-loose text-on-surface/80">
            Welcome to the Man Cave. First, walk close to objects with "💌" or "!" icons and press SPACE to interact.<br/><br/>
            Talk to your friend (NPC) to get the Kingdom Map. Walk into the door in the center once ready!
          </p>
        </div>
      </aside>

      {/* Main Game Screen Window */}
      <main className="relative flex-grow bg-background border-8 border-black shadow-[12px_12px_0px_0px_rgba(0,0,0,1)] overflow-hidden dither-bg">
        <div className="absolute top-0 w-full h-[2px] bg-primary/10 animate-scanline"></div>

        {/* Room Header */}
        <div className="absolute top-4 left-6 z-10 select-none flex items-center gap-4">
          <button 
            onClick={() => { audioEngine.playSelect(); setScreen('WorldMap'); }}
            className="btn-retro bg-surface-container text-on-surface border-2 border-black px-3 py-1 font-label-caps text-[8px] cursor-pointer"
          >
            ⬅ MAP
          </button>
          <h2 className="text-primary text-sm">LEVEL 1: THE MAN CAVE</h2>
        </div>

        {/* Interactive Spot Visual Overlays */}
        <div className="absolute inset-0 p-8">
          <div className="relative w-full h-full border-4 border-surface-container bg-surface-container-low/40 rounded-none">
            
            {/* NPC Best Friend */}
            <div 
              onClick={() => { 
                setPlayerPos({ x: spots.npc.x + 8, y: spots.npc.y }); 
                audioEngine.playSelect();
                setNpcState({ talked: true, showBubble: true });
                setTimeout(() => {
                  setNpcState((prev) => ({ ...prev, showBubble: false }));
                }, 5000);
              }}
              className="absolute flex flex-col items-center cursor-pointer"
              style={{ left: `${spots.npc.x}%`, top: `${spots.npc.y}%`, transform: 'translate(-50%, -50%)' }}
            >
              {npcState.showBubble && (
                <div className="absolute -top-16 bg-[#ebe2ce] border-2 border-black p-2 text-[#171308] text-[7px] w-40 z-30 shadow-[4px_4px_0_0_#000]">
                  "Bro! A brave hero went missing. Take this map and go find them."
                </div>
              )}
              <div className="relative">
                {!npcState.talked && (
                  <span className="absolute -top-8 left-1/2 -translate-x-1/2 text-primary text-lg animate-float">!</span>
                )}
                <img 
                  alt="NPC Best Friend" 
                  className="w-12 h-12 bg-surface-container border-2 border-black pixelated" 
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuCKUBMl4_Id3RbwixEuMCD0PDjESG39_gJHHW4hl5Jh7i3g_I-fRHkS0y0NeK_0ym36oNzx56D3Cbnm0lFLsfEBzqAE3BzSBz3LV6RnfzkXTkwDqA9J1tiHOMT9fCfaT7vZtorT_XYzf2PfMmMk3MqESlYp_Wtr4z3wtQtghiMgjG_DmqWK7497rw46Z937O6F8PtrUgh3oqHvWNjwYEjSHqaO20d6qSO6bCcWFMES1F1IgsatomXOewMlrMWvMDMDMK9YMJZ-HAMVX"
                />
              </div>
            </div>

            {/* PC computer */}
            {!itemsCollected.pc && (
              <div 
                className="absolute flex flex-col items-center"
                style={{ left: `${spots.pc.x}%`, top: `${spots.pc.y}%`, transform: 'translate(-50%, -50%)' }}
              >
                <span className="text-primary text-lg animate-float mb-1">💌</span>
                <div className="w-14 h-14 bg-cyan-900/30 border-2 border-cyan-400 flex items-center justify-center">
                  <img 
                    alt="PC Screen" 
                    className="w-8 h-8 pixelated" 
                    src="https://lh3.googleusercontent.com/aida-public/AB6AXuCi6W588Ydn6b-9nvHmnrc1Pq2Pd6MLQWV10nAevwlshnYw7_D8csN842IBaOUSAf2NJ65sDvvcDt_z56N2uadqUHAJnAWLUVT1yMLkjoxCVflgQYYS9aGN83RCeGtPUoTtpGxUdOm6-RurcKrozaDJyWnuK1nrqbyFIq68ZxnhPQ0TRHX_QIE1TNGW2L-DQ-B0smzy8BjD88jsrp3IGu-vCm5TAJRgV-szKVyCAWVLqrAmYhjM00zhXAwfGiu8vquc7BnqUs9n8ePk"
                  />
                </div>
              </div>
            )}

            {/* Pizza box */}
            {!itemsCollected.pizza && (
              <div 
                className="absolute flex flex-col items-center"
                style={{ left: `${spots.pizza.x}%`, top: `${spots.pizza.y}%`, transform: 'translate(-50%, -50%)' }}
              >
                <span className="text-primary text-lg animate-float mb-1">🍕</span>
                <div className="w-10 h-10 bg-orange-900/30 border-2 border-orange-500 flex items-center justify-center">
                  <img 
                    alt="Pizza box" 
                    className="w-6 h-6 pixelated" 
                    src="https://lh3.googleusercontent.com/aida-public/AB6AXuD6zBXD32bdQEkI-4ojcZQx2y5d_3EgDIcWp7H2jOOW_6hR5qbJFnNFQ5zsv59AOyDNubWQuTHOMAubvS9k05f3QgIPf_2QgLNquvjTt8UDWQIi4ixE06ij0EgIe5Uoxkt6KZsMuTe4Q1lP0fH0tfKnXVhpO6Ffh7zbPPqX7zhNG_lVnSeFTgxwPypoSmITF_MAI_VBTCyC5lEbnfI4VK4Hr0vF3L6xSVP6jWzZhmrMds8vCwdWpYjXMYhDEVgEaiPFm1OaaUcjnw3j"
                  />
                </div>
              </div>
            )}

            {/* Wardrobe */}
            {!itemsCollected.wardrobe && (
              <div 
                className="absolute flex flex-col items-center"
                style={{ left: `${spots.wardrobe.x}%`, top: `${spots.wardrobe.y}%`, transform: 'translate(-50%, -50%)' }}
              >
                <span className="text-primary text-lg animate-float mb-1">🧥</span>
                <div className="w-12 h-16 bg-purple-900/30 border-4 border-purple-500 flex items-center justify-center">
                  <span className="material-symbols-outlined text-purple-300">checkroom</span>
                </div>
              </div>
            )}

            {/* EXIT DOOR */}
            {levelCompleted && (
              <div 
                className="absolute w-16 h-20 bg-secondary-container border-4 border-black flex flex-col items-center justify-center z-10 shadow-[0_0_15px_#e40537] cursor-pointer"
                style={{ left: `${spots.exit.x}%`, top: `${spots.exit.y}%`, transform: 'translate(-50%, -50%)' }}
                onClick={() => { audioEngine.playVictory(); setShowCompleteOverlay(true); }}
              >
                <span className="material-symbols-outlined text-white text-3xl">door_open</span>
                <div className="absolute -top-8 flex flex-col items-center animate-flash">
                  <span className="material-symbols-outlined text-primary text-md">keyboard_double_arrow_down</span>
                </div>
              </div>
            )}

            {/* PLAYER CHARACTER SPRITE */}
            <div 
              className="absolute z-20 transition-all duration-100 ease-out"
              style={{ 
                left: `${playerPos.x}%`, 
                top: `${playerPos.y}%`, 
                transform: `translate(-50%, -50%) scale(${facing === 'left' ? -1 : 1}, 1)` 
              }}
            >
              <img 
                alt="Player sprite" 
                className="w-10 h-10 pixelated" 
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuAQbqmBboQFacxIOQpZykdhDyudYW0KuF8a7Bj0YFsOJnccuOuPppjJnasxSZVOJ4Nrf9UNm2Flxg3lwCCIPgWrc6h5baql6IuR9fdQ2MAd4bPVohvmaDgr_z8dbx6QOqFtYXUGGM1puisY-fKIw15jhn31vrDAg7yLqpx8ROTiTwfIOoCjuI88HahjYBFxx8ZGkCZQzQ787MBbBN_1Sc92Z6Q8IkBOF3czufvgwMR-k2X92Zr-DOHhYUQLxVybh63bMu-LN0JjUA0Q"
              />
            </div>

            {/* Proximity Dialog Trigger Helper */}
            {activePrompt && (
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-black/90 border-2 border-primary px-4 py-2 text-[7px] text-center z-30 pixel-border select-none">
                PROXIMITY DETECTED: {spots[activePrompt as keyof typeof spots].label.toUpperCase()}
                <br/>
                <span className="text-secondary animate-pulse block mt-1">PRESS SPACE OR CLICK SPOT TO INTERACT</span>
              </div>
            )}

          </div>
        </div>

        {/* STARTING OVERLAY Notification */}
        {showPhoneOverlay && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm">
            <div className="w-80 bg-surface-container border-4 border-black p-1 pixel-border-pink">
              <div className="bg-primary px-3 py-2 flex items-center justify-between">
                <span className="text-[7px] text-black font-bold">MESSAGE FROM: The Kingdom ✨</span>
                <span className="material-symbols-outlined text-black text-xs animate-bounce">notifications_active</span>
              </div>
              <div className="p-6 text-center">
                <p className="text-[8px] leading-loose mb-6">
                  "A hero has vanished into the realm. Come find them before it's too late."
                </p>
                <button 
                  className="bg-primary text-black px-4 py-2 text-[8px] border-4 border-black active:translate-y-1 transition-transform" 
                  onClick={dismissNotification}
                >
                  OK... I'M COMING!
                </button>
              </div>
            </div>
          </div>
        )}

        {/* LEVEL COMPLETE OVERLAY */}
        {showCompleteOverlay && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/95">
            <div className="text-center">
              <h1 className="text-primary text-sm md:text-lg animate-flash mb-4 font-headline-lg">LEVEL COMPLETE</h1>
              <p className="text-[8px] mb-8">THE ADVENTURE BEGINS...</p>
              <button 
                className="bg-primary text-black px-6 py-3 text-[8px] border-4 border-black cursor-pointer hover:bg-primary-container transition-colors" 
                onClick={() => completeLevel(1)}
              >
                NEXT LEVEL
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Right Sidebar: HUD */}
      <aside className="w-72 flex flex-col gap-6 select-none">
        {/* Objectives */}
        <div className="bg-surface-container border-4 border-black p-4 pixel-border">
          <h3 className="text-primary text-[10px] mb-2 font-label-caps">OBJECTIVES</h3>
          <p className="text-[7px] leading-relaxed mb-4">
            {levelCompleted ? "Walk to exit door in center!" : "Prepare for the rescue mission."}
          </p>
          <div className="space-y-2">
            <div className="flex justify-between items-end text-[7px]">
              <span>{itemsCount}/3 ITEMS FOUND</span>
              <span className="text-primary">{mapReceived ? 'MAP RECEIVED' : 'MAP MISSING'}</span>
            </div>
            <div className="h-4 bg-black border-2 border-surface-container-high p-0.5">
              <div 
                className="h-full bg-primary transition-all duration-300" 
                style={{ width: `${(itemsCount / 3) * 100}%` }}
              ></div>
            </div>
          </div>
        </div>

        {/* Inventory View */}
        <div className="bg-surface-container border-4 border-black p-4 pixel-border">
          <h3 className="text-primary text-[10px] mb-4 font-label-caps">INVENTORY slots</h3>
          <div className="grid grid-cols-4 gap-2">
            <div className={`inventory-slot w-12 h-12 bg-[#1f1b0f] border-2 border-black flex items-center justify-center ${itemsCollected.pc ? 'border-primary bg-surface-variant' : ''}`}>
              {itemsCollected.pc && <span className="text-lg">💌</span>}
            </div>
            <div className={`inventory-slot w-12 h-12 bg-[#1f1b0f] border-2 border-black flex items-center justify-center ${itemsCollected.pizza ? 'border-primary bg-surface-variant' : ''}`}>
              {itemsCollected.pizza && <span className="text-lg">🍕</span>}
            </div>
            <div className={`inventory-slot w-12 h-12 bg-[#1f1b0f] border-2 border-black flex items-center justify-center ${itemsCollected.wardrobe ? 'border-primary bg-surface-variant' : ''}`}>
              {itemsCollected.wardrobe && <span className="text-lg">🧥</span>}
            </div>
            <div className={`inventory-slot w-12 h-12 bg-[#1f1b0f] border-2 border-black flex items-center justify-center ${npcState.talked ? 'border-primary bg-surface-variant' : ''}`}>
              {npcState.talked && <span className="material-symbols-outlined text-primary">map</span>}
            </div>
          </div>
        </div>

        {/* HUD Quick Stats */}
        <div className="mt-auto bg-surface-container border-4 border-black p-4 pixel-border">
          <div className="flex items-center justify-between">
            <div className="flex flex-col gap-1">
              <span className="text-[6px] text-on-surface/60 font-bold">HP STATUS</span>
              <div className="flex gap-1">
                <div className="w-3 h-4 bg-secondary-container"></div>
                <div className="w-3 h-4 bg-secondary-container"></div>
                <div className="w-3 h-4 bg-secondary-container"></div>
                <div className="w-3 h-4 bg-secondary-container opacity-30"></div>
              </div>
            </div>
            <div className="text-right">
              <span className="text-primary text-[9px] font-bold font-label-caps">$ 1,240</span>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
};
