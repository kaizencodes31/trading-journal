import { useState, useMemo, useEffect } from 'react';
import { Save, X, Search, Plus, Star, Trash2 } from 'lucide-react';
import { useStore } from '../store';
import { generateId } from '../types';
import type { Trade } from '../types';
import { ALL_SCRIPS, EMOTIONS, COLORS } from '../data/stocks';
import { cn } from '../utils/cn';

const defaultTrade: Omit<Trade, 'id'> = {
  date: new Date().toISOString().slice(0, 10),
  scrip: '', segment: 'EQUITY', direction: 'LONG', entryPrice: 0, exitPrice: 0,
  quantity: 1, entryTime: '09:15', exitTime: '15:30', strategyId: '', setupId: '',
  exitReason: 'MANUAL',
  charges: 0, notes: '', tags: [], accountId: '', status: 'CLOSED', rating: 3, emotion: 'Neutral',
};

const sanitizeLabel = (value: string) => value.trim().replace(/\s+/g, ' ');

export function AddTrade() {
  const { strategies, accounts, activeAccountId, addTrade, updateTrade, trades, editingTradeId, setEditingTradeId, setCurrentPage, customScrips, addCustomScrip, addStrategy, deleteStrategy, exitReasons, addExitReason, removeExitReason } = useStore();

  const editingTrade = useMemo(() => editingTradeId ? trades.find((t) => t.id === editingTradeId) : null, [editingTradeId, trades]);

  const [form, setForm] = useState<Omit<Trade, 'id'>>({ ...defaultTrade, accountId: activeAccountId });
  const [scripSearch, setScripSearch] = useState('');
  const [showScripDropdown, setShowScripDropdown] = useState(false);
  const [tagInput, setTagInput] = useState('');
  const [newScripName, setNewScripName] = useState('');
  const [newStrategyName, setNewStrategyName] = useState('');
  const [newExitReason, setNewExitReason] = useState('');
  const [showStrategyInput, setShowStrategyInput] = useState(false);
  const [showExitReasonInput, setShowExitReasonInput] = useState(false);

  useEffect(() => {
    if (editingTrade) {
      const { id: _id, ...rest } = editingTrade;
      setForm(rest);
      setScripSearch(editingTrade.scrip);
    } else {
      setForm({ ...defaultTrade, accountId: activeAccountId });
      setScripSearch('');
      setNewScripName('');
    }
  }, [editingTrade, activeAccountId]);

  const allScrips = useMemo(() => {
    const custom = customScrips.map((c) => ({ symbol: c.symbol, name: c.name, category: 'CUSTOM' }));
    return [...ALL_SCRIPS, ...custom];
  }, [customScrips]);

  const filteredScrips = useMemo(() => {
    if (!scripSearch) return allScrips.slice(0, 30);
    const q = scripSearch.toLowerCase();
    return allScrips.filter((s) => s.symbol.toLowerCase().includes(q) || s.name.toLowerCase().includes(q)).slice(0, 20);
  }, [scripSearch, allScrips]);

  const scripExactMatch = useMemo(() => {
    const normalized = scripSearch.trim().toLowerCase();
    if (!normalized) return false;
    return allScrips.some((s) => s.symbol.toLowerCase() === normalized);
  }, [scripSearch, allScrips]);

  const pnl = useMemo(() => {
    const raw = form.direction === 'LONG'
      ? (form.exitPrice - form.entryPrice) * form.quantity
      : (form.entryPrice - form.exitPrice) * form.quantity;
    return raw - (form.charges || 0);
  }, [form]);



  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.scrip) return;

    if (editingTrade) {
      updateTrade(editingTrade.id, form);
      setEditingTradeId(null);
    } else {
      addTrade({ id: generateId(), ...form });
    }
    setForm({ ...defaultTrade, accountId: activeAccountId });
    setScripSearch('');
    setCurrentPage('tradelog');
  };

  const addTag = () => {
    if (tagInput.trim() && !form.tags.includes(tagInput.trim())) {
      setForm({ ...form, tags: [...form.tags, tagInput.trim()] });
      setTagInput('');
    }
  };

  const removeTag = (tag: string) => {
    setForm({ ...form, tags: form.tags.filter((t) => t !== tag) });
  };

  const set = (updates: Partial<Omit<Trade, 'id'>>) => setForm((prev) => ({ ...prev, ...updates }));

  const selectedExitReason = exitReasons.find((r) => r.value === form.exitReason);

  const handleAddStrategy = () => {
    const label = sanitizeLabel(newStrategyName);
    if (!label) return;
    const exists = strategies.some((s) => s.name.toLowerCase() === label.toLowerCase());
    if (exists) return;
    const used = new Set(strategies.map((s) => s.color));
    const color = COLORS.find((c) => !used.has(c)) || COLORS[strategies.length % COLORS.length];
    const id = generateId();
    addStrategy({ id, name: label, description: '', rules: [], color, createdAt: new Date().toISOString() });
    set({ strategyId: id });
    setNewStrategyName('');
    setShowStrategyInput(false);
  };

  const handleDeleteStrategy = () => {
    if (!form.strategyId) return;
    if (!confirm('Delete this strategy?')) return;
    deleteStrategy(form.strategyId);
    set({ strategyId: '' });
  };

  const handleAddExitReason = () => {
    const label = sanitizeLabel(newExitReason);
    if (!label) return;
    const exists = exitReasons.some((r) => r.value.toLowerCase() === label.toLowerCase());
    if (exists) return;
    addExitReason({ value: label, label, description: 'Custom exit reason', isDefault: false });
    set({ exitReason: label });
    setNewExitReason('');
  };

  const handleDeleteExitReason = () => {
    if (!selectedExitReason || selectedExitReason.isDefault) return;
    if (!confirm('Delete this exit reason?')) return;
    removeExitReason(selectedExitReason.value);
    set({ exitReason: 'MANUAL' });
  };
  return (
    <div className="mx-auto max-w-4xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 animate-fade-in">
            {editingTrade ? 'Edit Trade' : 'Add New Trade'}
          </h1>
          <p className="text-sm text-slate-500 animate-fade-in stagger-1">
            {editingTrade ? 'Update trade details' : 'Log a new trade entry'}
          </p>
        </div>
        {editingTrade && (
          <button onClick={() => { setEditingTradeId(null); setCurrentPage('tradelog'); }}
            className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50">
            <X size={14} /> Cancel Edit
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit} className="animate-slide-up stagger-2 space-y-6 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
        {/* Row 1: Scrip, Date, Account */}
        <div className="grid gap-4 md:grid-cols-3">
          <div className="relative">
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Scrip *</label>
            <div className="relative mt-1">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={scripSearch}
                onChange={(e) => { setScripSearch(e.target.value); setShowScripDropdown(true); }}
                onFocus={() => setShowScripDropdown(true)}
                placeholder="Search RELIANCE, NIFTY..."
                className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 outline-none transition"
              />
            </div>
            {showScripDropdown && (
              <div className="absolute z-50 mt-1 max-h-56 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl animate-scale-in">
                {filteredScrips.map((s) => (
                  <button
                    key={s.symbol}
                    type="button"
                    onClick={() => { set({ scrip: s.symbol }); setScripSearch(s.symbol); setShowScripDropdown(false); }}
                    className="flex w-full items-center justify-between px-3 py-2 text-left text-xs transition hover:bg-indigo-50"
                  >
                    <span className="font-semibold text-slate-800">{s.symbol}</span>
                    <span className="text-[10px] text-slate-400">{s.name}</span>
                  </button>
                ))}
                {filteredScrips.length === 0 && (
                  <div className="px-3 py-3 text-xs text-slate-400 text-center">
                    No match found.
                  </div>
                )}
                {!scripExactMatch && scripSearch.trim() && (
                  <div className="border-t border-slate-100 px-3 py-2 text-xs">
                    <p className="text-slate-500 mb-2">Add “{scripSearch.trim().toUpperCase()}” as custom scrip</p>
                    <input
                      value={newScripName}
                      onChange={(e) => setNewScripName(e.target.value)}
                      placeholder="Full name (optional)"
                      className="mb-2 w-full rounded-lg border border-slate-200 px-2 py-1.5 text-xs focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const symbol = scripSearch.trim().toUpperCase();
                        addCustomScrip({ id: generateId(), symbol, name: newScripName || symbol });
                        set({ scrip: symbol });
                        setScripSearch(symbol);
                        setNewScripName('');
                        setShowScripDropdown(false);
                      }}
                      className="w-full rounded-lg bg-indigo-600 px-2 py-1.5 text-[11px] font-semibold text-white hover:bg-indigo-700"
                    >
                      Add Scrip
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Date *</label>
            <input type="date" value={form.date} onChange={(e) => set({ date: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 outline-none transition" />
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Account</label>
            <select value={form.accountId} onChange={(e) => set({ accountId: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 outline-none transition bg-white">
              {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </div>
        </div>

        {/* Row 2: Segment, Direction, Status */}
        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Segment</label>
            <div className="mt-1 flex gap-2">
              {(['EQUITY', 'FUTURES', 'OPTIONS'] as const).map((seg) => (
                <button key={seg} type="button" onClick={() => set({ segment: seg })}
                  className={cn('flex-1 rounded-xl border py-2 text-xs font-semibold transition',
                    form.segment === seg ? 'border-indigo-400 bg-indigo-50 text-indigo-700' : 'border-slate-200 text-slate-500 hover:bg-slate-50'
                  )}>{seg}</button>
              ))}
            </div>
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Direction</label>
            <div className="mt-1 flex gap-2">
              {(['LONG', 'SHORT'] as const).map((dir) => (
                <button key={dir} type="button" onClick={() => set({ direction: dir })}
                  className={cn('flex-1 rounded-xl border py-2 text-xs font-semibold transition',
                    form.direction === dir
                      ? dir === 'LONG' ? 'border-emerald-400 bg-emerald-50 text-emerald-700' : 'border-red-400 bg-red-50 text-red-700'
                      : 'border-slate-200 text-slate-500 hover:bg-slate-50'
                  )}>{dir}</button>
              ))}
            </div>
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Status</label>
            <div className="mt-1 flex gap-2">
              {(['OPEN', 'CLOSED'] as const).map((st) => (
                <button key={st} type="button" onClick={() => set({ status: st })}
                  className={cn('flex-1 rounded-xl border py-2 text-xs font-semibold transition',
                    form.status === st ? 'border-indigo-400 bg-indigo-50 text-indigo-700' : 'border-slate-200 text-slate-500 hover:bg-slate-50'
                  )}>{st}</button>
              ))}
            </div>
          </div>
        </div>

        {/* Options fields */}
        {form.segment === 'OPTIONS' && (
          <div className="grid gap-4 md:grid-cols-2 animate-fade-in">
            <div>
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Option Type</label>
              <div className="mt-1 flex gap-2">
                {(['CE', 'PE'] as const).map((ot) => (
                  <button key={ot} type="button" onClick={() => set({ optionType: ot })}
                    className={cn('flex-1 rounded-xl border py-2 text-xs font-semibold transition',
                      form.optionType === ot ? 'border-indigo-400 bg-indigo-50 text-indigo-700' : 'border-slate-200 text-slate-500 hover:bg-slate-50'
                    )}>{ot === 'CE' ? 'CALL (CE)' : 'PUT (PE)'}</button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Strike Price</label>
              <input type="number" value={form.strikePrice || ''} onChange={(e) => set({ strikePrice: Number(e.target.value) })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 outline-none transition" />
            </div>
          </div>
        )}

        {/* Row 3: Entry, Exit, Qty, Charges */}
        <div className="grid gap-4 md:grid-cols-4">
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Entry Price *</label>
            <input type="number" step="0.05" value={form.entryPrice || ''} onChange={(e) => set({ entryPrice: Number(e.target.value) })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-mono focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 outline-none transition" />
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Exit Price</label>
            <input type="number" step="0.05" value={form.exitPrice || ''} onChange={(e) => set({ exitPrice: Number(e.target.value) })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-mono focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 outline-none transition" />
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Quantity *</label>
            <input type="number" value={form.quantity || ''} onChange={(e) => set({ quantity: Number(e.target.value) })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-mono focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 outline-none transition" />
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Charges</label>
            <input type="number" step="0.01" value={form.charges || ''} onChange={(e) => set({ charges: Number(e.target.value) })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-mono focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 outline-none transition" />
          </div>
        </div>

        {/* Row 4: Entry/Exit Time */}
        <div className="grid gap-4 md:grid-cols-4">
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Entry Time</label>
            <input type="time" value={form.entryTime} onChange={(e) => set({ entryTime: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 outline-none transition" />
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Exit Time</label>
            <input type="time" value={form.exitTime} onChange={(e) => set({ exitTime: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 outline-none transition" />
          </div>
          <div>
            <div className="flex items-center justify-between">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Strategy</label>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setShowStrategyInput((prev) => !prev)}
                  className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                  title="Add strategy"
                >
                  <Plus size={12} />
                </button>
                <button
                  type="button"
                  onClick={handleDeleteStrategy}
                  disabled={!form.strategyId}
                  className={cn(
                    'rounded-lg p-1 text-slate-400 transition',
                    form.strategyId ? 'hover:bg-red-50 hover:text-red-600' : 'opacity-40 cursor-not-allowed'
                  )}
                  title="Delete selected strategy"
                >
                  <Trash2 size={12} />
                </button>
              </div>
            </div>
            <select value={form.strategyId} onChange={(e) => set({ strategyId: e.target.value, setupId: '' })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 outline-none transition bg-white">
              <option value="">— None —</option>
              {strategies.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            {showStrategyInput && (
              <div className="mt-2 flex gap-2">
                <input
                  value={newStrategyName}
                  onChange={(e) => setNewStrategyName(e.target.value)}
                  placeholder="Add strategy..."
                  className="flex-1 rounded-lg border border-slate-200 px-2.5 py-2 text-xs focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 outline-none"
                />
                <button type="button" onClick={handleAddStrategy}
                  className="rounded-lg bg-slate-100 px-2.5 text-slate-500 transition hover:bg-slate-200">
                  <Plus size={14} />
                </button>
              </div>
            )}
          </div>
          <div>
            <div className="flex items-center justify-between">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Exit Reason</label>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setShowExitReasonInput((prev) => !prev)}
                  className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                  title="Add exit reason"
                >
                  <Plus size={12} />
                </button>
                <button
                  type="button"
                  onClick={handleDeleteExitReason}
                  disabled={!selectedExitReason || selectedExitReason.isDefault}
                  className={cn(
                    'rounded-lg p-1 text-slate-400 transition',
                    selectedExitReason && !selectedExitReason.isDefault ? 'hover:bg-red-50 hover:text-red-600' : 'opacity-40 cursor-not-allowed'
                  )}
                  title={selectedExitReason?.isDefault ? 'Default reasons cannot be deleted' : 'Delete selected reason'}
                >
                  <Trash2 size={12} />
                </button>
              </div>
            </div>
            <select value={form.exitReason} onChange={(e) => set({ exitReason: e.target.value as Trade['exitReason'] })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 outline-none transition bg-white">
              {exitReasons.map((r) => (
                <option key={r.value} value={r.value}>{r.label}</option>
              ))}
            </select>
            {showExitReasonInput && (
              <div className="mt-2 flex gap-2">
                <input
                  value={newExitReason}
                  onChange={(e) => setNewExitReason(e.target.value)}
                  placeholder="Add exit reason..."
                  className="flex-1 rounded-lg border border-slate-200 px-2.5 py-2 text-xs focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 outline-none"
                />
                <button type="button" onClick={handleAddExitReason}
                  className="rounded-lg bg-slate-100 px-2.5 text-slate-500 transition hover:bg-slate-200">
                  <Plus size={14} />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Row 5: Emotion, Rating */}
        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Emotion</label>
            <select value={form.emotion} onChange={(e) => set({ emotion: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 outline-none transition bg-white">
              {EMOTIONS.map((em) => <option key={em} value={em}>{em}</option>)}
            </select>
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Rating</label>
            <div className="mt-1 flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((r) => (
                <button key={r} type="button" onClick={() => set({ rating: r })}
                  className="transition-transform hover:scale-110 active:scale-95">
                  <Star size={24} className={cn(r <= form.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-200')} />
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Tags</label>
            <div className="mt-1 flex gap-2">
              <input value={tagInput} onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addTag(); } }}
                placeholder="Add tag..."
                className="flex-1 rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 outline-none transition" />
              <button type="button" onClick={addTag}
                className="rounded-xl bg-slate-100 px-3 text-slate-500 transition hover:bg-slate-200">
                <Plus size={16} />
              </button>
            </div>
            {form.tags.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {form.tags.map((tag) => (
                  <span key={tag} className="flex items-center gap-1 rounded-lg bg-indigo-50 px-2 py-1 text-[10px] font-medium text-indigo-600">
                    {tag}
                    <button type="button" onClick={() => removeTag(tag)} className="hover:text-red-500"><X size={10} /></button>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Notes */}
        <div>
          <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Notes</label>
          <textarea value={form.notes} onChange={(e) => set({ notes: e.target.value })} rows={3} placeholder="Trade rationale, observations..."
            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 outline-none transition resize-none" />
        </div>

        {/* P&L Preview + Submit */}
        <div className="flex items-center justify-between rounded-xl bg-slate-50 px-5 py-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Estimated P&L</p>
            <p className={cn('text-2xl font-bold font-mono', pnl >= 0 ? 'text-emerald-600' : 'text-red-600')}>
              {pnl >= 0 ? '+' : ''}₹{Math.round(pnl).toLocaleString('en-IN')}
            </p>
          </div>
          <button type="submit"
            className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 px-8 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-200 transition-all hover:shadow-xl hover:shadow-indigo-300 active:scale-95">
            <Save size={16} />
            {editingTrade ? 'Update Trade' : 'Save Trade'}
          </button>
        </div>
      </form>
    </div>
  );
}
