"use client";

import React, { useEffect, useState } from 'react';
import { useGameStore } from '@/store/gameStore';
import { audioEngine } from '@/audio/audioEngine';
import { ShaderCanvas } from '@/components/ShaderCanvas';

const BOSS2_SHADER = `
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
      
      vec3 color1 = vec3(0.09, 0.07, 0.03);
      vec3 color2 = vec3(0.2, 0.05, 0.1);
      
      float n = noise(uv * 4.0 + u_time * 0.5);
      vec3 finalColor = mix(color1, color2, n * 0.5);
      
      float lightning = 0.0;
      for(int i = 0; i < 3; i++) {
          float t = u_time * 1.5 + float(i) * 21.0;
          float strike = step(0.98, fract(t * 0.2));
          float bolt = smoothstep(0.02, 0.0, abs(uv.x - noise(vec2(uv.y * 5.0, t)) * 0.8 - 0.1));
          lightning += bolt * strike;
      }
      
      float staticNoise = hash(uv + u_time);
      if(staticNoise > 0.99) {
          finalColor += vec3(0.0, 0.8, 1.0) * 0.5;
      }
      
      float pulse = sin(u_time * 4.0) * 0.5 + 0.5;
      vec3 redAlert = vec3(0.5, 0.0, 0.0) * pulse * 0.2;
      
      finalColor += redAlert;
      finalColor += vec3(1.0, 0.9, 1.0) * lightning;
      
      gl_FragColor = vec4(finalColor, 1.0);
  }
`;

