"use client";

import React, { useEffect, useState } from 'react';
import { useGameStore } from '@/store/gameStore';
import { ShaderCanvas } from '@/components/ShaderCanvas';
import { audioEngine } from '@/audio/audioEngine';
import toast from 'react-hot-toast';

const VICTORY_CELEBRATION_SHADER = `
  precision highp float;
  varying vec2 v_texCoord;
  uniform float u_time;
  uniform vec2 u_resolution;

  float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  void main() {
      vec2 uv = v_texCoord;
      vec3 finalColor = vec3(0.09, 0.07, 0.15); // Deep purple night

      // Floating party stars / sparkles
      float stars = 0.0;
      for(int i = 0; i < 12; i++) {
          float fi = float(i);
          vec2 pos = vec2(
              hash(vec2(fi, 13.5)) * 0.8 + 0.1,
              fract(hash(vec2(fi, 45.1)) - u_time * 0.1)
          );
          
          // Horizontal sway
          pos.x += sin(u_time * 0.8 + fi) * 0.04;
          
          float d = length(uv - pos);
          float glow = 0.001 / (d * d + 0.0005);
          float flicker = sin(u_time * 3.0 + fi * 2.0) * 0.5 + 0.5;
          stars += glow * flicker;
      }
      finalColor += vec3(1.0, 0.84, 0.0) * stars * 0.4; // Gold sparkles

      // Romantic pink pulsing bottom glow
      float pulse = sin(u_time * 0.5) * 0.5 + 0.5;
      finalColor += vec3(0.9, 0.3, 0.5) * (1.0 - uv.y) * 0.15 * pulse;

      // Soft scanline overlay
      float scanline = sin(uv.y * 300.0) * 0.03;
      finalColor -= scanline;

      gl_FragColor = vec4(finalColor, 1.0);
  }
`;

