export const ROLES = ['batter', 'bowler', 'all-rounder', 'wicketkeeper'] as const
export type Role = (typeof ROLES)[number]

export const ATTRIBUTES = [
  'batting',
  'bowling',
  'fielding',
  'fitness',
  'form',
  'potential',
] as const
export type Attribute = (typeof ATTRIBUTES)[number]

export type AttributeValues = Record<Attribute, number>

export interface Player {
  id: string
  name: string
  role: Role
  age: number
  attributes: AttributeValues
}

export type Squad = Player[]

export const AGGRESSION_LEVELS = ['conservative', 'balanced', 'aggressive'] as const
export type Aggression = (typeof AGGRESSION_LEVELS)[number]

export const TRAINING_FOCUSES = ['batting', 'bowling', 'fielding', 'fitness'] as const
export type TrainingFocus = (typeof TRAINING_FOCUSES)[number]

export interface BowlingAttack {
  openers: string[]
  rotation: string[]
}

export interface Tactics {
  battingOrder: string[]
  bowlingAttack: BowlingAttack
  aggression: Aggression
}

export interface Decisions {
  playingXi: string[]
  tactics: Tactics
  training: TrainingFocus
}

export type Control = 'manager' | 'ai'

export interface TeamData {
  id: string
  name: string
  shortName: string
  colour: string
  region: string
}

export interface Team extends TeamData {
  squad: Squad
  controlledBy: Control
}

export const RESULTS = ['win', 'loss', 'tie', 'no result'] as const
export type Result = (typeof RESULTS)[number]

export interface InningsTotal {
  teamId: string
  runs: number
  wickets: number
  ballsFaced: number
}

export interface Performer {
  teamId: string
  playerId: string
  name: string
  role: Role
  kind: 'batting' | 'bowling'
  stat: string
}

export interface KeyMoment {
  description: string
  teamId?: string
  over?: number
}

export interface MatchSummary {
  fixtureId: string
  /** Result from the home Team's perspective; queries translate it for the Manager. */
  result: Result
  resultNote: string
  innings: [InningsTotal, InningsTotal]
  topPerformers: Performer[]
  keyMoments: KeyMoment[]
}

export interface Fixture {
  id: string
  week: number
  homeTeamId: string
  awayTeamId: string
  decisions?: Decisions
  summary?: MatchSummary
}

export interface Season {
  version: 1
  seed: string
  managerTeamId: string
  teams: Team[]
  fixtures: Fixture[]
  currentWeek: number
}

export interface LeagueTableRow {
  teamId: string
  teamName: string
  played: number
  won: number
  tied: number
  lost: number
  noResults: number
  points: number
  runsScored: number
  runsConceded: number
  ballsFaced: number
  ballsBowled: number
  netRunRate: number
}

export interface ManagerSeasonSummary {
  teamId: string
  teamName: string
  rank: number
  played: number
  won: number
  tied: number
  lost: number
  noResults: number
  points: number
  netRunRate: number
  champion: boolean
}
