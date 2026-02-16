import { useState, useEffect, useRef } from 'react';

const RANKS = [
  { name: 'Выживший', minPts: 3800, color: 'from-red-500 to-orange-500' },
  { name: 'Мастер', minPts: 3400, color: 'from-purple-500 to-pink-500' },
  { name: 'Бриллиант 1', minPts: 3300, color: 'from-cyan-400 to-blue-500' },
  { name: 'Бриллиант 4', minPts: 3000, color: 'from-cyan-400 to-blue-500' },
  { name: 'Платина 1', minPts: 2500, color: 'from-teal-400 to-emerald-500' },
  { name: 'Золото 1', minPts: 2100, color: 'from-yellow-400 to-amber-500' },
  { name: 'Серебро 1', minPts: 1700, color: 'from-gray-300 to-slate-400' },
  { name: 'Бронза 4', minPts: 0, color: 'from-orange-600 to-amber-700' },
];

const CURRENCIES = {
  RUB: { rate: 1, symbol: '₽', name: 'Рубль' },
  USD: { rate: 0.011, symbol: '$', name: 'Доллар' },
  EUR: { rate: 0.010, symbol: '€', name: 'Евро' },
  KZT: { rate: 5.0, symbol: '₸', name: 'Тенге' },
};

const GAME_BOOSTERS = [
  { id: 1, nickname: 'ProSniper_RU', avatar: '🎯', status: 'online' as const, rating: 4.9, orders: 234, pts: 4200, adr: 520, kda: 4.2 },
  { id: 2, nickname: 'ClutchMaster', avatar: '🔥', status: 'online' as const, rating: 4.8, orders: 189, pts: 3900, adr: 480, kda: 3.8 },
  { id: 3, nickname: 'ShadowKiller', avatar: '👻', status: 'busy' as const, rating: 4.7, orders: 156, pts: 3600, adr: 420, kda: 3.2 },
  { id: 4, nickname: 'AimBot_Legal', avatar: '🤖', status: 'online' as const, rating: 4.6, orders: 128, pts: 3400, adr: 380, kda: 2.8 },
  { id: 5, nickname: 'CampingPro', avatar: '🏕️', status: 'offline' as const, rating: 4.3, orders: 67, pts: 2800, adr: 280, kda: 2.0 },
];

const PC_BOOSTERS = [
  {
    id: 1, nickname: 'TechMaster', avatar: '💻', status: 'online' as const, rating: 4.9, orders: 312,
    services: [{ name: 'Оптимизация Windows', price: 800 }, { name: 'Настройка BIOS', price: 1200 }],
    contacts: { telegram: '@techmaster', discord: 'TechMaster#1234' },
  },
  {
    id: 2, nickname: 'FPS_Booster', avatar: '🚀', status: 'online' as const, rating: 4.8, orders: 256,
    services: [{ name: 'Настройка PUBG', price: 600 }, { name: 'Оптимизация FPS', price: 900 }],
    contacts: { telegram: '@fpsbooster', discord: 'FPSBooster#5678' },
  },
  {
    id: 3, nickname: 'SystemGuru', avatar: '🔧', status: 'busy' as const, rating: 4.7, orders: 189,
    services: [{ name: 'Удаление вирусов', price: 1000 }, { name: 'Восстановление', price: 1500 }],
    contacts: { telegram: '@systemguru', discord: 'SystemGuru#9012' },
  },
];

function getRankByPts(pts: number) {
  for (const rank of RANKS) {
    if (pts >= rank.minPts) return rank;
  }
  return RANKS[RANKS.length - 1];
}

function calculateTIR(pts: number, adr: number, kda: number) {
  const normPts = Math.min(pts / 3800, 1);
  const normAdr = Math.min(adr / 500, 1);
  const normKda = Math.min(kda / 3.5, 1);
  const score = normPts * 0.4 + normAdr * 0.35 + normKda * 0.25;
  return Math.max(1, Math.min(10, Math.ceil((1 - score) * 9) + 1));
}

function getTirModifier(tir: number) {
  const mods: Record<number, { percent: number; type: 'bonus' | 'discount' | 'none' }> = {
    1: { percent: 9.5, type: 'bonus' },
    2: { percent: 7.5, type: 'bonus' },
    3: { percent: 5.5, type: 'bonus' },
    4: { percent: 3.5, type: 'bonus' },
    5: { percent: 0, type: 'none' },
    6: { percent: 1.5, type: 'discount' },
    7: { percent: 3.5, type: 'discount' },
    8: { percent: 5.5, type: 'discount' },
    9: { percent: 7.5, type: 'discount' },
    10: { percent: 9.5, type: 'discount' },
  };
  return mods[tir] || { percent: 0, type: 'none' as const };
}

