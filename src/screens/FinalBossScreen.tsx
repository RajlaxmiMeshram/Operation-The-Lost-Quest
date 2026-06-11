"use client";

import React, { useEffect, useState } from 'react';
import { useGameStore } from '@/store/gameStore';
import { audioEngine } from '@/audio/audioEngine';
import { ShaderCanvas } from '@/components/ShaderCanvas';

const FINAL_BOSS_SHADER = `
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
      
      vec3 colorVoid = vec3(0.05, 0.02, 0.08);
      vec3 colorStorm = vec3(0.2, 0.05, 0.4);
      
      float n = noise(uv * 4.0 + u_time * 0.8);
      vec3 finalColor = mix(colorVoid, colorStorm, n * 0.4);
      
      float lightning = 0.0;
      for(int i = 0; i < 4; i++) {
          float t = u_time * 2.0 + float(i) * 13.0;
          float strike = step(0.97, fract(t * 0.15));
          float bolt = smoothstep(0.04, 0.0, abs(uv.x - noise(vec2(uv.y * 2.0, t)) * 0.8 - 0.1));
          lightning += bolt * strike;
      }
      finalColor += vec3(0.7, 0.4, 1.0) * lightning;
      
      float staticNoise = hash(uv + u_time * 5.0);
      if(staticNoise > 0.992) {
          finalColor += vec3(1.0, 0.2, 0.5) * 0.6;
      }
      
      float dist = length(centeredUv);
      float vortex = smoothstep(1.5, 0.0, dist);
      finalColor += vec3(0.3, 0.0, 0.5) * (1.0 - vortex) * 0.3;
      
      float pulse = sin(u_time * 6.0) * 0.5 + 0.5;
      finalColor += vec3(0.6, 0.0, 0.2) * pulse * 0.1 * step(0.5, uv.y);
      
      gl_FragColor = vec4(finalColor, 1.0);
  }
`;

