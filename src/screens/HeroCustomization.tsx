"use client";

import React, { useEffect, useState } from 'react';
import { useGameStore } from '@/store/gameStore';
import { ShaderCanvas } from '@/components/ShaderCanvas';
import { audioEngine } from '@/audio/audioEngine';

const CUSTOMIZATION_SHADER = `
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

      vec3 colorBase = vec3(0.09, 0.08, 0.18);
      vec3 colorGlow = vec3(0.15, 0.1, 0.25);
      
      float n = noise(uv * 4.0 + u_time * 0.1);
      vec3 finalColor = mix(colorBase, colorGlow, n * 0.4);

      float particles = 0.0;
      for(int i = 0; i < 12; i++) {
          vec2 p = vec2(
              hash(vec2(float(i), 123.0)), 
              hash(vec2(float(i), 456.0))
          );
          p.y = fract(p.y + u_time * 0.05);
          p.x += sin(u_time * 0.2 + float(i)) * 0.05;
          float dist = length(uv - p);
          particles += 0.0008 / (dist * dist + 0.0001);
      }
      finalColor += vec3(1.0, 0.69, 0.76) * particles * 0.3;

      float pedestal = smoothstep(0.4, 0.0, length(centeredUv + vec2(0.0, 0.6)) * 2.0);
      finalColor += vec3(1.0, 0.52, 0.63) * pedestal * 0.2;

      float vignette = smoothstep(1.5, 0.5, length(uv - 0.5) * 1.6);
      finalColor *= vignette;

      float scanline = sin(uv.y * 800.0) * 0.02;
      finalColor -= scanline;

      gl_FragColor = vec4(finalColor, 1.0);
  }
`;

