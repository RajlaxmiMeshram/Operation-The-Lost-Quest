"use client";

import React, { useEffect, useState } from 'react';
import { useGameStore } from '@/store/gameStore';
import { audioEngine } from '@/audio/audioEngine';

export const Level4Castle: React.FC = () => {
  const setScreen = useGameStore((state) => state.setScreen);
  const bossesDefeated = useGameStore((state) => state.bossesDefeated);
  const keysCollected = useGameStore((state) => state.keysCollected);
  const score = useGameStore((state) => state.score);
  const mute = useGameStore((state) => state.settings.mute);
  const musicVolume = useGameStore((state) => state.settings.musicVolume);
  const sfxVolume = useGameStore((state) => state.settings.sfxVolume);

  // Typewriter states
  const [dialogueText, setDialogueText] = useState('');
  const originalDialogue = "You've come this far... But the hardest challenge still awaits inside these memory rooms. Find the three keys to unlock the gate.";

  useEffect(() => {
    audioEngine.updateVolume(mute, musicVolume, sfxVolume);
    audioEngine.playBgm('level');

    let idx = 0;
    let timer: NodeJS.Timeout;
    
    const type = () => {
      if (idx < originalDialogue.length) {
        setDialogueText(originalDialogue.substring(0, idx + 1));
        idx++;
        timer = setTimeout(type, 40);
      }
    };
    
    timer = setTimeout(type, 300);
    return () => clearTimeout(timer);
  }, [mute, musicVolume, sfxVolume]);

  const handlePortal = (bossKey: string, screenName: string) => {
    if (bossesDefeated.includes(bossKey)) {
      audioEngine.playBlip();
      // Boss already defeated, key is already secured!
      return;
    }
    audioEngine.playSelect();
    setScreen(screenName);
  };

  const handleGate = () => {
    if (keysCollected < 3) {
      audioEngine.playDamage();
      return;
    }
    audioEngine.playSelect();
    setScreen('FinalBossScreen');
  };

  return (
    <div className="relative w-full h-full min-h-screen bg-black overflow-hidden flex items-center justify-center select-none text-on-surface">
      <div className="crt-overlay fixed inset-0 z-50 pointer-events-none"></div>

      {/* Main Game Box container */}
      <main className="relative w-full max-w-[1200px] aspect-[16/9] bg-surface border-8 border-black shadow-[0_0_100px_rgba(255,133,162,0.2)] flex flex-col justify-between p-6 overflow-hidden">
        
        {/* Moonlight atmosphere fog */}
        <div className="absolute bottom-0 left-0 w-full h-1/2 bg-gradient-to-t from-surface via-transparent to-transparent pointer-events-none z-10 opacity-70"></div>

        {/* Top bar HUD */}
        <nav className="fixed top-0 left-0 w-full z-40 flex justify-between items-center px-6 h-16 bg-surface border-b-4 border-secondary-container shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => { audioEngine.playSelect(); setScreen('WorldMap'); }}
              className="btn-retro bg-surface-container text-on-surface border-2 border-black px-3 py-1.5 font-label-caps text-[8px] cursor-pointer"
            >
              ⬅ MAP
            </button>
            <div className="w-10 h-10 border-4 border-primary bg-primary-container flex items-center justify-center overflow-hidden">
              <img 
                alt="Hero Portrait" 
                className="w-8 h-8 pixelated"
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuBUk7aLXiY08-VnPUjg8M9GsRszxtAbIFD3qC66M647MuApqqH__rIdVR-IBNsXqmk1MSVYA9cMwQD3WmJ1uzb_6mWMkvRtklCMI3XHaupnSOSrunyTjwVB-PJejkABXlqlasERhXRYyiOc0rsP9VxLSvFgcuEvZCbLbXLzhfYp8tXwodau7Pxw_sKfbIY6lgetOGeesEPkhWkXynvj5seIwW_6F-F4cTrVVoWozjG3YmS9JFhQcpw4a5blsULZgGFjUxWXnNQhdZ3A"
              />
            </div>
            <div className="flex flex-col">
              <span className="font-label-caps text-[8px] text-primary">HERO STATUS</span>
              <div className="flex gap-1 mt-1">
                <div className="w-4 h-3 bg-error border-2 border-black"></div>
                <div className="w-4 h-3 bg-error border-2 border-black"></div>
                <div className="w-4 h-3 bg-error border-2 border-black"></div>
              </div>
            </div>
          </div>
          <div className="flex flex-col items-center">
            <span className="font-label-caps text-[8px] text-on-surface opacity-60">SCORE</span>
            <span className="font-headline-md text-sm text-primary">{score.toString().padStart(6, '0')}</span>
          </div>
          <div className="flex flex-col items-end text-right">
            <span className="font-label-caps text-[8px] text-secondary-container">OBJECTIVE</span>
            <span className="font-body-lg text-[10px] text-on-surface">
              {keysCollected === 3 ? "UNLOCK CASTLE GATE!" : `COLLECT MEMORY KEYS (${keysCollected}/3)`}
            </span>
          </div>
        </nav>

        {/* Central Arena: The Castle */}
        <section className="absolute inset-0 flex flex-col items-center justify-center z-20 pt-16 select-none">
          <div className="relative w-full max-w-4xl h-full flex flex-col items-center justify-center">
            
            {/* Towers */}
            <div className="absolute top-20 w-full flex justify-between px-24 pointer-events-none">
              {/* Left Tower */}
              <div className="w-24 h-48 bg-surface-container border-x-4 border-t-4 border-black relative">
                <div className="absolute -top-8 left-1/2 -translate-x-1/2 w-4 h-8 bg-secondary-container animate-bounce" style={{ clipPath: 'polygon(0 0, 100% 50%, 0 100%)' }}></div>
              </div>
              {/* Right Tower with girlfriend profile */}
              <div className="w-24 h-56 bg-surface-container border-x-4 border-t-4 border-black relative">
                <div className="absolute -top-8 left-1/2 -translate-x-1/2 w-4 h-8 bg-secondary-container animate-bounce" style={{ clipPath: 'polygon(0 0, 100% 50%, 0 100%)', animationDelay: '0.5s' }}></div>
                <div className="absolute top-8 left-1/2 -translate-x-1/2 w-10 h-12 bg-primary-container border-2 border-black shadow-[0_0_15px_#ff85a2] flex items-end justify-center">
                  <img 
                    alt="Girlfriend Silhouette Portrait" 
                    className="w-8 h-8 grayscale brightness-0 opacity-80 pixelated"
                    src="https://lh3.googleusercontent.com/aida-public/AB6AXuB3oOewRihZABS7t2OszPGqRdMRGkBSlvuLoErBkBf7wN6Wlf4Ly7MLvR_OcQOR8-0kTUeTSayP55VHcVESGHcrRikBP64WrPfFRWZqIZrYXShqDjeWTdRVod4j3k3fGNN9E8PRmU1Xd-lVuvT49-DaxaqMRJDyuZXDzKB9uj5kVDb7q6Ak4E6mAOoIBRl7WJrC_C3ZNHcm6nKrdxoeNXPreCfTerpVKMgViqrAzhPSIb-6P15WpwcQwkPOVWbAlzfPX3MtXFyAauGG"
                  />
                </div>
              </div>
            </div>

            {/* Central Locked Gate */}
            <div 
              onClick={handleGate}
              className={`relative w-56 h-64 bg-surface-container-highest border-x-8 border-t-8 border-black flex flex-col items-center justify-center cursor-pointer hover:brightness-110 transition-all ${
                keysCollected === 3 ? 'border-accent shadow-[0_0_20px_rgba(78,204,163,0.5)]' : ''
              }`}
            >
              <div className="absolute inset-0 dither-bg opacity-10"></div>
              {/* Chains visual */}
              <div className="absolute -left-10 top-1/4 w-12 h-36 border-4 border-black bg-neutral-700 -rotate-12"></div>
              <div className="absolute -right-10 top-1/4 w-12 h-36 border-4 border-black bg-neutral-700 rotate-12"></div>
              
              {/* Gate padlock lock */}
              <div className={`z-30 w-16 h-16 bg-surface border-4 flex items-center justify-center ${
                keysCollected === 3 ? 'border-accent animate-pulse' : 'border-secondary-container animate-bounce'
              }`}>
                <span className={`material-symbols-outlined text-3xl ${keysCollected === 3 ? 'text-accent' : 'text-error'}`}>
                  {keysCollected === 3 ? 'lock_open' : 'lock'}
                </span>
              </div>
              <div className="absolute bottom-2 text-[6px] font-label-caps bg-black px-2 py-0.5">
                {keysCollected === 3 ? 'ENTER FINAL BOSS' : 'GATE LOCKED'}
              </div>

              {/* Flickering Torches */}
              <div className="absolute -left-6 top-1/3 w-3 h-6 bg-amber-900 border border-black">
                <div className="absolute -top-3 left-0 w-3 h-3 bg-orange-500 animate-pulse shadow-[0_0_10px_#f97316]"></div>
              </div>
              <div className="absolute -right-6 top-1/3 w-3 h-6 bg-amber-900 border border-black">
                <div className="absolute -top-3 left-0 w-3 h-3 bg-orange-500 animate-pulse shadow-[0_0_10px_#f97316]" style={{ animationDelay: '0.2s' }}></div>
              </div>
            </div>

            {/* Portal doors */}
            <div className="absolute bottom-6 w-full flex justify-around items-end pointer-events-auto">
              
              {/* Blue portal: Boss 1 */}
              <button 
                onClick={() => handlePortal('Boss1', 'Boss1Screen')}
                className="group flex flex-col items-center gap-2 transition-transform hover:-translate-y-2"
              >
                <span className={`font-label-caps text-[6px] text-blue-300 transition-opacity ${bossesDefeated.includes('Boss1') ? 'opacity-50' : 'group-hover:opacity-100 opacity-0'}`}>
                  {bossesDefeated.includes('Boss1') ? 'KEY SECURED' : 'FIRST DATE'}
                </span>
                <div className={`w-20 h-28 border-4 relative overflow-hidden flex items-center justify-center ${
                  bossesDefeated.includes('Boss1') 
                    ? 'border-neutral-700 bg-neutral-900/50 opacity-40' 
                    : 'border-blue-400 bg-blue-900/40'
                }`}>
                  <div className="absolute inset-0 bg-[radial-gradient(circle,rgba(96,165,250,0.3)_0%,transparent_70%)] animate-pulse"></div>
                  <span className={`material-symbols-outlined text-2xl ${bossesDefeated.includes('Boss1') ? 'text-neutral-500' : 'text-blue-400'}`}>photo_library</span>
                </div>
              </button>

              {/* Purple portal: Boss 2 */}
              <button 
                onClick={() => handlePortal('Boss2', 'Boss2Screen')}
                className="group flex flex-col items-center gap-2 transition-transform hover:-translate-y-2"
              >
                <span className={`font-label-caps text-[6px] text-purple-300 transition-opacity ${bossesDefeated.includes('Boss2') ? 'opacity-50' : 'group-hover:opacity-100 opacity-0'}`}>
                  {bossesDefeated.includes('Boss2') ? 'KEY SECURED' : 'BEST MOMENTS'}
                </span>
                <div className={`w-20 h-28 border-4 relative overflow-hidden flex items-center justify-center ${
                  bossesDefeated.includes('Boss2') 
                    ? 'border-neutral-700 bg-neutral-900/50 opacity-40' 
                    : 'border-purple-400 bg-purple-900/40'
                }`}>
                  <div className="absolute inset-0 bg-[radial-gradient(circle,rgba(192,132,252,0.3)_0%,transparent_70%)] animate-pulse" style={{ animationDelay: '0.4s' }}></div>
                  <span className={`material-symbols-outlined text-2xl ${bossesDefeated.includes('Boss2') ? 'text-neutral-500' : 'text-purple-400'}`}>music_note</span>
                </div>
              </button>

              {/* Gold portal: Boss 3 */}
              <button 
                onClick={() => handlePortal('Boss3', 'Boss3Screen')}
                className="group flex flex-col items-center gap-2 transition-transform hover:-translate-y-2"
              >
                <span className={`font-label-caps text-[6px] text-yellow-300 transition-opacity ${bossesDefeated.includes('Boss3') ? 'opacity-50' : 'group-hover:opacity-100 opacity-0'}`}>
                  {bossesDefeated.includes('Boss3') ? 'KEY SECURED' : 'INSIDE JOKES'}
                </span>
                <div className={`w-20 h-28 border-4 relative overflow-hidden flex items-center justify-center ${
                  bossesDefeated.includes('Boss3') 
                    ? 'border-neutral-700 bg-neutral-900/50 opacity-40' 
                    : 'border-yellow-400 bg-yellow-900/40'
                }`}>
                  <div className="absolute inset-0 bg-[radial-gradient(circle,rgba(250,204,21,0.3)_0%,transparent_70%)] animate-pulse" style={{ animationDelay: '0.8s' }}></div>
                  <span className={`material-symbols-outlined text-2xl ${bossesDefeated.includes('Boss3') ? 'text-neutral-500' : 'text-yellow-400'}`}>theater_comedy</span>
                </div>
              </button>
            </div>
          </div>
        </section>

        {/* Lower dialogue block */}
        <footer className="absolute bottom-6 left-1/2 -translate-x-1/2 w-full max-w-4xl z-40 select-none">
          <div className="bg-[#1a1a2e] border-4 border-primary-container p-4 flex gap-4 pixel-border">
            <div className="w-16 h-16 bg-surface border-2 border-primary flex-shrink-0 flex items-center justify-center overflow-hidden">
              <img 
                alt="Girlfriend Dialog Thumbnail" 
                className="w-14 h-14 object-contain pixelated"
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuDr10Bkn3-17nD5tZ-dxErpz_HxS8r3WeOfHqAuC2Fkij5AVFfeDwH9yUzvrCTnWOD0MxlUzHOhcThHpguVHaL2x5r42UfVHLoJgE16VqnPEbQTsNr5De8cJZEAbJ6KHS_A3DeU6H0E9amvKNNkUMYEfvDq42DQ4CGUFkHKx29VsqqSWlq5THqLVuYXDweYS66H_CfyJZmNsjdwdmkEbEmWkZF1TXNHZYS5GZLmZUYtSosWUfqmC8y3k_EDmU5pVHyps0OS6SjHeFoT"
              />
            </div>
            <div className="flex-grow">
              <div className="flex justify-between items-center mb-1 text-[7px] font-label-caps">
                <span className="text-primary-container">ALLY</span>
                <span className="text-on-surface opacity-50 animate-pulse">FIND 3 MEMORY KEYS</span>
              </div>
              <p className="font-body-lg text-[9px] leading-relaxed text-on-surface">
                {dialogueText}
              </p>
            </div>
          </div>
        </footer>

        {/* Keys collectors checklist at bottom right */}
        <div className="absolute bottom-6 right-6 z-50 flex flex-col items-end gap-2 select-none">
          <span className="font-label-caps text-primary text-[8px]">KEYS: {keysCollected}/3</span>
          <div className="flex gap-2">
            <div className={`w-10 h-10 bg-surface-container border-4 border-black flex items-center justify-center transition-opacity ${bossesDefeated.includes('Boss1') ? 'opacity-100 border-primary bg-surface-variant' : 'opacity-30'}`}>
              <span className="material-symbols-outlined text-blue-400 text-sm">key</span>
            </div>
            <div className={`w-10 h-10 bg-surface-container border-4 border-black flex items-center justify-center transition-opacity ${bossesDefeated.includes('Boss2') ? 'opacity-100 border-primary bg-surface-variant' : 'opacity-30'}`}>
              <span className="material-symbols-outlined text-purple-400 text-sm">key</span>
            </div>
            <div className={`w-10 h-10 bg-surface-container border-4 border-black flex items-center justify-center transition-opacity ${bossesDefeated.includes('Boss3') ? 'opacity-100 border-primary bg-surface-variant' : 'opacity-30'}`}>
              <span className="material-symbols-outlined text-yellow-400 text-sm">key</span>
            </div>
          </div>
        </div>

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
