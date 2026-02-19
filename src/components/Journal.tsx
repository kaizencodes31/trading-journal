import { useMemo, useState } from 'react';
import { Edit3, ExternalLink, Hash, Search, Save, X } from 'lucide-react';
import { useStore } from '../store';
import type { Trade } from '../types';
import { format, parseISO } from 'date-fns';
import { cn } from '../utils/cn';

const extractTags = (notes: string): string[] => {
  const matches = notes.match(/#[\w-]+/g) || [];
  return Array.from(new Set(matches.map((t) => t.toLowerCase())));
};

export function Journal() {
  const { trades, activeAccountId, updateTrade, setCurrentPage, setEditingTradeId } = useStore();
  const [query, setQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftNote, setDraftNote] = useState('');

  const accountTrades = useMemo(
    () => trades.filter((t) => (!activeAccountId || t.accountId === activeAccountId) && t.notes.trim()),
    [trades, activeAccountId]
  );

  const journalEntries = useMemo(() => {
    const items = accountTrades.map((t) => {
      const noteTags = extractTags(t.notes);
      return { ...t, noteTags };
    });

    if (!query.trim()) return items;
    const q = query.trim().toLowerCase();
    return items.filter((t) => {
      if (q.startsWith('#')) {
        return t.noteTags.some((tag) => tag.includes(q));
      }
      return t.notes.toLowerCase().includes(q) || t.scrip.toLowerCase().includes(q);
    });
  }, [accountTrades, query]);

  const openTrade = (tradeId: string) => {
    setEditingTradeId(tradeId);
    setCurrentPage('addtrade');
  };

  const startEdit = (t: Trade) => {
    setEditingId(t.id);
    setDraftNote(t.notes);
  };

  const saveEdit = (id: string) => {
    updateTrade(id, { notes: draftNote });
    setEditingId(null);
    setDraftNote('');
  };

  const cancelEdit = () => {
    setEditingId(null);
    setDraftNote('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 animate-fade-in">Journal</h1>
        <p className="text-sm text-slate-500 animate-fade-in stagger-1">All your trade notes in one place</p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-full max-w-md">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search notes or use #tags"
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 outline-none"
          />
        </div>
        <span className="text-xs text-slate-400">{journalEntries.length} note{journalEntries.length !== 1 ? 's' : ''}</span>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {journalEntries.map((t) => (
          <div key={t.id} className="animate-slide-up rounded-2xl border border-slate-100 bg-white p-5 shadow-sm transition hover:shadow-md">
            <div className="flex items-start justify-between gap-3">
              <button onClick={() => openTrade(t.id)} className="text-left">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-slate-800">{t.scrip}</span>
                  <span className={cn('text-[10px] font-bold px-1.5 py-0.5 rounded', t.direction === 'LONG' ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700')}>
                    {t.direction}
                  </span>
                </div>
                <p className="text-[10px] text-slate-400 mt-1">{format(parseISO(t.date), 'dd MMM yyyy')}</p>
              </button>
              <div className="flex items-center gap-2">
                <button onClick={() => openTrade(t.id)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-50 hover:text-indigo-600">
                  <ExternalLink size={14} />
                </button>
                {editingId !== t.id && (
                  <button onClick={() => startEdit(t)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-50 hover:text-indigo-600">
                    <Edit3 size={14} />
                  </button>
                )}
              </div>
            </div>

            {editingId === t.id ? (
              <div className="mt-4 space-y-3">
                <textarea
                  value={draftNote}
                  onChange={(e) => setDraftNote(e.target.value)}
                  rows={4}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 outline-none"
                />
                <div className="flex items-center gap-2">
                  <button onClick={() => saveEdit(t.id)} className="flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700">
                    <Save size={14} /> Save
                  </button>
                  <button onClick={cancelEdit} className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50">
                    <X size={14} /> Cancel
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-4">
                <p className="text-sm text-slate-600 whitespace-pre-wrap">{t.notes}</p>
                {t.noteTags.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {t.noteTags.map((tag) => (
                      <button key={tag} onClick={() => setQuery(tag)} className="flex items-center gap-1 rounded-lg bg-indigo-50 px-2 py-1 text-[10px] font-semibold text-indigo-600">
                        <Hash size={10} /> {tag}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      {journalEntries.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white py-16 text-center text-slate-400">
          No journal notes yet. Add notes in the trade form.
        </div>
      )}
    </div>
  );
}
