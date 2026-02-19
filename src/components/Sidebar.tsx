import {
  LayoutDashboard, FileText, PlusCircle, Calendar, Target, Settings,
  ChevronLeft, ChevronRight, TrendingUp, ChevronDown, BarChart3,
} from 'lucide-react';
import { useStore } from '../store';
import type { Page } from '../types';
import { cn } from '../utils/cn';
import { useState } from 'react';

const navItems: { page: Page; label: string; icon: React.ReactNode }[] = [
  { page: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={20} /> },
  { page: 'tradelog', label: 'Trade Log', icon: <FileText size={20} /> },
  { page: 'addtrade', label: 'Add Trade', icon: <PlusCircle size={20} /> },
  { page: 'calendar', label: 'Calendar', icon: <Calendar size={20} /> },
  { page: 'analytics', label: 'Analytics', icon: <BarChart3 size={20} /> },
  { page: 'journal', label: 'Journal', icon: <FileText size={20} /> },
  { page: 'strategies', label: 'Strategies', icon: <Target size={20} /> },
  { page: 'settings', label: 'Settings', icon: <Settings size={20} /> },
];

export function Sidebar() {
  const { currentPage, setCurrentPage, sidebarOpen, toggleSidebar, accounts, activeAccountId, setActiveAccount } = useStore();
  const [accOpen, setAccOpen] = useState(false);
  const activeAcc = accounts.find((a) => a.id === activeAccountId) || accounts[0];

  return (
    <>
      {sidebarOpen && (
        <button
          aria-label="Close sidebar"
          onClick={toggleSidebar}
          className="fixed inset-0 z-30 bg-black/40 backdrop-blur-sm lg:hidden"
        />
      )}
      <aside className={cn(
        'fixed left-0 top-0 z-40 flex h-screen flex-col bg-gradient-to-b from-slate-900 via-slate-900 to-slate-800 text-white transition-all duration-300 ease-in-out shadow-2xl',
        sidebarOpen ? 'w-64 max-lg:translate-x-0' : 'w-[72px] max-lg:-translate-x-full',
        'max-lg:w-64'
      )}>
        {/* Logo */}
        <div className="flex items-center gap-3 border-b border-slate-700/50 px-4 py-5">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 shadow-lg shadow-indigo-500/30">
          <TrendingUp size={22} className="text-white" />
        </div>
        {sidebarOpen && (
          <div className="animate-fade-in">
            <h1 className="text-lg font-bold tracking-tight">TradeVault</h1>
            <p className="text-[10px] font-medium uppercase tracking-widest text-slate-400">Trading Journal</p>
          </div>
        )}
      </div>

      {/* Account Selector */}
      {sidebarOpen && (
        <div className="border-b border-slate-700/50 px-3 py-3 animate-fade-in">
          <button
            onClick={() => setAccOpen(!accOpen)}
            className="flex w-full items-center gap-2 rounded-lg bg-slate-800/80 px-3 py-2.5 text-sm transition-colors hover:bg-slate-700/80"
          >
            <div className="h-2.5 w-2.5 rounded-full shrink-0" style={{ background: activeAcc?.color || '#6366f1' }} />
            <span className="truncate flex-1 text-left font-medium">{activeAcc?.name || 'Account'}</span>
            <ChevronDown size={14} className={cn('transition-transform', accOpen && 'rotate-180')} />
          </button>
          {accOpen && (
            <div className="mt-1.5 animate-scale-in rounded-lg bg-slate-800 p-1 shadow-xl">
              {accounts.map((acc) => (
                <button
                  key={acc.id}
                  onClick={() => { setActiveAccount(acc.id); setAccOpen(false); }}
                  className={cn(
                    'flex w-full items-center gap-2 rounded-md px-3 py-2 text-xs transition-colors',
                    acc.id === activeAccountId ? 'bg-indigo-600/20 text-indigo-300' : 'text-slate-300 hover:bg-slate-700'
                  )}
                >
                  <div className="h-2 w-2 rounded-full" style={{ background: acc.color }} />
                  {acc.name}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {navItems.map((item) => (
          <button
            key={item.page}
            onClick={() => setCurrentPage(item.page)}
            className={cn(
              'group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200',
              currentPage === item.page
                ? 'bg-gradient-to-r from-indigo-600 to-indigo-500 text-white shadow-lg shadow-indigo-600/30'
                : 'text-slate-400 hover:bg-slate-800/60 hover:text-white'
            )}
            title={!sidebarOpen ? item.label : undefined}
          >
            <span className={cn('shrink-0 transition-transform duration-200', currentPage === item.page && 'scale-110')}>
              {item.icon}
            </span>
            {sidebarOpen && <span className="animate-fade-in">{item.label}</span>}
          </button>
        ))}
      </nav>

      {/* Toggle Button */}
      <button
        onClick={toggleSidebar}
        className="mx-3 mb-4 flex items-center justify-center rounded-xl border border-slate-700/50 py-2.5 text-slate-400 transition-all hover:bg-slate-800 hover:text-white"
      >
        {sidebarOpen ? <ChevronLeft size={18} /> : <ChevronRight size={18} />}
      </button>
      </aside>
    </>
  );
}
