import { useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { HomePage } from './pages/HomePage';
import StatsPage from './pages/StatsPage';
import { TirCalculatorPage } from './pages/TirCalculatorPage';
import { BoostPage } from './pages/BoostPage';
import { UGCPage } from './pages/UGCPage';
import { AdminPage } from './pages/AdminPage';

export function App() {
  const [currentPage, setCurrentPage] = useState('home');

  const renderPage = () => {
    switch (currentPage) {
      case 'home':
        return <HomePage />;
      case 'stats':
        return <StatsPage />;
      case 'calculator':
        return <TirCalculatorPage />;
      case 'boost':
        return <BoostPage />;
      case 'ugc':
        return <UGCPage />;
      case 'admin':
        return <AdminPage />;
      default:
        return <HomePage />;
    }
  };

  return (
    <div className="relative min-h-screen bg-black" style={{ fontFamily: 'Inter, sans-serif' }}>
      <Sidebar currentPage={currentPage} onNavigate={setCurrentPage} />
      <main className="relative z-10">
        {renderPage()}
      </main>
    </div>
  );
}
