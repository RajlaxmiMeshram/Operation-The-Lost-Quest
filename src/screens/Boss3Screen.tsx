"use client";

import React, { useEffect, useState, useRef } from 'react';
import { useGameStore } from '@/store/gameStore';
import { audioEngine } from '@/audio/audioEngine';
import { ShaderCanvas } from '@/components/ShaderCanvas';

const BOSS3_SHADER = `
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
      
      vec3 colorLow = vec3(0.09, 0.07, 0.03);
      vec3 colorMid = vec3(0.25, 0.15, 0.05);
      vec3 colorSteam = vec3(0.4, 0.35, 0.3);
      
      float n = noise(uv * 3.0 + vec2(0.0, -u_time * 0.4));
      n += noise(uv * 6.0 + vec2(u_time * 0.1, -u_time * 0.2)) * 0.5;
      
      vec3 finalColor = mix(colorLow, colorMid, uv.y);
      finalColor = mix(finalColor, colorSteam, n * 0.3);
      
      float aroma = 0.0;
      for(int i = 0; i < 5; i++) {
          vec2 pos = vec2(hash(vec2(float(i), 1.0)), hash(vec2(float(i), 2.0)));
          pos.y = fract(pos.y + u_time * 0.1);
          float d = length(uv - pos);
          aroma += smoothstep(0.05, 0.0, d) * 0.2;
      }
      finalColor += vec3(1.0, 0.8, 0.4) * aroma;
      
      float fireGlow = smoothstep(0.4, 0.0, uv.y) * (sin(u_time * 2.0) * 0.1 + 0.2);
      finalColor += vec3(0.8, 0.3, 0.1) * fireGlow;
      
      gl_FragColor = vec4(finalColor, 1.0);
  }
`;

