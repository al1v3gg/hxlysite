import { useState, useRef } from 'react';

export function AdminPage() {
  const [stage, setStage] = useState<'password' | 'pin' | 'admin'>('password');
  const [password, setPassword] = useState('');
  const [pin, setPin] = useState(['', '', '', '', '', '']);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingText, setLoadingText] = useState('');
  const [progress, setProgress] = useState(0);
  const [tab, setTab] = useState<'dashboard' | 'ugc' | 'users' | 'settings'>('dashboard');
  const pinRefs = useRef<(HTMLInputElement | null)[]>([]);

  const handlePassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (password === 'admin') {
      setError('');
      setLoading(true);
      setProgress(0);
      setLoadingText('Проверка пароля...');
      
      const interval = setInterval(() => {
        setProgress(p => Math.min(p + 2, 100));
      }, 40);

      setTimeout(() => setLoadingText('Инициализация...'), 700);
      setTimeout(() => setLoadingText('Подготовка...'), 1400);
      setTimeout(() => {
        clearInterval(interval);
        setLoading(false);
        setStage('pin');
        setTimeout(() => pinRefs.current[0]?.focus(), 100);
      }, 2200);
    } else {
      setError('Неверный пароль');
      setPassword('');
    }
  };

  const handlePinChange = (i: number, v: string) => {
    if (!/^\d*$/.test(v)) return;
    const newPin = [...pin];
    newPin[i] = v.slice(-1);
    setPin(newPin);
    if (v && i < 5) pinRefs.current[i + 1]?.focus();

    const full = newPin.join('');
    if (full.length === 6) {
      setTimeout(() => {
        if (full === '203812') {
          setError('');
          setLoading(true);
          setProgress(0);
          setLoadingText('Верификация...');
          
          const interval = setInterval(() => {
            setProgress(p => Math.min(p + 1.5, 100));
          }, 30);

          setTimeout(() => setLoadingText('Загрузка панели...'), 800);
          setTimeout(() => setLoadingText('Добро пожаловать! ✓'), 2000);
          setTimeout(() => {
            clearInterval(interval);
            setLoading(false);
            setStage('admin');
          }, 2800);
        } else {
          setError('Неверный пин-код');
          setPin(['', '', '', '', '', '']);
          setTimeout(() => pinRefs.current[0]?.focus(), 100);
        }
      }, 300);
    }
  };

  const handlePinKey = (i: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !pin[i] && i > 0) {
      pinRefs.current[i - 1]?.focus();
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="text-center">
          <div className="relative w-32 h-32 mx-auto mb-8">
            <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-cyan-500 border-r-purple-500 animate-spin" />
            <div className="absolute inset-2 rounded-full border-4 border-transparent border-b-red-500 border-l-orange-500 animate-spin" style={{ animationDirection: 'reverse' }} />
            <div className="absolute inset-4 rounded-full bg-gradient-to-br from-cyan-500/20 to-purple-500/20 flex items-center justify-center">
              <span className="text-4xl animate-bounce">🔐</span>
            </div>
          </div>
          <h2 className="text-2xl font-bold text-white mb-4" style={{ fontFamily: 'Orbitron, sans-serif' }}>
            {loadingText}
          </h2>
          <div className="w-80 mx-auto">
            <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
              <div className="h-full bg-gradient-to-r from-cyan-500 via-purple-500 to-red-500 transition-all" style={{ width: `${progress}%` }} />
            </div>
            <p className="text-slate-400 mt-2 text-sm">{Math.round(progress)}%</p>
          </div>
        </div>
      </div>
    );
  }

  if (stage === 'password') {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-800/80 p-8 backdrop-blur-xl">
          <div className="text-center mb-8">
            <div className="text-7xl mb-4 animate-bounce">🔐</div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-red-400 to-orange-500 bg-clip-text text-transparent" style={{ fontFamily: 'Orbitron, sans-serif' }}>
              Админ-Панель
            </h1>
            <p className="text-slate-400 text-sm mt-2">Введите пароль</p>
          </div>
          <form onSubmit={handlePassword} className="space-y-4">
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-slate-600 bg-slate-900/50 px-4 py-4 text-white text-lg focus:border-red-500 focus:outline-none"
              autoFocus
            />
            {error && (
              <div className="rounded-xl bg-red-500/20 border border-red-500/30 p-4 text-red-400 text-center">
                ⚠️ {error}
              </div>
            )}
            <button type="submit" className="w-full rounded-xl bg-gradient-to-r from-red-500 to-orange-500 py-4 font-bold text-white text-lg hover:scale-[1.02]">
              Войти →
            </button>
          </form>
          <div className="mt-6 text-center">
            <span className="text-xs text-slate-400">Пароль: <code className="text-cyan-400 bg-slate-800 px-2 py-0.5 rounded">admin</code></span>
          </div>
        </div>
      </div>
    );
  }

  if (stage === 'pin') {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="w-full max-w-lg rounded-3xl border border-slate-600 bg-gradient-to-br from-slate-800/90 to-slate-900/90 p-10 backdrop-blur-xl">
          <div className="text-center mb-10">
            <div className="w-24 h-24 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-cyan-500/20 to-purple-500/20 flex items-center justify-center border border-cyan-500/30">
              <span className="text-5xl">🛡️</span>
            </div>
            <h1 className="text-3xl font-bold text-white mb-3" style={{ fontFamily: 'Orbitron, sans-serif' }}>
              Двухфакторная аутентификация
            </h1>
            <p className="text-slate-400">Введите 6-значный PIN-код</p>
          </div>
          <div className="flex justify-center gap-3 mb-8">
            {pin.map((digit, i) => (
              <input
                key={i}
                ref={(el) => { pinRefs.current[i] = el; }}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={(e) => handlePinChange(i, e.target.value)}
                onKeyDown={(e) => handlePinKey(i, e)}
                className={`w-14 h-16 text-center text-2xl font-bold rounded-xl border-2 bg-slate-900/50 text-white focus:outline-none ${
                  digit ? 'border-cyan-500 shadow-lg shadow-cyan-500/30' : 'border-slate-600 focus:border-purple-500'
                }`}
                style={{ fontFamily: 'Orbitron, sans-serif' }}
              />
            ))}
          </div>
          {error && (
            <div className="rounded-xl bg-red-500/20 border border-red-500/30 p-4 text-red-400 text-center mb-6">
              ⚠️ {error}
            </div>
          )}
          <div className="text-center">
            <span className="text-sm text-slate-300">PIN: <code className="text-cyan-400 bg-slate-800 px-2 py-0.5 rounded font-bold">203812</code></span>
          </div>
          <button
            onClick={() => { setStage('password'); setPassword(''); setPin(['', '', '', '', '', '']); setError(''); }}
            className="w-full mt-6 py-3 rounded-xl border border-slate-600 text-slate-400 hover:text-white"
          >
            ← Назад
          </button>
        </div>
      </div>
    );
  }

  // Admin Panel
  return (
    <div className="min-h-screen p-4 md:p-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-red-400 to-orange-500 bg-clip-text text-transparent" style={{ fontFamily: 'Orbitron, sans-serif' }}>
              Админ-Панель
            </h1>
            <p className="text-slate-400 mt-1">Управление HXLY</p>
          </div>
          <button
            onClick={() => { setStage('password'); setPassword(''); setPin(['', '', '', '', '', '']); }}
            className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2 text-red-400 hover:bg-red-500/20"
          >
            🚪 Выйти
          </button>
        </div>

        <div className="mb-6 flex flex-wrap gap-2">
          {[
            { id: 'dashboard', label: 'Дашборд', icon: '📊' },
            { id: 'ugc', label: 'UGC', icon: '🎨' },
            { id: 'users', label: 'Пользователи', icon: '👥' },
            { id: 'settings', label: 'Настройки', icon: '⚙️' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id as typeof tab)}
              className={`flex items-center gap-2 rounded-xl px-5 py-3 font-medium ${
                tab === t.id
                  ? 'bg-gradient-to-r from-red-500/20 to-orange-500/20 border border-red-500/30 text-white'
                  : 'bg-slate-800/50 border border-slate-700 text-slate-400'
              }`}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>

        {tab === 'dashboard' && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: 'Всего UGC', value: '24', icon: '📁', color: 'from-cyan-500 to-blue-500' },
              { label: 'На модерации', value: '3', icon: '⏳', color: 'from-yellow-500 to-orange-500' },
              { label: 'Пользователей', value: '156', icon: '👥', color: 'from-purple-500 to-pink-500' },
              { label: 'Просмотров', value: '12.5K', icon: '👁️', color: 'from-green-500 to-emerald-500' },
            ].map((stat, i) => (
              <div key={i} className="rounded-xl border border-slate-700 bg-slate-800/50 p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-2xl">{stat.icon}</span>
                  <span className={`text-2xl font-bold bg-gradient-to-r ${stat.color} bg-clip-text text-transparent`}>
                    {stat.value}
                  </span>
                </div>
                <p className="text-sm text-slate-400">{stat.label}</p>
              </div>
            ))}
          </div>
        )}

        {tab === 'ugc' && (
          <div className="rounded-xl border border-slate-700 bg-slate-800/50 p-6">
            <h2 className="text-xl font-bold text-white mb-4">🎨 UGC Контент</h2>
            <p className="text-slate-400">Здесь вы можете управлять пользовательским контентом</p>
          </div>
        )}

        {tab === 'users' && (
          <div className="rounded-xl border border-slate-700 bg-slate-800/50 p-6">
            <h2 className="text-xl font-bold text-white mb-4">👥 Пользователи</h2>
            <p className="text-slate-400">Управление пользователями сайта</p>
          </div>
        )}

        {tab === 'settings' && (
          <div className="rounded-xl border border-slate-700 bg-slate-800/50 p-6">
            <h2 className="text-xl font-bold text-white mb-6">⚙️ Настройки</h2>
            <div className="space-y-4 max-w-md">
              <div>
                <label className="block text-sm text-slate-400 mb-2">Название сайта</label>
                <input type="text" defaultValue="HXLY" className="w-full rounded-lg border border-slate-600 bg-slate-700 px-4 py-2 text-white" />
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-2">API Ключ</label>
                <input type="password" defaultValue="***" className="w-full rounded-lg border border-slate-600 bg-slate-700 px-4 py-2 text-white" />
              </div>
              <button className="rounded-lg bg-gradient-to-r from-cyan-500 to-purple-500 px-6 py-2 font-medium text-white">
                Сохранить
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
