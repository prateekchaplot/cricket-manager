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

export interface Fixture {
  id: string
  week: number
  homeTeamId: string
  awayTeamId: string
  decisions?: Decisions
}

export interface Season {
  version: 1
  seed: string
  managerTeamId: string
  teams: Team[]
  fixtures: Fixture[]
  currentWeek: number
}
