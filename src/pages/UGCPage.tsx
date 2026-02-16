import { useState } from 'react';

const mockUGC = [
  { id: 1, title: 'Гайд по M416', author: 'ProPlayer123', type: 'guide', thumbnail: '🎯', likes: 234, views: 1523 },
  { id: 2, title: 'Эпичный вайп сквада', author: 'ClutchMaster', type: 'clip', thumbnail: '🎬', likes: 567, views: 3421 },
  { id: 3, title: 'Позиционирование в финалах', author: 'TacticsGuru', type: 'video', thumbnail: '📹', likes: 891, views: 5678 },
  { id: 4, title: 'Fan Art - PUBG Warrior', author: 'ArtistPro', type: 'artwork', thumbnail: '🎨', likes: 123, views: 890 },
  { id: 5, title: 'Лучшие дропы на Мирамаре', author: 'DropHunter', type: 'guide', thumbnail: '📍', likes: 456, views: 2345 },
  { id: 6, title: '1v4 Clutch с AWM', author: 'SniperKing', type: 'clip', thumbnail: '🎬', likes: 789, views: 4567 },
];

const typeLabels: Record<string, string> = {
  all: 'Все',
  guide: 'Гайды',
  video: 'Видео',
  clip: 'Клипы',
  artwork: 'Арт'
};

export function UGCPage() {
  const [filter, setFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'likes' | 'views'>('views');

  const filtered = mockUGC
    .filter(item => filter === 'all' || item.type === filter)
    .sort((a, b) => b[sortBy] - a[sortBy]);

  return (
    <div className="min-h-screen p-4 md:p-8">
      <div className="mx-auto max-w-5xl">
        <div className="mb-8 text-center">
          <h1 className="mb-2 bg-gradient-to-r from-cyan-400 to-purple-500 bg-clip-text text-4xl font-bold text-transparent" style={{ fontFamily: 'Orbitron, sans-serif' }}>
            UGC Контент
          </h1>
          <p className="text-slate-400">Пользовательский контент от сообщества</p>
        </div>

        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-700 bg-slate-800/50 p-4">
          <div className="flex flex-wrap gap-2">
            {Object.entries(typeLabels).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setFilter(key)}
                className={`rounded-lg px-4 py-2 text-sm font-medium ${
                  filter === key
                    ? 'bg-gradient-to-r from-cyan-500 to-purple-500 text-white'
                    : 'bg-slate-700 text-slate-400'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'likes' | 'views')}
            className="rounded-lg border border-slate-600 bg-slate-700 px-3 py-2 text-sm text-white"
          >
            <option value="views">По просмотрам</option>
            <option value="likes">По лайкам</option>
          </select>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="group cursor-pointer rounded-xl border border-slate-700 bg-slate-800/50 overflow-hidden transition hover:border-cyan-500/50 hover:scale-105"
            >
              <div className="relative aspect-video bg-gradient-to-br from-slate-700 to-slate-800 flex items-center justify-center text-6xl">
                {item.thumbnail}
                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                  <span className="text-4xl">▶️</span>
                </div>
                <div className="absolute top-2 right-2 rounded bg-slate-900/80 px-2 py-1 text-xs text-white">
                  {typeLabels[item.type]}
                </div>
              </div>
              <div className="p-4">
                <h3 className="mb-1 font-medium text-white group-hover:text-cyan-400">{item.title}</h3>
                <p className="mb-3 text-sm text-slate-400">{item.author}</p>
                <div className="flex items-center gap-4 text-xs text-slate-500">
                  <span>👁️ {item.views.toLocaleString()}</span>
                  <span>❤️ {item.likes.toLocaleString()}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
