import { Sidebar } from './components/Sidebar';
import { Dashboard } from './components/Dashboard';
import { TradeLog } from './components/TradeLog';
import { AddTrade } from './components/AddTrade';
import { CalendarView } from './components/CalendarView';
import { Strategies } from './components/Strategies';
import { Settings } from './components/Settings';
import { useStore } from './store';
import { cn } from './utils/cn';

export function App() {
  const { currentPage, sidebarOpen } = useStore();

  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard': return <Dashboard />;
      case 'tradelog': return <TradeLog />;
      case 'addtrade': return <AddTrade />;
      case 'calendar': return <CalendarView />;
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
          sidebarOpen ? 'ml-64' : 'ml-[72px]'
        )}
      >
        <div className="px-6 py-6 lg:px-8">
          <div key={currentPage} className="animate-fade-in">
            {renderPage()}
          </div>
        </div>
      </main>
    </div>
  );
}
