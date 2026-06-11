"use client";

import React, { useEffect, useState } from 'react';
import { useGameStore } from '@/store/gameStore';
import { ShaderCanvas } from '@/components/ShaderCanvas';
import { audioEngine } from '@/audio/audioEngine';

const REUNION_SHADER = `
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
      
      // Background: Deep midnight violet to soft pink horizon
      vec3 spaceColor = vec3(0.05, 0.03, 0.08);
      vec3 horizonColor = vec3(0.2, 0.05, 0.15);
      vec3 finalColor = mix(spaceColor, horizonColor, 1.0 - uv.y);
      
      // Drifting moonlight fog
      float fogNoise = noise(uv * 3.0 + vec2(u_time * 0.1, 0.0));
      vec3 fogColor = vec3(0.6, 0.7, 0.9) * 0.15;
      finalColor += fogColor * fogNoise * smoothstep(0.0, 0.5, uv.y);
      
      // Floating fireflies / magical particles
      float fireflies = 0.0;
      for(int i = 0; i < 8; i++) {
          vec2 pos = vec2(
              hash(vec2(float(i), 12.0)) * 0.8 + 0.1,
              hash(vec2(float(i), 45.0)) * 0.6 + 0.2
          );
          pos.x += sin(u_time * 0.5 + float(i)) * 0.05;
          pos.y += cos(u_time * 0.3 + float(i)) * 0.08;
          
          float d = length(uv - pos);
          float glow = 0.002 / (d * d + 0.001);
          float blink = sin(u_time * 2.0 + float(i) * 3.0) * 0.5 + 0.5;
          fireflies += glow * blink;
      }
      finalColor += vec3(1.0, 0.9, 0.6) * fireflies;
      
      // Soft romantic pulse (pink aura)
      float pulse = sin(u_time * 0.5) * 0.5 + 0.5;
      finalColor += vec3(0.8, 0.2, 0.4) * pulse * 0.05;
      
      gl_FragColor = vec4(finalColor, 1.0);
  }
`;

const DIALOGUE_LINES = [
  'You actually came all this way?',
  'You fought through all of that...',
  'You made it.'
];