// Наценка за буст статистики в зависимости от количества матчей
function getStatUnitPrice(matches: number): number {
  const m = Math.max(0, Math.min(matches, 1000));
  if (m <= 100) return 50;
  if (m <= 200) return 150;
  if (m <= 300) return 250;
  if (m <= 400) return 350;
  if (m <= 500) return 450;
  if (m <= 600) return 550;
  if (m <= 700) return 650;
  if (m <= 800) return 750;
  if (m <= 900) return 850;
  return 950; // 901-1000
}

// Время на буст ADR (за каждые 20 ADR) в часах, в зависимости от количества матчей и того, нужен ли буст ранга
function getAdrHoursPer20(matches: number, hasRankBoost: boolean): number {
  const m = Math.max(0, Math.min(matches, 1000));

  // Базовые значения, когда буст ранга не нужен
  const base = () => {
    if (m <= 100) return 1;
    if (m <= 200) return 2;
    if (m <= 300) return 3;
    if (m <= 400) return 4;
    if (m <= 500) return 5;
    if (m <= 600) return 6;
    if (m <= 700) return 7;
    if (m <= 800) return 8;
    if (m <= 900) return 9;
    return 10; // 901-1000
  };

  const v = base();

  // Если буст ранга тоже нужен — увеличиваем затраты времени (усложнённая работа)
  return hasRankBoost ? v * 2 : v;
}

// Время на буст KD (за каждые 0.2 KD) в часах, в зависимости от количества матчей и того, нужен ли буст ранга
function getKdHoursPerStep(matches: number, hasRankBoost: boolean): number {
  const m = Math.max(0, Math.min(matches, 1000));

  // Базовые значения, когда буст ранга не нужен
  const base = () => {
    if (m <= 100) return 1;
    if (m <= 200) return 2;
    if (m <= 300) return 3;
    if (m <= 400) return 4;
    if (m <= 500) return 5;
    if (m <= 600) return 6;
    if (m <= 700) return 7;
    if (m <= 800) return 8;
    if (m <= 900) return 9;
    return 10; // 901-1000
  };

  const v = base();

  // Если буст ранга тоже нужен — увеличиваем затраты времени
  return hasRankBoost ? v * 2 : v;
}

