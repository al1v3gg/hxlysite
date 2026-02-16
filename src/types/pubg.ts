export interface PlayerData {
  id: string;
  name: string;
  shardId: string;
  banType?: string;
}

export interface SeasonStats {
  kills: number;
  deaths: number;
  assists: number;
  damageDealt: number;
  roundsPlayed: number;
  wins: number;
  top10s: number;
  longestKill: number;
  headshotKills: number;
  revives: number;
  boosts: number;
  heals: number;
  dBNOs: number;
  timeSurvived: number;
  swimDistance: number;
  walkDistance: number;
  rideDistance: number;
  suicides: number;
  teamKills: number;
  vehicleDestroys: number;
  weaponsAcquired: number;
  rankPoints?: number;
  rankPointsTitle?: string;
  currentTier?: {
    tier: string;
    subTier: string;
  };
  bestTier?: {
    tier: string;
    subTier: string;
  };
}

export interface GameModeStats {
  [key: string]: SeasonStats;
}

export interface Season {
  id: string;
  isCurrentSeason: boolean;
  isOffseason: boolean;
}

export interface TeammateInfo {
  name: string;
  gamesPlayed: number;
}

export type GameMode = 
  | 'solo' 
  | 'duo' 
  | 'squad' 
  | 'solo-fpp' 
  | 'duo-fpp' 
  | 'squad-fpp'
  | 'ranked-solo'
  | 'ranked-duo'
  | 'ranked-squad'
  | 'ranked-solo-fpp'
  | 'ranked-duo-fpp'
  | 'ranked-squad-fpp';