export const Boss2Screen: React.FC = () => {
  const defeatBoss = useGameStore((state) => state.defeatBoss);
  const setScreen = useGameStore((state) => state.setScreen);
  const mute = useGameStore((state) => state.settings.mute);
  const musicVolume = useGameStore((state) => state.settings.musicVolume);
  const sfxVolume = useGameStore((state) => state.settings.sfxVolume);

  // States
  const [batteryPercent, setBatteryPercent] = useState(15);
  const [dragonHp, setDragonHp] = useState(100); // starts at 100%
  const [playerHp, setPlayerHp] = useState(150);
  
  const [powerRestored, setPowerRestored] = useState(false);
  const [showVictory, setShowVictory] = useState(false);
  const [showDefeat, setShowDefeat] = useState(false);

  const [logs, setLogs] = useState<string[]>([
    "LOW BATTERY DRAGON HAS APPEARED!",
    "WARNING: SYSTEM POWER AT 15% - ATTACKS DISABLE!",
    "Find the correct charger connection to restore power."
  ]);

  const [shake, setShake] = useState(false);
  const [flash, setFlash] = useState(false);

  useEffect(() => {
    audioEngine.updateVolume(mute, musicVolume, sfxVolume);
    audioEngine.playBgm('boss');
  }, [mute, musicVolume, sfxVolume]);

  const addLog = (msg: string) => {
    setLogs((prev) => [msg, ...prev]);
  };

  const selectCharger = (chargerName: string) => {
    if (powerRestored || showVictory || showDefeat) return;

    if (chargerName === 'USB-C') {
      audioEngine.playSelect();
      setFlash(true);
      setTimeout(() => setFlash(false), 200);
      setBatteryPercent(100);
      setPowerRestored(true);
      addLog("SUCCESS: USB-C CABLE PLUGGED IN!");
      addLog("SYSTEM POWER AT 100%! WEAPONS ONLINE.");
    } else {
      audioEngine.playDamage();
      setPlayerHp((hp) => {
        const next = Math.max(0, hp - 30);
        if (next <= 0) {
          audioEngine.playGameOver();
          setShowDefeat(true);
        }
        return next;
      });
      setShake(true);
      setTimeout(() => setShake(false), 200);
      addLog(`ERROR: ${chargerName} IS INCOMPATIBLE! Shock damaged you for 30 HP.`);
    }
  };

  const handleAttack = (type: string, damage: number) => {
    if (!powerRestored || dragonHp <= 0 || playerHp <= 0) return;

    audioEngine.playHit();
    setDragonHp((hp) => {
      const next = Math.max(0, hp - damage);
      if (next <= 0) {
        setTimeout(() => {
          audioEngine.playVictory();
          setShowVictory(true);
        }, 1000);
      }
      return next;
    });

    addLog(`You used ${type}! Dealt ${damage} damage to the Low Battery Dragon.`);
  };

  const handleReset = () => {
    audioEngine.playSelect();
    setBatteryPercent(15);
    setDragonHp(100);
    setPlayerHp(150);
    setPowerRestored(false);
    setLogs([
      "BATTLE RESTARTED! Avoid power drain!",
      "WARNING: SYSTEM POWER AT 15%!",
      "Find a USB-C charger to reboot weapons."
    ]);
    setShowDefeat(false);
    setShowVictory(false);
  };

  return (
    <div className="relative w-full h-full min-h-screen font-body-lg text-on-surface select-none overflow-hidden">
      {/* Background GLSL electric shader */}
      <ShaderCanvas shaderCode={BOSS2_SHADER} className="absolute inset-0 w-full h-full -z-10" />
      <div className="crt-overlay fixed inset-0 z-10 pointer-events-none"></div>

      {/* Emergency red flash pulse overlay */}
      <div className={`fixed inset-0 pointer-events-none z-20 transition-colors duration-100 ${
        flash ? 'bg-white/40' : batteryPercent === 15 ? 'bg-red-900/10 animate-pulse' : 'bg-transparent'
      }`}></div>

      {/* Top AppBar */}
      <header className="fixed top-0 left-0 w-full z-40 flex justify-between items-center px-margin h-16 bg-surface border-b-4 border-secondary-container shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => { audioEngine.playSelect(); setScreen('WorldMap'); }}
            className="btn-retro bg-surface-container text-on-surface border-2 border-black px-3 py-1.5 font-label-caps text-[8px] cursor-pointer"
          >
            ⬅ MAP
          </button>
          <div className="w-10 h-10 bg-primary-container border-2 border-black flex items-center justify-center">
            <span className="material-symbols-outlined text-on-primary-container text-sm">person</span>
          </div>
          <h1 className="font-label-caps text-label-caps text-primary text-[8px]">HERO STATUS</h1>
        </div>
        <div className="text-center">
          <h2 className="font-headline-md text-[10px] md:text-[12px] text-secondary-container animate-pulse">BOSS ENCOUNTER</h2>
          <p className="font-label-caps text-[6px] text-primary-fixed-dim">LVL 18 DRAGON</p>
        </div>
        <div className="flex items-center gap-4">
          <span className="material-symbols-outlined text-primary text-2xl">swords</span>
        </div>
      </header>

      {/* Main Arena */}
      <main className={`relative z-20 mt-16 mb-20 h-[calc(100vh-144px)] flex gap-4 p-4 transition-transform ${shake ? 'animate-shake' : ''}`}>
        {/* Sidebar Left: Hero stats */}
        <aside className="w-64 flex flex-col gap-4">
          <section className="bg-surface-container-high p-4 pixel-border border-4 border-primary-container">
            <h3 className="font-label-caps text-[8px] text-primary mb-4">HERO STATS</h3>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between font-label-caps text-[6px] mb-1">
                  <span>HP</span>
                  <span>{playerHp}/150</span>
                </div>
                <div className="h-4 bg-black p-0.5 border border-outline">
                  <div className="h-full bg-error transition-all" style={{ width: `${(playerHp / 150) * 100}%` }}></div>
                </div>
              </div>
              <div>
                <div className="flex justify-between font-label-caps text-[6px] mb-1">
                  <span>MP</span>
                  <span>24/80</span>
                </div>
                <div className="h-4 bg-black p-0.5 border border-outline">
                  <div className="h-full bg-tertiary" style={{ width: '30%' }}></div>
                </div>
              </div>
            </div>
          </section>

          <section className="flex-grow bg-surface-container-high p-4 pixel-border border-4 border-secondary-container overflow-hidden">
            <h3 className="font-label-caps text-[8px] text-secondary-container mb-4">LOG</h3>
            <div className="space-y-2 font-body-sm text-[7px] text-on-surface-variant leading-relaxed h-32 overflow-y-auto">
              {logs.map((log, i) => (
                <p key={i} className={log.startsWith('SUCCESS') ? 'text-accent' : log.startsWith('ERROR') ? 'text-error' : ''}>
                  &gt; {log}
                </p>
              ))}
            </div>
          </section>
        </aside>

        {/* Center Arena: Dragon Visuals */}
        <div className="flex-grow relative flex flex-col items-center justify-center select-none">
          {/* Battery Status Hud */}
          <div className="absolute top-4 w-64 bg-surface-container-lowest pixel-border border-4 border-secondary p-2 z-30">
            <div className="flex items-center justify-between mb-2">
              <span className={`material-symbols-outlined text-sm ${batteryPercent === 15 ? 'text-secondary animate-pulse' : 'text-accent'}`}>
                {batteryPercent === 15 ? 'battery_alert' : 'battery_charging_full'}
              </span>
              <span className="font-label-caps text-[8px] text-secondary">BATTERY: {batteryPercent}%</span>
            </div>
            <div className="h-4 bg-black p-1 flex">
              {[...Array(10)].map((_, i) => (
                <div 
                  key={i}
                  className={`h-full flex-grow mr-0.5 last:mr-0 transition-colors ${
                    i < Math.round(batteryPercent / 10) 
                      ? (batteryPercent === 15 ? 'bg-secondary' : 'bg-accent') 
                      : 'bg-surface-variant'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Dragon body floating */}
          <div className="animate-breathe relative mt-8">
            <div className="w-[320px] h-[320px] relative flex items-center justify-center">
              <img 
                alt="Low Battery Dragon metallic sprite" 
                className="w-full h-full object-contain filter drop-shadow-[0_10px_0_rgba(0,0,0,1)] pixelated"
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuANUIloqFdhB9NFDBxtkaWWSvtHHELTVBtUe7UoGKE98MYd3yzwzJTj4E-Dm-6AFZDIUBkd7B3Nj6BNJTs-uAZfN6tjQV7QZCQixjiiZrUsPSMk0CjSsgNqhj2OwsU_0JVClDE7vMV301PMN0neO9Sei95Amn7tyoiWeJD_hvnAd2OAa1ulTv3QYzafNq6XP0J6TOLpEB_7UkkHzCtteYbFk1x2-gIrkgojyIqg6RKRWNDaNsyBa2zRfWpHZ1VfeDzdAk_rCsg4x19y"
              />
              {/* Dialogue bubble */}
              <div className="absolute -top-4 -right-16 bg-white p-3 pixel-border border-4 border-black max-w-[160px] z-20">
                <p className="font-body-sm text-black text-[7px] uppercase leading-tight">
                  {powerRestored ? "SYSTEM REBOOT! ATTACK INCOMING!" : "YOUR PHONE DIES IN 60 SECONDS!"}
                </p>
                <div className="absolute -bottom-4 left-4 w-3 h-3 bg-white border-r-4 border-b-4 border-black rotate-45"></div>
              </div>
            </div>
          </div>
        </div>

        {/* Sidebar Right: Enemy Info */}
        <aside className="w-64 flex flex-col gap-4">
          <section className="bg-surface-container-high p-4 pixel-border border-4 border-tertiary">
            <h3 className="font-label-caps text-[8px] text-tertiary mb-4">MISSION</h3>
            <p className="font-body-sm text-[7px] text-on-surface mb-4">RESTORE POWER TO REACTIVATE WEAPONS.</p>
            <div className="flex items-center gap-2 mb-2">
              <div className={`w-3 h-3 border-2 ${powerRestored ? 'bg-accent border-accent' : 'bg-primary-container border-primary'}`}></div>
              <span className="font-body-sm text-[7px] text-on-surface-variant">Find a Cable</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 border-2 border-primary"></div>
              <span className="font-body-sm text-[7px] opacity-50">Slay the Dragon</span>
            </div>
          </section>

          <section className="flex-grow bg-surface-container-high p-4 pixel-border border-4 border-primary shadow-[4px_4px_0_0_#000]">
            <h3 className="font-label-caps text-[8px] text-primary mb-4">ENEMY DATA</h3>
            <div className="font-body-sm text-[7px] space-y-2">
              <p className="text-primary-fixed-dim font-bold">NAME: LB_DRAGON_V2</p>
              <p className="text-on-surface-variant">TYPE: CYBER/DARK</p>
              <p className="text-on-surface-variant">DRAGON HP: {dragonHp}%</p>
              <p className="text-error font-bold mt-4 leading-normal">RESISTANT TO PHYSICAL ATTACKS IN LOW POWER MODE</p>
            </div>
          </section>
        </aside>
      </main>

      {/* Bottom Panel Actions */}
      <section className="fixed bottom-20 left-4 right-4 h-24 bg-surface-container-lowest pixel-border border-4 border-primary-container z-30 flex overflow-hidden">
        {/* Physical attack buttons (Locked before USB-C) */}
        <div className="w-1/3 p-2 border-r-4 border-surface-variant bg-surface-dim flex flex-col items-center justify-center select-none">
          {!powerRestored && <p className="font-label-caps text-[6px] text-error mb-2 animate-pulse">FIND A CHARGER FIRST</p>}
          <div className="grid grid-cols-2 gap-2 w-full">
            <button 
              onClick={() => handleAttack('SLASH', 30)}
              disabled={!powerRestored}
              className={`font-label-caps text-[7px] p-2 pixel-border transition-all ${
                powerRestored 
                  ? 'bg-secondary-container text-white cursor-pointer hover:translate-y-0.5' 
                  : 'bg-surface-variant text-on-surface-variant opacity-40 cursor-not-allowed'
              }`}
            >
              SLASH
            </button>
            <button 
              onClick={() => handleAttack('MAGIC', 40)}
              disabled={!powerRestored}
              className={`font-label-caps text-[7px] p-2 pixel-border transition-all ${
                powerRestored 
                  ? 'bg-secondary-container text-white cursor-pointer hover:translate-y-0.5' 
                  : 'bg-surface-variant text-on-surface-variant opacity-40 cursor-not-allowed'
              }`}
            >
              MAGIC
            </button>
          </div>
        </div>

        {/* Charger Selection Grid */}
        <div className="flex-grow grid grid-cols-4 gap-4 p-3 items-center">
          {[
            { name: 'USB-C', icon: 'wifi_tethering' },
            { name: 'LIGHTNING', icon: 'bolt' },
            { name: 'WIRELESS', icon: 'charging_station' },
            { name: 'POWER BANK', icon: 'battery_charging_full' }
          ].map((item) => (
            <button
              key={item.name}
              onClick={() => selectCharger(item.name)}
              disabled={powerRestored}
              className={`group flex flex-col items-center gap-1 p-1 pixel-border transition-all ${
                powerRestored && item.name === 'USB-C'
                  ? 'bg-accent text-black border-accent'
                  : 'bg-surface-container-high text-primary hover:bg-surface-variant shadow-[4px_4px_0_0_#000] active:translate-y-0.5'
              }`}
            >
              <span className="material-symbols-outlined text-xl">{item.icon}</span>
              <span className="font-label-caps text-[6px]">{item.name}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Victory Screen */}
      {showVictory && (
        <div className="absolute inset-0 z-50 bg-surface/95 flex flex-col items-center justify-center p-8 text-center">
          <h1 className="font-headline-lg text-lg text-primary mb-4 animate-pulse">VICTORY!</h1>
          <p className="text-[8px] mb-8 leading-loose max-w-md">The Low Battery Dragon has been successfully recharged and tamed! The Heart Key has been secured.</p>
          <button 
            onClick={() => defeatBoss('Boss2')}
            className="bg-primary-container text-on-primary-container border-4 border-primary px-8 py-4 font-headline-md text-[8px] shadow-[8px_8px_0px_0px_#000] hover:translate-y-1 hover:shadow-none transition-all cursor-pointer"
          >
            CONTINUE TO CASTLE HUB
          </button>
        </div>
      )}

      {/* Defeat Screen */}
      {showDefeat && (
        <div className="absolute inset-0 z-50 bg-black/95 flex flex-col items-center justify-center p-8 text-center">
          <h1 className="font-headline-lg text-lg text-error mb-4 animate-flash">GAME OVER</h1>
          <p className="text-[8px] mb-8 leading-loose max-w-md">System short-circuited! You ran out of power and took fatal damage.</p>
          <button 
            onClick={handleReset}
            className="bg-error text-white border-4 border-red-300 px-8 py-4 font-headline-md text-[8px] shadow-[8px_8px_0px_0px_#000] hover:translate-y-1 hover:shadow-none transition-all cursor-pointer"
          >
            RETRY BATTLE
          </button>
        </div>
      )}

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
