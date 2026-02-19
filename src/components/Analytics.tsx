import { useMemo } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import { useStore } from '../store';
import { getNetPnl } from '../types';
import { COLORS } from '../data/stocks';


export function Analytics() {
  const { trades, strategies, activeAccountId, exitReasons } = useStore();

  const accountTrades = useMemo(
    () => trades.filter((t) => !activeAccountId || t.accountId === activeAccountId),
    [trades, activeAccountId]
  );

  const closedTrades = useMemo(() => accountTrades.filter((t) => t.status === 'CLOSED'), [accountTrades]);

  const exitReasonData = useMemo(() => {
    const counts: Record<string, number> = {};

    closedTrades.forEach((t) => {
      counts[t.exitReason] = (counts[t.exitReason] || 0) + 1;
    });

    const palette = ['#10b981', '#ef4444', '#f59e0b', '#64748b', '#6366f1', '#8b5cf6', '#ec4899'];

    return exitReasons.map((reason, idx) => ({
      name: reason.label,
      value: counts[reason.value] || 0,
      color: palette[idx % palette.length],
    }));
  }, [closedTrades, exitReasons]);

  const strategyWinRates = useMemo(() => {
    const usedColors = new Set<string>();
    return strategies.map((s, idx) => {
      const sTrades = closedTrades.filter((t) => t.strategyId === s.id);
      const wins = sTrades.filter((t) => t.exitReason === 'TARGET').length;
      const losses = sTrades.filter((t) => t.exitReason === 'STOPLOSS').length;
      const ratedTrades = wins + losses;
      const winRate = ratedTrades ? Math.round((wins / ratedTrades) * 100) : 0;
      let color = s.color || COLORS[idx % COLORS.length];
      if (usedColors.has(color)) {
        const available = COLORS.find((c) => !usedColors.has(c));
        color = available || COLORS[idx % COLORS.length];
      }
      usedColors.add(color);
      return { name: s.name, winRate, trades: sTrades.length, color };
    }).filter((s) => s.trades > 0);
  }, [closedTrades, strategies]);

  const outcomeStats = useMemo(() => {
    const wins = closedTrades.filter((t) => t.exitReason === 'TARGET').length;
    const losses = closedTrades.filter((t) => t.exitReason === 'STOPLOSS').length;
    const neutral = closedTrades.length - wins - losses;
    return { wins, losses, neutral, total: closedTrades.length };
  }, [closedTrades]);

  const avgPnlByExit = useMemo(() => {
    const groups: Record<string, number[]> = {
      TARGET: [],
      STOPLOSS: [],
      TRAILING: [],
      MANUAL: [],
    };
    closedTrades.forEach((t) => {
      groups[t.exitReason].push(getNetPnl(t));
    });
    return [
      { name: 'Target', value: groups.TARGET.length ? groups.TARGET.reduce((a, b) => a + b, 0) / groups.TARGET.length : 0 },
      { name: 'Stoploss', value: groups.STOPLOSS.length ? groups.STOPLOSS.reduce((a, b) => a + b, 0) / groups.STOPLOSS.length : 0 },
      { name: 'Trailing', value: groups.TRAILING.length ? groups.TRAILING.reduce((a, b) => a + b, 0) / groups.TRAILING.length : 0 },
      { name: 'Manual', value: groups.MANUAL.length ? groups.MANUAL.reduce((a, b) => a + b, 0) / groups.MANUAL.length : 0 },
    ];
  }, [closedTrades]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 animate-fade-in">Analytics</h1>
        <p className="text-sm text-slate-500 animate-fade-in stagger-1">Deep dive into strategy performance and exit behavior</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="animate-slide-up rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
          <h3 className="mb-4 text-sm font-semibold text-slate-700">Exit Reason Breakdown</h3>
          {exitReasonData.some((d) => d.value > 0) ? (
            <div className="flex flex-col items-center">
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={exitReasonData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} dataKey="value" paddingAngle={4}>
                    {exitReasonData.map((entry, index) => (
                      <Cell key={index} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ background: '#0f172a', border: 'none', borderRadius: 12, color: '#f8fafc', fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="mt-2 grid grid-cols-2 gap-2 text-xs text-slate-500">
                {exitReasonData.map((item) => (
                  <div key={item.name} className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: item.color }} />
                    {item.name}: {item.value}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex h-[220px] items-center justify-center text-slate-400 text-sm">No exit data yet</div>
          )}
        </div>

        <div className="lg:col-span-2 animate-slide-up rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
          <h3 className="mb-4 text-sm font-semibold text-slate-700">Strategy Win Rates</h3>
          {strategyWinRates.length > 0 ? (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={strategyWinRates} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11 }} stroke="#94a3b8" tickFormatter={(v: number) => `${v}%`} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} stroke="#94a3b8" width={110} />
                <Tooltip
                  formatter={(value) => [`${Number(value).toFixed(0)}%`, 'Win Rate']}
                  contentStyle={{ background: '#0f172a', border: 'none', borderRadius: 12, color: '#f8fafc', fontSize: 12 }}
                  itemStyle={{ color: '#f8fafc' }}
                  labelStyle={{ color: '#cbd5f5' }}
                  cursor={{ fill: 'rgba(99, 102, 241, 0.1)' }}
                />
                <Bar dataKey="winRate" radius={[0, 6, 6, 0]} barSize={22}>
                  {strategyWinRates.map((entry, index) => (
                    <Cell key={index} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-[260px] items-center justify-center text-slate-400 text-sm">No strategy data yet</div>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="animate-slide-up rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
          <h3 className="mb-4 text-sm font-semibold text-slate-700">Outcome Summary</h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
              <span className="text-xs text-slate-500">Target Wins</span>
              <span className="text-sm font-bold text-emerald-600">{outcomeStats.wins}</span>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
              <span className="text-xs text-slate-500">Stoploss Losses</span>
              <span className="text-sm font-bold text-red-600">{outcomeStats.losses}</span>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
              <span className="text-xs text-slate-500">Neutral (Manual/Trailing)</span>
              <span className="text-sm font-bold text-slate-600">{outcomeStats.neutral}</span>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
              <span className="text-xs text-slate-500">Total Trades</span>
              <span className="text-sm font-bold text-slate-800">{outcomeStats.total}</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 animate-slide-up rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
          <h3 className="mb-4 text-sm font-semibold text-slate-700">Avg P&L by Exit Reason</h3>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={avgPnlByExit}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="#94a3b8" />
              <YAxis tick={{ fontSize: 11 }} stroke="#94a3b8" tickFormatter={(v: number) => `₹${Math.round(v)}`} />
              <Tooltip contentStyle={{ background: '#0f172a', border: 'none', borderRadius: 12, color: '#f8fafc', fontSize: 12 }} />
              <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                {avgPnlByExit.map((entry, index) => (
                  <Cell key={index} fill={entry.value >= 0 ? '#10b981' : '#ef4444'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          <p className="mt-2 text-[10px] text-slate-400">Positive values indicate average profits; negative values show average losses.</p>
        </div>
      </div>
    </div>
  );
}
