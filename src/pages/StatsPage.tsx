import { useState, useEffect, useRef } from 'react'

const API_BASE = 'https://api.pubg.com/shards'

// Два API ключа для балансировки нагрузки и резервирования
const API_KEYS = [
  'eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJqdGkiOiI5NGJiOGQ0MC1lYzJiLTAxM2UtNWY0Mi02NjA2MjJjNmQwYmIiLCJpc3MiOiJnYW1lbG9ja2VyIiwiaWF0IjoxNzcxMTEyMDQ3LCJwdWIiOiJibHVlaG9sZSIsInRpdGxlIjoicHViZyIsImFwcCI6Ii1lMjI5ZGZlNy0yMTc5LTRkMTktYjhlZS01MDEwOTg0ZGI3OWMifQ.NFZcApxI8Y7e0xfD0oXwKl7uHkgLBwLeXhcjlv-MVGM',
  'eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJqdGkiOiI5YTEyNzhkMC1lYzJiLTAxM2UtMmQ1Ny0wZTQ4MzcyZWQyN2UiLCJpc3MiOiJnYW1lbG9ja2VyIiwiaWF0IjoxNzcxMTEyMDU2LCJwdWIiOiJibHVlaG9sZSIsInRpdGxlIjoicHViZyIsImFwcCI6Ii02Zjc4ZTcwNi1jYzE5LTRjNGQtYWU2Yy1kNjNiYThmNTdiYmYifQ.uyUP6O2W4bxsyP-XTlNI-8L3GlXYsNgDkltVni7k0-k'
]

// Индекс текущего ключа для ротации
let currentKeyIndex = 0

// Очередь запросов для предотвращения rate limit
interface QueuedRequest {
  endpoint: string
  resolve: (value: any) => void
  reject: (error: any) => void
}

let requestQueue: QueuedRequest[] = []
let isProcessingQueue = false
let lastRequestTime = 0
// Умеренный интервал между запросами: быстрее загрузка, но всё ещё аккуратно к rate limit
const MIN_REQUEST_INTERVAL = 500 // 0.5 секунды между запросами

// Функция получения следующего API ключа
const getNextApiKey = (): string => {
  const key = API_KEYS[currentKeyIndex]
  currentKeyIndex = (currentKeyIndex + 1) % API_KEYS.length
  return key
}

// Кэш для статистики сезонов (храним 30 минут)
const statsCache: Record<string, { seasonStats: any; rankedStats: any; timestamp: number }> = {}

// Кэш для сезонов (храним 1 час)
const seasonsCache: Record<string, { seasons: any[]; timestamp: number }> = {}

// Задержка между запросами для избежания rate limit
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

// Обработка очереди запросов
const processQueue = async () => {
  if (isProcessingQueue || requestQueue.length === 0) return
  
  isProcessingQueue = true
  
  while (requestQueue.length > 0) {
    const request = requestQueue.shift()
    if (!request) break
    
    // Ждём минимальный интервал между запросами
    const now = Date.now()
    const timeSinceLastRequest = now - lastRequestTime
    if (timeSinceLastRequest < MIN_REQUEST_INTERVAL) {
      await delay(MIN_REQUEST_INTERVAL - timeSinceLastRequest)
    }
    
    try {
      const result = await executeRequest(request.endpoint)
      request.resolve(result)
    } catch (error) {
      request.reject(error)
    }
    
    lastRequestTime = Date.now()
  }
  
  isProcessingQueue = false
}

// Выполнение запроса с retry
const executeRequest = async (endpoint: string, retryCount = 0): Promise<any> => {
  const apiKey = getNextApiKey()
  
  try {
    const response = await fetch(`${API_BASE}/${endpoint}`, {
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Accept': 'application/vnd.api+json'
      }
    })
    
    // Rate limit - ждём и пробуем другой ключ
    if (response.status === 429) {
      console.log(`[API] Rate limit hit (429), waiting ${3 + retryCount * 2}s...`)
      if (retryCount < 5) {
        await delay(3000 + retryCount * 2000)
        return executeRequest(endpoint, retryCount + 1)
      }
      throw new Error('Rate limit exceeded. Please wait a moment and try again.')
    }
    
    // Server error - retry
    if (response.status >= 500 && retryCount < 3) {
      await delay(2000)
      return executeRequest(endpoint, retryCount + 1)
    }
    
    if (!response.ok) {
      const errorText = await response.text()
      throw new Error(`API Error: ${response.status} - ${errorText}`)
    }
    
    return response.json()
  } catch (err: any) {
    if (err.message?.includes('Rate limit')) throw err
    if (retryCount < 2) {
      await delay(1500)
      return executeRequest(endpoint, retryCount + 1)
    }
    throw err
  }
}

const PLATFORMS = [
  { id: 'steam', name: 'PC (Steam)' },
  { id: 'kakao', name: 'PC (Kakao)' },
  { id: 'xbox', name: 'Xbox' },
  { id: 'psn', name: 'PlayStation' },
]

const MAPS: Record<string, string> = {
  'Baltic_Main': 'Erangel',
  'Chimera_Main': 'Paramo',
  'Desert_Main': 'Miramar',
  'DihorOtok_Main': 'Vikendi',
  'Erangel_Main': 'Erangel',
  'Heaven_Main': 'Haven',
  'Kiki_Main': 'Deston',
  'Range_Main': 'Camp Jackal',
  'Savage_Main': 'Sanhok',
  'Summerland_Main': 'Karakin',
  'Tiger_Main': 'Taego',
  'Neon_Main': 'Rondo',
}

const RANKS = [
  { name: 'Выживший', minPts: 3800, color: 'from-red-500 to-orange-500' },
  { name: 'Мастер', minPts: 3400, color: 'from-purple-500 to-pink-500' },
  { name: 'Бриллиант 1', minPts: 3300, color: 'from-cyan-400 to-blue-500' },
  { name: 'Бриллиант 2', minPts: 3200, color: 'from-cyan-400 to-blue-500' },
  { name: 'Бриллиант 3', minPts: 3100, color: 'from-cyan-400 to-blue-500' },
  { name: 'Бриллиант 4', minPts: 3000, color: 'from-cyan-400 to-blue-500' },
  { name: 'Кристалл 1', minPts: 2900, color: 'from-violet-400 to-purple-500' },
  { name: 'Кристалл 2', minPts: 2800, color: 'from-violet-400 to-purple-500' },
  { name: 'Кристалл 3', minPts: 2700, color: 'from-violet-400 to-purple-500' },
  { name: 'Кристалл 4', minPts: 2600, color: 'from-violet-400 to-purple-500' },
  { name: 'Платина 1', minPts: 2500, color: 'from-emerald-400 to-teal-500' },
  { name: 'Платина 2', minPts: 2400, color: 'from-emerald-400 to-teal-500' },
  { name: 'Платина 3', minPts: 2300, color: 'from-emerald-400 to-teal-500' },
  { name: 'Платина 4', minPts: 2200, color: 'from-emerald-400 to-teal-500' },
  { name: 'Золото 1', minPts: 2100, color: 'from-yellow-400 to-amber-500' },
  { name: 'Золото 2', minPts: 2000, color: 'from-yellow-400 to-amber-500' },
  { name: 'Золото 3', minPts: 1900, color: 'from-yellow-400 to-amber-500' },
  { name: 'Золото 4', minPts: 1800, color: 'from-yellow-400 to-amber-500' },
  { name: 'Серебро 1', minPts: 1700, color: 'from-slate-300 to-slate-400' },
  { name: 'Серебро 2', minPts: 1600, color: 'from-slate-300 to-slate-400' },
  { name: 'Серебро 3', minPts: 1500, color: 'from-slate-300 to-slate-400' },
  { name: 'Серебро 4', minPts: 1400, color: 'from-slate-300 to-slate-400' },
  { name: 'Бронза 1', minPts: 1300, color: 'from-orange-600 to-orange-700' },
  { name: 'Бронза 2', minPts: 1200, color: 'from-orange-600 to-orange-700' },
  { name: 'Бронза 3', minPts: 1100, color: 'from-orange-600 to-orange-700' },
  { name: 'Бронза 4', minPts: 0, color: 'from-orange-600 to-orange-700' },
]

interface GameModeStats {
  roundsPlayed: number
  wins: number
  kills: number
  deaths?: number
  losses?: number
  assists: number
  damageDealt: number
  headshotKills?: number
  headShotKills?: number
  longestKill?: number
  maxKillDistance?: number
  revives?: number
  revive?: number
  top10s?: number
  top10Ratio?: number
  kda?: number
  kd?: number
  rankPoints?: number
  currentRankPoint?: number
  bestRankPoint?: number
  rankPointsTitle?: string
  currentTier?: { tier: string; subTier: string }
  bestTier?: { tier: string; subTier: string }
  dBNOs?: number
  heals?: number
  boosts?: number
  walkDistance?: number
  rideDistance?: number
  timeSurvived?: number
}

interface MatchData {
  id: string
  attributes: {
    createdAt: string
    mapName: string
    gameMode: string
    duration: number
  }
  playerStats?: {
    winPlace: number
    kills: number
    damageDealt: number
    timeSurvived: number
    headshotKills: number
    DBNOs: number
    assists: number
    longestKill: number
    revives: number
    heals: number
    boosts: number
    walkDistance: number
    rideDistance: number
  }
  roster?: any[]
  telemetryUrl?: string
}

interface DamageLog {
  time: string
  attackerTeam: number
  attackerName: string
  action: string
  victimTeam: number
  victimName: string
  weapon: string
  distance: number
  damage?: number
  bodyPart?: string
}

interface BodyPartDamage {
  head: number
  torso: number
  arms: number
  legs: number
}

interface ClanInfo {
  id: string
  tag: string
  name: string
  level: number
  memberCount: number
}

