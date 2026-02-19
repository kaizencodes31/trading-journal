import { useEffect } from 'react';
import { Menu } from 'lucide-react';
import { Sidebar } from './components/Sidebar';
import { Dashboard } from './components/Dashboard';
import { TradeLog } from './components/TradeLog';
import { AddTrade } from './components/AddTrade';
import { CalendarView } from './components/CalendarView';
import { Strategies } from './components/Strategies';
import { Settings } from './components/Settings';
import { Journal } from './components/Journal';
import { Analytics } from './components/Analytics';
import { useStore } from './store';
import { cn } from './utils/cn';

export function App() {
  const { currentPage, sidebarOpen, theme, toggleSidebar } = useStore();

  useEffect(() => {
    document.body.classList.remove('theme-light', 'theme-dark', 'theme-custom');
    document.body.style.removeProperty('--tv-primary');
    document.body.style.removeProperty('--tv-bg');
    document.body.style.removeProperty('--tv-surface');
    document.body.style.removeProperty('--tv-text');
    document.body.style.removeProperty('--tv-muted');
    document.body.style.removeProperty('--tv-border');

    if (theme.mode === 'dark') {
      document.body.classList.add('theme-dark');
    } else if (theme.mode === 'custom') {
      document.body.classList.add('theme-custom');
      document.body.style.setProperty('--tv-primary', theme.custom.primary);
      document.body.style.setProperty('--tv-bg', theme.custom.background);
      document.body.style.setProperty('--tv-surface', theme.custom.surface);
      document.body.style.setProperty('--tv-text', theme.custom.text);
      document.body.style.setProperty('--tv-muted', '#94a3b8');
      document.body.style.setProperty('--tv-border', 'color-mix(in srgb, var(--tv-surface) 70%, #000 30%)');
    } else {
      document.body.classList.add('theme-light');
    }
  }, [theme]);

  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard': return <Dashboard />;
      case 'tradelog': return <TradeLog />;
      case 'addtrade': return <AddTrade />;
      case 'calendar': return <CalendarView />;
      case 'analytics': return <Analytics />;
      case 'journal': return <Journal />;
      case 'strategies': return <Strategies />;
      case 'settings': return <Settings />;
      default: return <Dashboard />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Sidebar />
      <main
        className={cn(
          'min-h-screen transition-all duration-300 ease-in-out',
          sidebarOpen ? 'ml-64' : 'ml-[72px]',
          'lg:ml-64',
          'max-lg:ml-0'
        )}
      >
        <div className="sticky top-0 z-30 flex items-center gap-3 border-b border-slate-100 bg-white/90 px-4 py-3 backdrop-blur lg:hidden">
          <button
            onClick={toggleSidebar}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500"
          >
            <Menu size={18} />
          </button>
          <div>
            <p className="text-sm font-semibold text-slate-800">TradeVault</p>
            <p className="text-[10px] text-slate-400">{currentPage.toUpperCase()}</p>
          </div>
        </div>
        <div className="px-4 py-5 sm:px-6 lg:px-8">
          <div key={currentPage} className="animate-fade-in">
            {renderPage()}
          </div>
        </div>
      </main>
    </div>
  );
}
