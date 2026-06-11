import { create } from 'zustand';

export interface InventoryItem {
  id: string;
  name: string;
  description: string;
  category: 'Quest Items' | 'Food' | 'Power Ups' | 'Magic Items' | 'Keys';
  icon: string;
  count: number;
  rarity?: 'COMMON' | 'RARE' | 'LEGENDARY';
  effectValue?: number;
}

export interface GameSettings {
  mute: boolean;
  musicVolume: number;
  sfxVolume: number;
  crtEnabled: boolean;
  vibration: boolean;
  shake: boolean;
}

export interface GameState {
  heroName: string;
  heroClass: string;
  heroLevel: number;
  hp: number;
  maxHp: number;
  energy: number;
  maxEnergy: number;
  lovePower: number;
  score: number;
  focus: number;
  inventory: InventoryItem[];
  lettersCollected: number;
  heartsCollected: number;
  keysCollected: number;
  bossesDefeated: string[];
  currentScreen: string; // 'TitleScreen', 'HeroCustomization', 'WorldMap', 'Level1ManCave', 'Level2Forest', 'Level3ChaosCity', 'Level4Castle', 'Boss1Screen', 'Boss2Screen', 'Boss3Screen', 'FinalBossScreen', 'FinalCutscene', 'ResultsScreen'
  currentLevel: number;
  unlockedLevels: number[]; // [1, 2, 3, 4]
  playTime: number; // in seconds
  settings: GameSettings;
  achievements: string[];

  // Actions
  setHero: (name: string, heroClass: string) => void;
  updateStats: (stats: Partial<Omit<GameState, 'settings' | 'inventory'>>) => void;
  addItem: (item: Omit<InventoryItem, 'count'> & { count?: number }) => void;
  removeItem: (itemId: string, count?: number) => void;
  useItem: (itemId: string) => void;
  completeLevel: (levelId: number) => void;
  defeatBoss: (bossId: string) => void;
  setScreen: (screenName: string) => void;
  updateSettings: (settings: Partial<GameSettings>) => void;
  unlockAchievement: (id: string) => void;
  incrementPlayTime: () => void;
  resetGame: () => void;
  saveGame: () => void;
  loadGame: () => boolean;
}

const DEFAULT_STATE = {
  heroName: 'ARTHUR',
  heroClass: 'THE ROMANTIC',
  heroLevel: 1,
  hp: 150,
  maxHp: 150,
  energy: 100,
  maxEnergy: 100,
  lovePower: 80,
  score: 1240,
  focus: 100,
  inventory: [
    {
      id: 'letter',
      name: 'MAGIC LETTER',
      description: 'A mysterious note written in neon ink. It glows with ancient power. Restores +20 HP.',
      category: 'Magic Items' as const,
      icon: 'mail',
      count: 1,
      rarity: 'RARE' as const,
      effectValue: 20
    },
    {
      id: 'choco',
      name: 'CHOCOLATE',
      description: 'Sweet retro pixels. Restores +15 HP and boosts Hero Power.',
      category: 'Food' as const,
      icon: 'cake',
      count: 1,
      rarity: 'COMMON' as const,
      effectValue: 15
    },
    {
      id: 'map',
      name: 'KINGDOM MAP',
      description: 'An ancient top-down retro path finder to find your way.',
      category: 'Quest Items' as const,
      icon: 'map',
      count: 1,
      rarity: 'COMMON' as const
    },
    {
      id: 'soda',
      name: 'ENERGY DRINK',
      description: 'Carbonated lightning in a red can. Boosts Energy by +40.',
      category: 'Power Ups' as const,
      icon: 'local_bar',
      count: 1,
      rarity: 'COMMON' as const,
      effectValue: 40
    }
  ],
  lettersCollected: 0,
  heartsCollected: 0,
  keysCollected: 0,
  bossesDefeated: [],
  currentScreen: 'TitleScreen',
  currentLevel: 1,
  unlockedLevels: [1],
  playTime: 0,
  settings: {
    mute: false,
    musicVolume: 70,
    sfxVolume: 80,
    crtEnabled: true,
    vibration: true,
    shake: true,
  },
  achievements: [],
};

