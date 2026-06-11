"use client";

import React, { useState } from 'react';
import { useGameStore, InventoryItem } from '@/store/gameStore';
import { audioEngine } from '@/audio/audioEngine';
import toast from 'react-hot-toast';

interface InventoryScreenProps {
  onClose: () => void;
}

export const InventoryScreen: React.FC<InventoryScreenProps> = ({ onClose }) => {
  const inventory = useGameStore((state) => state.inventory);
  const useItem = useGameStore((state) => state.useItem);
  const removeItem = useGameStore((state) => state.removeItem);
  
  // Hero stats for bottom HUD
  const heroName = useGameStore((state) => state.heroName);
  const heroClass = useGameStore((state) => state.heroClass);
  const heroLevel = useGameStore((state) => state.heroLevel);
  const hp = useGameStore((state) => state.hp);
  const maxHp = useGameStore((state) => state.maxHp);
  const lovePower = useGameStore((state) => state.lovePower);
  const energy = useGameStore((state) => state.energy);
  const maxEnergy = useGameStore((state) => state.maxEnergy);
  const keysCollected = useGameStore((state) => state.keysCollected);

  // Tabs management
  const [activeTab, setActiveTab] = useState<'ALL' | 'KEYS' | 'MAGIC ITEMS' | 'FOOD' | 'POWER UPS'>('ALL');
  const [selectedItemId, setSelectedItemId] = useState<string | null>(inventory[0]?.id || null);

  const getFilteredItems = () => {
    if (activeTab === 'ALL') return inventory;
    return inventory.filter(item => {
      if (activeTab === 'KEYS') return item.category === 'Keys';
      if (activeTab === 'MAGIC ITEMS') return item.category === 'Magic Items';
      if (activeTab === 'FOOD') return item.category === 'Food';
      if (activeTab === 'POWER UPS') return item.category === 'Power Ups';
      return false;
    });
  };

  const filteredItems = getFilteredItems();
  const selectedItem = inventory.find(i => i.id === selectedItemId) || filteredItems[0] || null;

  // Inventory Capacity Calculation
  const totalItemCount = inventory.reduce((sum, item) => sum + item.count, 0);
  const maxCapacity = 100;
  const capacityPercent = Math.min((totalItemCount / maxCapacity) * 100, 100);

  const handleUseItem = (itemId: string) => {
    audioEngine.playPickup();
    const item = inventory.find(i => i.id === itemId);
    if (item) {
      useItem(itemId);
      toast.success(`Used ${item.name}!`);
      // If item is fully consumed, select another
      setTimeout(() => {
        const updatedInventory = useGameStore.getState().inventory;
        if (!updatedInventory.find(i => i.id === itemId)) {
          setSelectedItemId(updatedInventory[0]?.id || null);
        }
      }, 50);
    }
  };

  const handleDiscardItem = (itemId: string) => {
    audioEngine.playHit();
    const item = inventory.find(i => i.id === itemId);
    if (item) {
      removeItem(itemId, 1);
      toast.error(`Discarded 1 ${item.name}`);
      setTimeout(() => {
        const updatedInventory = useGameStore.getState().inventory;
        if (!updatedInventory.find(i => i.id === itemId)) {
          setSelectedItemId(updatedInventory[0]?.id || null);
        }
      }, 50);
    }
  };

  const selectItem = (id: string) => {
    audioEngine.playBlip();
    setSelectedItemId(id);
  };

  // Replicate 20 grid slots (5 cols x 4 rows)
  const totalSlots = 20;
  const slotsArray = Array.from({ length: totalSlots });

  return (
    <div className="fixed inset-0 z-[80] bg-background/95 flex flex-col p-8 select-none font-body-lg text-on-surface overflow-y-auto min-h-screen">
      {/* CRT overlay & Scanline elements */}
      <div className="crt-overlay pointer-events-none"></div>
      <div className="scanline pointer-events-none"></div>

      {/* Header Section */}
      <header className="flex justify-between items-end mb-8 border-b-4 border-primary-container pb-4 z-10">
        <div>
          <h1 className="font-headline-lg text-headline-lg text-primary uppercase tracking-widest mb-2 flex items-center gap-3">
            🎒 INVENTORY
          </h1>
          <div className="flex flex-wrap items-center gap-4">
            <span className="font-label-caps text-label-caps text-on-surface-variant text-[8px] md:text-[10px]">
              TOTAL ITEMS: {totalItemCount}
            </span>
            <div className="flex items-center gap-2">
              <span className="font-label-caps text-label-caps text-on-surface-variant text-[8px] md:text-[10px]">CAPACITY:</span>
              <div className="w-48 h-4 bg-surface-container-high border-2 border-outline relative">
                <div className="absolute top-0 left-0 h-full bg-primary-container" style={{ width: `${capacityPercent}%` }}></div>
              </div>
              <span className="font-label-caps text-label-caps text-primary text-[8px] md:text-[10px]">
                {totalItemCount}/{maxCapacity}
              </span>
            </div>
          </div>
        </div>
        
        <div className="text-right">
          <p className="font-label-caps text-label-caps text-on-surface-variant text-[8px] md:text-[10px] mb-1">
            {heroClass}
          </p>
          <p className="font-headline-md text-headline-md text-tertiary">
            LVL {heroLevel}
          </p>
        </div>
      </header>

      {/* Main Content Area */}
      <div className="flex-1 grid grid-cols-12 gap-8 mb-8 z-10">
        
        {/* Left Side: Tabs & Grid */}
        <div className="col-span-12 lg:col-span-8 flex flex-col gap-6">
          
          {/* Category Tabs */}
          <nav className="flex flex-wrap gap-2">
            {(['ALL', 'KEYS', 'MAGIC ITEMS', 'FOOD', 'POWER UPS'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => { audioEngine.playBlip(); setActiveTab(tab); }}
                className={`px-4 py-2 font-label-caps text-[8px] md:text-[10px] border-2 transition-all cursor-pointer ${
                  activeTab === tab 
                    ? 'bg-primary-container text-on-primary-container border-primary shadow-[2px_2px_0_0_black]' 
                    : 'bg-surface-container-high text-on-surface-variant border-outline hover:bg-surface-variant'
                }`}
              >
                {tab}
              </button>
            ))}
          </nav>

          {/* Inventory Grid */}
          <div className="grid grid-cols-5 gap-4 bg-surface-container-low p-6 border-4 border-primary-container relative overflow-hidden">
            {slotsArray.map((_, index) => {
              const item = filteredItems[index];
              if (item) {
                const isSelected = selectedItem?.id === item.id;
                return (
                  <div
                    key={item.id}
                    onClick={() => selectItem(item.id)}
                    className={`relative aspect-square bg-surface-container-highest border-4 p-2 flex items-center justify-center cursor-pointer transition-all hover:scale-105 ${
                      isSelected ? 'border-primary bg-surface-variant' : 'border-outline'
                    }`}
                  >
                    <span className="material-symbols-outlined text-4xl text-primary" style={{ fontVariationSettings: "'FILL' 1" }}>
                      {item.icon}
                    </span>
                    {item.rarity === 'LEGENDARY' && (
                      <div className="absolute inset-0 border-2 border-yellow-400 pointer-events-none animate-pulse"></div>
                    )}
                    {item.count > 1 ? (
                      <div className="absolute bottom-1 right-1 bg-surface border border-black px-1 font-label-caps text-[8px]">
                        x{item.count}
                      </div>
                    ) : (
                      item.rarity === 'RARE' && (
                        <div className="absolute bottom-1 right-1 bg-error-container text-on-error-container px-1 font-label-caps text-[6px]">
                          NEW
                        </div>
                      )
                    )}
                  </div>
                );
              }

              // Empty slot placeholder
              return (
                <div 
                  key={`empty-${index}`} 
                  className="aspect-square bg-surface-container border-4 border-outline opacity-25"
                ></div>
              );
            })}
          </div>
        </div>

        {/* Right Side: Item Detail & Quest Tracker */}
        <aside className="col-span-12 lg:col-span-4 flex flex-col gap-6">
          
          {/* Item Details */}
          <div className="bg-on-tertiary-fixed border-4 border-primary-container p-6 flex flex-col gap-4 shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] flex-1 min-h-[320px]">
            {selectedItem ? (
              <>
                <div className="h-40 bg-surface border-4 border-outline flex items-center justify-center relative overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-primary/10 to-transparent animate-shimmer bg-[length:200%_100%]"></div>
                  <span className="material-symbols-outlined text-7xl text-primary animate-float" style={{ fontVariationSettings: "'FILL' 1" }}>
                    {selectedItem.icon}
                  </span>
                </div>
                
                <div>
                  <div className="flex justify-between items-start gap-2 mb-2">
                    <h2 className="font-headline-md text-headline-md text-primary text-xs md:text-sm uppercase tracking-wide">
                      {selectedItem.name}
                    </h2>
                    {selectedItem.rarity && (
                      <span className={`px-2 py-0.5 font-label-caps text-[6px] md:text-[8px] border-2 border-black ${
                        selectedItem.rarity === 'LEGENDARY' ? 'bg-yellow-400 text-black' :
                        selectedItem.rarity === 'RARE' ? 'bg-error-container text-on-error-container' :
                        'bg-surface-variant text-on-surface'
                      }`}>
                        {selectedItem.rarity}
                      </span>
                    )}
                  </div>
                  
                  <p className="font-label-caps text-on-surface-variant text-[8px] mb-4">
                    CATEGORY: {selectedItem.category}
                  </p>
                  
                  <p className="font-body-sm text-[8px] md:text-[10px] leading-relaxed text-on-surface">
                    {selectedItem.description}
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-2 mt-auto">
                  {(selectedItem.category === 'Food' || selectedItem.category === 'Magic Items' || selectedItem.category === 'Power Ups') ? (
                    <button 
                      onClick={() => handleUseItem(selectedItem.id)}
                      className="bg-primary text-on-primary py-3 font-label-caps text-[8px] border-b-4 border-black hover:translate-y-1 hover:border-b-0 transition-all cursor-pointer"
                    >
                      USE ITEM
                    </button>
                  ) : (
                    <button 
                      disabled
                      className="bg-surface-variant text-outline py-3 font-label-caps text-[8px] border-b-4 border-black opacity-50"
                    >
                      CANNOT USE NOW
                    </button>
                  )}
                  
                  <button 
                    onClick={() => handleDiscardItem(selectedItem.id)}
                    className="bg-error-container text-on-error-container py-3 font-label-caps text-[8px] border-b-4 border-black hover:translate-y-1 hover:border-b-0 transition-all cursor-pointer"
                  >
                    DISCARD
                  </button>
                </div>
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-center opacity-40">
                <span className="material-symbols-outlined text-6xl mb-4">inventory_2</span>
                <p className="font-body-sm text-[8px]">NO ITEM SELECTED</p>
              </div>
            )}
          </div>

          {/* Quest Tracker */}
          <div className="bg-surface-container p-4 border-4 border-outline-variant">
            <h3 className="font-label-caps text-[8px] text-tertiary-fixed-dim mb-3 border-b-2 border-outline-variant pb-2">
              QUEST LOG
            </h3>
            <div className="flex flex-col gap-2">
              <p className="font-body-sm text-[8px] text-primary uppercase">CURRENT OBJECTIVE:</p>
              <p className="font-body-sm text-[8px] md:text-[10px]">
                {keysCollected === 3 ? 'Use keys to open Castle gate!' : 'Collect all 3 Castle Keys'}
              </p>
              <div className="flex items-center gap-2 mt-1">
                <div className="flex-1 h-3 bg-surface border-2 border-outline-variant">
                  <div className="h-full bg-secondary" style={{ width: `${(keysCollected / 3) * 100}%` }}></div>
                </div>
                <span className="font-label-caps text-secondary text-[8px]">{keysCollected}/3</span>
              </div>
            </div>
          </div>

        </aside>
      </div>

      {/* Footer: Character Status */}
      <footer className="bg-surface-container-high border-4 border-primary-container p-6 flex flex-col sm:flex-row items-center gap-6 shadow-[0px_-4px_0px_0px_rgba(0,0,0,1)] mt-auto z-10">
        
        {/* Hero Sprite */}
        <div className="w-16 h-16 bg-surface border-4 border-outline flex items-center justify-center overflow-hidden flex-shrink-0">
          <img 
            alt="Hero Sprite" 
            className="w-12 h-12 pixelated animate-pulse" 
            src="https://lh3.googleusercontent.com/aida-public/AB6AXuAr1Dm2cup_b1dzgr2wtbb45oNrmTy9_Ps0r4pR-KNLAx1WKAymBz_KNL3NaRgHeZvy9XvlM0pPf_wnFDBBBhFXq9_rAgrDBfvJIyqErrKqDejkuS4917xVJfG-yTOmNOhSnbdUfQ0paAtS4Y1j8_nco9qa9ahzqHzB8wZ8oXf7JkPNsm2BcnmssRfvE5iuaAqgQdPJkNg29uU3KphICSrzU7ZZSzYOfdb5cpFrNstfF5Damc5E3Co1FLYqD-ii_6IIbEa1zOnc5Wxz"
          />
        </div>

        {/* Stats Bars */}
        <div className="flex-1 w-full grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-4">
          <div className="flex flex-col gap-1">
            <div className="flex justify-between font-label-caps text-[8px]">
              <span className="text-error">HP</span>
              <span>{hp} / {maxHp}</span>
            </div>
            <div className="h-4 bg-surface border-2 border-black">
              <div className="h-full bg-error transition-all" style={{ width: `${(hp / maxHp) * 100}%` }}></div>
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <div className="flex justify-between font-label-caps text-[8px]">
              <span className="text-primary">HERO POWER</span>
              <span>{lovePower} / 100</span>
            </div>
            <div className="h-4 bg-surface border-2 border-black">
              <div className="h-full bg-primary transition-all" style={{ width: `${lovePower}%` }}></div>
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <div className="flex justify-between font-label-caps text-[8px]">
              <span className="text-tertiary">ENERGY</span>
              <span>{energy} / {maxEnergy}</span>
            </div>
            <div className="h-4 bg-surface border-2 border-black">
              <div className="h-full bg-tertiary transition-all" style={{ width: `${(energy / maxEnergy) * 100}%` }}></div>
            </div>
          </div>

          <div className="flex flex-col justify-end font-label-caps text-[8px] text-on-surface-variant">
            <span className="uppercase">HERO NAME: <span className="text-on-surface font-bold">{heroName}</span></span>
            <span className="uppercase mt-1">CLASS: <span className="text-on-surface font-bold">{heroClass}</span></span>
          </div>
        </div>

        {/* Close Button */}
        <div className="flex-shrink-0">
          <button 
            onClick={() => { audioEngine.playSelect(); onClose(); }}
            className="bg-primary-container text-on-primary-container px-6 py-3 border-4 border-black shadow-[2px_2px_0_0_black] active:translate-y-1 active:shadow-none font-headline-md text-xs cursor-pointer hover:bg-primary"
          >
            CLOSE (I)
          </button>
        </div>
      </footer>
    </div>
  );
};
