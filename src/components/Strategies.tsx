import { useState, useMemo } from 'react';
import { Plus, Edit3, Trash2, Target, TrendingUp, X, Save, ChevronDown, ChevronRight } from 'lucide-react';
import { useStore } from '../store';
import { generateId, getNetPnl } from '../types';
import type { Strategy, Setup } from '../types';
import { COLORS } from '../data/stocks';
import { cn } from '../utils/cn';

export function Strategies() {
  const { strategies, addStrategy, updateStrategy, deleteStrategy, setups, addSetup, updateSetup, deleteSetup, trades } = useStore();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Omit<Strategy, 'id' | 'createdAt'>>({ name: '', description: '', rules: [''], color: COLORS[0] });
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showSetupForm, setShowSetupForm] = useState(false);
  const [setupForm, setSetupForm] = useState<Omit<Setup, 'id'>>({ name: '', strategyId: '', description: '' });
  const [editingSetupId, setEditingSetupId] = useState<string | null>(null);
  const [ruleInput, setRuleInput] = useState('');

  const closedTrades = useMemo(() => trades.filter((t) => t.status === 'CLOSED'), [trades]);

  const stratStats = useMemo(() => {
    const map: Record<string, { total: number; wins: number; losses: number; rated: number; pnl: number; avgPnl: number }> = {};
    strategies.forEach((s) => {
      const sTrades = closedTrades.filter((t) => t.strategyId === s.id);
      const wins = sTrades.filter((t) => t.exitReason === 'TARGET').length;
      const losses = sTrades.filter((t) => t.exitReason === 'STOPLOSS').length;
      const rated = wins + losses;
      const pnl = sTrades.reduce((acc, t) => acc + getNetPnl(t), 0);
      map[s.id] = { total: sTrades.length, wins, losses, rated, pnl, avgPnl: sTrades.length ? pnl / sTrades.length : 0 };
    });
    return map;
  }, [closedTrades, strategies]);

  const startEdit = (s: Strategy) => {
    setForm({ name: s.name, description: s.description, rules: s.rules, color: s.color });
    setEditingId(s.id);
    setShowForm(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name) return;
    const cleanRules = form.rules.filter((r) => r.trim());
    if (editingId) {
      updateStrategy(editingId, { ...form, rules: cleanRules });
    } else {
      addStrategy({ id: generateId(), ...form, rules: cleanRules, createdAt: new Date().toISOString() });
    }
    setForm({ name: '', description: '', rules: [''], color: COLORS[0] });
    setEditingId(null);
    setShowForm(false);
  };

  const handleSetupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!setupForm.name) return;
    if (editingSetupId) {
      updateSetup(editingSetupId, setupForm);
    } else {
      addSetup({ id: generateId(), ...setupForm });
    }
    setSetupForm({ name: '', strategyId: '', description: '' });
    setEditingSetupId(null);
    setShowSetupForm(false);
  };

  const addRule = () => {
    if (ruleInput.trim()) {
      setForm({ ...form, rules: [...form.rules, ruleInput.trim()] });
      setRuleInput('');
    }
  };

  const removeRule = (idx: number) => {
    setForm({ ...form, rules: form.rules.filter((_, i) => i !== idx) });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 animate-fade-in">Strategies & Setups</h1>
          <p className="text-sm text-slate-500 animate-fade-in stagger-1">Manage your trading strategies and track win rates</p>
        </div>
        <button
          onClick={() => { setShowForm(true); setEditingId(null); setForm({ name: '', description: '', rules: [''], color: COLORS[0] }); }}
          className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-200 transition-all hover:shadow-xl active:scale-95"
        >
          <Plus size={16} /> New Strategy
        </button>
      </div>

      {/* Strategy Form Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm animate-fade-in" onClick={() => setShowForm(false)}>
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl animate-scale-in mx-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-slate-900">{editingId ? 'Edit Strategy' : 'New Strategy'}</h2>
              <button onClick={() => setShowForm(false)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"><X size={18} /></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Name *</label>
                <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g., Breakout"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 outline-none" />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Description</label>
                <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} placeholder="Describe your strategy..."
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 outline-none resize-none" />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Color</label>
                <div className="mt-1 flex gap-2 flex-wrap">
                  {COLORS.map((c) => (
                    <button key={c} type="button" onClick={() => setForm({ ...form, color: c })}
                      className={cn('h-7 w-7 rounded-full transition-transform', form.color === c && 'ring-2 ring-offset-2 ring-indigo-500 scale-110')}
                      style={{ background: c }} />
                  ))}
                </div>
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Rules / Checklist</label>
                <div className="space-y-1.5 mt-1">
                  {form.rules.map((rule, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <span className="text-xs text-slate-300 w-5">{idx + 1}.</span>
                      <span className="flex-1 text-sm text-slate-700">{rule}</span>
                      <button type="button" onClick={() => removeRule(idx)} className="text-slate-300 hover:text-red-500"><X size={14} /></button>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2 mt-2">
                  <input value={ruleInput} onChange={(e) => setRuleInput(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addRule(); } }}
                    placeholder="Add a rule..."
                    className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 outline-none" />
                  <button type="button" onClick={addRule}
                    className="rounded-xl bg-slate-100 px-3 text-slate-500 hover:bg-slate-200"><Plus size={16} /></button>
                </div>
              </div>
              <button type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-200 transition-all hover:shadow-xl active:scale-[0.98]">
                <Save size={16} /> {editingId ? 'Update Strategy' : 'Create Strategy'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Setup Form Modal */}
      {showSetupForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm animate-fade-in" onClick={() => setShowSetupForm(false)}>
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl animate-scale-in mx-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-slate-900">{editingSetupId ? 'Edit Setup' : 'New Setup'}</h2>
              <button onClick={() => setShowSetupForm(false)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"><X size={18} /></button>
            </div>
            <form onSubmit={handleSetupSubmit} className="space-y-4">
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Setup Name *</label>
                <input value={setupForm.name} onChange={(e) => setSetupForm({ ...setupForm, name: e.target.value })} placeholder="e.g., Morning Breakout"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 outline-none" />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Description</label>
                <textarea value={setupForm.description} onChange={(e) => setSetupForm({ ...setupForm, description: e.target.value })} rows={2}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 outline-none resize-none" />
              </div>
              <button type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 py-2.5 text-sm font-semibold text-white shadow-lg">
                <Save size={16} /> {editingSetupId ? 'Update' : 'Create'} Setup
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Strategy Cards */}
      <div className="space-y-4">
        {strategies.map((s, idx) => {
          const stat = stratStats[s.id] || { total: 0, wins: 0, losses: 0, rated: 0, pnl: 0, avgPnl: 0 };
          const winRate = stat.rated ? Math.round((stat.wins / stat.rated) * 100) : 0;
          const isExpanded = expandedId === s.id;
          const stratSetups = setups.filter((su) => su.strategyId === s.id);

          return (
            <div key={s.id}
              className={cn('animate-slide-up rounded-2xl border border-slate-100 bg-white shadow-sm transition-all hover:shadow-md', `stagger-${Math.min(idx + 1, 6)}`)}
            >
              <div className="p-5">
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-4">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl" style={{ background: s.color + '15' }}>
                      <Target size={20} style={{ color: s.color }} />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-slate-800">{s.name}</h3>
                      <p className="text-xs text-slate-500 mt-0.5">{s.description}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button onClick={() => startEdit(s)} className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-50 hover:text-indigo-600">
                      <Edit3 size={15} />
                    </button>
                    <button onClick={() => { if (confirm('Delete this strategy?')) deleteStrategy(s.id); }}
                      className="rounded-lg p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-600">
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>

                {/* Stats */}
                <div className="mt-4 grid grid-cols-4 gap-3">
                  <div className="rounded-xl bg-slate-50 p-3">
                    <p className="text-[10px] font-bold uppercase text-slate-400">Trades</p>
                    <p className="text-lg font-bold text-slate-800 font-mono">{stat.total}</p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3">
                    <p className="text-[10px] font-bold uppercase text-slate-400">Win Rate</p>
                    <p className={cn('text-lg font-bold font-mono', winRate >= 50 ? 'text-emerald-600' : 'text-red-500')}>{winRate}%</p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3">
                    <p className="text-[10px] font-bold uppercase text-slate-400">Total P&L</p>
                    <p className={cn('text-lg font-bold font-mono', stat.pnl >= 0 ? 'text-emerald-600' : 'text-red-500')}>₹{Math.round(stat.pnl).toLocaleString('en-IN')}</p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3">
                    <p className="text-[10px] font-bold uppercase text-slate-400">Avg P&L</p>
                    <p className={cn('text-lg font-bold font-mono', stat.avgPnl >= 0 ? 'text-emerald-600' : 'text-red-500')}>₹{Math.round(stat.avgPnl).toLocaleString('en-IN')}</p>
                  </div>
                </div>

                {/* Win Rate Bar */}
                {stat.total > 0 && (
                  <div className="mt-3">
                    <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div className="h-full rounded-full transition-all duration-700" style={{ width: `${winRate}%`, background: s.color }} />
                    </div>
                  </div>
                )}

                {/* Rules */}
                {s.rules.length > 0 && (
                  <div className="mt-4">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">Rules / Checklist</p>
                    <div className="flex flex-wrap gap-2">
                      {s.rules.map((rule, i) => (
                        <span key={i} className="rounded-lg bg-indigo-50 px-2.5 py-1 text-[10px] font-medium text-indigo-600">{rule}</span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Setups Expansion */}
              <div className="border-t border-slate-50">
                <button
                  onClick={() => setExpandedId(isExpanded ? null : s.id)}
                  className="flex w-full items-center justify-between px-5 py-3 text-xs font-semibold text-slate-500 hover:bg-slate-50 transition"
                >
                  <span className="flex items-center gap-1.5">
                    {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                    Setups ({stratSetups.length})
                  </span>
                  <button type="button" onClick={(e) => { e.stopPropagation(); setSetupForm({ name: '', strategyId: s.id, description: '' }); setEditingSetupId(null); setShowSetupForm(true); }}
                    className="flex items-center gap-1 rounded-lg bg-indigo-50 px-2 py-1 text-[10px] font-medium text-indigo-600 hover:bg-indigo-100">
                    <Plus size={12} /> Add Setup
                  </button>
                </button>
                {isExpanded && (
                  <div className="px-5 pb-4 space-y-2 animate-fade-in">
                    {stratSetups.length === 0 ? (
                      <p className="text-xs text-slate-300 py-2">No setups yet</p>
                    ) : (
                      stratSetups.map((su) => {
                        const suTrades = trades.filter((t) => t.setupId === su.id && t.status === 'CLOSED');
                        const suWins = suTrades.filter((t) => t.exitReason === 'TARGET').length;
                        const suLosses = suTrades.filter((t) => t.exitReason === 'STOPLOSS').length;
                        const suRated = suWins + suLosses;
                        const suWinRate = suRated ? Math.round((suWins / suRated) * 100) : 0;
                        return (
                          <div key={su.id} className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
                            <div>
                              <p className="text-sm font-semibold text-slate-700">{su.name}</p>
                              {su.description && <p className="text-[10px] text-slate-400 mt-0.5">{su.description}</p>}
                            </div>
                            <div className="flex items-center gap-4">
                              <div className="text-right">
                                <p className="text-xs font-bold text-slate-600">{suTrades.length} trades</p>
                                <p className={cn('text-[10px] font-bold', suWinRate >= 50 ? 'text-emerald-600' : 'text-red-500')}>{suWinRate}% WR</p>
                              </div>
                              <div className="flex gap-1">
                                <button onClick={() => { setSetupForm({ name: su.name, strategyId: su.strategyId, description: su.description }); setEditingSetupId(su.id); setShowSetupForm(true); }}
                                  className="rounded-lg p-1.5 text-slate-400 hover:bg-white hover:text-indigo-600"><Edit3 size={13} /></button>
                                <button onClick={() => deleteSetup(su.id)}
                                  className="rounded-lg p-1.5 text-slate-400 hover:bg-white hover:text-red-600"><Trash2 size={13} /></button>
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {strategies.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20 text-slate-300 animate-fade-in">
          <TrendingUp size={48} className="mb-3" />
          <p className="text-base font-semibold">No strategies yet</p>
          <p className="text-sm mt-1">Create your first trading strategy to get started</p>
        </div>
      )}
    </div>
  );
}