export function BoostPage() {
  const [boostType, setBoostType] = useState<'select' | 'game' | 'pc'>('select');
  const [currentPts, setCurrentPts] = useState(2000);
  const [targetPts, setTargetPts] = useState(3000);
  const [currency, setCurrency] = useState<keyof typeof CURRENCIES>('RUB');
  const [selectedBooster, setSelectedBooster] = useState<typeof GAME_BOOSTERS[0] | null>(null);
  const [showBoosterModal, setShowBoosterModal] = useState(false);
  const [modalPos, setModalPos] = useState({ x: 100, y: 100 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const modalRef = useRef<HTMLDivElement>(null);

  // Дополнительные опции рядом с бустером
  const [needDuoBoost, setNeedDuoBoost] = useState(false);
  const [needStreaming, setNeedStreaming] = useState(false);
  const [needCoaching, setNeedCoaching] = useState(false);
  
  // PC Boost spoiler states
  const [openServices, setOpenServices] = useState<number[]>([]);
  const [openContacts, setOpenContacts] = useState<number[]>([]);

  // Доп. услуга: буст статистики
  const [needStatBoost, setNeedStatBoost] = useState(false);
  const [currentAdr, setCurrentAdr] = useState(250);
  const [currentKd, setCurrentKd] = useState(1.5);
  const [statMatches, setStatMatches] = useState(100);
  const [targetAdr, setTargetAdr] = useState(300);
  const [targetKd, setTargetKd] = useState(2.0);

  const toggleServices = (id: number) => {
    setOpenServices(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const toggleContacts = (id: number) => {
    setOpenContacts(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  useEffect(() => {
    const onMouseMove = (e: MouseEvent) => {
      if (isDragging) {
        setModalPos({ x: e.clientX - dragOffset.x, y: e.clientY - dragOffset.y });
      }
    };
    const onMouseUp = () => setIsDragging(false);

    if (isDragging) {
      document.addEventListener('mousemove', onMouseMove);
      document.addEventListener('mouseup', onMouseUp);
    }
    return () => {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
    };
  }, [isDragging, dragOffset]);

  const handleDragStart = (e: React.MouseEvent) => {
    if (modalRef.current) {
      const rect = modalRef.current.getBoundingClientRect();
      setDragOffset({ x: e.clientX - rect.left, y: e.clientY - rect.top });
      setIsDragging(true);
    }
  };

  // Selection screen
  if (boostType === 'select') {
    return (
      <div className="min-h-screen p-4 md:p-8">
        <div className="mx-auto max-w-5xl">
          <div className="mb-12 text-center">
            <h1 className="mb-4 bg-gradient-to-r from-cyan-400 to-purple-500 bg-clip-text text-4xl md:text-6xl font-bold text-transparent" style={{ fontFamily: 'Orbitron, sans-serif' }}>
              Буст услуги
            </h1>
            <p className="text-xl text-slate-400">Выберите тип буста</p>
          </div>

          <div className="grid gap-8 md:grid-cols-2">
            <button
              onClick={() => setBoostType('game')}
              className="group rounded-3xl border-2 border-purple-500/30 bg-gradient-to-br from-purple-900/30 to-pink-900/30 p-8 text-left transition-all hover:scale-105 hover:border-purple-500/60"
            >
              <div className="text-7xl mb-6">🎮</div>
              <h2 className="text-3xl font-bold text-white mb-3">Игровой Буст</h2>
              <p className="text-slate-400 mb-6">Буст рейтинга в PUBG</p>
              <ul className="space-y-2 text-sm text-slate-300">
                <li>✓ Буст рейтинга до любого ранга</li>
                <li>✓ Калькулятор стоимости</li>
                <li>✓ Выбор бустера</li>
              </ul>
              <div className="mt-6 inline-flex rounded-full bg-purple-500/20 px-4 py-2 text-purple-300">
                Перейти →
              </div>
            </button>

            <button
              onClick={() => setBoostType('pc')}
              className="group rounded-3xl border-2 border-cyan-500/30 bg-gradient-to-br from-cyan-900/30 to-blue-900/30 p-8 text-left transition-all hover:scale-105 hover:border-cyan-500/60"
            >
              <div className="text-7xl mb-6">🖥️</div>
              <h2 className="text-3xl font-bold text-white mb-3">ПК Буст</h2>
              <p className="text-slate-400 mb-6">Оптимизация компьютера</p>
              <ul className="space-y-2 text-sm text-slate-300">
                <li>✓ Оптимизация системы</li>
                <li>✓ Повышение FPS</li>
                <li>✓ Настройка PUBG</li>
              </ul>
              <div className="mt-6 inline-flex rounded-full bg-cyan-500/20 px-4 py-2 text-cyan-300">
                Перейти →
              </div>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // PC Boost
  if (boostType === 'pc') {
    return (
      <div className="min-h-screen p-4 md:p-8">
        <div className="mx-auto max-w-5xl">
          <button onClick={() => setBoostType('select')} className="mb-4 text-slate-400 hover:text-white">
            ← Назад
          </button>
          <h1 className="mb-6 bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-4xl font-bold text-transparent" style={{ fontFamily: 'Orbitron, sans-serif' }}>
            🖥️ ПК Буст
          </h1>

          <div className="space-y-4">
            {PC_BOOSTERS.map((b) => (
              <div key={b.id} className="rounded-2xl border border-slate-700 bg-slate-800/50 p-5 backdrop-blur-sm">
                <div className="flex flex-wrap items-center gap-4">
                  <div className="relative">
                    <div className="h-14 w-14 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-2xl">
                      {b.avatar}
                    </div>
                    <div className={`absolute -bottom-1 -right-1 h-3.5 w-3.5 rounded-full border-2 border-slate-800 ${
                      b.status === 'online' ? 'bg-green-500' : b.status === 'busy' ? 'bg-yellow-500' : 'bg-gray-500'
                    }`} />
                  </div>

                  <div className="flex-1 min-w-[200px]">
                    <h3 className="text-lg font-bold text-white">{b.nickname}</h3>
                    <div className="flex items-center gap-2 text-sm">
                      <span className="text-yellow-400">⭐ {b.rating}</span>
                      <span className="text-slate-400">{b.orders} заказов</span>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() => toggleServices(b.id)}
                      className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium ${
                        openServices.includes(b.id) ? 'border-cyan-500 bg-cyan-500/20 text-cyan-400' : 'border-slate-600 bg-slate-700/50 text-slate-300'
                      }`}
                    >
                      💰 Прайс <span className={`transition-transform ${openServices.includes(b.id) ? 'rotate-180' : ''}`}>▼</span>
                    </button>
                    <button
                      onClick={() => toggleContacts(b.id)}
                      className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium ${
                        openContacts.includes(b.id) ? 'border-purple-500 bg-purple-500/20 text-purple-400' : 'border-slate-600 bg-slate-700/50 text-slate-300'
                      }`}
                    >
                      📞 Связь <span className={`transition-transform ${openContacts.includes(b.id) ? 'rotate-180' : ''}`}>▼</span>
                    </button>
                  </div>
                </div>

                <div className={`overflow-hidden transition-all duration-300 ${openServices.includes(b.id) ? 'mt-4 max-h-96 opacity-100' : 'max-h-0 opacity-0'}`}>
                  <div className="rounded-xl border border-cyan-500/30 bg-slate-900/50 p-4">
                    <div className="grid gap-2 sm:grid-cols-2">
                      {b.services.map((s, i) => (
                        <div key={i} className="flex justify-between rounded-lg bg-slate-800/80 px-3 py-2 text-sm">
                          <span className="text-slate-300">{s.name}</span>
                          <span className="font-bold text-cyan-400">{s.price}₽</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className={`overflow-hidden transition-all duration-300 ${openContacts.includes(b.id) ? 'mt-4 max-h-96 opacity-100' : 'max-h-0 opacity-0'}`}>
                  <div className="rounded-xl border border-purple-500/30 bg-slate-900/50 p-4">
                    <div className="grid gap-2 sm:grid-cols-2">
                      <div className="flex items-center gap-3 rounded-lg bg-blue-500/10 px-3 py-2.5 text-blue-400">
                        💬 <span>{b.contacts.telegram}</span>
                      </div>
                      <div className="flex items-center gap-3 rounded-lg bg-purple-500/10 px-3 py-2.5 text-purple-400">
                        💬 <span>{b.contacts.discord}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Game Boost
  // Расчёт базовой цены за ПТС
  const currentRank = getRankByPts(currentPts);
  const targetRank = getRankByPts(targetPts);
  const ptsDiff = Math.max(0, targetPts - currentPts);
  const pricePerPts = 6; // 30000 / 5000
  const basePriceRank = ptsDiff * pricePerPts;

  // Расчёт цены буста статистики, если он включён
  let statBoostPrice = 0;
  if (needStatBoost) {
    const adrDiff = Math.max(0, targetAdr - currentAdr);
    const kdDiff = Math.max(0, targetKd - currentKd);

    const adrSteps = adrDiff / 10; // каждые 10 ADR
    const kdSteps = kdDiff / 0.2; // каждые 0.2 KD

    const unitPrice = getStatUnitPrice(statMatches);
    const adrPrice = adrSteps * unitPrice;
    const kdPrice = kdSteps * unitPrice;

    let totalStat = adrPrice + kdPrice;

    // Если буст ранга не нужен (все ПТС = 0), делаем скидку 20% на буст статистики
    if (currentPts === 0 && targetPts === 0) {
      totalStat *= 0.8;
    }

    statBoostPrice = totalStat;
  }

  const basePrice = basePriceRank;

  let boosterMod = 0;
  let boosterTir = 5;
  let tirMod: { percent: number; type: 'bonus' | 'discount' | 'none' } = { percent: 0, type: 'none' };

  if (selectedBooster) {
    boosterTir = calculateTIR(selectedBooster.pts, selectedBooster.adr, selectedBooster.kda);
    tirMod = getTirModifier(boosterTir);
    if (tirMod.type === 'bonus') boosterMod = (basePrice + statBoostPrice) * (tirMod.percent / 100);
    else if (tirMod.type === 'discount') boosterMod = -(basePrice + statBoostPrice) * (tirMod.percent / 100);
  }

  // Время на буст ранга (если есть разница ПТС)
  const rankHours = (ptsDiff / 120) * 2; // каждые 120 ПТС = 2 часа

  // Время на буст статистики
  let statHours = 0;
  if (needStatBoost) {
    const adrDiff = Math.max(0, targetAdr - currentAdr);
    const kdDiff = Math.max(0, targetKd - currentKd);
    const adrSteps20 = adrDiff / 20; // каждые 20 ADR
    const kdSteps = kdDiff / 0.2; // каждые 0.2 KD
    const hasRankBoost = ptsDiff > 0;

    const adrHoursPer20 = getAdrHoursPer20(statMatches, hasRankBoost);
    const kdHoursPerStep = getKdHoursPerStep(statMatches, hasRankBoost);

    statHours = adrSteps20 * adrHoursPer20 + kdSteps * kdHoursPerStep;
  }

  // Общее количество часов на буст (ранг + статистика)
  let hoursNeeded = rankHours + statHours;

  // Дуо-буст занимает больше времени: удваиваем общее количество часов
  if (needDuoBoost) {
    hoursNeeded *= 2;
  }

  const workDays = Math.ceil(hoursNeeded / 4);
  const calendarDays = Math.ceil(workDays * (7 / 5));

  // Базовая стоимость до доп. наценок за длительность и доп. опций
  let totalBaseRub = basePrice + statBoostPrice + boosterMod;

  // Наценки за доп. услуги
  let duoSurcharge = 0;
  let streamingSurcharge = 0;
  let coachingSurcharge = 0;

  if (needDuoBoost) {
    duoSurcharge = totalBaseRub * 0.37;
    totalBaseRub += duoSurcharge;
  }
  // Стриминг доступен только если не выбрано параллельное обучение
  if (needStreaming && !needCoaching) {
    streamingSurcharge = totalBaseRub * 0.17;
    totalBaseRub += streamingSurcharge;
  }
  // Параллельное обучение включает в себя услугу стриминга и даёт единую наценку 74%
  if (needCoaching) {
    coachingSurcharge = totalBaseRub * 0.74;
    totalBaseRub += coachingSurcharge;
  }

  // Дополнительная наценка 35% за каждые полные 30 дней (30, 60, 90 и т.д.)
  // Например: 1–29 дней → 0%; 30–59 дней → +35%; 60–89 дней → +70%; 90–119 дней → +105% и т.д.
  const longOrderBlocks = Math.floor(calendarDays / 30);
  const longOrderSurcharge = longOrderBlocks > 0 ? totalBaseRub * (0.35 * longOrderBlocks) : 0;

  const totalRub = Math.round((totalBaseRub + longOrderSurcharge) * 100) / 100;
  const converted = Math.round(totalRub * CURRENCIES[currency].rate * 100) / 100;

  return (
    <div className="min-h-screen p-4 md:p-8">
      <div className="mx-auto max-w-5xl">
        <button onClick={() => setBoostType('select')} className="mb-4 text-slate-400 hover:text-white">
          ← Назад
        </button>
        <h1 className="mb-6 bg-gradient-to-r from-cyan-400 via-purple-500 to-pink-500 bg-clip-text text-4xl font-bold text-transparent" style={{ fontFamily: 'Orbitron, sans-serif' }}>
          🎮 Калькулятор буста
        </h1>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Левая колонка: буст ранга */}
          <div className="space-y-6 rounded-2xl border border-slate-700 bg-slate-800/50 p-6 backdrop-blur-sm">
            <h2 className="text-xl font-bold text-white">Буст ранга</h2>

            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-slate-300">Текущие ПТС</span>
                <span className="text-slate-400">{currentPts}</span>
              </div>
              <input
                type="range"
                min="0" max="10000" step="100"
                value={currentPts}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setCurrentPts(v);
                  if (v > targetPts) setTargetPts(v);
                }}
                className="w-full h-2 rounded-lg bg-slate-700 accent-purple-500"
              />
              <div className={`flex items-center gap-2 rounded-lg bg-gradient-to-r ${currentRank.color} p-3`}>
                🏁 <span className="font-bold text-white">{currentRank.name}</span>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-slate-300">Желаемые ПТС</span>
                <span className="text-slate-400">{targetPts}</span>
              </div>
              <input
                type="range"
                min="0" max="10000" step="100"
                value={targetPts}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  if (v >= currentPts) setTargetPts(v);
                }}
                className="w-full h-2 rounded-lg bg-slate-700 accent-pink-500"
              />
              <div className={`flex items-center gap-2 rounded-lg bg-gradient-to-r ${targetRank.color} p-3`}>
                🎯 <span className="font-bold text-white">{targetRank.name}</span>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm text-slate-300">Валюта</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as keyof typeof CURRENCIES)}
                className="w-full rounded-lg border border-slate-600 bg-slate-700 px-4 py-2 text-white focus:outline-none"
              >
                {Object.entries(CURRENCIES).map(([k, v]) => (
                  <option key={k} value={k}>{v.symbol} {k}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Правая колонка: буст статистики */}
          <div className="space-y-6 rounded-2xl border border-slate-700 bg-slate-800/50 p-6 backdrop-blur-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-white">📈 Буст статистики</h2>
              <label className="flex items-center gap-2 text-sm text-slate-300">
                <input
                  type="checkbox"
                  checked={needStatBoost}
                  onChange={(e) => setNeedStatBoost(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-500 bg-slate-700 text-purple-500"
                />
                Нужен буст статистики
              </label>
            </div>

            <div className={needStatBoost ? 'opacity-100 space-y-4' : 'opacity-40 pointer-events-none space-y-4'}>
              {/* Текущая статистика */}
              <div className="rounded-xl border border-slate-600 bg-slate-900/60 p-4">
                <h3 className="mb-3 text-sm font-bold text-slate-200">Текущая статистика</h3>
                <div className="space-y-3">
                  <div>
                    <div className="flex justify-between text-xs text-slate-400 mb-1">
                      <span>ADR</span>
                      <span>{currentAdr.toFixed(0)}</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1000}
                      step={5}
                      value={currentAdr}
                      onChange={(e) => setCurrentAdr(Number(e.target.value))}
                      className="w-full h-2 rounded-lg bg-slate-700 accent-cyan-500"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs text-slate-400 mb-1">
                      <span>KD</span>
                      <span>{currentKd.toFixed(2)}</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={10}
                      step={0.1}
                      value={currentKd}
                      onChange={(e) => setCurrentKd(Number(e.target.value))}
                      className="w-full h-2 rounded-lg bg-slate-700 accent-amber-500"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs text-slate-400 mb-1">
                      <span>Количество матчей</span>
                      <span>{statMatches}</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1000}
                      step={50}
                      value={statMatches}
                      onChange={(e) => setStatMatches(Number(e.target.value))}
                      className="w-full h-2 rounded-lg bg-slate-700 accent-green-500"
                    />
                  </div>
                </div>
              </div>

              {/* Требуемая статистика */}
              <div className="rounded-xl border border-slate-600 bg-slate-900/60 p-4">
                <h3 className="mb-3 text-sm font-bold text-slate-200">Требуемая статистика</h3>
                <div className="space-y-3">
                  <div>
                    <div className="flex justify-between text-xs text-slate-400 mb-1">
                      <span>ADR</span>
                      <span>{targetAdr.toFixed(0)}</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1000}
                      step={5}
                      value={targetAdr}
                      onChange={(e) => setTargetAdr(Number(e.target.value))}
                      className="w-full h-2 rounded-lg bg-slate-700 accent-cyan-500"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs text-slate-400 mb-1">
                      <span>KD</span>
                      <span>{targetKd.toFixed(2)}</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={10}
                      step={0.1}
                      value={targetKd}
                      onChange={(e) => setTargetKd(Number(e.target.value))}
                      className="w-full h-2 rounded-lg bg-slate-700 accent-amber-500"
                    />
                  </div>
                </div>

                {needStatBoost && (
                  <div className="mt-4 rounded-lg bg-slate-800/80 p-3 text-xs text-slate-300">
                    <div className="flex justify-between mb-1">
                      <span>Наценка за ADR и KD:</span>
                      <span>{Math.round(statBoostPrice)}₽</span>
                    </div>
                    {currentPts === 0 && targetPts === 0 && (
                      <p className="text-emerald-400 mt-1">Скидка 20% за отсутствие буста ранга уже учтена.</p>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Бустер и доп. опции */}
        <div className="mt-6 space-y-4">
          <h2 className="text-xl font-bold text-white mb-2">📦 Бустер</h2>
          <div className="flex flex-col md:flex-row gap-6 items-start">
            {/* Блок выбора бустера */}
            <div className="rounded-2xl border-2 border-dashed border-slate-600 bg-slate-800/30 p-6 w-full md:w-auto">
              {selectedBooster ? (
                <div className="relative flex items-center gap-4">
                  <button
                    onClick={() => setSelectedBooster(null)}
                    className="absolute -right-2 -top-2 h-6 w-6 rounded-full bg-red-500 text-white text-sm"
                  >
                    ✕
                  </button>
                  <div className="h-14 w-14 rounded-xl bg-gradient-to-br from-purple-500 to-pink-600 flex items-center justify-center text-2xl">
                    {selectedBooster.avatar}
                  </div>
                  <div>
                    <div className="font-bold text-white">{selectedBooster.nickname}</div>
                    <div className="text-sm text-slate-400">TIR {boosterTir}</div>
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => setShowBoosterModal(true)}
                  className="flex flex-col items-center gap-3 text-slate-400 hover:text-white"
                >
                  <div className="h-14 w-14 rounded-xl border-2 border-dashed border-slate-600 flex items-center justify-center text-3xl">+</div>
                  <span>Выбрать бустера</span>
                </button>
              )}
            </div>

            {/* Необычные чекбоксы доп. услуг - теперь в виде точек */}
            <div className="flex flex-col gap-3 text-sm text-slate-200 w-full max-w-sm">
              {/* Дуо-буст */}
              <label className="group flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={needDuoBoost}
                  onChange={(e) => setNeedDuoBoost(e.target.checked)}
                  className="peer hidden"
                />
                <div
                  className="h-5 w-5 rounded-full border border-slate-500 bg-slate-800 transition-all duration-300 ease-out
                             group-active:scale-90
                             peer-checked:border-transparent peer-checked:bg-pink-500
                             peer-checked:shadow-[0_0_12px_rgba(236,72,153,0.9)]"
                />
                <span className="font-semibold text-slate-100 transition-colors duration-300 group-hover:text-white">Дуо-буст</span>
              </label>

              {/* Стриминг */}
              <label className={`group flex items-center gap-3 cursor-pointer ${needCoaching ? 'opacity-40 cursor-not-allowed' : ''}`}>
                <input
                  type="checkbox"
                  checked={needStreaming && !needCoaching}
                  onChange={(e) => {
                    if (needCoaching) return;
                    setNeedStreaming(e.target.checked);
                  }}
                  className="peer hidden"
                  disabled={needCoaching}
                />
                <div
                  className="h-5 w-5 rounded-full border border-slate-500 bg-slate-800 transition-all duration-300 ease-out
                             group-active:scale-90
                             peer-checked:border-transparent peer-checked:bg-pink-500
                             peer-checked:shadow-[0_0_12px_rgba(236,72,153,0.9)]"
                />
                <span className="font-semibold text-slate-100 transition-colors duration-300 group-hover:text-white">Стриминг</span>
              </label>

              {/* Параллельное обучение */}
              <label className="group flex flex-col items-start gap-1 cursor-pointer">
                <span className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={needCoaching}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setNeedCoaching(checked);
                      if (checked) {
                        setNeedStreaming(false);
                      }
                    }}
                    className="peer hidden"
                  />
                  <div
                    className="h-5 w-5 rounded-full border border-slate-500 bg-slate-800 transition-all duration-300 ease-out
                               group-active:scale-90
                               peer-checked:border-transparent peer-checked:bg-pink-500
                               peer-checked:shadow-[0_0_12px_rgba(236,72,153,0.9)]"
                  />
                  <span className="font-semibold text-slate-100 transition-colors duration-300 group-hover:text-white">Параллельное обучение</span>
                </span>
                <span className="text-[11px] text-slate-500 ml-6">
                  В эту услугу входит услуга "Стриминга"
                </span>
              </label>
            </div>
          </div>
        </div>

        {/* Блок итоговой стоимости и времени */}
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-cyan-500/40 bg-gradient-to-br from-cyan-900/40 via-purple-900/40 to-pink-900/40 p-6">
            <h2 className="mb-4 text-xl font-bold text-white">💰 Итоговая стоимость</h2>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-400">Буст ранга:</span>
                <span className="text-white">{basePrice.toFixed(2)}₽</span>
              </div>
              {needStatBoost && (
                <div className="flex justify-between">
                  <span className="text-slate-400">Буст статистики:</span>
                  <span className="text-white">{statBoostPrice.toFixed(2)}₽</span>
                </div>
              )}
              {selectedBooster && tirMod.type !== 'none' && (
                <div className="flex justify-between">
                  <span className="text-slate-400">
                    {tirMod.type === 'bonus' ? 'Наценка бустера' : 'Скидка бустера'} (TIR {boosterTir}):
                  </span>
                  <span className={tirMod.type === 'bonus' ? 'text-red-400' : 'text-green-400'}>
                    {tirMod.type === 'bonus' ? '+' : ''}{boosterMod.toFixed(2)}₽
                  </span>
                </div>
              )}

              {/* Наценки за доп. опции */}
              {needDuoBoost && (
                <div className="flex justify-between">
                  <span className="text-slate-400">Наценка за Дуо-буст (+37%):</span>
                  <span className="text-red-400">+{duoSurcharge.toFixed(2)}₽</span>
                </div>
              )}
              {needStreaming && !needCoaching && (
                <div className="flex justify-between">
                  <span className="text-slate-400">Наценка за стриминг (+17%):</span>
                  <span className="text-red-400">+{streamingSurcharge.toFixed(2)}₽</span>
                </div>
              )}
              {needCoaching && (
                <div className="flex justify-between">
                  <span className="text-slate-400">Наценка за параллельное обучение (+74%):</span>
                  <span className="text-red-400">+{coachingSurcharge.toFixed(2)}₽</span>
                </div>
              )}

              {/* Наценка за длительный буст: 35% за каждые полные 30 дней */}
              {longOrderBlocks > 0 && (
                <div className="mt-2 space-y-1 text-xs text-slate-300">
                  {Array.from({ length: longOrderBlocks }).map((_, idx) => {
                    const threshold = (idx + 1) * 30;
                    return (
                      <div key={threshold} className="flex justify-between">
                        <span className="text-slate-400">Кол-во дней &gt; {threshold}:</span>
                        <span className="text-red-400">+35%</span>
                      </div>
                    );
                  })}
                  <div className="flex justify-between text-sm mt-1">
                    <span className="text-slate-400">Суммарная наценка за длительность:</span>
                    <span className="text-red-400">+{longOrderSurcharge.toFixed(2)}₽</span>
                  </div>
                </div>
              )}

              <div className="mt-3 border-t border-slate-700 pt-3 flex justify-between items-center">
                <span className="text-lg text-white">Итого:</span>
                <div className="text-right">
                  <div className="text-3xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
                    {converted} {CURRENCIES[currency].symbol}
                  </div>
                  {currency !== 'RUB' && (
                    <div className="text-sm text-slate-400">≈ {totalRub}₽</div>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-700 bg-slate-800/50 p-6">
            <h2 className="mb-4 text-xl font-bold text-white">⏱️ Время выполнения</h2>
            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-xl bg-slate-900/50 p-4 text-center">
                <div className="text-3xl font-bold text-cyan-400">{hoursNeeded.toFixed(1)}</div>
                <div className="text-sm text-slate-400">часов</div>
              </div>
              <div className="rounded-xl bg-slate-900/50 p-4 text-center">
                <div className="text-3xl font-bold text-purple-400">{calendarDays}</div>
                <div className="text-sm text-slate-400">дней</div>
              </div>
            </div>
            {needDuoBoost && (
              <p className="mt-3 text-xs text-amber-300">
                Зависит от способностей клиента, дни определены неточно и ожидать чуда не стоит.
              </p>
            )}
          </div>
        </div>

        {/* Почему именно мы */}
        <div className="mt-10 rounded-2xl border border-slate-700 bg-slate-800/60 p-6 md:p-8">
          <h2 className="text-center text-2xl font-bold text-white mb-6 tracking-wide" style={{ fontFamily: 'Orbitron, sans-serif' }}>
            ПОЧЕМУ ИМЕННО МЫ?
          </h2>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-xl bg-slate-900/70 border border-emerald-500/40 p-4 text-center shadow-lg shadow-emerald-500/10">
              <div className="text-lg font-bold text-emerald-400 mb-2">Безопасно</div>
              <p className="text-sm text-slate-300/90">
                Мы не используем сторонние программы, а также какие-либо скрипты для упрощения процесса бустинга.
              </p>
            </div>
            <div className="rounded-xl bg-slate-900/70 border border-cyan-500/40 p-4 text-center shadow-lg shadow-cyan-500/10">
              <div className="text-lg font-bold text-cyan-400 mb-2">Быстро</div>
              <p className="text-sm text-slate-300/90">
                Мы не задерживаемся надолго, а стараемся выполнить всё в максимально кратчайшие сроки! Не забывайте, бустеры тоже люди и им нужно отдыхать!
              </p>
            </div>
            <div className="rounded-xl bg-slate-900/70 border border-purple-500/40 p-4 text-center shadow-lg shadow-purple-500/10">
              <div className="text-lg font-bold text-purple-400 mb-2">Надёжно</div>
              <p className="text-sm text-slate-300/90">
                При желании клиента можно получить стрим буста в Discord, Twitch, YouTube или любой другой стриминговой площадке.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-8 text-center">
          <button className="rounded-2xl bg-gradient-to-r from-cyan-400 via-purple-500 to-pink-500 px-12 py-4 text-xl font-bold text-white shadow-lg hover:scale-105 transition-transform duration-200">
            🛒 Оформить заказ
          </button>
        </div>

        {showBoosterModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
            <div
              ref={modalRef}
              style={{ left: modalPos.x, top: modalPos.y }}
              className="absolute w-full max-w-2xl rounded-2xl border border-slate-600 bg-slate-800 shadow-2xl"
            >
              <div
                onMouseDown={handleDragStart}
                className="flex cursor-move items-center justify-between rounded-t-2xl border-b border-slate-700 bg-slate-900 px-6 py-4"
              >
                <h3 className="text-xl font-bold text-white">🎮 Выберите бустера</h3>
                <button onClick={() => setShowBoosterModal(false)} className="text-slate-400 hover:text-white">✕</button>
              </div>
              <div className="max-h-[60vh] overflow-y-auto p-4 space-y-3">
                {GAME_BOOSTERS.map((b) => {
                  const tir = calculateTIR(b.pts, b.adr, b.kda);
                  const mod = getTirModifier(tir);
                  return (
                    <div key={b.id} className="flex items-center gap-4 rounded-xl border border-slate-700 bg-slate-700/50 p-4">
                      <div className="relative">
                        <div className="h-14 w-14 rounded-xl bg-gradient-to-br from-purple-500 to-pink-600 flex items-center justify-center text-2xl">
                          {b.avatar}
                        </div>
                        <div className={`absolute -bottom-1 -right-1 h-3 w-3 rounded-full border-2 border-slate-700 ${
                          b.status === 'online' ? 'bg-green-500' : b.status === 'busy' ? 'bg-yellow-500' : 'bg-gray-500'
                        }`} />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-white">{b.nickname}</span>
                          <span className="rounded-full bg-purple-500/20 px-2 py-0.5 text-xs font-bold text-purple-400">
                            TIR {tir}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 text-sm text-slate-400">
                          <span className="text-yellow-400">⭐ {b.rating}</span>
                          <span>{b.orders} заказов</span>
                          <span className={mod.type === 'bonus' ? 'text-red-400' : mod.type === 'discount' ? 'text-green-400' : ''}>
                            {mod.type === 'bonus' ? `+${mod.percent}%` : mod.type === 'discount' ? `-${mod.percent}%` : '—'}
                          </span>
                        </div>
                      </div>
                      <button
                        onClick={() => { setSelectedBooster(b); setShowBoosterModal(false); }}
                        className="rounded-lg bg-gradient-to-r from-purple-500 to-pink-500 px-4 py-2 text-sm font-medium text-white"
                      >
                        Выбрать
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
