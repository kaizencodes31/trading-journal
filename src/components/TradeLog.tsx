import { useMemo, useState } from 'react';
import { Search, Filter, Edit3, Trash2, ChevronDown, ChevronUp, Download, RotateCcw } from 'lucide-react';
import { useStore } from '../store';
import { getNetPnl } from '../types';
import type { Trade } from '../types';
import { format, parseISO } from 'date-fns';
import { cn } from '../utils/cn';

export function TradeLog() {
  const { trades, strategies, accounts, filters, setFilters, resetFilters, deleteTrade, activeAccountId, setCurrentPage, setEditingTradeId } = useStore();
  const [showFilters, setShowFilters] = useState(false);
  const [sortKey, setSortKey] = useState<keyof Trade>('date');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [selectedTrades, setSelectedTrades] = useState<Set<string>>(new Set());

  const filteredTrades = useMemo(() => {
    let result = trades.filter((t) => !activeAccountId || t.accountId === activeAccountId);

    if (filters.dateFrom) result = result.filter((t) => t.date >= filters.dateFrom);
    if (filters.dateTo) result = result.filter((t) => t.date <= filters.dateTo);
    if (filters.scrip) result = result.filter((t) => t.scrip.toLowerCase().includes(filters.scrip.toLowerCase()));
    if (filters.strategyId) result = result.filter((t) => t.strategyId === filters.strategyId);
    if (filters.direction) result = result.filter((t) => t.direction === filters.direction);
    if (filters.status) result = result.filter((t) => t.status === filters.status);
    if (filters.segment) result = result.filter((t) => t.segment === filters.segment);
    if (filters.pnlType === 'profit') result = result.filter((t) => getNetPnl(t) > 0);
    if (filters.pnlType === 'loss') result = result.filter((t) => getNetPnl(t) < 0);
    if (filters.tag) result = result.filter((t) => t.tags.some((tag) => tag.toLowerCase().includes(filters.tag.toLowerCase())));

    result.sort((a, b) => {
      const aVal = a[sortKey];
      const bVal = b[sortKey];
      if (typeof aVal === 'string' && typeof bVal === 'string') {
        return sortDir === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
      }
      return sortDir === 'asc' ? Number(aVal) - Number(bVal) : Number(bVal) - Number(aVal);
    });

    return result;
  }, [trades, filters, activeAccountId, sortKey, sortDir]);

  const totalPnl = useMemo(() => filteredTrades.reduce((s, t) => s + getNetPnl(t), 0), [filteredTrades]);

  const handleSort = (key: keyof Trade) => {
    if (sortKey === key) setSortDir((d) => d === 'asc' ? 'desc' : 'asc');
    else { setSortKey(key); setSortDir('desc'); }
  };

  const toggleSelect = (id: string) => {
    setSelectedTrades((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedTrades.size === filteredTrades.length) setSelectedTrades(new Set());
    else setSelectedTrades(new Set(filteredTrades.map((t) => t.id)));
  };

  const deleteSelected = () => {
    selectedTrades.forEach((id) => deleteTrade(id));
    setSelectedTrades(new Set());
  };

  const exportCSV = () => {
    const headers = ['Date', 'Scrip', 'Segment', 'Direction', 'Entry', 'Exit', 'Qty', 'P&L', 'Strategy', 'Exit Reason', 'Status'];
    const rows = filteredTrades.map((t) => [
      t.date, t.scrip, t.segment, t.direction, t.entryPrice, t.exitPrice, t.quantity,
      getNetPnl(t).toFixed(2), strategies.find((s) => s.id === t.strategyId)?.name || '', t.exitReason, t.status,
    ]);
    const csv = [headers, ...rows].map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `trades_${format(new Date(), 'yyyy-MM-dd')}.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  const SortIcon = ({ field }: { field: keyof Trade }) => (
    sortKey === field ? (sortDir === 'asc' ? <ChevronUp size={12} /> : <ChevronDown size={12} />) : <ChevronDown size={12} className="opacity-30" />
  );

  const activeFiltersCount = Object.values(filters).filter(Boolean).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 animate-fade-in">Trade Log</h1>
          <p className="text-sm text-slate-500 animate-fade-in stagger-1">{filteredTrades.length} trades · Net P&L: <span className={cn('font-bold font-mono', totalPnl >= 0 ? 'text-emerald-600' : 'text-red-600')}>₹{Math.round(totalPnl).toLocaleString('en-IN')}</span></p>
        </div>
        <div className="flex items-center gap-2">
          {selectedTrades.size > 0 && (
            <button onClick={deleteSelected} className="flex items-center gap-1.5 rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-600 transition hover:bg-red-100 animate-scale-in">
              <Trash2 size={14} /> Delete ({selectedTrades.size})
            </button>
          )}
          <button onClick={exportCSV} className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-50">
            <Download size={14} /> Export
          </button>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={cn('flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition',
              showFilters ? 'border-indigo-300 bg-indigo-50 text-indigo-600' : 'border-slate-200 text-slate-600 hover:bg-slate-50'
            )}
          >
            <Filter size={14} /> Filters {activeFiltersCount > 0 && <span className="rounded-full bg-indigo-600 px-1.5 text-[10px] text-white">{activeFiltersCount}</span>}
          </button>
        </div>
      </div>

      {/* Filter Panel */}
      {showFilters && (
        <div className="animate-scale-in rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-slate-700">Filters</h3>
            <button onClick={resetFilters} className="flex items-center gap-1 text-xs text-slate-400 hover:text-slate-600"><RotateCcw size={12} /> Reset</button>
          </div>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-5">
            <div>
              <label className="text-[10px] font-semibold uppercase text-slate-400">From Date</label>
              <input type="date" value={filters.dateFrom} onChange={(e) => setFilters({ dateFrom: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 outline-none" />
            </div>
            <div>
              <label className="text-[10px] font-semibold uppercase text-slate-400">To Date</label>
              <input type="date" value={filters.dateTo} onChange={(e) => setFilters({ dateTo: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 outline-none" />
            </div>
            <div>
              <label className="text-[10px] font-semibold uppercase text-slate-400">Scrip</label>
              <div className="relative mt-1">
                <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input value={filters.scrip} onChange={(e) => setFilters({ scrip: e.target.value })} placeholder="Search scrip..."
                  className="w-full rounded-lg border border-slate-200 pl-7 pr-3 py-2 text-xs focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 outline-none" />
              </div>
            </div>
            <div>
              <label className="text-[10px] font-semibold uppercase text-slate-400">Strategy</label>
              <select value={filters.strategyId} onChange={(e) => setFilters({ strategyId: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 outline-none bg-white">
                <option value="">All</option>
                {strategies.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div>
              <label className="text-[10px] font-semibold uppercase text-slate-400">Direction</label>
              <select value={filters.direction} onChange={(e) => setFilters({ direction: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 outline-none bg-white">
                <option value="">All</option><option value="LONG">Long</option><option value="SHORT">Short</option>
              </select>
            </div>
            <div>
              <label className="text-[10px] font-semibold uppercase text-slate-400">Status</label>
              <select value={filters.status} onChange={(e) => setFilters({ status: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 outline-none bg-white">
                <option value="">All</option><option value="OPEN">Open</option><option value="CLOSED">Closed</option>
              </select>
            </div>
            <div>
              <label className="text-[10px] font-semibold uppercase text-slate-400">Segment</label>
              <select value={filters.segment} onChange={(e) => setFilters({ segment: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 outline-none bg-white">
                <option value="">All</option><option value="EQUITY">Equity</option><option value="FUTURES">Futures</option><option value="OPTIONS">Options</option>
              </select>
            </div>
            <div>
              <label className="text-[10px] font-semibold uppercase text-slate-400">P&L</label>
              <select value={filters.pnlType} onChange={(e) => setFilters({ pnlType: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 outline-none bg-white">
                <option value="">All</option><option value="profit">Profit</option><option value="loss">Loss</option>
              </select>
            </div>
            <div>
              <label className="text-[10px] font-semibold uppercase text-slate-400">Tag</label>
              <input value={filters.tag} onChange={(e) => setFilters({ tag: e.target.value })} placeholder="Search tags..."
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 outline-none" />
            </div>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="animate-slide-up stagger-2 overflow-x-auto rounded-2xl border border-slate-100 bg-white shadow-sm">
        <table className="w-full min-w-[1050px] text-sm">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50/50">
              <th className="px-3 py-3 text-left">
                <input type="checkbox" checked={selectedTrades.size === filteredTrades.length && filteredTrades.length > 0}
                  onChange={toggleSelectAll} className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500" />
              </th>
              {[
                { key: 'date', label: 'Date' }, { key: 'scrip', label: 'Scrip' },
                { key: 'segment', label: 'Segment' }, { key: 'direction', label: 'Direction' },
                { key: 'entryPrice', label: 'Entry' }, { key: 'exitPrice', label: 'Exit' },
                { key: 'quantity', label: 'Qty' },
              ].map(({ key, label }) => (
                <th key={key} className="px-3 py-3 text-left">
                  <button onClick={() => handleSort(key as keyof Trade)} className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-500 hover:text-slate-700">
                    {label} <SortIcon field={key as keyof Trade} />
                  </button>
                </th>
              ))}
              <th className="px-3 py-3 text-left text-[10px] font-bold uppercase tracking-wider text-slate-500">P&L</th>
              <th className="px-3 py-3 text-left text-[10px] font-bold uppercase tracking-wider text-slate-500">Strategy</th>
              <th className="px-3 py-3 text-left text-[10px] font-bold uppercase tracking-wider text-slate-500">Exit</th>
              <th className="px-3 py-3 text-left text-[10px] font-bold uppercase tracking-wider text-slate-500">Status</th>
              <th className="px-3 py-3 text-right text-[10px] font-bold uppercase tracking-wider text-slate-500">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredTrades.length === 0 ? (
              <tr>
                <td colSpan={12} className="px-3 py-16 text-center text-slate-400">
                  <div className="flex flex-col items-center gap-2">
                    <Search size={32} className="text-slate-300" />
                    <p className="font-medium">No trades found</p>
                    <p className="text-xs">Add a new trade or adjust your filters</p>
                  </div>
                </td>
              </tr>
            ) : (
              filteredTrades.map((t) => {
                const pnl = getNetPnl(t);
                const strat = strategies.find((s) => s.id === t.strategyId);
                const acc = accounts.find((a) => a.id === t.accountId);
                return (
                  <tr key={t.id} className={cn('border-b border-slate-50 transition-colors hover:bg-slate-50/70', selectedTrades.has(t.id) && 'bg-indigo-50/50')}>
                    <td className="px-3 py-3">
                      <input type="checkbox" checked={selectedTrades.has(t.id)} onChange={() => toggleSelect(t.id)}
                        className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500" />
                    </td>
                    <td className="px-3 py-3">
                      <div className="text-xs font-semibold text-slate-700">{format(parseISO(t.date), 'dd MMM yy')}</div>
                      <div className="text-[10px] text-slate-400">{t.entryTime || ''}</div>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-2">
                        {acc && <div className="h-1.5 w-1.5 rounded-full" style={{ background: acc.color }} />}
                        <span className="text-xs font-bold text-slate-800">{t.scrip}</span>
                      </div>
                    </td>
                    <td className="px-3 py-3"><span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">{t.segment}</span></td>
                    <td className="px-3 py-3">
                      <span className={cn('rounded-md px-2 py-0.5 text-[10px] font-bold', t.direction === 'LONG' ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700')}>
                        {t.direction}
                      </span>
                    </td>
                    <td className="px-3 py-3 font-mono text-xs text-slate-700">₹{t.entryPrice.toLocaleString('en-IN')}</td>
                    <td className="px-3 py-3 font-mono text-xs text-slate-700">{t.status === 'CLOSED' ? `₹${t.exitPrice.toLocaleString('en-IN')}` : '—'}</td>
                    <td className="px-3 py-3 font-mono text-xs text-slate-700">{t.quantity}</td>
                    <td className="px-3 py-3">
                      <span className={cn('font-mono text-xs font-bold', pnl >= 0 ? 'text-emerald-600' : 'text-red-600')}>
                        {pnl >= 0 ? '+' : ''}₹{Math.round(pnl).toLocaleString('en-IN')}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      {strat ? (
                        <span className="flex items-center gap-1.5 text-[10px] font-medium text-slate-600">
                          <span className="h-2 w-2 rounded-full" style={{ background: strat.color }} />
                          {strat.name}
                        </span>
                      ) : <span className="text-[10px] text-slate-300">—</span>}
                    </td>
                    <td className="px-3 py-3">
                      <span className={cn('rounded-full px-2 py-0.5 text-[10px] font-semibold',
                        t.exitReason === 'TARGET'
                          ? 'bg-emerald-100 text-emerald-700'
                          : t.exitReason === 'STOPLOSS'
                          ? 'bg-red-100 text-red-700'
                          : t.exitReason === 'TRAILING'
                          ? 'bg-amber-100 text-amber-700'
                          : 'bg-slate-100 text-slate-600'
                      )}>{t.exitReason}</span>
                    </td>
                    <td className="px-3 py-3">
                      <span className={cn('rounded-full px-2 py-0.5 text-[10px] font-semibold',
                        t.status === 'OPEN' ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-600'
                      )}>{t.status}</span>
                    </td>
                    <td className="px-3 py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => { setEditingTradeId(t.id); setCurrentPage('addtrade'); }}
                          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-indigo-50 hover:text-indigo-600"
                        >
                          <Edit3 size={14} />
                        </button>
                        <button onClick={() => { if (confirm('Delete this trade?')) deleteTrade(t.id); }}
                          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Summary Footer */}
      {filteredTrades.length > 0 && (
        <div className="animate-fade-in flex flex-wrap items-center justify-between rounded-2xl border border-slate-100 bg-white px-5 py-3 shadow-sm text-xs text-slate-500">
          <span>Showing {filteredTrades.length} trade{filteredTrades.length !== 1 ? 's' : ''}</span>
          <div className="flex gap-6">
            <span>Targets: <strong className="text-emerald-600">{filteredTrades.filter((t) => t.exitReason === 'TARGET').length}</strong></span>
            <span>Stoploss: <strong className="text-red-600">{filteredTrades.filter((t) => t.exitReason === 'STOPLOSS').length}</strong></span>
            <span>Total Charges: <strong className="text-slate-700">₹{filteredTrades.reduce((s, t) => s + (t.charges || 0), 0).toLocaleString('en-IN')}</strong></span>
          </div>
        </div>
      )}
    </div>
  );
}
