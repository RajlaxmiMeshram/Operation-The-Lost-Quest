"use client";

import React, { useEffect, useState, useRef } from 'react';
import { useGameStore } from '@/store/gameStore';
import { audioEngine } from '@/audio/audioEngine';
import { ShaderCanvas } from '@/components/ShaderCanvas';

const BOSS1_SHADER = `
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
      
      vec3 color1 = vec3(0.12, 0.05, 0.15);
      vec3 color2 = vec3(0.4, 0.1, 0.3);
      
      float n = noise(uv * 5.0 + u_time * 1.0);
      vec3 finalColor = mix(color1, color2, n * 0.6);
      
      float surge = 0.0;
      for(int i = 0; i < 4; i++) {
          float t = u_time * 2.5 + float(i) * 15.0;
          float bolt = smoothstep(0.05, 0.0, abs(uv.x - noise(vec2(uv.y * 3.0, t)) * 0.9 - 0.05));
          surge += bolt * step(0.95, fract(t * 0.3));
      }
      
      float staticNoise = hash(uv + u_time * 2.0);
      if(staticNoise > 0.98) {
          finalColor += vec3(0.6, 0.2, 1.0) * 0.8;
      }
      
      float pulse = sin(u_time * 8.0) * 0.5 + 0.5;
      vec3 redAlert = vec3(0.7, 0.0, 0.1) * pulse * 0.3;
      
      finalColor += redAlert;
      finalColor += vec3(0.9, 0.6, 1.0) * surge;
      
      gl_FragColor = vec4(finalColor, 1.0);
  }
`;

