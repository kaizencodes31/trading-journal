import { useState } from 'react';
import { Plus, Edit3, Trash2, Save, X, Link2, Database, Users, Tag, Upload, Download } from 'lucide-react';
import { useStore } from '../store';
import { generateId } from '../types';
import type { Account, CustomScrip } from '../types';
import { BROKERS, COLORS } from '../data/stocks';
import { cn } from '../utils/cn';

export function Settings() {
  const { accounts, addAccount, updateAccount, deleteAccount, customScrips, addCustomScrip, removeCustomScrip, trades, theme, setTheme } = useStore();

  const updateThemeMode = (mode: typeof theme.mode) => {
    setTheme({ ...theme, mode });
  };

  const updateCustomTheme = (updates: Partial<typeof theme.custom>) => {
    setTheme({
      mode: 'custom',
      custom: { ...theme.custom, ...updates },
    });
  };
  const [activeTab, setActiveTab] = useState<'accounts' | 'broker' | 'scrips' | 'data' | 'theme'>('accounts');

  // Account form
  const [showAccountForm, setShowAccountForm] = useState(false);
  const [editingAccId, setEditingAccId] = useState<string | null>(null);
  const [accForm, setAccForm] = useState<Omit<Account, 'id'>>({
    name: '', broker: 'Zerodha', apiKey: '', apiSecret: '', capital: 100000, isDefault: false, color: COLORS[0],
  });

  // Scrip form
  const [showScripForm, setShowScripForm] = useState(false);
  const [scripForm, setScripForm] = useState<Omit<CustomScrip, 'id'>>({ symbol: '', name: '' });

  const handleAccountSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!accForm.name) return;
    if (editingAccId) {
      updateAccount(editingAccId, accForm);
    } else {
      addAccount({ id: generateId(), ...accForm });
    }
    setAccForm({ name: '', broker: 'Zerodha', apiKey: '', apiSecret: '', capital: 100000, isDefault: false, color: COLORS[0] });
    setEditingAccId(null);
    setShowAccountForm(false);
  };

  const handleScripSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!scripForm.symbol) return;
    addCustomScrip({ id: generateId(), ...scripForm });
    setScripForm({ symbol: '', name: '' });
    setShowScripForm(false);
  };

  const exportData = () => {
    const state = useStore.getState();
    const data = {
      trades: state.trades,
      accounts: state.accounts,
      strategies: state.strategies,
      setups: state.setups,
      customScrips: state.customScrips,
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tradevault_backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const importData = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const data = JSON.parse(ev.target?.result as string);
        const state = useStore.getState();
        if (data.trades) data.trades.forEach((t: typeof trades[0]) => state.addTrade(t));
        if (data.strategies) data.strategies.forEach((s: Parameters<typeof state.addStrategy>[0]) => state.addStrategy(s));
        if (data.setups) data.setups.forEach((s: Parameters<typeof state.addSetup>[0]) => state.addSetup(s));
        if (data.customScrips) data.customScrips.forEach((s: Parameters<typeof state.addCustomScrip>[0]) => state.addCustomScrip(s));
        alert('Data imported successfully!');
      } catch {
        alert('Invalid file format');
      }
    };
    reader.readAsText(file);
  };

  const tabs = [
    { id: 'accounts' as const, label: 'Accounts', icon: <Users size={16} /> },
    { id: 'broker' as const, label: 'Broker API', icon: <Link2 size={16} /> },
    { id: 'scrips' as const, label: 'Custom Scrips', icon: <Tag size={16} /> },
    { id: 'data' as const, label: 'Data', icon: <Database size={16} /> },
    { id: 'theme' as const, label: 'Theme', icon: <Tag size={16} /> },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 animate-fade-in">Settings</h1>
        <p className="text-sm text-slate-500 animate-fade-in stagger-1">Manage accounts, broker connections, and preferences</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 animate-slide-up stagger-1">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              'flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-all',
              activeTab === tab.id
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200'
                : 'bg-white text-slate-500 border border-slate-200 hover:bg-slate-50'
            )}
          >
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      {/* Accounts Tab */}
      {activeTab === 'accounts' && (
        <div className="animate-fade-in space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-700">Trading Accounts</h2>
            <button onClick={() => { setShowAccountForm(true); setEditingAccId(null); setAccForm({ name: '', broker: 'Zerodha', apiKey: '', apiSecret: '', capital: 100000, isDefault: false, color: COLORS[0] }); }}
              className="flex items-center gap-1.5 rounded-xl bg-indigo-50 px-4 py-2 text-xs font-semibold text-indigo-600 transition hover:bg-indigo-100">
              <Plus size={14} /> Add Account
            </button>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {accounts.map((acc) => (
              <div key={acc.id} className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm transition-all hover:shadow-md">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl text-white text-sm font-bold"
                      style={{ background: acc.color }}>
                      {acc.name.charAt(0)}
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-800">{acc.name}</h3>
                      <p className="text-[10px] text-slate-400">{acc.broker}{acc.isDefault ? ' · Default' : ''}</p>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => { setAccForm({ name: acc.name, broker: acc.broker, apiKey: acc.apiKey, apiSecret: acc.apiSecret, capital: acc.capital, isDefault: acc.isDefault, color: acc.color }); setEditingAccId(acc.id); setShowAccountForm(true); }}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-50 hover:text-indigo-600"><Edit3 size={14} /></button>
                    {accounts.length > 1 && (
                      <button onClick={() => { if (confirm('Delete this account?')) deleteAccount(acc.id); }}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"><Trash2 size={14} /></button>
                    )}
                  </div>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-slate-50 p-3">
                    <p className="text-[10px] font-bold uppercase text-slate-400">Capital</p>
                    <p className="text-sm font-bold text-slate-800 font-mono">₹{acc.capital.toLocaleString('en-IN')}</p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3">
                    <p className="text-[10px] font-bold uppercase text-slate-400">Trades</p>
                    <p className="text-sm font-bold text-slate-800 font-mono">{trades.filter((t) => t.accountId === acc.id).length}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Broker Tab */}
      {activeTab === 'broker' && (
        <div className="animate-fade-in space-y-4">
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
            <h2 className="text-sm font-semibold text-slate-700 mb-4">Broker API Connections</h2>
            <p className="text-xs text-slate-400 mb-6">
              Configure API credentials for auto-importing trades. Currently supported: Zerodha Kite, Angel One, Upstox, Fyers, Dhan.
            </p>
            {accounts.map((acc) => (
              <div key={acc.id} className="mb-4 rounded-xl border border-slate-100 p-4">
                <div className="flex items-center gap-3 mb-4">
                  <div className="h-8 w-8 rounded-lg flex items-center justify-center text-white text-xs font-bold" style={{ background: acc.color }}>{acc.name.charAt(0)}</div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-700">{acc.name}</h3>
                    <p className="text-[10px] text-slate-400">{acc.broker}</p>
                  </div>
                  <span className={cn('ml-auto text-[10px] font-bold px-2 py-1 rounded-full',
                    acc.apiKey ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-400'
                  )}>{acc.apiKey ? 'Connected' : 'Not Connected'}</span>
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  <div>
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">API Key</label>
                    <input
                      type="password" value={acc.apiKey} placeholder="Enter API key..."
                      onChange={(e) => updateAccount(acc.id, { apiKey: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 outline-none" />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">API Secret</label>
                    <input
                      type="password" value={acc.apiSecret} placeholder="Enter API secret..."
                      onChange={(e) => updateAccount(acc.id, { apiSecret: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 outline-none" />
                  </div>
                </div>
              </div>
            ))}
            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4">
              <p className="text-xs text-amber-700 font-medium">⚠️ Note: API credentials are stored locally in your browser. For full broker integration, a backend server is required to securely handle API authentication and trade fetching.</p>
            </div>
          </div>
        </div>
      )}

      {/* Custom Scrips Tab */}
      {activeTab === 'scrips' && (
        <div className="animate-fade-in space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-700">Custom Scrips</h2>
            <button onClick={() => setShowScripForm(true)}
              className="flex items-center gap-1.5 rounded-xl bg-indigo-50 px-4 py-2 text-xs font-semibold text-indigo-600 transition hover:bg-indigo-100">
              <Plus size={14} /> Add Scrip
            </button>
          </div>
          <p className="text-xs text-slate-400">Add scrips not found in the default NSE F&O list. These will appear in the scrip search when adding trades.</p>

          {customScrips.length > 0 ? (
            <div className="rounded-2xl border border-slate-100 bg-white shadow-sm overflow-hidden">
              {customScrips.map((scrip) => (
                <div key={scrip.id} className="flex items-center justify-between border-b border-slate-50 px-5 py-3 hover:bg-slate-50 transition">
                  <div>
                    <span className="text-sm font-bold text-slate-800">{scrip.symbol}</span>
                    <span className="ml-2 text-xs text-slate-400">{scrip.name}</span>
                  </div>
                  <button onClick={() => removeCustomScrip(scrip.id)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"><Trash2 size={14} /></button>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-12 text-center">
              <Tag size={32} className="mx-auto text-slate-300 mb-2" />
              <p className="text-sm text-slate-400">No custom scrips added yet</p>
            </div>
          )}
        </div>
      )}

      {/* Theme Tab */}
      {activeTab === 'theme' && (
        <div className="animate-fade-in space-y-4">
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
            <h2 className="text-sm font-semibold text-slate-700 mb-4">Theme & Appearance</h2>
            <div className="grid gap-4 md:grid-cols-3">
              {(['light', 'dark', 'custom'] as const).map((mode) => (
                <button
                  key={mode}
                  onClick={() => updateThemeMode(mode)}
                  className={cn(
                    'rounded-2xl border p-4 text-left transition hover:shadow-md',
                    theme.mode === mode ? 'border-indigo-400 bg-indigo-50' : 'border-slate-200 bg-white'
                  )}
                >
                  <div className={cn('h-10 w-full rounded-xl mb-3',
                    mode === 'light' ? 'bg-slate-100' : mode === 'dark' ? 'bg-slate-900' : 'bg-gradient-to-r from-indigo-500 to-purple-500'
                  )} />
                  <p className="text-sm font-semibold text-slate-700 capitalize">{mode} Mode</p>
                  <p className="text-[10px] text-slate-400">{mode === 'custom' ? 'Personalized colors' : 'System-like preset'}</p>
                </button>
              ))}
            </div>

            <div className="mt-6 rounded-2xl border border-slate-100 bg-slate-50 p-4">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-sm font-semibold text-slate-700">Custom Theme</h3>
                  <p className="text-[10px] text-slate-400">Adjust colors for your personal style</p>
                </div>
                <span className="text-[10px] font-semibold text-indigo-500">Auto-applies</span>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Primary</label>
                  <div className="mt-1 flex items-center gap-2">
                    <input type="color" value={theme.custom.primary}
                      onChange={(e) => updateCustomTheme({ primary: e.target.value })}
                      className="h-10 w-12 rounded-lg border border-slate-200" />
                    <input value={theme.custom.primary} onChange={(e) => updateCustomTheme({ primary: e.target.value })}
                      className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono" />
                  </div>
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Background</label>
                  <div className="mt-1 flex items-center gap-2">
                    <input type="color" value={theme.custom.background}
                      onChange={(e) => updateCustomTheme({ background: e.target.value })}
                      className="h-10 w-12 rounded-lg border border-slate-200" />
                    <input value={theme.custom.background} onChange={(e) => updateCustomTheme({ background: e.target.value })}
                      className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono" />
                  </div>
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Surface</label>
                  <div className="mt-1 flex items-center gap-2">
                    <input type="color" value={theme.custom.surface}
                      onChange={(e) => updateCustomTheme({ surface: e.target.value })}
                      className="h-10 w-12 rounded-lg border border-slate-200" />
                    <input value={theme.custom.surface} onChange={(e) => updateCustomTheme({ surface: e.target.value })}
                      className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono" />
                  </div>
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Text</label>
                  <div className="mt-1 flex items-center gap-2">
                    <input type="color" value={theme.custom.text}
                      onChange={(e) => updateCustomTheme({ text: e.target.value })}
                      className="h-10 w-12 rounded-lg border border-slate-200" />
                    <input value={theme.custom.text} onChange={(e) => updateCustomTheme({ text: e.target.value })}
                      className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono" />
                  </div>
                </div>
              </div>
              <p className="mt-3 text-[10px] text-slate-400">Custom theme auto-switches the app to Custom mode.</p>
            </div>
          </div>
        </div>
      )}

      {/* Data Tab */}
      {activeTab === 'data' && (
        <div className="animate-fade-in space-y-4">
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
            <h2 className="text-sm font-semibold text-slate-700 mb-4">Data Management</h2>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-slate-100 p-5">
                <div className="flex items-center gap-3 mb-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50"><Download size={20} className="text-emerald-600" /></div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-800">Export Data</h3>
                    <p className="text-[10px] text-slate-400">Download all data as JSON backup</p>
                  </div>
                </div>
                <button onClick={exportData}
                  className="w-full rounded-xl bg-emerald-50 py-2.5 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-100">
                  Export Backup
                </button>
              </div>
              <div className="rounded-xl border border-slate-100 p-5">
                <div className="flex items-center gap-3 mb-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50"><Upload size={20} className="text-indigo-600" /></div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-800">Import Data</h3>
                    <p className="text-[10px] text-slate-400">Restore from JSON backup file</p>
                  </div>
                </div>
                <label className="flex w-full cursor-pointer items-center justify-center rounded-xl bg-indigo-50 py-2.5 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-100">
                  Import Backup
                  <input type="file" accept=".json" onChange={importData} className="hidden" />
                </label>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-4 gap-3">
              <div className="rounded-xl bg-slate-50 p-3 text-center">
                <p className="text-lg font-bold text-slate-800 font-mono">{trades.length}</p>
                <p className="text-[10px] text-slate-400 font-medium">Trades</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 text-center">
                <p className="text-lg font-bold text-slate-800 font-mono">{accounts.length}</p>
                <p className="text-[10px] text-slate-400 font-medium">Accounts</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 text-center">
                <p className="text-lg font-bold text-slate-800 font-mono">{useStore.getState().strategies.length}</p>
                <p className="text-[10px] text-slate-400 font-medium">Strategies</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 text-center">
                <p className="text-lg font-bold text-slate-800 font-mono">{customScrips.length}</p>
                <p className="text-[10px] text-slate-400 font-medium">Custom Scrips</p>
              </div>
            </div>
          </div>

          {/* Danger Zone */}
          <div className="rounded-2xl border border-red-200 bg-red-50/50 p-6">
            <h3 className="text-sm font-bold text-red-700 mb-2">Danger Zone</h3>
            <p className="text-xs text-red-500 mb-4">These actions are irreversible. Make sure to export your data first.</p>
            <button
              onClick={() => { if (confirm('Are you sure you want to delete ALL trades? This cannot be undone.')) { trades.forEach((t) => useStore.getState().deleteTrade(t.id)); } }}
              className="rounded-xl border border-red-300 bg-white px-4 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50">
              Delete All Trades
            </button>
          </div>
        </div>
      )}

      {/* Account Form Modal */}
      {showAccountForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm animate-fade-in" onClick={() => setShowAccountForm(false)}>
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl animate-scale-in mx-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-slate-900">{editingAccId ? 'Edit Account' : 'New Account'}</h2>
              <button onClick={() => setShowAccountForm(false)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"><X size={18} /></button>
            </div>
            <form onSubmit={handleAccountSubmit} className="space-y-4">
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Account Name *</label>
                <input value={accForm.name} onChange={(e) => setAccForm({ ...accForm, name: e.target.value })} placeholder="e.g., Main Trading A/C"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 outline-none" />
              </div>
              <div className="grid gap-4 grid-cols-2">
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Broker</label>
                  <select value={accForm.broker} onChange={(e) => setAccForm({ ...accForm, broker: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 outline-none bg-white">
                    {BROKERS.map((b) => <option key={b} value={b}>{b}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Capital</label>
                  <input type="number" value={accForm.capital || ''} onChange={(e) => setAccForm({ ...accForm, capital: Number(e.target.value) })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-mono focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 outline-none" />
                </div>
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Color</label>
                <div className="mt-1 flex gap-2 flex-wrap">
                  {COLORS.map((c) => (
                    <button key={c} type="button" onClick={() => setAccForm({ ...accForm, color: c })}
                      className={cn('h-7 w-7 rounded-full transition-transform', accForm.color === c && 'ring-2 ring-offset-2 ring-indigo-500 scale-110')}
                      style={{ background: c }} />
                  ))}
                </div>
              </div>
              <label className="flex items-center gap-2 text-sm text-slate-600">
                <input type="checkbox" checked={accForm.isDefault} onChange={(e) => setAccForm({ ...accForm, isDefault: e.target.checked })}
                  className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500" />
                Set as default account
              </label>
              <button type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-200">
                <Save size={16} /> {editingAccId ? 'Update' : 'Create'} Account
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Scrip Form Modal */}
      {showScripForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm animate-fade-in" onClick={() => setShowScripForm(false)}>
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl animate-scale-in mx-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-slate-900">Add Custom Scrip</h2>
              <button onClick={() => setShowScripForm(false)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"><X size={18} /></button>
            </div>
            <form onSubmit={handleScripSubmit} className="space-y-4">
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Symbol *</label>
                <input value={scripForm.symbol} onChange={(e) => setScripForm({ ...scripForm, symbol: e.target.value.toUpperCase() })} placeholder="e.g., NEWSTOCK"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 outline-none" />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Full Name</label>
                <input value={scripForm.name} onChange={(e) => setScripForm({ ...scripForm, name: e.target.value })} placeholder="e.g., New Stock Ltd"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 outline-none" />
              </div>
              <button type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 py-2.5 text-sm font-semibold text-white shadow-lg">
                <Save size={16} /> Add Scrip
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