export const FinalCutscene: React.FC = () => {
  const setScreen = useGameStore((state) => state.setScreen);
  const unlockAchievement = useGameStore((state) => state.unlockAchievement);
  const mute = useGameStore((state) => state.settings.mute);
  const musicVolume = useGameStore((state) => state.settings.musicVolume);
  const sfxVolume = useGameStore((state) => state.settings.sfxVolume);

  const [girlfriendVisible, setGirlfriendVisible] = useState(false);
  const [dialogueVisible, setDialogueVisible] = useState(false);
  const [currentLineIndex, setCurrentLineIndex] = useState(0);
  const [typedText, setTypedText] = useState('');
  const [showHugButton, setShowHugButton] = useState(false);
  
  // Cutscene ending state variables
  const [isFlashing, setIsFlashing] = useState(false);
  const [showFinaleText, setShowFinaleText] = useState(false);

  // Play chiptune climax theme during cinematic
  useEffect(() => {
    audioEngine.updateVolume(mute, musicVolume, sfxVolume);
    audioEngine.playBgm('climax');

    // Step 1: Girlfriend fades in after 1s
    const gfTimer = setTimeout(() => {
      setGirlfriendVisible(true);
      
      // Step 2: Dialogue box fades in after another 1.5s
      const dlgTimer = setTimeout(() => {
        setDialogueVisible(true);
        startLine(0);
      }, 1500);

      return () => clearTimeout(dlgTimer);
    }, 1000);

    return () => {
      clearTimeout(gfTimer);
    };
  }, []);

  const startLine = (index: number) => {
    if (index >= DIALOGUE_LINES.length) {
      setShowHugButton(true);
      return;
    }
    
    setCurrentLineIndex(index);
    setTypedText('');
    const fullText = DIALOGUE_LINES[index];
    let charIndex = 0;
    
    const interval = setInterval(() => {
      setTypedText((prev) => prev + fullText.charAt(charIndex));
      charIndex++;
      if (charIndex >= fullText.length) {
        clearInterval(interval);
        // Wait 1.5s then go to next line
        setTimeout(() => {
          startLine(index + 1);
        }, 1500);
      }
    }, 70);
  };

  const handleHug = () => {
    audioEngine.playSelect();
    
    // Trigger screen flash
    setIsFlashing(true);
    
    // Play Victory Fanfare!
    audioEngine.playVictory();
    
    // Unlock Legend achievement
    unlockAchievement('KINGDOM_SAVIOR');

    setTimeout(() => {
      setIsFlashing(false);
      setShowFinaleText(true);
    }, 1000);
  };

  const goToResults = () => {
    audioEngine.playSelect();
    setScreen('ResultsScreen');
  };

  return (
    <div className="relative w-full h-full min-h-screen flex flex-col items-center justify-end overflow-hidden px-6 pb-24 text-on-surface bg-background select-none">
      
      {/* GLSL Reunion Night Shader Background */}
      <div className="absolute inset-0 w-full h-full z-0 opacity-60 pointer-events-none">
        <ShaderCanvas shaderCode={REUNION_SHADER} />
      </div>
      
      {/* Dither Grid Overlay */}
      <div className="absolute inset-0 bg-[radial-gradient(#000_1px,transparent_1px)] bg-[length:4px_4px] opacity-20 pointer-events-none z-10"></div>

      {/* Moonlight glow & Castle silhouettes */}
      <div className="absolute inset-x-0 top-0 h-2/3 flex flex-col items-center justify-start pointer-events-none z-10">
        
        {/* The Moon */}
        <div className="mt-12 w-24 h-24 bg-[#fff5e1] rounded-full flex items-center justify-center shadow-[0_0_80px_20px_rgba(255,245,225,0.2)] border-4 border-on-surface-variant/20">
          <div className="w-16 h-16 bg-on-surface-variant/10 rounded-full translate-x-4 -translate-y-2"></div>
        </div>

        {/* Castle Silhouette */}
        <div className="relative w-full max-w-[600px] h-full flex flex-col items-center justify-end">
          
          {/* Stairs */}
          <div className="w-64 h-32 flex flex-col justify-end items-center mb-12">
            <div className="w-full h-4 bg-tertiary border-x-4 border-t-4 border-black"></div>
            <div className="w-5/6 h-4 bg-tertiary border-x-4 border-t-4 border-black"></div>
            <div className="w-4/6 h-4 bg-tertiary border-x-4 border-t-4 border-black"></div>
            <div className="w-3/6 h-4 bg-tertiary border-x-4 border-t-4 border-black"></div>
          </div>

          {/* The Hero Sprite */}
          <div className="absolute bottom-12 translate-y-4 flex flex-col items-center">
            <img 
              alt="The Hero" 
              className="w-16 h-16 drop-shadow-[4px_4px_0px_rgba(0,0,0,1)] pixelated animate-breathe" 
              src="https://lh3.googleusercontent.com/aida-public/AB6AXuCpJ6t7Y0Fcg8zwuY663xG5jOyDLxBMTLED6tloFQVqqQvW_VBY9I4Mly0rsa2enRo59RmHUs9-m_gSwnvqrE2pQB-bMU3ueBLknjOJJX2KK5y_npcbPqqV9p-ygNoaNqAE5egGedjB1AYUwTNEMIkBW-Fn05nT0qsK0qFW499LaZRdWZsDLRBGpaVjCOQ5TVgX4KopWkJBPi9Dk_9uPYIOLq-LLMr_w5SiuGib6KccThxbihY1s1lXn32mVVGl3bEVT0jgo4npxw4o"
            />
          </div>

          {/* The Girlfriend (Fading in silhouette) */}
          <div 
            className={`absolute top-1/4 -translate-y-8 transition-opacity duration-1000 ${
              girlfriendVisible ? 'opacity-100' : 'opacity-0'
            }`}
          >
            <div className="relative flex flex-col items-center">
              <div className="absolute inset-0 bg-primary-container blur-xl rounded-full scale-150 animate-pulse"></div>
              <img 
                alt="The Girlfriend" 
                className="w-16 h-16 brightness-0 invert-[0.2] sepia-[0.5] hue-rotate-[300deg] contrast-[2] pixelated animate-float" 
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuA-IwyYEG7ObxR_S5QZEKF_o83xWSMDNxRX_k3gqvrk2hyyOwpCjj12g8gpZk0_Hoyd1QJEKMl5njXH-a8IIr6eSTSlNB0n8tnuqn3sI6xbu8zc96cXmpwl1KgwwEtq4Gi0MFTHbu_joT4cs9hEhjGW3iUIJ9YbpKIa0FF9mEdTYou9zsLcWcKzdq6xSeNS26Kkpb5FiBmTu7Tf0yFxqH1Pvgt2jw3rbx6LdkH9loABamohh-Uysk29rXOQdPlzPXHzjGvLFBu0iWyk"
              />
            </div>
          </div>

        </div>
      </div>

      {/* Atmospheric Fog */}
      <div className="absolute inset-x-0 bottom-0 h-1/2 pointer-events-none opacity-40 z-10">
        <div className="absolute bottom-0 w-full h-full bg-gradient-to-t from-background to-transparent"></div>
      </div>

      {/* Dialogue Box */}
      {dialogueVisible && !showFinaleText && (
        <section className="w-full max-w-2xl bg-surface-container border-4 border-primary p-6 relative z-20 shadow-[8px_8px_0_0_#000]">
          <div className="flex flex-col space-y-4">
            <div className="flex justify-between items-center border-b-2 border-primary-container pb-2 mb-2">
              <span className="text-primary font-label-caps text-label-caps tracking-widest">THE ALLY</span>
              <span className="material-symbols-outlined text-primary-container text-sm animate-pulse">favorite</span>
            </div>
            <div className="h-16 flex items-start">
              <p className="font-body-lg text-on-surface leading-relaxed text-[11px] md:text-[13px]">
                {typedText}
                <span className="inline-block w-3 h-5 bg-[#fff5e1] ml-1 animate-[blink_0.8s_infinite] vertical-middle"></span>
              </p>
            </div>
          </div>
          <div className="absolute -bottom-3 right-4 bg-surface-container border-2 border-black px-2 py-0.5 animate-bounce">
            <span className="material-symbols-outlined text-primary text-xs">arrow_drop_down</span>
          </div>
        </section>
      )}

      {/* Hug Button Trigger */}
      {showHugButton && !showFinaleText && (
        <div className="mt-8 z-20 animate-fade-in">
          <button 
            onClick={handleHug}
            className="bg-primary-container text-on-primary-container px-10 py-6 font-headline-md text-headline-md border-4 border-black shadow-[4px_4px_0_0_rgba(0,0,0,1)] active:translate-x-1 active:translate-y-1 active:shadow-none animate-[pulse-pixel_2s_infinite] flex items-center gap-4 cursor-pointer"
          >
            <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>favorite</span>
            ✨ COMPLETE ✨
            <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>favorite</span>
          </button>
        </div>
      )}

      {/* Full screen flash effect */}
      {isFlashing && (
        <div className="fixed inset-0 bg-white z-[99] transition-opacity duration-1000 opacity-100"></div>
      )}

      {/* Ending Overlay Screen */}
      {showFinaleText && (
        <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-black/95 font-body-lg text-center p-6 animate-fade-in">
          <div className="max-w-xl flex flex-col items-center gap-8">
            <div className="animate-bounce font-headline-lg text-primary text-[24px] md:text-[32px] drop-shadow-[0_0_15px_#ff85a2]">
              QUEST COMPLETE!
            </div>
            
            <div className="text-white text-body-lg md:text-[14px] leading-loose tracking-wide">
              THE HERO AND THE ALLY RETURN HOME...
            </div>
            
            <div className="text-on-surface-variant font-label-caps text-[10px] tracking-widest mt-4">
              THANKS FOR PLAYING
            </div>

            <button
              onClick={goToResults}
              className="mt-8 btn-retro bg-primary text-on-primary px-8 py-4 font-headline-md border-4 border-black shadow-[4px_4px_0_0_#000] hover:bg-primary-container transition-colors cursor-pointer"
            >
              VIEW FINAL RESULTS 📊
            </button>
          </div>
        </div>
      )}

    </div>
  );
};