export const Boss1Screen: React.FC = () => {
  const defeatBoss = useGameStore((state) => state.defeatBoss);
  const setScreen = useGameStore((state) => state.setScreen);
  const mute = useGameStore((state) => state.settings.mute);
  const musicVolume = useGameStore((state) => state.settings.musicVolume);
  const sfxVolume = useGameStore((state) => state.settings.sfxVolume);

  // Battle state
  const [bossHp, setBossHp] = useState(50); // starts at 50 as in HTML
  const [playerHp, setPlayerHp] = useState(150);
  const [playerEnergy, setPlayerEnergy] = useState(100);
  
  const [bossStunned, setBossStunned] = useState(false);
  const [isPlayerTurn, setIsPlayerTurn] = useState(true);

  // Animation states
  const [bossShake, setBossShake] = useState(false);
  const [heroPulse, setHeroPulse] = useState(false);
  const [showVictory, setShowVictory] = useState(false);
  const [showDefeat, setShowDefeat] = useState(false);

  // Battle logs
  const [logs, setLogs] = useState<string[]>([
    "THE PROCRASTINATION MONSTER (PHASE 2) CHALLENGES YOU!",
    "Select a skill to attack! Stay focused."
  ]);

  useEffect(() => {
    audioEngine.updateVolume(mute, musicVolume, sfxVolume);
    audioEngine.playBgm('boss');
  }, [mute, musicVolume, sfxVolume]);

  const addLog = (msg: string) => {
    setLogs((prev) => [msg, ...prev]);
  };

  const handlePlayerAttack = (name: string, damage: number, energyCost: number, stun: boolean) => {
    if (!isPlayerTurn || bossHp <= 0 || playerHp <= 0) return;

    if (playerEnergy < energyCost) {
      audioEngine.playDamage();
      addLog(`NOT ENOUGH ENERGY FOR ${name}!`);
      return;
    }

    // Player turn actions
    audioEngine.playHit();
    setIsPlayerTurn(false);
    setPlayerEnergy((prev) => Math.max(0, prev - energyCost));
    setHeroPulse(true);
    setBossShake(true);

    setTimeout(() => {
      setHeroPulse(false);
      setBossShake(false);
    }, 300);

    const damagePercent = damage / 10;
    const nextBossHp = Math.max(0, bossHp - damagePercent);
    setBossHp(nextBossHp);
    addLog(`You used ${name}! Dealt ${damage} damage to the monster.`);

    if (nextBossHp <= 0) {
      setTimeout(() => {
        audioEngine.playVictory();
        setShowVictory(true);
      }, 1000);
      return;
    }

    if (stun) {
      setBossStunned(true);
      addLog(`The monster is STUNNED by the flowers!`);
    }

    // Boss Turn delay
    setTimeout(() => {
      handleBossTurn();
    }, 1200);
  };

  const handleBossTurn = () => {
    if (bossHp <= 0) return;

    if (bossStunned) {
      setBossStunned(false);
      setIsPlayerTurn(true);
      addLog("The monster recovers from stun. It is your turn!");
      setPlayerEnergy((e) => Math.min(100, e + 15)); // Passive energy regeneration
      return;
    }

    // Normal boss attack
    audioEngine.playDamage();
    setHeroPulse(true);
    setTimeout(() => setHeroPulse(false), 200);

    const dmg = 25; // Boss damage
    const nextPlayerHp = Math.max(0, playerHp - dmg);
    setPlayerHp(nextPlayerHp);
    addLog(`Monster uses 'Instant Gratification' pulse! You take ${dmg} damage.`);

    if (nextPlayerHp <= 0) {
      setTimeout(() => {
        audioEngine.playGameOver();
        setShowDefeat(true);
      }, 1000);
      return;
    }

    setIsPlayerTurn(true);
    setPlayerEnergy((e) => Math.min(100, e + 20)); // passive energy recharge
  };

  const handleReset = () => {
    audioEngine.playSelect();
    setBossHp(50);
    setPlayerHp(150);
    setPlayerEnergy(100);
    setBossStunned(false);
    setIsPlayerTurn(true);
    setLogs([
      "BATTLE RESTARTED! Avoid procrastination!",
      "Select a skill to attack."
    ]);
    setShowDefeat(false);
    setShowVictory(false);
  };

  return (
    <div className="relative w-full h-full min-h-screen flex items-center justify-center p-0 m-0 font-body-lg text-on-surface overflow-hidden">
      {/* Background GLSL electric shader */}
      <ShaderCanvas shaderCode={BOSS1_SHADER} className="absolute inset-0 w-full h-full -z-10" />
      <div className="crt-overlay absolute inset-0 z-10 pointer-events-none"></div>

      <div className="relative w-full max-w-5xl h-[600px] bg-surface-container/20 border-[8px] border-surface-container-highest shadow-[12px_12px_0px_0px_#000] flex flex-col justify-between overflow-hidden">
        
        {/* Top bar HUD */}
        <header className="fixed top-0 left-0 w-full z-30 flex justify-between items-center px-6 h-16 bg-surface border-b-4 border-secondary-container shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => { audioEngine.playSelect(); setScreen('WorldMap'); }}
              className="btn-retro bg-surface-container text-on-surface border-2 border-black px-3 py-1.5 font-label-caps text-[8px] cursor-pointer"
            >
              ⬅ MAP
            </button>
            <div className="flex items-center gap-2" id="hero-avatar-container">
            <div className="w-10 h-10 bg-primary-container border-2 border-primary flex items-center justify-center">
              <img 
                alt="Hero Portrait Thumbnail" 
                className="w-8 h-8 pixelated"
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuB3G8joqohoXUBedMM3gMri0NGwbGfGqhW1BC1S3fQkMHK6DZbmjSQXnPkqbUiPGv7jq-spm6kNvkMi40OXotatW0FU23HqDX5635p5mnSzOSPEwG6Yg2O3iStMr52i1D_rR431IJHZrx5kMtX8Tqh2ZtxzQKolV8UGQbco-fOyS40oRbWLBKzLEiAMZDm8tvQfsgOEDGzeMxV9yBA2E0gh93LVEI5FZ4ryA3uRBCciKUMIGCvvI0VXJlSYBpoldvDBe7rmw7iQBxRV"
              />
            </div>
            <div className="ml-2">
              <span className="font-label-caps text-[8px] text-primary">HERO STATUS</span>
            </div>
          </div>
        </div>
        <div className="font-headline-md text-secondary animate-pulse text-xs">PHASE 2 BATTLE!</div>
          <div className="flex items-center gap-4">
            <span className="material-symbols-outlined text-primary text-xl">swords</span>
          </div>
        </header>

        {/* Central Arena */}
        <main className="relative flex-1 mt-16 mb-24 overflow-hidden flex items-center justify-center">
          
          {/* HP and MP sidebars */}
          <div className="absolute top-4 left-6 z-20 flex flex-col gap-2">
            <div className={`bg-surface-container border-4 border-primary p-3 shadow-[4px_4px_0_0_#000] w-52 transition-transform ${heroPulse ? 'scale-105' : ''}`}>
              <div className="flex justify-between items-center mb-1 text-[7px] font-label-caps">
                <span className="text-primary">HERO HP</span>
                <span>{playerHp}/150</span>
              </div>
              <div className="h-4 bg-surface-container-lowest border-2 border-outline p-0.5">
                <div className="h-full bg-error transition-all duration-300" style={{ width: `${(playerHp / 150) * 100}%` }}></div>
              </div>

              <div className="flex justify-between items-center mt-3 mb-1 text-[7px] font-label-caps">
                <span className="text-tertiary">ENERGY</span>
                <span>{playerEnergy}%</span>
              </div>
              <div className="h-4 bg-surface-container-lowest border-2 border-outline p-0.5">
                <div className="h-full bg-tertiary transition-all duration-300" style={{ width: `${playerEnergy}%` }}></div>
              </div>
            </div>
          </div>

          {/* Boss Stats right */}
          <div className="absolute top-4 right-6 z-20 w-64 bg-surface-container border-4 border-secondary shadow-[4px_4px_0px_0px_#000] p-3">
            <div className="flex justify-between mb-2 text-[7px] font-label-caps">
              <span className="text-error">LEVEL 15</span>
              <span className="text-on-surface">BOSS HP</span>
            </div>
            <div className="h-6 bg-surface-container-lowest border-2 border-outline-variant p-0.5 relative overflow-hidden">
              <div 
                className="h-full bg-secondary-container shadow-[0_0_15px_#e40537] transition-all duration-300" 
                style={{ width: `${(bossHp / 50) * 100}%` }}
              ></div>
            </div>
          </div>

          {/* Boss Monster body */}
          <div className={`relative flex flex-col items-center justify-center transition-transform ${bossShake ? 'animate-shake scale-95' : ''}`}>
            <div className="absolute -inset-8 bg-secondary-container/20 rounded-full blur-3xl animate-pulse"></div>
            
            <div className="relative z-20">
              <img 
                className="w-48 h-48 object-contain border-4 border-secondary shadow-[0_0_20px_#e40537] pixelated" 
                alt="Phase 2 Procrastination Monster"
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuA0PBHD2qWXlEXH94Za1jitNz2t9QsUM0ze7jFxtnKh8Mcse-vu5gRiKQH0Y4s79LFN46ovmP-KAvKWLeJ0rJDG1iqZvIulitva7tIpO8r33IeBPYVLift17rBkrWhhsjtIAFtUfLP-3Z3p88kR07p7AgsF6qhqFDp67Lt28Ucrs4bXbKkgPIX_rOdOiC7dBBEXx44ZXoipnX0IWeEBTWat4NPHlBLceXmsE9ADXJYYRvaIO-Pn1bC7aLGzhYyTREhmg8-wbQpbRmsf"
              />
              {/* Glowing eyes overlay */}
              <div className="absolute top-[35%] left-[43%] w-2.5 h-2.5 bg-error shadow-[0_0_8px_#ffb4ab] rounded-full animate-ping"></div>
              <div className="absolute top-[35%] left-[53%] w-2.5 h-2.5 bg-error shadow-[0_0_8px_#ffb4ab] rounded-full animate-ping"></div>
            </div>

            <div className="absolute -bottom-10 bg-surface-container border-2 border-secondary p-2 shadow-[4px_4px_0_0_#000] z-20">
              <h2 className="font-label-caps text-[8px] text-primary tracking-tight">PROCRASTINATION MONSTER</h2>
            </div>
          </div>

        </main>

        {/* Narrative Box */}
        <div className="absolute bottom-24 left-1/2 -translate-x-1/2 w-[90%] z-20 bg-surface-container-high border-4 border-secondary p-3 shadow-[0px_4px_0px_0px_rgba(0,0,0,1)] flex items-start gap-4 text-[8px] leading-loose">
          <div className="shrink-0 w-8 h-8 bg-secondary-container border-2 border-secondary flex items-center justify-center">
            <span className="material-symbols-outlined text-on-secondary text-sm">chat</span>
          </div>
          <div className="flex-1">
            <p className="font-body-lg text-on-surface h-10 overflow-y-auto">
              &gt; {logs[0]}
              {logs[1] && <br />}
              {logs[1] && `> ${logs[1]}`}
            </p>
          </div>
        </div>

        {/* Attack Actions bottom bar */}
        <nav className="fixed bottom-0 left-0 w-full z-40 flex justify-around items-center h-20 px-4 bg-surface-container border-t-4 border-secondary-container shadow-[0px_-4px_0px_0px_rgba(0,0,0,1)]">
          <button 
            onClick={() => handlePlayerAttack('MAGIC LETTER', 25, 0, false)}
            disabled={!isPlayerTurn}
            className="flex flex-col items-center justify-center text-on-surface-variant opacity-85 p-1 hover:bg-surface-variant disabled:opacity-40 transition-transform active:translate-y-1"
          >
            <span className="material-symbols-outlined mb-1">mail</span>
            <span className="font-label-caps text-[8px]">MAGIC LETTER</span>
          </button>
          <button 
            onClick={() => handlePlayerAttack('FLOWERS', 30, 15, true)}
            disabled={!isPlayerTurn}
            className="flex flex-col items-center justify-center text-on-surface-variant opacity-85 p-1 hover:bg-surface-variant disabled:opacity-40 transition-transform active:translate-y-1"
          >
            <span className="material-symbols-outlined mb-1">local_florist</span>
            <span className="font-label-caps text-[8px]">FLOWERS</span>
          </button>
          <button 
            onClick={() => handlePlayerAttack('CHOCO BOMB', 45, 25, false)}
            disabled={!isPlayerTurn}
            className="flex flex-col items-center justify-center text-on-surface-variant opacity-85 p-1 hover:bg-surface-variant disabled:opacity-40 transition-transform active:translate-y-1"
          >
            <span className="material-symbols-outlined mb-1">brightness_7</span>
            <span className="font-label-caps text-[8px]">CHOCO BOMB</span>
          </button>
          <button 
            onClick={() => handlePlayerAttack('HERO CANNON', 80, 40, false)}
            disabled={!isPlayerTurn}
            className="flex flex-col items-center justify-center bg-primary-container text-on-primary-container rounded-none border-2 border-primary p-2 hover:bg-primary disabled:opacity-40 transition-transform active:translate-y-1"
          >
            <span className="material-symbols-outlined mb-1">favorite</span>
            <span className="font-label-caps text-[8px]">HERO CANNON</span>
          </button>
        </nav>

        {/* Victory Screen Overlay */}
        {showVictory && (
          <div className="absolute inset-0 z-50 bg-surface/95 flex flex-col items-center justify-center p-8 text-center" id="victory-screen">
            <h1 className="font-headline-lg text-lg text-primary mb-4 animate-pulse">VICTORY!</h1>
            <p className="text-[8px] mb-8 leading-loose max-w-md">The Procrastination Monster has been defeated. The Focus Key has been acquired!</p>
            <button 
              onClick={() => defeatBoss('Boss1')}
              className="bg-primary-container text-on-primary-container border-4 border-primary px-8 py-4 font-headline-md text-[8px] shadow-[8px_8px_0px_0px_#000] hover:translate-y-1 hover:shadow-none transition-all cursor-pointer"
            >
              CONTINUE TO CASTLE HUB
            </button>
          </div>
        )}

        {/* Defeat Screen Overlay */}
        {showDefeat && (
          <div className="absolute inset-0 z-50 bg-black/95 flex flex-col items-center justify-center p-8 text-center" id="defeat-screen">
            <h1 className="font-headline-lg text-lg text-error mb-4 animate-flash">DEFEAT</h1>
            <p className="text-[8px] mb-8 leading-loose max-w-md">Procrastination overcame your resolve! Try again to regain your focus.</p>
            <button 
              onClick={handleReset}
              className="bg-error text-white border-4 border-red-300 px-8 py-4 font-headline-md text-[8px] shadow-[8px_8px_0px_0px_#000] hover:translate-y-1 hover:shadow-none transition-all cursor-pointer"
            >
              RETRY BATTLE
            </button>
          </div>
        )}

      </div>
    </div>
  );
};
