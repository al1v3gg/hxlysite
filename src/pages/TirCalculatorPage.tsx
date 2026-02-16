import { useState, useMemo } from 'react';

const RANKS = [
  { name: 'Выживший', minPts: 3800, color: 'from-red-500 to-orange-500' },
  { name: 'Мастер', minPts: 3400, color: 'from-purple-500 to-pink-500' },
  { name: 'Бриллиант 1', minPts: 3300, color: 'from-cyan-400 to-blue-500' },
  { name: 'Бриллиант 2', minPts: 3200, color: 'from-cyan-400 to-blue-500' },
  { name: 'Бриллиант 3', minPts: 3100, color: 'from-cyan-400 to-blue-500' },
  { name: 'Бриллиант 4', minPts: 3000, color: 'from-cyan-400 to-blue-500' },
  { name: 'Кристалл 1', minPts: 2900, color: 'from-blue-400 to-indigo-500' },
  { name: 'Кристалл 2', minPts: 2800, color: 'from-blue-400 to-indigo-500' },
  { name: 'Кристалл 3', minPts: 2700, color: 'from-blue-400 to-indigo-500' },
  { name: 'Кристалл 4', minPts: 2600, color: 'from-blue-400 to-indigo-500' },
  { name: 'Платина 1', minPts: 2500, color: 'from-teal-400 to-emerald-500' },
  { name: 'Платина 2', minPts: 2400, color: 'from-teal-400 to-emerald-500' },
  { name: 'Платина 3', minPts: 2300, color: 'from-teal-400 to-emerald-500' },
  { name: 'Платина 4', minPts: 2200, color: 'from-teal-400 to-emerald-500' },
  { name: 'Золото 1', minPts: 2100, color: 'from-yellow-400 to-amber-500' },
  { name: 'Золото 2', minPts: 2000, color: 'from-yellow-400 to-amber-500' },
  { name: 'Золото 3', minPts: 1900, color: 'from-yellow-400 to-amber-500' },
  { name: 'Золото 4', minPts: 1800, color: 'from-yellow-400 to-amber-500' },
  { name: 'Серебро 1', minPts: 1700, color: 'from-gray-300 to-slate-400' },
  { name: 'Серебро 2', minPts: 1600, color: 'from-gray-300 to-slate-400' },
  { name: 'Серебро 3', minPts: 1500, color: 'from-gray-300 to-slate-400' },
  { name: 'Серебро 4', minPts: 1400, color: 'from-gray-300 to-slate-400' },
  { name: 'Бронза 1', minPts: 1300, color: 'from-orange-600 to-amber-700' },
  { name: 'Бронза 2', minPts: 1200, color: 'from-orange-600 to-amber-700' },
  { name: 'Бронза 3', minPts: 1100, color: 'from-orange-600 to-amber-700' },
  { name: 'Бронза 4', minPts: 0, color: 'from-orange-600 to-amber-700' },
];

const TIR1_PTS = 3800;
const TIR1_ADR = 500;
const TIR1_KDA = 3.5;
const W_PTS = 0.4;
const W_ADR = 0.35;
const W_KDA = 0.25;

function getRankByPts(pts: number) {
  for (const rank of RANKS) {
    if (pts >= rank.minPts) return rank;
  }
  return RANKS[RANKS.length - 1];
}

function calculateTIR(pts: number, adr: number, kda: number) {
  const normPts = Math.min(pts / TIR1_PTS, 1);
  const normAdr = Math.min(adr / TIR1_ADR, 1);
  const normKda = Math.min(kda / TIR1_KDA, 1);
  const score = normPts * W_PTS + normAdr * W_ADR + normKda * W_KDA;
  const tir = Math.max(1, Math.min(10, Math.ceil((1 - score) * 9) + 1));
  return { tir, score, normPts, normAdr, normKda };
}

function getTirColor(tir: number) {
  if (tir === 1) return 'from-red-500 to-orange-500';
  if (tir <= 3) return 'from-purple-500 to-pink-500';
  if (tir <= 5) return 'from-cyan-400 to-blue-500';
  if (tir <= 7) return 'from-yellow-400 to-amber-500';
  return 'from-gray-400 to-slate-500';
}

function getTirLabel(tir: number) {
  if (tir === 1) return 'Элитный';
  if (tir <= 3) return 'Высокий';
  if (tir <= 5) return 'Средний';
  if (tir <= 7) return 'Ниже среднего';
  return 'Низкий';
}