export const useGameStore = create<GameState>((set, get) => ({
  ...DEFAULT_STATE,

  setHero: (name, heroClass) => {
    let startingHp = 150;
    let startingLove = 80;
    let startingFocus = 100;

    if (heroClass === 'THE SPEEDRUNNER') {
      startingHp = 120;
      startingLove = 50;
      startingFocus = 80;
    }

    set({
      heroName: name.toUpperCase() || 'ARTHUR',
      heroClass: heroClass || 'THE ROMANTIC',
      hp: startingHp,
      maxHp: startingHp,
      lovePower: startingLove,
      focus: startingFocus,
      currentScreen: 'WorldMap',
    });
    get().saveGame();
  },

  updateStats: (stats) => {
    set((state) => ({ ...state, ...stats }));
  },

  addItem: (item) => {
    set((state) => {
      const existing = state.inventory.find((i) => i.id === item.id);
      if (existing) {
        return {
          inventory: state.inventory.map((i) =>
            i.id === item.id ? { ...i, count: i.count + (item.count || 1) } : i
          ),
        };
      }
      return {
        inventory: [...state.inventory, { ...item, count: item.count || 1 }],
      };
    });
  },

  removeItem: (itemId, count = 1) => {
    set((state) => {
      const existing = state.inventory.find((i) => i.id === itemId);
      if (!existing) return state;
      if (existing.count <= count) {
        return {
          inventory: state.inventory.filter((i) => i.id !== itemId),
        };
      }
      return {
        inventory: state.inventory.map((i) =>
          i.id === itemId ? { ...i, count: i.count - count } : i
        ),
      };
    });
  },

  useItem: (itemId) => {
    const item = get().inventory.find((i) => i.id === itemId);
    if (!item) return;

    if (item.category === 'Food' || item.category === 'Magic Items' || item.category === 'Power Ups') {
      const hpBoost = item.effectValue || 0;
      set((state) => {
        let nextHp = state.hp;
        let nextEnergy = state.energy;
        let nextFocus = state.focus;

        if (item.category === 'Food' || item.category === 'Magic Items') {
          nextHp = Math.min(state.maxHp, state.hp + hpBoost);
        } else if (item.category === 'Power Ups') {
          nextEnergy = Math.min(state.maxEnergy, state.energy + hpBoost);
          nextFocus = Math.min(100, state.focus + 20);
        }

        return {
          hp: nextHp,
          energy: nextEnergy,
          focus: nextFocus,
          inventory: state.inventory
            .map((i) => (i.id === itemId ? { ...i, count: i.count - 1 } : i))
            .filter((i) => i.count > 0),
        };
      });
    }
  },

  completeLevel: (levelId) => {
    set((state) => {
      const nextLevel = levelId + 1;
      const nextUnlocked = Array.from(new Set([...state.unlockedLevels, nextLevel]));
      return {
        unlockedLevels: nextUnlocked,
        currentScreen: 'WorldMap',
        score: state.score + 500,
      };
    });
    get().saveGame();
  },

  defeatBoss: (bossId) => {
    set((state) => {
      const updatedBosses = Array.from(new Set([...state.bossesDefeated, bossId]));
      const nextKeys = state.keysCollected + 1;
      
      // Let's add the key to inventory
      const keyColors = ['BLUE KEY', 'PURPLE KEY', 'GOLD KEY'];
      const keyColor = keyColors[state.keysCollected] || 'GOLD KEY';
      
      const newKeyItem: InventoryItem = {
        id: `key_${bossId}`,
        name: keyColor,
        description: `A heavy metal key collected from defeating the ${bossId}. Opens the main castle gate.`,
        category: 'Keys',
        icon: 'key',
        count: 1,
        rarity: 'LEGENDARY'
      };

      return {
        bossesDefeated: updatedBosses,
        keysCollected: nextKeys,
        inventory: [...state.inventory, newKeyItem],
        score: state.score + 1000,
        currentScreen: 'WorldMap'
      };
    });
    get().saveGame();
  },

  setScreen: (screenName) => {
    set({ currentScreen: screenName });
  },

  updateSettings: (newSettings) => {
    set((state) => ({
      settings: { ...state.settings, ...newSettings },
    }));
  },

  unlockAchievement: (id) => {
    set((state) => {
      if (state.achievements.includes(id)) return state;
      return {
        achievements: [...state.achievements, id],
        score: state.score + 250
      };
    });
  },

  incrementPlayTime: () => {
    set((state) => ({ playTime: state.playTime + 1 }));
  },

  resetGame: () => {
    set({
      ...DEFAULT_STATE,
      inventory: [
        {
          id: 'letter',
          name: 'MAGIC LETTER',
          description: 'A mysterious note written in neon ink. It glows with ancient power. Restores +20 HP.',
          category: 'Magic Items',
          icon: 'mail',
          count: 1,
          rarity: 'RARE',
          effectValue: 20
        },
        {
          id: 'choco',
          name: 'CHOCOLATE',
          description: 'Sweet retro pixels. Restores +15 HP and boosts Hero Power.',
          category: 'Food',
          icon: 'cake',
          count: 1,
          rarity: 'COMMON',
          effectValue: 15
        },
        {
          id: 'map',
          name: 'KINGDOM MAP',
          description: 'An ancient top-down retro path finder to find your way.',
          category: 'Quest Items',
          icon: 'map',
          count: 1,
          rarity: 'COMMON'
        },
        {
          id: 'soda',
          name: 'ENERGY DRINK',
          description: 'Carbonated lightning in a red can. Boosts Energy by +40.',
          category: 'Power Ups',
          icon: 'local_bar',
          count: 1,
          rarity: 'COMMON',
          effectValue: 40
        }
      ],
      bossesDefeated: [],
      unlockedLevels: [1],
      achievements: []
    });
    localStorage.removeItem('pixel_love_rescue_save');
  },

  saveGame: () => {
    const state = get();
    const saveData = {
      heroName: state.heroName,
      heroClass: state.heroClass,
      heroLevel: state.heroLevel,
      hp: state.hp,
      maxHp: state.maxHp,
      energy: state.energy,
      maxEnergy: state.maxEnergy,
      lovePower: state.lovePower,
      score: state.score,
      focus: state.focus,
      inventory: state.inventory,
      lettersCollected: state.lettersCollected,
      heartsCollected: state.heartsCollected,
      keysCollected: state.keysCollected,
      bossesDefeated: state.bossesDefeated,
      unlockedLevels: state.unlockedLevels,
      playTime: state.playTime,
      achievements: state.achievements,
      settings: state.settings,
    };
    try {
      localStorage.setItem('pixel_love_rescue_save', JSON.stringify(saveData));
    } catch (e) {
      console.error('Failed to auto-save game:', e);
    }
  },

  loadGame: () => {
    try {
      const saved = localStorage.getItem('pixel_love_rescue_save');
      if (saved) {
        const parsed = JSON.parse(saved);
        set(parsed);
        return true;
      }
    } catch (e) {
      console.error('Failed to load saved game:', e);
    }
    return false;
  },
}));