export const ResultsScreen: React.FC = () => {
  const resetGame = useGameStore((state) => state.resetGame);
  const setScreen = useGameStore((state) => state.setScreen);
  
  // Dynamic stats
  const finalScore = useGameStore((state) => state.score);
  const playTime = useGameStore((state) => state.playTime);
  const achievements = useGameStore((state) => state.achievements);
  const bossesCount = useGameStore((state) => state.bossesDefeated.length);
  const keysCount = useGameStore((state) => state.keysCollected);
  const heartsCount = useGameStore((state) => state.heartsCollected);

  // Sound settings
  const mute = useGameStore((state) => state.settings.mute);
  const musicVolume = useGameStore((state) => state.settings.musicVolume);
  const sfxVolume = useGameStore((state) => state.settings.sfxVolume);

  // States
  const [animatedScore, setAnimatedScore] = useState(0);
  const [typedDialogue, setTypedDialogue] = useState('');
  const [showMemoryBook, setShowMemoryBook] = useState(false);

  useEffect(() => {
    // Play Victory Theme again or Title Screen BGM on low intensity
    audioEngine.updateVolume(mute, musicVolume, sfxVolume);
    audioEngine.playBgm('title');

    // Count up score animation
    const duration = 2000;
    const startTime = performance.now();

    const updateCounter = (currentTime: number) => {
      const elapsedTime = currentTime - startTime;
      const progress = Math.min(elapsedTime / duration, 1);
      setAnimatedScore(Math.floor(progress * finalScore));

      if (progress < 1) {
        requestAnimationFrame(updateCounter);
      }
    };
    
    setTimeout(() => {
      requestAnimationFrame(updateCounter);
    }, 500);

    // Dialogue typing effect
    const gfText = "You really came all this way... Good. You made it. Mission complete. <3";
    let charIndex = 0;
    const typeInterval = setInterval(() => {
      setTypedDialogue((prev) => prev + gfText.charAt(charIndex));
      charIndex++;
      if (charIndex >= gfText.length) {
        clearInterval(typeInterval);
      }
    }, 50);

    return () => {
      clearInterval(typeInterval);
    };
  }, [finalScore, mute, musicVolume, sfxVolume]);

  const formatPlayTime = (totalSeconds: number) => {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}m ${seconds}s`;
  };

  const calculateRank = (score: number) => {
    if (score >= 4000) return 'KINGDOM LEGEND';
    if (score >= 3000) return 'QUEST CHAMPION';
    if (score >= 2000) return 'PIXEL KNIGHT';
    return 'BRAVE WANDERER';
  };

  const handlePlayAgain = () => {
    audioEngine.playSelect();
    resetGame();
    setScreen('TitleScreen');
    toast.success('New Game Started!');
  };

  const handleShareScore = () => {
    audioEngine.playSelect();
    if (navigator.clipboard) {
      navigator.clipboard.writeText(
        `I completed "Operation: The Lost Quest"! Final Score: ${finalScore} | Rank: ${calculateRank(finalScore)}!`
      );
      toast.success('Score copied to clipboard!');
    } else {
      toast.error('Share failed.');
    }
  };

  const toggleMemoryBook = () => {
    audioEngine.playSelect();
    setShowMemoryBook(!showMemoryBook);
  };

  return (
    <div className="relative w-full h-full min-h-screen overflow-y-auto px-6 py-12 text-on-surface bg-background select-none pb-24">
      {/* SHADER BACKGROUND */}
      <div className="fixed inset-0 w-full h-full z-0 opacity-40 pointer-events-none">
        <ShaderCanvas shaderCode={VICTORY_CELEBRATION_SHADER} />
      </div>

      <div className="relative z-10 flex flex-col items-center max-w-5xl mx-auto">
        
        {/* HEADER & HEROES */}
        <header className="flex flex-col items-center mb-12 w-full text-center">
          <div className="flex items-end justify-center gap-6 mb-6">
            
            {/* Hero Sprite Card */}
            <div className="w-20 h-20 bg-tertiary border-4 border-primary shadow-[4px_4px_0_0_#000] flex items-center justify-center overflow-hidden">
              <img 
                alt="Hero Sprite" 
                className="w-16 h-16 pixelated animate-breathe" 
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuChEZzYkBSi79TnAU1VTkgbxpmLCmzIW8paIUjSGxcdnSo-m4DabENS0jELIapJ6cR9odjDr-I6izcgB9W1csGoY9LZUDIIOEGP953gwTnyYHIw8mKan2bklhKVmpeo6mXMwScjGyATN-BCgXzX7Ao6wJA1fDcg7j0S9AZqgUMAcFeM3ItEF1RlMKeAX_it-3xenlHWCa9Gzdbf33Fgj06HRboyk2mur63YfhgICYoWlhoyKwyPllTUXGdEpFw8Pg52PDpzc7z95Az9"
              />
            </div>
            
            {/* Center Trophy Panel */}
            <div className="flex flex-col items-center animate-float">
              <span className="material-symbols-outlined text-[56px] text-yellow-400 drop-shadow-[4px_4px_0px_#000]" style={{ fontVariationSettings: "'FILL' 1" }}>
                emoji_events
              </span>
              <h1 className="font-headline-lg text-primary text-[20px] md:text-[26px] drop-shadow-[4px_4px_0px_#000] mt-3 tracking-widest">
                STAGE CLEAR!
              </h1>
              <p className="font-body-sm text-[8px] md:text-[10px] text-on-surface mt-2 tracking-wide">
                Heroes always find a way.
              </p>
            </div>
            
            {/* Girlfriend Sprite Card */}
            <div className="w-20 h-20 bg-tertiary border-4 border-primary shadow-[4px_4px_0_0_#000] flex items-center justify-center overflow-hidden">
              <img 
                alt="Ally Sprite" 
                className="w-16 h-16 pixelated animate-breathe" 
                style={{ animationDelay: '0.5s' }}
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuBzU7-FcKvfPufivogC1mMS9Y_LtZPAN-mMd1_rKkLGrITyMMcuAwUey8ky49m06yN7uaDcFC66-4_lRkWXVPgyj9VtjsJnehUxLRXv7Wdf36AzEBj5BJtbhru6RgwZdK8hRN8lusbH5AX-uaie2ghO6jwYyXixemxusVU5Fjwj5WGlWRmU9Hwsd6DW6kudizPX9OKSFMrMB0z8oXaQrNUMFPy7RJaviuw5l8P9fxm0DLbluhXu3_dUvaBUwxpZzxYCZhnxEQMp_lK0"
              />
            </div>

          </div>
        </header>

        {/* RANK & SCORE */}
        <section className="w-full flex flex-col md:flex-row gap-6 mb-12">
          {/* Rank Badge */}
          <div className="flex-1 bg-surface-container border-4 border-primary shadow-[6px_6px_0_0_#000] flex flex-col items-center justify-center p-8 text-center relative overflow-hidden">
            <div className="absolute inset-0 bg-[radial-gradient(#241f13_1px,transparent_1px)] bg-[length:4px_4px] opacity-20 pointer-events-none"></div>
            <p className="font-label-caps text-primary text-[8px] mb-4 tracking-wider">CURRENT RANK</p>
            
            <div className="border-4 border-yellow-400 p-4 bg-[#241f13] relative z-10">
              <h2 className="font-headline-md text-yellow-400 text-[12px] tracking-widest drop-shadow-[2px_2px_0_#000]">
                {calculateRank(finalScore)}
              </h2>
              <span className="absolute -top-3 -left-3 text-yellow-300 text-sm material-symbols-outlined animate-ping">star</span>
              <span className="absolute -bottom-3 -right-3 text-yellow-300 text-sm material-symbols-outlined animate-pulse">sparkles</span>
            </div>

            <div className="mt-6 z-10">
              <p className="font-label-caps text-outline text-[8px] mb-2">FINAL SCORE</p>
              <p className="font-headline-lg text-accent text-[28px] tracking-widest drop-shadow-[2px_2px_0_#000]">
                {animatedScore.toString().padStart(4, '0')}
              </p>
            </div>
          </div>

          {/* Stats Grid */}
          <div className="flex-[1.5] bg-surface-container border-4 border-primary shadow-[6px_6px_0_0_#000] p-8 grid grid-cols-2 sm:grid-cols-4 gap-6">
            <div className="flex flex-col gap-2">
              <p className="font-label-caps text-primary text-[8px]">BOSSES</p>
              <p className="font-headline-md text-sm">{bossesCount} / 3</p>
            </div>
            <div className="flex flex-col gap-2">
              <p className="font-label-caps text-primary text-[8px]">HEARTS</p>
              <p className="font-headline-md text-sm text-secondary">{heartsCount} / 5</p>
            </div>
            <div className="flex flex-col gap-2">
              <p className="font-label-caps text-primary text-[8px]">KEYS</p>
              <p className="font-headline-md text-sm text-yellow-400">{keysCount} / 3</p>
            </div>
            <div className="flex flex-col gap-2">
              <p className="font-label-caps text-primary text-[8px]">ACHIEVEMENTS</p>
              <p className="font-headline-md text-sm text-accent">{achievements.length}</p>
            </div>
            <div className="col-span-2 flex flex-col gap-2">
              <p className="font-label-caps text-primary text-[8px]">PLAY TIME</p>
              <p className="font-headline-md text-sm">{formatPlayTime(playTime)}</p>
            </div>
            <div className="col-span-2 flex flex-col gap-2">
              <p className="font-label-caps text-primary text-[8px]">RESCUED LEVEL</p>
              <p className="font-headline-md text-sm">FINAL STAGE</p>
            </div>
          </div>
        </section>

        {/* TIMELINE JOURNEY */}
        <section className="w-full bg-surface-container border-4 border-primary shadow-[6px_6px_0_0_#000] p-8 mb-12 overflow-x-auto">
          <h3 className="font-label-caps text-primary text-[10px] mb-8 text-center tracking-widest">QUEST TIMELINE</h3>
          <div className="min-w-[700px] flex items-center justify-between relative px-10">
            <div className="absolute h-1 bg-outline top-1/2 left-10 right-10 -translate-y-1/2 z-0"></div>
            <div className="absolute h-1 bg-yellow-400 top-1/2 left-10 right-10 -translate-y-1/2 z-0 w-full"></div>
            
            <div className="flex flex-col items-center gap-2 relative z-10">
              <div className="w-6 h-6 bg-yellow-400 border-2 border-yellow-200 rounded-full flex items-center justify-center">
                <span className="material-symbols-outlined text-[10px] text-black">check</span>
              </div>
              <span className="font-body-sm text-[8px]">Man Cave</span>
            </div>
            
            <div className="flex flex-col items-center gap-2 relative z-10">
              <div className="w-6 h-6 bg-yellow-400 border-2 border-yellow-200 rounded-full flex items-center justify-center">
                <span className="material-symbols-outlined text-[10px] text-black">check</span>
              </div>
              <span className="font-body-sm text-[8px]">Forest Path</span>
            </div>

            <div className="flex flex-col items-center gap-2 relative z-10">
              <div className="w-6 h-6 bg-yellow-400 border-2 border-yellow-200 rounded-full flex items-center justify-center">
                <span className="material-symbols-outlined text-[10px] text-black">check</span>
              </div>
              <span className="font-body-sm text-[8px]">Chaos City</span>
            </div>

            <div className="flex flex-col items-center gap-2 relative z-10">
              <div className="w-6 h-6 bg-yellow-400 border-2 border-yellow-200 rounded-full flex items-center justify-center">
                <span className="material-symbols-outlined text-[10px] text-black">check</span>
              </div>
              <span className="font-body-sm text-[8px]">Dark Castle</span>
            </div>

            <div className="flex flex-col items-center gap-2 relative z-10">
              <div className="w-10 h-10 bg-yellow-400 border-2 border-yellow-200 flex items-center justify-center rounded-none shadow-[2px_2px_0_0_black]">
                <span className="material-symbols-outlined text-black text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>favorite</span>
              </div>
              <span className="font-body-sm text-[8px] font-bold text-yellow-400">Victory</span>
            </div>
          </div>
        </section>

        {/* REWARDS */}
        <section className="w-full mb-12">
          <h3 className="font-label-caps text-primary text-[10px] mb-6 text-center tracking-widest">REWARDS EARNED</h3>
          <div className="flex flex-wrap justify-center gap-4">
            
            <div className={`bg-surface-container border-4 ${achievements.includes('FOCUS_MASTER') ? 'border-primary' : 'border-outline opacity-40'} p-3 w-40 text-center`}>
              <div className="h-16 bg-surface mb-2 flex items-center justify-center">
                <span className="material-symbols-outlined text-primary text-3xl">target</span>
              </div>
              <p className="font-body-sm text-[8px]">Focus Master</p>
            </div>

            <div className={`bg-surface-container border-4 ${achievements.includes('BATTERY_SURVIVOR') ? 'border-primary' : 'border-outline opacity-40'} p-3 w-40 text-center`}>
              <div className="h-16 bg-surface mb-2 flex items-center justify-center">
                <span className="material-symbols-outlined text-primary text-3xl">battery_full</span>
              </div>
              <p className="font-body-sm text-[8px]">Battery Survivor</p>
            </div>

            <div className={`bg-surface-container border-4 ${achievements.includes('BEAST_TAMER') ? 'border-primary' : 'border-outline opacity-40'} p-3 w-40 text-center`}>
              <div className="h-16 bg-surface mb-2 flex items-center justify-center">
                <span className="material-symbols-outlined text-primary text-3xl">pets</span>
              </div>
              <p className="font-body-sm text-[8px]">Beast Tamer</p>
            </div>

            <div className={`bg-surface-container border-4 ${achievements.includes('RELATIONSHIP_HERO') ? 'border-primary' : 'border-outline opacity-40'} p-3 w-40 text-center`}>
              <div className="h-16 bg-surface mb-2 flex items-center justify-center">
                <span className="material-symbols-outlined text-primary text-3xl">verified_user</span>
              </div>
              <p className="font-body-sm text-[8px]">Quest Hero</p>
            </div>

            <div className={`bg-surface-container border-4 ${achievements.includes('KINGDOM_SAVIOR') ? 'border-yellow-400' : 'border-outline opacity-40'} p-3 w-40 text-center relative`}>
              <div className="h-16 bg-surface mb-2 flex items-center justify-center">
                <span className="material-symbols-outlined text-yellow-400 text-3xl">military_tech</span>
              </div>
              <p className="font-body-sm text-[8px] text-yellow-400">Kingdom Savior</p>
            </div>

          </div>
        </section>

        {/* MEMORY GALLERY */}
        <section className="w-full mb-12">
          <h3 className="font-label-caps text-primary text-[10px] mb-6 text-center tracking-widest">MEMORY GALLERY</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            
            {/* Polaroid 1 */}
            <div 
              onClick={toggleMemoryBook}
              className="bg-white p-2 pb-6 border-4 border-black shadow-lg -rotate-2 hover:rotate-0 transition-transform cursor-pointer"
            >
              <div className="aspect-square bg-slate-800 overflow-hidden mb-2">
                <img 
                  alt="Adventure Begin" 
                  className="w-full h-full object-cover grayscale pixelated" 
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuCfr5BFMl_c8lFg-TOvaRLlWMkiMxJFuVEf5dftkEcRrrHJpIPN9XANOyFncYpmgaMtPenJHMY4eyTAZfq4cw1UHowK0u5gfD9YELgIWPs0UHM-cYtbtWqVX97STaIjmy1Xt9JUknW7_iIRvmi4UwLWPtLy8MDEJ8lbCDLjTs1_40dMC_KOlMTx_UQFEwEDbrWd6q-Ee6HgnfilyA4A3drsh3kzcaHMaP89A5wzBQUugCdlCG798zBmJba0bxBv-uCM0ZSaQoRZy4Vj"
                />
              </div>
              <p className="text-[8px] text-black text-center font-bold">First Adventure</p>
            </div>

            {/* Polaroid 2 */}
            <div 
              onClick={toggleMemoryBook}
              className="bg-white p-2 pb-6 border-4 border-black shadow-lg rotate-3 hover:rotate-0 transition-transform cursor-pointer"
            >
              <div className="aspect-square bg-slate-800 overflow-hidden mb-2">
                <img 
                  alt="Chaos City" 
                  className="w-full h-full object-cover grayscale pixelated" 
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuBkFkI5dD-D8SFo-vz06EYdGFbVLVRENb92F-sG2DbngnZ5EnlnZstZyVt9rTPXkf5trp0OHsanDjkI8mkKeDigQAhkao0EGua1gHoTtInL_pYw0UKPOUiUUvTG9NQO1FsRXU4jsABpfh7ZvkPWQDqyuOz1XIjgMW_S18rFrvozyu9vTYyPJ9vVqdYdaTnoLCamKg0g1totEn9lX8lL1LziA2RP--K6L6SKS8_XBWhL8cDBSog9I-XHS5BjXoztIAmUVXEXEZbwi_vn"
                />
              </div>
              <p className="text-[8px] text-black text-center font-bold">Chaos City Escape</p>
            </div>

            {/* Polaroid 3 */}
            <div 
              onClick={toggleMemoryBook}
              className="bg-white p-2 pb-6 border-4 border-black shadow-lg -rotate-1 hover:rotate-0 transition-transform cursor-pointer"
            >
              <div className="aspect-square bg-slate-800 overflow-hidden mb-2">
                <img 
                  alt="Castle Victory" 
                  className="w-full h-full object-cover grayscale pixelated" 
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuBEvnFWZ9a88efbrkup7ifRBD_sazG4rVDRHMOvOuwqiH3AXbQGn-KpZGVE3HIK_42thkx8pK-g5qHmo2q4dXBUm2VRvjFKqrtMrhvQ8FOM8lVbJAVNWfwnVRkt8IxIi-bETAsc5OjmVYojsfphCHuPUjdeJ3680hKLoeE6aIcSS1MpCg9JscF0omL3XKWdffWLgWvfDFANaVUI2BGrHbLkpsHPWg4h_5nMm_ftlFkFpX0twa_AwJKCbj_1lktnaB_CD6epLzG3qlUr"
                />
              </div>
              <p className="text-[8px] text-black text-center font-bold">Castle Victory</p>
            </div>

            {/* Polaroid 4 */}
            <div 
              onClick={toggleMemoryBook}
              className="bg-white p-2 pb-6 border-4 border-black shadow-lg rotate-2 hover:rotate-0 transition-transform cursor-pointer"
            >
              <div className="aspect-square bg-slate-800 overflow-hidden mb-2">
                <img 
                  alt="Reunion" 
                  className="w-full h-full object-cover grayscale pixelated" 
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuDSokzqMar6CB883RLlH03ya3tDG7b8t0VgCmCGbt65-_W6dZOnkxq77XlH6Y8T_tztrlna02ynSrrylS96JAu4VHXroD6GkKMIBlH8209E7wMke3GhaO8nBzXoxvSOqIM94XURXY3_2ml7nPgC4U3E31vgG2ftFODtIFxNA5wCWF6iz0HvtRqGuKM5LPezx5Pwg5PJlljJGip6X5gwA7HWgU85U0F_wVuNaHsAjCsPCqLy5JjyrWuNqdn4rKMJCBQuyDAvtXj__mu6"
                />
              </div>
              <p className="text-[8px] text-black text-center font-bold">Victory</p>
            </div>

          </div>
        </section>

        {/* DIALOGUE MESSAGE */}
        <section className="w-full max-w-3xl mb-12">
          <div className="bg-surface-container border-4 border-primary shadow-[6px_6px_0_0_#000] p-6 flex items-start gap-4 relative">
            <div className="absolute -top-4 left-6 bg-primary px-3 py-1 border-2 border-black">
              <p className="font-label-caps text-on-primary text-[8px]">ALLY</p>
            </div>
            <div className="w-16 h-16 bg-surface border-4 border-outline flex-shrink-0">
              <img 
                alt="Avatar" 
                className="w-full h-full object-contain pixelated" 
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuAryn2wpG5im8t3RxKj-UWe2Xl0C5LJQ0tI6y8F-pf5ke_OJdWCYZukHL1V1K6LAzJIeMIofWtc82TD6P2xeopLZzpqlNlYaZEllCOmDEMpoJMzOQ7dBEO-mEPu6KBDoT8Ogfi_W5NlioX131AuiqLwO_j-N7ctHxNWveIXqB_rb6krBB3XheniBDJuBaPfTeL-5vPZSfxIoXsBOGD1Onwk3UTzPEjf1eGeDxqAoTE7yGvGwbkCxu4IU93zEQqoCze2zhffCMv3RUvw"
              />
            </div>
            <div className="flex-1">
              <p className="font-body-lg text-[10px] md:text-[12px] leading-relaxed">
                {typedDialogue}
                <span className="inline-block w-2.5 h-4 bg-[#fff5e1] ml-1 animate-[blink_0.8s_infinite] vertical-middle"></span>
              </p>
              <div className="flex justify-end mt-2 animate-bounce">
                <span className="material-symbols-outlined text-primary">arrow_drop_down</span>
              </div>
            </div>
          </div>
        </section>

        {/* ACTION BUTTONS */}
        <footer className="flex flex-wrap justify-center gap-6 w-full z-10">
          <button 
            onClick={handleShareScore}
            className="btn-retro bg-surface-container text-on-surface border-4 border-black px-8 py-4 flex items-center gap-3 shadow-[4px_4px_0_0_#000] cursor-pointer"
          >
            <span className="material-symbols-outlined text-primary text-sm">share</span>
            <span className="font-body-sm text-[8px] md:text-[10px]">SHARE SCORE</span>
          </button>
          
          <button 
            onClick={toggleMemoryBook}
            className="btn-retro bg-[#e40537] text-white border-4 border-red-300 px-8 py-4 flex items-center gap-3 shadow-[4px_4px_0_0_#000] cursor-pointer"
          >
            <span className="material-symbols-outlined text-white text-sm">menu_book</span>
            <span className="font-body-sm text-[8px] md:text-[10px] text-white">VIEW MEMORY BOOK</span>
          </button>

          <button 
            onClick={handlePlayAgain}
            className="btn-retro bg-primary text-on-primary border-4 border-pink-100 px-8 py-4 flex items-center gap-3 shadow-[4px_4px_0_0_#000] cursor-pointer"
          >
            <span className="material-symbols-outlined text-on-primary text-sm">replay</span>
            <span className="font-body-sm text-[8px] md:text-[10px] text-on-primary">PLAY AGAIN</span>
          </button>
        </footer>

      </div>

      {/* PHOTO BOOK LIGHTBOX MODAL */}
      {showMemoryBook && (
        <div 
          onClick={toggleMemoryBook}
          className="fixed inset-0 bg-black/90 z-[120] flex items-center justify-center p-6 animate-fade-in cursor-pointer"
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="bg-[#241f13] border-4 border-yellow-400 max-w-3xl w-full p-8 shadow-[8px_8px_0_0_#000] relative cursor-default"
          >
            <button 
              onClick={toggleMemoryBook}
              className="absolute top-4 right-4 bg-primary text-on-primary border-2 border-black w-8 h-8 flex items-center justify-center font-bold cursor-pointer"
            >
              X
            </button>
            <h3 className="font-headline-md text-yellow-400 text-center mb-6 tracking-widest">ADVENTURE PHOTO ALBUM</h3>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white p-2 pb-4 border-2 border-black rotate-1">
                <img 
                  alt="Adventure" 
                  className="w-full h-32 object-cover pixelated"
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuCfr5BFMl_c8lFg-TOvaRLlWMkiMxJFuVEf5dftkEcRrrHJpIPN9XANOyFncYpmgaMtPenJHMY4eyTAZfq4cw1UHowK0u5gfD9YELgIWPs0UHM-cYtbtWqVX97STaIjmy1Xt9JUknW7_iIRvmi4UwLWPtLy8MDEJ8lbCDLjTs1_40dMC_KOlMTx_UQFEwEDbrWd6q-Ee6HgnfilyA4A3drsh3kzcaHMaP89A5wzBQUugCdlCG798zBmJba0bxBv-uCM0ZSaQoRZy4Vj" 
                />
                 <p className="text-[6px] text-black text-center font-bold mt-2">Setting off on the grand adventure.</p>
              </div>

              <div className="bg-white p-2 pb-4 border-2 border-black -rotate-1">
                <img 
                  alt="City" 
                  className="w-full h-32 object-cover pixelated"
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuBkFkI5dD-D8SFo-vz06EYdGFbVLVRENb92F-sG2DbngnZ5EnlnZstZyVt9rTPXkf5trp0OHsanDjkI8mkKeDigQAhkao0EGua1gHoTtInL_pYw0UKPOUiUUvTG9NQO1FsRXU4jsABpfh7ZvkPWQDqyuOz1XIjgMW_S18rFrvozyu9vTYyPJ9vVqdYdaTnoLCamKg0g1totEn9lX8lL1LziA2RP--K6L6SKS8_XBWhL8cDBSog9I-XHS5BjXoztIAmUVXEXEZbwi_vn" 
                />
                <p className="text-[6px] text-black text-center font-bold mt-2">Evading obstacles in neon Chaos City.</p>
              </div>

              <div className="bg-white p-2 pb-4 border-2 border-black -rotate-2">
                <img 
                  alt="Castle" 
                  className="w-full h-32 object-cover pixelated"
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuBEvnFWZ9a88efbrkup7ifRBD_sazG4rVDRHMOvOuwqiH3AXbQGn-KpZGVE3HIK_42thkx8pK-g5qHmo2q4dXBUm2VRvjFKqrtMrhvQ8FOM8lVbJAVNWfwnVRkt8IxIi-bETAsc5OjmVYojsfphCHuPUjdeJ3680hKLoeE6aIcSS1MpCg9JscF0omL3XKWdffWLgWvfDFANaVUI2BGrHbLkpsHPWg4h_5nMm_ftlFkFpX0twa_AwJKCbj_1lktnaB_CD6epLzG3qlUr" 
                />
                <p className="text-[6px] text-black text-center font-bold mt-2">Dethroning the monsters of Dark Castle.</p>
              </div>

              <div className="bg-white p-2 pb-4 border-2 border-black rotate-2">
                <img 
                  alt="Reunion" 
                  className="w-full h-32 object-cover pixelated"
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuDSokzqMar6CB883RLlH03ya3tDG7b8t0VgCmCGbt65-_W6dZOnkxq77XlH6Y8T_tztrlna02ynSrrylS96JAu4VHXroD6GkKMIBlH8209E7wMke3GhaO8nBzXoxvSOqIM94XURXY3_2ml7nPgC4U3E31vgG2ftFODtIFxNA5wCWF6iz0HvtRqGuKM5LPezx5Pwg5PJlljJGip6X5gwA7HWgU85U0F_wVuNaHsAjCsPCqLy5JjyrWuNqdn4rKMJCBQuyDAvtXj__mu6" 
                />
                 <p className="text-[6px] text-black text-center font-bold mt-2">Victory under the glowing moonlight.</p>
              </div>
            </div>
            <p className="text-center font-label-caps text-outline text-[8px] mt-6">Click anywhere outside to close</p>
          </div>
        </div>
      )}

    </div>
  );
};
