"use client";

import React from 'react';
import { useGameStore } from '@/store/gameStore';
import { audioEngine } from '@/audio/audioEngine';
import toast from 'react-hot-toast';

interface PauseScreenProps {
  onClose: () => void;
  onRestartLevel?: () => void;
  onOpenInventory?: () => void;
}

export const PauseScreen: React.FC<PauseScreenProps> = ({ onClose, onRestartLevel, onOpenInventory }) => {
  const currentScreen = useGameStore((state) => state.currentScreen);
  const setScreen = useGameStore((state) => state.setScreen);
  const resetGame = useGameStore((state) => state.resetGame);
  
  // Game stats
  const heroName = useGameStore((state) => state.heroName);
  const heroLevel = useGameStore((state) => state.heroLevel);
  const hp = useGameStore((state) => state.hp);
  const maxHp = useGameStore((state) => state.maxHp);
  const lovePower = useGameStore((state) => state.lovePower);
  const playTime = useGameStore((state) => state.playTime);

  // Settings
  const settings = useGameStore((state) => state.settings);
  const updateSettings = useGameStore((state) => state.updateSettings);

  const formatPlayTime = (totalSeconds: number) => {
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };

  const handleToggleMute = () => {
    audioEngine.playSelect();
    const nextMute = !settings.mute;
    updateSettings({ mute: nextMute });
    audioEngine.updateVolume(nextMute, settings.musicVolume, settings.sfxVolume);
  };

  const handleMusicVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const vol = parseInt(e.target.value);
    updateSettings({ musicVolume: vol });
    audioEngine.updateVolume(settings.mute, vol, settings.sfxVolume);
  };

  const handleSfxVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const vol = parseInt(e.target.value);
    updateSettings({ sfxVolume: vol });
    audioEngine.updateVolume(settings.mute, settings.musicVolume, vol);
  };

  const handleToggleSetting = (key: 'vibration' | 'shake' | 'crtEnabled') => {
    audioEngine.playSelect();
    updateSettings({ [key]: !settings[key] });
  };

  const handleWorldMap = () => {
    audioEngine.playSelect();
    setScreen('WorldMap');
    onClose();
  };

  const handleRestart = () => {
    audioEngine.playSelect();
    if (onRestartLevel) {
      onRestartLevel();
    } else {
      toast.success('Restarted current level!');
    }
    onClose();
  };

  const handleReturnToMenu = () => {
    audioEngine.playSelect();
    setScreen('TitleScreen');
    onClose();
  };

  const handleDeleteSave = () => {
    audioEngine.playHit();
    const confirmDelete = window.confirm("WARNING: Are you sure you want to delete all save data? This cannot be undone.");
    if (confirmDelete) {
      resetGame();
      toast.error("Save data wiped!");
      setScreen('TitleScreen');
      onClose();
    }
  };

  const getScreenNameReadable = (scrName: string) => {
    switch (scrName) {
      case 'Level1ManCave': return 'Man Cave (Tutorial)';
      case 'Level2Forest': return 'Forest of Distractions';
      case 'Level3ChaosCity': return 'Chaos City Speedway';
      case 'Level4Castle': return 'Crystal Castle Hub';
      case 'Boss1Screen': return 'Boss: Procrastination';
      case 'Boss2Screen': return 'Boss: Low Battery';
      case 'Boss3Screen': return 'Boss: Hungry Beast';
      case 'FinalBossScreen': return 'Boss: Boredom Monster';
      default: return 'Fairy Kingdom';
    }
  };

  return (
    <div className="fixed inset-0 z-[90] bg-black/70 backdrop-blur-sm flex flex-col p-6 font-body-lg text-on-surface select-none overflow-y-auto min-h-screen">
      {/* CRT Scanline Filter Overlays */}
      <div className="crt-overlay pointer-events-none"></div>
      <div className="scanline pointer-events-none"></div>

      <main className="relative z-20 flex-1 grid grid-cols-12 gap-6 p-4 max-w-6xl mx-auto w-full">
        
        {/* Top Left: Save Status */}
        <section className="col-span-12 md:col-span-3 bg-surface-container border-4 border-primary p-4 flex flex-col gap-2 dither-bg h-fit shadow-[4px_4px_0_0_black]">
          <div className="flex items-center gap-2 mb-2">
            <span className="material-symbols-outlined text-primary animate-float" style={{ fontVariationSettings: "'FILL' 1" }}>
              save
            </span>
            <span className="font-label-caps text-[8px] text-primary">AUTO SAVE ACTIVE</span>
          </div>
          <p className="font-body-sm text-[8px] text-on-surface-variant">
            LOC: <span className="text-on-surface">{getScreenNameReadable(currentScreen)}</span>
          </p>
          <p className="font-body-sm text-[8px] text-on-surface-variant">
            HERO: <span className="text-on-surface uppercase">{heroName}</span>
          </p>
          <p className="font-body-sm text-[8px] text-on-surface-variant">
            TIME: <span className="text-secondary">{formatPlayTime(playTime)}</span>
          </p>
        </section>

        {/* Center: Main Game Paused Title & Button Toggles */}
        <div className="col-span-12 md:col-span-6 flex flex-col gap-6 items-center">
          
          <header className="text-center py-2 mb-4">
            <h1 className="font-headline-lg text-[22px] text-primary flex items-center gap-2 drop-shadow-[4px_4px_0_rgba(0,0,0,1)] tracking-widest">
              ⏸ GAME PAUSED
              <span className="inline-block w-2.5 h-4 bg-primary animate-[blink_0.8s_infinite]"></span>
            </h1>
          </header>

          <nav className="flex flex-col gap-4 w-full max-w-sm">
            <button 
              onClick={onClose}
              className="pixel-button w-full py-4 bg-primary text-on-primary font-headline-md text-xs border-4 border-pink-100 shadow-[4px_4px_0_0_black] hover:bg-primary-container transition-all cursor-pointer"
            >
              RESUME ADVENTURE
            </button>
            
            <button 
              onClick={handleWorldMap}
              className="pixel-button w-full py-4 bg-surface-container text-on-surface font-headline-md text-xs border-4 border-outline hover:bg-surface-variant shadow-[4px_4px_0_0_black] transition-all cursor-pointer"
            >
              WORLD MAP Node
            </button>

            <button 
              onClick={() => { audioEngine.playSelect(); if (onOpenInventory) onOpenInventory(); }}
              className="pixel-button w-full py-4 bg-surface-container text-on-surface font-headline-md text-xs border-4 border-outline hover:bg-surface-variant shadow-[4px_4px_0_0_black] transition-all cursor-pointer"
            >
              INVENTORY
            </button>

            <button 
              onClick={() => { audioEngine.playSelect(); if (onOpenInventory) onOpenInventory(); }}
              className="pixel-button w-full py-4 bg-surface-container text-on-surface font-headline-md text-xs border-4 border-outline hover:bg-surface-variant shadow-[4px_4px_0_0_black] transition-all cursor-pointer"
            >
              HERO STATUS
            </button>

            <button 
              onClick={handleRestart}
              className="pixel-button w-full py-4 bg-surface-container text-secondary font-headline-md text-xs border-4 border-outline hover:bg-surface-variant shadow-[4px_4px_0_0_black] mt-4 transition-all cursor-pointer"
            >
              RESTART LEVEL 🔁
            </button>

            <button 
              onClick={handleReturnToMenu}
              className="pixel-button w-full py-4 bg-surface-container text-on-surface-variant font-headline-md text-xs border-4 border-outline hover:bg-surface-variant shadow-[4px_4px_0_0_black] transition-all cursor-pointer"
            >
              RETURN TO MAIN MENU
            </button>
          </nav>
        </div>

        {/* Right Side: Options Panel */}
        <section className="col-span-12 md:col-span-3 bg-surface-container border-4 border-primary p-5 flex flex-col gap-4 shadow-[4px_4px_0_0_black]">
          <h2 className="font-headline-md text-headline-md text-primary text-xs mb-2 border-b-4 border-primary-container pb-2 tracking-wide uppercase">
            OPTIONS
          </h2>

          {/* Sound Mute */}
          <div className="flex justify-between items-center text-xs">
            <span className="font-body-sm text-[8px]">MUTE ALL</span>
            <button 
              onClick={handleToggleMute}
              className={`w-12 h-6 border-2 border-black flex items-center px-1 cursor-pointer transition-colors ${
                settings.mute ? 'bg-primary-container' : 'bg-surface'
              }`}
            >
              <div className={`w-4 h-4 bg-on-primary-container shadow-[2px_2px_0_0_black] transition-transform ${
                settings.mute ? 'translate-x-6' : 'translate-x-0'
              }`}></div>
            </button>
          </div>

          {/* Music Volume Slider */}
          <div className="flex flex-col gap-1">
            <div className="flex justify-between text-[8px]">
              <span>MUSIC VOLUME</span>
              <span>{settings.musicVolume}%</span>
            </div>
            <input 
              type="range" 
              min="0" 
              max="100" 
              value={settings.musicVolume}
              onChange={handleMusicVolumeChange}
              disabled={settings.mute}
              className="w-full accent-primary h-2 bg-surface cursor-pointer border border-black"
            />
          </div>

          {/* SFX Volume Slider */}
          <div className="flex flex-col gap-1">
            <div className="flex justify-between text-[8px]">
              <span>SFX VOLUME</span>
              <span>{settings.sfxVolume}%</span>
            </div>
            <input 
              type="range" 
              min="0" 
              max="100" 
              value={settings.sfxVolume}
              onChange={handleSfxVolumeChange}
              disabled={settings.mute}
              className="w-full accent-primary h-2 bg-surface cursor-pointer border border-black"
            />
          </div>

          <div className="h-1 bg-outline-variant my-2"></div>

          {/* Switches/Toggles */}
          <div className="flex flex-col gap-3">
            
            <label className="flex justify-between items-center cursor-pointer group text-[8px]">
              <span className="group-hover:text-primary transition-colors">VIBRATION</span>
              <div 
                onClick={() => handleToggleSetting('vibration')}
                className="w-5 h-5 border-2 border-outline-variant bg-surface flex items-center justify-center shadow-[2px_2px_0_0_black]"
              >
                {settings.vibration && <div className="w-2.5 h-2.5 bg-primary"></div>}
              </div>
            </label>

            <label className="flex justify-between items-center cursor-pointer group text-[8px]">
              <span className="group-hover:text-primary transition-colors">SCREEN SHAKE</span>
              <div 
                onClick={() => handleToggleSetting('shake')}
                className="w-5 h-5 border-2 border-outline-variant bg-surface flex items-center justify-center shadow-[2px_2px_0_0_black]"
              >
                {settings.shake && <div className="w-2.5 h-2.5 bg-primary"></div>}
              </div>
            </label>

            <label className="flex justify-between items-center cursor-pointer group text-[8px]">
              <span className="group-hover:text-primary transition-colors">CRT EFFECT</span>
              <div 
                onClick={() => handleToggleSetting('crtEnabled')}
                className="w-5 h-5 border-2 border-outline-variant bg-surface flex items-center justify-center shadow-[2px_2px_0_0_black]"
              >
                {settings.crtEnabled && <div className="w-2.5 h-2.5 bg-primary"></div>}
              </div>
            </label>

          </div>

          {/* Save/Reset Game (Danger Zone) */}
          <div className="mt-auto pt-4 border-t-4 border-secondary-container">
            <h3 className="font-label-caps text-[8px] text-[#f21b3f] mb-2">DANGER ZONE</h3>
            <button 
              onClick={handleDeleteSave}
              className="pixel-button w-full py-2 bg-secondary-container text-on-secondary-container font-body-sm text-[8px] border-2 border-black active:translate-y-0.5 cursor-pointer hover:bg-red-700"
            >
              DELETE SAVE DATA 🗑️
            </button>
          </div>
        </section>

      </main>

      {/* Bottom status indicator & Hero Panel */}
      <footer className="relative z-20 max-w-6xl w-full mx-auto mt-auto flex flex-col md:flex-row items-center gap-6 bg-surface-container border-4 border-primary p-4 shadow-[4px_4px_0_0_black]">
        
        {/* Avatar Card */}
        <div className="relative w-14 h-14 bg-surface border-4 border-outline flex items-center justify-center overflow-hidden flex-shrink-0">
          <img 
            alt="Hero Sprite" 
            className="w-10 h-10 pixelated animate-pulse" 
            src="https://lh3.googleusercontent.com/aida-public/AB6AXuBy-JCYyPJAE99QNfL9dFOtD1mxnBONGBEVCT-wPbk0rSiXve2xp8XE-vvPgcVy9rEAwQJgabdB93iaycMVDG_6hAHffwhaPCMDtA7-ncYUKnuGH2mwjY-F2IlJWRZ__lwtk26gX52paRgoKKEOSc9PYQbX_BrTsxvK3SQqIWa7rBBFSZNTqBn0jCTfAAJ_kPxKZUtQG_TkvPI7O0mb89Z_k6EubEJZk_BYnDfBqtl3_Pj0gGCuryR6sBsWvT7Eh4rWr9NOGBEpl_1D"
          />
          <div className="absolute bottom-0 left-0 bg-primary text-on-primary px-0.5 font-label-caps text-[6px]">LV.{heroLevel}</div>
        </div>

        {/* Stats status */}
        <div className="flex-1 w-full flex flex-col gap-2">
          <div className="flex justify-between items-end text-[8px] font-label-caps">
            <span className="text-primary uppercase">HERO: {heroName}</span>
            <span>HP {hp} / {maxHp}</span>
          </div>
          {/* Health Bar grid */}
          <div className="h-4 bg-surface border-2 border-black flex gap-1 p-0.5">
            <div className="flex-1 bg-secondary-container" style={{ opacity: hp >= 25 ? 1 : 0.2 }}></div>
            <div className="flex-1 bg-secondary-container" style={{ opacity: hp >= 50 ? 1 : 0.2 }}></div>
            <div className="flex-1 bg-secondary-container" style={{ opacity: hp >= 75 ? 1 : 0.2 }}></div>
            <div className="flex-1 bg-secondary-container" style={{ opacity: hp >= 100 ? 1 : 0.2 }}></div>
            <div className="flex-1 bg-secondary-container" style={{ opacity: hp >= 125 ? 1 : 0.2 }}></div>
            <div className="flex-1 bg-secondary-container" style={{ opacity: hp >= 150 ? 1 : 0.2 }}></div>
          </div>
          <div className="flex justify-between items-center text-[8px] text-secondary font-label-caps">
            <span>HERO POWER: {lovePower}</span>
            <span>PRESS ESCAPE OR B TO RESUME</span>
          </div>
        </div>

      </footer>
    </div>
  );
};