export const FinalBossScreen: React.FC = () => {
  const setScreen = useGameStore((state) => state.setScreen);
  const mute = useGameStore((state) => state.settings.mute);
  const musicVolume = useGameStore((state) => state.settings.musicVolume);
  const sfxVolume = useGameStore((state) => state.settings.sfxVolume);

  // Health and game states
  const [bossHp, setBossHp] = useState(100); // starts at 100%
  const [playerHp, setPlayerHp] = useState(150);
  const [playerEnergy, setPlayerEnergy] = useState(100);

  const [phase, setPhase] = useState<1 | 2 | 3>(1);
  const [isPlayerTurn, setIsPlayerTurn] = useState(true);

  // Graphic alerts
  const [glitch, setGlitch] = useState(false);
  const [shake, setShake] = useState(false);

  const [showVictory, setShowVictory] = useState(false);
  const [showDefeat, setShowDefeat] = useState(false);

  const [narrator, setNarrator] = useState("The Boredom Monster loom! Combat started.");
  const [bossBubble, setBossBubble] = useState("YOU CANNOT COMPLETE THE MISSION!");

  useEffect(() => {
    audioEngine.updateVolume(mute, musicVolume, sfxVolume);
    audioEngine.playBgm('climax');
  }, [mute, musicVolume, sfxVolume]);

  const handlePlayerAttack = (name: string, damage: number, energyCost: number) => {
    if (!isPlayerTurn || bossHp <= 0 || playerHp <= 0) return;

    // Phase 3 block check
    if (phase === 3 && name !== 'HERO CANNON') {
      audioEngine.playDamage();
      setNarrator("ALL STANDARD WEAPONS ARE BLOCKED BY THE DARK ENERGY VORTEX!");
      return;
    }

    if (playerEnergy < energyCost) {
      audioEngine.playDamage();
      setNarrator(`NOT ENOUGH ENERGY FOR ${name}!`);
      return;
    }

    // Process player attack
    audioEngine.playHit();
    setIsPlayerTurn(false);
    setPlayerEnergy((e) => Math.max(0, e - energyCost));
    setShake(true);
    setTimeout(() => setShake(false), 200);

    const nextBossHp = Math.max(0, bossHp - damage);
    setBossHp(nextBossHp);
    setNarrator(`You used ${name}! Dealt ${damage}% damage to Boredom.`);

    if (nextBossHp <= 0) {
      setBossBubble('"IMPOSSIBLE!... HERO POWER... IS TOO STRONG..."');
      setTimeout(() => {
        audioEngine.playVictory();
        setShowVictory(true);
      }, 1000);
      return;
    }

    // Trigger Phase changes
    if (phase === 1 && nextBossHp <= 66) {
      setPhase(2);
      setGlitch(true);
      setTimeout(() => setGlitch(false), 800);
      setBossBubble('"ARGH! YOU WILL NOT PASS MY PHASE 2!"');
      addLogMessage("Boredom Monster enters Phase 2! Attacks intensified!");
    } else if (phase === 2 && nextBossHp <= 30) {
      setPhase(3);
      setGlitch(true);
      setTimeout(() => setGlitch(false), 1200);
      setBossBubble('"THE REALM GROWS DARKER... WITHOUT YOUR COURAGE."');
      addLogMessage("Boredom Monster enters Phase 3: DOUBT! Standard attacks disabled!");
    }

    // Trigger Boss Turn delay
    setTimeout(() => {
      handleBossTurn(nextBossHp);
    }, 1200);
  };

  const handleBossTurn = (currentBossHp: number) => {
    if (currentBossHp <= 0) return;

    audioEngine.playDamage();
    setGlitch(true);
    setTimeout(() => setGlitch(false), 150);

    let dmg = 20;
    let attackName = "Apathy Beam";

    if (phase === 2) {
      dmg = 35;
      attackName = "Instant Gratification Wave";
    } else if (phase === 3) {
      dmg = 15;
      attackName = "Existential Doubt Laser";
    }

    const nextPlayerHp = Math.max(0, playerHp - dmg);
    setPlayerHp(nextPlayerHp);
    setNarrator(`Boredom Monster uses ${attackName}! You take ${dmg} damage.`);

    if (nextPlayerHp <= 0) {
      setTimeout(() => {
        audioEngine.playGameOver();
        setShowDefeat(true);
      }, 1000);
      return;
    }

    setIsPlayerTurn(true);
    setPlayerEnergy((e) => Math.min(100, e + 25));
  };

  const addLogMessage = (msg: string) => {
    setNarrator(msg);
  };

  const handleReset = () => {
    audioEngine.playSelect();
    setBossHp(100);
    setPlayerHp(150);
    setPlayerEnergy(100);
    setPhase(1);
    setIsPlayerTurn(true);
    setNarrator("BATTLE RESTARTED! Defeat Boredom once and for all!");
    setBossBubble("YOU CANNOT COMPLETE THE MISSION!");
    setShowDefeat(false);
    setShowVictory(false);
  };

  return (
    <div className="relative w-full h-full min-h-screen flex items-center justify-center crt-overlay select-none text-on-surface">
      {/* Floating Back button */}
      <button 
        onClick={() => { audioEngine.playSelect(); setScreen('WorldMap'); }}
        className="btn-retro bg-surface-container text-on-surface border-4 border-black px-4 py-2 font-label-caps text-[8px] absolute top-4 left-6 z-30 flex items-center gap-1 cursor-pointer"
      >
        ⬅ MAP
      </button>
      <ShaderCanvas shaderCode={FINAL_BOSS_SHADER} className="absolute inset-0 w-full h-full -z-10" />

      {/* Glitch flickering frame */}
      <div className={`fixed inset-0 pointer-events-none z-20 transition-all ${
        glitch ? 'bg-purple-900/30 brightness-150 animate-flash' : 'bg-transparent'
      }`}></div>

      {/* Handheld Simulation screen */}
      <main className="relative z-10 w-full max-w-[430px] h-full md:max-h-[932px] bg-transparent flex flex-col justify-between py-6 overflow-hidden">
        
        {/* HUD Top */}
        <div className="w-full p-4 flex justify-between items-start">
          {/* Hero Stats */}
          <div className="flex flex-col gap-2">
            <div className="pixel-border bg-surface-container p-2 flex flex-col gap-1 w-40">
              <div className="flex justify-between items-center mb-1 text-[7px] font-label-caps">
                <span className="text-primary">HERO HP</span>
                <span>{playerHp}/150</span>
              </div>
              <div className="w-full h-3 bg-surface-container-highest flex gap-0.5 p-0.5 border border-black">
                {[...Array(4)].map((_, i) => (
                  <div 
                    key={i} 
                    className={`h-full flex-1 transition-all ${
                      i < Math.round((playerHp / 150) * 4) ? 'bg-error' : 'bg-surface-variant'
                    }`} 
                  />
                ))}
              </div>
            </div>
            <div className="pixel-border bg-surface-container p-2 flex flex-col gap-1 w-40">
              <div className="flex justify-between items-center mb-1 text-[7px] font-label-caps">
                <span className="text-secondary">HERO NRG</span>
                <span>{playerEnergy}%</span>
              </div>
              <div className="w-full h-2 bg-surface-container-highest p-0.5 border border-black">
                <div className="h-full bg-secondary-container transition-all" style={{ width: `${playerEnergy}%` }}></div>
              </div>
            </div>
          </div>

          {/* Boss Stats */}
          <div className="flex flex-col items-end gap-2 text-right">
            <div className="pixel-border bg-surface-container p-2 flex flex-col gap-1 w-44">
              <div className="flex justify-between items-center mb-1 text-[7px] font-label-caps">
                <span className="text-primary-container">BOREDOM</span>
                <span>{bossHp}%</span>
              </div>
              <div className="w-full h-4 bg-surface-container-highest p-0.5 border border-black">
                <div className="h-full bg-primary-container transition-all duration-300" style={{ width: `${bossHp}%` }}></div>
              </div>
            </div>
            <div className="bg-error text-on-error font-label-caps text-[7px] px-2 py-1 pixel-border shadow-none animate-pulse">
              {phase === 1 ? 'PHASE 1: APATHY' : phase === 2 ? 'PHASE 2: SPEEDRUN' : 'PHASE 3: DOUBT'}
            </div>
          </div>
        </div>

        {/* Boss Name */}
        <div className="w-full text-center mt-2">
          <h1 className="font-headline-md text-xs text-primary drop-shadow-[4px_4px_0_rgba(0,0,0,1)] uppercase">
            EVIL BOREDOM MONSTER
          </h1>
        </div>

        {/* Central visual area */}
        <div className={`flex-grow flex flex-col items-center justify-center p-6 ${shake ? 'animate-shake' : ''}`}>
          <div className="relative w-full aspect-square flex items-center justify-center">
            {/* Orbiting TV screens */}
            <div className="absolute w-full h-full animate-[spin_12s_linear_infinite] pointer-events-none">
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-10 h-10 bg-surface-variant border-2 border-primary animate-tv-pulse flex items-center justify-center">
                <span className="material-symbols-outlined text-primary text-sm">tv</span>
              </div>
              <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-12 h-10 bg-surface-variant border-2 border-primary animate-tv-pulse flex items-center justify-center">
                <span className="material-symbols-outlined text-primary text-sm">videogame_asset</span>
              </div>
            </div>

            {/* Boss Body */}
            <div className="relative z-10 w-56 h-56 flex flex-col items-center justify-center animate-float">
              <img 
                className="w-full h-full filter hue-rotate-[280deg] brightness-50 pixelated" 
                alt="Evil Boredom Climax Monster sprite"
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuDncI6IKDT_EgH66RePf4rsswT0F2VtEqH2lYGB6-8lnnQpFADiQvylu1QYgdtDA3iVtTAg7x-pNEJgFj6gA4K_C6zMYoFfC935vXS_CWs6nILEr53N_TnbO0Dd9G6Ikbb51VQ859hmRTLy34H4Cj6d1nxy43YIEmd_2CxagmXqc9uj1GbBpUidghtKbuATn_B4PnpfjAf71U4nnM_jb0xtR98aCm87Le0hK6WVFvDEJylZGiLu8K03GrEwUwhitb4RKRdHzSoLVoqL"
              />
              {/* Glowing pink eyes */}
              <div className="absolute top-1/3 w-full flex justify-around px-10">
                <div className="w-6 h-3 bg-primary animate-flash shadow-[0_0_8px_#ffb1c1]"></div>
                <div className="w-6 h-3 bg-primary animate-flash shadow-[0_0_8px_#ffb1c1]" style={{ animationDelay: '0.1s' }}></div>
              </div>
            </div>

            {/* Boss speech bubble */}
            <div className="absolute -top-12 right-0 max-w-[180px] pixel-border bg-on-surface text-surface p-3 font-body-sm text-[8px] leading-tight z-20">
              {bossBubble}
              <div className="absolute bottom-[-14px] left-4 border-l-[14px] border-l-transparent border-t-[14px] border-t-on-surface"></div>
            </div>
          </div>
        </div>

        {/* Action controls panel */}
        <div className="w-full bg-surface-container-high pixel-border border-t-4 border-primary p-4 pb-8 z-30">
          
          {/* Standard attacks */}
          <div className="grid grid-cols-3 gap-2 mb-4">
            <button 
              onClick={() => handlePlayerAttack('MAGIC LETTER', 15, 0)}
              disabled={phase === 3 || !isPlayerTurn}
              className={`pixel-border p-2 flex flex-col items-center gap-1 transition-transform ${
                phase === 3 
                  ? 'disabled-button bg-neutral-900 opacity-50 cursor-not-allowed' 
                  : 'bg-tertiary active:translate-y-0.5 hover:bg-surface-variant'
              }`}
            >
              <span className="material-symbols-outlined text-sm">mail</span>
              <span className="font-label-caps text-[6px]">MAGIC LETTER</span>
            </button>

            <button 
              onClick={() => handlePlayerAttack('FLOWERS', 20, 10)}
              disabled={phase === 3 || !isPlayerTurn}
              className={`pixel-border p-2 flex flex-col items-center gap-1 transition-transform ${
                phase === 3 
                  ? 'disabled-button bg-neutral-900 opacity-50 cursor-not-allowed' 
                  : 'bg-tertiary active:translate-y-0.5 hover:bg-surface-variant'
              }`}
            >
              <span className="material-symbols-outlined text-sm">local_florist</span>
              <span className="font-label-caps text-[6px]">FLOWERS</span>
            </button>

            <button 
              onClick={() => handlePlayerAttack('CHOCO BOMB', 25, 20)}
              disabled={phase === 3 || !isPlayerTurn}
              className={`pixel-border p-2 flex flex-col items-center gap-1 transition-transform ${
                phase === 3 
                  ? 'disabled-button bg-neutral-900 opacity-50 cursor-not-allowed' 
                  : 'bg-tertiary active:translate-y-0.5 hover:bg-surface-variant'
              }`}
            >
              <span className="material-symbols-outlined text-sm">bakery_dining</span>
              <span className="font-label-caps text-[6px]">CHOCO BOMB</span>
            </button>
          </div>

          {/* Hug Cannon ultimate button */}
          <div className="flex flex-col items-center gap-4">
            <button 
              onClick={() => handlePlayerAttack('HERO CANNON', phase === 3 ? 6 : 40, phase === 3 ? 0 : 35)}
              disabled={!isPlayerTurn}
              className="w-full pixel-border-inset bg-primary-container text-on-primary py-3 flex items-center justify-center gap-3 active:translate-y-0.5 transition-transform group hug-pulse animate-pulse cursor-pointer border-4 border-primary"
            >
              <span className="material-symbols-outlined text-xl group-active:scale-90">favorite</span>
              <span className="font-headline-md text-[10px] md:text-xs">HERO CANNON</span>
              <span className="material-symbols-outlined text-xl group-active:scale-90">favorite</span>
            </button>

            {/* Narrator Text banner */}
            <div className="w-full p-2 bg-tertiary border-2 border-primary-fixed-dim text-center min-h-[50px] flex items-center justify-center">
              <p className="font-body-lg text-primary text-[8px] leading-relaxed">
                {narrator}
              </p>
            </div>
          </div>
        </div>

      </main>

      {/* Victory Screen */}
      {showVictory && (
        <div className="absolute inset-0 z-50 bg-surface/95 flex flex-col items-center justify-center p-8 text-center">
          <h1 className="font-headline-lg text-lg text-primary mb-4 animate-pulse">VICTORY!</h1>
          <p className="text-[8px] mb-8 leading-loose max-w-sm">
            Courage conquers all! The Boredom Monster dissolved, the ally is freed. Proceeding to cutscene...
          </p>
          <button 
            onClick={() => setScreen('FinalCutscene')}
            className="bg-primary-container text-on-primary-container border-4 border-primary px-8 py-4 font-headline-md text-[8px] shadow-[8px_8px_0px_0px_#000] hover:translate-y-1 hover:shadow-none transition-all cursor-pointer"
          >
            WATCH FINALE
          </button>
        </div>
      )}

      {/* Defeat Screen */}
      {showDefeat && (
        <div className="absolute inset-0 z-50 bg-black/95 flex flex-col items-center justify-center p-8 text-center">
          <h1 className="font-headline-lg text-lg text-error mb-4 animate-flash">DEFEAT</h1>
          <p className="text-[8px] mb-8 leading-loose max-w-sm">
            Boredom and Doubt drained your affection completely! Try again.
          </p>
          <button 
            onClick={handleReset}
            className="bg-error text-white border-4 border-red-300 px-8 py-4 font-headline-md text-[8px] shadow-[8px_8px_0px_0px_#000] hover:translate-y-1 hover:shadow-none transition-all cursor-pointer"
          >
            RETRY CLIMAX
          </button>
        </div>
      )}
    </div>
  );
};
