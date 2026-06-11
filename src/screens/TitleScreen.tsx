"use client";

import React, { useEffect, useState } from 'react';
import { useGameStore } from '@/store/gameStore';
import { ShaderCanvas } from '@/components/ShaderCanvas';
import { audioEngine } from '@/audio/audioEngine';

const RAIN_SHADER = `
  precision highp float;
  varying vec2 v_texCoord;
  uniform float u_time;
  uniform vec2 u_resolution;

  float hash(vec2 p) {
      return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
  }

  float noise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), f.x),
                 mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
  }

  void main() {
      vec2 uv = v_texCoord;
      vec2 centeredUv = (uv - 0.5) * 2.0;
      centeredUv.x *= u_resolution.x / u_resolution.y;

      vec3 colorBase = vec3(0.05, 0.04, 0.1);
      vec3 colorGlow = vec3(0.15, 0.1, 0.25);
      
      float n = noise(uv * 4.0 + u_time * 0.05);
      vec3 finalColor = mix(colorBase, colorGlow, n * 0.3);

      float rain = 0.0;
      vec2 rainUv = uv * vec2(10.0, 1.0) + vec2(u_time * 0.5, -u_time * 2.0);
      rain = smoothstep(0.9, 1.0, noise(rainUv * 5.0));
      finalColor += vec3(0.4, 0.5, 0.7) * rain * 0.2;

      float lightning = step(0.98, hash(vec2(floor(u_time * 0.5), 1.0))) * 0.15;
      finalColor += vec3(0.8, 0.9, 1.0) * lightning;

      float scanline = sin(uv.y * 600.0 + u_time * 2.0) * 0.04;
      finalColor -= scanline;

      float flicker = 0.95 + 0.05 * sin(u_time * 15.0) * hash(vec2(u_time));
      vec3 monitorGlow = vec3(1.0, 0.52, 0.63) * 0.1 * flicker;
      finalColor += monitorGlow * (1.0 - length(uv - vec2(0.3, 0.4)));

      float vignette = smoothstep(1.5, 0.5, length(uv - 0.5) * 1.6);
      finalColor *= vignette;

      gl_FragColor = vec4(finalColor, 1.0);
  }
`;

