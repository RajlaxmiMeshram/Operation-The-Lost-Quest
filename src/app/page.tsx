"use client";

import React, { useEffect, useState } from 'react';
import { useGameStore } from '@/store/gameStore';
import { TitleScreen } from '@/screens/TitleScreen';
import { HeroCustomization } from '@/screens/HeroCustomization';
import { WorldMap } from '@/screens/WorldMap';
import { Level1ManCave } from '@/screens/Level1ManCave';
import { Level2Forest } from '@/screens/Level2Forest';
import { Level3ChaosCity } from '@/screens/Level3ChaosCity';
import { Level4Castle } from '@/screens/Level4Castle';
import { Boss1Screen } from '@/screens/Boss1Screen';
import { Boss2Screen } from '@/screens/Boss2Screen';
import { Boss3Screen } from '@/screens/Boss3Screen';
import { FinalBossScreen } from '@/screens/FinalBossScreen';
import { FinalCutscene } from '@/screens/FinalCutscene';
import { ResultsScreen } from '@/screens/ResultsScreen';
import { PauseScreen } from '@/screens/PauseScreen';
import { InventoryScreen } from '@/screens/InventoryScreen';
import { Toaster } from 'react-hot-toast';
import { AnimatePresence, motion } from 'framer-motion';
import { audioEngine } from '@/audio/audioEngine';

export default function Home() {
  const currentScreen = useGameStore((state) => state.currentScreen);
  const setScreen = useGameStore((state) => state.setScreen);
  const playTime = useGameStore((state) => state.playTime);
  const incrementPlayTime = useGameStore((state) => state.incrementPlayTime);
  const saveGame = useGameStore((state) => state.saveGame);
  const loadGame = useGameStore((state) => state.loadGame);
  const crtEnabled = useGameStore((state) => state.settings.crtEnabled);
  const shakeEnabled = useGameStore((state) => state.settings.shake);

  // Modal states
  const [pauseOpen, setPauseOpen] = useState(false);
  const [inventoryOpen, setInventoryOpen] = useState(false);
  
  // Level remount counter for restarts
  const [restartCounter, setRestartCounter] = useState(0);

  // Load save game on initial mount
  useEffect(() => {
    const loaded = loadGame();
    if (loaded) {
      console.log('Successfully loaded auto-save progression.');
    }
  }, []);

  // Time tracking & Auto-save loop
  useEffect(() => {
    // Increment playtime counter every second
    const timeInterval = setInterval(() => {
      incrementPlayTime();
    }, 1000);

    // Auto-save every 30 seconds
    const saveInterval = setInterval(() => {
      saveGame();
      console.log('Auto-saved game state.');
    }, 30000);

    return () => {
      clearInterval(timeInterval);
      clearInterval(saveInterval);
    };
  }, [incrementPlayTime, saveGame]);

  // Global keyboard shortcuts (Escape / P / I)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      // Do not trigger hotkeys if user is entering text in customization name field
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }

      // Hotkey restrictions (no pausing or inventory on introductory or ending screens)
      const disableHotkeys = ['TitleScreen', 'HeroCustomization', 'FinalCutscene', 'ResultsScreen'];
      if (disableHotkeys.includes(currentScreen)) {
        return;
      }

      if (e.key === 'Escape' || e.code === 'KeyP') {
        e.preventDefault();
        setPauseOpen((prev) => {
          const next = !prev;
          if (next) {
            setInventoryOpen(false); // Close inventory when pause opens
          }
          audioEngine.playSelect();
          return next;
        });
      }

      if (e.code === 'KeyI') {
        e.preventDefault();
        setInventoryOpen((prev) => {
          const next = !prev;
          if (next) {
            setPauseOpen(false); // Close pause when inventory opens
          }
          audioEngine.playSelect();
          return next;
        });
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentScreen]);

  const handleRestartLevel = () => {
    setRestartCounter((prev) => prev + 1);
  };

  const renderScreen = () => {
    const screenKey = `${currentScreen}-${restartCounter}`;
    switch (currentScreen) {
      case 'TitleScreen':
        return <TitleScreen key={screenKey} />;
      case 'HeroCustomization':
        return <HeroCustomization key={screenKey} />;
      case 'WorldMap':
        return <WorldMap key={screenKey} />;
      case 'Level1ManCave':
        return <Level1ManCave key={screenKey} />;
      case 'Level2Forest':
        return <Level2Forest key={screenKey} />;
      case 'Level3ChaosCity':
        return <Level3ChaosCity key={screenKey} />;
      case 'Level4Castle':
        return <Level4Castle key={screenKey} />;
      case 'Boss1Screen':
        return <Boss1Screen key={screenKey} />;
      case 'Boss2Screen':
        return <Boss2Screen key={screenKey} />;
      case 'Boss3Screen':
        return <Boss3Screen key={screenKey} />;
      case 'FinalBossScreen':
        return <FinalBossScreen key={screenKey} />;
      case 'FinalCutscene':
        return <FinalCutscene key={screenKey} />;
      case 'ResultsScreen':
        return <ResultsScreen key={screenKey} />;
      default:
        return <TitleScreen key={screenKey} />;
    }
  };

  return (
    <div className="relative w-full h-full min-h-screen bg-[#171308] overflow-x-hidden selection:bg-primary selection:text-on-primary">
      {/* Toast provider */}
      <Toaster 
        position="top-center"
        toastOptions={{
          style: {
            background: '#241f13',
            color: '#ebe2ce',
            border: '2px solid #ffb1c1',
            borderRadius: '0px',
            fontFamily: '"Press Start 2P", cursive',
            fontSize: '8px',
          },
        }}
      />

      {/* Global CRT scanlines overlay */}
      {crtEnabled && (
        <>
          <div className="crt-overlay fixed inset-0 z-[100] pointer-events-none w-full h-full" />
          <div className="fixed inset-x-0 h-1 bg-white/5 pointer-events-none z-[101] animate-scanline" />
        </>
      )}

      {/* Main Screen Router with Framer Motion transitions */}
      <div className="relative w-full h-full min-h-screen z-10 flex flex-col">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentScreen}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="w-full flex-1"
          >
            {renderScreen()}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Pause Menu Overlay */}
      {pauseOpen && (
        <PauseScreen 
          onClose={() => setPauseOpen(false)} 
          onRestartLevel={handleRestartLevel}
          onOpenInventory={() => {
            setPauseOpen(false);
            setInventoryOpen(true);
          }}
        />
      )}

      {/* Inventory Overlay */}
      {inventoryOpen && (
        <InventoryScreen 
          onClose={() => setInventoryOpen(false)} 
        />
      )}
    </div>
  );
}
