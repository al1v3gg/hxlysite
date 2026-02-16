import { useState } from 'react';

interface SidebarProps {
  currentPage: string;
  onNavigate: (page: string) => void;
}

const menuItems = [
  { id: 'home', label: 'Главная', icon: '🏠' },
  { id: 'stats', label: 'Статистика', icon: '📊' },
  { id: 'calculator', label: 'TIR-Калькулятор', icon: '🧮' },
  { id: 'boost', label: 'Буст', icon: '🚀' },
  { id: 'ugc', label: 'UGC', icon: '🎨' },
];

export function Sidebar({ currentPage, onNavigate }: SidebarProps) {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <>
      <div
        className="fixed left-0 top-0 z-40 h-full w-4"
        onMouseEnter={() => setIsHovered(true)}
      />
      
      <div
        className={`fixed left-0 top-0 z-50 h-full transition-all duration-300 ease-out ${
          isHovered ? 'translate-x-0' : '-translate-x-full'
        }`}
        onMouseLeave={() => setIsHovered(false)}
      >
        <div className="flex h-full w-64 flex-col bg-black/95 backdrop-blur-xl border-r border-slate-800 shadow-2xl shadow-black/60">
          <div className="p-6 border-b border-slate-700/50">
            <h2 className="text-2xl font-bold text-slate-100" style={{ fontFamily: 'Orbitron, sans-serif' }}>
              HXLY
            </h2>
            <p className="text-xs text-slate-500 mt-1">PUBG Statistics Platform</p>
          </div>

          <nav className="flex-1 p-4 space-y-2">
            {menuItems.map((item) => (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group ${
                  currentPage === item.id
                    ? 'bg-slate-900 border border-slate-500 text-white shadow-[0_0_20px_rgba(0,0,0,0.7)]'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                <span className="text-xl group-hover:scale-110 transition-transform">
                  {item.icon}
                </span>
                <span className="font-medium">{item.label}</span>
                {currentPage === item.id && (
                  <div className="ml-auto w-2 h-2 rounded-full bg-slate-100 animate-pulse" />
                )}
              </button>
            ))}
          </nav>

          <div className="p-4 border-t border-slate-700/50 space-y-2">
            <button
              onClick={() => {/* TODO: auth modal */}}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl transition-all duration-200 bg-slate-900 text-slate-100 hover:bg-slate-700 border border-slate-600"
            >
              <span className="text-lg">👤</span>
              <span className="font-medium text-sm">Войти</span>
            </button>

            <button
              onClick={() => onNavigate('admin')}
              className={`w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl transition-all duration-200 ${
                currentPage === 'admin'
                  ? 'bg-slate-900 border border-slate-500 text-white'
                  : 'bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 border border-slate-700'
              }`}
            >
              <span className="text-lg">🔐</span>
              <span className="font-medium text-sm">Вход в АП</span>
            </button>
          </div>
        </div>
      </div>

      <div
        className={`fixed left-0 top-1/2 -translate-y-1/2 z-30 transition-opacity duration-300 ${
          isHovered ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <div className="w-1 h-20 bg-slate-500 rounded-r-full opacity-70" />
      </div>
    </>
  );
}