export const TitleScreen: React.FC = () => {
  const setScreen = useGameStore((state) => state.setScreen);
  const resetGame = useGameStore((state) => state.resetGame);
  const mute = useGameStore((state) => state.settings.mute);
  const musicVolume = useGameStore((state) => state.settings.musicVolume);
  const sfxVolume = useGameStore((state) => state.settings.sfxVolume);

  const [storyText, setStoryText] = useState('');
  const [secretAlert, setSecretAlert] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  useEffect(() => {
    // Play Title BGM
    audioEngine.updateVolume(mute, musicVolume, sfxVolume);
    audioEngine.playBgm('title');

    // Typewriter effect
    const fullText = 'One evening... The Evil Boredom Monster appeared. A brave hero vanished. A message was left behind. "Come find me."';
    let index = 0;
    let timer: NodeJS.Timeout;

    const type = () => {
      if (index < fullText.length) {
        setStoryText(fullText.substring(0, index + 1));
        index++;
        timer = setTimeout(type, 50);
      }
    };

    const delayTimer = setTimeout(type, 1000);

    return () => {
      clearTimeout(delayTimer);
      clearTimeout(timer);
    };
  }, [mute, musicVolume, sfxVolume]);

  const handleStart = () => {
    audioEngine.playSelect();
    setScreen('HeroCustomization');
  };

  const handleNewGame = () => {
    audioEngine.playHit();
    setShowResetConfirm(true);
  };

  const handleConfirmReset = () => {
    audioEngine.playSelect();
    resetGame();
    setShowResetConfirm(false);
    setScreen('HeroCustomization');
  };

  const handleCancelReset = () => {
    audioEngine.playBlip();
    setShowResetConfirm(false);
  };

  const handleSecretHeart = () => {
    audioEngine.playPickup();
    setSecretAlert(true);
    setTimeout(() => setSecretAlert(false), 3000);
  };

  return (
    <div className="relative w-full h-full min-h-screen flex flex-col items-center justify-center overflow-hidden">
      {/* GLSL Rain/Neon atmosphere shader */}
      <div className="absolute inset-0 w-full h-full z-0 opacity-40">
        <ShaderCanvas shaderCode={RAIN_SHADER} />
      </div>

      {/* Secret Toast Alert */}
      {secretAlert && (
        <div className="fixed top-24 z-[100] bg-surface-container border-4 border-accent p-4 shadow-[8px_8px_0_0_#000] animate-bounce">
          <p className="font-body-lg text-accent text-[10px]">✨ SECRET FOUND! HERO POWER +10 ✨</p>
        </div>
      )}

      {/* Phone Notification Mockup */}
      <div 
        className="fixed top-24 right-8 z-50 flex items-center bg-surface-container border-4 border-primary p-4 shadow-[8px_8px_0_0_#000] transition-all"
        style={{ animation: 'slideIn 6s ease-in-out infinite 10s', opacity: 0 }}
      >
        <span className="material-symbols-outlined text-primary-container mr-4">favorite</span>
        <div className="flex flex-col">
          <span className="font-label-caps text-secondary text-[8px] mb-1">Kingdom Ally ✨</span>
          <span className="font-body-sm text-[8px]">I believe in you! ✨</span>
        </div>
      </div>

      {/* Top Header */}
      <header className="fixed top-0 w-full flex justify-between items-center px-6 py-4 z-40 bg-surface border-b-4 border-secondary shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
        <h1 className="font-headline-lg text-secondary text-sm md:text-lg tracking-widest">OPERATION: THE QUEST</h1>
        <div className="flex gap-4">
          <span 
            onClick={() => { audioEngine.playBlip(); setScreen('HeroCustomization'); }}
            className="material-symbols-outlined text-primary text-lg cursor-pointer transition-all hover:translate-y-1 active:scale-95"
          >
            account_circle
          </span>
          <span 
            onClick={() => { audioEngine.playBlip(); }}
            className="material-symbols-outlined text-primary text-lg cursor-pointer transition-all hover:translate-y-1 active:scale-95"
          >
            settings
          </span>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 w-full max-w-4xl flex flex-col items-center gap-8 px-6 pt-24 pb-16">
        {/* Center Logo */}
        <div className="text-center relative py-8">
          <div className="absolute -top-4 -left-8 animate-pulse text-primary text-xl">⚔</div>
          <h1 className="font-headline-lg text-[20px] md:text-[28px] leading-tight text-primary-container drop-shadow-[0_0_15px_#ff85a2] animate-bounce" style={{ animationDuration: '3s' }}>
            OPERATION:<br/>THE LOST QUEST
          </h1>
          <div className="absolute -bottom-4 -right-8 animate-pulse text-primary text-xl">⚔</div>
        </div>

        {/* Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 w-full">
          {/* Side Buttons */}
          <div className="md:col-span-4 flex flex-col gap-4">
            <button 
              onClick={handleStart}
              className="btn-retro w-full bg-primary-container text-on-primary-container py-4 font-body-lg text-left px-6 border-4 border-black hover:bg-primary transition-colors flex items-center justify-between"
            >
              <span>START ADVENTURE</span>
              <span className="material-symbols-outlined animate-ping">play_arrow</span>
            </button>
            <button 
              onClick={handleNewGame}
              className="btn-retro w-full bg-error text-white py-4 font-body-lg text-left px-6 border-4 border-red-300 hover:bg-red-700 transition-colors flex items-center justify-between group"
            >
              <div className="flex items-center">
                <span className="material-symbols-outlined mr-4 group-hover:animate-spin" style={{display:'inline-block'}}>refresh</span>
                NEW GAME
              </div>
              <span className="font-label-caps text-[6px] text-red-200 opacity-70">RESET ALL</span>
            </button>
            <button 
              onClick={() => { audioEngine.playSelect(); setScreen('HeroCustomization'); }}
              className="btn-retro w-full bg-surface-container text-on-surface py-4 font-body-lg text-left px-6 border-4 border-black hover:bg-primary-container transition-colors flex items-center"
            >
              <span className="material-symbols-outlined mr-4">person_edit</span> CUSTOMIZE HERO
            </button>
            <button 
              onClick={() => audioEngine.playSelect()}
              className="btn-retro w-full bg-surface-container text-on-surface py-4 font-body-lg text-left px-6 border-4 border-black hover:bg-primary-container transition-colors flex items-center"
            >
              <span className="material-symbols-outlined mr-4">military_tech</span> ACHIEVEMENTS
            </button>
            <button 
              onClick={() => audioEngine.playSelect()}
              className="btn-retro w-full bg-surface-container text-on-surface py-4 font-body-lg text-left px-6 border-4 border-black hover:bg-primary-container transition-colors flex items-center"
            >
              <span className="material-symbols-outlined mr-4">history_edu</span> STORY SO FAR
            </button>
            <button 
              onClick={() => { audioEngine.playSelect(); }}
              className="btn-retro w-full bg-surface-container text-on-surface py-4 font-body-lg text-left px-6 border-4 border-black hover:bg-primary-container transition-colors flex items-center"
            >
              <span className="material-symbols-outlined mr-4">settings</span> SETTINGS
            </button>
          </div>

          {/* Story & Preview Panel */}
          <div className="md:col-span-8 flex flex-col gap-6">
            {/* Typewriter Dialogue Box */}
            <div className="dialogue-box bg-[#1a1a2e] p-6 relative min-h-[140px] flex items-center">
              <span 
                className="absolute -top-4 -left-4 text-primary text-xl cursor-pointer transition-transform active:scale-150 hover:scale-110"
                onClick={handleSecretHeart}
              >
                ❤
              </span>
              <p className="text-on-surface leading-loose text-[10px] md:text-[12px]">{storyText}</p>
              <div className="absolute bottom-2 right-4 text-primary animate-bounce">▼</div>
            </div>

            {/* Map & Sprite Previews */}
            <div className="grid grid-cols-2 gap-4">
              {/* World Preview */}
              <div className="bg-surface-container border-4 border-black shadow-[4px_4px_0_0_#000] p-2 relative overflow-hidden group">
                <div className="absolute inset-0 bg-neutral-900/60 z-10 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                  <span className="font-label-caps text-primary text-[8px]">MAN CAVE -&gt; CASTLE</span>
                </div>
                <img 
                  className="w-full h-24 object-cover opacity-80" 
                  alt="Retro world map path preview"
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuAjX5SvMxE_9ohLjm_kuPyWx1D67K_z6s4cYGygY6x_nmx01fSW1Kzb_w5iiA6rMCr8aMNt7DyLqsXx-ALUF7NIhD236b1nvmrPNynXWKGcrdh22lRhwhEj9RK9kKq1E5vc9NfibpHQH0sjJMiOsU2rIHezXW3riyqD_Ec6ZkOjUecurtt2KfqEvhQZ5-x5twM7h_IaXptp7ErdM4IP6Emr7u35wNW21VfqAudDrlfpAWxRk_YNsoQMP2osHCMYdlm1y9XDIh4ei9DX"
                />
              </div>
              {/* Hero Preview */}
              <div className="bg-surface-container border-4 border-black shadow-[4px_4px_0_0_#000] p-2 flex flex-col items-center justify-center overflow-hidden">
                <div className="w-12 h-12 relative animate-breathe">
                  <img 
                    className="w-full h-full object-contain pixelated transition-transform hover:scale-125" 
                    alt="Valiant hero GBA-style sprite"
                    src="https://lh3.googleusercontent.com/aida-public/AB6AXuAQbqmBboQFacxIOQpZykdhDyudYW0KuF8a7Bj0YFsOJnccuOuPppjJnasxSZVOJ4Nrf9UNm2Flxg3lwCCIPgWrc6h5baql6IuR9fdQ2MAd4bPVohvmaDgr_z8dbx6QOqFtYXUGGM1puisY-fKIw15jhn31vrDAg7yLqpx8ROTiTwfIOoCjuI88HahjYBFxx8ZGkCZQzQ787MBbBN_1Sc92Z6Q8IkBOF3czufvgwMR-k2X92Zr-DOHhYUQLxVybh63bMu-LN0JjUA0Q"
                  />
                </div>
                <span className="font-label-caps text-secondary text-[8px] mt-2">UNIT-01 (LVL 99)</span>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="fixed bottom-0 w-full flex justify-between items-center px-6 py-2 z-40 bg-surface-container-lowest border-t-4 border-primary-fixed-dim">
        <div className="flex gap-4">
          <span className="text-tertiary font-body-sm text-[8px] hover:text-secondary cursor-pointer transition-colors">Credits</span>
          <span className="text-tertiary font-body-sm text-[8px] hover:text-secondary cursor-pointer transition-colors">Manual</span>
        </div>
        <div 
          onClick={handleStart}
          className="absolute left-1/2 -translate-x-1/2 font-headline-md text-primary text-[8px] md:text-[10px] animate-flash cursor-pointer"
        >
          PRESS START TO BEGIN
        </div>
        <div className="text-secondary font-label-caps text-[8px]">© 199X RETRO-RESCUE • v1.0</div>
      </footer>

      {/* ===== NEW GAME Confirmation Overlay ===== */}
      {showResetConfirm && (
        <div className="fixed inset-0 z-[200] bg-black/80 backdrop-blur-sm flex items-center justify-center p-6">
          <div className="relative bg-surface-container border-8 border-error shadow-[12px_12px_0px_0px_#000] p-8 max-w-sm w-full flex flex-col items-center gap-6 text-center">
            {/* Warning header */}
            <div className="w-16 h-16 bg-error border-4 border-red-300 flex items-center justify-center animate-pulse">
              <span className="material-symbols-outlined text-white text-3xl">warning</span>
            </div>

            <div>
              <h2 className="font-headline-lg text-error text-[14px] mb-3 tracking-widest">
                NEW GAME?
              </h2>
              <p className="font-body-lg text-on-surface text-[9px] leading-loose">
                This will <span className="text-error font-bold">DELETE all progress</span>, save data, keys, bosses defeated, and items collected.
              </p>
              <p className="font-label-caps text-on-surface-variant text-[7px] mt-3">
                This action cannot be undone!
              </p>
            </div>

            {/* Divider */}
            <div className="w-full h-1 bg-error opacity-30" />

            {/* Action Buttons */}
            <div className="flex flex-col gap-3 w-full">
              <button
                onClick={handleConfirmReset}
                className="w-full bg-error text-white border-4 border-red-300 py-4 font-headline-md text-[10px] shadow-[4px_4px_0px_0px_#000] hover:translate-y-1 hover:shadow-none transition-all cursor-pointer flex items-center justify-center gap-3"
              >
                <span className="material-symbols-outlined text-sm">refresh</span>
                YES, START FRESH
              </button>
              <button
                onClick={handleCancelReset}
                className="w-full bg-surface-variant text-on-surface border-4 border-black py-3 font-label-caps text-[9px] shadow-[4px_4px_0px_0px_#000] hover:translate-y-1 hover:shadow-none transition-all cursor-pointer"
              >
                CANCEL
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
