import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useStore } from '../store';
import { getNetPnl } from '../types';
import {
  format, startOfMonth, endOfMonth, eachDayOfInterval, getDay,
  addMonths, subMonths, isSameDay, parseISO,
} from 'date-fns';
import { cn } from '../utils/cn';

export function CalendarView() {
  const { trades, activeAccountId, strategies } = useStore();
  const [currentMonth, setCurrentMonth] = useState(new Date());

  const accountTrades = useMemo(
    () => trades.filter((t) => !activeAccountId || t.accountId === activeAccountId),
    [trades, activeAccountId]
  );

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const calendarDays = eachDayOfInterval({ start: monthStart, end: monthEnd });
  const startPad = getDay(monthStart);

  const dayData = useMemo(() => {
    const map: Record<string, { pnl: number; trades: typeof accountTrades }> = {};
    accountTrades.forEach((t) => {
      if (!map[t.date]) map[t.date] = { pnl: 0, trades: [] };
      map[t.date].pnl += getNetPnl(t);
      map[t.date].trades.push(t);
    });
    return map;
  }, [accountTrades]);

  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const selectedDayTrades = selectedDate ? dayData[selectedDate]?.trades || [] : [];

  const monthPnl = useMemo(() => {
    return calendarDays.reduce((sum, day) => {
      const dateStr = format(day, 'yyyy-MM-dd');
      return sum + (dayData[dateStr]?.pnl || 0);
    }, 0);
  }, [calendarDays, dayData]);

  const monthTradeCount = useMemo(() => {
    return calendarDays.reduce((sum, day) => {
      const dateStr = format(day, 'yyyy-MM-dd');
      return sum + (dayData[dateStr]?.trades.length || 0);
    }, 0);
  }, [calendarDays, dayData]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 animate-fade-in">Calendar</h1>
        <p className="text-sm text-slate-500 animate-fade-in stagger-1">Daily P&L heatmap view</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Calendar */}
        <div className="lg:col-span-2 animate-slide-up stagger-2 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
          {/* Month Navigation */}
          <div className="flex items-center justify-between mb-6">
            <button onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
              className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600">
              <ChevronLeft size={20} />
            </button>
            <div className="text-center">
              <h2 className="text-lg font-bold text-slate-800">{format(currentMonth, 'MMMM yyyy')}</h2>
              <p className="text-xs text-slate-400">{monthTradeCount} trades · <span className={cn('font-bold font-mono', monthPnl >= 0 ? 'text-emerald-600' : 'text-red-600')}>₹{Math.round(monthPnl).toLocaleString('en-IN')}</span></p>
            </div>
            <button onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
              className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600">
              <ChevronRight size={20} />
            </button>
          </div>

          {/* Weekday Headers */}
          <div className="grid grid-cols-7 gap-2 mb-2">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="text-center text-xs font-bold uppercase tracking-wider text-slate-400 py-2">{d}</div>
            ))}
          </div>

          {/* Day Grid */}
          <div className="grid grid-cols-7 gap-2">
            {Array.from({ length: startPad }).map((_, i) => <div key={`pad-${i}`} />)}
            {calendarDays.map((day) => {
              const dateStr = format(day, 'yyyy-MM-dd');
              const data = dayData[dateStr];
              const isSelected = selectedDate === dateStr;
              const isToday = isSameDay(day, new Date());

              return (
                <button
                  key={dateStr}
                  onClick={() => setSelectedDate(isSelected ? null : dateStr)}
                  className={cn(
                    'group relative flex flex-col items-center justify-center rounded-xl p-2 min-h-[72px] transition-all duration-200 border',
                    isSelected ? 'border-indigo-400 ring-2 ring-indigo-100 shadow-md' : 'border-transparent',
                    isToday && !isSelected && 'border-indigo-200',
                    data ? (
                      data.pnl > 0 ? 'bg-emerald-50 hover:bg-emerald-100' :
                      data.pnl < 0 ? 'bg-red-50 hover:bg-red-100' :
                      'bg-slate-50 hover:bg-slate-100'
                    ) : 'hover:bg-slate-50'
                  )}
                >
                  <span className={cn(
                    'text-sm font-semibold',
                    isToday ? 'text-indigo-600' : 'text-slate-600'
                  )}>
                    {format(day, 'd')}
                  </span>
                  {data && (
                    <>
                      <span className={cn(
                        'text-[10px] font-bold font-mono mt-0.5',
                        data.pnl > 0 ? 'text-emerald-600' : data.pnl < 0 ? 'text-red-600' : 'text-slate-400'
                      )}>
                        {data.pnl > 0 ? '+' : ''}₹{Math.abs(Math.round(data.pnl)).toLocaleString('en-IN')}
                      </span>
                      <span className="text-[8px] text-slate-400">{data.trades.length} trade{data.trades.length !== 1 ? 's' : ''}</span>
                    </>
                  )}
                </button>
              );
            })}
          </div>

          <div className="mt-4 flex items-center justify-center gap-6 text-xs text-slate-400">
            <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-emerald-100 border border-emerald-200" /> Profit Day</span>
            <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-red-100 border border-red-200" /> Loss Day</span>
            <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-slate-100 border border-slate-200" /> Break Even</span>
          </div>
        </div>

        {/* Day Detail Sidebar */}
        <div className="animate-slide-up stagger-3 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
          <h3 className="text-sm font-semibold text-slate-700 mb-4">
            {selectedDate ? format(parseISO(selectedDate), 'EEEE, dd MMM yyyy') : 'Select a day'}
          </h3>
          {selectedDate && selectedDayTrades.length > 0 ? (
            <div className="space-y-3">
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-[10px] font-bold uppercase text-slate-400">Day P&L</p>
                <p className={cn('text-xl font-bold font-mono',
                  (dayData[selectedDate]?.pnl || 0) >= 0 ? 'text-emerald-600' : 'text-red-600'
                )}>
                  ₹{Math.round(dayData[selectedDate]?.pnl || 0).toLocaleString('en-IN')}
                </p>
              </div>
              <div className="space-y-2 max-h-[400px] overflow-y-auto">
                {selectedDayTrades.map((t) => {
                  const pnl = getNetPnl(t);
                  const strat = strategies.find((s) => s.id === t.strategyId);
                  return (
                    <div key={t.id} className="rounded-xl border border-slate-100 p-3 transition hover:bg-slate-50">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-slate-800">{t.scrip}</span>
                          <span className={cn('text-[10px] font-bold px-1.5 py-0.5 rounded',
                            t.direction === 'LONG' ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'
                          )}>{t.direction}</span>
                        </div>
                        <span className={cn('text-xs font-bold font-mono', pnl >= 0 ? 'text-emerald-600' : 'text-red-600')}>
                          {pnl >= 0 ? '+' : ''}₹{Math.round(pnl).toLocaleString('en-IN')}
                        </span>
                      </div>
                      <div className="mt-1.5 flex items-center gap-3 text-[10px] text-slate-400">
                        <span>{t.segment}</span>
                        <span>Qty: {t.quantity}</span>
                        {strat && <span className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full" style={{ background: strat.color }} />{strat.name}</span>}
                      </div>
                      {t.notes && <p className="mt-1.5 text-[10px] text-slate-400 line-clamp-2">{t.notes}</p>}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-16 text-slate-300">
              <p className="text-sm">No trades on this day</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