export const HeroCustomization: React.FC = () => {
  const setHero = useGameStore((state) => state.setHero);
  const setScreen = useGameStore((state) => state.setScreen);
  const mute = useGameStore((state) => state.settings.mute);
  const musicVolume = useGameStore((state) => state.settings.musicVolume);
  const sfxVolume = useGameStore((state) => state.settings.sfxVolume);

  // Customizer Local States
  const [heroName, setHeroName] = useState('ARTHUR');
  const [selectedHair, setSelectedHair] = useState('SHORT');
  const [selectedPalette, setSelectedPalette] = useState('PINK');
  const [selectedClass, setSelectedClass] = useState('THE ROMANTIC');
  const [selectedPet, setSelectedPet] = useState('Cat');
  const [generatedTitle, setGeneratedTitle] = useState('The Legendary Chocolate Carrier');

  useEffect(() => {
    // Play Title BGM
    audioEngine.updateVolume(mute, musicVolume, sfxVolume);
    audioEngine.playBgm('title');

    // Title generator loops
    const adjectives = ["Legendary", "Clumsy", "Romantic", "Noble", "Coffee-Addicted", "Pixelated"];
    const nouns = ["Chocolate Carrier", "Heart Seeker", "女友 Saver", "Code Warrior", "Stray Cat Feeder"];
    
    const interval = setInterval(() => {
      const adj = adjectives[Math.floor(Math.random() * adjectives.length)];
      const noun = nouns[Math.floor(Math.random() * nouns.length)];
      setGeneratedTitle(`The ${adj} ${noun}`);
    }, 5000);

    return () => clearInterval(interval);
  }, [mute, musicVolume, sfxVolume]);

  const handleBegin = () => {
    audioEngine.playSelect();
    setHero(heroName, selectedClass);
  };

  const handleChoice = () => {
    audioEngine.playBlip();
  };

  return (
    <div className="relative w-full h-full min-h-screen flex flex-col overflow-hidden">
      {/* Back button */}
      <button 
        onClick={() => { audioEngine.playSelect(); setScreen('TitleScreen'); }}
        className="btn-retro bg-surface-container text-on-surface border-4 border-black px-4 py-2 font-label-caps text-[8px] absolute top-4 left-6 z-30 flex items-center gap-1 cursor-pointer"
      >
        ⬅ BACK
      </button>
      {/* Background GLSL Atmospheric particles shader */}
      <div className="fixed inset-0 w-full h-full z-0 opacity-40">
        <ShaderCanvas shaderCode={CUSTOMIZATION_SHADER} />
      </div>
      <div className="crt-overlay fixed inset-0 z-10 pointer-events-none"></div>

      {/* Header */}
      <header className="relative z-10 flex flex-col items-center pt-8 pb-4">
        <h1 className="font-headline-lg text-lg md:text-[24px] text-primary tracking-widest drop-shadow-[4px_4px_0px_#000]">
          ⚔ CREATE YOUR HERO ⚔
        </h1>
        <p className="font-body-lg text-[10px] text-on-surface-variant mt-2">
          The adventure begins with you.
        </p>
      </header>

      {/* Main Form area */}
      <main className="flex-grow flex flex-col md:flex-row px-8 gap-8 relative z-10 overflow-hidden mb-6">
        {/* Left Column: Preview */}
        <div className="flex-1 flex flex-col items-center justify-center relative min-h-[300px]">
          <div className="absolute top-0 flex flex-col items-center">
            <span className="bg-secondary-container text-on-secondary-container px-2 py-1 font-label-caps text-[8px] pixel-border mb-2">
              LV. 1 NOVICE
            </span>
            <h2 className="font-headline-md text-[10px] md:text-sm text-primary animate-pulse text-center">
              {generatedTitle}
            </h2>
          </div>

          {/* Pedestal and Hero */}
          <div className="relative w-full h-[250px] flex items-center justify-center mt-8">
            <div className="absolute bottom-10 w-48 h-12 bg-surface-variant border-t-4 border-primary-container pixel-border opacity-80 blur-sm"></div>
            <div className="absolute bottom-10 w-36 h-10 bg-surface-container-highest border-t-4 border-primary pixel-border"></div>
            {/* Hero sprite */}
            <div className="absolute bottom-12 z-10 animate-breathe transform scale-125">
              <img 
                className="w-32 h-auto pixelated transition-all" 
                alt="Valiant hero customize screen sprite"
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuCo_jY0NNOfxwbMZK8SJHvNSD4XmrjIR2Sdis9m-Mz0pCkbng3MQxCFZmCkRjSStdWtdARVYrBd2QghqOxVukZCqLlKqgTz4LvpPT5ln7-hJp5fhK81h0ZH27lOui9q1EWYVznMwV5hKDDMZrZ29MzRf4IOsXLnEeJzgwt_FcCCualN7xG_Qv_HZ5mOIYay3yiNMQTbzUdjVRNzeq9ZVenM-Wx-n-i1l9OY8WRuwZEuV2BNS2TPhazpm_AUD9S3GHxw9Z8h8k46MNQ8"
                style={{
                  filter: 
                    selectedPalette === 'RED' ? 'hue-rotate(120deg)' : 
                    selectedPalette === 'BLUE' ? 'hue-rotate(240deg)' :
                    selectedPalette === 'WHITE' ? 'saturate(0) brightness(1.5)' : 'none'
                }}
              />
            </div>
          </div>
        </div>

        {/* Right Column: Parameters */}
        <aside className="w-full md:w-[420px] bg-on-tertiary-fixed border-4 border-primary-container p-4 flex flex-col gap-4 overflow-y-auto max-h-[500px] pixel-border-inset">
          {/* Name input */}
          <section>
            <label className="font-label-caps text-[8px] text-primary mb-2 block">HERO NAME</label>
            <div className="bg-surface-container-lowest border-4 border-black p-2 flex items-center">
              <input 
                className="bg-transparent border-none outline-none text-sm font-headline-md text-on-background w-full uppercase" 
                maxLength={12} 
                type="text" 
                value={heroName}
                onChange={(e) => setHeroName(e.target.value.substring(0, 12))}
              />
              <span className="w-2 h-4 bg-primary animate-flash"></span>
            </div>
          </section>

          {/* Hair Style */}
          <section className="flex flex-col gap-2">
            <h3 className="font-label-caps text-[8px] text-primary border-b-2 border-surface-variant pb-1">HAIR STYLE</h3>
            <div className="grid grid-cols-3 gap-2">
              {['SHORT', 'MESSY', 'SPIKY', 'HEROIC', 'LONG'].map((style) => (
                <button
                  key={style}
                  onClick={() => { handleChoice(); setSelectedHair(style); }}
                  className={`font-label-caps text-[8px] p-2 border-2 pixel-border hover:translate-y-1 transition-all ${
                    selectedHair === style 
                      ? 'bg-primary-container text-on-primary-container border-primary' 
                      : 'bg-surface-variant text-on-surface border-black opacity-70'
                  }`}
                >
                  {style}
                </button>
              ))}
            </div>
          </section>

          {/* Palette */}
          <section className="flex flex-col gap-2">
            <h3 className="font-label-caps text-[8px] text-primary border-b-2 border-surface-variant pb-1">COLOR PALETTE</h3>
            <div className="flex gap-4">
              {[
                { name: 'PINK', color: 'bg-primary' },
                { name: 'RED', color: 'bg-secondary-container' },
                { name: 'BLUE', color: 'bg-tertiary' },
                { name: 'WHITE', color: 'bg-white' }
              ].map((pal) => (
                <div
                  key={pal.name}
                  onClick={() => { handleChoice(); setSelectedPalette(pal.name); }}
                  className={`w-8 h-8 ${pal.color} pixel-border cursor-pointer transition-transform hover:scale-110 ${
                    selectedPalette === pal.name ? 'border-t-4 border-white' : ''
                  }`}
                  title={pal.name}
                ></div>
              ))}
            </div>
          </section>

          {/* Hero Class */}
          <section className="flex flex-col gap-2">
            <h3 className="font-label-caps text-[8px] text-primary border-b-2 border-surface-variant pb-1">HERO CLASS</h3>
            <div className="space-y-2">
              <div 
                onClick={() => { handleChoice(); setSelectedClass('THE ROMANTIC'); }}
                className={`border-4 p-2 flex gap-2 cursor-pointer transition-transform hover:translate-x-1 ${
                  selectedClass === 'THE ROMANTIC' 
                    ? 'bg-primary-container border-primary text-on-primary-container' 
                    : 'bg-surface-variant border-black opacity-70 text-on-surface'
                }`}
              >
                <span className="material-symbols-outlined">favorite</span>
                <div>
                  <p className="font-label-caps text-[8px] font-bold">THE ROMANTIC</p>
                  <p className="text-[7px] leading-tight mt-1">High Hero Power, but low Focus.</p>
                </div>
              </div>

              <div 
                onClick={() => { handleChoice(); setSelectedClass('THE SPEEDRUNNER'); }}
                className={`border-4 p-2 flex gap-2 cursor-pointer transition-transform hover:translate-x-1 ${
                  selectedClass === 'THE SPEEDRUNNER' 
                    ? 'bg-primary-container border-primary text-on-primary-container' 
                    : 'bg-surface-variant border-black opacity-70 text-on-surface'
                }`}
              >
                <span className="material-symbols-outlined">bolt</span>
                <div>
                  <p className="font-label-caps text-[8px] font-bold">THE SPEEDRUNNER</p>
                  <p className="text-[7px] leading-tight mt-1">Max speed, zero patience.</p>
                </div>
              </div>
            </div>
          </section>

          {/* Companion Pet */}
          <section>
            <h3 className="font-label-caps text-[8px] text-primary border-b-2 border-surface-variant pb-1 mb-2">PET COMPANION</h3>
            <div className="flex justify-between">
              {[
                { name: 'Plant', icon: 'potted_plant' },
                { name: 'Cat', icon: 'pets' },
                { name: 'Chick', icon: 'flutter_dash' },
                { name: 'Fox', icon: 'cruelty_free' }
              ].map((pet) => (
                <div 
                  key={pet.name}
                  onClick={() => { handleChoice(); setSelectedPet(pet.name); }}
                  className={`w-12 h-12 border-2 flex items-center justify-center transition-colors cursor-pointer ${
                    selectedPet === pet.name 
                      ? 'bg-primary-container border-primary text-on-primary-container' 
                      : 'bg-surface-container border-primary-container text-primary hover:bg-surface-variant'
                  }`}
                  title={pet.name}
                >
                  <span className="material-symbols-outlined">{pet.icon}</span>
                </div>
              ))}
            </div>
          </section>
        </aside>
      </main>

      {/* Footer Area */}
      <footer className="relative z-20 bg-surface-container p-6 grid grid-cols-1 md:grid-cols-3 gap-6 border-t-4 border-secondary-container mt-auto">
        {/* Stats Panel */}
        <div className="flex flex-col gap-2">
          <h4 className="font-label-caps text-secondary text-[8px] mb-1">STARTER STATS</h4>
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="text-[8px] w-16">HP</span>
              <div className="flex-grow h-4 bg-black p-1">
                <div 
                  className="h-full bg-secondary-container transition-all duration-500" 
                  style={{ 
                    width: selectedClass === 'THE ROMANTIC' ? '100%' : '80%',
                    backgroundImage: 'linear-gradient(90deg, transparent 50%, rgba(0,0,0,0.1) 50%)', 
                    backgroundSize: '8px 100%' 
                  }}
                ></div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[8px] w-16">POWER</span>
              <div className="flex-grow h-4 bg-black p-1">
                <div 
                  className="h-full bg-primary-container transition-all duration-500" 
                  style={{ 
                    width: selectedClass === 'THE ROMANTIC' ? '80%' : '50%',
                    backgroundImage: 'linear-gradient(90deg, transparent 50%, rgba(0,0,0,0.1) 50%)', 
                    backgroundSize: '8px 100%' 
                  }}
                ></div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[8px] w-16">FOCUS</span>
              <div className="flex-grow h-4 bg-black p-1">
                <div 
                  className="h-full bg-accent transition-all duration-500" 
                  style={{ 
                    width: selectedClass === 'THE ROMANTIC' ? '100%' : '80%',
                    backgroundImage: 'linear-gradient(90deg, transparent 50%, rgba(0,0,0,0.1) 50%)', 
                    backgroundSize: '8px 100%' 
                  }}
                ></div>
              </div>
            </div>
          </div>
        </div>

        {/* Inventory preview */}
        <div className="flex flex-col items-center">
          <h4 className="font-label-caps text-secondary text-[8px] mb-2">STARTING INVENTORY</h4>
          <div className="grid grid-cols-4 gap-2">
            <div className="w-12 h-12 bg-surface-variant border-2 border-black flex items-center justify-center pixel-border-inset" title="Magic Letter">
              <span className="material-symbols-outlined text-primary text-xl">mail</span>
            </div>
            <div className="w-12 h-12 bg-surface-variant border-2 border-black flex items-center justify-center pixel-border-inset" title="Chocolate">
              <span className="material-symbols-outlined text-secondary-container text-xl">cake</span>
            </div>
            <div className="w-12 h-12 bg-surface-variant border-2 border-black flex items-center justify-center pixel-border-inset" title="Kingdom Map">
              <span className="material-symbols-outlined text-tertiary text-xl">map</span>
            </div>
            <div className="w-12 h-12 bg-surface-variant border-2 border-black flex items-center justify-center pixel-border-inset" title="Energy Drink">
              <span className="material-symbols-outlined text-on-tertiary-container text-xl">local_bar</span>
            </div>
          </div>
        </div>

        {/* Action Button */}
        <div className="flex items-center justify-center">
          <button 
            onClick={handleBegin}
            className="w-full max-w-xs bg-primary-container text-on-primary-container px-6 py-4 font-headline-md text-[12px] md:text-sm pixel-border-inset hover:translate-y-1 active:translate-y-2 active:shadow-none transition-all duration-75 text-center"
          >
            [ BEGIN ADVENTURE ]
          </button>
        </div>
      </footer>
    </div>
  );
};