export function TirCalculatorPage() {
  const [pts, setPts] = useState(2000);
  const [adr, setAdr] = useState(250);
  const [kda, setKda] = useState(1.5);

  const currentRank = useMemo(() => getRankByPts(pts), [pts]);
  const tirResult = useMemo(() => calculateTIR(pts, adr, kda), [pts, adr, kda]);

  return (
    <div className="min-h-screen p-4 md:p-8">
      <div className="mx-auto max-w-4xl">
        <div className="mb-8 text-center">
          <h1 className="mb-2 bg-gradient-to-r from-cyan-400 to-purple-500 bg-clip-text text-4xl font-bold text-transparent" style={{ fontFamily: 'Orbitron, sans-serif' }}>
            TIR Калькулятор
          </h1>
          <p className="text-slate-400">Рассчитайте свой уровень игры</p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <div className="space-y-6 rounded-2xl border border-slate-700 bg-slate-800/50 p-6 backdrop-blur-sm">
            <h2 className="text-xl font-semibold text-white">Ваши показатели</h2>
            
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-sm text-slate-300">ПТС</label>
                <span className="text-sm text-slate-400">{pts}</span>
              </div>
              <input
                type="range"
                min="0"
                max="10000"
                step="100"
                value={pts}
                onChange={(e) => setPts(Number(e.target.value))}
                className="w-full h-2 rounded-lg bg-slate-700 accent-cyan-500"
              />
              <input
                type="number"
                value={pts}
                onChange={(e) => setPts(Math.max(0, Math.min(10000, Number(e.target.value))))}
                className="w-full rounded-lg border border-slate-600 bg-slate-700 px-4 py-2 text-white focus:border-cyan-500 focus:outline-none"
              />
              <div className={`flex items-center gap-2 rounded-lg bg-gradient-to-r ${currentRank.color} p-3`}>
                <span className="text-2xl">🏆</span>
                <div>
                  <div className="text-xs text-white/80">Ранг:</div>
                  <div className="font-bold text-white">{currentRank.name}</div>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-sm text-slate-300">ADR</label>
                <span className="text-sm text-slate-400">{adr}</span>
              </div>
              <input
                type="range"
                min="0"
                max="1000"
                step="10"
                value={adr}
                onChange={(e) => setAdr(Number(e.target.value))}
                className="w-full h-2 rounded-lg bg-slate-700 accent-purple-500"
              />
              <input
                type="number"
                value={adr}
                onChange={(e) => setAdr(Math.max(0, Math.min(1000, Number(e.target.value))))}
                className="w-full rounded-lg border border-slate-600 bg-slate-700 px-4 py-2 text-white focus:border-purple-500 focus:outline-none"
              />
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-sm text-slate-300">KDA</label>
                <span className="text-sm text-slate-400">{kda.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min="0"
                max="10"
                step="0.1"
                value={kda}
                onChange={(e) => setKda(Number(e.target.value))}
                className="w-full h-2 rounded-lg bg-slate-700 accent-amber-500"
              />
              <input
                type="number"
                step="0.1"
                value={kda}
                onChange={(e) => setKda(Math.max(0, Math.min(10, Number(e.target.value))))}
                className="w-full rounded-lg border border-slate-600 bg-slate-700 px-4 py-2 text-white focus:border-amber-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-6">
            <div className="rounded-2xl border border-slate-700 bg-slate-800/50 p-6 backdrop-blur-sm">
              <h2 className="mb-4 text-xl font-semibold text-white">Результат</h2>
              <div className={`rounded-xl bg-gradient-to-r ${getTirColor(tirResult.tir)} p-6 text-center`}>
                <div className="text-sm text-white/80">Ваш TIR</div>
                <div className="my-2 text-6xl font-bold text-white">{tirResult.tir}</div>
                <div className="text-lg text-white">{getTirLabel(tirResult.tir)}</div>
              </div>
              <div className="mt-4 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-400">Счёт:</span>
                  <span className="text-white">{(tirResult.score * 100).toFixed(1)}%</span>
                </div>
                <div className="h-2 rounded-full bg-slate-700 overflow-hidden">
                  <div 
                    className={`h-full bg-gradient-to-r ${getTirColor(tirResult.tir)}`}
                    style={{ width: `${tirResult.score * 100}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-700 bg-slate-800/50 p-6 backdrop-blur-sm">
              <h2 className="mb-4 text-xl font-semibold text-white">Формула</h2>
              <div className="space-y-3 text-sm">
                <div className="rounded-lg bg-slate-900/50 p-3">
                  <div className="text-slate-400">Эталон TIR 1:</div>
                  <div className="text-white">ПТС: {TIR1_PTS} | ADR: {TIR1_ADR} | KDA: {TIR1_KDA}</div>
                </div>
                <div className="rounded-lg bg-slate-900/50 p-3">
                  <div className="text-slate-400">Веса:</div>
                  <div className="text-white">ПТС: {W_PTS * 100}% | ADR: {W_ADR * 100}% | KDA: {W_KDA * 100}%</div>
                </div>
                <div className="rounded-lg border border-cyan-500/30 bg-cyan-500/10 p-3">
                  <div className="text-cyan-400 mb-1">Расчёт:</div>
                  <div className="font-mono text-xs text-slate-300 space-y-1">
                    <div>ПТС_норм = {pts}/{TIR1_PTS} = {tirResult.normPts.toFixed(3)}</div>
                    <div>ADR_норм = {adr}/{TIR1_ADR} = {tirResult.normAdr.toFixed(3)}</div>
                    <div>KDA_норм = {kda}/{TIR1_KDA} = {tirResult.normKda.toFixed(3)}</div>
                    <div className="text-cyan-400 pt-2">Score = {tirResult.score.toFixed(3)} → TIR {tirResult.tir}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 rounded-2xl border border-slate-700 bg-slate-800/50 p-6 backdrop-blur-sm">
          <h2 className="mb-4 text-xl font-semibold text-white">Таблица рангов</h2>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-6">
            {RANKS.map((rank) => (
              <div
                key={rank.name}
                className={`rounded-lg bg-gradient-to-r ${rank.color} p-2 text-center ${
                  currentRank.name === rank.name ? 'ring-2 ring-white' : 'opacity-70'
                }`}
              >
                <div className="text-xs font-medium text-white">{rank.name}</div>
                <div className="text-xs text-white/80">от {rank.minPts}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
