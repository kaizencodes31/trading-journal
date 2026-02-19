export type ExitReason = 'MANUAL' | 'TARGET' | 'STOPLOSS' | 'TRAILING' | (string & {});

export interface ExitReasonOption {
  value: ExitReason;
  label: string;
  description?: string;
  isDefault?: boolean;
}

export type ThemeMode = 'light' | 'dark' | 'custom';

export interface ThemeSettings {
  mode: ThemeMode;
  custom: {
    primary: string;
    background: string;
    surface: string;
    text: string;
  };
}

export interface Trade {
  id: string;
  date: string;
  scrip: string;
  segment: 'EQUITY' | 'FUTURES' | 'OPTIONS';
  optionType?: 'CE' | 'PE';
  strikePrice?: number;
  direction: 'LONG' | 'SHORT';
  entryPrice: number;
  exitPrice: number;
  quantity: number;
  entryTime: string;
  exitTime: string;
  strategyId: string;
  setupId?: string;
  exitReason: ExitReason;
  charges: number;
  notes: string;
  tags: string[];
  accountId: string;
  status: 'OPEN' | 'CLOSED';
  rating: number;
  emotion: string;
}

export interface Account {
  id: string;
  name: string;
  broker: string;
  apiKey: string;
  apiSecret: string;
  capital: number;
  isDefault: boolean;
  color: string;
}

export interface Strategy {
  id: string;
  name: string;
  description: string;
  rules: string[];
  color: string;
  createdAt: string;
}

export interface Setup {
  id: string;
  name: string;
  strategyId: string;
  description: string;
}

export interface CustomScrip {
  id: string;
  symbol: string;
  name: string;
}

export type Page = 'dashboard' | 'tradelog' | 'addtrade' | 'calendar' | 'analytics' | 'strategies' | 'journal' | 'settings';

export interface TradeFilters {
  dateFrom: string;
  dateTo: string;
  scrip: string;
  strategyId: string;
  direction: string;
  status: string;
  accountId: string;
  segment: string;
  pnlType: string;
  tag: string;
}

export type TradeOutcome = 'win' | 'loss' | 'neutral';

export function getNetPnl(t: Trade): number {
  const raw = t.direction === 'LONG'
    ? (t.exitPrice - t.entryPrice) * t.quantity
    : (t.entryPrice - t.exitPrice) * t.quantity;
  return raw - (t.charges || 0);
}

export function getTradeOutcome(t: Trade): TradeOutcome {
  switch (t.exitReason) {
    case 'TARGET':
      return 'win';
    case 'STOPLOSS':
      return 'loss';
    case 'TRAILING':
    case 'MANUAL':
    default:
      return 'neutral';
  }
}

export function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
}
