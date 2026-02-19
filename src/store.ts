import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Trade, Account, Strategy, Setup, CustomScrip, Page, TradeFilters, ThemeSettings, ExitReasonOption } from './types';
import { generateId } from './types';

const defaultFilters: TradeFilters = {
  dateFrom: '', dateTo: '', scrip: '', strategyId: '', direction: '',
  status: '', accountId: '', segment: '', pnlType: '', tag: '',
};

interface StoreState {
  exitReasons: ExitReasonOption[];
  addExitReason: (r: ExitReasonOption) => void;
  removeExitReason: (value: string) => void;
  currentPage: Page;
  setCurrentPage: (p: Page) => void;
  sidebarOpen: boolean;
  toggleSidebar: () => void;

  trades: Trade[];
  addTrade: (t: Trade) => void;
  updateTrade: (id: string, t: Partial<Trade>) => void;
  deleteTrade: (id: string) => void;

  accounts: Account[];
  activeAccountId: string;
  addAccount: (a: Account) => void;
  updateAccount: (id: string, a: Partial<Account>) => void;
  deleteAccount: (id: string) => void;
  setActiveAccount: (id: string) => void;

  strategies: Strategy[];
  addStrategy: (s: Strategy) => void;
  updateStrategy: (id: string, s: Partial<Strategy>) => void;
  deleteStrategy: (id: string) => void;

  setups: Setup[];
  addSetup: (s: Setup) => void;
  updateSetup: (id: string, s: Partial<Setup>) => void;
  deleteSetup: (id: string) => void;

  customScrips: CustomScrip[];
  addCustomScrip: (s: CustomScrip) => void;
  removeCustomScrip: (id: string) => void;

  filters: TradeFilters;
  setFilters: (f: Partial<TradeFilters>) => void;
  resetFilters: () => void;

  theme: ThemeSettings;
  setTheme: (t: ThemeSettings) => void;

  editingTradeId: string | null;
  setEditingTradeId: (id: string | null) => void;
}

const defaultAccount: Account = {
  id: 'default', name: 'Primary Account', broker: 'Zerodha',
  apiKey: '', apiSecret: '', capital: 100000, isDefault: true, color: '#6366f1',
};

export const useStore = create<StoreState>()(
  persist(
    (set) => ({
      currentPage: 'dashboard',
      exitReasons: [
        { value: 'MANUAL', label: 'Manual Exit', description: 'Closed manually', isDefault: true },
        { value: 'TARGET', label: 'Target Achieved', description: 'Take-profit hit', isDefault: true },
        { value: 'STOPLOSS', label: 'Stoploss Hit', description: 'SL triggered', isDefault: true },
        { value: 'TRAILING', label: 'Trailing SL', description: 'Trailing stop', isDefault: true },
      ],
      addExitReason: (r) => set((s) => ({ exitReasons: [...s.exitReasons, r] })),
      removeExitReason: (value) => set((s) => ({ exitReasons: s.exitReasons.filter((r) => r.value !== value) })),
      setCurrentPage: (p) => set({ currentPage: p }),
      sidebarOpen: true,
      toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),

      trades: [],
      addTrade: (t) => set((s) => ({ trades: [t, ...s.trades] })),
      updateTrade: (id, t) => set((s) => ({
        trades: s.trades.map((tr) => tr.id === id ? { ...tr, ...t } : tr),
      })),
      deleteTrade: (id) => set((s) => ({
        trades: s.trades.filter((tr) => tr.id !== id),
      })),

      accounts: [defaultAccount],
      activeAccountId: 'default',
      addAccount: (a) => set((s) => ({ accounts: [...s.accounts, a] })),
      updateAccount: (id, a) => set((s) => ({
        accounts: s.accounts.map((ac) => ac.id === id ? { ...ac, ...a } : ac),
      })),
      deleteAccount: (id) => set((s) => ({
        accounts: s.accounts.filter((ac) => ac.id !== id),
        activeAccountId: s.activeAccountId === id ? (s.accounts[0]?.id || '') : s.activeAccountId,
      })),
      setActiveAccount: (id) => set({ activeAccountId: id }),

      strategies: [
        { id: generateId(), name: 'Breakout', description: 'Trade breakouts from consolidation zones', rules: ['Wait for volume confirmation', 'Entry above resistance', 'SL below consolidation'], color: '#6366f1', createdAt: new Date().toISOString() },
        { id: generateId(), name: 'VWAP Reversal', description: 'Reversal trades at VWAP', rules: ['Price at VWAP', 'RSI divergence', 'Candle pattern confirmation'], color: '#22c55e', createdAt: new Date().toISOString() },
        { id: generateId(), name: 'Gap & Go', description: 'Trade gap ups/downs with momentum', rules: ['Gap > 1%', 'Volume > 2x average', 'First candle range break'], color: '#f97316', createdAt: new Date().toISOString() },
        { id: generateId(), name: 'Supply & Demand', description: 'Trade from supply/demand zones', rules: ['Fresh zone', 'Strong move away', 'Quick return to zone'], color: '#ec4899', createdAt: new Date().toISOString() },
      ],
      addStrategy: (s) => set((st) => ({ strategies: [...st.strategies, s] })),
      updateStrategy: (id, s) => set((st) => ({
        strategies: st.strategies.map((str) => str.id === id ? { ...str, ...s } : str),
      })),
      deleteStrategy: (id) => set((st) => ({
        strategies: st.strategies.filter((str) => str.id !== id),
      })),

      setups: [],
      addSetup: (s) => set((st) => ({ setups: [...st.setups, s] })),
      updateSetup: (id, s) => set((st) => ({
        setups: st.setups.map((su) => su.id === id ? { ...su, ...s } : su),
      })),
      deleteSetup: (id) => set((st) => ({
        setups: st.setups.filter((su) => su.id !== id),
      })),

      customScrips: [],
      addCustomScrip: (s) => set((st) => ({ customScrips: [...st.customScrips, s] })),
      removeCustomScrip: (id) => set((st) => ({
        customScrips: st.customScrips.filter((cs) => cs.id !== id),
      })),

      filters: defaultFilters,
      setFilters: (f) => set((s) => ({ filters: { ...s.filters, ...f } })),
      resetFilters: () => set({ filters: defaultFilters }),

      theme: {
        mode: 'light',
        custom: {
          primary: '#6366f1',
          background: '#f8fafc',
          surface: '#ffffff',
          text: '#0f172a',
        },
      },
      setTheme: (t) => set({ theme: t }),

      editingTradeId: null,
      setEditingTradeId: (id) => set({ editingTradeId: id }),
    }),
    { name: 'tradevault-storage' }
  )
);
