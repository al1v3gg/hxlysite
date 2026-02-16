export const RANKS = [
  { name: 'Выживший', minPts: 3800, color: 'from-red-500 to-orange-500', textColor: 'text-red-500', bgColor: 'bg-red-500' },
  { name: 'Мастер', minPts: 3400, color: 'from-purple-500 to-pink-500', textColor: 'text-purple-500', bgColor: 'bg-purple-500' },
  { name: 'Бриллиант 1', minPts: 3300, color: 'from-cyan-400 to-blue-500', textColor: 'text-cyan-400', bgColor: 'bg-cyan-400' },
  { name: 'Бриллиант 2', minPts: 3200, color: 'from-cyan-400 to-blue-500', textColor: 'text-cyan-400', bgColor: 'bg-cyan-400' },
  { name: 'Бриллиант 3', minPts: 3100, color: 'from-cyan-400 to-blue-500', textColor: 'text-cyan-400', bgColor: 'bg-cyan-400' },
  { name: 'Бриллиант 4', minPts: 3000, color: 'from-cyan-400 to-blue-500', textColor: 'text-cyan-400', bgColor: 'bg-cyan-400' },
  { name: 'Кристалл 1', minPts: 2900, color: 'from-blue-400 to-indigo-500', textColor: 'text-blue-400', bgColor: 'bg-blue-400' },
  { name: 'Кристалл 2', minPts: 2800, color: 'from-blue-400 to-indigo-500', textColor: 'text-blue-400', bgColor: 'bg-blue-400' },
  { name: 'Кристалл 3', minPts: 2700, color: 'from-blue-400 to-indigo-500', textColor: 'text-blue-400', bgColor: 'bg-blue-400' },
  { name: 'Кристалл 4', minPts: 2600, color: 'from-blue-400 to-indigo-500', textColor: 'text-blue-400', bgColor: 'bg-blue-400' },
  { name: 'Платина 1', minPts: 2500, color: 'from-teal-400 to-emerald-500', textColor: 'text-teal-400', bgColor: 'bg-teal-400' },
  { name: 'Платина 2', minPts: 2400, color: 'from-teal-400 to-emerald-500', textColor: 'text-teal-400', bgColor: 'bg-teal-400' },
  { name: 'Платина 3', minPts: 2300, color: 'from-teal-400 to-emerald-500', textColor: 'text-teal-400', bgColor: 'bg-teal-400' },
  { name: 'Платина 4', minPts: 2200, color: 'from-teal-400 to-emerald-500', textColor: 'text-teal-400', bgColor: 'bg-teal-400' },
  { name: 'Золото 1', minPts: 2100, color: 'from-yellow-400 to-amber-500', textColor: 'text-yellow-400', bgColor: 'bg-yellow-400' },
  { name: 'Золото 2', minPts: 2000, color: 'from-yellow-400 to-amber-500', textColor: 'text-yellow-400', bgColor: 'bg-yellow-400' },
  { name: 'Золото 3', minPts: 1900, color: 'from-yellow-400 to-amber-500', textColor: 'text-yellow-400', bgColor: 'bg-yellow-400' },
  { name: 'Золото 4', minPts: 1800, color: 'from-yellow-400 to-amber-500', textColor: 'text-yellow-400', bgColor: 'bg-yellow-400' },
  { name: 'Серебро 1', minPts: 1700, color: 'from-gray-300 to-slate-400', textColor: 'text-gray-300', bgColor: 'bg-gray-300' },
  { name: 'Серебро 2', minPts: 1600, color: 'from-gray-300 to-slate-400', textColor: 'text-gray-300', bgColor: 'bg-gray-300' },
  { name: 'Серебро 3', minPts: 1500, color: 'from-gray-300 to-slate-400', textColor: 'text-gray-300', bgColor: 'bg-gray-300' },
  { name: 'Серебро 4', minPts: 1400, color: 'from-gray-300 to-slate-400', textColor: 'text-gray-300', bgColor: 'bg-gray-300' },
  { name: 'Бронза 1', minPts: 1300, color: 'from-orange-600 to-amber-700', textColor: 'text-orange-600', bgColor: 'bg-orange-600' },
  { name: 'Бронза 2', minPts: 1200, color: 'from-orange-600 to-amber-700', textColor: 'text-orange-600', bgColor: 'bg-orange-600' },
  { name: 'Бронза 3', minPts: 1100, color: 'from-orange-600 to-amber-700', textColor: 'text-orange-600', bgColor: 'bg-orange-600' },
  { name: 'Бронза 4', minPts: 0, color: 'from-orange-600 to-amber-700', textColor: 'text-orange-600', bgColor: 'bg-orange-600' },
];

export const TIR1_PTS = 3800;
export const TIR1_ADR = 500;
export const TIR1_KDA = 3.5;

export const WEIGHT_PTS = 0.4;
export const WEIGHT_ADR = 0.35;
export const WEIGHT_KDA = 0.25;

export function getRankByPts(pts: number) {
  for (const rank of RANKS) {
    if (pts >= rank.minPts) {
      return rank;
    }
  }
  return RANKS[RANKS.length - 1];
}

export function calculateTIR(pts: number, adr: number, kda: number) {
  const normalizedPts = Math.min(pts / TIR1_PTS, 1);
  const normalizedAdr = Math.min(adr / TIR1_ADR, 1);
  const normalizedKda = Math.min(kda / TIR1_KDA, 1);
  
  const score = (normalizedPts * WEIGHT_PTS) + (normalizedAdr * WEIGHT_ADR) + (normalizedKda * WEIGHT_KDA);
  
  const tir = Math.max(1, Math.min(10, Math.ceil((1 - score) * 9) + 1));
  
  return {
    tir,
    score,
    normalizedPts,
    normalizedAdr,
    normalizedKda
  };
}

export function getTirColor(tir: number) {
  if (tir === 1) return 'from-red-500 to-orange-500';
  if (tir <= 3) return 'from-purple-500 to-pink-500';
  if (tir <= 5) return 'from-cyan-400 to-blue-500';
  if (tir <= 7) return 'from-yellow-400 to-amber-500';
  return 'from-gray-400 to-slate-500';
}

export function getTirLabel(tir: number) {
  if (tir === 1) return 'Элитный';
  if (tir <= 3) return 'Высокий';
  if (tir <= 5) return 'Средний';
  if (tir <= 7) return 'Ниже среднего';
  return 'Низкий';
}