export default function StatsPage() {
  const [nickname, setNickname] = useState('')
  const [platform, setPlatform] = useState('steam')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [playerData, setPlayerData] = useState<any>(null)
  const [seasons, setSeasons] = useState<any[]>([])
  const [selectedSeason, setSelectedSeason] = useState('')
  const [seasonStats, setSeasonStats] = useState<any>(null)
  const [rankedStats, setRankedStats] = useState<any>(null)
  const [gameMode, setGameMode] = useState<'ranked' | 'normal'>('ranked')
  const [gameType, setGameType] = useState('squad-fpp')
  const [showDetails, setShowDetails] = useState(false)
  const [matches, setMatches] = useState<MatchData[]>([])
  const [loadingMatches, setLoadingMatches] = useState(false)
  const [selectedMatch, setSelectedMatch] = useState<MatchData | null>(null)
  const [showMatchModal, setShowMatchModal] = useState(false)
  const [matchAnalysis, setMatchAnalysis] = useState<any>(null)
  const [loadingAnalysis, setLoadingAnalysis] = useState(false)
  const [damageLogs, setDamageLogs] = useState<DamageLog[]>([])
  const [filterTeam, setFilterTeam] = useState<string>('')
  const [filterPlayer, setFilterPlayer] = useState('')
  const [showLogs, setShowLogs] = useState(false)
  const [loadingCheatAnalysis, setLoadingCheatAnalysis] = useState(false)
  const [cheatAnalysis, setCheatAnalysis] = useState<any>(null)
  const [bodyDamage, setBodyDamage] = useState<BodyPartDamage>({ head: 0, torso: 0, arms: 0, legs: 0 })
  const [banStatus, setBanStatus] = useState<'none' | 'temporary' | 'permanent' | 'checking'>('none')
  const [banChecked, setBanChecked] = useState(false)
  const [banDebugInfo, setBanDebugInfo] = useState<string>('')
  const [seasonLoading, setSeasonLoading] = useState(false)
  const [modelRotation, setModelRotation] = useState({ x: 0, y: 0 })
  const [hoveredPart, setHoveredPart] = useState<string | null>(null)
  const modelRef = useRef<HTMLDivElement>(null)
  const isDragging = useRef(false)
  const lastPos = useRef({ x: 0, y: 0 })

  // Состояние и логика для окна клана
  const [showClanModal, setShowClanModal] = useState(false)
  const [clanModalPos, setClanModalPos] = useState({ x: 200, y: 150 })
  const [isDraggingClan, setIsDraggingClan] = useState(false)
  const [clanDragOffset, setClanDragOffset] = useState({ x: 0, y: 0 })
  const clanModalRef = useRef<HTMLDivElement>(null)
  const [clanInfo, setClanInfo] = useState<ClanInfo | null>(null)
  const [clanLoading, setClanLoading] = useState(false)
  const [clanError, setClanError] = useState('')

  // Загрузка информации о клане через PUBG Clans API
  const loadClanInfo = async () => {
    if (!playerData?.id || !playerData?.attributes?.name) return
    setClanLoading(true)
    setClanError('')

    try {
      // В PUBG Clan API сначала нужно получить информацию об участии игрока в клане
      // Документация: https://documentation.pubg.com/en/clans-endpoint.html
      // Эндпоинт: GET /shards/{platform}/players/{id}/clans
      const membership = await apiRequest(`${platform}/players/${playerData.id}/clans`)
      const clanRel = membership?.data?.[0]?.relationships?.clan?.data
      const clanId = clanRel?.id

      if (!clanId) {
        setClanInfo(null)
        setClanError('Игрок не состоит в клане')
        setClanLoading(false)
        return
      }

      // Эндпоинт: GET /shards/{platform}/clans/{clanId}
      const clanData = await apiRequest(`${platform}/clans/${clanId}`)
      const attrs = clanData?.data?.attributes

      const info: ClanInfo = {
        id: clanId,
        tag: attrs?.tag || attrs?.clanTag || '',
        name: attrs?.name || attrs?.clanName || 'Клан',
        level: attrs?.level || attrs?.clanLevel || 1,
        memberCount: attrs?.memberCount || attrs?.membersCount || 0,
      }

      setClanInfo(info)
    } catch (err: any) {
      console.error('[CLAN] Error loading clan info:', err)
      setClanError('Не удалось загрузить данные клана')
      setClanInfo(null)
    } finally {
      setClanLoading(false)
    }
  }

  // Обработка перетаскивания окна клана
  useEffect(() => {
    const handleMove = (e: MouseEvent) => {
      if (!isDraggingClan) return
      setClanModalPos({ x: e.clientX - clanDragOffset.x, y: e.clientY - clanDragOffset.y })
    }
    const handleUp = () => setIsDraggingClan(false)

    if (isDraggingClan) {
      document.addEventListener('mousemove', handleMove)
      document.addEventListener('mouseup', handleUp)
    }

    return () => {
      document.removeEventListener('mousemove', handleMove)
      document.removeEventListener('mouseup', handleUp)
    }
  }, [isDraggingClan, clanDragOffset])

  const handleClanDragStart = (e: React.MouseEvent) => {
    if (!clanModalRef.current) return
    const rect = clanModalRef.current.getBoundingClientRect()
    setClanDragOffset({ x: e.clientX - rect.left, y: e.clientY - rect.top })
    setIsDraggingClan(true)
  }

  // API запрос через очередь
  const apiRequest = async (endpoint: string): Promise<any> => {
    return new Promise((resolve, reject) => {
      requestQueue.push({ endpoint, resolve, reject })
      processQueue()
    })
  }

  // Отдельная функция проверки бана - использует данные из уже загруженного playerData
  const checkBanStatus = async (playerId: string, playerName: string) => {
    setBanStatus('checking')
    setBanChecked(true)
    setBanDebugInfo('Проверка...')

    try {
      // Проверяем banType из атрибутов игрока (уже загруженного)
      const attrs = playerData?.attributes || {}
      let banType = attrs.banType || ''
      console.log(`[BAN CHECK] Player ${playerName} - banType: "${banType}"`)

      // Если API явно сообщает о бане
      if (banType.toLowerCase().includes('permanent') || banType === 'Permanent') {
        setBanStatus('permanent')
        setBanDebugInfo('banType: Permanent')
        return
      }
      if (banType.toLowerCase().includes('tempor') || banType === 'TemporaryBan') {
        setBanStatus('temporary')
        setBanDebugInfo('banType: Temporary')
        return
      }
      if (banType === 'Innocent') {
        setBanStatus('none')
        setBanDebugInfo('banType: Innocent')
        return
      }

      // Проверяем наличие матчей из уже загруженного playerData
      const matchesData = playerData?.relationships?.matches?.data
      const hasMatches = Array.isArray(matchesData) && matchesData.length > 0
      
      if (!hasMatches) {
        // Нет матчей - возможно бан, проверим lifetime одним запросом
        try {
          const lifetime = await apiRequest(`${platform}/players/${playerId}/seasons/lifetime`)
          const gameModeStats = lifetime?.data?.attributes?.gameModeStats
          if (gameModeStats) {
            const totalGames = Object.values(gameModeStats).reduce(
              (sum: number, mode: any) => sum + ((mode as GameModeStats)?.roundsPlayed || 0), 0
            )
            if (totalGames === 0) {
              setBanStatus('permanent')
              setBanDebugInfo('Нет матчей и игр')
            } else {
              setBanStatus('none')
              setBanDebugInfo('Есть lifetime, нет матчей')
            }
          } else {
            setBanStatus('permanent')
            setBanDebugInfo('Нет данных')
          }
        } catch (e: any) {
          if (e.message?.includes('403')) {
            setBanStatus('permanent')
            setBanDebugInfo('403 на lifetime')
          } else {
            setBanStatus('none')
            setBanDebugInfo('Ошибка, предполагаем ОК')
          }
        }
      } else {
        setBanStatus('none')
        setBanDebugInfo('Есть матчи')
      }

    } catch (err) {
      console.error('[BAN CHECK] Error:', err)
      setBanStatus('none')
      setBanDebugInfo('Ошибка')
    }
  }

  const searchPlayer = async () => {
    if (!nickname.trim()) return
    setLoading(true)
    setError('')
    setPlayerData(null)
    setSeasonStats(null)
    setRankedStats(null)
    setMatches([])
    setCheatAnalysis(null)
    setBanStatus('checking')
    setBanDebugInfo('')

    try {
      const data = await apiRequest(`${platform}/players?filter[playerNames]=${encodeURIComponent(nickname)}`)
      if (data.data && data.data.length > 0) {
        const player = data.data[0]
        const playerId = player.id
        const playerName = player.attributes?.name || nickname

        console.log(`[SEARCH] Found player: ${playerName} (ID: ${playerId})`)
        console.log(`[SEARCH] Player attributes:`, JSON.stringify(player.attributes))

        setPlayerData(player)

        // Сбрасываем статус блокировки, ждём ручной проверки
        setBanStatus('none')
        setBanChecked(false)
        setBanDebugInfo('')

        // Подготовим список матчей из ответа, чтобы не зависеть от асинхронного обновления состояния
        const playerMatches = player.relationships?.matches?.data || []

        // Сезоны загружаем и ждём (они критичны для UI)
        await loadSeasons()
        // Матчи подгружаем асинхронно, используя уже полученный список матчей
        loadMatches(playerId, playerMatches).catch((e) => console.error('Error loading matches:', e))
      } else {
        setError('Игрок не найден')
        setBanStatus('none')
      }
    } catch (err: any) {
      if (err.message?.includes('404')) {
        setError('Игрок не найден')
      } else if (err.message?.includes('403')) {
        setError('Доступ запрещён. Проверьте API ключ.')
      } else {
        setError(err.message || 'Ошибка при поиске игрока')
      }
      setBanStatus('none')
    } finally {
      setLoading(false)
    }
  }

  const loadSeasons = async () => {
    try {
      // Проверяем кэш сезонов (1 час)
      const cacheKey = platform
      if (seasonsCache[cacheKey] && Date.now() - seasonsCache[cacheKey].timestamp < 3600000) {
        console.log('[SEASONS] Using cached seasons')
        const seasonList = seasonsCache[cacheKey].seasons
        setSeasons(seasonList)
        const current = seasonList.find((s: any) => s.attributes?.isCurrentSeason)
        if (current) setSelectedSeason(current.id)
        else if (seasonList.length > 0) setSelectedSeason(seasonList[seasonList.length - 1].id)
        return
      }
      
      const data = await apiRequest(`${platform}/seasons`)
      const seasonList = data.data || []
      
      // Сохраняем в кэш
      seasonsCache[cacheKey] = { seasons: seasonList, timestamp: Date.now() }
      
      setSeasons(seasonList)
      const current = seasonList.find((s: any) => s.attributes?.isCurrentSeason)
      if (current) {
        setSelectedSeason(current.id)
      } else if (seasonList.length > 0) {
        setSelectedSeason(seasonList[seasonList.length - 1].id)
      }
    } catch (err) {
      console.error('Error loading seasons:', err)
    }
  }

  const loadMatches = async (playerId: string, playerMatchesRel?: any[]) => {
    setLoadingMatches(true)
    try {
      // Берём связи матчей либо из аргумента, либо из состояния playerData
      const relMatches = playerMatchesRel || playerData?.relationships?.matches?.data || []
      // Берём не более 8 последних матчей
      const matchIds = relMatches.slice(0, 8)
      
      if (matchIds.length === 0) {
        setMatches([])
        setLoadingMatches(false)
        return
      }
      
      const loadedMatches: MatchData[] = []
      
      for (let i = 0; i < matchIds.length; i++) {
        try {
          const matchData = await apiRequest(`${platform}/matches/${matchIds[i].id}`)
          const included = matchData.included || []
          const matchInfo = matchData.data

          // Ищем именно нашего игрока по playerId
          const participant = included.find((inc: any) => 
            inc.type === 'participant' && 
            inc.attributes?.stats?.playerId === playerId
          )

          // Находим соответствующий ростер, чтобы получить место команды
          const roster = included.find((inc: any) =>
            inc.type === 'roster' &&
            inc.relationships?.participants?.data?.some((p: any) => p.id === participant?.id)
          )

          const stats = participant?.attributes?.stats
          const telemetryAsset = included.find((inc: any) => inc.type === 'asset')

          loadedMatches.push({
            id: matchIds[i].id,
            attributes: matchInfo.attributes,
            playerStats: {
              winPlace: stats?.winPlace ?? roster?.attributes?.stats?.rank ?? 0,
              kills: stats?.kills ?? 0,
              damageDealt: stats?.damageDealt ?? 0,
              timeSurvived: stats?.timeSurvived ?? 0,
              headshotKills: stats?.headshotKills ?? 0,
              DBNOs: stats?.DBNOs ?? 0,
              assists: stats?.assists ?? 0,
              longestKill: stats?.longestKill ?? 0,
              revives: stats?.revives ?? 0,
              heals: stats?.heals ?? 0,
              boosts: stats?.boosts ?? 0,
              walkDistance: stats?.walkDistance ?? 0,
              rideDistance: stats?.rideDistance ?? 0,
            },
            roster,
            telemetryUrl: telemetryAsset?.attributes?.URL
          })
          
          // Обновляем UI по мере загрузки
          setMatches([...loadedMatches])
        } catch (err) {
          console.log(`[MATCHES] Failed to load match ${i + 1}:`, err)
        }
      }
    } catch (err) {
      console.error('Error loading matches:', err)
    } finally {
      setLoadingMatches(false)
    }
  }

  // Функция загрузки статистики сезона с кэшированием
  const loadSeasonData = async (seasonId: string) => {
    if (!playerData?.id || !seasonId) {
      console.log('[SEASON] No playerData or seasonId')
      return
    }

    const cacheKey = `${playerData.id}_${seasonId}_${platform}`
    
    // Проверяем кэш (действителен 30 минут)
    if (statsCache[cacheKey] && Date.now() - statsCache[cacheKey].timestamp < 1800000) {
      console.log(`[SEASON] Using cached data for ${seasonId}`)
      setSeasonStats(statsCache[cacheKey].seasonStats)
      setRankedStats(statsCache[cacheKey].rankedStats)
      setSeasonLoading(false)
      return
    }

    console.log(`[SEASON] Loading stats for season: ${seasonId}`)
    
    // Показываем загрузку и очищаем предыдущие данные
    setSeasonLoading(true)
    setSeasonStats(null)
    setRankedStats(null)

    let normalStats = null
    let rankedStatsData = null

    try {
      // Загружаем обычную статистику
      const normalData = await apiRequest(`${platform}/players/${playerData.id}/seasons/${seasonId}`)
      normalStats = normalData?.data?.attributes?.gameModeStats || null
      console.log('[SEASON] Normal stats loaded:', normalStats ? Object.keys(normalStats) : 'null')
    } catch (err: any) {
      console.error('[SEASON] Error loading normal stats:', err.message)
    }

    try {
      // Загружаем рейтинговую статистику
      const rankedData = await apiRequest(`${platform}/players/${playerData.id}/seasons/${seasonId}/ranked`)
      rankedStatsData = rankedData?.data?.attributes?.rankedGameModeStats || null
      console.log('[SEASON] Ranked stats loaded:', rankedStatsData ? Object.keys(rankedStatsData) : 'null')
    } catch (err: any) {
      console.error('[SEASON] Error loading ranked stats:', err.message)
      // Рейтинговая статистика может быть недоступна для старых сезонов - это нормально
    }

    // Сохраняем в кэш
    statsCache[cacheKey] = {
      seasonStats: normalStats,
      rankedStats: rankedStatsData,
      timestamp: Date.now()
    }

    // Обновляем состояние
    setSeasonStats(normalStats)
    setRankedStats(rankedStatsData)
    setSeasonLoading(false)
    
    console.log(`[SEASON] Stats updated for ${seasonId}`)
  }

  // useEffect для загрузки статистики при смене сезона
  useEffect(() => {
    if (playerData && selectedSeason) {
      console.log(`[EFFECT] Season changed to: ${selectedSeason}`)
      // Очищаем кэш для принудительной перезагрузки
      const cacheKey = `${playerData.id}_${selectedSeason}_${platform}`
      delete statsCache[cacheKey]
      loadSeasonData(selectedSeason)
    }
  }, [selectedSeason]) // Срабатывает только при смене сезона
  
  // Отдельный useEffect для первичной загрузки после выбора игрока
  useEffect(() => {
    if (playerData && selectedSeason) {
      console.log(`[EFFECT] Player loaded, loading initial season: ${selectedSeason}`)
      loadSeasonData(selectedSeason)
    }
  }, [playerData?.id]) // Срабатывает только когда меняется игрок
  
  // useEffect для смены режима игры - принудительная перезагрузка если нет данных
  useEffect(() => {
    if (playerData && selectedSeason) {
      const statsSource = gameMode === 'ranked' ? rankedStats : seasonStats
      const currentModeStats = statsSource?.[gameType]
      
      // Если нет данных для текущего режима, пробуем перезагрузить
      if (!currentModeStats && (seasonStats !== null || rankedStats !== null)) {
        console.log(`[EFFECT] No data for ${gameType} in ${gameMode} mode, checking available keys...`)
        
        if (statsSource) {
          const availableKeys = Object.keys(statsSource)
          console.log(`[EFFECT] Available keys in ${gameMode}:`, availableKeys)
          
          // Пробуем найти похожий режим
          const similarKey = availableKeys.find(k => 
            k.includes(gameType.split('-')[0]) || // squad, duo, solo
            (gameType.includes('fpp') && k.includes('fpp')) ||
            (!gameType.includes('fpp') && !k.includes('fpp'))
          )
          
          if (similarKey && similarKey !== gameType) {
            console.log(`[EFFECT] Found similar key: ${similarKey}, switching...`)
            setGameType(similarKey)
          }
        }
      }
    }
  }, [gameMode, gameType, seasonStats, rankedStats])

  // Анализ всех сезонов на читерство (ТОЛЬКО режим FPP Squad Ranked)
  const analyzeForCheating = async () => {
    if (!playerData || seasons.length === 0) return
    setLoadingCheatAnalysis(true)
    setCheatAnalysis(null)

    try {
      const seasonStatsArray: any[] = []
      
      // Анализируем только режим FPP Squad Ranked по последним ОТЫГРАННЫМ сезонам
      // Берём сезоны в хронологическом порядке и двигаемся с конца, пока не соберём до 10 сезонов с реальной статистикой
      const sortedSeasons = [...seasons].sort((a: any, b: any) => a.id.localeCompare(b.id))
      
      for (let i = sortedSeasons.length - 1; i >= 0 && seasonStatsArray.length < 10; i--) {
        const season = sortedSeasons[i]
        const cacheKey = `${playerData.id}_${season.id}_${platform}`
        let stats: GameModeStats | null = null

        // 1) Пробуем взять ranked FPP Squad из кэша
        if (statsCache[cacheKey]?.rankedStats) {
          const ranked = statsCache[cacheKey].rankedStats as Record<string, GameModeStats>
          stats = ranked['squad-fpp'] || null
        }

        // 2) Если в кэше нет – грузим ranked данные по сезону
        if (!stats) {
          try {
            const rankedData = await apiRequest(`${platform}/players/${playerData.id}/seasons/${season.id}/ranked`)
            const rankedGameModeStats = rankedData?.data?.attributes?.rankedGameModeStats as Record<string, GameModeStats> | undefined
            
            if (rankedGameModeStats) {
              // Сохраняем ranked статы в кэш (seasonStats оставляем как есть, если они уже были)
              const existing = statsCache[cacheKey] || { seasonStats: null, rankedStats: null, timestamp: Date.now() }
              statsCache[cacheKey] = {
                seasonStats: existing.seasonStats,
                rankedStats: rankedGameModeStats,
                timestamp: Date.now(),
              }
              stats = rankedGameModeStats['squad-fpp'] || null
            }
          } catch (err) {
            // Если для этого сезона нет ranked статы – просто пропускаем сезон
            console.warn('[CHEAT ANALYSIS] No ranked data for season', season.id, err)
            continue
          }
        }

        // 3) Если так и не нашли squad-fpp ranked – пропускаем сезон
        if (!stats || !stats.roundsPlayed || stats.roundsPlayed <= 0) {
          continue
        }

        // Используем KDA из рейтингового режима
        const seasonKda = calculateKDA(stats, true)
        const seasonAdr = calculateADR(stats)
        const seasonWinRate = calculateWinRate(stats)
        
        seasonStatsArray.push({
          seasonId: season.id,
          seasonName: season.id.replace('division.bro.official.pc-2018-', 'Сезон '),
          isCurrent: season.attributes?.isCurrentSeason,
          matches: stats.roundsPlayed,
          kda: seasonKda,
          adr: seasonAdr,
          winRate: seasonWinRate,
        })
      }

      // Если в итоге удалось собрать только один сезон с реальными матчами - анализа скачков быть не может
      if (seasonStatsArray.length < 2) {
        setCheatAnalysis({
          seasons: seasonStatsArray,
          suspiciousSeasons: [],
          reasons: ['Недостаточно отыгранных сезонов в режиме FPP Squad Ranked для сравнения (нужно минимум 2 сезона с матчами).'],
          suspicionLevel: 0,
          maxKdaJump: 0,
          maxAdrJump: 0,
          totalMatches: seasonStatsArray.reduce((sum, s) => sum + s.matches, 0),
          verdict: 'low'
        })
        return
      }

      // Анализ на резкие скачки статистики между сезонами
      // Для каждого сезона сравниваем его показатели с КАЖДЫМ более поздним сезоном
      const suspiciousSeasons: string[] = []
      const reasons: string[] = []
      let maxKdaJump = 0
      let maxAdrJump = 0
      let maxWinRateJump = 0
      let hasBigJump = false

      const KDA_THRESHOLD = 1.5
      const ADR_THRESHOLD = 150
      const WINRATE_THRESHOLD = 12 // в процентах (например 6% -> 18% = +12%)

      for (let i = 0; i < seasonStatsArray.length; i++) {
        const base = seasonStatsArray[i]
        if (base.matches < 20) continue

        for (let j = i + 1; j < seasonStatsArray.length; j++) {
          const compare = seasonStatsArray[j]
          if (compare.matches < 20) continue

          const kdaJump = compare.kda - base.kda
          const adrJump = compare.adr - base.adr
          const winRateJump = compare.winRate - base.winRate

          // Резкий рост KDA (порог включительно)
          if (kdaJump >= KDA_THRESHOLD) {
            hasBigJump = true
            if (!suspiciousSeasons.includes(compare.seasonName)) {
              suspiciousSeasons.push(compare.seasonName)
            }
            reasons.push(`KDA вырос с ${base.kda.toFixed(2)} до ${compare.kda.toFixed(2)} (+${kdaJump.toFixed(2)}) между сезонами ${base.seasonName} и ${compare.seasonName} — большая разница более чем на ${KDA_THRESHOLD.toFixed(1)}`)
            maxKdaJump = Math.max(maxKdaJump, kdaJump)
          }

          // Резкий рост ADR (порог включительно)
          if (adrJump >= ADR_THRESHOLD) {
            hasBigJump = true
            if (!suspiciousSeasons.includes(compare.seasonName)) {
              suspiciousSeasons.push(compare.seasonName)
            }
            reasons.push(`ADR вырос с ${base.adr.toFixed(0)} до ${compare.adr.toFixed(0)} (+${adrJump.toFixed(0)}) между сезонами ${base.seasonName} и ${compare.seasonName} — большая разница более чем на ${ADR_THRESHOLD}`)
            maxAdrJump = Math.max(maxAdrJump, adrJump)
          }

          // Резкий рост винрейта (порог включительно)
          if (winRateJump >= WINRATE_THRESHOLD) {
            hasBigJump = true
            if (!suspiciousSeasons.includes(compare.seasonName)) {
              suspiciousSeasons.push(compare.seasonName)
            }
            reasons.push(`Винрейт вырос с ${base.winRate.toFixed(1)}% до ${compare.winRate.toFixed(1)}% (+${winRateJump.toFixed(1)}%) между сезонами ${base.seasonName} и ${compare.seasonName} — большая разница более чем на ${WINRATE_THRESHOLD}%`)
            maxWinRateJump = Math.max(maxWinRateJump, winRateJump)
          }
        }
      }

      const totalMatches = seasonStatsArray.reduce((sum, s) => sum + s.matches, 0)

      const suspicionLevel = hasBigJump ? 80 : 10
      const verdict: 'high' | 'medium' | 'low' = hasBigJump ? 'high' : 'low'

      setCheatAnalysis({
        seasons: seasonStatsArray,
        suspiciousSeasons,
        reasons,
        suspicionLevel,
        maxKdaJump,
        maxAdrJump,
        maxWinRateJump,
        totalMatches,
        verdict
      })
    } catch (err) {
      console.error('Error analyzing for cheating:', err)
    } finally {
      setLoadingCheatAnalysis(false)
    }
  }

  // Ранее анализ на читерство запускался автоматически при каждой загрузке игрока и сезонов,
  // что создаёт дополнительные запросы и замедляет старт. Теперь его можно вызывать вручную
  // (например, по отдельной кнопке), поэтому автоматический запуск отключён.
  // useEffect(() => {
  //   if (playerData && seasons.length > 0 && !cheatAnalysis) {
  //     analyzeForCheating()
  //   }
  // }, [playerData, seasons])

  const openMatchModal = async (match: MatchData) => {
    setSelectedMatch(match)
    setShowMatchModal(true)
    setMatchAnalysis(null)
    setDamageLogs([])
    setBodyDamage({ head: 0, torso: 0, arms: 0, legs: 0 })

    if (match.telemetryUrl) {
      try {
        const telemetryResponse = await fetch(match.telemetryUrl)
        const telemetry = await telemetryResponse.json()
        
        const playerName = playerData?.attributes?.name
        const logs: DamageLog[] = []
        const damage: BodyPartDamage = { head: 0, torso: 0, arms: 0, legs: 0 }

        telemetry.forEach((event: any) => {
          if (event._T === 'LogPlayerTakeDamage' || event._T === 'LogPlayerKillV2' || event._T === 'LogPlayerMakeGroggy') {
            const attacker = event.attacker || event.killer
            const victim = event.victim
            
            if (attacker && victim) {
              const action = event._T === 'LogPlayerKillV2' ? 'убил' : 
                           event._T === 'LogPlayerMakeGroggy' ? 'нокнул' : 'нанес урон'
              
              logs.push({
                time: new Date(event._D).toLocaleTimeString(),
                attackerTeam: attacker.teamId || 0,
                attackerName: attacker.name || 'Unknown',
                action,
                victimTeam: victim.teamId || 0,
                victimName: victim.name || 'Unknown',
                weapon: event.damageCauserName || event.killerDamageInfo?.damageCauserName || 'Unknown',
                distance: event.distance || event.killerDamageInfo?.distance || 0,
                damage: event.damage || 0,
                bodyPart: event.damageTypeCategory || ''
              })

              // Считаем урон НАНЕСЁННЫЙ игроком (attacker = playerName)
              if (attacker.name === playerName && event.damage) {
                const part = event.damageTypeCategory?.toLowerCase() || ''
                if (part.includes('head')) damage.head += event.damage
                else if (part.includes('torso')) damage.torso += event.damage
                else if (part.includes('arm')) damage.arms += event.damage
                else if (part.includes('leg')) damage.legs += event.damage
                else damage.torso += event.damage
              }
            }
          }
        })

        setDamageLogs(logs)
        setBodyDamage(damage)
      } catch (err) {
        console.error('Error loading telemetry:', err)
      }
    }
  }

  const analyzeMatch = async () => {
    setLoadingAnalysis(true)
    
    await new Promise(resolve => setTimeout(resolve, 2000))
    
    if (selectedMatch) {
      const matchData = await apiRequest(`${platform}/matches/${selectedMatch.id}`)
      const participants = matchData.included?.filter((inc: any) => inc.type === 'participant') || []
      const rosters = matchData.included?.filter((inc: any) => inc.type === 'roster') || []
      
      const playerParticipant = participants.find((p: any) => 
        p.attributes?.stats?.playerId === playerData?.id
      )
      const playerRoster = rosters.find((r: any) =>
        r.relationships?.participants?.data?.some((p: any) => p.id === playerParticipant?.id)
      )
      
      const teammateIds = playerRoster?.relationships?.participants?.data?.map((p: any) => p.id) || []
      const teammates = participants.filter((p: any) => teammateIds.includes(p.id))
      
      const teamStats = {
        winPlace: playerRoster?.attributes?.stats?.rank || 0,
        totalKills: teammates.reduce((sum: number, t: any) => sum + (t.attributes?.stats?.kills || 0), 0),
        totalDamage: teammates.reduce((sum: number, t: any) => sum + (t.attributes?.stats?.damageDealt || 0), 0),
        timeSurvived: Math.max(...teammates.map((t: any) => t.attributes?.stats?.timeSurvived || 0)),
        members: teammates.map((t: any) => ({
          name: t.attributes?.stats?.name,
          kills: t.attributes?.stats?.kills || 0,
          assists: t.attributes?.stats?.assists || 0,
          damage: Math.round(t.attributes?.stats?.damageDealt || 0),
          knocks: t.attributes?.stats?.DBNOs || 0,
          revives: t.attributes?.stats?.revives || 0
        }))
      }
      
      setMatchAnalysis(teamStats)
    }
    
    setLoadingAnalysis(false)
  }

  const handleModelMouseDown = (e: React.MouseEvent) => {
    isDragging.current = true
    lastPos.current = { x: e.clientX, y: e.clientY }
  }

  const handleModelMouseMove = (e: React.MouseEvent) => {
    if (!isDragging.current) return
    const deltaX = e.clientX - lastPos.current.x
    const deltaY = e.clientY - lastPos.current.y
    setModelRotation(prev => ({
      x: prev.x + deltaY * 0.5,
      y: prev.y + deltaX * 0.5
    }))
    lastPos.current = { x: e.clientX, y: e.clientY }
  }

  const handleModelMouseUp = () => {
    isDragging.current = false
  }

  const navigateToPlayer = (playerName: string) => {
    setNickname(playerName)
    setShowMatchModal(false)
    setTimeout(() => searchPlayer(), 100)
  }

  const getHeadshotKills = (s: GameModeStats) => s.headshotKills ?? s.headShotKills ?? 0
  const getLongestKill = (s: GameModeStats) => s.longestKill ?? s.maxKillDistance ?? 0
  const getRevives = (s: GameModeStats) => s.revives ?? s.revive ?? 0
  const getTop10s = (s: GameModeStats) => s.top10s ?? Math.round((s.top10Ratio || 0) * s.roundsPlayed) ?? 0

  const calculateKDA = (s: GameModeStats, isRanked: boolean): number => {
    // Для рейтинговой статистики API возвращает готовое значение kda
    if (isRanked && typeof s.kda === 'number' && s.kda > 0) {
      return s.kda
    }
    
    // Для обычной статистики или если kda не доступен
    const kills = s.kills || 0
    const assists = s.assists || 0
    
    // Пробуем разные источники данных о смертях
    let deaths = 0
    
    if (typeof s.deaths === 'number' && s.deaths > 0) {
      deaths = s.deaths
    } else if (typeof s.losses === 'number' && s.losses > 0) {
      deaths = s.losses
    } else if (s.roundsPlayed && s.wins !== undefined) {
      // В каждом матче кроме победных игрок умирает
      deaths = s.roundsPlayed - s.wins
    }
    
    // Защита от деления на ноль
    if (deaths <= 0) {
      return kills + assists // Если смертей нет, возвращаем сумму убийств и ассистов
    }
    
    return (kills + assists) / deaths
  }

  const calculateADR = (s: GameModeStats): number => {
    if (!s.roundsPlayed || s.roundsPlayed === 0) return 0
    return s.damageDealt / s.roundsPlayed
  }

  const calculateWinRate = (s: GameModeStats): number => {
    if (!s.roundsPlayed || s.roundsPlayed === 0) return 0
    return ((s.wins || 0) / s.roundsPlayed) * 100
  }

  const getRankFromPts = (pts: number) => {
    // Если очков нет или 0, возвращаем самый низкий ранг
    if (!pts || pts <= 0) {
      return RANKS[RANKS.length - 1]
    }
    
    for (const rank of RANKS) {
      if (pts >= rank.minPts) return rank
    }
    return RANKS[RANKS.length - 1]
  }
  
  // Получаем ранговые очки из статистики
  const getRankPoints = (s: GameModeStats | null): number => {
    if (!s) return 0
    
    // PUBG API может использовать разные поля для ранговых очков
    if (typeof s.rankPoints === 'number' && s.rankPoints > 0) {
      return s.rankPoints
    }
    
    // Для рейтинговой статистики currentRankPoint
    if (typeof (s as any).currentRankPoint === 'number') {
      return (s as any).currentRankPoint
    }
    
    // bestRankPoint как fallback
    if (typeof (s as any).bestRankPoint === 'number') {
      return (s as any).bestRankPoint
    }
    
    return 0
  }

  const calculateTIR = (pts: number, adr: number, kda: number): number => {
    const ptsNorm = Math.min(pts / 3800, 1)
    const adrNorm = Math.min(adr / 500, 1)
    const kdaNorm = Math.min(kda / 3.5, 1)
    const score = ptsNorm * 0.4 + adrNorm * 0.35 + kdaNorm * 0.25
    const tier = Math.ceil((1 - score) * 10)
    return Math.max(1, Math.min(10, tier))
  }

  const currentStats: GameModeStats | null = gameMode === 'ranked'
    ? rankedStats?.[gameType] || rankedStats?.['squad-fpp'] || null
    : seasonStats?.[gameType] || seasonStats?.['squad-fpp'] || null

  const kda = currentStats ? calculateKDA(currentStats, gameMode === 'ranked') : 0
  const adr = currentStats ? calculateADR(currentStats) : 0
  const winRate = currentStats ? calculateWinRate(currentStats) : 0
  const rankPts = currentStats ? getRankPoints(currentStats) : 0
  const rank = getRankFromPts(rankPts)
  const tier = calculateTIR(rankPts, adr, kda)

  const filteredLogs = damageLogs.filter(log => {
    if (filterTeam && log.attackerTeam !== parseInt(filterTeam) && log.victimTeam !== parseInt(filterTeam)) return false
    if (filterPlayer && !log.attackerName.toLowerCase().includes(filterPlayer.toLowerCase()) && 
        !log.victimName.toLowerCase().includes(filterPlayer.toLowerCase())) return false
    return true
  })

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 p-8 overflow-auto">
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto">
        <h1 className="text-5xl font-black text-center mb-8 bg-gradient-to-r from-cyan-400 via-purple-500 to-pink-500 bg-clip-text text-transparent animate-pulse">
          📊 Статистика PUBG
        </h1>

        {/* Search */}
        <div className="bg-slate-800/50 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50 mb-8 animate-fadeIn">
          <div className="flex flex-col md:flex-row gap-4">
            <select
              value={platform}
              onChange={(e) => setPlatform(e.target.value)}
              className="bg-slate-700/50 text-white px-4 py-3 rounded-xl border border-slate-600 focus:border-cyan-500 focus:outline-none transition-all"
            >
              {PLATFORMS.map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>

            <div className="flex-1 relative">
              <input
                type="text"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && searchPlayer()}
                placeholder="Введите никнейм..."
                className="w-full bg-slate-700/50 text-white px-6 py-3 rounded-xl border border-slate-600 focus:border-cyan-500 focus:outline-none transition-all placeholder-slate-400"
              />
            </div>

            <button
              onClick={searchPlayer}
              disabled={loading}
              className="px-8 py-3 bg-gradient-to-r from-cyan-500 via-purple-500 to-pink-500 text-white font-bold rounded-xl hover:scale-105 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-purple-500/25"
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Поиск...
                </span>
              ) : '🔍 Найти'}
            </button>
          </div>
        </div>

        {error && (
          <div className="bg-red-500/20 border border-red-500/50 text-red-300 px-6 py-4 rounded-xl mb-8 animate-shake">
            ⚠️ {error}
          </div>
        )}

        {playerData && (
          <div className="space-y-8 animate-fadeInUp">
            {/* Player Profile */}
            <div className="bg-slate-800/50 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50">
              <div className="flex flex-col md:flex-row items-center gap-6">
                <div className="relative">
                  <div className="w-24 h-24 bg-gradient-to-br from-cyan-500 to-purple-600 rounded-2xl flex items-center justify-center text-4xl font-black text-white shadow-lg shadow-purple-500/25">
                    {playerData.attributes?.name?.charAt(0)?.toUpperCase()}
                  </div>
                  {currentStats && (
                    <div className={`absolute -bottom-2 -right-2 w-10 h-10 rounded-full bg-gradient-to-r ${tier <= 3 ? 'from-yellow-400 to-amber-500' : tier <= 6 ? 'from-slate-300 to-slate-400' : 'from-orange-600 to-orange-700'} flex items-center justify-center text-white font-black text-sm shadow-lg`}>
                      T{tier}
                    </div>
                  )}
                </div>

                <div className="flex-1 text-center md:text-left">
                  {/* Клантег и ник */}
                  <h2 className="text-3xl font-black text-white mb-1 flex items-center justify-center md:justify-start gap-2">
                    {clanInfo && (
                      <button
                        type="button"
                        className="text-cyan-400 hover:text-cyan-200 transition-colors"
                        onClick={() => {
                          setShowClanModal(true)
                          if (!clanInfo) loadClanInfo()
                        }}
                      >
                        [{clanInfo.tag}]
                      </button>
                    )}
                    <span>{playerData.attributes?.name}</span>
                  </h2>
                  {/* Платформа и название клана */}
                  {(() => {
                    const platformLabel = PLATFORMS.find(p => p.id === platform)?.name
                    return (
                      <p className="text-slate-400">
                        Платформа: {platformLabel}
                        {clanInfo && (
                          <>
                            {' '}-
                            {' '}
                            <button
                              type="button"
                              className="text-cyan-300 hover:text-cyan-100 underline-offset-2 hover:underline ml-1"
                              onClick={() => {
                                setShowClanModal(true)
                                if (!clanInfo) loadClanInfo()
                              }}
                            >
                              Клан: {clanInfo.name}
                            </button>
                          </>
                        )}
                      </p>
                    )
                  })()}
                  <div className="mt-2 flex items-center gap-3 flex-wrap">
                    <button
                      type="button"
                      onClick={() => {
                        if (!playerData?.id) return
                        checkBanStatus(playerData.id, playerData.attributes?.name || nickname)
                      }}
                      disabled={banStatus === 'checking'}
                      className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-bold transition-all border
                        ${banStatus === 'checking'
                          ? 'bg-gradient-to-r from-slate-500 to-slate-600 text-white border-slate-400 animate-pulse cursor-wait'
                          : banStatus === 'permanent'
                            ? 'bg-gradient-to-r from-red-600 to-red-700 text-white border-red-400 shadow-lg shadow-red-500/50'
                            : banStatus === 'temporary'
                              ? 'bg-gradient-to-r from-amber-500 to-yellow-600 text-white border-amber-400 shadow-lg shadow-amber-500/30'
                              : 'bg-gradient-to-r from-slate-700 to-slate-800 text-slate-200 border-slate-500 hover:from-emerald-500 hover:to-green-600 hover:text-white hover:border-emerald-400 shadow-lg hover:shadow-emerald-500/40'}
                      `}
                    >
                      {banStatus === 'checking' && (
                        <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                        </svg>
                      )}
                      {banStatus === 'none' && !banChecked && (
                        <>
                          <span>🔍 Проверить на блокировку</span>
                        </>
                      )}
                      {banStatus === 'none' && banChecked && (
                        <>
                          <span className="text-emerald-200">✓ Нет блокировки</span>
                        </>
                      )}
                      {banStatus === 'permanent' && (
                        <>
                          <span>⛔ Перманентная блокировка</span>
                        </>
                      )}
                      {banStatus === 'temporary' && (
                        <>
                          <span>⚠️ Временная блокировка</span>
                        </>
                      )}
                    </button>
                    {banDebugInfo && (
                      <span className="text-xs text-slate-500">({banDebugInfo})</span>
                    )}
                  </div>
                </div>

                {currentStats && gameMode === 'ranked' && rankPts > 0 && (
                  <div className={`px-6 py-4 rounded-xl bg-gradient-to-r ${rank.color} text-white text-center`}>
                    <div className="text-sm opacity-80">Ранг</div>
                    <div className="text-xl font-black">{rank.name}</div>
                    <div className="text-sm">{rankPts} PTS</div>
                  </div>
                )}
              </div>
            </div>

            {/* Controls */}
            <div className="flex flex-wrap gap-4">
              <select
                value={selectedSeason}
                onChange={(e) => setSelectedSeason(e.target.value)}
                className="bg-slate-800/50 text-white px-4 py-2 rounded-xl border border-slate-600 focus:border-cyan-500 focus:outline-none"
              >
                {seasons.map(s => (
                  <option key={s.id} value={s.id}>
                    {s.id.replace('division.bro.official.pc-2018-', 'Сезон ')} {s.attributes?.isCurrentSeason && '(Текущий)'}
                  </option>
                ))}
              </select>

              <div className="flex rounded-xl overflow-hidden border border-slate-600">
                <button
                  onClick={() => setGameMode('ranked')}
                  className={`px-4 py-2 font-bold transition-all ${gameMode === 'ranked' ? 'bg-gradient-to-r from-cyan-500 to-purple-500 text-white' : 'bg-slate-800 text-slate-400 hover:text-white'}`}
                >
                  Рейтинговый
                </button>
                <button
                  onClick={() => setGameMode('normal')}
                  className={`px-4 py-2 font-bold transition-all ${gameMode === 'normal' ? 'bg-gradient-to-r from-cyan-500 to-purple-500 text-white' : 'bg-slate-800 text-slate-400 hover:text-white'}`}
                >
                  Обычный
                </button>
              </div>

              <select
                value={gameType}
                onChange={(e) => setGameType(e.target.value)}
                className="bg-slate-800/50 text-white px-4 py-2 rounded-xl border border-slate-600 focus:border-cyan-500 focus:outline-none"
              >
                <option value="squad-fpp">FPP Squad</option>
                <option value="duo-fpp">FPP Duo</option>
                <option value="solo-fpp">FPP Solo</option>
                <option value="squad">TPP Squad</option>
                <option value="duo">TPP Duo</option>
                <option value="solo">TPP Solo</option>
              </select>
            </div>

            {/* Анимация загрузки при смене сезона */}
            {seasonLoading && (
              <div className="bg-slate-800/50 backdrop-blur-xl rounded-2xl p-12 border border-slate-700/50 animate-fadeIn">
                <div className="flex flex-col items-center justify-center gap-6">
                  <div className="relative">
                    <div className="animate-spin rounded-full h-20 w-20 border-4 border-cyan-500 border-t-transparent" />
                    <div className="absolute inset-0 animate-ping rounded-full h-20 w-20 border-2 border-cyan-500/30" />
                    <div className="absolute inset-2 animate-spin rounded-full h-16 w-16 border-4 border-purple-500 border-b-transparent" style={{ animationDirection: 'reverse', animationDuration: '0.8s' }} />
                  </div>
                  <div className="text-center">
                    <p className="text-xl font-bold text-white mb-2">Загрузка статистики...</p>
                    <p className="text-slate-400 text-sm">Получаем данные за выбранный сезон</p>
                  </div>
                </div>
              </div>
            )}

            {!seasonLoading && currentStats ? (
              <>
                {/* Main Stats */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {[
                    { label: 'Матчи', value: currentStats.roundsPlayed, icon: '🎮', color: 'from-blue-500 to-cyan-500' },
                    { label: 'ADR', value: adr.toFixed(1), icon: '💥', color: 'from-orange-500 to-red-500' },
                    { label: 'KDA', value: kda.toFixed(2), icon: '⚔️', color: 'from-purple-500 to-pink-500' },
                    { label: 'Победы', value: currentStats.wins, icon: '🏆', color: 'from-yellow-500 to-amber-500' },
                  ].map((stat, i) => (
                    <div key={i} className="bg-slate-800/50 backdrop-blur-xl rounded-xl p-4 border border-slate-700/50 hover:scale-105 transition-all" style={{ animationDelay: `${i * 0.1}s` }}>
                      <div className="flex items-center gap-3">
                        <div className={`w-12 h-12 rounded-xl bg-gradient-to-r ${stat.color} flex items-center justify-center text-2xl shadow-lg`}>
                          {stat.icon}
                        </div>
                        <div>
                          <div className="text-2xl font-black text-white">{stat.value}</div>
                          <div className="text-slate-400 text-sm">{stat.label}</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* AI Analytics */}
                <div className="bg-slate-800/50 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50">
                  <h3 className="text-2xl font-black text-white mb-6 flex items-center gap-3">
                    <span className="text-3xl animate-bounce">🤖</span> AI Аналитика
                  </h3>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                    {/* KDA Block */}
                    <div className={`p-4 rounded-xl border-2 ${kda >= 2 ? 'border-emerald-500/50 bg-emerald-500/10' : 'border-amber-500/50 bg-amber-500/10'}`}>
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-slate-300">KDA</span>
                        <span className={`px-2 py-1 rounded text-xs font-bold ${kda >= 3 ? 'bg-emerald-500 text-white' : kda >= 2 ? 'bg-green-500 text-white' : kda >= 1 ? 'bg-amber-500 text-white' : 'bg-red-500 text-white'}`}>
                          {kda >= 3 ? 'PRO' : kda >= 2 ? 'Хорошо' : kda >= 1 ? 'Средне' : 'Низко'}
                        </span>
                      </div>
                      <div className="text-3xl font-black text-white mb-2">{kda.toFixed(2)}</div>
                      <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
                        <div className={`h-full ${kda >= 2 ? 'bg-gradient-to-r from-emerald-500 to-green-400' : 'bg-gradient-to-r from-amber-500 to-yellow-400'}`} style={{ width: `${Math.min(kda / 4 * 100, 100)}%` }} />
                      </div>
                      <p className="text-sm text-slate-400 mt-2">
                        {kda >= 3 ? '🔥 Отличный показатель! Вы наносите много урона и помогаете команде.' : 
                         kda >= 2 ? '✅ Хороший KDA. Продолжайте в том же духе!' :
                         kda >= 1 ? '⚠️ Средний KDA. Старайтесь меньше рисковать.' :
                         '❌ Низкий KDA. Играйте осторожнее и работайте с командой.'}
                      </p>
                    </div>

                    {/* ADR Block */}
                    <div className={`p-4 rounded-xl border-2 ${adr >= 250 ? 'border-emerald-500/50 bg-emerald-500/10' : 'border-amber-500/50 bg-amber-500/10'}`}>
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-slate-300">ADR</span>
                        <span className={`px-2 py-1 rounded text-xs font-bold ${adr >= 400 ? 'bg-emerald-500 text-white' : adr >= 250 ? 'bg-green-500 text-white' : adr >= 150 ? 'bg-amber-500 text-white' : 'bg-red-500 text-white'}`}>
                          {adr >= 400 ? 'PRO' : adr >= 250 ? 'Хорошо' : adr >= 150 ? 'Средне' : 'Низко'}
                        </span>
                      </div>
                      <div className="text-3xl font-black text-white mb-2">{adr.toFixed(1)}</div>
                      <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
                        <div className={`h-full ${adr >= 250 ? 'bg-gradient-to-r from-emerald-500 to-green-400' : 'bg-gradient-to-r from-amber-500 to-yellow-400'}`} style={{ width: `${Math.min(adr / 500 * 100, 100)}%` }} />
                      </div>
                      <p className="text-sm text-slate-400 mt-2">
                        {adr >= 400 ? '🔥 Превосходный урон! Вы - главная угроза для врагов.' :
                         adr >= 250 ? '✅ Хороший урон. Вы вносите вклад в победу.' :
                         adr >= 150 ? '⚠️ Средний урон. Тренируйте прицеливание.' :
                         '❌ Низкий урон. Больше практикуйтесь в стрельбе.'}
                      </p>
                    </div>

                    {/* Win Rate Block */}
                    <div className={`p-4 rounded-xl border-2 ${winRate >= 10 ? 'border-emerald-500/50 bg-emerald-500/10' : 'border-amber-500/50 bg-amber-500/10'}`}>
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-slate-300">Винрейт</span>
                        <span className={`px-2 py-1 rounded text-xs font-bold ${winRate >= 15 ? 'bg-emerald-500 text-white' : winRate >= 10 ? 'bg-green-500 text-white' : winRate >= 5 ? 'bg-amber-500 text-white' : 'bg-red-500 text-white'}`}>
                          {winRate >= 15 ? 'PRO' : winRate >= 10 ? 'Хорошо' : winRate >= 5 ? 'Средне' : 'Низко'}
                        </span>
                      </div>
                      <div className="text-3xl font-black text-white mb-2">{winRate.toFixed(1)}%</div>
                      <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
                        <div className={`h-full ${winRate >= 10 ? 'bg-gradient-to-r from-emerald-500 to-green-400' : 'bg-gradient-to-r from-amber-500 to-yellow-400'}`} style={{ width: `${Math.min(winRate / 20 * 100, 100)}%` }} />
                      </div>
                      <p className="text-sm text-slate-400 mt-2">
                        {winRate >= 15 ? '🔥 Отличный винрейт! Вы часто побеждаете.' :
                         winRate >= 10 ? '✅ Хороший показатель. Вы умеете выигрывать.' :
                         winRate >= 5 ? '⚠️ Средний винрейт. Работайте над позиционированием.' :
                         '❌ Низкий винрейт. Изучайте ротации и позиции.'}
                      </p>
                    </div>
                  </div>

                  {/* Блок с количеством матчей */}
                  <div className="mb-6">
                    <div className={`p-4 rounded-xl border-2 ${currentStats.roundsPlayed >= 100 ? 'border-emerald-500/50 bg-emerald-500/10' : currentStats.roundsPlayed >= 50 ? 'border-amber-500/50 bg-amber-500/10' : 'border-red-500/50 bg-red-500/10'}`}>
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-slate-300">Количество матчей</span>
                        <span className={`px-2 py-1 rounded text-xs font-bold ${currentStats.roundsPlayed >= 100 ? 'bg-emerald-500 text-white' : currentStats.roundsPlayed >= 50 ? 'bg-amber-500 text-white' : 'bg-red-500 text-white'}`}>
                          {currentStats.roundsPlayed >= 100 ? 'Много опыта' : currentStats.roundsPlayed >= 50 ? 'Средне' : 'Мало опыта'}
                        </span>
                      </div>
                      <div className="text-3xl font-black text-white mb-2">{currentStats.roundsPlayed}</div>
                      <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
                        <div className={`h-full ${currentStats.roundsPlayed >= 100 ? 'bg-gradient-to-r from-emerald-500 to-green-400' : currentStats.roundsPlayed >= 50 ? 'bg-gradient-to-r from-amber-500 to-yellow-400' : 'bg-gradient-to-r from-red-500 to-red-400'}`} style={{ width: `${Math.min(currentStats.roundsPlayed / 200 * 100, 100)}%` }} />
                      </div>
                      <p className="text-sm text-slate-400 mt-2">
                        {currentStats.roundsPlayed >= 100 ? '🎮 У вас достаточно опыта для объективной оценки навыков.' :
                         currentStats.roundsPlayed >= 50 ? '📊 Неплохо, но нужно больше игр для точной статистики.' :
                         '⚠️ Мало матчей. Сыграйте больше для объективной оценки.'}
                      </p>
                    </div>
                  </div>

                                        {/* Overall Assessment - цвет зависит только от KDA, ADR и Винрейта */}
                  {(() => {
                    // Рассчитываем уровень только на основе KDA, ADR и Винрейта (без матчей)
                    const kdaScore = kda >= 3 ? 3 : kda >= 2 ? 2 : kda >= 1 ? 1 : 0
                    const adrScore = adr >= 400 ? 3 : adr >= 250 ? 2 : adr >= 150 ? 1 : 0
                    const winScore = winRate >= 15 ? 3 : winRate >= 10 ? 2 : winRate >= 5 ? 1 : 0
                    const totalScore = kdaScore + adrScore + winScore // Max 9
                    
                    // Определяем уровень: 7-9 = Элитный, 5-6 = Выше среднего, 3-4 = Средний, 0-2 = Ниже среднего
                    const level = totalScore >= 7 ? 'elite' : totalScore >= 5 ? 'good' : totalScore >= 3 ? 'average' : 'low'
                    
                    const levelConfig = {
                      elite: { 
                        border: 'border-emerald-500/50 bg-gradient-to-r from-emerald-500/10 to-green-500/10',
                        shadow: 'drop-shadow-[0_0_15px_rgba(16,185,129,0.5)]',
                        icon: '🏆',
                        title: 'Элитный игрок',
                        titleColor: 'text-emerald-400',
                        description: 'Вы играете на уровне топ-игроков. Отличные показатели KDA, ADR и Винрейта. Рекомендуется для турнирной игры.'
                      },
                      good: { 
                        border: 'border-emerald-500/50 bg-gradient-to-r from-emerald-500/10 to-green-500/10',
                        shadow: 'drop-shadow-[0_0_15px_rgba(16,185,129,0.5)]',
                        icon: '✅',
                        title: 'Выше среднего',
                        titleColor: 'text-emerald-400',
                        description: 'У вас хорошие навыки и понимание игры. Есть потенциал для роста до элитного уровня.'
                      },
                      average: { 
                        border: 'border-amber-500/50 bg-gradient-to-r from-amber-500/10 to-yellow-500/10',
                        shadow: 'drop-shadow-[0_0_15px_rgba(245,158,11,0.5)]',
                        icon: '📊',
                        title: 'Средний игрок',
                        titleColor: 'text-amber-400',
                        description: 'Вы показываете стабильные результаты. Работайте над слабыми местами для улучшения.'
                      },
                      low: { 
                        border: 'border-red-500/50 bg-gradient-to-r from-red-500/10 to-orange-500/10',
                        shadow: 'drop-shadow-[0_0_15px_rgba(239,68,68,0.5)]',
                        icon: '🎮',
                        title: 'Ниже среднего',
                        titleColor: 'text-red-400',
                        description: 'Вам нужно больше практиковаться. Изучайте механики игры и работайте над позиционированием.'
                      }
                    }
                    
                    const config = levelConfig[level]
                    
                    return (
                      <div className={`p-4 rounded-xl border-2 ${config.border}`}>
                        <div className="flex items-start gap-4">
                          <div className={`text-5xl animate-bounce ${config.shadow}`}>
                            {config.icon}
                          </div>
                          <div className="flex-1">
                            <h4 className={`text-xl font-black mb-2 ${config.titleColor}`}>
                              {config.title}
                            </h4>
                            <p className="text-slate-300 mb-4">
                              {config.description}
                            </p>
                            
                            <div className="space-y-2">
                              <h5 className="font-bold text-white">💡 Рекомендации на основе KDA, ADR и Винрейта:</h5>
                              <ul className="text-sm text-slate-300 space-y-1">
                                {kda < 2 && <li>• <span className="text-amber-400">Улучшите KDA:</span> меньше рискуйте, играйте с командой, добивайте врагов</li>}
                                {adr < 250 && <li>• <span className="text-amber-400">Увеличьте ADR:</span> тренируйте прицеливание, участвуйте в перестрелках активнее</li>}
                                {winRate < 10 && <li>• <span className="text-amber-400">Повысьте винрейт:</span> изучайте ротации, зону и позиционирование в финале</li>}
                                {level === 'good' || level === 'elite' ? (
                                  <li>• <span className="text-emerald-400">🚀 Отличный уровень!</span> Вы готовы к турнирам и соревновательной игре</li>
                                ) : null}
                                {level === 'elite' && (
                                  <li>• <span className="text-emerald-400">🏆 Элитный уровень!</span> Ищите команду для турниров или стримьте</li>
                                )}
                              </ul>
                            </div>
                          </div>
                        </div>
                      </div>
                    )
                  })()}
                </div>

                {/* Cheat Analysis Block */}
                <div className="bg-slate-800/50 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-2xl font-black text-white flex items-center gap-3">
                      <span className="text-3xl">🔍</span> Анализ на читерство
                      <span className="text-sm font-normal text-slate-400">(сравнение сезонов)</span>
                    </h3>
                    <button
                      onClick={analyzeForCheating}
                      disabled={loadingCheatAnalysis || !playerData || seasons.length === 0}
                      className="px-4 py-2 rounded-xl text-sm font-bold bg-gradient-to-r from-purple-500 to-pink-500 text-white shadow hover:scale-105 transition disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {loadingCheatAnalysis ? 'Анализируем...' : 'Провести анализ'}
                    </button>
                  </div>

                  {loadingCheatAnalysis ? (
                    <div className="flex flex-col items-center justify-center py-8 gap-4">
                      <div className="relative">
                        <div className="animate-spin rounded-full h-16 w-16 border-4 border-purple-500 border-t-transparent" />
                        <div className="absolute inset-0 animate-ping rounded-full h-16 w-16 border-2 border-purple-500/30" />
                      </div>
                      <p className="text-slate-400 animate-pulse">Анализируем историю сезонов...</p>
                    </div>
                  ) : cheatAnalysis && (
                    <div className="space-y-6">
                      {/* Статистика по сезонам */}
                      <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
                        {cheatAnalysis.seasons.map((season: any, idx: number) => (
                          <div
                            key={idx}
                            className={`p-3 rounded-xl text-center border ${
                              cheatAnalysis.suspiciousSeasons.includes(season.seasonName)
                                ? 'border-red-500/50 bg-red-500/10'
                                : season.isCurrent
                                  ? 'border-cyan-500/50 bg-cyan-500/10'
                                  : 'border-slate-600 bg-slate-700/50'
                            }`}
                          >
                            <div className="text-xs text-slate-400 mb-1 truncate">{season.seasonName}</div>
                            <div className="text-white font-bold">{season.kda.toFixed(2)} KDA</div>
                            <div className="text-orange-400 text-sm">{season.adr.toFixed(0)} ADR</div>
                            <div className="text-cyan-400 text-xs">{season.matches} матчей</div>
                            {cheatAnalysis.suspiciousSeasons.includes(season.seasonName) && (
                              <div className="text-red-400 text-xs mt-1">⚠️ Подозрительный</div>
                            )}
                          </div>
                        ))}
                      </div>

                      {/* Вердикт */}
                      <div className={`p-4 rounded-xl border-2 ${
                        cheatAnalysis.verdict === 'high'
                          ? 'border-red-500/50 bg-gradient-to-r from-red-500/10 to-orange-500/10'
                          : cheatAnalysis.verdict === 'medium'
                            ? 'border-amber-500/50 bg-gradient-to-r from-amber-500/10 to-yellow-500/10'
                            : 'border-emerald-500/50 bg-gradient-to-r from-emerald-500/10 to-green-500/10'
                      }`}>
                        <div className="flex items-start gap-4">
                          <div className={`text-5xl ${cheatAnalysis.verdict === 'high' ? 'animate-pulse' : ''}`}>
                            {cheatAnalysis.verdict === 'high' ? '🚨' : cheatAnalysis.verdict === 'medium' ? '⚠️' : '✅'}
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-2">
                              <h4 className={`text-xl font-black ${
                                cheatAnalysis.verdict === 'high'
                                  ? 'text-red-400'
                                  : cheatAnalysis.verdict === 'medium'
                                    ? 'text-amber-400'
                                    : 'text-emerald-400'
                              }`}>
                                {cheatAnalysis.verdict === 'high'
                                  ? 'Статистика нестабильна — возможно использует читы (резкие скачки показателей)'
                                  : cheatAnalysis.verdict === 'medium'
                                    ? 'Есть подозрительные моменты — возможные резкие скачки статистики'
                                    : 'Чистый игрок — статистика стабильна'}
                              </h4>
                              <span
                                className={`px-2 py-1 rounded text-xs font-bold ${
                                  cheatAnalysis.verdict === 'high'
                                    ? 'bg-red-500 text-white'
                                    : cheatAnalysis.verdict === 'medium'
                                      ? 'bg-amber-500 text-white'
                                      : 'bg-emerald-500 text-white'
                                }`}
                              >
                                {cheatAnalysis.suspicionLevel}% подозрения
                              </span>
                            </div>

                            {cheatAnalysis.reasons.length > 0 ? (
                              <div className="space-y-2">
                                <p className="text-slate-300 text-sm mb-2">Обнаруженные аномалии:</p>
                                <ul className="space-y-1">
                                  {cheatAnalysis.reasons.map((reason: string, idx: number) => (
                                    <li key={idx} className="flex items-center gap-2 text-sm">
                                      <span className="text-red-400">⚡</span>
                                      <span className="text-slate-300">{reason}</span>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            ) : (
                              <p className="text-slate-300">
                                Статистика игрока стабильна на протяжении всех сезонов.
                                Резких скачков показателей не обнаружено.
                                Прогресс выглядит естественным.
                              </p>
                            )}

                            {cheatAnalysis.verdict !== 'low' && (
                              <div className="mt-4 p-3 bg-slate-800/50 rounded-lg">
                                <p className="text-sm text-slate-400">
                                  💡 <span className="text-white font-bold">Почему это подозрительно:</span>{' '}
                                  {cheatAnalysis.verdict === 'high'
                                    ? 'Резкий скачок статистики за короткий период нетипичен для обычного игрока. Даже при интенсивных тренировках навыки улучшаются постепенно. Такой рост может указывать на использование стороннего ПО.'
                                    : 'Некоторые показатели выросли быстрее обычного. Это может быть результатом смены стиля игры, нового оборудования или тренировок, но стоит обратить внимание.'}
                                </p>
                              </div>
                            )}

                            <div className="mt-4 text-xs text-slate-500">
                              📊 Проанализировано {cheatAnalysis.seasons.length} сезонов, {cheatAnalysis.totalMatches} матчей
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Detail Stats Spoiler */}
                <div className="bg-slate-800/50 backdrop-blur-xl rounded-2xl border border-slate-700/50 overflow-hidden">
                  <button
                    onClick={() => setShowDetails(!showDetails)}
                    className="w-full p-4 flex items-center justify-between text-white font-bold hover:bg-slate-700/30 transition-all"
                  >
                    <span>📋 Детальная статистика</span>
                    <span className={`transform transition-transform ${showDetails ? 'rotate-180' : ''}`}>▼</span>
                  </button>
                  
                  {showDetails && (
                    <div className="p-6 border-t border-slate-700/50 grid grid-cols-2 md:grid-cols-4 gap-4 animate-fadeIn">
                      <div className="text-center"><div className="text-2xl text-white font-bold">{currentStats.kills}</div><div className="text-slate-400 text-sm">Убийства</div></div>
                      <div className="text-center"><div className="text-2xl text-white font-bold">{currentStats.assists}</div><div className="text-slate-400 text-sm">Ассисты</div></div>
                      <div className="text-center"><div className="text-2xl text-white font-bold">{getHeadshotKills(currentStats)}</div><div className="text-slate-400 text-sm">Хедшоты</div></div>
                      <div className="text-center"><div className="text-2xl text-white font-bold">{currentStats.dBNOs || 0}</div><div className="text-slate-400 text-sm">Нокауты</div></div>
                      <div className="text-center"><div className="text-2xl text-white font-bold">{Math.round(currentStats.damageDealt || 0)}</div><div className="text-slate-400 text-sm">Общий урон</div></div>
                      <div className="text-center"><div className="text-2xl text-white font-bold">{getLongestKill(currentStats).toFixed(0)}м</div><div className="text-slate-400 text-sm">Дальнее убийство</div></div>
                      <div className="text-center"><div className="text-2xl text-white font-bold">{getRevives(currentStats)}</div><div className="text-slate-400 text-sm">Воскрешения</div></div>
                      <div className="text-center"><div className="text-2xl text-white font-bold">{getTop10s(currentStats)}</div><div className="text-slate-400 text-sm">Топ 10</div></div>
                    </div>
                  )}
                </div>
              </>
            ) : !seasonLoading ? (
              <div className="bg-slate-800/50 backdrop-blur-xl rounded-2xl p-8 text-center border border-slate-700/50">
                <div className="text-6xl mb-4">📊</div>
                <p className="text-slate-300 text-lg font-bold mb-2">Нет данных для выбранного режима</p>
                <p className="text-slate-500 text-sm mb-4">
                  Режим: <span className="text-cyan-400">{gameType}</span> | 
                  Тип: <span className="text-purple-400">{gameMode === 'ranked' ? 'Рейтинговый' : 'Обычный'}</span>
                </p>
                
                {/* Показываем доступные режимы */}
                {(gameMode === 'ranked' ? rankedStats : seasonStats) && (
                  <div className="mb-4">
                    <p className="text-slate-400 text-sm mb-2">Доступные режимы в этом сезоне:</p>
                    <div className="flex flex-wrap justify-center gap-2">
                      {Object.keys(gameMode === 'ranked' ? rankedStats || {} : seasonStats || {}).map(key => (
                        <button
                          key={key}
                          onClick={() => setGameType(key)}
                          className={`px-3 py-1 rounded-lg text-sm transition-all ${
                            key === gameType 
                              ? 'bg-cyan-500 text-white' 
                              : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                          }`}
                        >
                          {key}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                
                <button
                  onClick={() => {
                    // Очищаем кэш и перезагружаем
                    const cacheKey = `${playerData.id}_${selectedSeason}_${platform}`
                    delete statsCache[cacheKey]
                    loadSeasonData(selectedSeason)
                  }}
                  className="px-6 py-2 bg-gradient-to-r from-cyan-500 to-purple-500 text-white font-bold rounded-xl hover:scale-105 transition-all"
                >
                  🔄 Перезагрузить данные
                </button>
                
                <p className="text-slate-600 text-xs mt-4">
                  Попробуйте выбрать другой сезон или режим игры
                </p>
              </div>
            ) : null}

            {/* Matches Section - Always visible after player search */}
            <div className="bg-slate-800/50 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50 animate-fadeInUp" style={{ animationDelay: '0.3s' }}>
              <h3 className="text-2xl font-black text-white mb-6 flex items-center gap-3">
                <span className="text-3xl">🎮</span> Последние матчи
                {matches.length > 0 && <span className="text-sm font-normal text-slate-400">({matches.length} матчей)</span>}
              </h3>

              {loadingMatches ? (
                <div className="flex flex-col items-center justify-center py-8 gap-4">
                  <div className="relative">
                    <div className="animate-spin rounded-full h-16 w-16 border-4 border-cyan-500 border-t-transparent" />
                    <div className="absolute inset-0 animate-ping rounded-full h-16 w-16 border-2 border-cyan-500/30" />
                  </div>
                  <p className="text-slate-400 animate-pulse">Загрузка матчей...</p>
                </div>
              ) : matches.length > 0 ? (
                <div className="space-y-3">
                  {matches.map((match, index) => (
                    <div
                      key={match.id}
                      onClick={() => openMatchModal(match)}
                      className="bg-slate-700/50 rounded-xl p-4 cursor-pointer hover:bg-slate-600/50 hover:scale-[1.02] transition-all border border-slate-600/50 hover:border-cyan-500/50"
                      style={{ animationDelay: `${index * 0.05}s` }}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-4">
                        <div className="flex items-center gap-4">
                          <div className={`w-14 h-14 rounded-xl flex items-center justify-center text-2xl font-black text-white ${
                            match.playerStats?.winPlace === 1 ? 'bg-gradient-to-r from-yellow-500 to-amber-500' :
                            match.playerStats?.winPlace && match.playerStats.winPlace <= 10 ? 'bg-gradient-to-r from-cyan-500 to-blue-500' :
                            'bg-gradient-to-r from-slate-500 to-slate-600'
                          }`}>
                            #{match.playerStats?.winPlace || '?'}
                          </div>
                          <div>
                            <div className="text-white font-bold">{MAPS[match.attributes?.mapName] || match.attributes?.mapName}</div>
                            <div className="text-slate-400 text-sm">{match.attributes?.gameMode?.toUpperCase()}</div>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-6 text-center">
                          <div>
                            <div className="text-xl font-black text-white">{match.playerStats?.kills || 0}</div>
                            <div className="text-xs text-slate-400">Убийства</div>
                          </div>
                          <div>
                            <div className="text-xl font-black text-orange-400">{Math.round(match.playerStats?.damageDealt || 0)}</div>
                            <div className="text-xs text-slate-400">Урон</div>
                          </div>
                          <div>
                            <div className="text-xl font-black text-cyan-400">{Math.floor((match.playerStats?.timeSurvived || 0) / 60)}м</div>
                            <div className="text-xs text-slate-400">Выживание</div>
                          </div>
                          <div>
                            <div className="text-sm text-slate-400">{new Date(match.attributes?.createdAt).toLocaleDateString()}</div>
                            <div className="text-xs text-slate-500">{new Date(match.attributes?.createdAt).toLocaleTimeString()}</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <div className="text-6xl mb-4">🎮</div>
                  <p className="text-slate-400 mb-2">Матчи не найдены</p>
                  <p className="text-slate-500 text-sm">Возможно, игрок давно не играл или данные ещё загружаются</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Clan Modal - перетаскиваемое окно */}
      {showClanModal && playerData && (
        <div className="fixed inset-0 z-40 pointer-events-none">
          <div
            ref={clanModalRef}
            className="absolute pointer-events-auto max-w-md w-full rounded-2xl border border-cyan-500/40 bg-slate-900/95 shadow-2xl shadow-cyan-500/30 overflow-hidden"
            style={{ left: clanModalPos.x, top: clanModalPos.y }}
          >
            <div
              className="flex items-center justify-between px-4 py-3 bg-slate-950/95 border-b border-cyan-500/40 cursor-move"
              onMouseDown={handleClanDragStart}
            >
              <div>
                <div className="text-xs text-cyan-300">Информация о клане</div>
                <div className="text-lg font-bold text-white flex items-center gap-2">
                  <span className="text-cyan-400">[{clanInfo?.tag || '—'}]</span>
                  <span>{clanInfo?.name || 'Клан не найден'}</span>
                </div>
              </div>
              <button
                onClick={() => setShowClanModal(false)}
                className="text-slate-400 hover:text-white text-2xl leading-none"
              >
                ×
              </button>
            </div>

            <div className="p-4 space-y-4">
              {clanLoading && (
                <div className="flex flex-col items-center justify-center py-6 gap-3">
                  <div className="animate-spin rounded-full h-10 w-10 border-4 border-cyan-500 border-t-transparent" />
                  <p className="text-slate-400 text-sm">Загрузка информации о клане...</p>
                </div>
              )}

              {!clanLoading && clanError && (
                <div className="rounded-xl bg-red-500/10 border border-red-500/40 p-3 text-sm text-red-300 text-center">
                  {clanError}
                </div>
              )}

              {!clanLoading && clanInfo && (
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-slate-800/70 p-3 text-center">
                    <div className="text-xs text-slate-400">Уровень клана</div>
                    <div className="text-2xl font-black text-cyan-400">{clanInfo.level}</div>
                  </div>
                  <div className="rounded-xl bg-slate-800/70 p-3 text-center">
                    <div className="text-xs text-slate-400">Участников</div>
                    <div className="text-2xl font-black text-purple-400">{clanInfo.memberCount}</div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Match Modal */}
      {showMatchModal && selectedMatch && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-slate-900 rounded-2xl border border-slate-700 max-w-4xl w-full max-h-[90vh] overflow-y-auto animate-scaleIn">
            {/* Modal Header */}
            <div className="sticky top-0 bg-slate-900/95 backdrop-blur-sm p-6 border-b border-slate-700 flex justify-between items-center">
              <div>
                <h3 className="text-2xl font-black text-white">{MAPS[selectedMatch.attributes?.mapName] || selectedMatch.attributes?.mapName}</h3>
                <p className="text-slate-400">{selectedMatch.attributes?.gameMode?.toUpperCase()} • {new Date(selectedMatch.attributes?.createdAt).toLocaleString()}</p>
              </div>
              <button onClick={() => setShowMatchModal(false)} className="text-3xl text-slate-400 hover:text-white">×</button>
            </div>

            <div className="p-6 space-y-6">
              {/* Match Stats */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-slate-800/50 p-4 rounded-xl text-center">
                  <div className={`text-4xl font-black ${selectedMatch.playerStats?.winPlace === 1 ? 'text-yellow-500' : 'text-white'}`}>#{selectedMatch.playerStats?.winPlace}</div>
                  <div className="text-slate-400">Место</div>
                </div>
                <div className="bg-slate-800/50 p-4 rounded-xl text-center">
                  <div className="text-4xl font-black text-red-500">{selectedMatch.playerStats?.kills}</div>
                  <div className="text-slate-400">Убийства</div>
                </div>
                <div className="bg-slate-800/50 p-4 rounded-xl text-center">
                  <div className="text-4xl font-black text-orange-500">{Math.round(selectedMatch.playerStats?.damageDealt || 0)}</div>
                  <div className="text-slate-400">Урон</div>
                </div>
                <div className="bg-slate-800/50 p-4 rounded-xl text-center">
                  <div className="text-4xl font-black text-cyan-500">{Math.floor((selectedMatch.playerStats?.timeSurvived || 0) / 60)}:{String(Math.floor((selectedMatch.playerStats?.timeSurvived || 0) % 60)).padStart(2, '0')}</div>
                  <div className="text-slate-400">Выживание</div>
                </div>
              </div>

              {/* Detailed Stats */}
              <div className="grid grid-cols-3 md:grid-cols-5 gap-3">
                {[
                  { label: 'Хедшоты', value: selectedMatch.playerStats?.headshotKills || 0 },
                  { label: 'Нокауты', value: selectedMatch.playerStats?.DBNOs || 0 },
                  { label: 'Ассисты', value: selectedMatch.playerStats?.assists || 0 },
                  { label: 'Дальнее', value: `${Math.round(selectedMatch.playerStats?.longestKill || 0)}м` },
                  { label: 'Воскрешения', value: selectedMatch.playerStats?.revives || 0 },
                  { label: 'Аптечки', value: selectedMatch.playerStats?.heals || 0 },
                  { label: 'Бусты', value: selectedMatch.playerStats?.boosts || 0 },
                  { label: 'Пешком', value: `${Math.round(selectedMatch.playerStats?.walkDistance || 0)}м` },
                  { label: 'Транспорт', value: `${((selectedMatch.playerStats?.rideDistance || 0) / 1000).toFixed(1)}км` },
                ].map((stat, i) => (
                  <div key={i} className="bg-slate-700/50 p-3 rounded-lg text-center">
                    <div className="text-xl font-bold text-white">{stat.value}</div>
                    <div className="text-xs text-slate-400">{stat.label}</div>
                  </div>
                ))}
              </div>

              {/* 3D Body Model - Реалистичная белая фигура */}
              <div className="bg-slate-800/50 rounded-xl p-6">
                <h4 className="text-lg font-bold text-white mb-4">🎯 Нанесённый урон по частям тела</h4>
                <div className="flex flex-col md:flex-row items-center gap-8">
                  <div
                    ref={modelRef}
                    className="relative w-56 h-72 cursor-grab active:cursor-grabbing select-none"
                    onMouseDown={handleModelMouseDown}
                    onMouseMove={handleModelMouseMove}
                    onMouseUp={handleModelMouseUp}
                    onMouseLeave={handleModelMouseUp}
                    style={{ perspective: '1200px' }}
                  >
                    <div
                      className="relative w-full h-full flex items-center justify-center"
                      style={{ transform: `rotateX(${modelRotation.x}deg) rotateY(${modelRotation.y}deg)`, transformStyle: 'preserve-3d' }}
                    >
                      {/* Человеческая фигура */}
                      <svg viewBox="0 0 100 200" className="w-40 h-64 drop-shadow-2xl" style={{ filter: 'drop-shadow(0 0 20px rgba(255,255,255,0.3))' }}>
                        {/* Голова */}
                        <ellipse
                          cx="50" cy="18" rx="14" ry="16"
                          className={`transition-all duration-300 cursor-pointer ${hoveredPart === 'head' ? 'fill-red-500' : 'fill-slate-100'}`}
                          style={{ filter: hoveredPart === 'head' ? 'drop-shadow(0 0 15px rgba(239,68,68,0.8))' : '' }}
                          onMouseEnter={() => setHoveredPart('head')}
                          onMouseLeave={() => setHoveredPart(null)}
                        />
                        {/* Шея */}
                        <rect x="45" y="32" width="10" height="10" rx="2" className="fill-slate-200" />
                        {/* Торс */}
                        <path
                          d="M30 45 Q25 50 25 70 L25 100 Q25 105 30 108 L70 108 Q75 105 75 100 L75 70 Q75 50 70 45 Z"
                          className={`transition-all duration-300 cursor-pointer ${hoveredPart === 'torso' ? 'fill-orange-500' : 'fill-slate-100'}`}
                          style={{ filter: hoveredPart === 'torso' ? 'drop-shadow(0 0 15px rgba(249,115,22,0.8))' : '' }}
                          onMouseEnter={() => setHoveredPart('torso')}
                          onMouseLeave={() => setHoveredPart(null)}
                        />
                        {/* Левая рука */}
                        <path
                          d="M25 48 Q15 50 10 55 L5 85 Q3 90 6 95 L10 110 Q12 115 15 113 L20 100 L23 70 Q24 60 25 55 Z"
                          className={`transition-all duration-300 cursor-pointer ${hoveredPart === 'arms' ? 'fill-yellow-500' : 'fill-slate-100'}`}
                          style={{ filter: hoveredPart === 'arms' ? 'drop-shadow(0 0 15px rgba(234,179,8,0.8))' : '' }}
                          onMouseEnter={() => setHoveredPart('arms')}
                          onMouseLeave={() => setHoveredPart(null)}
                        />
                        {/* Правая рука */}
                        <path
                          d="M75 48 Q85 50 90 55 L95 85 Q97 90 94 95 L90 110 Q88 115 85 113 L80 100 L77 70 Q76 60 75 55 Z"
                          className={`transition-all duration-300 cursor-pointer ${hoveredPart === 'arms' ? 'fill-yellow-500' : 'fill-slate-100'}`}
                          style={{ filter: hoveredPart === 'arms' ? 'drop-shadow(0 0 15px rgba(234,179,8,0.8))' : '' }}
                          onMouseEnter={() => setHoveredPart('arms')}
                          onMouseLeave={() => setHoveredPart(null)}
                        />
                        {/* Левая нога */}
                        <path
                          d="M32 108 L30 150 Q28 160 30 170 L32 195 Q33 198 38 198 L42 198 Q45 198 45 195 L43 170 Q42 160 43 150 L48 108 Z"
                          className={`transition-all duration-300 cursor-pointer ${hoveredPart === 'legs' ? 'fill-blue-500' : 'fill-slate-100'}`}
                          style={{ filter: hoveredPart === 'legs' ? 'drop-shadow(0 0 15px rgba(59,130,246,0.8))' : '' }}
                          onMouseEnter={() => setHoveredPart('legs')}
                          onMouseLeave={() => setHoveredPart(null)}
                        />
                        {/* Правая нога */}
                        <path
                          d="M68 108 L70 150 Q72 160 70 170 L68 195 Q67 198 62 198 L58 198 Q55 198 55 195 L57 170 Q58 160 57 150 L52 108 Z"
                          className={`transition-all duration-300 cursor-pointer ${hoveredPart === 'legs' ? 'fill-blue-500' : 'fill-slate-100'}`}
                          style={{ filter: hoveredPart === 'legs' ? 'drop-shadow(0 0 15px rgba(59,130,246,0.8))' : '' }}
                          onMouseEnter={() => setHoveredPart('legs')}
                          onMouseLeave={() => setHoveredPart(null)}
                        />
                      </svg>
                    </div>
                    <p className="text-center text-xs text-slate-500 mt-2">🖱️ Перетащите для вращения</p>
                  </div>

                  <div className="flex-1 grid grid-cols-2 gap-4">
                    {[
                      { part: 'head', label: 'Голова', icon: '🎯', damage: bodyDamage.head, color: 'red' },
                      { part: 'torso', label: 'Торс', icon: '🫁', damage: bodyDamage.torso, color: 'orange' },
                      { part: 'arms', label: 'Руки', icon: '💪', damage: bodyDamage.arms, color: 'yellow' },
                      { part: 'legs', label: 'Ноги', icon: '🦵', damage: bodyDamage.legs, color: 'blue' },
                    ].map(item => (
                      <div
                        key={item.part}
                        className={`p-4 rounded-xl border-2 transition-all duration-300 ${
                          hoveredPart === item.part 
                            ? `border-${item.color}-500 bg-${item.color}-500/20 scale-105 shadow-lg shadow-${item.color}-500/30` 
                            : 'border-slate-600 bg-slate-700/50'
                        }`}
                        onMouseEnter={() => setHoveredPart(item.part)}
                        onMouseLeave={() => setHoveredPart(null)}
                      >
                        <div className="text-3xl mb-2">{item.icon}</div>
                        <div className="text-white font-bold text-lg">{item.label}</div>
                        <div className={`text-3xl font-black ${
                          item.damage > 200 ? 'text-red-500' : item.damage > 100 ? 'text-orange-500' : item.damage > 0 ? 'text-yellow-500' : 'text-slate-500'
                        }`}>
                          {Math.round(item.damage)}
                        </div>
                        <div className="text-xs text-slate-400">урона нанесено</div>
                        {item.damage > 0 && (
                          <div className="mt-2 h-1.5 bg-slate-600 rounded-full overflow-hidden">
                            <div 
                              className={`h-full bg-gradient-to-r ${
                                item.damage > 200 ? 'from-red-500 to-red-400' : 
                                item.damage > 100 ? 'from-orange-500 to-orange-400' : 
                                'from-yellow-500 to-yellow-400'
                              }`}
                              style={{ width: `${Math.min(item.damage / 3, 100)}%` }}
                            />
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Analyze Button */}
              <button
                onClick={analyzeMatch}
                disabled={loadingAnalysis}
                className="w-full py-4 bg-gradient-to-r from-purple-500 via-pink-500 to-red-500 text-white font-black text-lg rounded-xl hover:scale-[1.02] transition-all disabled:opacity-50 shadow-lg shadow-purple-500/25"
              >
                {loadingAnalysis ? (
                  <span className="flex items-center justify-center gap-3">
                    <svg className="animate-spin h-6 w-6" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    Анализируем...
                  </span>
                ) : '🔍 Сделать подробный анализ'}
              </button>

              {/* Match Analysis с MVP */}
              {matchAnalysis && (() => {
                // Определяем MVP
                const members = matchAnalysis.members
                const maxKills = Math.max(...members.map((m: any) => m.kills))
                const maxDamage = Math.max(...members.map((m: any) => m.damage))
                const maxAssists = Math.max(...members.map((m: any) => m.assists))
                const maxKnocks = Math.max(...members.map((m: any) => m.knocks))
                const maxRevives = Math.max(...members.map((m: any) => m.revives))
                
                // Рассчитываем общий вклад каждого игрока
                const membersWithScore = members.map((m: any) => {
                  const killScore = maxKills > 0 ? (m.kills / maxKills) * 35 : 0
                  const damageScore = maxDamage > 0 ? (m.damage / maxDamage) * 30 : 0
                  const knockScore = maxKnocks > 0 ? (m.knocks / maxKnocks) * 15 : 0
                  const assistScore = maxAssists > 0 ? (m.assists / maxAssists) * 10 : 0
                  const reviveScore = maxRevives > 0 ? (m.revives / maxRevives) * 10 : 0
                  const totalScore = killScore + damageScore + knockScore + assistScore + reviveScore
                  
                  // Определяем главное достижение
                  let mvpReason = ''
                  let mvpIcon = '🏆'
                  if (m.kills === maxKills && maxKills > 0) { mvpReason = 'Больше всех убийств'; mvpIcon = '💀' }
                  else if (m.damage === maxDamage && maxDamage > 0) { mvpReason = 'Больше всего урона'; mvpIcon = '💥' }
                  else if (m.knocks === maxKnocks && maxKnocks > 0) { mvpReason = 'Больше всех нокаутов'; mvpIcon = '⬇️' }
                  else if (m.assists === maxAssists && maxAssists > 0) { mvpReason = 'Больше всех ассистов'; mvpIcon = '🤝' }
                  else if (m.revives === maxRevives && maxRevives > 0) { mvpReason = 'Лучший медик команды'; mvpIcon = '🏥' }
                  
                  return { ...m, totalScore, mvpReason, mvpIcon }
                })
                
                const mvp = membersWithScore.reduce((best: any, curr: any) => 
                  curr.totalScore > best.totalScore ? curr : best
                , membersWithScore[0])
                
                // Определяем главную причину MVP
                let mainMvpReason = 'Лучший общий вклад'
                if (mvp.kills === maxKills && mvp.damage === maxDamage) mainMvpReason = 'Доминирование: убийства + урон'
                else if (mvp.kills === maxKills) mainMvpReason = 'Самое большое количество убийств'
                else if (mvp.damage === maxDamage) mainMvpReason = 'Самое большое количество урона'
                else if (mvp.knocks === maxKnocks) mainMvpReason = 'Самое большое количество нокаутов'
                
                return (
                  <div className="bg-slate-800/50 rounded-xl p-6 animate-fadeInUp">
                    <h4 className="text-xl font-black text-white mb-4">📊 AI Анализ матча</h4>
                    
                    {/* Общая статистика отряда */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                      <div className="bg-slate-700/50 p-4 rounded-lg text-center">
                        <div className="text-3xl font-black text-yellow-500">#{matchAnalysis.winPlace}</div>
                        <div className="text-sm text-slate-400">Место отряда</div>
                      </div>
                      <div className="bg-slate-700/50 p-4 rounded-lg text-center">
                        <div className="text-3xl font-black text-red-500">{matchAnalysis.totalKills}</div>
                        <div className="text-sm text-slate-400">Убийств отряда</div>
                      </div>
                      <div className="bg-slate-700/50 p-4 rounded-lg text-center">
                        <div className="text-3xl font-black text-orange-500">{Math.round(matchAnalysis.totalDamage)}</div>
                        <div className="text-sm text-slate-400">Общий урон</div>
                      </div>
                      <div className="bg-slate-700/50 p-4 rounded-lg text-center">
                        <div className="text-3xl font-black text-cyan-500">{Math.floor(matchAnalysis.timeSurvived / 60)}м</div>
                        <div className="text-sm text-slate-400">Выживание</div>
                      </div>
                    </div>

                    {/* MVP Блок */}
                    <div className="mb-6 p-5 rounded-xl bg-gradient-to-r from-yellow-500/20 via-amber-500/20 to-orange-500/20 border-2 border-yellow-500/50 relative overflow-hidden">
                      <div className="absolute top-0 right-0 w-32 h-32 bg-yellow-500/10 rounded-full blur-2xl" />
                      <div className="relative flex items-center gap-4">
                        <div className="relative">
                          <div className="w-20 h-20 bg-gradient-to-br from-yellow-400 to-amber-600 rounded-2xl flex items-center justify-center text-3xl font-black text-white shadow-lg shadow-amber-500/30">
                            {mvp.name?.charAt(0)?.toUpperCase()}
                          </div>
                          <div className="absolute -top-3 -right-3 text-3xl animate-bounce">👑</div>
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-yellow-400 font-black text-sm">⭐ MVP МАТЧА</span>
                          </div>
                          <button
                            onClick={() => navigateToPlayer(mvp.name)}
                            className="text-2xl font-black text-white hover:text-yellow-300 transition-colors"
                          >
                            {mvp.name}
                          </button>
                          <p className="text-amber-300 text-sm mt-1">
                            {mainMvpReason}
                          </p>
                          <div className="flex gap-4 mt-2 text-sm">
                            <span className="text-red-400">{mvp.kills} 💀</span>
                            <span className="text-orange-400">{mvp.damage} 💥</span>
                            <span className="text-blue-400">{mvp.knocks} ⬇️</span>
                            <span className="text-purple-400">{mvp.assists} 🤝</span>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-amber-500">
                            {Math.round(mvp.totalScore)}
                          </div>
                          <div className="text-xs text-slate-400">Общий балл</div>
                        </div>
                      </div>
                    </div>

                    {/* Статистика тиммейтов с оценками */}
                    <h5 className="font-bold text-white mb-3 flex items-center gap-2">
                      👥 Статистика тиммейтов
                      <span className="text-xs font-normal text-slate-400">(с индивидуальной оценкой AI)</span>
                    </h5>
                    <div className="space-y-3">
                      {membersWithScore.map((member: any, idx: number) => {
                        const isMvp = member.name === mvp.name
                        const rating = member.totalScore >= 70 ? 'Отлично' : member.totalScore >= 50 ? 'Хорошо' : member.totalScore >= 30 ? 'Средне' : 'Слабо'
                        const ratingColor = member.totalScore >= 70 ? 'text-emerald-400' : member.totalScore >= 50 ? 'text-green-400' : member.totalScore >= 30 ? 'text-amber-400' : 'text-red-400'
                        
                        return (
                          <div key={idx} className={`p-4 rounded-lg transition-all ${isMvp ? 'bg-yellow-500/10 border border-yellow-500/30' : 'bg-slate-700/50'}`}>
                            <div className="flex items-center justify-between mb-3">
                              <div className="flex items-center gap-3">
                                <div className={`w-10 h-10 rounded-lg flex items-center justify-center text-lg font-bold text-white ${isMvp ? 'bg-gradient-to-br from-yellow-400 to-amber-600' : 'bg-gradient-to-br from-slate-500 to-slate-700'}`}>
                                  {member.name?.charAt(0)?.toUpperCase()}
                                </div>
                                <div>
                                  <button
                                    onClick={() => navigateToPlayer(member.name)}
                                    className={`text-lg font-bold hover:underline ${isMvp ? 'text-yellow-400 hover:text-yellow-300' : 'text-cyan-400 hover:text-cyan-300'}`}
                                  >
                                    {member.name} {isMvp && '👑'}
                                  </button>
                                  {member.mvpReason && (
                                    <p className="text-xs text-slate-400">{member.mvpIcon} {member.mvpReason}</p>
                                  )}
                                </div>
                              </div>
                              <div className="text-right">
                                <div className={`text-xl font-black ${ratingColor}`}>{rating}</div>
                                <div className="text-xs text-slate-500">{Math.round(member.totalScore)} баллов</div>
                              </div>
                            </div>
                            
                            <div className="grid grid-cols-5 gap-2 text-center text-sm">
                              <div className={member.kills === maxKills && maxKills > 0 ? 'text-yellow-400' : ''}>
                                <div className="text-white font-bold">{member.kills}</div>
                                <div className="text-slate-500 text-xs">Убийства</div>
                              </div>
                              <div className={member.assists === maxAssists && maxAssists > 0 ? 'text-yellow-400' : ''}>
                                <div className="text-white font-bold">{member.assists}</div>
                                <div className="text-slate-500 text-xs">Ассисты</div>
                              </div>
                              <div className={member.damage === maxDamage && maxDamage > 0 ? 'text-yellow-400' : ''}>
                                <div className="text-white font-bold">{member.damage}</div>
                                <div className="text-slate-500 text-xs">Урон</div>
                              </div>
                              <div className={member.knocks === maxKnocks && maxKnocks > 0 ? 'text-yellow-400' : ''}>
                                <div className="text-white font-bold">{member.knocks}</div>
                                <div className="text-slate-500 text-xs">Ноки</div>
                              </div>
                              <div className={member.revives === maxRevives && maxRevives > 0 ? 'text-yellow-400' : ''}>
                                <div className="text-white font-bold">{member.revives}</div>
                                <div className="text-slate-500 text-xs">Подъёмы</div>
                              </div>
                            </div>
                            
                            {/* Персональный совет */}
                            <div className="mt-3 p-2 bg-slate-800/50 rounded-lg text-xs text-slate-400">
                              💡 {member.totalScore >= 70 
                                ? 'Отличная игра! Продолжайте в том же духе.' 
                                : member.totalScore >= 50 
                                  ? `Хороший результат. Для MVP не хватило ${member.kills < maxKills ? 'убийств' : member.damage < maxDamage ? 'урона' : 'общего вклада'}.`
                                  : member.totalScore >= 30
                                    ? `Есть потенциал. Рекомендуем больше ${member.damage < 100 ? 'наносить урона' : member.kills < 1 ? 'добивать врагов' : 'помогать команде'}.`
                                    : 'Играйте активнее, помогайте команде в перестрелках.'}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                    
                    {/* Общий вывод */}
                    <div className="mt-6 p-4 bg-gradient-to-r from-purple-500/10 to-pink-500/10 rounded-xl border border-purple-500/30">
                      <h5 className="font-bold text-white mb-2 flex items-center gap-2">
                        🤖 Итоговый анализ AI
                      </h5>
                      <p className="text-slate-300 text-sm">
                        {matchAnalysis.winPlace === 1 
                          ? `Поздравляем с победой! ${mvp.name} стал MVP матча благодаря ${mainMvpReason.toLowerCase()}. Отличная командная работа!`
                          : matchAnalysis.winPlace <= 5
                            ? `Достойный результат - топ ${matchAnalysis.winPlace}. ${mvp.name} показал лучший результат в команде. Для победы не хватило ${matchAnalysis.totalKills < 10 ? 'агрессии в перестрелках' : 'позиционирования в финале'}.`
                            : matchAnalysis.winPlace <= 10
                              ? `Топ ${matchAnalysis.winPlace} - неплохо, но есть куда расти. MVP - ${mvp.name}. Рекомендация: работайте над командным взаимодействием.`
                              : `${matchAnalysis.winPlace} место. Анализ: ${matchAnalysis.totalDamage < 500 ? 'мало урона команды - играйте агрессивнее' : matchAnalysis.totalKills < 5 ? 'не хватает добиваний' : 'проблемы с позиционированием'}. MVP матча - ${mvp.name}.`
                        }
                      </p>
                    </div>
                  </div>
                )
              })()}

              {/* Damage Logs - улучшенный с кликабельными никами */}
              {damageLogs.length > 0 && (
                <div className="bg-slate-800/50 rounded-xl overflow-hidden">
                  <button
                    onClick={() => setShowLogs(!showLogs)}
                    className="w-full p-4 flex items-center justify-between text-white font-bold hover:bg-slate-700/30 transition-all"
                  >
                    <span className="flex items-center gap-2">
                      📜 Лог матча 
                      <span className="text-sm font-normal text-slate-400">({damageLogs.length} событий)</span>
                    </span>
                    <span className={`transform transition-transform duration-300 ${showLogs ? 'rotate-180' : ''}`}>▼</span>
                  </button>

                  {showLogs && (
                    <div className="p-4 border-t border-slate-700 animate-fadeIn">
                      {/* Фильтры */}
                      <div className="flex flex-wrap gap-3 mb-4">
                        <div className="flex-1 min-w-[120px]">
                          <label className="text-xs text-slate-400 mb-1 block">Команда</label>
                          <input
                            type="text"
                            value={filterTeam}
                            onChange={(e) => setFilterTeam(e.target.value)}
                            placeholder="Номер команды..."
                            className="w-full bg-slate-700 text-white px-3 py-2 rounded-lg text-sm border border-slate-600 focus:border-cyan-500 focus:outline-none"
                          />
                        </div>
                        <div className="flex-[2] min-w-[200px]">
                          <label className="text-xs text-slate-400 mb-1 block">Никнейм игрока</label>
                          <input
                            type="text"
                            value={filterPlayer}
                            onChange={(e) => setFilterPlayer(e.target.value)}
                            placeholder="Поиск по нику..."
                            className="w-full bg-slate-700 text-white px-3 py-2 rounded-lg text-sm border border-slate-600 focus:border-cyan-500 focus:outline-none"
                          />
                        </div>
                        <div className="flex items-end">
                          <button 
                            onClick={() => { setFilterTeam(''); setFilterPlayer(''); }}
                            className="px-4 py-2 bg-slate-600 text-white rounded-lg text-sm hover:bg-slate-500 transition-all"
                          >
                            Сбросить
                          </button>
                        </div>
                      </div>

                      {/* Таблица логов */}
                      <div className="max-h-80 overflow-y-auto space-y-1">
                        {filteredLogs.slice(0, 150).map((log, idx) => {
                          // Корректируем расстояние (PUBG API даёт в см, делим на 100)
                          const distanceMeters = log.distance > 1000 ? Math.round(log.distance / 100) : Math.round(log.distance)
                          const distanceDisplay = distanceMeters > 500 ? `${(distanceMeters / 1000).toFixed(2)}км` : `${distanceMeters}м`
                          
                          return (
                            <div key={idx} className="bg-slate-700/30 hover:bg-slate-700/60 p-3 rounded-lg text-sm flex flex-wrap items-center gap-2 transition-all">
                              <span className="text-slate-500 font-mono text-xs w-20">{log.time}</span>
                              
                              {/* Атакующий */}
                              <span className="text-cyan-400 font-mono text-xs">[#{log.attackerTeam}]</span>
                              <button
                                onClick={() => navigateToPlayer(log.attackerName)}
                                className="text-cyan-300 font-bold hover:text-cyan-100 hover:underline transition-colors"
                              >
                                {log.attackerName}
                              </button>
                              
                              {/* Действие */}
                              <span className={`px-2 py-0.5 rounded text-xs font-bold ${
                                log.action === 'убил' ? 'bg-red-500/80 text-white' : 
                                log.action === 'нокнул' ? 'bg-orange-500/80 text-white' : 
                                'bg-yellow-500/80 text-black'
                              }`}>
                                {log.action === 'убил' ? '💀 УБИЛ' : log.action === 'нокнул' ? '⬇️ НОКНУЛ' : '💥 УРОН'}
                              </span>
                              
                              {/* Жертва */}
                              <span className="text-pink-400 font-mono text-xs">[#{log.victimTeam}]</span>
                              <button
                                onClick={() => navigateToPlayer(log.victimName)}
                                className="text-pink-300 font-bold hover:text-pink-100 hover:underline transition-colors"
                              >
                                {log.victimName}
                              </button>
                              
                              {/* Оружие и дистанция */}
                              <span className="ml-auto flex items-center gap-2">
                                <span className="text-amber-400 text-xs bg-amber-500/20 px-2 py-0.5 rounded">
                                  🔫 {log.weapon?.replace('WeapData_', '').replace('_C', '') || 'Unknown'}
                                </span>
                                <span className={`text-xs px-2 py-0.5 rounded ${
                                  distanceMeters > 200 ? 'bg-purple-500/20 text-purple-300' :
                                  distanceMeters > 50 ? 'bg-blue-500/20 text-blue-300' :
                                  'bg-green-500/20 text-green-300'
                                }`}>
                                  📏 {distanceDisplay}
                                </span>
                                {log.damage && (
                                  <span className="text-red-400 text-xs bg-red-500/20 px-2 py-0.5 rounded">
                                    -{Math.round(log.damage)} HP
                                  </span>
                                )}
                              </span>
                            </div>
                          )
                        })}
                      </div>
                      
                      {filteredLogs.length > 150 && (
                        <p className="text-center text-slate-500 text-sm mt-3">
                          Показано 150 из {filteredLogs.length} событий
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes fadeInUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes scaleIn { from { opacity: 0; transform: scale(0.9); } to { opacity: 1; transform: scale(1); } }
        @keyframes shake { 0%, 100% { transform: translateX(0); } 25% { transform: translateX(-5px); } 75% { transform: translateX(5px); } }
        .animate-fadeIn { animation: fadeIn 0.3s ease-out; }
        .animate-fadeInUp { animation: fadeInUp 0.4s ease-out; }
        .animate-scaleIn { animation: scaleIn 0.3s ease-out; }
        .animate-shake { animation: shake 0.3s ease-out; }
      `}</style>
    </div>
  )
}
