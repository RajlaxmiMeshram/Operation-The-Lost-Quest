"use client";

import React, { useEffect, useState } from 'react';
import { useGameStore } from '@/store/gameStore';
import { audioEngine } from '@/audio/audioEngine';

export const WorldMap: React.FC = () => {
  const setScreen = useGameStore((state) => state.setScreen);
  const unlockedLevels = useGameStore((state) => state.unlockedLevels);
  const bossesDefeated = useGameStore((state) => state.bossesDefeated);
  const keysCollected = useGameStore((state) => state.keysCollected);
  const heartsCollected = useGameStore((state) => state.heartsCollected);
  const achievements = useGameStore((state) => state.achievements);
  const mute = useGameStore((state) => state.settings.mute);
  const musicVolume = useGameStore((state) => state.settings.musicVolume);
  const sfxVolume = useGameStore((state) => state.settings.sfxVolume);

  // Local state for which node is currently selected
  const [selectedNode, setSelectedNode] = useState<number>(1);

  useEffect(() => {
    audioEngine.updateVolume(mute, musicVolume, sfxVolume);
    audioEngine.playBgm('title');

    // Auto-select highest unlocked level
    const maxUnlocked = Math.max(...unlockedLevels, 1);
    setSelectedNode(Math.min(maxUnlocked, 4));
  }, [unlockedLevels, mute, musicVolume, sfxVolume]);

  const handleSelectNode = (nodeId: number) => {
    const isUnlocked = unlockedLevels.includes(nodeId) || nodeId === 1;
    if (isUnlocked) {
      audioEngine.playBlip();
      setSelectedNode(nodeId);
    } else {
      audioEngine.playDamage(); // Error sound for locked node
    }
  };

  const handleEnterStage = () => {
    audioEngine.playSelect();
    if (selectedNode === 1) setScreen('Level1ManCave');
    if (selectedNode === 2) setScreen('Level2Forest');
    if (selectedNode === 3) setScreen('Level3ChaosCity');
    if (selectedNode === 4) setScreen('Level4Castle');
  };

  // Completion calculation
  const completionPercentage = Math.min(
    100,
    Math.round(((unlockedLevels.length - 1) / 3) * 60 + (bossesDefeated.length / 4) * 40)
  );

  return (
    <div className="flex h-screen w-full text-on-surface select-none relative overflow-hidden bg-[#171308]">
      <div className="crt-overlay fixed inset-0 z-[100] pointer-events-none"></div>

      {/* Sidebar Navigation */}
      <aside className="w-72 bg-tertiary flex flex-col border-r-4 border-black z-20">
        {/* Header */}
        <div className="p-6 border-b-4 border-black">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-primary pixel-border flex items-center justify-center">
              <span className="material-symbols-outlined text-on-primary text-sm">map</span>
            </div>
            <h1 className="text-label-caps text-primary text-[10px] leading-tight">WORLD MAP</h1>
          </div>
        </div>

        {/* Objectives Section */}
        <div className="flex-grow p-6 space-y-6 overflow-y-auto">
          <section>
            <h2 className="text-label-caps text-on-surface-variant text-[8px] mb-4">OBJECTIVES</h2>
            <div className="bg-surface-container-high p-4 pixel-border border-primary-container mb-4">
              <p className="text-body-sm text-[8px] leading-relaxed text-on-surface">
                {keysCollected === 3 
                  ? "Unlock Crystal Castle gate to fight Boredom!" 
                  : `Defeat Bosses in Crystal Castle to collect Keys (${keysCollected}/3)`}
              </p>
              <div className="mt-4 flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-sm">target</span>
                <span className="text-body-sm text-[8px] text-primary">TRACKING</span>
              </div>
            </div>
            <button className="w-full bg-primary-container text-on-primary-container py-3 text-body-sm text-[8px] pixel-border">
              Progress: {keysCollected}/3 Keys
            </button>
          </section>

          <section>
            <h2 className="text-label-caps text-on-surface-variant text-[8px] mb-4">QUEST LOG</h2>
            <div className="space-y-4">
              {/* Node 1 */}
              <div className={`flex items-start gap-3 ${unlockedLevels.includes(2) ? 'opacity-60' : ''}`}>
                <span className="material-symbols-outlined text-accent text-sm">
                  {unlockedLevels.includes(2) ? 'check_circle' : 'flag'}
                </span>
                <div className="flex-1 border-b border-outline-variant pb-2">
                  <p className="text-body-sm text-[8px]">MAN CAVE (TUTORIAL)</p>
                  <p className="text-[7px] mt-1 text-on-surface-variant">
                    {unlockedLevels.includes(2) ? 'Completed' : 'Active Quest'}
                  </p>
                </div>
              </div>

              {/* Node 2 */}
              <div className={`flex items-start gap-3 ${unlockedLevels.includes(3) ? 'opacity-60' : ''}`}>
                <span className="material-symbols-outlined text-accent text-sm">
                  {unlockedLevels.includes(3) ? 'check_circle' : unlockedLevels.includes(2) ? 'flag' : 'lock'}
                </span>
                <div className="flex-1 border-b border-outline-variant pb-2">
                  <p className="text-body-sm text-[8px]">FOREST OF DISTRACTIONS</p>
                  <p className="text-[7px] mt-1 text-on-surface-variant">
                    {unlockedLevels.includes(3) ? 'Completed' : unlockedLevels.includes(2) ? 'Active Quest' : 'Locked'}
                  </p>
                </div>
              </div>

              {/* Node 3 */}
              <div className={`flex items-start gap-3 ${unlockedLevels.includes(4) ? 'opacity-60' : ''}`}>
                <span className="material-symbols-outlined text-accent text-sm">
                  {unlockedLevels.includes(4) ? 'check_circle' : unlockedLevels.includes(3) ? 'flag' : 'lock'}
                </span>
                <div className="flex-1 border-b border-outline-variant pb-2">
                  <p className="text-body-sm text-[8px]">CHAOS CITY SPEEDWAY</p>
                  <p className="text-[7px] mt-1 text-on-surface-variant">
                    {unlockedLevels.includes(4) ? 'Completed' : unlockedLevels.includes(3) ? 'Active Quest' : 'Locked'}
                  </p>
                </div>
              </div>

              {/* Node 4 */}
              <div className="flex items-start gap-3">
                <span className="material-symbols-outlined text-primary text-sm">
                  {unlockedLevels.includes(4) ? 'flag' : 'lock'}
                </span>
                <div className="flex-1 border-b border-outline-variant pb-2">
                  <p className="text-body-sm text-[8px] text-primary">CRYSTAL CASTLE</p>
                  <p className="text-[7px] mt-1 text-on-surface-variant">
                    {unlockedLevels.includes(4) ? 'Active Quest' : 'Locked'}
                  </p>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Profile / Stats Mini */}
        <div className="p-6 border-t-4 border-black bg-surface-container-low">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-surface-container-high border-2 border-primary overflow-hidden flex items-center justify-center">
              <img 
                alt="Hero Portrait" 
                className="w-10 h-10 object-contain pixelated"
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuBAHoBV1nvRoo6Be5gqfZFun9okMQYAmc6dVijvKTw6oEJVYc4ITFjZgEATpfll9jfDuYJYBswsfBlg9RKjz5EvUhgUFVun-7o9_sNYkAir4pqXbiCG8uxrYz3OZGCViQOcSqEIoHPthhAH_HrZmKaBRIIX53EyGA5n_wAukXwcRNko1wiD1zt6O1-bAPq7G0p392IGdYVozuyiVGN4gW6TkCM5wTAaGw9ENiNbX9JKSAUhz7R3GSaUV9MCQhyZcmsSfzntdso_9t7l"
              />
            </div>
            <div className="flex-1">
              <p className="text-body-sm text-[8px] text-on-surface">LVL {12 + bossesDefeated.length * 3}</p>
              <div className="w-full h-2 bg-surface-container mt-1 border border-black">
                <div className="bg-primary h-full" style={{ width: `${60 + completionPercentage * 0.4}%` }}></div>
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Map Viewport */}
      <main className="flex-1 flex flex-col relative overflow-hidden">
        {/* Floating Back to Title button */}
        <button 
          onClick={() => { audioEngine.playSelect(); setScreen('TitleScreen'); }}
          className="btn-retro bg-[#f0d9b5] text-black border-4 border-black px-4 py-2 font-label-caps text-[8px] absolute top-4 left-4 z-30 flex items-center gap-1 cursor-pointer"
        >
          ⬅ MENU
        </button>
        {/* Map Scroll Container */}
        <div className="flex-1 overflow-hidden flex items-center justify-center p-8 bg-[#171308]">
          {/* Parchment Map Box */}
          <div className="relative w-full h-full max-w-5xl aspect-video bg-[#f0d9b5] pixel-border border-black overflow-hidden shadow-2xl">
            <div className="absolute inset-0 opacity-20 dither-bg pointer-events-none"></div>
            
            <img 
              className="absolute inset-0 w-full h-full object-cover opacity-80 mix-blend-multiply" 
              alt="Retro fantasy land map background"
              src="https://lh3.googleusercontent.com/aida-public/AB6AXuB_nbiXJyegdTHjq1vtv6uMoLwaQFOmbMQ4vqbtrXPWiAZR_IG-hjphX5Cmcxc4xhRa_Xbjwy0xGrVOFpViVsFbwOOvF6JM3Hg94hTBICrzbFMuLsks_XrUIQsdIV39q6l2K20UoX-cR83PmlX6S__FxURfAlSNezvM0CdQo6ngJJvHfReRGznAmcs8aistljorb89eEFoOM2n00qya3NZ5lnkgXRS0-omXMwUwezhyna4j7X-vukgmV8K4W_KDZ5Naiqqs4DvW_MsM"
            />

            {/* Journey Lines SVG */}
            <svg className="absolute inset-0 w-full h-full z-0 pointer-events-none" viewBox="0 0 1000 600">
              <path 
                className="journey-line fill-none stroke-[#63082a] stroke-[4]" 
                d="M150,450 L350,380 L550,480 L750,250 L850,150" 
                style={{
                  strokeDasharray: 8,
                  animation: 'dash 10s linear infinite'
                }}
              />
            </svg>

            {/* Map Stage Nodes */}
            {/* 1. Man Cave */}
            <div 
              onClick={() => handleSelectNode(1)}
              className="absolute left-[15%] bottom-[20%] group cursor-pointer z-10 transition-transform hover:-translate-y-1"
            >
              <div className={`pixel-border p-1 ${selectedNode === 1 ? 'bg-primary-container border-white scale-110' : 'bg-surface-container-highest border-black'}`}>
                <span className="material-symbols-outlined text-primary text-lg">star</span>
                {unlockedLevels.includes(2) && (
                  <span className="material-symbols-outlined absolute -top-4 -right-4 text-[#4ecca3] text-sm">check_circle</span>
                )}
              </div>
              <div className={`absolute top-12 left-1/2 -translate-x-1/2 bg-black text-white p-2 text-[6px] whitespace-nowrap pixel-border z-20 ${selectedNode === 1 ? 'block' : 'hidden group-hover:block'}`}>
                MAN CAVE {unlockedLevels.includes(2) ? '(COMPLETE)' : ''}
              </div>
            </div>

            {/* 2. Forest of Distractions */}
            <div 
              onClick={() => handleSelectNode(2)}
              className={`absolute left-[35%] top-[60%] group cursor-pointer z-10 transition-transform hover:-translate-y-1 ${!unlockedLevels.includes(2) ? 'opacity-40' : ''}`}
            >
              <div className="flex flex-col items-center">
                <div className="flex gap-1 mb-1">
                  <div className="w-2 h-4 bg-[#2d5a27] border border-black animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                  <div className="w-2 h-6 bg-[#1e3d1a] border border-black animate-bounce" style={{ animationDelay: '0.5s' }}></div>
                </div>
                <div className={`pixel-border p-1 ${selectedNode === 2 ? 'bg-primary-container border-white scale-110' : 'bg-surface-container-highest border-black'}`}>
                  <span className="material-symbols-outlined text-primary text-lg">
                    {unlockedLevels.includes(2) ? 'star' : 'lock'}
                  </span>
                  {unlockedLevels.includes(3) && (
                    <span className="material-symbols-outlined absolute -top-4 -right-4 text-[#4ecca3] text-sm">check_circle</span>
                  )}
                </div>
              </div>
              <div className={`absolute top-12 left-1/2 -translate-x-1/2 bg-black text-white p-2 text-[6px] whitespace-nowrap pixel-border z-20 ${selectedNode === 2 ? 'block' : 'hidden group-hover:block'}`}>
                FOREST OF DISTRACTIONS {unlockedLevels.includes(3) ? '(COMPLETE)' : ''}
              </div>
            </div>

            {/* 3. Chaos City */}
            <div 
              onClick={() => handleSelectNode(3)}
              className={`absolute left-[55%] bottom-[20%] group cursor-pointer z-10 transition-transform hover:-translate-y-1 ${!unlockedLevels.includes(3) ? 'opacity-40' : ''}`}
            >
              <div className="flex flex-col items-center">
                <div className="grid grid-cols-2 gap-1 mb-2">
                  <div className="w-2 h-2 bg-yellow-400 animate-pulse"></div>
                  <div className="w-2 h-2 bg-blue-400 animate-pulse" style={{ animationDelay: '0.3s' }}></div>
                </div>
                <div className={`pixel-border p-1 ${selectedNode === 3 ? 'bg-primary-container border-white scale-110' : 'bg-surface-container-highest border-black'}`}>
                  <span className="material-symbols-outlined text-primary text-lg">
                    {unlockedLevels.includes(3) ? 'star' : 'lock'}
                  </span>
                  {unlockedLevels.includes(4) && (
                    <span className="material-symbols-outlined absolute -top-4 -right-4 text-[#4ecca3] text-sm">check_circle</span>
                  )}
                </div>
              </div>
              <div className={`absolute top-12 left-1/2 -translate-x-1/2 bg-black text-white p-2 text-[6px] whitespace-nowrap pixel-border z-20 ${selectedNode === 3 ? 'block' : 'hidden group-hover:block'}`}>
                CHAOS CITY {unlockedLevels.includes(4) ? '(COMPLETE)' : ''}
              </div>
            </div>

            {/* 4. Girlfriend Castle */}
            <div 
              onClick={() => handleSelectNode(4)}
              className={`absolute left-[75%] top-[40%] group cursor-pointer z-10 transition-transform hover:-translate-y-1 ${!unlockedLevels.includes(4) ? 'opacity-40' : ''}`}
            >
              <div className="flex flex-col items-center relative">
                {/* Torches */}
                <div className="absolute -top-6 w-8 flex justify-between px-1">
                  <div className="w-1 h-2 bg-red-600 animate-pulse"></div>
                  <div className="w-1 h-2 bg-red-600 animate-pulse" style={{ animationDelay: '0.1s' }}></div>
                </div>
                <div className={`pixel-border p-2 ${selectedNode === 4 ? 'bg-primary-container border-white scale-110' : 'bg-surface-container-highest border-black'}`}>
                  <span className="material-symbols-outlined text-primary text-lg">
                    {unlockedLevels.includes(4) ? 'castle' : 'lock'}
                  </span>
                </div>
                <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 bg-secondary text-white px-2 py-0.5 text-[6px] whitespace-nowrap pixel-border shadow-md">
                  CASTLE GATE
                </div>
              </div>
            </div>

            {/* Boss Node (Locked unless castle unlocked) */}
            <div className={`absolute right-[8%] top-[25%] z-10 ${!unlockedLevels.includes(4) ? 'opacity-40 grayscale' : ''}`}>
              <div className="relative">
                <div className="absolute inset-0 bg-white/10 blur-md animate-pulse"></div>
                <div className="bg-surface-container-low pixel-border border-black p-2">
                  <span className="material-symbols-outlined text-on-surface text-lg">
                    {keysCollected === 3 ? 'heart_broken' : 'lock'}
                  </span>
                </div>
                <div className="mt-1 text-center">
                  <p className="text-[6px] text-black font-bold">FINAL BOSS</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Progression Bar */}
        <div className="h-24 bg-surface-container-low border-t-4 border-black p-4 flex items-center justify-between z-20">
          <div className="flex gap-6 items-center">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-error pixel-border border-black flex items-center justify-center">
                <span className="material-symbols-outlined text-on-error text-sm">favorite</span>
              </div>
              <div>
                <p className="text-[6px] text-on-surface">HEARTS</p>
                <p className="text-[8px] font-label-caps text-primary">{heartsCollected}/5</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-primary pixel-border border-black flex items-center justify-center">
                <span className="material-symbols-outlined text-on-primary text-sm">key</span>
              </div>
              <div>
                <p className="text-[6px] text-on-surface">KEYS</p>
                <p className="text-[8px] font-label-caps text-primary">{keysCollected}/3</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-tertiary-container pixel-border border-black flex items-center justify-center">
                <span className="material-symbols-outlined text-on-tertiary-container text-sm">workspace_premium</span>
              </div>
              <div>
                <p className="text-[6px] text-on-surface">BADGES</p>
                <p className="text-[8px] font-label-caps text-primary">{achievements.length}/4</p>
              </div>
            </div>
          </div>

          <div className="flex-1 max-w-md mx-12">
            <div className="flex justify-between mb-2 text-[8px] font-label-caps">
              <span className="text-on-surface-variant">ADVENTURE COMPLETION</span>
              <span className="text-primary">{completionPercentage}%</span>
            </div>
            <div className="w-full h-4 bg-surface-container border-2 border-black relative">
              <div className="bg-primary-container h-full transition-all duration-500 relative overflow-hidden" style={{ width: `${completionPercentage}%` }}>
                <div className="absolute inset-0 dither-bg opacity-30"></div>
              </div>
            </div>
          </div>

          <button 
            onClick={handleEnterStage}
            className="bg-secondary-container hover:bg-secondary text-white px-6 py-4 pixel-border flex items-center gap-3 group active:translate-y-0.5 transition-transform"
          >
            <span className="text-[10px] font-body-lg">ENTER STAGE</span>
            <span className="material-symbols-outlined group-hover:translate-x-1 transition-transform text-sm">arrow_forward</span>
          </button>
        </div>

        {/* Global Footer Navigation */}
        <nav className="h-16 bg-surface-container-highest border-t-4 border-black flex justify-center items-center gap-12 z-20">
          <a className="flex flex-col items-center gap-1 text-primary cursor-pointer">
            <span className="material-symbols-outlined">map</span>
            <span className="text-[7px]">MAP</span>
          </a>
          <a 
            onClick={() => { audioEngine.playBlip(); setScreen('InventoryScreen'); }}
            className="flex flex-col items-center gap-1 text-on-surface-variant hover:text-primary transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined">shopping_bag</span>
            <span className="text-[7px]">BAG</span>
          </a>
          <a 
            onClick={() => { audioEngine.playBlip(); setScreen('PauseScreen'); }}
            className="flex flex-col items-center gap-1 text-on-surface-variant hover:text-primary transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined">settings</span>
            <span className="text-[7px]">SETTINGS</span>
          </a>
        </nav>
      </main>
    </div>
  );
};
