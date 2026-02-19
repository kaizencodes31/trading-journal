import { useMemo } from 'react';
import {
  TrendingUp, TrendingDown, BarChart3, Target, Award, AlertTriangle,
  ArrowUpRight, ArrowDownRight,
} from 'lucide-react';
import { useStore } from '../store';
import { getNetPnl } from '../types';
import { format, parseISO, startOfMonth, endOfMonth, eachDayOfInterval, getDay, isSameMonth, isToday } from 'date-fns';
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid,
  BarChart, Bar, Cell, PieChart, Pie,
} from 'recharts';
import { cn } from '../utils/cn';
import { COLORS } from '../data/stocks';

export function Dashboard() {
  const { trades, strategies, activeAccountId, setCurrentPage } = useStore();

  const accountTrades = useMemo(
    () => trades.filter((t) => !activeAccountId || t.accountId === activeAccountId),
    [trades, activeAccountId]
  );

  const closedTrades = useMemo(() => accountTrades.filter((t) => t.status === 'CLOSED'), [accountTrades]);

  const stats = useMemo(() => {
    const totalPnl = closedTrades.reduce((s, t) => s + getNetPnl(t), 0);
    const wins = closedTrades.filter((t) => t.exitReason === 'TARGET');
    const losses = closedTrades.filter((t) => t.exitReason === 'STOPLOSS');
    const ratedTrades = wins.length + losses.length;
    const winRate = ratedTrades ? (wins.length / ratedTrades) * 100 : 0;
    const avgWin = wins.length ? wins.reduce((s, t) => s + getNetPnl(t), 0) / wins.length : 0;
    const avgLoss = losses.length ? Math.abs(losses.reduce((s, t) => s + getNetPnl(t), 0) / losses.length) : 0;
    const rrr = avgLoss > 0 ? avgWin / avgLoss : 0;
    const bestTrade = closedTrades.length ? Math.max(...closedTrades.map(getNetPnl)) : 0;
    const worstTrade = closedTrades.length ? Math.min(...closedTrades.map(getNetPnl)) : 0;
    const profitFactor = losses.length
      ? wins.reduce((s, t) => s + getNetPnl(t), 0) / Math.abs(losses.reduce((s, t) => s + getNetPnl(t), 0))
      : wins.length ? Infinity : 0;
    return { totalPnl, winRate, totalTrades: closedTrades.length, rrr, bestTrade, worstTrade, profitFactor, wins: wins.length, losses: losses.length, ratedTrades };
  }, [closedTrades]);

  // Cumulative P&L chart data
  const pnlChartData = useMemo(() => {
    const sorted = [...closedTrades].sort((a, b) => a.date.localeCompare(b.date));
    let cumulative = 0;
    const byDate: Record<string, number> = {};
    sorted.forEach((t) => {
      cumulative += getNetPnl(t);
      byDate[t.date] = cumulative;
    });
    return Object.entries(byDate).map(([date, pnl]) => ({
      date: format(parseISO(date), 'dd MMM'),
      pnl: Math.round(pnl),
    }));
  }, [closedTrades]);

  // Strategy performance
  const stratPerf = useMemo(() => {
    const usedColors = new Set<string>();
    return strategies.map((s, idx) => {
      const sTrades = closedTrades.filter((t) => t.strategyId === s.id);
      const wins = sTrades.filter((t) => t.exitReason === 'TARGET').length;
      const losses = sTrades.filter((t) => t.exitReason === 'STOPLOSS').length;
      const ratedTrades = wins + losses;
      const winRate = ratedTrades ? Math.round((wins / ratedTrades) * 100) : 0;
      const pnl = sTrades.reduce((acc, t) => acc + getNetPnl(t), 0);
      let color = s.color || COLORS[idx % COLORS.length];
      if (usedColors.has(color)) {
        const available = COLORS.find((c) => !usedColors.has(c));
        color = available || COLORS[idx % COLORS.length];
      }
      usedColors.add(color);
      return { name: s.name, trades: sTrades.length, winRate, pnl: Math.round(pnl), color };
    }).filter((s) => s.trades > 0);
  }, [closedTrades, strategies]);

  // Win/Loss pie data
  const pieData = useMemo(() => [
    { name: 'Wins', value: stats.wins, color: '#10b981' },
    { name: 'Losses', value: stats.losses, color: '#ef4444' },
  ], [stats]);

  // Calendar data
  const now = new Date();
  const monthStart = startOfMonth(now);
  const monthEnd = endOfMonth(now);
  const calendarDays = eachDayOfInterval({ start: monthStart, end: monthEnd });
  const startPad = getDay(monthStart);

  const dayPnl = useMemo(() => {
    const map: Record<string, number> = {};
    closedTrades.forEach((t) => {
      map[t.date] = (map[t.date] || 0) + getNetPnl(t);
    });
    return map;
  }, [closedTrades]);

  // Recent trades
  const recentTrades = useMemo(
    () => [...accountTrades].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5),
    [accountTrades]
  );

  const metricCards = [
    { label: 'Net P&L', value: `₹${stats.totalPnl.toLocaleString('en-IN')}`, icon: stats.totalPnl >= 0 ? <TrendingUp size={20} /> : <TrendingDown size={20} />, color: stats.totalPnl >= 0 ? 'text-emerald-600 bg-emerald-50' : 'text-red-600 bg-red-50', sub: stats.totalPnl >= 0 ? <ArrowUpRight size={14} className="text-emerald-500" /> : <ArrowDownRight size={14} className="text-red-500" /> },
    { label: 'Win Rate', value: `${stats.winRate.toFixed(1)}%`, icon: <Target size={20} />, color: stats.winRate >= 50 ? 'text-emerald-600 bg-emerald-50' : 'text-amber-600 bg-amber-50', sub: `${stats.wins}W / ${stats.losses}L` },
    { label: 'Total Trades', value: stats.totalTrades.toString(), icon: <BarChart3 size={20} />, color: 'text-indigo-600 bg-indigo-50', sub: 'Closed trades' },
    { label: 'Avg RRR', value: stats.rrr.toFixed(2), icon: <Award size={20} />, color: stats.rrr >= 1 ? 'text-emerald-600 bg-emerald-50' : 'text-amber-600 bg-amber-50', sub: 'Risk : Reward' },
    { label: 'Best Trade', value: `₹${stats.bestTrade.toLocaleString('en-IN')}`, icon: <TrendingUp size={20} />, color: 'text-emerald-600 bg-emerald-50', sub: 'Single trade' },
    { label: 'Profit Factor', value: stats.profitFactor === Infinity ? '∞' : stats.profitFactor.toFixed(2), icon: <AlertTriangle size={20} />, color: stats.profitFactor >= 1 ? 'text-emerald-600 bg-emerald-50' : 'text-red-600 bg-red-50', sub: 'Gross P / Gross L' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 animate-fade-in">Dashboard</h1>
          <p className="text-sm text-slate-500 animate-fade-in stagger-1">Your trading performance overview</p>
        </div>
        <button
          onClick={() => setCurrentPage('addtrade')}
          className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-200 transition-all hover:shadow-xl hover:shadow-indigo-300 active:scale-95"
        >
          <span>+ New Trade</span>
        </button>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
        {metricCards.map((card, i) => (
          <div
            key={card.label}
            className={cn('animate-slide-up rounded-2xl border border-slate-100 bg-white p-4 shadow-sm transition-all duration-300 hover:shadow-md hover:-translate-y-0.5', `stagger-${i + 1}`)}
          >
            <div className="flex items-center justify-between">
              <span className={cn('flex h-9 w-9 items-center justify-center rounded-xl', card.color)}>{card.icon}</span>
              {typeof card.sub === 'string' ? <span className="text-[10px] font-medium text-slate-400">{card.sub}</span> : card.sub}
            </div>
            <p className="mt-3 text-xl font-bold text-slate-900 font-mono">{card.value}</p>
            <p className="text-xs font-medium text-slate-500">{card.label}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* P&L Curve */}
        <div className="lg:col-span-2 animate-slide-up stagger-2 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
          <h3 className="mb-4 text-sm font-semibold text-slate-700">Cumulative P&L</h3>
          {pnlChartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={260}>
              <AreaChart data={pnlChartData}>
                <defs>
                  <linearGradient id="pnlGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                <YAxis tick={{ fontSize: 11 }} stroke="#94a3b8" tickFormatter={(v: number) => `₹${v}`} />
                <Tooltip
                  contentStyle={{ background: '#1e293b', border: 'none', borderRadius: 12, color: '#fff', fontSize: 12 }}
                />
                <Area type="monotone" dataKey="pnl" stroke="#6366f1" fill="url(#pnlGrad)" strokeWidth={2.5} />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-[260px] items-center justify-center text-slate-400 text-sm">
              No trade data yet. Add your first trade!
            </div>
          )}
        </div>

        {/* Win/Loss Pie */}
        <div className="animate-slide-up stagger-3 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
          <h3 className="mb-4 text-sm font-semibold text-slate-700">Win / Loss Ratio</h3>
          {stats.totalTrades > 0 ? (
            <div className="flex flex-col items-center">
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={75} paddingAngle={4} dataKey="value">
                    {pieData.map((entry, index) => (
                      <Cell key={index} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ background: '#1e293b', border: 'none', borderRadius: 12, color: '#fff', fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex gap-6 mt-2">
                <div className="flex items-center gap-2 text-xs"><div className="h-3 w-3 rounded-full bg-emerald-500" /> Targets: {stats.wins}</div>
                <div className="flex items-center gap-2 text-xs"><div className="h-3 w-3 rounded-full bg-red-500" /> Stoploss: {stats.losses}</div>
              </div>
            </div>
          ) : (
            <div className="flex h-[200px] items-center justify-center text-slate-400 text-sm">No data</div>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Strategy Performance */}
        <div className="lg:col-span-1 animate-slide-up stagger-4 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
          <h3 className="mb-4 text-sm font-semibold text-slate-700">Strategy Win Rates</h3>
          {stratPerf.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={stratPerf} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11 }} stroke="#94a3b8" tickFormatter={(v: number) => `${v}%`} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} stroke="#94a3b8" width={80} />
                <Tooltip
                  formatter={(value) => [`${Number(value).toFixed(0)}%`, 'Win Rate']}
                  contentStyle={{ background: '#0f172a', border: 'none', borderRadius: 12, color: '#f8fafc', fontSize: 12 }}
                  itemStyle={{ color: '#f8fafc' }}
                  labelStyle={{ color: '#cbd5f5' }}
                  cursor={{ fill: 'rgba(99, 102, 241, 0.1)' }}
                />
                <Bar dataKey="winRate" radius={[0, 6, 6, 0]} barSize={20}>
                  {stratPerf.map((entry, index) => (
                    <Cell key={index} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-[220px] items-center justify-center text-slate-400 text-sm">No strategy data yet</div>
          )}
        </div>

        {/* Mini Calendar */}
        <div className="lg:col-span-1 animate-slide-up stagger-5 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
          <h3 className="mb-3 text-sm font-semibold text-slate-700">{format(now, 'MMMM yyyy')}</h3>
          <div className="grid grid-cols-7 gap-1">
            {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
              <div key={d} className="text-center text-[10px] font-semibold text-slate-400 pb-1">{d}</div>
            ))}
            {Array.from({ length: startPad }).map((_, i) => <div key={`pad-${i}`} />)}
            {calendarDays.map((day) => {
              const dateStr = format(day, 'yyyy-MM-dd');
              const pnl = dayPnl[dateStr];
              const hasData = pnl !== undefined;
              return (
                <div
                  key={dateStr}
                  className={cn(
                    'flex h-9 w-full items-center justify-center rounded-lg text-xs font-medium transition-all',
                    isToday(day) && 'ring-2 ring-indigo-400',
                    !isSameMonth(day, now) && 'text-slate-300',
                    hasData && pnl > 0 && 'bg-emerald-100 text-emerald-700',
                    hasData && pnl < 0 && 'bg-red-100 text-red-700',
                    hasData && pnl === 0 && 'bg-slate-100 text-slate-500',
                    !hasData && 'text-slate-600 hover:bg-slate-50',
                  )}
                  title={hasData ? `₹${Math.round(pnl).toLocaleString('en-IN')}` : undefined}
                >
                  {format(day, 'd')}
                </div>
              );
            })}
          </div>
          <div className="mt-3 flex items-center justify-center gap-4 text-[10px] text-slate-400">
            <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded bg-emerald-100" /> Profit</span>
            <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded bg-red-100" /> Loss</span>
          </div>
        </div>

        {/* Recent Trades */}
        <div className="lg:col-span-1 animate-slide-up stagger-6 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-slate-700">Recent Trades</h3>
            <button onClick={() => setCurrentPage('tradelog')} className="text-xs text-indigo-500 font-medium hover:text-indigo-600">View All →</button>
          </div>
          {recentTrades.length > 0 ? (
            <div className="space-y-2">
              {recentTrades.map((t) => {
                const pnl = getNetPnl(t);
                return (
                  <div key={t.id} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2.5 transition-colors hover:bg-slate-100">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-slate-800">{t.scrip}</span>
                        <span className={cn('text-[10px] font-bold px-1.5 py-0.5 rounded', t.direction === 'LONG' ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700')}>
                          {t.direction}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-400 mt-0.5">{format(parseISO(t.date), 'dd MMM yyyy')}</p>
                    </div>
                    <span className={cn('text-sm font-bold font-mono', pnl >= 0 ? 'text-emerald-600' : 'text-red-600')}>
                      {pnl >= 0 ? '+' : ''}₹{Math.round(pnl).toLocaleString('en-IN')}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex h-[200px] items-center justify-center text-slate-400 text-sm">No trades yet</div>
          )}
        </div>
      </div>
    </div>
  );
}