export const Boss3Screen: React.FC = () => {
  const defeatBoss = useGameStore((state) => state.defeatBoss);
  const setScreen = useGameStore((state) => state.setScreen);
  const mute = useGameStore((state) => state.settings.mute);
  const musicVolume = useGameStore((state) => state.settings.musicVolume);
  const sfxVolume = useGameStore((state) => state.settings.sfxVolume);

  // States
  const [beastHunger, setBeastHunger] = useState(100); // starts at 100% full
  const [playerHp, setPlayerHp] = useState(150);
  const [playerEnergy, setPlayerEnergy] = useState(100);

  const [requestedFood, setRequestedFood] = useState('PIZZA');
  const [beastBubble, setBeastBubble] = useState('I WANT PIZZA!');

  const [showVictory, setShowVictory] = useState(false);
  const [showDefeat, setShowDefeat] = useState(false);

  const [logs, setLogs] = useState<string[]>([
    "THE HUNGRY BEAST IS BLOCKING THE EXIT!",
    "FEED THE BEAST OR TAKE FATAL DAMAGE!",
    "Currently requesting: PIZZA"
  ]);

  const [beastBounce, setBeastBounce] = useState(false);
  const [shake, setShake] = useState(false);

  const foodsList = ['PIZZA', 'BURGER', 'FRIES', 'HOT DOG', 'ICE CREAM', 'DONUT', 'SODA'];
  const foodImages = {
    'PIZZA': 'https://lh3.googleusercontent.com/aida-public/AB6AXuAa3z8Jtk-qB_QmZklkywztLyhVAMBbujJ6UFOH6cCqbjwF8XAsXfej20JYKyLOZvn1C54TX0ArH-afk9wmr4wOlq33sYoNm-AHQHsI3rjgmueJj0QEe40LzC673P2HgwEKITt_PcTxBy6QCrUaXbT0xptrtCZxQfRbhQf1CY6LjmYd-pCiK8kDwPuydYRo8iZHoCxgEdmx3BvYScEKo296P_2PuAW01D8sOXX7f-4vxQDuC2bgOFP2ZO5My5m-Gjhj71jF7Id-fKZt',
    'BURGER': 'https://lh3.googleusercontent.com/aida-public/AB6AXuBOP8Y7WPyq0ZJi7k6PasVumW-8KQm05v075SfXpZ5P8J4G90ObaQ3zSLikM2KfgkqWETxTEg3wiIOBqm8yAbKsiwEBWKAXSffElI5cdZeHfAk8C0w7cK8hag4FuebI_pUNBY0ZcRUJQ5Q61klQvJ8lUJx-PWPVaHPPyePIy_xc2jkERT9anxwAoQxctjLk9N3sP4_RfEoCVpCzeq6B7LPWv2r_0SmY0jzoSrFnmOjTTyY8hkfBRSLy686ABA_3YXHfO20ilj0TdyFb',
    'FRIES': 'https://lh3.googleusercontent.com/aida-public/AB6AXuDAd30zZTcRV0XlpmYGoRtFh5WnIYcrRdlrmLeqOGUBPuwjsCbI9cFopI7FU5dDe3TtWWH_VNfPvDHEV2ffLkuP8_3ftvWZE7ML3RB8aW87uHP-ERbT1nEzNaRNit1XPlj_b65sQToRCy5lsZ1PRUouaLlIXxeuuLHg6IWMPbmiYkC6j9HIecJmRpHn4jbUYS4StxTlkgM0CIFFUbWB7GKLNdNf7un6oagoG3X3Dpc2DGQGUMp80q_is3qkROLPHlGMJVoixJqW_63E',
    'HOT DOG': 'https://lh3.googleusercontent.com/aida-public/AB6AXuDYmBmOyAs-ZvRrkNWhVsorfjAgPUSVYqjFe-pYtvc-xlAtY5GpfZu5xaSq2z3TZ8GNY5nWZAYUSg3JpxvE29I4031bInlBfeauLkGc085Q4QTPQH1Tihfj9_ZzrwMnHVr0OQybM5Q4ZJ8HqlMo-pmx1jHSmCx7Yv9lFEu1TfgWVn99SImJyG8qmrpt2FPXK9moD47Pb-wXrpmDK2fmVuF0H7SNlFPrBNx_K4nQuaSlKaIDXLNVpVMVIERswq_GexxQhQOMwKoyjPJe',
    'ICE CREAM': 'https://lh3.googleusercontent.com/aida-public/AB6AXuAtIWzwHg2Rsiyyhbs3drexgggXULFJTmPs9_dQH7v4HhIKfKCBTfvLihLlJNR1Fi-ZHRfDM5fP0VitBMA_3iF9WF2fN5w5FygONRxG8ZZhLcVm0txKINjf6znQH1vcrLbadwwBcgvoZ3Di6IoQdD_CzzIBSysIs6XAbVBL-fYccohBHEJDVmBmPKhBXzTgv1D0AIZtEOIB0FSXZRFT_H8OxeJQq3b4SOCjSoWWlOYsOHYKBcLLe0PATCea__NTwNLG29j0UzU8yntu',
    'DONUT': 'https://lh3.googleusercontent.com/aida-public/AB6AXuBgF2f4g0dKpzkdBoVI0DaJCVFW62BTBs4XVbdDLt-y7DcXly_r3wK0Hb9sF8fwt5bFqmkxGf5vSx73ZxOU7Ay3ZQGIQfxBiy-BViL36Wdytmhf_C3f3zc5XYDxqpFruyRrs7NNxiCSuZq2LuU5BJl5r9694sNYmEnWKkSTTRFlKynapKeH-x7y2gc0OPep1OS8ntH-PVc3B91iuCVVr8lT-o-8XcF0HRub7MISb5jt4b0PNqEpMNvjzPs2NTg574Ak5clbY_clS5aK',
    'SODA': 'https://lh3.googleusercontent.com/aida-public/AB6AXuB8_YygHYX-qMRWJ-yQqc_9CB9gS0r_jIXLnor6g4nJT_3WRBU0Xx8_GfVxXVHCXWci9rCUyfhOD6AmGw5XbCFzKxiySzhdl3PkMX9KGx73ueewSlqFiwSf1AEvPiXDgfZ95h0-_qxXUWxmcI6BAGkyFgPgpM1tLiIESyWXfVJMRbpcO5RJSftV_6zmANq6Ea3idZb1ROn5LAaEV0w5QbjeRPanBG6Bwx2R2ObSyf5LomgUyl4tkzII7_H95-pqDCc4J1AdlTgxNwvV'
  };

  useEffect(() => {
    audioEngine.updateVolume(mute, musicVolume, sfxVolume);
    audioEngine.playBgm('boss');
  }, [mute, musicVolume, sfxVolume]);

  const addLog = (msg: string) => {
    setLogs((prev) => [msg, ...prev]);
  };

  const deliverFood = (food: string) => {
    if (beastHunger <= 0 || playerHp <= 0) return;

    if (food === requestedFood) {
      audioEngine.playPickup();
      setBeastBounce(true);
      setTimeout(() => setBeastBounce(false), 500);

      const nextHunger = Math.max(0, beastHunger - 20);
      setBeastHunger(nextHunger);
      addLog(`SUCCESS: You delivered ${food}! The beast eats happily.`);

      if (nextHunger <= 0) {
        setBeastBubble('"BURP! I AM FULL!"');
        setTimeout(() => {
          audioEngine.playVictory();
          setShowVictory(true);
        }, 1000);
        return;
      }

      // Choose next food
      const remainingFoods = foodsList.filter(f => f !== food);
      const nextFood = remainingFoods[Math.floor(Math.random() * remainingFoods.length)];
      
      setBeastBubble('"BURP! MORE!"');
      setRequestedFood(nextFood);
      
      setTimeout(() => {
        setBeastBubble(`"I WANT ${nextFood}!"`);
        addLog(`Currently requesting: ${nextFood}`);
      }, 1500);

    } else {
      audioEngine.playDamage();
      setShake(true);
      setTimeout(() => setShake(false), 200);

      setPlayerHp((hp) => {
        const next = Math.max(0, hp - 30);
        if (next <= 0) {
          audioEngine.playGameOver();
          setShowDefeat(true);
        }
        return next;
      });

      addLog(`ERROR: You delivered ${food}! The beast hates it and bites you for 30 HP.`);
      setBeastBubble('"NO! HATE THAT!"');
      setTimeout(() => {
        setBeastBubble(`"I WANT ${requestedFood}!"`);
      }, 1500);
    }
  };

  const handleReset = () => {
    audioEngine.playSelect();
    setBeastHunger(100);
    setPlayerHp(150);
    setRequestedFood('PIZZA');
    setBeastBubble('I WANT PIZZA!');
    setLogs([
      "BATTLE RESTARTED! Feed the beast!",
      "Currently requesting: PIZZA"
    ]);
    setShowDefeat(false);
    setShowVictory(false);
  };

  return (
    <div className="relative w-full h-full min-h-screen bg-background text-on-background font-body-lg overflow-hidden">
      {/* Background GLSL steam shader */}
      <ShaderCanvas shaderCode={BOSS3_SHADER} className="absolute inset-0 w-full h-full -z-10" />
      <div className="crt-overlay fixed inset-0 z-10 pointer-events-none"></div>

      {/* Top AppBar */}
      <header className="fixed top-0 w-full z-40 flex justify-between items-center px-4 h-16 bg-surface border-b-4 border-primary shadow-[0_4px_0_0_#000000]">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => { audioEngine.playBlip(); setScreen('WorldMap'); }}
            className="btn-retro bg-surface-container text-on-surface border-2 border-black px-3 py-1.5 font-label-caps text-[8px] cursor-pointer"
          >
            ⬅ MAP
          </button>
          <div className="font-headline-lg text-sm md:text-[24px] text-primary pixel-text-shadow">BOSS RUSH</div>
        </div>
        <div className="flex gap-4">
          <button onClick={() => audioEngine.playBlip()} className="material-symbols-outlined text-primary">volume_up</button>
          <button onClick={() => audioEngine.playBlip()} className="material-symbols-outlined text-primary">settings</button>
        </div>
      </header>

      {/* Main Container */}
      <main className="relative h-screen flex flex-col pt-16 pb-24 max-w-7xl mx-auto px-6">
        {/* Top HUD */}
        <div className="grid grid-cols-4 gap-4 mt-6 select-none">
          {/* Hero HP */}
          <div className="col-span-1 p-3 bg-tertiary-container/20 border-4 border-primary shadow-[4px_4px_0_0_#000]">
            <div className="flex justify-between items-center mb-1 text-[7px] font-label-caps">
              <span className="text-on-surface">HERO HP</span>
              <span>LVL 25</span>
            </div>
            <div className="h-4 w-full border-2 border-black bg-surface-container-highest p-0.5 flex">
              <div className="h-full bg-secondary-container transition-all" style={{ width: `${(playerHp / 150) * 100}%` }}></div>
            </div>
            <div className="mt-1 text-right text-[6px] font-label-caps text-primary">{playerHp}/150</div>
          </div>

          {/* Energy */}
          <div className="col-span-1 p-3 bg-tertiary-container/20 border-4 border-primary shadow-[4px_4px_0_0_#000]">
            <span className="text-[7px] font-label-caps text-on-surface block mb-1">ENERGY</span>
            <div className="h-4 w-full border-2 border-black bg-surface-container-highest p-0.5">
              <div className="h-full bg-tertiary w-full"></div>
            </div>
            <div className="mt-1 text-right text-[6px] font-label-caps text-tertiary">100%</div>
          </div>

          {/* Beast Hunger */}
          <div className="col-span-2 p-3 bg-surface-container border-4 border-on-secondary-fixed-variant shadow-[4px_4px_0_0_#000]">
            <div className="flex justify-between items-center mb-1 text-[7px] font-label-caps">
              <span className="text-secondary">BEAST HUNGER</span>
              <span className="text-secondary">{beastHunger === 0 ? 'FULL' : 'HUNGRY'}</span>
            </div>
            <div className="h-4 w-full border-2 border-black bg-surface-container-highest p-0.5 relative overflow-hidden">
              <div 
                className="h-full bg-primary-container animate-pulse transition-all duration-300" 
                style={{ width: `${beastHunger}%` }}
              ></div>
            </div>
          </div>
        </div>

        {/* Central Battle Arena */}
        <div className={`flex-grow flex items-center justify-center relative transition-transform ${shake ? 'animate-shake' : ''}`}>
          {/* Battle Log Sidebar */}
          <div className="absolute left-0 w-64 p-4 bg-tertiary border-4 border-on-tertiary shadow-[4px_4px_0_0_#000] text-on-tertiary z-10 select-none">
            <div className="text-[8px] font-label-caps border-b-2 border-on-tertiary/20 pb-2 mb-2">BATTLE LOG</div>
            <div className="space-y-3 text-[7px] leading-relaxed max-h-32 overflow-y-auto">
              {logs.map((log, i) => (
                <p key={i} className={log.startsWith('SUCCESS') ? 'text-accent' : log.startsWith('ERROR') ? 'text-error' : ''}>
                  &gt; {log}
                </p>
              ))}
            </div>
          </div>

          {/* Hungry Beast sprite */}
          <div className="relative flex flex-col items-center">
            {/* Speech Bubble */}
            <div className="absolute -top-20 bg-on-surface text-surface p-3 border-4 border-black shadow-[4px_4px_0_0_#000] z-20 min-w-[140px] text-center">
              <div className="text-[9px] font-headline-md text-black">{beastBubble}</div>
              <div className="absolute -bottom-3.5 left-1/2 -translate-x-1/2 w-3 h-3 bg-on-surface border-r-4 border-b-4 border-black rotate-45"></div>
            </div>

            <div className={`relative w-64 h-64 flex items-center justify-center ${beastBounce ? 'animate-bounce' : 'animate-float'}`}>
              <div className="absolute inset-0 bg-primary/15 blur-2xl rounded-full"></div>
              <img 
                className="w-48 h-48 object-contain pixelated z-10" 
                alt="Drooling Hungry Beast sprite"
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuDfVpfebC_xZdSCF1WsWx_cccJ41NfmngkFCZTeOBefMikjfXHMgxjLlixvJDzZvpvo8xouTOo_tFKyC75DW_pGZ0uzll1COfYZn-FdBYabR1Haoos61j_xsjRLrnWKOTUdKMeACQXO4cQ9AqNEOPF4PgWBoS9njBVx_V3ckfGbAW0mu8gZdDlbNCzJGpbEY3Y-kdErgBf2gLUGPJTjN53DfpwL8cHg9rwi2HucJitKyhZq58-3_PYByxfLmdeKZvC7ixphzwUSoRu-"
              />
            </div>
            <h2 className="text-sm font-headline-lg text-primary-container pixel-text-shadow mt-2">THE HUNGRY BEAST</h2>
          </div>
        </div>

        {/* Food Delivery selector panel */}
        <div className="w-full bg-surface-container-high border-4 border-primary shadow-[0_-4px_0_0_#000] p-4 mb-2">
          <div className="flex justify-between items-center mb-3 text-[8px] font-label-caps select-none">
            <span className="text-primary">SELECT FOOD ITEM TO DELIVER</span>
            <span className="text-on-surface-variant">BAG CAPACITY: 7/20</span>
          </div>
          <div className="grid grid-cols-4 md:grid-cols-7 gap-3">
            {foodsList.map((food) => (
              <button
                key={food}
                onClick={() => deliverFood(food)}
                className="group relative flex flex-col items-center bg-surface-container border-4 border-on-surface-variant p-2 pixel-button-shadow hover:translate-y-0.5 hover:shadow-none transition-all active:scale-95 cursor-pointer"
              >
                <div className="absolute top-1 right-1 bg-secondary-container text-on-secondary-container text-[6px] px-1 z-10 font-label-caps">X1</div>
                <img 
                  className="w-12 h-12 object-cover mb-2 border-2 border-black pixelated" 
                  alt={food}
                  src={foodImages[food as keyof typeof foodImages]}
                />
                <span className="text-[7px] font-label-caps text-on-surface group-hover:text-primary">{food}</span>
              </button>
            ))}
          </div>
        </div>
      </main>

      {/* Victory Screen */}
      {showVictory && (
        <div className="absolute inset-0 z-50 bg-surface/95 flex flex-col items-center justify-center p-8 text-center select-none">
          <h1 className="font-headline-lg text-lg text-primary mb-4 animate-pulse">VICTORY!</h1>
          <p className="text-[8px] mb-8 leading-loose max-w-md">The Hungry Beast has been fully satisfied and went to sleep! The Climax Key has been secured.</p>
          <button 
            onClick={() => defeatBoss('Boss3')}
            className="bg-primary-container text-on-primary-container border-4 border-primary px-8 py-4 font-headline-md text-[8px] shadow-[8px_8px_0px_0px_#000] hover:translate-y-1 hover:shadow-none transition-all cursor-pointer"
          >
            CONTINUE TO CASTLE HUB
          </button>
        </div>
      )}

      {/* Defeat Screen */}
      {showDefeat && (
        <div className="absolute inset-0 z-50 bg-black/95 flex flex-col items-center justify-center p-8 text-center select-none">
          <h1 className="font-headline-lg text-lg text-error mb-4 animate-flash">GAME OVER</h1>
          <p className="text-[8px] mb-8 leading-loose max-w-md">The beast got too hungry and devoured your focus!</p>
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
